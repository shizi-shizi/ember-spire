'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
const checkpoints=process.argv[2]||(fs.existsSync('versions/v12.html')?'versions':'../../../../files/roguelike/versions');
const sources=['v1','v2','v2.1','v3','v4','v5','v6','v7','v8','v9','v10','v11','v12','v13','v14'];
const out='shots/v15-depth',single=out+'/ember-spire-single.html';
fs.mkdirSync(out,{recursive:true});fs.mkdirSync('reports',{recursive:true});
execFileSync('python3',['build.py','--output',single,'--report','reports/v15-depth-build.json'],{stdio:'inherit'});
const buildReport=JSON.parse(fs.readFileSync('reports/v15-depth-build.json','utf8'));
const screenshotsOnly=process.argv.includes('--screenshots-only');
const report={version:'15.0.0',build:buildReport,sources:[],targets:[],browser:[],newContentBrowser:[],errors:[],external:[],failed:[],pass:false};
if(screenshotsOnly&&fs.existsSync('reports/v15-depth-offline.json'))Object.assign(report,JSON.parse(fs.readFileSync('reports/v15-depth-offline.json','utf8')));
report.build=buildReport;report.newContentBrowser=[];report.errors=[];report.external=[];report.failed=[];report.pass=false;
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const sourceNumber=source=>source==='v2.1'?2.1:Number(source.slice(1));
async function open(browser,file,label,legacyFixtures=false){
 const context=await browser.newContext({viewport:{width:844,height:390},offline:true,reducedMotion:'reduce'});
 const page=await context.newPage();page.setDefaultTimeout(12000);
 page.on('pageerror',e=>report.errors.push({label,error:String(e)}));
 page.on('request',req=>{if(/^https?:/i.test(req.url()))report.external.push({label,url:req.url()});});
 page.on('requestfailed',req=>report.failed.push({label,url:req.url().slice(0,180),error:req.failure()}));
 if(legacyFixtures)await page.addInitScript(()=>{
  if(window.name.startsWith('v15-save:')||window.name.startsWith('v13-save:')){const prefix=window.name.startsWith('v15-save:')?'v15-save:':'v13-save:';localStorage.setItem('emberspire.run',decodeURIComponent(window.name.slice(prefix.length)));window.name='';}
  if(!localStorage.getItem('emberspire.meta'))localStorage.setItem('emberspire.meta',JSON.stringify({shards:25,unlocks:['herbalist','lamplighter','firepack','poisonpack','guardpack'],tutorialSeen:true}));
  if(!localStorage.getItem('emberspire.settings'))localStorage.setItem('emberspire.settings',JSON.stringify({autoFullscreen:false,muted:true}));
 });
 await page.goto(pathToFileURL(path.resolve(file)).href);
 await page.waitForFunction(()=>window.ES&&ES.newRun&&ES.UI);
 return page;
}
async function fixture(browser,source,i){
 const file=path.join(checkpoints,source+'.html'),page=await open(browser,file,source);
 const data=await page.evaluate(i=>{
  const E=ES,r=E.newRun('warden',770001+i,['herbalist','firepack','poisonpack','guardpack'],0),map=E.clone(r);
  const n=r.map.flat().find(x=>x.type==='fight');if(!n||!E.visit(r,n.id)||r.phase!=='battle')throw Error('no first fight '+E.VERSION);
  const uid=r.battle.hand[0]?.uid;if(!uid||!E.burnCard(r,uid))throw Error('burn failed '+E.VERSION);
  return {product:E.VERSION,map,battle:r,uid};
 },i);
 if(sourceNumber(source)>=8){
  data.weekly=await page.evaluate(()=>{const weekKey='2026-12-14',r=ES.newRun('warden',ES.weeklySeed(weekKey),[],0,{type:'weekly',weekKey});r.floor=10;ES.visit(r,r.map[11][0].id);return r;});
 }
 report.sources.push({source,product:data.product,seed:data.map.seed,rows:data.map.map.length,sha256:hash(file),schema:data.map.saveVersion||data.map.version,weekly:!!data.weekly});
 await page.context().close();return {source,...data};
}
async function legacy(page,format,fixture,phase){
 await page.evaluate(raw=>{window.name='v15-save:'+encodeURIComponent(JSON.stringify(raw));},fixture[phase]);
 await page.reload();await page.waitForFunction(()=>window.ES&&ES.UI&&ES.UI.run);
 const check=await page.evaluate(({raw,phase,uid,source})=>{
  const E=ES,r=E.UI.run;if(!r||!E.validSave(r))throw Error('migration failed '+source+':'+phase);
  const data={schema:r.saveVersion,phase:r.phase,seedPreserved:r.seed===raw.seed,rngPreserved:r.rng===raw.rng,weeklyPreserved:JSON.stringify(r.challenge)===JSON.stringify(raw.challenge||null),pulseFields:Number(r.stats.pulseLoops||0)===0&&Number(r.stats.pulseReturns||0)===0&&Number(E.loadMeta().codex.pulseReturns||0)===0};
  if(phase==='battle'){data.keptFuel=r.battle.exhaust.some(c=>c.uid===uid);data.recoverable=r.battle.burnedUids.includes(uid);}
  E.UI.action('continue');
  if(phase==='map'){const n=r.map.flat().find(x=>x.type==='fight'&&E.canVisit(r,x));if(!n)throw Error('no continuation fight '+source);E.UI.action('node:'+n.id);data.continued=r.phase==='battle'&&!!document.querySelector('.combat');}
  else if(phase==='weekly'){data.sameWeeklySeed=E.weeklySeed(r.challenge.weekKey)===r.seed;data.bossVariantPreserved=(r.battle.enemies[0].variant||null)===(raw.battle.enemies[0].variant||null);E.hitEnemy(r,r.battle.enemies[0],999,true);E.checkBattle(r);E.takeReward(r,null);data.continued=(r.phase==='interlude'&&r.act===2)||(r.phase==='event'&&E.boonEvent(r)?.id==='kilnVow');}
  else{const turn=r.battle.turn;E.endTurn(r);E.UI.render();data.continued=r.battle.turn===turn+1&&!!document.querySelector('.combat');}
  data.valid=E.validSave(r);return data;
 },{raw:fixture[phase],phase,uid:fixture.uid,source:fixture.source});
 report.targets.push({format,source:fixture.source,fixture:phase,...check});
 assert.equal(check.schema,3);assert.equal(check.phase,fixture[phase].phase);
 assert(check.seedPreserved&&check.rngPreserved&&check.weeklyPreserved&&check.continued&&check.valid&&check.pulseFields,JSON.stringify(check));
 if(phase==='battle'){assert(check.keptFuel);assert.equal(check.recoverable,sourceNumber(fixture.source)>=7);}
 if(phase==='weekly')assert(check.sameWeeklySeed&&check.bossVariantPreserved);
}
async function newContentShots(browser,file,format){
 const page=await open(browser,file,format+'-new-content'),captures=[];
 const snap=async (name,keepToast=false)=>{
  if(!keepToast)await page.evaluate(()=>{const t=document.querySelector('#toast');if(t){t.classList.remove('visible');t.textContent='';}});
  const target=out+'/'+format+'-'+name+'.png';await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:target,animations:'disabled'});
  const png=fs.readFileSync(target);assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[844,390]);captures.push({name,path:target,width:844,height:390,sha256:createHash('sha256').update(png).digest('hex')});
 };
 const modalText=()=>page.locator('.modal').innerText();
 const close=async()=>{const button=page.locator('[data-action="close"]').last();if(await button.count())await button.click();};
 const openGlossaryItem=async key=>{
  await page.evaluate(()=>ES.UI.action('glossary'));
  const loc=page.locator('.glossary-list [data-glossary="'+key+'"]').first();await loc.waitFor();await loc.click();await page.locator('.modal').waitFor();
 };
 await page.evaluate(()=>{
  ES.UI.meta.tutorialSeen=true;ES.store.set('settings',{autoFullscreen:false,muted:true});
  const r=ES.newRun('warden',481071,[],0);r.current={type:'elite'};r.relics=['pulsefuse','returncounter','wickrelay'];ES.startBattle(r,['cinderregistrar']);
  r.battle.hand=['emberhinge','cinderhandoff','greenstitch','wickchorus'].map(id=>ES.card(r,id));r.battle.energy=3;r.battle.ember=6;ES.UI.run=r;ES.UI.render();
 });
 for(const id of ['emberhinge','cinderhandoff','greenstitch','wickchorus']){
  await page.evaluate(id=>ES.UI.inspect(ES.UI.run.battle.hand.find(c=>c.id===id)),id);await page.locator('.modal').waitFor();
  assert((await modalText()).includes(await page.evaluate(id=>ES.cards[id].name,id)));await snap('card-'+id);await close();
 }
 for(const [id,name] of [['pulsefuse','脉火熔丝'],['returncounter','回收计数扣'],['wickrelay','续芯接线']]){await openGlossaryItem('relic:'+id);assert((await modalText()).includes(name));await snap('relic-'+id);await close();}
 for(const [id,name] of [['pulseherald','听脉使'],['cinderregistrar','回收簿官']]){await openGlossaryItem('enemy:'+id);assert((await modalText()).includes(name));await snap('enemy-'+id);await close();}
 for(const [id,a,b] of [['pulseweave','灰脉铰链','脉火熔丝'],['ashcrossing','青脉缝甲','回收计数扣']]){await page.evaluate(id=>{const r=ES.newRun('warden',481073,[],0);r.phase='event';r.current={type:'event'};r.event=id;ES.UI.run=r;ES.UI.render();},id);await page.locator('.node-options').waitFor();const eventText=await page.locator('.node-options').innerText();assert(eventText.includes(a)&&eventText.includes(b));await snap('event-'+id);}
 await page.evaluate(()=>{const m=ES.UI.meta,weekKey=ES.weekKey();m.codex={cards:Object.keys(ES.cards),relics:Object.keys(ES.relics),events:ES.events.filter(e=>!e.requiresFlag).map(e=>e.id),enemies:Object.keys(ES.enemies),fuelledRuns:4,fuelledTurns:10,conversions:22,pulseTriggers:18,pulseLoops:10,pulseReturns:10,milestones:['firstFuelLoop','tenFuelLoops','firstPulseLoop','tenPulseLoops','firstPulseReturn','tenPulseReturns']};m.weeklyRecords=[{weekKey,seed:ES.weeklySeed(weekKey),attempts:3,wins:1,bestAct:2,bestFloor:12,latestResult:'won',latestCharacter:'warden',fuelledTurns:7,pulseLoops:4,pulseReturns:3}];ES.store.set('meta',m);ES.UI.action('weekly');});
 await page.locator('main.weekly-trace').waitFor();assert((await page.locator('main.weekly-trace').innerText()).includes('3 次尝试 · 1 场胜利'));await snap('weekly-progress');
 await page.evaluate(()=>ES.UI.action('glossary'));const progress=page.locator('.glossary-list [data-glossary="depthProgress"]').first();await progress.waitFor();await progress.click();await page.locator('.modal').waitFor();
 const progressText=await modalText();assert(progressText.includes('十次续火 10/10（已达成）')&&progressText.includes('十次回声 10/10（已达成）')&&progressText.includes('十回脉归 10/10（已达成）')&&progressText.includes('V15角色牌 6/6')&&progressText.includes('下一目标'));await snap('codex-progress');await close();
 await page.evaluate(()=>{const m=ES.UI.meta;m.codex={cards:[],relics:[],events:[],enemies:[],fuelledRuns:0,fuelledTurns:0,conversions:0,pulseTriggers:0,pulseLoops:0,pulseReturns:0,milestones:[]};m.weeklyRecords=[];ES.store.set('meta',m);ES.UI.menu();const r=ES.newRun('warden',481075,[],0);r.phase='lost';r.deathCause='verification';r.stats.battles=1;r.stats.fuelledTurns=1;r.stats.pulseLoops=1;r.stats.pulseReturns=1;ES.settle(r,m);});
 const toast=page.locator('#toast');await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('初识回炼')&&document.querySelector('#toast').textContent.includes('脉回初见'));await snap('milestone-toast',true);
 report.newContentBrowser.push({format,captures});await page.context().close();
}
async function flow(page,format){
 const result=await page.evaluate(()=>({engine:ES.selftest(),cards:ES.cardEngineSelftest(),depth:ES.depthSelftest()}));
 assert(result.engine.pass&&result.cards.pass&&result.depth.pass,format+' selftests');
 const run=await page.evaluate(()=>{const r=ES.newRun('warden',15309,[],0),n=r.map.flat().find(x=>x.type==='fight');ES.visit(r,n.id);ES.UI.run=r;ES.UI.render();return {version:ES.VERSION,phase:r.phase,combat:!!document.querySelector('.combat'),seed:r.seed};});
 assert.equal(run.version,'15.0.0');assert.equal(run.phase,'battle');assert(run.combat);report.browser.push({format,run,selftests:{engine:result.engine.checks.length,cards:result.cards.checks.length,depth:result.depth.checks.length}});
}
async function main(){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  report.chromium=browser.version();
  if(screenshotsOnly){for(const [format,file] of [['folder','index.html'],['single',single]])await newContentShots(browser,file,format);assert.equal(report.errors.length+report.external.length+report.failed.length,0);report.pass=true;return;}
  const fixtures=[];for(const [i,source] of sources.entries())fixtures.push(await fixture(browser,source,i));
  for(const [format,file] of [['folder','index.html'],['single',single]]){
   await newContentShots(browser,file,format);
   const page=await open(browser,file,format,true);
   for(const item of fixtures)for(const phase of item.weekly?['map','battle','weekly']:['map','battle'])await legacy(page,format,item,phase);
   await page.context().close();const fresh=await open(browser,file,format);await flow(fresh,format);await fresh.context().close();
  }
  assert.equal(report.errors.length+report.external.length+report.failed.length,0,JSON.stringify([report.errors,report.external,report.failed]));report.pass=true;
 }catch(e){report.error=String(e.stack||e);console.error(e);process.exitCode=1;}
 finally{await browser.close();fs.writeFileSync('reports/v15-depth-offline.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({pass:report.pass,sources:report.sources.length,migrations:report.targets.length,browser:report.browser.length,newContent:report.newContentBrowser.length,errors:report.errors.length,external:report.external.length,failed:report.failed.length},null,2));}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
