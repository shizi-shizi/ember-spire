'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('../.tools/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const out='shots/v12-integrate';fs.mkdirSync(out,{recursive:true});
const report={created:new Date().toISOString(),browser:null,captures:[],orientation:[],errors:[],external:[],failed:[],pass:false};
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
async function captureEdition(browser,edition,file){
 for(const [width,height] of [[667,375],[844,390],[1440,900],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,offline:true,reducedMotion:'reduce'}),page=await context.newPage();
  page.on('pageerror',e=>report.errors.push({edition,width,height,error:String(e)}));
  page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({edition,url:r.url()});});
  page.on('requestfailed',r=>report.failed.push({edition,url:r.url(),error:r.failure()?.errorText}));
  await page.addInitScript(()=>localStorage.setItem('emberspire.settings',JSON.stringify({muted:true,volume:.72,autoFullscreen:false})));
  await page.goto(pathToFileURL(path.resolve(file)).href);await page.waitForFunction(()=>ES?.UI&&ES?.VERSION);await page.waitForTimeout(250);
  await page.evaluate(()=>{const E=ES,r=E.newRun('warden',120012,[],0);E.UI.meta.tutorialSeen=true;r.tutorial={active:false};r.current={id:'v12-integrate-review',type:'fight'};r.act=2;E.startBattle(r,['cinderwinder','sentry']);r.battle.hand=['kilnscript','ashrake','kilnveil','guard','firstspark'].map(id=>E.card(r,id));r.battle.energy=4;r.battle.ember=5;r.battle.fx=[];E.UI.run=r;E.UI.render();});
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  await page.waitForFunction(()=>!document.querySelector('#toast.visible'),null,{timeout:12000});
  if(width>height){
   const layout=await page.evaluate(()=>({viewport:[innerWidth,innerHeight],body:[document.body.scrollWidth,document.body.scrollHeight],app:[document.querySelector('#app').scrollWidth,document.querySelector('#app').scrollHeight],screen:document.querySelector('.combat')?.getBoundingClientRect().toJSON(),portrait:document.querySelector('.rotate-overlay')?.hidden}));
   const fileOut=`${out}/${edition}-${width}x${height}-combat.png`;await page.screenshot({path:fileOut,animations:'disabled'});
   report.captures.push({edition,width,height,scene:'combat',file:fileOut,bytes:fs.statSync(fileOut).size,sha256:hash(fileOut),layout});
  }else{
   await page.waitForFunction(()=>!document.querySelector('.rotate-overlay').hidden&&document.querySelector('#app').inert);
   const turn=await page.evaluate(()=>ES.UI.run.battle.turn);await page.keyboard.press('Space');const pausedTurn=await page.evaluate(()=>ES.UI.run.battle.turn);
   const fileOut=`${out}/${edition}-${width}x${height}-portrait.png`;await page.screenshot({path:fileOut,animations:'disabled'});
   report.orientation.push({edition,width,height,guideVisible:true,appInert:true,turnBefore:turn,turnAfterSpace:pausedTurn,inputPaused:turn===pausedTurn,file:fileOut,sha256:hash(fileOut)});
   await page.setViewportSize({width:844,height:390});await page.waitForFunction(()=>document.querySelector('.rotate-overlay').hidden&&!document.querySelector('#app').inert);
   const resumed=await page.evaluate(()=>({turn:ES.UI.run.battle.turn,combat:!!document.querySelector('.combat')}));
   const restored=`${out}/${edition}-844x390-restored.png`;await page.screenshot({path:restored,animations:'disabled'});
   report.orientation.at(-1).restored=resumed;report.orientation.at(-1).restoredScreenshot=restored;report.orientation.at(-1).restoredSha256=hash(restored);
  }
  await context.close();
 }
}
(async()=>{let browser;try{browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});report.browser=browser.version();await captureEdition(browser,'before','versions/v11.html');await captureEdition(browser,'after','versions/v12.html');report.pass=report.errors.length===0&&report.external.length===0&&report.failed.length===0&&report.captures.length===6&&report.orientation.length===2&&report.orientation.every(x=>x.inputPaused&&x.restored.turn===1&&x.restored.combat);if(!report.pass)throw Error('capture/orientation checks failed');}catch(e){report.error=String(e.stack||e);console.error(e);process.exitCode=1;}finally{if(browser)await browser.close();fs.writeFileSync('reports/v12-integration-shots.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({pass:report.pass,captures:report.captures.length,orientation:report.orientation.length,errors:report.errors.length,external:report.external.length,failed:report.failed.length,error:report.error||null}));}})();
