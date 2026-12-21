'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),source=path.resolve(root,process.argv[2]||'versions/v17.html');
const output=path.join(root,'shots/v17-depth/after'),sizes=[[667,375],[844,390],[1440,900],[390,844]];
const report={source:path.relative(root,source),offline:true,screenshots:[],pageErrors:[],externalRequests:[],failedRequests:[],rotationRecovery:null,pass:false};
let browser;
(async()=>{try{
 fs.mkdirSync(output,{recursive:true});browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [width,height] of sizes){
  const context=await browser.newContext({viewport:{width,height},offline:true,reducedMotion:'reduce'}),page=await context.newPage();page.setDefaultTimeout(12000);
  page.on('pageerror',e=>report.pageErrors.push(String(e)));
  page.on('request',r=>{if(/^https?:/i.test(r.url()))report.externalRequests.push(r.url());});
  page.on('requestfailed',r=>report.failedRequests.push({url:r.url(),error:r.failure()?.errorText}));
  await page.goto(pathToFileURL(source).href);await page.waitForFunction(()=>window.ES&&ES.UI);
  const geometry=await page.evaluate(()=>{const app=document.querySelector('#app'),overlay=document.querySelector('.rotate-overlay'),a=app.getBoundingClientRect(),o=overlay.getBoundingClientRect();return{viewport:[innerWidth,innerHeight],document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],app:{x:a.x,y:a.y,width:a.width,height:a.height,inert:app.inert},rotationOverlay:{hidden:overlay.hidden,x:o.x,y:o.y,width:o.width,height:o.height},visibleControls:[...document.querySelectorAll('button,[role="button"]')].filter(e=>e.getClientRects().length).length};});
  assert.deepEqual(geometry.viewport,[width,height]);assert(geometry.document[0]<=width+1,'horizontal overflow');
  assert(geometry.app.x>=-1&&geometry.app.x+geometry.app.width<=width+1,'app exceeds viewport');
  if(height>width){assert(!geometry.rotationOverlay.hidden&&geometry.app.inert,'portrait gate must pause input');assert(geometry.rotationOverlay.width<=width+1&&geometry.rotationOverlay.height<=height+1,'rotation gate exceeds viewport');}
  else assert(geometry.rotationOverlay.hidden&&!geometry.app.inert,'landscape input must remain active');
  const target=path.join(output,'v17-'+width+'x'+height+'.png');await page.screenshot({path:target,animations:'disabled'});
  const bytes=fs.readFileSync(target),item={path:path.relative(root,target),width,height,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),geometry};
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[width,height]);report.screenshots.push(item);
  if(height>width){await page.setViewportSize({width:844,height:390});await page.waitForFunction(()=>document.querySelector('.rotate-overlay').hidden&&!document.querySelector('#app').inert);report.rotationRecovery={from:[width,height],to:[844,390],restored:true};}
  fs.writeFileSync('reports/v17-depth-after-visual.json',JSON.stringify(report));await context.close();
 }
 assert.equal(report.pageErrors.length+report.externalRequests.length+report.failedRequests.length,0);
 assert.equal(report.screenshots.length,4);assert(report.rotationRecovery&&report.rotationRecovery.restored);report.pass=true;
}catch(e){report.error=String(e.stack||e);process.exitCode=1;}finally{if(browser)await browser.close();fs.writeFileSync('reports/v17-depth-after-visual.json',JSON.stringify(report));console.log(JSON.stringify({pass:report.pass,captures:report.screenshots.length,rotationRecovery:report.rotationRecovery,pageErrors:report.pageErrors.length,externalRequests:report.externalRequests.length,failedRequests:report.failedRequests.length,error:report.error&&report.error.split(String.fromCharCode(10))[0]}));}})();
