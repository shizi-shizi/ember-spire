'use strict';
// One foreground page; control / game / control. Traces and screenshots run separately.
const {chromium} = require('../.tools/node_modules/playwright');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {inputs, writeReport} = require('../tools/v7-perf-io.cjs');
const root = path.resolve(__dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map(arg => {
  const [key, ...value] = arg.replace(/^--/, '').split('=');
  return [key, value.join('=') || true];
}));
const mode = args.mode || 'compare', reps = Number(args.reps || 3);
const duration = Number(args.duration || 2000), warmup = Number(args.warmup || (mode === 'profile' ? 1500 : 6500));
const output = path.resolve(root, args.out || `reports/v7-perf-${mode}.json`);
const sizes = (args.sizes || args.viewport || '844x390,667x375').split(',').map(s => {
  const [width, height] = s.split('x').map(Number); return {width, height};
});
const kinds = (args.kinds || 'idle,hit,burn,boss').split(',');
const ablations = {
  normal: '',
  particles: '#ember-particles,#native-embers{display:none!important}',
  unpromote: '#ember-particles i{will-change:auto!important}',
  grain: '.scene:after{display:none!important}',
  filters: '.combat-ambient:before,.battlefield:before,.battlefield:after,.portrait:before,.portrait>img{filter:none!important}',
  promote: '.scene:after,.combat:before,.combat-ambient:before,.combat-ambient:after,.battlefield:before,.battlefield:after{will-change:transform,opacity}',
  portrait: '.portrait>img{will-change:transform}',
  idle: '.portrait{animation:none!important}'
};
const selectedAblations = mode === 'profile' ? (args.ablations || Object.keys(ablations).join(',')).split(',') : ['normal'];
const files = mode === 'profile' ? (args.file ? [['v7', args.file]] : [['v6', 'versions/v6.html']]) : [['v6', 'versions/v6.html'], ['v7', args.file || 'index.html']];
const median = values => {
  const xs = values.filter(Number.isFinite).sort((a,b) => a-b), n = xs.length;
  return n ? (n % 2 ? xs[(n-1)/2] : (xs[n/2-1]+xs[n/2])/2) : null;
};
const round = value => value === null ? null : Number(value.toFixed(3));
const report = {schema:2, created:new Date().toISOString(), mode, reps, duration, warmup,
  method:{browser:'Playwright Chromium headless, deviceScaleFactor=1, default software rendering, no CPU/GPU throttling',
    control:'ONE page navigates to about:blank before and after EACH game sample. 350ms control settle, then 1000ms transform/opacity square. No background test pages.',
    order:'Repeat is the outer loop; v6/v7 and ablation order reverse on alternate repeats. Each game sample has its own controls. All raw deltas retained; no outlier deletion.',
    normalization:'Per sample game FPS / arithmetic mean(pre-control FPS,post-control FPS); median of repeated ratios. Paired v7/v6 ratio for each repeat also retained.',
    windows:'Effect fires on first measured rAF; first 800ms retained separately. No screenshots or tracing in FPS samples. Default compare warmup=6500ms allows natural adaptation; no quality is forced.',
    passMeaning:'Completed measurements and zero page/external/resource errors; pass does NOT mean 60 FPS or a performance win.',
    limits:'Shared VM and software renderer only. Controls measure scheduling drift, not equivalent GPU load. Post-control can inherit raster queue pressure. Ratios are diagnostic, not a physical-phone speedup guarantee.',
    baseline:'Immutable versions/v6.html, 6.0.0',host:{cpus:os.cpus().length,load:os.loadavg()}},
  cases:[],comparisons:[],errors:[],external:[],failed:[],pass:false};
report.inputs=inputs([...files.map(([,file])=>file),'js/fx.js','js/audio.js','build.py','tools/v7-perf-package-runtime.js','tests/v7-perf.cjs']);
report.expectedCases=sizes.length*kinds.length*files.length*selectedAblations.length;
report.expectedSamples=report.expectedCases*reps;
const save = () => writeReport(output, report);
const controlHTML = '<style>body{background:#151b17}i{position:absolute;width:100px;height:100px;background:#cb9;animation:a 2s infinite alternate}@keyframes a{to{transform:translateX(200px);opacity:.4}}</style><i></i>';
async function frames(page, ms, kind) {
  return page.evaluate(({ms,kind}) => new Promise(resolve => {
    const deltas=[], active=[], mutations={added:0,removed:0,attributes:0};
    const observer=new MutationObserver(records => {for(const r of records){mutations.added+=r.addedNodes.length;mutations.removed+=r.removedNodes.length;if(r.type==='attributes')mutations.attributes++;}});
    observer.observe(document.body,{childList:true,subtree:true,attributes:true});
    let start,last,maxFx=0;
    function frame(t) {
      if(start===undefined){
        start=t;const E=window.ES,r=E?.UI?.run,b=r?.battle;
        if(kind==='hit'){E.hitEnemy(r,b.enemies[0],42,true);E.UI.render();}
        if(kind==='burn'){E.applyStatus(r,b.enemies[0],'burn',3);const uid=b.hand[0].uid;E.fx.burn(uid);E.burnCard(r,uid);E.UI.render();}
        if(kind==='boss'){r.current={id:'perf-boss-trigger',type:'boss'};E.startBattle(r,['kiln']);E.UI.render();}
      }
      if(last!==undefined){deltas.push(t-last);if(t-start<=800)active.push(t-last);}last=t;
      if(kind)maxFx=Math.max(maxFx,document.querySelectorAll('.v5-fx,.v5-spark,.flying-card').length);
      if(t-start>=ms){
        observer.disconnect();
        const summarize=xs=>{const sum=xs.reduce((a,b)=>a+b,0);return{frames:xs.length,fps:sum?xs.length*1000/sum:null,meanMs:xs.length?sum/xs.length:null,maxMs:xs.length?Math.max(...xs):null,over33:xs.filter(x=>x>33.5).length};};
        resolve({...summarize(deltas),first800:summarize(active),deltas,mutations,maxFx,domNodes:document.querySelectorAll('*').length,quality:window.ES?.fx?.quality||null,backend:window.ES?.fx?.backend||null});
      }else requestAnimationFrame(frame);
    }requestAnimationFrame(frame);
  }),{ms,kind});
}
async function control(page) {
  await page.goto('about:blank');await page.setContent(controlHTML);await page.waitForTimeout(350);
  return frames(page,1000,null);
}
async function stage(page,kind,ablation) {
  return page.evaluate(async({kind,ablation,css})=>{
    const E=ES,r=E.newRun('warden',123321,[],0);r.current={id:'v7-perf-stage',type:kind==='boss'?'boss':'fight'};r.tutorial={active:false};
    E.startBattle(r,[kind==='boss'?'kiln':'bat']);for(const e of r.battle.enemies)e.hp=e.maxHp=5000;E.UI.meta.tutorialSeen=true;E.UI.run=r;E.UI.render();
    if(css){const style=document.createElement('style');style.textContent=css;document.head.appendChild(style);}
    if(ablation==='idle')for(const a of document.getAnimations())if(a.effect?.target?.matches('.portrait img'))a.cancel();
    const start=performance.now();
    const images=await Promise.all([...document.images].map(async img=>{const t=performance.now();try{await img.decode();return{src:img.src.slice(0,65),naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight,width:img.width,height:img.height,decodeMs:performance.now()-t};}catch(e){return{error:String(e)};}}));
    const layers=['.scene','.scene:after','.combat-ambient:before','.combat-ambient:after','.battlefield:before','.battlefield:after','.portrait>img'];
    const surfaces=layers.flatMap(selector=>{const [base,pseudo]=selector.split(':');return[...document.querySelectorAll(base)].map(el=>{const s=getComputedStyle(el,pseudo?':'+pseudo:null),r=el.getBoundingClientRect();return{selector,width:r.width,height:r.height,filter:s.filter,blend:s.mixBlendMode,willChange:s.willChange};});});
    return{totalDecodeMs:performance.now()-start,images,surfaces};
  },{kind,ablation,css:ablations[ablation]||''});
}
async function metrics(cdp){const {metrics}=await cdp.send('Performance.getMetrics');return Object.fromEntries(metrics.map(m=>[m.name,m.value]));}
async function sample(page,cdp,file,kind,ablation,rep){
  const pre=await control(page),start=Date.now();
  await page.goto('file://'+path.resolve(root,file),{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.ES?.UI&&ES.fx);
  const navigationMs=Date.now()-start,decode=await stage(page,kind,ablation);await page.waitForTimeout(warmup);
  const qualityBefore=await page.evaluate(()=>ES.fx.quality||null),before=await metrics(cdp),game=await frames(page,duration,kind),after=await metrics(cdp);
  const post=await control(page),controlFps=(pre.fps+post.fps)/2,costs={};
  for(const key of ['TaskDuration','ScriptDuration','LayoutDuration','RecalcStyleDuration','LayoutCount','RecalcStyleCount'])costs[key]=round((after[key]||0)-(before[key]||0));
  return{rep,pre,game,post,controlFps,controlDrift:Math.abs(pre.fps-post.fps)/controlFps,normalizedFps:game.fps/controlFps,navigationMs,decode,qualityBefore,costs,hostLoad:os.loadavg()};
}
function summarize(){
  for(const c of report.cases){const s=c.samples;Object.assign(c,{medianFps:round(median(s.map(x=>x.game.fps))),medianActiveFps:round(median(s.map(x=>x.game.first800.fps))),medianControlFps:round(median(s.map(x=>x.controlFps))),medianNormalizedFps:round(median(s.map(x=>x.normalizedFps))),medianControlDrift:round(median(s.map(x=>x.controlDrift))),medianTaskMs:round(median(s.map(x=>x.costs.TaskDuration*1000))),medianScriptMs:round(median(s.map(x=>x.costs.ScriptDuration*1000))),medianLayoutMs:round(median(s.map(x=>x.costs.LayoutDuration*1000))),medianDecodeMs:round(median(s.map(x=>x.decode.totalDecodeMs)))});}
  report.comparisons=[];
  if(mode!=='profile')for(const a of report.cases.filter(c=>c.edition==='v6')){
    const b=report.cases.find(c=>c.edition==='v7'&&c.viewport===a.viewport&&c.kind===a.kind);if(!b)continue;
    const pairs=a.samples.flatMap(s=>{const t=b.samples.find(x=>x.rep===s.rep);return t?[{rep:s.rep,rawRatio:t.game.fps/s.game.fps,normalizedRatio:t.normalizedFps/s.normalizedFps}]:[];});
    report.comparisons.push({viewport:a.viewport,kind:a.kind,pairs,medianPairedRawRatio:round(median(pairs.map(p=>p.rawRatio))),medianPairedNormalizedRatio:round(median(pairs.map(p=>p.normalizedRatio))),ratioOfMedianNormalized:round(b.medianNormalizedFps/a.medianNormalizedFps)});
  }
}
(async()=>{let browser;try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});report.browserVersion=browser.version();
  for(const viewport of sizes){
    const page=await browser.newPage({viewport,deviceScaleFactor:1});page.setDefaultTimeout(90000);
    page.on('pageerror',e=>report.errors.push(String(e)));page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push(r.url());});page.on('requestfailed',r=>report.failed.push({url:r.url(),failure:r.failure()}));
    const cdp=await page.context().newCDPSession(page);await cdp.send('Performance.enable');
    for(const kind of kinds)for(let rep=0;rep<reps;rep++)for(const [edition,file]of (rep%2?files.slice().reverse():files))for(const ablation of (rep%2?selectedAblations.slice().reverse():selectedAblations)){
      const name=`${viewport.width}x${viewport.height}`;let row=report.cases.find(c=>c.edition===edition&&c.viewport===name&&c.kind===kind&&c.ablation===ablation);
      if(!row){row={edition,file,viewport:name,kind,ablation,samples:[]};report.cases.push(row);}
      row.samples.push(await sample(page,cdp,file,kind,ablation,rep));summarize();save();
      console.log(edition,name,kind,ablation,rep+1,JSON.stringify({fps:row.medianFps,control:row.medianControlFps,ratio:row.medianNormalizedFps,taskMs:row.medianTaskMs}));
    }await page.close();
  }
  report.pass=report.errors.length===0&&report.external.length===0&&report.failed.length===0&&report.cases.length===report.expectedCases&&report.cases.every(c=>c.samples.length===reps);
  report.finished=new Date().toISOString();
  report.inputsUnchanged=JSON.stringify(report.inputs)===JSON.stringify(inputs(report.inputs.map(x=>x.file)));
  report.pass=report.pass&&report.inputsUnchanged;
}catch(e){report.failure=String(e.stack||e);process.exitCode=1;}finally{if(browser)await browser.close();summarize();save();}if(!report.pass)process.exitCode=1;})();
