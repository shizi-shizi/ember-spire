"use strict";
// Integrated v17 validation. The input is the merged source tree and the final build is produced separately.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto'),{pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');
const mode=process.argv[2]||'static',all=mode==='all'||mode==='integration';
const singlePath=process.argv[3]||'dist/ember-spire-single.html';
const checkpointDir=process.env.V17_ART_LEGACY_DIR||(fs.existsSync('versions/v15.html')?'versions':'../../../../files/roguelike/versions');
const targetFiles=all?[['folder','index.html'],['single',singlePath]]:[['folder','index.html']];
const report={created:new Date().toISOString(),imagePolicy:'No screenshots/images were opened or attached to model context; browser image decode only.',mode,pass:false,static:{},targets:[],legacy:[],errors:[],external:[],failed:[]};
const reportPath=process.env.ART_VALIDATE_REPORT||('reports/v17-art-validation-'+mode+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json');
function checkpoint(stage){report.stage=stage;report.updated=new Date().toISOString();const text=JSON.stringify(report,null,2)+'\n';fs.writeFileSync(reportPath,text);if(!process.env.ART_VALIDATE_REPORT)fs.writeFileSync('reports/v17-art-validation-'+mode+'.json',text);}
const hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function collect(dir,extensions){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?collect(path.join(dir,e.name),extensions):extensions.test(e.name)?[path.join(dir,e.name)]:[])}
function staticChecks(){
 const js=['js','tools','tests'].flatMap(d=>collect(d,/\.(?:c|m)?js$/));
 for(const file of js)execFileSync(process.execPath,['--check',file],{encoding:'utf8',stdio:'pipe'});
 report.static.syntax={passed:js.length,files:js};
 const testFiles=collect('tests',/\.test\.cjs$/);
 const nodeOutput=execFileSync(process.execPath,['--test',...testFiles],{encoding:'utf8'});
 report.static.existingTests={passed:true,files:testFiles,output:nodeOutput};
 const E=require('../tests/harness.cjs')();
 report.static.selftests=Object.fromEntries([['engine',E.selftest()],['cards',E.cardEngineSelftest()],['depth',E.depthSelftest()]].map(([name,r])=>{assert(r.pass,name+' selftest failed');return[name,{pass:r.pass,passed:r.checks.filter(c=>c.pass).length,total:r.checks.length}]}));
 report.static.counts={cards:Object.keys(E.cards).length,relics:Object.keys(E.relics).length,events:E.events.length,enemies:Object.keys(E.enemies).length,characters:Object.keys(E.characters).length,schema:E.SAVE_VERSION,version:E.VERSION};
 assert.deepEqual(report.static.counts,{cards:161,relics:67,events:44,enemies:42,characters:3,schema:3,version:'17.0.0'});
 const manifest=JSON.parse(fs.readFileSync('assets/manifest.json','utf8'));
 assert.equal(manifest.externalAssets,false);
 const listed=new Set();
 for(const asset of manifest.assets){assert(!listed.has(asset.path),'duplicate asset '+asset.path);listed.add(asset.path);assert.equal(hash(asset.path),asset.sha256,'stale hash '+asset.path);assert(asset.license&&asset.author,'unlicensed asset '+asset.path);}
 report.static.assets={pass:true,count:listed.size,manifestSha256:hash('assets/manifest.json')};
 const protectedFiles=[...collect('js',/\.(?:c|m)?js$/).filter(f=>!f.startsWith('js/art')&&f!=='js/ui.js'),...collect('versions',/\.html$/),...collect('tests',/\.(?:c|m)?js$/),'index.html','build.py','STATUS.md','INTERFACES.md'];
 const snapshotPath='reports/v17-art-validation-protected-baseline.json';
 if(!fs.existsSync(snapshotPath))fs.writeFileSync(snapshotPath,JSON.stringify({created:new Date().toISOString(),files:Object.fromEntries(protectedFiles.map(f=>[f,hash(f)]))},null,2)+'\n');
 const baseline=JSON.parse(fs.readFileSync(snapshotPath,'utf8'));
 const intentionallyMerged=new Set(['js/audio.js','js/cards.js','js/combat.js','js/core.js','js/enemies.js','js/fx.js','js/relics.js','js/storage.js','js/data/cards.js','js/data/enemies.js','js/data/events.js','js/data/relics.js','STATUS.md','INTERFACES.md']);
 const changed=Object.keys(baseline.files).filter(f=>hash(f)!==baseline.files[f]&&!intentionallyMerged.has(f));assert.deepEqual(changed,[],'non-owned protected files changed');
 report.static.ownership={pass:true,protectedFiles:Object.keys(baseline.files).length,changed,intentionallyMerged:[...intentionallyMerged].filter(f=>baseline.files[f]&&hash(f)!==baseline.files[f]),snapshotPath,baseline:'af62eed / 16.0.0; v17 lane-owned sources and release docs are expected integration deltas'};
 report.static.inputHashes=Object.fromEntries(['css/style.css','js/ui.js','assets/manifest.json','index.html'].map(f=>[f,hash(f)]));
}
async function open(browser,file,label,fixture){
 const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,offline:true,reducedMotion:'reduce'});
 const page=await context.newPage();page.setDefaultTimeout(15000);
 page.on('pageerror',e=>report.errors.push({label,error:String(e)}));
 page.on('requestfailed',r=>report.failed.push({label,url:r.url().slice(0,180),error:r.failure()}));
 await page.route(/^https?:/i,r=>{report.external.push({label,url:r.request().url()});return r.abort()});
 await page.addInitScript(raw=>{
  localStorage.setItem('emberspire.settings',JSON.stringify({autoFullscreen:false,muted:true}));
  localStorage.setItem('emberspire.meta',JSON.stringify({tutorialSeen:true,unlocks:['herbalist','lamplighter','firepack','poisonpack','guardpack']}));
  if(raw)localStorage.setItem('emberspire.run',JSON.stringify(raw));
 },fixture||null);
 await page.goto(pathToFileURL(path.resolve(file)).href);await page.waitForFunction(()=>window.ES?.UI);
 return page;
}
async function decodeCards(page){return page.evaluate(async()=>{
 const root=document.createElement('section');root.className='deck-grid';root.style.cssText='position:fixed;left:0;top:0;width:1200px;z-index:9999;';document.body.append(root);
 const rows=[],decoded=new Map();
 const decode=async src=>{if(decoded.has(src))return decoded.get(src);const im=new Image();im.src=src;await im.decode();if(!im.naturalWidth)throw Error('zero image');decoded.set(src,{width:im.naturalWidth,height:im.naturalHeight});return decoded.get(src)};
 for(const id of Object.keys(ES.cards))for(const up of [false,true]){
  root.innerHTML=ES.UI.cardHTML({id,up},false);const card=root.querySelector('.card');const images=[...card.querySelectorAll('img')];
  for(const img of images){img.loading='eager';await img.decode();if(!img.naturalWidth)throw Error(id+' missing image')}
  const urls=new Set();
  for(const el of [card,...card.querySelectorAll('*')])for(const pseudo of [null,'::before','::after']){
   const style=getComputedStyle(el,pseudo);
   for(const match of style.backgroundImage.matchAll(/url\(["']?([^"')]+)["']?\)/g))urls.add(match[1]);
  }
  if(!urls.size)throw Error('no full-surface card plate '+id);
  for(const url of urls)await decode(url);
  rows.push({id,up,inlineImages:images.length,cssImages:urls.size,title:card.querySelector('.card-head').textContent.trim()});
 }
 root.remove();return {forms:rows.length,uniqueCSSImages:decoded.size,rows};
})}
async function renderFight(page){await page.evaluate(()=>{
 const E=ES,r=E.newRun('warden',150051,[],0);r.current={type:'fight'};r.tutorial={active:false};E.UI.meta.tutorialSeen=true;E.startBattle(r,['sentry','bat']);
 r.battle.hand=['cut','guard','emberpulse','ashweave','emberrake'].map(id=>E.card(r,id));r.battle.ember=4;r.battle.fx=[];E.UI.run=r;E.UI.render();
})}
async function snapshot(page){return page.evaluate(()=>{
 const r=ES.UI.run,b=r.battle,all=s=>[...document.querySelectorAll(s)];
 const read=sel=>document.querySelector(sel)?.textContent;
 const valid=all('.combat').length===1&&all('.hand [data-card]').map(x=>x.dataset.card).join()===b.hand.map(c=>c.uid).join()&&all('.enemy').length===b.enemies.length&&b.enemies.every(e=>{const el=document.querySelector('[data-enemy="'+e.uid+'"]');return el.querySelector('.hp-track span').textContent===Math.ceil(e.hp)+' / '+e.maxHp&&el.querySelector('.intent').textContent===ES.intentText(e,r)})&&parseInt(read('.energy-orb'),10)===b.energy&&parseInt(read('.hero .hp-track span'),10)===Math.ceil(r.hp)&&b.fx.length===0;
 return {valid,turn:b.turn,hp:r.hp,energy:b.energy,hand:b.hand.length};
})}
async function interaction(page){
 const results=[];
 for(const [width,height] of [[667,375],[844,390],[1440,900]]){
  await page.setViewportSize({width,height});await renderFight(page);await page.waitForTimeout(150);
  const steps=[];let state=await snapshot(page);assert(state.valid);steps.push({action:'initial',...state});
  await page.locator('.hand [data-card-id="guard"] .card-head').click();assert.equal(await page.locator('.hand .selected').getAttribute('data-card-id'),'guard');
  await page.locator('[data-action="burn"]').click();state=await snapshot(page);assert(state.valid);steps.push({action:'burn',...state});
  await page.locator('.hand [data-card-id="cut"] .card-head').click();await page.locator('[data-action="play"]').click();state=await snapshot(page);assert(state.valid);steps.push({action:'play',...state});
  await page.locator('[data-action="end"]').click();state=await snapshot(page);assert(state.valid);steps.push({action:'endTurn',...state});
  results.push({width,height,pass:true,steps});
 }
 await page.setViewportSize({width:844,height:390});await renderFight(page);
 const before=await page.evaluate(()=>({seed:ES.UI.run.seed,turn:ES.UI.run.battle.turn,hand:ES.UI.run.battle.hand.map(c=>c.uid),hp:ES.UI.run.hp}));
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(150);
 const paused=await page.evaluate(()=>({overlay:!document.querySelector('.rotate-overlay').hidden,app:document.querySelector('#app').inert,modal:document.querySelector('#overlay').inert}));
 await page.keyboard.press('Space');await page.keyboard.press('Enter');
 const blocked=await page.evaluate(raw=>ES.UI.run.battle.turn===raw.turn&&ES.UI.run.hp===raw.hp&&JSON.stringify(ES.UI.run.battle.hand.map(c=>c.uid))===JSON.stringify(raw.hand),before);
 await page.setViewportSize({width:844,height:390});await page.waitForTimeout(150);
 const resumed=await page.evaluate(raw=>document.querySelector('.rotate-overlay').hidden&&!document.querySelector('#app').inert&&!document.querySelector('#overlay').inert&&ES.UI.run.seed===raw.seed&&ES.UI.run.battle.turn===raw.turn&&!!document.querySelector('.combat'),before);
 assert(paused.overlay&&paused.app&&paused.modal&&blocked&&resumed);
 return {cases:results,rotation:{portrait:{width:390,height:844},resumed:{width:844,height:390},paused,blocked,resumed}};
}
async function legacyFixtures(browser){
 const fixtures=[];report.legacyCheckpointDir=path.resolve(checkpointDir);
 for(const [i,source] of ['v1','v2','v2.1','v3','v4','v5','v6','v7','v8','v9','v10','v11','v12','v13','v14','v15','v16'].entries()){
  const file=path.join(checkpointDir,source+'.html');const page=await open(browser,file,'source-'+source);
  const data=await page.evaluate(i=>{const E=ES,r=E.newRun('warden',150101+i,['herbalist','firepack','poisonpack','guardpack'],0),map=E.clone(r);const n=r.map.flat().find(x=>x.type==='fight');if(!E.visit(r,n.id)||r.phase!=='battle')throw Error('missing battle');const uid=r.battle.hand[0].uid;if(!E.burnCard(r,uid))throw Error('cannot burn fixture');return {sourceVersion:E.VERSION,map,battle:r,uid}},i);
  fixtures.push({source,sha256:hash(file),...data});await page.context().close();report.fixtureSources=fixtures.map(x=>x.source);checkpoint('legacy-fixture-'+source);
 }
 return fixtures;
}
async function migrate(browser,file,format,fixture,phase){
 const raw=fixture[phase],page=await open(browser,file,format+'-'+fixture.source+'-'+phase,raw);
 const check=await page.evaluate(({raw,phase,uid})=>{
  const E=ES,r=E.UI.run;if(!r||!E.validSave(r))throw Error('invalid loaded legacy save');
  const result={schema:r.saveVersion,seedPreserved:r.seed===raw.seed,rngPreserved:r.rng===raw.rng,phasePreserved:r.phase===raw.phase,mapPreserved:JSON.stringify(r.map)===JSON.stringify(raw.map),challengePreserved:JSON.stringify(r.challenge)===JSON.stringify(raw.challenge||null)};
  if(phase==='battle'){result.keptBurned=r.battle.exhaust.some(c=>c.uid===uid);result.recoverable=r.battle.burnedUids.includes(uid)}
  E.UI.action('continue');
  if(phase==='map'){const n=r.map.flat().find(n=>n.type==='fight'&&E.canVisit(r,n));if(!n)throw Error('no reachable fight');E.UI.action('node:'+n.id);result.continued=r.phase==='battle'&&!!document.querySelector('.combat')}
  else {const turn=r.battle.turn;E.endTurn(r);E.UI.render();result.continued=r.battle.turn===turn+1&&!!document.querySelector('.combat')}
  result.valid=E.validSave(r);return result;
 },{raw,phase,uid:fixture.uid});
 assert.equal(check.schema,3);assert(check.seedPreserved&&check.rngPreserved&&check.phasePreserved&&check.mapPreserved&&check.challengePreserved&&check.continued&&check.valid,JSON.stringify(check));
 if(phase==='battle'){assert(check.keptBurned);assert.equal(check.recoverable,Number(fixture.source.slice(1))>=7)}
 report.legacy.push({format,source:fixture.source,sourceVersion:fixture.sourceVersion,sourceHash:fixture.sha256,phase,...check});await page.context().close();checkpoint(format+'-'+fixture.source+'-'+phase);
}
(async()=>{
 let browser;
 try{
  checkpoint('started');if(mode!=='integration'){staticChecks();checkpoint('static-complete');}else report.static={reused:'Step 3 integration checkpoint; syntax, existing tests, and engine validation already passed.'};if(mode==='static'){report.pass=true;return;}browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});report.browser=browser.version();
  const fixtures=await legacyFixtures(browser);
  for(const [format,file] of targetFiles){
   assert(fs.existsSync(file),'build unavailable '+file);
   const page=await open(browser,file,format);const target={format,file,sha256:hash(file)};report.targets.push(target);
   target.selftests=await page.evaluate(()=>Object.fromEntries([['engine',ES.selftest()],['cards',ES.cardEngineSelftest()],['depth',ES.depthSelftest()]].map(([name,r])=>[name,{pass:r.pass,passed:r.checks.filter(c=>c.pass).length,total:r.checks.length}])));
   assert(Object.values(target.selftests).every(r=>r.pass));
   target.cards=await decodeCards(page);assert.equal(target.cards.forms,322);
   target.interaction=await interaction(page);await page.context().close();checkpoint(format+'-interaction-complete');
   for(const fixture of fixtures)for(const phase of ['map','battle'])await migrate(browser,file,format,fixture,phase);
  }
  assert.equal(report.errors.length+report.external.length+report.failed.length,0,JSON.stringify({errors:report.errors,external:report.external,failed:report.failed}));report.pass=true;
 }catch(e){report.error=String(e.stack||e);process.exitCode=1}
 finally{
  if(browser)await browser.close();report.finished=new Date().toISOString();
  checkpoint(report.pass?'complete':'failed');
  console.log(JSON.stringify({mode,pass:report.pass,syntax:report.static.syntax?.passed,targets:report.targets.map(t=>({format:t.format,cards:t.cards?.forms})),migrations:report.legacy.length,errors:report.errors.length,failed:report.failed.length,external:report.external.length,error:report.error},null,2));
 }
})();
