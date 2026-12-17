'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const checkpoints=process.argv[2]||'versions';
const sources=['v1','v2','v2.1','v3','v4','v5','v6','v7','v8','v9','v10','v11'];
const out='shots/v12-art';
const single=out+'/ember-spire-single.html';
fs.mkdirSync('reports',{recursive:true});
assert(fs.existsSync(single),'Build shots/v12-art/ember-spire-single.html before running this verifier.');
const report={method:'Real saves generated from immutable v1-v11 checkpoints; file:// offline Chromium; no screenshot or build writes',sources:[],targets:[],browser:[],newContentBrowser:[],errors:[],external:[],failed:[],pass:false};
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
async function open(browser,file,label,legacyFixtures=false){
 const context=await browser.newContext({viewport:{width:844,height:390},offline:true,reducedMotion:'reduce'});
 const page=await context.newPage();
 page.setDefaultTimeout(10000);
 page.on('pageerror',e=>report.errors.push({label,error:String(e)}));
 page.on('request',req=>{if(/^https?:/i.test(req.url()))report.external.push({label,url:req.url()});});
 page.on('requestfailed',req=>report.failed.push({label,url:req.url().slice(0,140),error:req.failure()}));
 if(legacyFixtures)await page.addInitScript(()=>{
  // Install legacy fixtures before the game's startup loader reads localStorage.
  if(window.name.startsWith('v9-save:')){localStorage.setItem('emberspire.run',decodeURIComponent(window.name.slice(8)));window.name='';}
  if(!localStorage.getItem('emberspire.meta'))localStorage.setItem('emberspire.meta',JSON.stringify({shards:25,unlocks:['herbalist','lamplighter','firepack','poisonpack','guardpack'],tutorialSeen:true}));
  if(!localStorage.getItem('emberspire.settings'))localStorage.setItem('emberspire.settings',JSON.stringify({autoFullscreen:false,muted:true}));
 });
 await page.goto(pathToFileURL(path.resolve(file)).href);
 await page.waitForFunction(()=>window.ES&&ES.newRun);
 return page;
}
async function fixture(browser,source,i){
 const file=path.join(checkpoints,source+'.html'),page=await open(browser,file,source);
 const data=await page.evaluate(i=>{
  const E=ES,r=E.newRun('warden',770001+i,['herbalist','firepack','poisonpack','guardpack'],0),map=E.clone(r);
  const n=r.map.flat().find(x=>x.type==='fight');
  if(!E.visit(r,n.id)||r.phase!=='battle')throw Error('no first fight');
  const uid=r.battle.hand[0].uid;
  if(!E.burnCard(r,uid))throw Error('burn failed');
  return {product:E.VERSION,map,battle:r,uid};
 },i);
 if(['v8','v9','v10','v11'].includes(source)){
  data.weekly=await page.evaluate(()=>{
   const weekKey='2026-12-14',r=ES.newRun('warden',ES.weeklySeed(weekKey),[],0,{type:'weekly',weekKey});
   r.floor=10;ES.visit(r,r.map[11][0].id);
   return r;
  });
 }
 report.sources.push({source,product:data.product,seed:data.map.seed,rows:data.map.map.length,sha256:hash(file),schema:data.map.saveVersion||data.map.version});
 await page.context().close();
 return {source,...data};
}
async function legacy(page,format,fixture,phase){
 await page.waitForLoadState('networkidle');
 const raw=fixture[phase],{source,uid}=fixture;
 await page.evaluate(raw=>{window.name='v9-save:'+encodeURIComponent(JSON.stringify(raw));},raw);
 await page.reload();
 await page.waitForFunction(()=>window.ES&&ES.UI);
 const check=await page.evaluate(({raw,phase,uid,source})=>{
  const r=ES.UI.run;
  if(!r||!ES.validSave(r))throw Error('migration failed '+source+':'+phase);
  const data={schema:r.saveVersion,phase:r.phase,seedPreserved:r.seed===raw.seed,rngPreserved:r.rng===raw.rng,weeklyPreserved:JSON.stringify(r.challenge)===JSON.stringify(raw.challenge||null)};
  if(phase==='battle'){
   data.keptFuel=r.battle.exhaust.some(c=>c.uid===uid);
   data.recoverable=r.battle.burnedUids.includes(uid);
  }
  ES.UI.action('continue');
  if(phase==='map'){
   const n=r.map.flat().find(x=>x.type==='fight'&&ES.canVisit(r,x));
   ES.UI.action('node:'+n.id);
   data.continued=r.phase==='battle'&&!!document.querySelector('.combat');
  }else if(phase==='weekly'){
   data.sameWeeklySeed=ES.weeklySeed(r.challenge.weekKey)===r.seed;
   data.bossVariantPreserved=(r.battle.enemies[0].variant||null)===(raw.battle.enemies[0].variant||null);
   ES.hitEnemy(r,r.battle.enemies[0],999,true);ES.checkBattle(r);ES.takeReward(r,null);
   data.continued=r.phase==='interlude'&&r.act===2||r.phase==='event'&&ES.boonEvent(r)?.id==='kilnVow';
  }else{
   const turn=r.battle.turn;
   ES.endTurn(r);ES.UI.render();
   data.continued=r.battle.turn===turn+1&&!!document.querySelector('.combat');
  }
  data.valid=ES.validSave(r);
  return data;
 },{raw,phase,uid,source});
 report.targets.push({format,source,fixture:phase,...check});
 assert.equal(check.schema,3);assert.equal(check.phase,raw.phase);
 assert(check.seedPreserved&&check.rngPreserved&&check.weeklyPreserved&&check.continued&&check.valid,JSON.stringify(check));
 if(phase==='battle'){assert(check.keptFuel);assert.equal(check.recoverable,['v7','v8','v9','v10','v11'].includes(source));}
 if(phase==='weekly')assert(check.sameWeeklySeed&&check.bossVariantPreserved);
}
async function newContentChecks(browser,file,format){
 const page=await open(browser,file,format+'-new-content'),captures=[];
 const snap=async name=>{
  await page.evaluate(()=>{const toast=document.querySelector('#toast');if(toast){toast.classList.remove('visible');toast.textContent='';}});
  const state=await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images,im=>im.decode().catch(()=>null)));return {width:innerWidth,height:innerHeight,brokenImages:Array.from(document.images).filter(im=>!im.complete||!im.naturalWidth).map(im=>im.getAttribute('src')),dialog:document.querySelector('.modal')?.getAttribute('aria-label')||null};});
  assert.equal(state.brokenImages.length,0,name+' broken image');captures.push({name,...state});
 };
 await page.evaluate(()=>{
  ES.UI.meta.tutorialSeen=true;ES.store.set('settings',{autoFullscreen:false,muted:true});
  const r=ES.newRun('warden',481071,[],0);r.current={type:'fight'};r.relics.push('retortseal');ES.startBattle(r,['cinderwinder']);
  r.battle.hand=['kilnscript','ashrake','kilnveil'].map(id=>ES.card(r,id));r.battle.energy=3;r.battle.ember=6;ES.UI.run=r;ES.UI.render();
 });
 for(const id of ['kilnscript','ashrake','kilnveil']){
  await page.evaluate(id=>ES.UI.inspect(ES.UI.run.battle.hand.find(c=>c.id===id)),id);
  assert((await page.locator('.modal').innerText()).includes(await page.evaluate(id=>ES.cards[id].name,id)));
  if(id==='kilnscript')await page.waitForTimeout(500);
  await snap('card-'+id);await page.locator('[data-action="close"]').last().click();
 }
 await page.locator('[data-glossary="relic:retortseal"]').first().click();
 assert((await page.locator('.glossary-body').innerText()).includes('之后首次燃牌'));
 await snap('relic-retortseal');await page.locator('[data-action="close"]').last().click();
 await page.locator('[data-glossary="enemy:cinderwinder"]').first().click();
 assert((await page.locator('.glossary-body').innerText()).includes('搬灰窑卒'));
 await snap('enemy-cinderwinder');await page.locator('[data-action="close"]').last().click();
 await page.evaluate(()=>{const r=ES.newRun('warden',481072,[],0);r.phase='event';r.current={type:'event'};r.event='afterfire';ES.UI.run=r;ES.UI.render();});
 assert((await page.locator('.node-options').innerText()).includes('回薪扣'));
 await snap('event-afterfire');
 report.newContentBrowser.push({format,captures});await page.context().close();
}
async function flow(page,format){
 const check={format,steps:[]};
 const click=async action=>page.locator('[data-action="'+action+'"]').first().click();
 const snap=async name=>{
  await page.waitForTimeout(120);
  check.steps.push(name);
 };
 const result=await page.evaluate(()=>ES.selftest());
 assert(result.pass,JSON.stringify(result.checks.filter(x=>!x.pass)));
 check.selftest=result.checks.map(({name,pass,detail})=>({name,pass,...(detail===undefined?{}:{detail})}));
 await page.evaluate(()=>{
  ES.UI.meta.tutorialSeen=true;
  ES.store.set('settings',{autoFullscreen:false,muted:true});
  const r=ES.newRun('warden',15309,[],0);
  r.relics.push('ironloom','phoenixquill');
  r.floor=10;ES.UI.run=r;ES.UI.render();
 });
 const boss=page.locator('.map-node.boss');
 const label=await boss.getAttribute('aria-label');
 const variant=await page.evaluate(()=>ES.UI.run.map[11][0].variant);
 assert(label.includes(await page.evaluate(id=>ES.eliteModifiers[id].name,variant)));
 await boss.click();
 await page.locator('[data-glossary="variant:'+variant+'"]').first().waitFor();
 await snap('boss');
 await page.locator('[data-glossary="relic:ironloom"]').first().click();
 const relic=await page.evaluate(()=>ES.relics.ironloom);
 assert.equal(await page.getByRole('dialog').locator('h2').innerText(),'遗物 · '+relic.icon+' '+relic.name);
 assert((await page.locator('.glossary-body').textContent()).includes(relic.desc));
 await click('close');
 await page.locator('[data-glossary="link-temper"]').click();
 const link=await page.evaluate(()=>ES.relicSynergies.find(x=>x.id==='temper'));
 assert.equal(await page.getByRole('dialog').locator('h2').innerText(),'遗物联动 · '+link.name);
 assert((await page.locator('.glossary-body').innerText()).includes(link.desc));
 await click('close');
 for(const act of [1,2]){
  await page.evaluate(act=>{
   const r=ES.UI.run;
   if(act===2){r.floor=10;ES.visit(r,r.map[11][0].id);}
   for(const e of r.battle.enemies)ES.hitEnemy(r,e,999,false);
   ES.checkBattle(r);ES.UI.render();
  },act);
  await click('reward:skip');
  await page.locator('[data-action="event:2"]').waitFor();
  assert.equal(await page.locator('.node-options .choice').count(),3);
  assert.equal(await page.locator('.node-options .choice').filter({hasText:'代价'}).count(),3);
  await snap('choice'+act);
  const expected=act===1?'kilnVow':'loomVow';
  assert.equal(await page.evaluate(()=>ES.store.get('run',null)?.event),expected,format+' stored vow');
  await page.reload();await page.waitForFunction(()=>window.ES&&ES.UI);
  assert.equal(await page.evaluate(()=>ES.UI.run?.event),expected,format+' saved vow');
  await page.evaluate(()=>document.fonts.ready);
  await click('continue');
  assert.equal(await page.evaluate(()=>ES.boonEvent(ES.UI.run)?.id),expected,format+' resumed vow');
  await page.locator('[data-action="event:0"]').waitFor();
  if(act===1){
   await click('event:0');
   await click('nextact');assert.equal(await page.evaluate(()=>ES.UI.run.boons[0]),'wildfire');
   await page.setViewportSize({width:667,height:375});
  }else{
   await click('leave');
   assert.deepEqual(await page.evaluate(()=>ES.UI.run.boons),['wildfire','ironveil']);
   await page.locator('[data-status="boon-ironveil"]').waitFor();
   await snap('finale');
   await page.locator('[data-status="boon-ironveil"]').click();
   assert((await page.locator('.glossary-body').innerText()).includes('能量'));
   await click('close');
   await page.evaluate(()=>{
    const r=ES.UI.run;
    ES.hitEnemy(r,r.battle.enemies[0],999,false);ES.checkBattle(r);ES.UI.render();
   });
   await page.locator('.result-victory').waitFor();
   assert.deepEqual(await page.evaluate(()=>ES.UI.meta.history[0].recap.boons),['wildfire','ironveil']);
   check.won=true;
  }
 }
 report.browser.push(check);
}
async function main(){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  report.chromium=browser.version();
  const fixtures=[];
  for(const [i,source] of sources.entries())fixtures.push(await fixture(browser,source,i));
  for(const [format,file] of [['folder','index.html'],['single',single]]){
   await newContentChecks(browser,file,format);
   const page=await open(browser,file,format,true);
   for(const item of fixtures)for(const phase of item.weekly?['map','battle','weekly']:['map','battle'])await legacy(page,format,item,phase);
   await page.waitForLoadState('networkidle');
   await page.context().close();
   // Test real reloads without the legacy fixture initializer.
   const fresh=await open(browser,file,format);
   await flow(fresh,format);await fresh.waitForLoadState('networkidle');await fresh.context().close();
  }
  assert.equal(report.errors.length+report.external.length+report.failed.length,0,JSON.stringify([report.errors,report.external,report.failed]));
  report.inputHashes=Object.fromEntries(['index.html','js/ui.js','js/core.js','js/storage.js','js/fx.js','js/audio.js',single].map(file=>[file,hash(file)]));
  report.pass=true;
 }catch(e){report.error=String(e.stack||e);console.error(e);process.exitCode=1;}
 finally{
  await browser.close();fs.writeFileSync('reports/v12-art-legacy.json',JSON.stringify(report,null,2)+'\n');
  console.log({pass:report.pass,sources:report.sources.length,migrations:report.targets.length,errors:report.errors.length,external:report.external.length,failed:report.failed.length});
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
