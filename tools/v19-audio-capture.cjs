
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');
const root=path.resolve(__dirname,'..'),mode=process.argv[2]||'before';
const singleFile=mode==='before'?'dist/ember-spire-single.html':process.env.V19_AUDIO_SINGLE||'shots/v19-audio/build/ember-spire-v19.html';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const report={mode,created:new Date().toISOString(),browser:browser.version(),shots:[],errors:[],external:[],failed:[]};
 const editions=[['folder','index.html'],['single','dist/ember-spire-single.html']];
 async function pageFor(edition,label,w,h){
  const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:true,offline:true});
  page.on('pageerror',e=>report.errors.push({edition,label,error:String(e)}));
  page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({edition,label,url:r.url()});});
  page.on('requestfailed',r=>report.failed.push({edition,label,url:r.url(),error:r.failure()?.errorText}));
  await page.route(/^https?:/i,r=>r.abort());
  await page.goto(pathToFileURL(path.resolve(root,edition==='folder'?'index.html':singleFile)).href);
  await page.waitForFunction(()=>window.ES?.UI&&ES.audio&&ES.fx);
  await page.waitForTimeout(180);
  return page;
 }
 async function capture(edition,label,page,w,h){
  const geometry=await page.evaluate(()=>{const app=document.querySelector('#app'),gate=document.querySelector('.rotate-overlay');return {inner:[innerWidth,innerHeight],document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],body:[document.body.scrollWidth,document.body.scrollHeight],app:app?{rect:(()=>{const r=app.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})(),inert:app.inert}:null,rotateVisible:!!gate&&!gate.hidden&&getComputedStyle(gate).display!=='none',textLength:document.body.innerText.length,scene:ES.audio.currentScene,phase:ES.UI.run?.phase||null};});
  const rel=`shots/v19-audio/${mode}/${edition}/${label}.png`,dest=path.join(root,rel);fs.mkdirSync(path.dirname(dest),{recursive:true});
  await page.screenshot({path:dest,animations:'disabled'});
  report.shots.push({edition,label,viewport:{width:w,height:h},file:rel,bytes:fs.statSync(dest).size,sha256:sha(dest),geometry});
 }
 try{
  for(const [edition] of editions){
   for(const [w,h,label] of [[667,375,'landscape-667x375'],[844,390,'landscape-844x390'],[1440,900,'desktop-1440x900']]){
    const p=await pageFor(edition,label,w,h);await capture(edition,label,p,w,h);await p.close();
   }
   const p=await pageFor(edition,'portrait-390x844',390,844);await capture(edition,'portrait-390x844',p,390,844);
   await p.evaluate(()=>{window.__v19AudioRotationProof={samePage:true,scene:ES.audio.currentScene,phase:ES.UI.run?.phase||null,marker:'v19-audio-rotation'};});
   await p.setViewportSize({width:844,height:390});await p.waitForTimeout(300);
   const proof=await p.evaluate(()=>({marker:window.__v19AudioRotationProof,scene:ES.audio.currentScene,phase:ES.UI.run?.phase||null,rotateVisible:!!document.querySelector('.rotate-overlay')&&!document.querySelector('.rotate-overlay').hidden}));
   await capture(edition,'same-page-rotation-844x390',p,844,390);report.shots[report.shots.length-1].rotationProof=proof;await p.close();
  }
 }catch(e){report.error=String(e.stack||e);process.exitCode=1;}
 finally{await browser.close();report.pass=!report.error&&!report.errors.length&&!report.external.length&&!report.failed.length;const out=path.join(root,'reports',`v19-audio-capture-${mode}.json`);fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({report:path.relative(root,out),shots:report.shots.length,errors:report.errors.length,external:report.external.length,failed:report.failed.length,pass:report.pass}));if(!report.pass)process.exitCode=1;}
})();
