'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'../.tools/node_modules/playwright');
const root=path.resolve(__dirname,'..');
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(path.resolve(root,file))).digest('hex');
const round=x=>Math.round(x*1000)/1000;
async function lab(test,run){
 const file=process.argv[2]||'index.html',single=file!=='index.html';
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--js-flags=--expose-gc']});
 const report={test,file,browser:browser.version(),created:new Date().toISOString(),
  sha256:Object.fromEntries([...new Set([file,'js/audio.js','js/fx.js',__filename,process.argv[1]])].map(f=>[path.relative(root,path.resolve(root,f)),sha(f)])),
  external:[],failed:[],errors:[],pass:false};
 async function open(width=844,height=390,reduced=false,init){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,offline:true,reducedMotion:reduced?'reduce':'no-preference'});
  page.on('pageerror',e=>report.errors.push(String(e)));
  page.on('console',msg=>{if(msg.type()==='log'&&msg.text().startsWith('[v19-audio]'))console.log(msg.text());});
  page.on('requestfailed',r=>report.failed.push([r.url(),r.failure()?.errorText]));
  await page.route(/^https?:/i,r=>{report.external.push(r.request().url());return r.abort();});
  if(init)await page.addInitScript(init);
  await page.goto(pathToFileURL(path.resolve(root,file)).href);
  await page.waitForFunction(()=>window.ES?.UI&&ES.audio&&ES.fx);
  return page;
 }
 try{
  await run({open,report,single});
  if(report.errors.length+report.external.length+report.failed.length)throw Error(JSON.stringify([report.errors,report.external,report.failed]));
  report.pass=true;
 }catch(e){report.failure=e.stack;throw e;}
 finally{
  await browser.close();
  const dest=process.env.V19_AUDIO_REPORT?path.resolve(root,process.env.V19_AUDIO_REPORT):path.join(root,'reports','v19-audio-'+test+(single?'-single':'')+'.json');
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,JSON.stringify(report,null,2)+'\n');
  console.log(report.pass?'PASS':'FAIL',path.relative(root,dest));
 }
}
module.exports={lab,root,round,sha};
