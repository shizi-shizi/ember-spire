'use strict';
// Diagnostic runtime ablations only. These are never frame-budget acceptance.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');
const scenarios={
 shipped:'',
 opaqueCanvas:'#ember-particles,#native-embers{opacity:1!important;contain:strict}',
 localLight:'.combat.scene .v6-atmosphere i{mix-blend-mode:normal!important;transform:none!important;will-change:opacity!important}',
 cachedActors:'.combat.scene .portrait>img{will-change:transform}',
 containedScene:'.combat.scene{contain:layout paint style}.combat.scene .portrait{isolation:isolate}',
 noAmbientDiagnostic:'#ember-particles,#native-embers{visibility:hidden!important}',
 flatLightDiagnostic:'.combat.scene .v6-atmosphere{display:none!important}',
 combined:'#ember-particles,#native-embers{opacity:1!important;contain:strict}.combat.scene .v6-atmosphere i{mix-blend-mode:normal!important;transform:none!important;will-change:opacity!important}.combat.scene .portrait>img{will-change:transform}.combat.scene{contain:layout paint style}'
};
const report={created:new Date().toISOString(),purpose:'CPU/render bottleneck attribution. Runtime ablations, no acceptance claim; shared-host load retained. Removing layers in diagnostic cases is not a proposed visual change.',results:[],errors:[],external:[],failed:[]};
const out='reports/v16-art-render-lab-r10.json';
const save=()=>fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
const host=()=>({load:os.loadavg(),pressure:fs.readFileSync('/proc/pressure/cpu','utf8').trim()});
(async()=>{let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 for(const [name,css] of Object.entries(scenarios)){
  const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true});
  page.on('pageerror',e=>report.errors.push(String(e)));page.on('requestfailed',r=>report.failed.push(r.url()));
  await page.route(/^https?:/i,r=>{report.external.push(r.request().url());return r.abort()});
  await page.goto(pathToFileURL(path.resolve('index.html')).href);await page.waitForFunction(()=>window.ES?.UI&&ES.fx&&ES.audio);
  await page.keyboard.press('Shift');await page.waitForFunction(()=>ES.audio.started);
  await page.evaluate(()=>{const E=ES,r=E.newRun('warden',909090,[],0);r.tutorial={active:false};E.UI.meta.tutorialSeen=true;r.current={id:'v16-perf',type:'fight'};E.startBattle(r,['bat','sentry']);r.battle.fx=[];E.UI.run=r;E.UI.render()});
  if(css)await page.addStyleTag({content:css});
  await page.evaluate(async()=>Promise.all([...document.images].map(i=>i.decode())));await page.waitForTimeout(4000);
  const start=host();
  const data=await page.evaluate(()=>new Promise(resolve=>{const times=[];let begin;function frame(t){if(!begin)begin=t;times.push(t);if(t-begin<5200)requestAnimationFrame(frame);else{const deltas=times.slice(1).map((t,i)=>t-times[i]),sorted=[...deltas].sort((a,b)=>a-b);resolve({rawTimes:times,p95:sorted[Math.ceil(sorted.length*.95)-1],frames:deltas.length,quality:ES.fx.quality,animations:document.getAnimations().filter(a=>a.playState==='running').length})}}requestAnimationFrame(frame)}));
  report.results.push({name,css,start,end:host(),...data});save();console.log(JSON.stringify({name,p95:data.p95,frames:data.frames,quality:data.quality.tier}));await page.close();
 }
}catch(e){report.error=String(e.stack||e);process.exitCode=1}finally{if(browser)await browser.close();report.finished=new Date().toISOString();save()}})();
