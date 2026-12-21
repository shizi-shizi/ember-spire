'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'../.tools/node_modules/playwright');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),phase=process.argv[2]==='after'?'after':'before',destDir=path.join(root,'shots','v17-audio',phase);
const report={test:'v17-audio-settings-'+phase,created:new Date().toISOString(),viewport:{width:844,height:390},external:[],failed:[],errors:[],pass:false};
(async()=>{
 fs.mkdirSync(destDir,{recursive:true});
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  report.browser=browser.version();
  const page=await browser.newPage({viewport:report.viewport,deviceScaleFactor:1,hasTouch:true});
  page.on('pageerror',e=>report.errors.push(String(e)));
  page.on('requestfailed',r=>report.failed.push([r.url(),r.failure()?.errorText]));
  await page.route(/^https?:/i,r=>{report.external.push(r.request().url());return r.abort();});
  await page.goto(pathToFileURL(path.join(root,'index.html')).href);
  await page.waitForFunction(()=>window.ES?.UI&&ES.audio);
  await page.mouse.click(16,16);await page.waitForFunction(()=>ES.audio.started);
  await page.evaluate(()=>{
   const E=ES,r=E.newRun('warden',443916,[],0);
   E.UI.meta.tutorialSeen=true;r.tutorial={active:false};r.current={id:'audio-settings-shot',type:'fight'};
   E.startBattle(r,['bat','sentry']);E.UI.run=r;E.UI.render();
  });
  await page.locator('[data-action="pause"]').click();
  await page.locator('.modal[role="dialog"]').waitFor();
  await page.waitForTimeout(180);
  await page.evaluate(()=>{const toast=document.querySelector('#toast');if(toast)toast.style.display='none';});
  const details=await page.evaluate(()=>({title:document.querySelector('.modal[role="dialog"]')?.getAttribute('aria-label'),volume:document.querySelector('[data-audio-volume]')?.value,value:document.querySelector('[data-audio-value]')?.textContent,controls:[...document.querySelectorAll('.modal [data-action]')].map(x=>x.textContent.trim())}));
  assert(details.title&&details.volume!==undefined&&details.controls.some(x=>/[♫音]/.test(x)),JSON.stringify(details));
  const file=path.join(destDir,'settings-844x390.png');
  await page.screenshot({path:file,animations:'disabled'});
  report.shot={file:path.relative(root,file),details,bytes:fs.statSync(file).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')};
  report.pass=report.external.length===0&&report.failed.length===0&&report.errors.length===0&&report.shot.bytes>10000;
  if(!report.pass)throw new Error('screenshot run had browser errors or external/failed requests');
  await page.close();
 }catch(e){report.failure=String(e.stack||e);process.exitCode=1;}
 finally{
  await browser.close();
  const reportFile=path.join(root,'reports','v17-audio-'+phase+'-shots.json');
  fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+String.fromCharCode(10));
  console.log(report.pass?'PASS '+path.relative(root,reportFile):'FAIL '+path.relative(root,reportFile));
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
