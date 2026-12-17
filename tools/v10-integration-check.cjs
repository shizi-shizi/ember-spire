'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');

const builds=['index.html','versions/v10.html'];
const report={test:'v10 integrated UI/audio/orientation/offline',cases:[],errors:[],external:[],failed:[],pass:false};
let browser;

async function checkBuild(file){
 const context=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,offline:true});
 const page=await context.newPage(),label=file;
 page.on('pageerror',error=>report.errors.push({label,error:String(error)}));
 page.on('request',request=>{if(/^https?:/i.test(request.url()))report.external.push({label,url:request.url()});});
 page.on('requestfailed',request=>report.failed.push({label,url:request.url(),error:request.failure()?.errorText}));
 await page.goto(pathToFileURL(path.resolve(file)).href);
 await page.waitForFunction(()=>window.ES?.UI&&ES.audio&&ES.fx);
 const initial=await page.evaluate(()=>({version:ES.VERSION,scene:ES.audio.currentScene,saveVersion:ES.SAVE_VERSION}));
 assert.equal(initial.version,'10.0.0');
 assert.equal(initial.saveVersion,3);
 assert.equal(initial.scene,'menu');

 const scenes=await page.evaluate(()=>{
  const E=ES,r=E.newRun('warden',887766,[],0);r.tutorial={active:false};r.current={type:'fight'};
  E.UI.run=r;E.UI.render();const map=E.audio.currentScene;
  E.startBattle(r,['sentry']);E.UI.run=r;E.UI.render();const battle=E.audio.currentScene;
  r.current.type='elite';E.UI.render();const elite=E.audio.currentScene;
  r.current.type='boss';E.UI.render();const boss=E.audio.currentScene;
  r.hp=Math.max(1,Math.floor(r.maxHp*.2));E.UI.render();const lowHp=E.audio.currentScene;
  return{map,battle,elite,boss,lowHp};
 });
 assert.deepEqual(scenes,{map:'map',battle:'battle',elite:'elite',boss:'boss',lowHp:'lowHP'});

 await page.evaluate(()=>ES.UI.action('pause'));
 let settingsScreenshot=null;
 if(file==='index.html'){
  settingsScreenshot='shots/v10-audio/settings-844x390.png';
  fs.mkdirSync(path.dirname(settingsScreenshot),{recursive:true});
  await page.waitForFunction(()=>!document.querySelector('#toast.visible'),null,{timeout:10000});
  await page.waitForTimeout(180);
  await page.screenshot({path:settingsScreenshot,animations:'disabled'});
 }
 const dynamics=page.locator('[data-audio-reduced-dynamics]');
 assert.equal(await dynamics.count(),1);
 await dynamics.check();
 const persisted=await page.evaluate(()=>({reducedDynamics:ES.audio.reducedDynamics,stored:JSON.parse(localStorage.getItem('emberspire.settings'))?.reducedDynamics}));
 assert.deepEqual(persisted,{reducedDynamics:true,stored:true});
 await page.reload();await page.waitForFunction(()=>window.ES?.UI&&ES.audio);
 await page.evaluate(()=>ES.UI.action('pause'));
 const settingsAfterReload=await page.locator('[data-audio-reduced-dynamics]').isChecked();
 assert.equal(settingsAfterReload,true);

 const hitTier=await page.evaluate(async()=>{
  const E=ES,r=E.newRun('warden',887767,[],0);r.tutorial={active:false};r.current={type:'fight'};E.startBattle(r,['sentry']);
  E.UI.run=r;const calls=[],original=E.audio.sfx;E.audio.sfx=(kind,options)=>{calls.push({kind,options:options||{}});return true;};
  r.battle.fx=[{type:'damage',target:r.battle.enemies[0].uid,n:30,attack:true,source:'hero'}];E.UI.render();
  await new Promise(resolve=>setTimeout(resolve,260));E.audio.sfx=original;
  return calls.find(call=>call.kind==='hit')||null;
 });
 assert.equal(hitTier?.options?.tier,2);

 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(120);
 const portrait=await page.evaluate(()=>({prompt:!document.querySelector('.rotate-overlay').hidden,inert:document.querySelector('#app').inert}));
 assert.deepEqual(portrait,{prompt:true,inert:true});
 await page.setViewportSize({width:844,height:390});await page.waitForTimeout(120);
 const landscape=await page.evaluate(()=>({prompt:!document.querySelector('.rotate-overlay').hidden,inert:document.querySelector('#app').inert,combat:!!document.querySelector('.combat')}));
 assert.deepEqual(landscape,{prompt:false,inert:false,combat:true});

 report.cases.push({file,initial,scenes,persisted,settingsAfterReload,settingsScreenshot,hitTier,portrait,landscape});
 await context.close();
}

(async()=>{
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  report.browser=browser.version();
  for(const file of builds)await checkBuild(file);
  report.pass=report.errors.length===0&&report.external.length===0&&report.failed.length===0;
  if(!report.pass)throw new Error('integrated browser acceptance failed');
 }catch(error){report.failure=String(error.stack||error);process.exitCode=1;}
 finally{
  if(browser)await browser.close();
  fs.writeFileSync('reports/v10-integration-browser.json',JSON.stringify(report,null,2)+'\n');
  console.log(report.pass?'PASS reports/v10-integration-browser.json':'FAIL reports/v10-integration-browser.json');
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
