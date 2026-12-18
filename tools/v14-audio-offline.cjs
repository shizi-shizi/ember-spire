'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'../.tools/node_modules/playwright');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),shots=path.join(root,'shots','v14-audio');
const suppliedSingle=process.argv[2],single=path.resolve(root,suppliedSingle||path.join(shots,'.single-check.html')),singleRel=path.relative(root,single);
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const report={test:'offline-build-settings-legacy',created:new Date().toISOString(),sourceSha256:{'index.html':hash(path.join(root,'index.html')),'js/audio.js':hash(path.join(root,'js/audio.js'))},external:[],failed:[],errors:[],cases:[],pass:false};
async function verify(browser,file,label){
 const context=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,offline:true,reducedMotion:'reduce'});
 const page=await context.newPage();
 page.on('pageerror',e=>report.errors.push({label,error:String(e)}));
 page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({label,url:r.url()});});
 page.on('requestfailed',r=>report.failed.push({label,url:r.url(),error:r.failure()?.errorText||'unknown'}));
 await page.route(/^https?:/i,r=>{report.external.push({label,url:r.request().url()});return r.abort();});
 await page.goto(pathToFileURL(file).href);
 await page.waitForFunction(()=>window.ES?.audio&&ES.UI);
 const before=await page.evaluate(()=>({audio:!!ES.audio,scene:ES.audio.currentScene,started:ES.audio.started,run:!!ES.UI.run}));
 assert(before.audio&&before.scene==='menu'&&!before.started);
 await page.mouse.click(16,16);await page.waitForFunction(()=>ES.audio.started);
 const unlock=await page.evaluate(()=>({started:ES.audio.started,backend:ES.audio.backend,external:performance.getEntriesByType('resource').filter(x=>/^https?:/i.test(x.name)).map(x=>x.name)}));
 assert(unlock.started&&unlock.backend==='native'&&unlock.external.length===0);
 await page.evaluate(()=>{ES.audio.setVolume(.36);ES.audio.setReducedDynamics(true);ES.audio.muted=true;});
 const muteGuard=await page.evaluate(()=>({muted:ES.audio.muted,sfxAccepted:ES.audio.sfx('hit')}));
 assert(muteGuard.muted&&!muteGuard.sfxAccepted,JSON.stringify(muteGuard));
 const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem('emberspire.settings')));
 await page.reload();await page.waitForFunction(()=>ES.audio&&ES.UI);
 const afterReload=await page.evaluate(()=>({volume:ES.audio.volume,muted:ES.audio.muted,reducedDynamics:ES.audio.reducedDynamics}));
 assert(Math.abs(afterReload.volume-.36)<.001&&afterReload.muted&&afterReload.reducedDynamics);
 await page.addInitScript(()=>{if(window.name.startsWith('v14-audio-save:')){localStorage.setItem('emberspire.run',decodeURIComponent(window.name.slice(15)));window.name='';}});
 const legacy=[];
 for(const version of [1,2]){
  const raw=await page.evaluate(version=>{
   const r=ES.newRun('warden',930000+version,[],0);r.saveVersion=version;r.version=version;
   if(version===1)for(const key of ['challenge','eventsSeen','removals','deathCause','difficulty','unlocks'])delete r[key];
   return JSON.stringify(r);
  },version);
  await page.evaluate(raw=>{window.name='v14-audio-save:'+encodeURIComponent(raw);},raw);
  await page.reload();await page.waitForFunction(()=>ES.audio&&ES.UI&&ES.UI.run);
  const loaded=await page.evaluate(()=>({saveVersion:ES.UI.run.saveVersion,seed:ES.UI.run.seed,phase:ES.UI.run.phase,valid:ES.validSave(ES.UI.run)}));
  assert(loaded.valid&&loaded.saveVersion===3&&loaded.seed===930000+version&&loaded.phase==='map');
  legacy.push({sourceVersion:version,loaded,sourceBytes:raw.length});
 }
 const external=report.external.filter(x=>x.label===label);
 assert.equal(external.length,0,'external requests from '+label);
 report.cases.push({label,file:path.relative(root,file),sha256:hash(file),before,unlock,persisted,muteGuard,afterReload,legacy,externalRequests:external.length});
 await context.close();
}
(async()=>{
 fs.mkdirSync(shots,{recursive:true});
 let browser;
 try{
  if(!suppliedSingle){
   execFileSync('python3',['build.py','--output',singleRel,'--report','reports/v14-audio-build.json'],{cwd:root,stdio:'inherit'});
   report.build=JSON.parse(fs.readFileSync(path.join(root,'reports/v14-audio-build.json'),'utf8'));
  }else report.build={file:singleRel,bytes:fs.statSync(single).size,sha256:hash(single),suppliedArtifact:true};
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  report.browser=browser.version();
  await verify(browser,path.join(root,'index.html'),'folder');
  await verify(browser,single,'single');
  report.pass=report.errors.length===0&&report.external.length===0&&report.failed.length===0;
  if(!report.pass)throw new Error('offline external/error check failed');
 }catch(e){report.failure=String(e.stack||e);process.exitCode=1;}
 finally{
  if(browser)await browser.close();
  if(!suppliedSingle&&fs.existsSync(single))fs.unlinkSync(single);
  fs.writeFileSync(path.join(root,'reports','v14-audio-offline.json'),JSON.stringify(report,null,2)+'\n');
  console.log(report.pass?'PASS reports/v14-audio-offline.json':'FAIL reports/v14-audio-offline.json');
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
