'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const source=process.argv[2]||'versions/v16.html',out='shots/v17-depth/before';
const sizes=[[667,375],[844,390],[1440,900],[390,844]];
const report={source,offline:true,screenshots:[],pageErrors:[],externalRequests:[],failedRequests:[],pass:false};
let browser;
fs.mkdirSync(out,{recursive:true});
(async()=>{try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [width,height] of sizes){
  const context=await browser.newContext({viewport:{width,height},offline:true,reducedMotion:'reduce'});
  const page=await context.newPage();page.setDefaultTimeout(12000);
  page.on('pageerror',e=>report.pageErrors.push(String(e)));
  page.on('request',r=>{if(/^https?:/i.test(r.url()))report.externalRequests.push(r.url());});
  page.on('requestfailed',r=>report.failedRequests.push({url:r.url(),error:r.failure()}));
  await page.goto(pathToFileURL(path.resolve(source)).href);
  await page.waitForFunction(()=>window.ES&&ES.UI);
  await page.evaluate(()=>document.fonts&&document.fonts.ready);
  const geometry=await page.evaluate(()=>({viewport:[innerWidth,innerHeight],document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],app:document.querySelector('#app')?.getBoundingClientRect().toJSON(),rotationGate:!!document.querySelector('.rotate-guide,.orientation-guide,[data-orientation="portrait"]'),bodyText:(document.body.innerText||'').slice(0,500)}));
  const target=path.join(out,'baseline-'+width+'x'+height+'.png');
  await page.screenshot({path:target,animations:'disabled'});
  const bytes=fs.readFileSync(target);
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[width,height]);
  report.screenshots.push({path:target,width,height,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),geometry});
  await context.close();
 }
 report.pass=report.screenshots.length===sizes.length&&!report.pageErrors.length&&!report.externalRequests.length&&!report.failedRequests.length;
}catch(e){report.error=String(e.stack||e);process.exitCode=1;}finally{if(browser)await browser.close();fs.writeFileSync('reports/v17-depth-baseline-visual.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({pass:report.pass,captures:report.screenshots.length,pageErrors:report.pageErrors.length,externalRequests:report.externalRequests.length,failedRequests:report.failedRequests.length,error:report.error?report.error.split('\n')[0]:undefined}));}})();
