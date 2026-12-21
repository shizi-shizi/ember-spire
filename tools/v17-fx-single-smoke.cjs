'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');
const root=path.resolve(__dirname,'..');
const input='/tmp/ember-spire-v17-fx-single.html';
const output=path.join(root,'reports','v17-fx-single-offline.json');
if(fs.existsSync(output))throw Error('refusing to overwrite the single-file smoke report');
const report={test:'v17 FX built single-file offline startup',input,offline:true,errors:[],external:[],failed:[],pass:false};
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
(async()=>{
 let browser,context;
 try{
  if(!fs.existsSync(input))throw Error('single-file build output is missing');
  report.bytes=fs.statSync(input).size;report.sha256=sha(input);
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  report.browser=browser.version();
  context=await browser.newContext({offline:true});
  const page=await context.newPage();
  page.on('pageerror',e=>report.errors.push(String(e)));
  page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push(r.url());});
  page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')report.failed.push({url:r.url(),error:r.failure()?.errorText});});
  await page.goto(pathToFileURL(input).href);
  await page.waitForFunction(()=>window.ES?.UI&&ES.fx);
  report.startup=await page.evaluate(()=>({version:ES.VERSION,selftest:ES.selftest().pass,backend:ES.fx.backend,phase:ES.UI.run?.phase||null}));
  report.pass=report.startup.selftest&&report.errors.length===0&&report.external.length===0&&report.failed.length===0;
  if(!report.pass)throw Error('single-file offline startup or request audit failed');
 }catch(e){report.failure=String(e.stack||e);process.exitCode=1;}
 finally{
  if(context)await context.close();
  if(browser)await browser.close();
  report.completed=new Date().toISOString();
  fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
  console.log((report.pass?'PASS ':'FAIL ')+path.relative(root,output));
 }
})();
