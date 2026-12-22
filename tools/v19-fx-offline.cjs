'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');
const root=path.resolve(__dirname,'..'),single=path.join(root,'versions/v19.html');
const report={created:new Date().toISOString(),test:'v19 FX offline folder and single-file runtime',offline:true,inputs:[],cases:[],errors:[],external:[],failed:[],pass:false};
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function monitor(page,label){page.on('pageerror',e=>report.errors.push({label,error:String(e)}));page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({label,url:r.url()});});page.on('requestfailed',r=>report.failed.push({label,url:r.url(),error:r.failure()?.errorText}));}
async function exercise(browser,file,reduced){
 const label=path.basename(file)+(reduced?'-reduced':''),context=await browser.newContext({viewport:{width:667,height:375},offline:true,deviceScaleFactor:1,reducedMotion:reduced?'reduce':'no-preference'}),page=await context.newPage();monitor(page,label);
 try{await page.addInitScript(()=>{localStorage.clear();localStorage.setItem('emberspire.settings',JSON.stringify({autoFullscreen:false,muted:true}));});
  await page.goto(pathToFileURL(file).href);await page.waitForFunction(()=>window.ES?.UI&&ES.fx);
  const startup=await page.evaluate(()=>{const E=ES,r=E.newRun('warden',190122,[],0);r.tutorial={active:false};E.UI.meta.tutorialSeen=true;r.current={id:'v19-fx-offline',type:'fight'};E.startBattle(r,['bat','sentry']);for(const e of r.battle.enemies)e.phase=1;r.battle.energy=10;r.battle.fx=[];E.UI.run=r;E.UI.render();return{version:E.VERSION,selftest:E.selftest().pass,reduced:E.fx.backend.reduced};});
  const batch=await page.evaluate(()=>{const E=ES,r=E.UI.run,b=r.battle,target=b.enemies[0].uid;b.fx.push({type:'damage',target,n:8,attack:true,source:'hero'},{type:'damage',target,n:8,attack:true,source:'hero'},{type:'damage',target,n:29,attack:true,source:'hero',tier:'ember'},{type:'status',target:'hero',n:'余烬脉冲'});E.UI.render();return[...document.querySelectorAll('.damage-float[data-fx-sequence]')].map(e=>({sequence:e.dataset.fxSequence,source:e.dataset.fxSource,cumulative:e.dataset.fxCumulative}));});
  await page.waitForFunction(()=>!ES.UI.run?.battle?.fx?.length);await page.waitForTimeout(500);
  const state=await page.evaluate(()=>({queue:ES.UI.run.battle.fx.length,reduced:ES.fx.backend.reduced,quality:ES.fx.quality.tier,traces:[...document.querySelectorAll('.damage-float[data-fx-sequence]')].map(e=>({sequence:e.dataset.fxSequence,source:e.dataset.fxSource,cumulative:e.dataset.fxCumulative})),running:[...document.getAnimations()].filter(a=>a.playState==='running').length,active:ES.fx.activeCount,metrics:{...ES.fx.metrics}}));
  const pass=startup.version==='19.0.0'&&startup.selftest&&startup.reduced===reduced&&state.queue===0&&['1/3','2/3','3/3'].every(n=>batch.some(x=>x.sequence===n&&x.source==='我方'&&x.cumulative))&&(!reduced||state.running===0);
  report.cases.push({label,file:path.relative(root,file),reduced,bytes:fs.statSync(file).size,sha256:sha(file),startup,batch,state,pass});
  if(!pass)throw Error('offline FX behavior failed: '+label);
 }finally{await context.close();}
}
(async()=>{let browser;try{if(!fs.existsSync(single))throw Error('single-file build output missing: '+single);report.inputs=[{file:'index.html',sha256:sha(path.join(root,'index.html'))},{file:path.relative(root,single),sha256:sha(single)}];
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});report.browser=browser.version();
 await exercise(browser,path.join(root,'index.html'),false);await exercise(browser,single,false);await exercise(browser,single,true);
 report.pass=report.cases.length===3&&report.cases.every(c=>c.pass)&&!report.errors.length&&!report.external.length&&!report.failed.length;
 }catch(e){report.failure=String(e.stack||e);console.error(e);process.exitCode=1;}finally{if(browser)await browser.close();report.completed=new Date().toISOString();fs.writeFileSync(path.join(root,'reports/v19-fx-offline.json'),JSON.stringify(report,null,2)+'\n');console.log((report.pass?'PASS ':'FAIL ')+'reports/v19-fx-offline.json');}})();
