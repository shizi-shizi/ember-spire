'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const report={created:new Date().toISOString(),browser:browser.version(),shots:[],errors:[],external:[],failed:[]};
 try{
  for(const [edition,file] of [['v8','versions/v8.html'],['v9','index.html']])for(const [width,height,label] of [[844,390,'landscape-844x390'],[667,375,'landscape-667x375'],...(edition==='v9'?[[1440,900,'desktop-1440x900']]:[]),[390,844,'portrait-390x844']]){
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true});
   page.on('pageerror',e=>report.errors.push({edition,label,error:String(e)}));
   page.on('requestfailed',r=>report.failed.push({edition,label,url:r.url(),error:r.failure()?.errorText}));
   await page.route(/^https?:/i,r=>{report.external.push({edition,label,url:r.request().url()});return r.abort()});
   await page.goto(pathToFileURL(path.resolve(file)).href);await page.waitForFunction(()=>window.ES?.UI);await page.waitForTimeout(250);
   await page.evaluate(()=>{localStorage.setItem('emberspire.settings',JSON.stringify({muted:true,volume:.42,autoFullscreen:false}));const E=ES;E.UI.meta.tutorialSeen=true;const r=E.newRun('warden',909090,[],0);r.tutorial={active:false};r.current={id:'v9-review',type:'fight'};E.startBattle(r,['bat','sentry']);E.UI.run=r;E.UI.render();});
   await page.waitForTimeout(350);const out='shots/v9-integration/'+edition+'-'+label+'.png';fs.mkdirSync(path.dirname(out),{recursive:true});await page.screenshot({path:out,animations:'disabled'});
   report.shots.push({edition,viewport:{width,height},file:out,bytes:fs.statSync(out).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex')});await page.close();
  }
 }catch(e){report.error=String(e.stack||e);process.exitCode=1}finally{await browser.close();fs.writeFileSync('reports/v9-integration-shots.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({shots:report.shots.length,errors:report.errors.length,external:report.external.length,failed:report.failed.length,error:report.error||null}));if(report.errors.length||report.external.length||report.failed.length)process.exitCode=1}
})();
