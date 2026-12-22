'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),source=path.resolve(root,process.argv[2]||'versions/v18.html');
const phase=process.argv[3]||'before',output=path.join(root,'shots/v19-depth',phase);
const reportPath=path.join(root,'reports/v19-depth-'+phase+'-capture.json');
const sizes=[[667,375],[844,390],[1440,900],[390,844]];
const report={source:path.relative(root,source),phase,offline:true,screenshots:[],pageErrors:[],externalRequests:[],failedRequests:[],rotationRecovery:null,pass:false};
let browser;
(async()=>{try{
 assert(fs.existsSync(source),'source not found: '+source);
 fs.mkdirSync(output,{recursive:true});browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const record=async(page,label,width,height)=>{const target=path.join(output,label+'.png');await page.screenshot({path:target,animations:'disabled'});const bytes=fs.readFileSync(target);assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[width,height]);const geometry=await page.evaluate(()=>{const app=document.querySelector('#app'),overlay=document.querySelector('.rotate-overlay'),a=app?.getBoundingClientRect(),o=overlay?.getBoundingClientRect();return{viewport:[innerWidth,innerHeight],document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],app:a&&{x:a.x,y:a.y,width:a.width,height:a.height,inert:app.inert},rotationOverlay:overlay&&{hidden:overlay.hidden,x:o.x,y:o.y,width:o.width,height:o.height}};});report.screenshots.push({path:path.relative(root,target),label,width,height,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),geometry});};
 for(const [width,height] of sizes.slice(0,3)){
  const context=await browser.newContext({viewport:{width,height},offline:true,reducedMotion:'reduce'}),page=await context.newPage();page.setDefaultTimeout(12000);
  page.on('pageerror',e=>report.pageErrors.push(String(e)));page.on('request',r=>{if(/^https?:/i.test(r.url()))report.externalRequests.push(r.url());});page.on('requestfailed',r=>report.failedRequests.push({url:r.url(),error:r.failure()?.errorText}));
  await page.goto(pathToFileURL(source).href);await page.waitForFunction(()=>window.ES&&ES.UI);await record(page,'landscape-'+width+'x'+height,width,height);await context.close();
 }
 const [width,height]=sizes[3],context=await browser.newContext({viewport:{width,height},offline:true,reducedMotion:'reduce'}),page=await context.newPage();page.setDefaultTimeout(12000);
 page.on('pageerror',e=>report.pageErrors.push(String(e)));page.on('request',r=>{if(/^https?:/i.test(r.url()))report.externalRequests.push(r.url());});page.on('requestfailed',r=>report.failedRequests.push({url:r.url(),error:r.failure()?.errorText}));
 await page.goto(pathToFileURL(source).href);await page.waitForFunction(()=>window.ES&&ES.UI);
 const portrait=await page.evaluate(()=>{const overlay=document.querySelector('.rotate-overlay'),app=document.querySelector('#app');return{overlayPresent:!!overlay,overlayVisible:!!overlay&&!overlay.hidden,appInert:!!app&&app.inert};});
 assert(portrait.overlayPresent&&portrait.overlayVisible&&portrait.appInert,'portrait must pause gameplay behind rotation guide');
 await record(page,'portrait-block-'+width+'x'+height,width,height);
 await page.setViewportSize({width:844,height:390});await page.waitForFunction(()=>document.querySelector('.rotate-overlay').hidden&&!document.querySelector('#app').inert);
 await record(page,'rotation-recovered-844x390',844,390);report.rotationRecovery={from:[width,height],to:[844,390],samePage:true,restored:true};await context.close();
 assert.equal(report.pageErrors.length+report.externalRequests.length+report.failedRequests.length,0);assert.equal(report.screenshots.length,5);report.pass=true;
}catch(e){report.error=String(e.stack||e);process.exitCode=1;}finally{if(browser)await browser.close();fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({pass:report.pass,phase,captures:report.screenshots.length,rotationRecovery:report.rotationRecovery,pageErrors:report.pageErrors.length,externalRequests:report.externalRequests.length,failedRequests:report.failedRequests.length,error:report.error&&report.error.split(String.fromCharCode(10))[0]}));}})();
