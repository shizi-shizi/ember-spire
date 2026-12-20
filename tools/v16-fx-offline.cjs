'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');
const root=path.resolve(__dirname,'..');
const builds=['index.html',process.argv[2]||'shots/v16-fx/ember-spire-single.html'];
const report={test:'v16-fx offline, reduced motion and legacy saves',created:new Date().toISOString(),browser:'',cases:[],errors:[],external:[],failed:[],pass:false};
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
async function check(build,width,height,reduced){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,offline:true,reducedMotion:reduced?'reduce':'no-preference'});
 const page=await context.newPage(),errors=[],external=[],failed=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('request',r=>{if(/^https?:/i.test(r.url()))external.push(r.url());});
 page.on('requestfailed',r=>failed.push({url:r.url(),error:r.failure()?.errorText}));
 await page.goto(pathToFileURL(path.join(root,build)).href);
 await page.waitForFunction(()=>window.ES?.UI&&ES.fx);
 const startup=await page.evaluate(()=>({selftest:ES.selftest(),version:ES.VERSION,fx:ES.fx.backend,quality:ES.fx.quality}));
 if(!startup.selftest.pass)throw Error('selftest failed '+build);
 if(startup.fx.reduced!==reduced)throw Error('reduced motion mismatch '+build);
 const saves=[];
 for(const version of [1,2]){
  const legacyContext=await browser.newContext({viewport:{width,height},offline:true,reducedMotion:reduced?'reduce':'no-preference'});
  const legacyPage=await legacyContext.newPage();
  legacyPage.on('pageerror',e=>errors.push(String(e)));
  legacyPage.on('request',r=>{if(/^https?:/i.test(r.url()))external.push(r.url());});
  legacyPage.on('requestfailed',r=>failed.push({url:r.url(),error:r.failure()?.errorText}));
  await legacyPage.goto(pathToFileURL(path.join(root,build)).href);
  await legacyPage.waitForFunction(()=>window.ES?.UI&&ES.fx);
  const fixture=await legacyPage.evaluate(version=>{
   const E=ES,r=E.newRun('warden',741000+version,[],0),fight=r.map.flat().find(n=>n.type==='fight');
   if(!E.visit(r,fight.id)||r.phase!=='battle')throw Error('could not create legacy battle fixture');
   r.battle.fx=[];r.battle.energy=5;
   r.saveVersion=version;r.version=version;delete r.challenge;
   if(version===1){delete r.eventsSeen;delete r.removals;delete r.deathCause;delete r.difficulty;delete r.unlocks;}
   if(!E.store.set('run',r))throw Error('could not write legacy fixture');
   return{seed:r.seed,phase:r.phase,hand:r.battle.hand.length,storedSeed:E.store.get('run')?.seed};
  },version);
  if(fixture.storedSeed!==fixture.seed)throw Error('legacy fixture write mismatch '+JSON.stringify(fixture));
  await legacyPage.reload();await legacyPage.waitForFunction(()=>window.ES?.UI);
  const resumed=await legacyPage.evaluate(()=>{const r=ES.UI.run;return{valid:ES.validSave(r),schema:r?.saveVersion,version:r?.version,seed:r?.seed,phase:r?.phase,hand:r?.battle?.hand?.length};});
  if(!resumed.valid||resumed.schema!==3||resumed.seed!==fixture.seed||resumed.phase!=='battle')throw Error('legacy save recovery failed '+JSON.stringify({build,version,fixture,resumed}));
  await legacyPage.evaluate(()=>ES.UI.action('continue'));
  if(await legacyPage.locator('.combat').count()!==1)throw Error('legacy battle did not resume in '+build);
  saves.push({sourceSchema:version,...fixture,...resumed,continued:true});
  await legacyContext.close();
 }
 const fx=await page.evaluate(async reduced=>{
  const E=ES,r=E.newRun('warden',741099,[],0);r.tutorial={active:false};E.UI.meta.tutorialSeen=true;r.current={id:'offline-fx',type:'fight'};E.startBattle(r,['bat','sentry']);E.UI.run=r;const target=r.battle.enemies[0].uid;
  r.battle.status.burn=2;r.battle.block=4;
  r.battle.fx=[{type:'damage',target,n:31,attack:true,source:'hero',tier:'ember',crit:true}];
  E.UI.render();
  const number=document.querySelector('.damage-float.v9-beat');
  r.battle.fx=[{type:'status',target:'hero',n:'余烬脉冲'},{type:'status',target:'hero',n:'脉冲回环'},{type:'status',target:'hero',n:'脉鸣铃'},{type:'status',target:'hero',n:'回环炭芯'},{type:'status',target:'hero',n:'拾灰秤'},{type:'status',target:'hero',n:'封火匣'}];E.UI.render();
  const b=r.battle,uid=b.hand[0].uid;b.recoveryTurn=b.turn;b.ashdialTurn=b.turn;b.fx=[{type:'status',target:'hero',n:'余烬脉冲'}];E.fx.cardPlay(uid,b.enemies[0].uid);E.UI.render();E.UI.toast('成就达成 · 脉环初鸣');await new Promise(resolve=>requestAnimationFrame(resolve));
  const pulseNodes=[...document.querySelectorAll('[data-fx]')].map(e=>e.dataset.fx);
  const weekKey=E.weekKey('2026-12-17'),weekly=E.newRun('warden',E.weeklySeed(weekKey),[],0,{type:'weekly',weekKey});weekly.tutorial={active:false};const done=weekly.map.flat().find(n=>n.row===0);done.done=true;weekly.floor=0;weekly.lane=done.lane;weekly.current=done;weekly.phase='map';E.UI.run=weekly;E.UI.render();
  return{reduced:ES.fx.backend.reduced,ambient:!!document.querySelector('#ember-particles,#native-embers'),number:number?.textContent||'',numberAnimations:number?.getAnimations().length||0,anticipation:!!document.querySelector('[data-fx="impact-anticipation"]'),aura:!!document.querySelector('.v10-status-aura'),auraAnimation:document.querySelector('.v10-status-aura')?.getAnimations().length||0,quality:ES.fx.quality.tier,signals:{emberPulse:ES.fx.metrics.emberPulse||0,pulseLoop:ES.fx.metrics.pulseLoop||0,pulseBellProc:ES.fx.metrics.pulseBellProc||0,loopcinderProc:ES.fx.metrics.loopcinderProc||0,ashdialProc:ES.fx.metrics.ashdialProc||0,rekindleMilestone:ES.fx.metrics.rekindleMilestone||0,salvageScaleProc:ES.fx.metrics.salvageScaleProc||0,emberCasketProc:ES.fx.metrics.emberCasketProc||0,weeklyTrail:ES.fx.metrics.weeklyTrail||0,pulseNodes},challenge:weekly.challenge};
 },reduced);
 if(!fx.number||fx.reduced!==reduced)throw Error('FX fallback missing in '+build);
 if(!fx.challenge||fx.signals.emberPulse<1||fx.signals.pulseLoop<1||fx.signals.pulseBellProc<1||fx.signals.loopcinderProc<1||fx.signals.ashdialProc<1||fx.signals.rekindleMilestone<1||fx.signals.salvageScaleProc<1||fx.signals.emberCasketProc<1)throw Error('v14 signal missing in '+build+' '+JSON.stringify(fx));
 if(!reduced&&(!fx.signals.weeklyTrail||!fx.signals.pulseNodes.includes('ember-pulse-wave')||!fx.signals.pulseNodes.includes('pulse-loop-echo')||!fx.signals.pulseNodes.includes('pulsebell-return')||!fx.signals.pulseNodes.includes('loopcinder-return')||!fx.signals.pulseNodes.includes('ashdial-pulse')||!fx.signals.pulseNodes.includes('rekindle-milestone-label')))throw Error('v14 visual cue missing in '+build+' '+JSON.stringify(fx));
 if(reduced&&fx.signals.pulseNodes.some(name=>/pulse|salvage|casket|weekly|loopcinder|ashdial|rekindle-milestone/i.test(name)))throw Error('reduced motion v14 cue still animates '+JSON.stringify(fx.signals.pulseNodes));
 if(reduced&&(fx.ambient||fx.numberAnimations||fx.anticipation||fx.auraAnimation||fx.quality!=='reduced'))throw Error('reduced motion still animates '+JSON.stringify(fx));
 if(errors.length||external.length||failed.length)throw Error(JSON.stringify({errors,external,failed}));
 const row={build,width,height,reduced,version:startup.version,selftestChecks:startup.selftest.checks.length,backend:startup.fx,quality:startup.quality.tier,legacySaves:saves,fx,errors,external,failed};
 report.cases.push(row);fs.writeFileSync(path.join(root,'reports','v16-fx-offline.json'),JSON.stringify(report,null,2)+'\n');await context.close();return row;
}
let browser;
(async()=>{try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});report.browser=browser.version();
 for(const build of builds)for(const [width,height] of [[844,390],[667,375]])for(const reduced of [true,false])await check(build,width,height,reduced);
 report.sha256=Object.fromEntries([...builds,'js/fx.js','tools/v16-fx-offline.cjs'].map(f=>[f,sha(f)]));
 report.pass=report.cases.length===builds.length*2*2&&report.errors.length===0&&report.external.length===0&&report.failed.length===0;
}catch(e){report.failure=String(e.stack||e);console.error(e);process.exitCode=1;}finally{
 if(browser)await browser.close();
 fs.writeFileSync(path.join(root,'reports','v16-fx-offline.json'),JSON.stringify(report,null,2)+'\n');
 console.log(report.pass?'PASS reports/v16-fx-offline.json':'FAIL reports/v16-fx-offline.json');
}})();
