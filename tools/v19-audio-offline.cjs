'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'../.tools/node_modules/playwright');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),shots=path.join(root,'shots','v19-audio');
const suppliedSingle=process.argv[2],single=path.resolve(root,suppliedSingle||path.join(shots,'.single-check.html')),singleRel=path.relative(root,single);
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const report={derivedFrom:'tools/v17-audio-offline.cjs; v19 priority spacing; trusted-input and one-time unlock checks',test:'v19-audio-offline-settings-legacy',created:new Date().toISOString(),sourceSha256:{'index.html':hash(path.join(root,'index.html')),'js/audio.js':hash(path.join(root,'js/audio.js'))},external:[],failed:[],errors:[],cases:[],pass:false};
async function verify(browser,file,label){
 const context=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,offline:true,reducedMotion:'reduce'});
 const page=await context.newPage();
 page.on('pageerror',e=>report.errors.push({label,error:String(e)}));
 page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({label,url:r.url()});});
 page.on('requestfailed',r=>report.failed.push({label,url:r.url(),error:r.failure()?.errorText||'unknown'}));
 await page.route(/^https?:/i,r=>{report.external.push({label,url:r.request().url()});return r.abort();});
 await page.goto(pathToFileURL(file).href);
 await page.waitForFunction(()=>window.ES?.audio&&ES.UI);
 await page.evaluate(()=>{window.__v19Unlocks={ready:0,unlocked:0,callback:0};for(const [event,key] of [['ember-audio-ready','ready'],['ember-audio-unlocked','unlocked']])window.addEventListener(event,()=>window.__v19Unlocks[key]++);ES.audio.onUnlock(()=>window.__v19Unlocks.callback++);});
 const before=await page.evaluate(()=>({audio:!!ES.audio,scene:ES.audio.currentScene,started:ES.audio.started,run:!!ES.UI.run}));
 assert(before.audio&&before.scene==='menu'&&!before.started);
 await page.mouse.click(16,16);await page.waitForFunction(()=>ES.audio.started);
 const unlock=await page.evaluate(()=>({started:ES.audio.started,backend:ES.audio.backend,external:performance.getEntriesByType('resource').filter(x=>/^https?:/i.test(x.name)).map(x=>x.name)}));
 assert(unlock.started&&unlock.backend==='native'&&unlock.external.length===0);
 await page.evaluate(()=>ES.audio.start());
 const unlockEvents=await page.evaluate(()=>window.__v19Unlocks);
 assert.deepEqual(unlockEvents,{ready:1,unlocked:1,callback:1});
 const safeGuards=await page.evaluate(()=>({unknown:ES.audio.sfx('v19-missing-cue'),zeroGain:ES.audio.sfx('hit',{gain:0})}));
 assert.equal(safeGuards.unknown,false);
 const sceneBeforeCodex=await page.evaluate(()=>ES.audio.currentScene);
 await page.evaluate(()=>{window.__v19CodexBase=ES.audio.currentScene;document.querySelector('#overlay').innerHTML='<div class="modal" role="dialog"><div class="glossary-list"></div></div>';});
 await page.waitForFunction(()=>ES.audio.currentScene==='codex');
 const codexScene=await page.evaluate(()=>({during:ES.audio.currentScene,base:window.__v19CodexBase}));
 await page.evaluate(()=>{document.querySelector('#overlay').replaceChildren();});
 await page.waitForFunction(()=>ES.audio.currentScene===window.__v19CodexBase);
 const uiCalls=[];
 await page.evaluate(()=>{
  window.__v19UiCalls=[];const original=ES.audio.sfx;
  ES.audio.sfx=function(kind,options){const accepted=original.call(this,kind,options);window.__v19UiCalls.push({kind,accepted});return accepted;};
  const select=document.createElement('button');select.dataset.action='select';document.body.appendChild(select);
  select.dispatchEvent(new PointerEvent('pointerover',{bubbles:true,pointerType:'mouse',relatedTarget:document.body}));
  select.dispatchEvent(new MouseEvent('click',{bubbles:true}));select.remove();
 });
 await page.waitForTimeout(130);
 await page.evaluate(()=>{const cancel=document.createElement('button');cancel.dataset.action='close';document.body.appendChild(cancel);cancel.dispatchEvent(new MouseEvent('click',{bubbles:true}));cancel.remove();});
 await page.waitForTimeout(130);
 await page.evaluate(()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})));
 await page.waitForTimeout(130);
 await page.evaluate(()=>{const toast=document.getElementById('toast');toast.textContent='能量不足';toast.classList.add('visible');});
 await page.waitForTimeout(40);
 const uiCallReport=await page.evaluate(()=>window.__v19UiCalls);
 for(const kind of ['uiHover','uiSelect','uiCancel','uiError'])assert(uiCallReport.some(x=>x.kind===kind&&x.accepted),kind+' UI cue did not play: '+JSON.stringify(uiCallReport));
 const uiClickDedup=uiCallReport.filter(x=>x.kind==='uiClick');
 assert(uiClickDedup.length>=2&&uiClickDedup.every(x=>!x.accepted),'legacy uiClick should coalesce with semantic UI cue');
 await page.evaluate(()=>{ES.audio.setVolume(.36);ES.audio.setReducedDynamics(true);ES.audio.muted=true;});
 const muteGuard=await page.evaluate(()=>({muted:ES.audio.muted,sfxAccepted:ES.audio.sfx('hit')}));
 assert(muteGuard.muted&&!muteGuard.sfxAccepted,JSON.stringify(muteGuard));
 const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem('emberspire.settings')));
 await page.reload();await page.waitForFunction(()=>ES.audio&&ES.UI);
 const afterReload=await page.evaluate(()=>({volume:ES.audio.volume,muted:ES.audio.muted,reducedDynamics:ES.audio.reducedDynamics}));
 assert(Math.abs(afterReload.volume-.36)<.001&&afterReload.muted&&afterReload.reducedDynamics);
 await page.addInitScript(()=>{if(window.name.startsWith('v19-audio-save:')){localStorage.setItem('emberspire.run',decodeURIComponent(window.name.slice(15)));window.name='';}});
 const legacy=[];
 for(const version of [1,2]){
  const raw=await page.evaluate(version=>{
   const r=ES.newRun('warden',930000+version,[],0);r.saveVersion=version;r.version=version;
   if(version===1)for(const key of ['challenge','eventsSeen','removals','deathCause','difficulty','unlocks'])delete r[key];
   return JSON.stringify(r);
  },version);
  await page.evaluate(raw=>{window.name='v19-audio-save:'+encodeURIComponent(raw);},raw);
  await page.reload();await page.waitForFunction(()=>ES.audio&&ES.UI&&ES.UI.run);
  const loaded=await page.evaluate(()=>({saveVersion:ES.UI.run.saveVersion,seed:ES.UI.run.seed,phase:ES.UI.run.phase,valid:ES.validSave(ES.UI.run)}));
  assert(loaded.valid&&loaded.saveVersion===3&&loaded.seed===930000+version&&loaded.phase==='map');
  legacy.push({sourceVersion:version,loaded,sourceBytes:raw.length});
 }
 const external=report.external.filter(x=>x.label===label);
 assert.equal(external.length,0,'external requests from '+label);
 report.cases.push({label,file:path.relative(root,file),sha256:hash(file),before,unlock,unlockEvents,safeGuards,sceneBeforeCodex,codexScene,uiCalls:uiCallReport,persisted,muteGuard,afterReload,legacy,externalRequests:external.length});
 await context.close();
}
(async()=>{
 fs.mkdirSync(shots,{recursive:true});
 let browser;
 try{
  if(!suppliedSingle){
   execFileSync('python3',['build.py','--output',singleRel,'--report','reports/v19-audio-build.json'],{cwd:root,stdio:'inherit'});
   report.build=JSON.parse(fs.readFileSync(path.join(root,'reports/v19-audio-build.json'),'utf8'));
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
  const reportFile=process.env.V19_AUDIO_OFFLINE_REPORT?path.resolve(root,process.env.V19_AUDIO_OFFLINE_REPORT):path.join(root,'reports','v19-audio-offline.json');fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');
  console.log(report.pass?'PASS reports/v19-audio-offline.json':'FAIL reports/v19-audio-offline.json');
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
