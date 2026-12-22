'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{createHash}=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');
const root=path.resolve(__dirname,'..');
const edition=process.argv[2]||'single';
const inputFile=path.resolve(root,process.argv[3]||'dist/ember-spire-single.html');
const output=path.resolve(root,process.env.V19_INTEGRATION_PERF_REPORT||'reports/v19-integration-frame-budget.json');
const round=x=>Math.round(x*1000)/1000;
const stats=a=>{const s=[...a].sort((x,y)=>x-y),p=q=>round(s[Math.max(0,Math.ceil(q*s.length)-1)]||0);return{n:s.length,mean:round(a.reduce((n,x)=>n+x,0)/Math.max(1,a.length)),p50:p(.5),p95:p(.95),p99:p(.99),max:p(1)}};
function host(){
 const cpu=fs.readFileSync('/proc/stat','utf8').split('\n')[0].trim().split(/\s+/).slice(1,9).map(Number);
 const pressure=fs.readFileSync('/proc/pressure/cpu','utf8').trim();
 return{utc:new Date().toISOString(),logicalCpus:os.cpus().length,load:os.loadavg(),pressure,pressure10:Number(pressure.match(/some avg10=([\d.]+)/)[1]),busyTicks:cpu.reduce((a,x,i)=>a+([3,4].includes(i)?0:x),0)};
}
const report={test:'v19 final integrated serial frame budget',edition,input:path.relative(root,inputFile),sha256:createHash('sha256').update(fs.readFileSync(inputFile)).digest('hex'),created:new Date().toISOString(),method:'Serial headless Chromium, DPR1 touch, live audio; no injected styles or reduced-motion override. Actual visible portrait rotation overlay is sampled at 390x844. Each mode measures consecutive rAF timestamps for 5.2s after 4s scene settling; separate performance.now gaps retained. Idle, FX, chain and full-render modes all require rAF p95 <=17 ms; portrait samples the visible rotation overlay. Raw timestamps retained. Quiet gate requires 3 consecutive 3s host samples with busy cores <0.6, pressure avg10 <=2, normalized load <=0.35; Other projects and processes are left untouched; load/pressure are retained before and after each serial case.',host:{before:host()},quietSamples:[],results:[],errors:[],external:[],failed:[]};
const save=()=>fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function quietGate(){
 let last=host(),stamp=performance.now(),consecutive=0;
 const limit=Number(process.env.ART_PERF_GATE_SECONDS||120);
 for(let waited=0;waited<limit;waited+=3){
  await sleep(3000);const now=host(),next=performance.now();
  now.busyCores=round((now.busyTicks-last.busyTicks)/100/((next-stamp)/1000));
  now.quiet=now.busyCores<.6&&now.pressure10<=2&&now.load[0]/now.logicalCpus<=.35;
  consecutive=now.quiet?consecutive+1:0;report.quietSamples.push(now);save();last=now;stamp=next;
  if(consecutive===3)return true;
 }
 return false;
}
async function sample(page,mode){
 return page.evaluate(async mode=>{
  const E=ES,r=E.UI.run,b=r.battle,target=b.enemies[0].uid,rafTimes=[],wallTimes=[],cost=[],actions=[];
  let prev=0,prevWall=0,first=0,peak=0;
  const duration=5200;
  return new Promise(resolve=>{
   function frame(now){
    const stamp=performance.now();
    rafTimes.push(+now.toFixed(3));wallTimes.push(+stamp.toFixed(3));
    if(!prev)first=now;
    prev=now;prevWall=stamp;const elapsed=now-first;
    if(mode!=='idle'&&elapsed>=actions.length*550+100&&elapsed<duration-220){
     const i=actions.length%5;
     if(mode==='chain'){
      if(i===0)b.fx.push(...[1,2,3].map(n=>({type:'damage',n:6,attack:true,source:'hero',target,tier:n===3?'ember':'small'})));
      if(i===1)b.fx.push({type:'ember',n:1,target:'hero'},{type:'burn',n:3,apply:true,target},{type:'status',n:3,status:'burn',target});
      if(i===2)b.fx.push({type:'block',n:8,target:'hero'},{type:'damage',n:12,attack:true,source:'hero',target,tier:'ember'});
      if(i===3)b.fx.push({type:'poison',n:4,apply:true,target},{type:'damage',n:7,attack:true,source:'hero',target});
      if(i===4)b.fx.push({type:'heal',n:3,target:'hero'},{type:'ember',n:1,target:'hero'});
     }else{
      if(i===0||i===2)b.fx.push({type:'damage',n:i===0?7:31,attack:true,tier:i===0?'small':'ember',target,source:'hero'});
      if(i===1)b.fx.push({type:'block',n:9,target:'hero'});
      if(i===3)b.fx.push({type:'poison',n:4,target},{type:'burn',n:3,apply:true,target});
      if(i===4)b.fx.push(...[1,2,3].map(()=>({type:'damage',n:5,attack:true,source:'hero',target})));
     }
     const begin=performance.now();if(mode==='render')E.UI.render();else E.fx.afterRender(r);
     cost.push(performance.now()-begin);actions.push(+elapsed.toFixed(1));
    }
    peak=Math.max(peak,E.fx.activeCount);
    if(elapsed<duration)requestAnimationFrame(frame);else resolve({rafTimes,wallTimes,cost,actions,peak,music:E.audio.currentScene,unmuted:E.audio.started&&!E.audio.muted&&E.audio.volume>0,quality:E.fx.quality,runningAnimations:document.getAnimations({subtree:true}).filter(a=>a.playState==='running').length});
   }
   requestAnimationFrame(frame);
  });
 },mode);
}

(async()=>{
 save();report.quietWindow=await quietGate();
 if(!report.quietWindow&&!process.env.ART_PERF_ALLOW_CONTESTED){report.errors.push('No quiet host window within configured gate; no browser sample launched.');report.contested=true;report.completed=new Date().toISOString();report.pass=false;save();process.exitCode=2;return;}
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 report.browser=browser.version();save();
 try{
  for(const [width,height] of [[667,375],[844,390],[390,844],[1440,900]]){
   if(process.env.ART_PERF_WIDTH&&width!==Number(process.env.ART_PERF_WIDTH))continue;
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,offline:true});
   page.on('pageerror',e=>report.errors.push(String(e)));
   page.on('requestfailed',r=>report.failed.push({url:r.url(),error:r.failure()?.errorText}));
   await page.route(/^https?:/i,r=>{report.external.push(r.request().url());return r.abort()});
   await page.goto(pathToFileURL(inputFile).href);await page.waitForFunction(()=>window.ES?.UI&&ES.audio&&ES.fx);
   if(await page.evaluate(()=>ES.VERSION)!=='19.0.0')throw Error('Expected final version 19.0.0');
   await page.keyboard.press('Shift');await page.waitForFunction(()=>ES.audio.started);
   await page.evaluate(()=>{const E=ES,r=E.newRun('warden',909090,[],0);r.tutorial={active:false};E.UI.meta.tutorialSeen=true;r.current={id:'v19-integration-perf',type:'fight'};E.startBattle(r,['bat','sentry']);r.battle.fx=[];E.UI.run=r;E.UI.render()});
   await page.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()));});
   await page.waitForTimeout(4000);
   const modes=width<height?['idle']:(process.env.ART_PERF_MODES||'idle fx chain render').split(' ');
   for(const mode of modes){
    const start=host();
    const raw=await sample(page,mode),{rafTimes,wallTimes,cost,...info}=raw;
    const raf=rafTimes.slice(1).map((v,i)=>v-rafTimes[i]),wall=wallTimes.slice(1).map((v,i)=>v-wallTimes[i]);
    const presentation=await page.evaluate(()=>({portrait:!document.querySelector('.rotate-overlay').hidden,appInert:document.querySelector('#app').inert,combat:!!document.querySelector('.combat'),quality:ES.fx.quality,filters:[...document.querySelectorAll('.combat .portrait>img')].map(e=>getComputedStyle(e).filter),sceneAfterBlend:getComputedStyle(document.querySelector('.combat'),'::after').mixBlendMode}));
    const row={width,height,mode,start,end:host(),...info,presentation,callbackCount:rafTimes.length,rafMs:stats(raf),wallMs:stats(wall),handlerMs:cost.length?stats(cost):null,raw:{rafTimes,wallTimes}};
    report.results.push(row);save();console.log(JSON.stringify({width,height,mode,rafP95:row.rafMs.p95,wallP95:row.wallMs.p95,pressure10:row.end.pressure10}));
    await page.waitForTimeout(600);
   }
   await page.close();
  }
 }catch(e){report.errors.push(String(e.stack||e));process.exitCode=1}
 finally{
  await browser.close();report.host.after=host();
  report.contested=!report.quietWindow||report.results.some(r=>Math.max(r.start.pressure10,r.end.pressure10)>10);
  report.contentionRule='Diagnostic contested when quiet gate fails or sample-boundary CPU PSI avg10 exceeds 10; quiet gate thresholds and raw host statistics retained. No other processes are modified.';
  const idle=report.results.filter(r=>r.mode==='idle'),stress=report.results.filter(r=>r.mode!=='idle');
  const expected=process.env.ART_PERF_WIDTH?1:4;
  report.frameBudget={targetP95Ms:17,idle:{cases:idle.length,allWithinP95:idle.length===expected&&idle.every(r=>r.rafMs.n>=150&&r.rafMs.p95<=17),p95ByViewport:Object.fromEntries(idle.map(r=>[`${r.width}x${r.height}`,r.rafMs.p95]))},stress:{cases:stress.length,allWithinP95:stress.length>0&&stress.every(r=>r.rafMs.p95<=17&&r.actions.length>0&&r.peak>0),p95ByViewport:Object.fromEntries([667,844,1440].map(w=>[w,Object.fromEntries(stress.filter(r=>r.width===w).map(r=>[r.mode,r.rafMs.p95]))]))}};
  report.pass=report.quietWindow&&!report.contested&&report.results.length===13&&report.errors.length===0&&report.external.length===0&&report.failed.length===0&&report.frameBudget.idle.allWithinP95&&report.frameBudget.stress.allWithinP95;
  report.completed=new Date().toISOString();save();if(!report.pass)process.exitCode=1;
 }
})().catch(e=>{report.errors.push(String(e.stack||e));report.pass=false;save();console.error(e);process.exitCode=1});
