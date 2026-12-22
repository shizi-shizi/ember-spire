'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const stage='orientation';
const targets=process.argv.slice(2);
if(!targets.length)targets.push('index.html','dist/ember-spire-single.html');
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const report={test:'v19 final integrated portrait barrier and rotation recovery',stage,created:new Date().toISOString(),method:'Offline file URLs; separate fixed-size contexts; in-page rotation uses CDP device metrics, never Browser.setWindowBounds or page.setViewportSize.',inputs:Object.fromEntries(targets.map(f=>[f,hash(f)])),sources:[],targets:[],orientations:[],errors:[],external:[],failed:[],pass:false};
const save=()=>fs.writeFileSync('reports/v19-integration-orientation.json',JSON.stringify(report,null,2)+'\n');
function monitor(page,label){
 page.on('pageerror',e=>report.errors.push({label,error:String(e)}));
 page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({label,url:r.url()});});
 page.on('requestfailed',r=>report.failed.push({label,url:r.url(),error:r.failure()?.errorText||'failed'}));
}
async function open(browser,file,viewport,raw,label){
 const context=await browser.newContext({viewport,offline:true,deviceScaleFactor:1});
 const page=await context.newPage();monitor(page,label);
 await page.addInitScript(value=>{
  localStorage.clear();
  localStorage.setItem('emberspire.settings',JSON.stringify({autoFullscreen:false,muted:true}));
  localStorage.setItem('emberspire.meta',JSON.stringify({shards:25,unlocks:[],tutorialSeen:true}));
  if(value)localStorage.setItem('emberspire.run',value);
 },raw||null);
 await page.goto(pathToFileURL(path.resolve(file)).href+'?v18compat=1');
 await page.waitForFunction(()=>window.ES&&ES.UI);
 if(file==='index.html'||file==='dist/ember-spire-single.html')assert.equal(await page.evaluate(()=>ES.VERSION),'19.0.0',label+' version');
 return {context,page};
}
async function presentation(page){
 return page.evaluate(()=>{
  const overlay=document.querySelector('.rotate-overlay'),r=overlay.getBoundingClientRect();
  return {viewport:{width:innerWidth,height:innerHeight},doc:{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight},overlayVisible:!overlay.hidden,overlayRect:{x:r.x,y:r.y,right:r.right,bottom:r.bottom},appInert:document.querySelector('#app').inert,modalInert:document.querySelector('#overlay').inert,paused:document.body.classList.contains('portrait-paused'),seed:ES.UI.run?.seed,phase:ES.UI.run?.phase,turn:ES.UI.run?.battle?.turn};
 });
}
(async()=>{
 let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  report.browser=browser.version();
  if(stage!=='orientation'){
   const fixtures=[];
   const archives=['1','2','2.1',...Array.from({length:16},(_,i)=>String(i+3))];
   for(const [index,archive] of archives.entries()){
    const source='versions/v'+archive+'.html';
    const {context,page}=await open(browser,source,{width:844,height:390},null,'source-v'+archive);
    const generated=await page.evaluate(index=>{
     const E=ES,r=E.newRun('warden',1800000+index,[],0),map=JSON.stringify(r);
     const n=r.map.flat().find(n=>E.canVisit(r,n)&&['fight','elite','boss'].includes(n.type));
     if(!n||!E.visit(r,n.id)||r.phase!=='battle')throw Error('historical battle fixture failed');
     return {product:E.VERSION,map,battle:JSON.stringify(r)};
    },index);
    fixtures.push({source,archive,...generated});
    report.sources.push({source,archive,product:generated.product,sha256:hash(source),phases:['map','battle']});
    save();await context.close();
   }
   for(const target of targets){
    const result={target,migrated:[],pass:false};report.targets.push(result);
    for(const fixture of fixtures)for(const phase of ['map','battle']){
     const raw=fixture[phase],source=JSON.parse(raw),label=target+':v'+fixture.archive+'-'+phase;
     const {context,page}=await open(browser,target,{width:844,height:390},raw,label);
     const loaded=await page.evaluate(()=>{
      const E=ES,r=E.UI.run;
      return r&&{schema:E.SAVE_VERSION,saveVersion:r.saveVersion,seed:r.seed,rng:r.rng,phase:r.phase,valid:E.validSave(r)};
     });
     assert(loaded&&loaded.valid,label+' invalid after migration');
     assert.equal(loaded.schema,3);assert.equal(loaded.saveVersion,3);
     assert.equal(loaded.seed,source.seed);assert.equal(loaded.rng,source.rng);assert.equal(loaded.phase,phase);
     await page.locator('[data-action="continue"]').click();
     if(phase==='map'){
      await page.waitForSelector('.map-screen');
      const node=await page.evaluate(()=>ES.UI.run.map.flat().find(n=>ES.canVisit(ES.UI.run,n)&&['fight','elite','boss'].includes(n.type))?.id);
      assert(node,label+' reachable battle missing');
      await page.locator('[data-action="node:'+node+'"]').click();
     }
     await page.waitForSelector('.combat');
     const before=await page.evaluate(()=>ES.UI.run.battle.turn);
     await page.locator('[data-action="end"]').click();
     await page.waitForFunction(turn=>ES.UI.run?.battle?.turn>turn,before);
     const after=await page.evaluate(()=>ES.UI.run.battle.turn);
     result.migrated.push({source:fixture.source,archive:fixture.archive,product:fixture.product,phase,seed:source.seed,sourceSchema:source.saveVersion||source.version,loadedSchema:loaded.saveVersion,rngPreserved:true,continued:true,turns:[before,after]});
     save();await context.close();
    }
    result.pass=true;save();
   }
  }
  if(stage!=='migration')for(const [index,target] of targets.entries()){
   const edition=target==='index.html'?'folder':'single',seed=1890000+index;
   fs.mkdirSync('shots/v19-integration/orientation',{recursive:true});
   const {context:landCtx,page:land}=await open(browser,target,{width:844,height:390},null,edition+':initial');
   const raw=await land.evaluate(seed=>{
    const E=ES,r=E.newRun('warden',seed,[],0);
    r.tutorial={active:false};const n=r.map.flat().find(n=>E.canVisit(r,n)&&n.type==='fight');
    if(!n||!E.visit(r,n.id))throw Error('orientation battle setup failed');
    E.UI.run=r;E.UI.render();E.save(r);return JSON.stringify(r);
   },seed);
   await landCtx.close();
   const {context:portraitCtx,page:portrait}=await open(browser,target,{width:390,height:844},raw,edition+':portrait');
   await portrait.evaluate(()=>ES.UI.render());
   const blocked=await presentation(portrait);
   assert(blocked.overlayVisible&&blocked.appInert&&blocked.modalInert&&blocked.paused);
   assert(blocked.overlayRect.x<=0&&blocked.overlayRect.y<=0&&blocked.overlayRect.right>=390&&blocked.overlayRect.bottom>=844);
   assert(blocked.doc.width<=390&&blocked.doc.height<=844);
   await portrait.keyboard.press('Space');await portrait.keyboard.press('Enter');
   const attempted=await portrait.evaluate(()=>{const before=ES.UI.run.battle.turn;ES.UI.action('end');return {before,after:ES.UI.run.battle.turn};});
   assert.equal(attempted.before,blocked.turn);assert.equal(attempted.after,blocked.turn);
   const portraitShot='shots/v19-integration/orientation/'+edition+'-portrait-block.png';
   await portrait.screenshot({path:portraitShot,animations:'disabled'});
   const cdp=await portraitCtx.newCDPSession(portrait);
   await cdp.send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:false,screenWidth:844,screenHeight:390,screenOrientation:{type:'landscapePrimary',angle:90}});
   await portrait.waitForFunction(()=>innerWidth===844&&innerHeight===390&&document.querySelector('.rotate-overlay').hidden&&!document.querySelector('#app').inert);
   const rotated=await presentation(portrait);
   assert(!rotated.overlayVisible&&!rotated.appInert&&!rotated.modalInert&&!rotated.paused&&rotated.seed===seed&&rotated.turn===blocked.turn);
   await portrait.locator('[data-action="end"]').click();
   await portrait.waitForFunction(turn=>ES.UI.run.battle.turn>turn,rotated.turn);
   const rotationTurn=await portrait.evaluate(()=>ES.UI.run.battle.turn);
   const rotationShot='shots/v19-integration/orientation/'+edition+'-actual-rotation.png';
   const captured=await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
   fs.writeFileSync(rotationShot,Buffer.from(captured.data,'base64'));
   await portraitCtx.close();
   const {context:resumeCtx,page:resume}=await open(browser,target,{width:844,height:390},raw,edition+':reload-resume');
   await resume.locator('[data-action="continue"]').click();await resume.waitForSelector('.combat');
   const restored=await presentation(resume);
   assert(!restored.overlayVisible&&!restored.appInert&&!restored.paused&&restored.seed===seed);
   assert(restored.doc.width<=844&&restored.doc.height<=390);
   await resume.locator('[data-action="end"]').click();
   await resume.waitForFunction(turn=>ES.UI.run.battle.turn>turn,restored.turn);
   const advanced=await resume.evaluate(()=>ES.UI.run.battle.turn);
   const resumeShot='shots/v19-integration/orientation/'+edition+'-landscape-resume.png';
   await resume.screenshot({path:resumeShot,animations:'disabled'});
   report.orientations.push({target,portrait:{...blocked,attemptedInput:attempted,screenshot:portraitShot},actualRotation:{...rotated,method:'same page, CDP device metrics; no reload',turnAfterInput:rotationTurn,screenshot:rotationShot},landscapeResume:{...restored,turnAfterInput:advanced,screenshot:resumeShot},pass:true});
   save();await resumeCtx.close();
  }
  assert.equal(report.errors.length,0,'page errors');assert.equal(report.external.length,0,'external requests');assert.equal(report.failed.length,0,'failed requests');
  report.pass=true;save();
  console.log('PASS '+stage+' migrations='+report.targets.reduce((n,x)=>n+x.migrated.length,0)+' orientations='+report.orientations.length);
 }catch(e){report.failure=String(e.stack||e);save();console.error(e);process.exitCode=1;}
 finally{if(browser)await browser.close();}
})();
