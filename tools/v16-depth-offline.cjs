'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const single=process.argv[2]||'shots/v16-depth/ember-spire-single.html',beforeDir='shots/v16-depth/before',finalDir='shots/v16-depth/final';
fs.mkdirSync(beforeDir,{recursive:true});fs.mkdirSync(finalDir,{recursive:true});
const report={version:'16.0.0',schema:3,targets:[],browser:[],migrations:[],screenshots:[],errors:[],external:[],failed:[],pass:false};
let browser;
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
async function open(file,label){
  const context=await browser.newContext({viewport:{width:844,height:390},offline:true,reducedMotion:'reduce'});
  const page=await context.newPage();page.setDefaultTimeout(12000);
  page.on('pageerror',e=>report.errors.push({label,error:String(e)}));
  page.on('request',req=>{if(/^https?:/i.test(req.url()))report.external.push({label,url:req.url()});});
  page.on('requestfailed',req=>report.failed.push({label,url:req.url().slice(0,180),error:req.failure()}));
  await page.goto(pathToFileURL(path.resolve(file)).href);
  await page.waitForFunction(()=>window.ES&&ES.UI&&ES.newRun);
  return {context,page};
}
async function snap(page,dir,name){
  await page.evaluate(()=>document.fonts&&document.fonts.ready);
  const target=path.join(dir,name+'.png');await page.screenshot({path:target,animations:'disabled'});
  const bytes=fs.readFileSync(target);assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[844,390]);
  const item={path:target,width:844,height:390,sha256:createHash('sha256').update(bytes).digest('hex')};report.screenshots.push(item);return item;
}
async function closeModal(page){
  const close=page.locator('[data-action="close"]').last();if(await close.count())await close.click();else await page.keyboard.press('Escape');
  await page.waitForTimeout(20);
}
async function selftests(page,label){
  const result=await page.evaluate(()=>({engine:ES.selftest(),cards:ES.cardEngineSelftest(),depth:ES.depthSelftest(),version:ES.VERSION,schema:ES.SAVE_VERSION,counts:{cards:Object.keys(ES.cards).length,relics:Object.keys(ES.relics).length,events:ES.events.length,codexEvents:ES.events.filter(e=>!e.requiresFlag).length,enemies:Object.keys(ES.enemies).length,characters:Object.keys(ES.characters).length}}));
  assert(result.engine.pass&&result.cards.pass&&result.depth.pass,label+' selftest');assert.equal(result.version,'16.0.0');assert.equal(result.schema,3);assert.deepEqual(result.counts,{cards:155,relics:65,events:42,codexEvents:39,enemies:40,characters:3});
  report.browser.push({label,version:result.version,schema:result.schema,counts:result.counts,selftests:{engine:result.engine.checks.length,cards:result.cards.checks.length,depth:result.depth.checks.length}});return result;
}
async function migration(page,label){
  const out=await page.evaluate(()=>{
    const raw=ES.newRun('warden',160001,[]);
    raw.version=1;raw.saveVersion=1;delete raw.stats.pulseReturns;delete raw.challenge;
    const old=ES.migrateSave(ES.clone(raw));
    const latest=ES.newRun('warden',160002,[]);latest.version=15;latest.saveVersion=3;delete latest.stats.pulseReturns;
    const v15=ES.migrateSave(ES.clone(latest));
    return {oldValid:!!old&&ES.validSave(old),oldSchema:old&&old.saveVersion,oldSeed:old&&old.seed===raw.seed,oldPulse:old&&old.stats.pulseReturns===0,v15Valid:!!v15&&ES.validSave(v15),v15Schema:v15&&v15.saveVersion,v15Seed:v15&&v15.seed===latest.seed,v15Pulse:v15&&v15.stats.pulseReturns===0};
  });
  assert(out.oldValid&&out.oldSchema===3&&out.oldSeed&&out.oldPulse&&out.v15Valid&&out.v15Schema===3&&out.v15Seed&&out.v15Pulse,label+' migration');report.migrations.push({label,...out});
}
async function content(page,label){
  const captures=[];const modalText=()=>page.locator('.modal').innerText();
  const openGlossary=async key=>{await page.evaluate(()=>ES.UI.action('glossary'));const loc=page.locator('.glossary-list [data-glossary="'+key+'"]').first();await loc.waitFor();await loc.click();await page.locator('.modal').waitFor();};
  await page.evaluate(()=>{ES.UI.meta.tutorialSeen=true;ES.store.set('settings',{autoFullscreen:false,muted:true});const r=ES.newRun('warden',160010,[]);r.current={type:'elite'};r.relics=['pulseanchor','ashledger'];ES.startBattle(r,['returnscribe']);r.battle.hand=['cinderbrace','emberrelay','verdigrisloom','venomsplice','wickturn','cinderchorus'].map(id=>ES.card(r,id));r.battle.energy=3;r.battle.ember=3;ES.UI.run=r;ES.UI.render();});
  for(const id of ['cinderbrace','emberrelay','verdigrisloom','venomsplice','wickturn','cinderchorus']){await page.evaluate(id=>ES.UI.inspect(ES.UI.run.battle.hand.find(c=>c.id===id)),id);await page.locator('.modal').waitFor();assert((await modalText()).includes(await page.evaluate(id=>ES.cards[id].name,id)));captures.push(await snap(page,finalDir,label+'-card-'+id));await closeModal(page);}
  for(const [id,name] of [['pulseanchor','脉回锚'],['ashledger','灰烬账页']]){await openGlossary('relic:'+id);assert((await modalText()).includes(name));captures.push(await snap(page,finalDir,label+'-relic-'+id));await closeModal(page);}
  for(const [id,name] of [['cinderarchivist','余脉档案官'],['returnscribe','归页抄手']]){await openGlossary('enemy:'+id);assert((await modalText()).includes(name));captures.push(await snap(page,finalDir,label+'-enemy-'+id));await closeModal(page);}
  for(const id of ['v16cinderarchive','v16greenwick']){await page.evaluate(id=>{const r=ES.newRun('warden',160011,[]);r.phase='event';r.current={type:'event'};r.event=id;ES.UI.run=r;ES.UI.render();},id);await page.locator('.node-options').waitFor();assert((await page.locator('.node-options').innerText()).length>20);captures.push(await snap(page,finalDir,label+'-event-'+id));}
  await page.evaluate(()=>{const m=ES.UI.meta,weekKey=ES.weekKey();m.codex={cards:Object.keys(ES.cards),relics:Object.keys(ES.relics),events:ES.events.filter(e=>!e.requiresFlag).map(e=>e.id),enemies:Object.keys(ES.enemies),fuelledRuns:4,fuelledTurns:10,conversions:22,pulseTriggers:18,pulseLoops:10,pulseReturns:10,milestones:['firstFuelLoop','tenFuelLoops','firstPulseLoop','tenPulseLoops','firstPulseReturn','tenPulseReturns']};m.weeklyRecords=[{weekKey,seed:ES.weeklySeed(weekKey),attempts:3,wins:1,bestAct:2,bestFloor:12,latestResult:'won',latestCharacter:'warden',fuelledTurns:7,pulseLoops:4,pulseReturns:3}];ES.store.set('meta',m);ES.UI.action('weekly');});
  await page.locator('main.weekly-trace').waitFor();assert((await page.locator('main.weekly-trace').innerText()).includes('3 次尝试 · 1 场胜利'));captures.push(await snap(page,finalDir,label+'-weekly-progress'));
  await page.evaluate(()=>ES.UI.action('glossary'));const progress=page.locator('.glossary-list [data-glossary="depthProgress"]').first();await progress.waitFor();await progress.click();await page.locator('.modal').waitFor();const text=await modalText();assert(text.includes('V16角色牌 6/6')&&text.includes('下一目标'));captures.push(await snap(page,finalDir,label+'-codex-progress'));
  report.targets.push({label,captures:captures.length});
}
async function flow(file,label){
  const pair=await open(file,label);try{await selftests(pair.page,label);await migration(pair.page,label);const start=await pair.page.evaluate(()=>{const r=ES.newRun('warden',160020,[]),n=r.map.flat().find(x=>x.type==='fight');ES.visit(r,n.id);ES.UI.run=r;ES.UI.render();return {phase:r.phase,combat:!!document.querySelector('.combat'),seed:r.seed};});assert.equal(start.phase,'battle');assert(start.combat);await content(pair.page,label);}finally{await pair.context.close();}}
async function main(){
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{
    for(const [file,label] of [['index.html','folder'],[single,'single']]){
      if(!fs.existsSync(path.join(beforeDir,label+'-menu.png'))){const base=await open(file,label+'-before');try{await snap(base.page,beforeDir,label+'-menu');}finally{await base.context.close();}}
      await flow(file,label);
    }
    assert.equal(report.errors.length+report.external.length+report.failed.length,0,JSON.stringify({errors:report.errors,external:report.external,failed:report.failed}));report.pass=true;
  }catch(error){report.error=String(error.stack||error);console.error(error);process.exitCode=1;}finally{if(browser)await browser.close();fs.writeFileSync('reports/v16-depth-offline.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({pass:report.pass,browser:report.browser.length,migrations:report.migrations.length,targets:report.targets.length,screenshots:report.screenshots.length,errors:report.errors.length,external:report.external.length,failed:report.failed.length},null,2));}}
main().catch(error=>{console.error(error);process.exitCode=1;});
