'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');
const root=path.resolve(__dirname,'..'),mode=process.argv[2]||'after';
if(!['before','after'].includes(mode))throw Error('usage: node tools/v17-fx-shots.cjs before|after');
const out=path.join(root,'shots','v17-fx',mode);fs.mkdirSync(out,{recursive:true});
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const report={test:'v17 FX feedback, rotation, reduced-motion and geometry',mode,created:new Date().toISOString(),browser:'',cases:[],errors:[],external:[],failed:[],pass:false};
function assert(value,message){if(!value)throw Error(message);}
async function ready(page,width,height,reduced=false){
 await page.setViewportSize({width,height});page.setDefaultTimeout(10000);page.setDefaultNavigationTimeout(15000);
 await page.goto(pathToFileURL(path.join(root,'index.html')).href);
 await page.waitForFunction(()=>window.ES?.UI&&ES.fx);
 await page.evaluate(()=>{const nativeTimeout=window.setTimeout.bind(window);window.setTimeout=(callback,delay,...args)=>nativeTimeout(callback,typeof callback==='function'&&String(callback).includes('retire(')?Math.max(Number(delay)||0,2200):delay,...args);const freeze=node=>{if(!(node instanceof Element))return;const targets=[];if(node.matches('[data-fx],.v8-flight'))targets.push(node);targets.push(...node.querySelectorAll('[data-fx],.v8-flight'));for(const target of targets)for(const animation of target.getAnimations({subtree:true})){const timing=animation.effect?.getTiming(),duration=Number(timing?.duration);if(Number.isFinite(duration)&&duration>0)try{animation.pause();animation.currentTime=(Number(timing.delay)||0)+Math.min(110,duration*.34);}catch(e){}}};const observer=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(freeze)));observer.observe(document.body,{childList:true,subtree:true});window.__v17CaptureObserver=observer;});
 return page.evaluate(()=>({version:ES.VERSION,selftest:ES.selftest().pass,backend:ES.fx.backend}));
}
async function battle(page,seed){return page.evaluate(seed=>{
 const E=ES,r=E.newRun('warden',seed,[],0);r.tutorial={active:false};E.UI.meta.tutorialSeen=true;
 r.current={id:'v17-fx-'+seed,type:'fight'};E.startBattle(r,['bat','sentry']);E.UI.run=r;
 r.battle.energy=10;r.battle.fx=[];E.UI.render();return{hero:r.hp,enemies:r.battle.enemies.map(e=>e.uid),turn:r.battle.turn};
},seed);}
async function feedback(page,phase=true){return page.evaluate(phase=>{
 const E=ES,r=E.UI.run,b=r.battle,target=b.enemies[0].uid;
 if(phase){r.current.type='boss';b.enemies[0].phase=(b.enemies[0].phase||1)+1;}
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
 );E.UI.render();return{target,queue:b.fx.length,metrics:{...E.fx.metrics}};
},phase);}
async function geometry(page){return page.evaluate(()=>{
 const box=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom,text:(e.textContent||'').trim().slice(0,50),kind:e.dataset.fx||e.className};};
 const visible=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>.08&&r.width>0&&r.height>0;};
 const labels=[...document.querySelectorAll('.damage-float,.turn-banner,[data-fx]')].filter(visible).map(box);
 const critical=[...document.querySelectorAll('.hp-track,.intent,.enemy-name,.hand .card,.resources .pile-btn,.energy-orb,.ember-count')].filter(visible).map(box);
 const overlaps=[];for(const a of labels.filter(x=>String(x.kind).includes('damage-float')))for(const b of critical){const w=Math.max(0,Math.min(a.right,b.right)-Math.max(a.x,b.x)),h=Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y));if(w*h>12)overlaps.push({label:a.text,kind:b.kind,area:Math.round(w*h)});}
 return{viewport:{width:innerWidth,height:innerHeight},scrollWidth:document.documentElement.scrollWidth,labels,critical,overlaps,queue:ES.UI.run?.battle?.fx?.length||0,phaseTransitions:ES.fx.metrics.phaseTransition||0,active:ES.fx.activeCount};
});}
async function capture(page,name,width,height,details){
 await page.waitForTimeout(520);const audit=await geometry(page);
 const file=path.join(out,`${width}x${height}-${name}.png`);await page.screenshot({path:file,animations:'allow'});
 const bytes=fs.statSync(file).size;assert(bytes>4000,'empty screenshot '+file);
 const row={name,width,height,file:path.relative(root,file),bytes,sha256:sha(file),details,audit};report.cases.push(row);return row;
}
async function standard(browser,width,height,index){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,offline:true,reducedMotion:'no-preference'}),page=await context.newPage();
 page.on('pageerror',e=>report.errors.push({width,height,error:String(e)}));
 page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({width,height,url:r.url()});});
 page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')report.failed.push({width,height,url:r.url(),error:r.failure()?.errorText});});
 try{const startup=await ready(page,width,height);assert(startup.selftest,'selftest failed at '+width+'x'+height);const fixture=await battle(page,770100+index);const details=await feedback(page,true);
  await page.waitForFunction(()=>document.querySelectorAll('.damage-float').length>=7,null,{timeout:5000});
  const row=await capture(page,'combat-feedback',width,height,{startup,fixture,details});
  assert(row.audit.queue===0,'FX queue not drained at '+width+'x'+height);
  assert(row.audit.scrollWidth<=width+1,'horizontal overflow at '+width+'x'+height);
 }finally{await context.close();}
}
async function rotation(browser){
 const context=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,offline:true,reducedMotion:'no-preference'}),page=await context.newPage();
 page.on('pageerror',e=>report.errors.push({case:'rotation',error:String(e)}));
 page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({case:'rotation',url:r.url()});});
 page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')report.failed.push({case:'rotation',url:r.url(),error:r.failure()?.errorText});});
 try{await ready(page,844,390);const fixture=await battle(page,770200);const details=await feedback(page,true);
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(220);
  const portrait=await capture(page,'rotation-portrait',390,844,{fixture,details,orientation:'landscape-to-portrait'});
  await page.setViewportSize({width:844,height:390});await page.waitForTimeout(220);
  const landscape=await capture(page,'rotation-recovered',844,390,{fixture,details,orientation:'portrait-to-landscape'});
  const state=await page.evaluate(()=>({phase:ES.UI.run.phase,uid:ES.UI.run.battle.enemies[0]?.uid,viewport:{width:innerWidth,height:innerHeight}}));
  assert(state.phase==='battle'&&state.uid===fixture.enemies[0]&&state.viewport.width===844&&state.viewport.height===390,'rotation did not restore live battle');
  portrait.details.recovered=state;landscape.details.recovered=state;
 }finally{await context.close();}
}
async function reduced(browser,width,height,index){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,offline:true,reducedMotion:'reduce'}),page=await context.newPage();
 page.on('pageerror',e=>report.errors.push({case:'reduced',width,height,error:String(e)}));
 page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({case:'reduced',width,height,url:r.url()});});
 page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')report.failed.push({case:'reduced',width,height,url:r.url(),error:r.failure()?.errorText});});
 try{await ready(page,width,height,true);const fixture=await battle(page,770300+index);const details=await feedback(page,true);
  const staticAudit=await page.evaluate(()=>({reduced:ES.fx.backend.reduced,quality:ES.fx.quality.tier,animations:[...document.querySelectorAll('.damage-float,[data-fx="phase-shift-static"]')].flatMap(e=>e.getAnimations()).length,labels:[...document.querySelectorAll('.damage-float')].map(e=>e.textContent),phaseCues:[...document.querySelectorAll('[data-fx="phase-shift-static"]')].map(e=>e.textContent),metrics:{...ES.fx.metrics}}));
  const row=await capture(page,'reduced-motion',width,height,{fixture,details,staticAudit});
  assert(staticAudit.reduced&&staticAudit.quality==='reduced','reduced motion not active');
  assert(staticAudit.animations===0,'reduced motion started FX animations');
  if(mode==='after')assert(staticAudit.labels.some(t=>t.includes('余烬脉冲'))&&staticAudit.labels.some(t=>t.includes('脉冲回环'))&&staticAudit.labels.some(t=>t.includes('回环炭芯'))&&staticAudit.phaseCues.some(t=>t.includes('塔主二相')),'reduced-motion proc/phase labels missing');
  assert(row.audit.queue===0,'reduced-motion FX queue not drained');
 }finally{await context.close();}
}
(async()=>{let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});report.browser=browser.version();
 for(const [i,[w,h]] of [[667,375],[844,390],[1440,900],[390,844]].entries())await standard(browser,w,h,i);
 await rotation(browser);await reduced(browser,667,375,0);await reduced(browser,390,844,1);
 report.sha256={'js/fx.js':sha(path.join(root,'js/fx.js')),'tools/v17-fx-shots.cjs':sha(__filename)};
 report.pass=report.cases.length===8&&report.errors.length===0&&report.external.length===0&&report.failed.length===0;
 if(!report.pass)throw Error(JSON.stringify({errors:report.errors,external:report.external,failed:report.failed}));
 }catch(e){report.failure=String(e.stack||e);console.error(e);process.exitCode=1;}finally{if(browser)await browser.close();
 fs.writeFileSync(path.join(root,'reports',`v17-fx-${mode}-shots.json`),JSON.stringify(report,null,2)+'\n');
 console.log(report.pass?`PASS reports/v17-fx-${mode}-shots.json`:`FAIL reports/v17-fx-${mode}-shots.json`);}})();
