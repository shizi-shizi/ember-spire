'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const {stage}=require('./v15-art-shots.cjs');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs');
(async()=>{
 const report={created:new Date().toISOString(),shots:[],errors:[],external:[],pass:false};
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const edition of ['before','after'])for(const [width,height] of [[667,375],[844,390],[1440,900]]){
   const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:true,reducedMotion:'reduce'});
   page.on('pageerror',e=>report.errors.push(e.message));
   await page.route(/^https?:/i,r=>{report.external.push(r.request().url());return r.abort()});
   await page.goto(pathToFileURL(path.resolve(edition==='before'?'versions/v14.html':'shots/v15-art/ember-spire-single.html')).href);
   await page.waitForFunction(()=>window.ES?.UI);
   for(const char of ['herbalist','lamplighter']){
    await page.evaluate(stage,{name:'hand2',char,seed:909090});
    await page.evaluate(async()=>{for(const i of document.images){i.loading='eager';await i.decode()}});
    await page.waitForTimeout(200);
    const file=`shots/v15-art/edge/${edition}-${char}-${width}.png`;fs.mkdirSync(path.dirname(file),{recursive:true});
    await page.screenshot({path:file,animations:'disabled'});
    const layout=await page.evaluate(()=>{
     const all=[...document.querySelectorAll('.intent,.hand .card,.combat-actions button,.hp-track')];
     return all.filter(el=>{const r=el.getBoundingClientRect();return r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight}).map(el=>el.className);
    });
    report.shots.push({edition,char,width,height,file,outside:layout});
   }
   await page.close();
  }
  report.pass=!report.errors.length&&!report.external.length&&report.shots.every(s=>!s.outside.length);
 }catch(e){report.errors.push(String(e.stack||e))}finally{await browser.close();fs.writeFileSync('reports/v15-art-edge-shots.json',JSON.stringify(report,null,2));console.log(JSON.stringify({pass:report.pass,shots:report.shots.length,errors:report.errors}));if(!report.pass)process.exitCode=1}
})();
