'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');
const root=path.resolve(__dirname,'..'),mode=process.argv[2]||'before';
if(!['before','after'].includes(mode))throw Error('usage: node tools/v19-fx-shots.cjs before|after');
const out=path.join(root,'reports',`v19-fx-${mode}-shots.json`);
if(mode==='before'&&fs.existsSync(out))throw Error('refusing to overwrite immutable before evidence: '+out);
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const report={created:new Date().toISOString(),mode,test:'v19 FX feedback and rotation capture',method:'Offline local Playwright; deterministic battle FX; PNGs audited numerically and geometrically without opening or attaching images.',browser:'',cases:[],errors:[],external:[],failed:[],pass:false};
function assert(v,m){if(!v)throw Error(m);}
function wire(page,label){
 page.on('pageerror',e=>report.errors.push({label,error:String(e)}));
 page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({label,url:r.url()});});
 page.on('requestfailed',r=>report.failed.push({label,url:r.url(),error:r.failure()?.errorText}));
}
async function start(page,width,height){
 await page.setViewportSize({width,height});
 await page.goto(pathToFileURL(path.join(root,'index.html')).href);
 await page.waitForFunction(()=>window.ES?.UI&&ES.fx);
 return page.evaluate(()=>{const E=ES,r=E.newRun('warden',190122,[],0);r.tutorial={active:false};E.UI.meta.tutorialSeen=true;r.current={id:'v19-fx-audit',type:'fight'};E.startBattle(r,['bat','sentry']);for(const e of r.battle.enemies)e.phase=1;r.battle.energy=10;r.battle.fx=[];E.UI.run=r;E.UI.render();return{version:E.VERSION,selftest:E.selftest().pass,enemies:r.battle.enemies.map(e=>e.uid)};});
}
async function queueFeedback(page){return page.evaluate(()=>{
 const E=ES,r=E.UI.run,b=r.battle,target=b.enemies[0].uid;
 b.fx.push(
  {type:'damage',target,n:8,attack:true,source:'hero'},
  {type:'damage',target,n:8,attack:true,source:'hero'},
  {type:'damage',target,n:29,attack:true,source:'hero',tier:'ember'},
  {type:'block',target:'hero',n:7},
  {type:'poison',target,n:4,apply:true},
  {type:'burn',target,n:3,apply:true},
  {type:'status',target:'hero',n:'余烬脉冲'},
  {type:'status',target:'hero',n:'脉冲回环'},
  {type:'status',target:'hero',n:'回环炭芯'},
  {type:'status',target,status:'poison',n:3}
 );E.UI.render();return{target,queued:10,traces:[...document.querySelectorAll('.damage-float[data-fx-sequence]')].map(e=>({sequence:e.dataset.fxSequence,source:e.dataset.fxSource,cumulative:e.dataset.fxCumulative}))};
});}
async function geometry(page){return page.evaluate(()=>{
 const box=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom,text:(e.textContent||'').trim().slice(0,64),kind:String(e.dataset.fx||e.className||e.tagName)};};
 const visible=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>.08&&r.width>0&&r.height>0;};
 const labels=[...document.querySelectorAll('.damage-float,.turn-banner,[data-fx]')].filter(visible).map(e=>({...box(e),sequence:e.dataset.fxSequence||'',source:e.dataset.fxSource||'',cumulative:e.dataset.fxCumulative||''}));
 const critical=[...document.querySelectorAll('.hp-track,.intent,.enemy-name,.status-row,.hand .card,.energy-orb,.ember-count,.battle-caption,.turn-banner')].filter(visible).map(box);
 const overlaps=[];for(const a of labels.filter(x=>String(x.kind).includes('damage-float')))for(const b of critical){const w=Math.max(0,Math.min(a.right,b.right)-Math.max(a.x,b.x)),h=Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y));if(w*h>12)overlaps.push({label:a.text,kind:b.kind,area:Math.round(w*h)});}
 return{viewport:{width:innerWidth,height:innerHeight},scrollWidth:document.documentElement.scrollWidth,labels,critical,overlaps,queue:ES.UI.run?.battle?.fx?.length||0,metrics:{...ES.fx.metrics},active:ES.fx.activeCount};
});}
async function capture(page,name,width,height,details){
 await page.waitForFunction(()=>!ES.UI.run?.battle?.fx?.length,null,{timeout:7000});
 await page.waitForTimeout(520);const audit=await geometry(page);
 const file=path.join(root,'shots','v19-fx',mode,`${width}x${height}-${name}.png`);fs.mkdirSync(path.dirname(file),{recursive:true});
 await page.screenshot({path:file,animations:'allow'});
 const row={name,width,height,file:path.relative(root,file),bytes:fs.statSync(file).size,sha256:sha(file),details,audit};report.cases.push(row);
 fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');return row;
}
async function standard(browser,width,height,index){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,offline:true,reducedMotion:'no-preference'}),page=await context.newPage(),label=`${width}x${height}`;wire(page,label);
 try{const startup=await start(page,width,height);assert(startup.selftest,'selftest failed '+label);const feedback=await queueFeedback(page);
  await page.waitForFunction(()=>[...document.querySelectorAll('.damage-float')].some(e=>e.dataset.fxSequence==='3/3'),null,{timeout:5000});
  const row=await capture(page,'feedback',width,height,{startup,feedback,index});assert(row.audit.queue===0,'FX queue not drained '+label);
  const trace=feedback.traces;assert(['1/3','2/3','3/3'].every(n=>trace.some(x=>x.sequence===n&&x.source==='我方'&&x.cumulative)),'multi-hit trace metadata missing '+label);
  assert(row.audit.overlaps.length===0,'floating label obscures critical UI '+label);assert(!(row.audit.metrics.labelCollisionFallbacks||0),'safe float placement fallback '+label);
 }finally{await context.close();}
}
async function portraitAndRotation(browser){
 const context=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,offline:true,reducedMotion:'no-preference'}),page=await context.newPage();wire(page,'portrait-rotation');
 try{const startup=await start(page,844,390),feedback=await queueFeedback(page);await page.waitForFunction(()=>[...document.querySelectorAll('.damage-float')].some(e=>e.dataset.fxSequence==='3/3'),null,{timeout:5000});
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(220);
  const portrait=await capture(page,'portrait',390,844,{startup,feedback,orientation:'landscape-to-portrait'});
  await page.setViewportSize({width:844,height:390});await page.waitForTimeout(220);
  const landscape=await capture(page,'rotation-recovered',844,390,{startup,feedback,orientation:'portrait-to-landscape'});
  const state=await page.evaluate(()=>({phase:ES.UI.run.phase,enemy:ES.UI.run.battle.enemies[0]?.uid,viewport:[innerWidth,innerHeight]}));
  assert(state.phase==='battle'&&state.viewport[0]===844&&state.viewport[1]===390,'same-page rotation failed');portrait.details.recovered=state;landscape.details.recovered=state;
  await page.waitForTimeout(1450);const stage=await page.evaluate(()=>{const E=ES,r=E.UI.run,e=r.battle.enemies[0],before=E.fx.metrics.phaseTransition||0;r.current.type='boss';e.phase=2;E.UI.render();return{enemy:e.uid,phase:e.phase,before};});
  await page.waitForFunction(before=>(ES.fx.metrics.phaseTransition||0)>before,stage.before,{timeout:5000});const phaseRow=await capture(page,'boss-stage',844,390,{stage});
  assert(phaseRow.audit.metrics.phaseTransition>stage.before,'Boss stage FX did not fire');
  const poolBefore=phaseRow.audit.metrics.cuePoolHits||0;await page.evaluate(()=>{const E=ES,r=E.UI.run;r.battle.fx.push({type:'status',target:'hero',n:'余烬脉冲'});E.UI.render();});
  await page.waitForFunction(value=>(ES.fx.metrics.cuePoolHits||0)>value,poolBefore,{timeout:2500});report.cuePoolReuse={before:poolBefore,after:await page.evaluate(()=>ES.fx.metrics.cuePoolHits)};
 }finally{await context.close();}
}
async function reducedMotion(browser){
 const context=await browser.newContext({viewport:{width:667,height:375},deviceScaleFactor:1,hasTouch:true,offline:true,reducedMotion:'no-preference'}),page=await context.newPage();wire(page,'reduced-motion-live-toggle');
 try{const startup=await start(page,667,375);await page.waitForFunction(()=>ES.fx.backend.particles==='compositor',null,{timeout:5000});
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>ES.fx.backend.reduced&&ES.fx.backend.particles==='disabled',null,{timeout:3000});
  const switched=await page.evaluate(()=>({reduced:ES.fx.backend.reduced,quality:ES.fx.quality.tier,active:ES.fx.activeCount,running:[...document.getAnimations()].filter(a=>a.playState==='running').length,ambient:!!document.querySelector('#ember-particles')}));
  assert(switched.reduced&&switched.active===0&&switched.running===0&&!switched.ambient,'live reduced-motion did not stop active FX and ambient motion');
  const feedback=await queueFeedback(page),row=await capture(page,'reduced-motion',667,375,{startup,switched,feedback});
  const staticState=await page.evaluate(()=>({reduced:ES.fx.backend.reduced,quality:ES.fx.quality.tier,running:[...document.getAnimations()].filter(a=>a.playState==='running').map(a=>({name:a.animationName||'',target:a.effect?.target?.tagName,className:String(a.effect?.target?.className||'')})),labels:[...document.querySelectorAll('.damage-float')].map(e=>e.textContent)}));row.details.staticState=staticState;
  assert(staticState.reduced&&staticState.quality==='reduced'&&staticState.running.length===0&&staticState.labels.some(x=>x.includes('1/3'))&&staticState.labels.some(x=>x.includes('3/3')),'reduced-motion settlement labels or static behavior missing');
  await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForFunction(()=>!ES.fx.backend.reduced&&ES.fx.backend.particles==='compositor',null,{timeout:5000});
  report.reducedMotion={switched,staticState,restored:await page.evaluate(()=>({reduced:ES.fx.backend.reduced,particles:ES.fx.backend.particles,ambient:ES.fx.quality.ambientParticles}))};
  assert(row.audit.queue===0&&!row.audit.overlaps.length,'reduced-motion labels hid critical UI');
 }finally{await context.close();}
}
(async()=>{let browser;try{browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});report.browser=browser.version();
 for(const [i,[width,height]] of [[667,375],[844,390],[1440,900]].entries())await standard(browser,width,height,i);
 await portraitAndRotation(browser);await reducedMotion(browser);report.inputs={'js/fx.js':sha(path.join(root,'js/fx.js')),'index.html':sha(path.join(root,'index.html'))};
 report.pass=report.cases.length===7&&report.errors.length===0&&report.external.length===0&&report.failed.length===0&&report.cases.every(r=>r.bytes>4000&&r.audit.queue===0&&!r.audit.overlaps.length&&!(r.audit.metrics.labelCollisionFallbacks||0))&&!!report.cuePoolReuse&&report.cuePoolReuse.after>report.cuePoolReuse.before&&!!report.reducedMotion?.switched?.reduced&&report.reducedMotion?.restored?.reduced===false;
 if(!report.pass)throw Error(JSON.stringify({errors:report.errors,external:report.external,failed:report.failed,cases:report.cases.map(x=>({viewport:[x.width,x.height],queue:x.audit.queue,bytes:x.bytes}))}));
 }catch(e){report.failure=String(e.stack||e);console.error(e);process.exitCode=1;}finally{if(browser)await browser.close();fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log((report.pass?'PASS ':'FAIL ')+path.relative(root,out));}})();
