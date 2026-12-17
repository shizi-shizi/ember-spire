'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');
const root=path.resolve(__dirname,'..'),report={test:'v10-fx mute preference',created:new Date().toISOString(),errors:[],external:[],pass:false};
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
(async()=>{let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,reducedMotion:'no-preference'});
 page.on('pageerror',e=>report.errors.push(String(e)));
 await page.route(/^https?:/i,r=>{report.external.push(r.request().url());return r.abort();});
 await page.goto(pathToFileURL(path.join(root,'index.html')).href);
 await page.waitForFunction(()=>window.ES?.UI&&ES.audio&&ES.fx);
 await page.keyboard.press('Shift');await page.waitForFunction(()=>ES.audio.started);
 report.result=await page.evaluate(()=>{
  const E=ES,r=E.newRun('warden',741010,[],0);r.tutorial={active:false};E.UI.meta.tutorialSeen=true;r.current={id:'mute-proof',type:'fight'};E.startBattle(r,['bat','sentry']);E.UI.run=r;E.UI.render();
  E.audio.muted=true;const mutedSfx=E.audio.sfx('hit'),mutedDuck=E.audio.duck(.5,260);
  const uid=r.battle.hand[1].uid;E.burnCard(r,uid);E.fx.burn(uid);E.UI.render();
  return{muted:E.audio.muted,mutedSfx,mutedDuck,visualBurns:E.fx.metrics.burnCard||0,visualFlight:E.fx.metrics.burnFlight||0,activeFx:E.fx.activeCount,clone:!!document.querySelector('.flying-card.fx-card-burn')};
 });
 await page.waitForTimeout(140);
 report.result.cloneVisibleAfter140ms=await page.locator('.flying-card.fx-card-burn').count()>0;
 report.pass=report.result.muted&&report.result.mutedSfx===false&&report.result.mutedDuck===false&&report.result.visualBurns>0&&report.result.visualFlight>0&&report.result.cloneVisibleAfter140ms&&!report.errors.length&&!report.external.length;
 if(!report.pass)throw Error('mute/visual fallback mismatch '+JSON.stringify(report));
 report.browser=browser.version();report.sha256=Object.fromEntries(['js/fx.js','js/audio.js','tools/v10-fx-settings.cjs'].map(f=>[f,hash(f)]));
}catch(e){report.failure=String(e.stack||e);console.error(e);process.exitCode=1;}finally{
 if(browser)await browser.close();fs.writeFileSync(path.join(root,'reports/v10-fx-settings.json'),JSON.stringify(report,null,2)+'\n');console.log(report.pass?'PASS reports/v10-fx-settings.json':'FAIL reports/v10-fx-settings.json');
}})();
