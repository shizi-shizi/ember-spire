'use strict';
const assert=require('node:assert/strict');
const E=require('../tests/harness.cjs')();

const cardIds=['coalstep','ashletter','lamplight','returnkiln','embertide','smokepulse','venomember','ashvenom','emberguard','fuelcounter','ashpledge','lastwick'];
const relicIds=['emberglass','ashscribe','returnloop','greenledger','emberdebt','coalreader'];
const eventIds=['fuelcontract','ashmarket','cinderchoir','blueashledger','kilnreply'];
const enemyIds=['ashcarrier','emberdebtor','cinderwrit','ashnotary'];
assert.equal(E.VERSION,'8.0.0');assert.equal(E.SAVE_VERSION,3);
assert.equal(Object.keys(E.cards).length,126);assert.equal(Object.keys(E.relics).length,49);assert.equal(E.events.length,29);assert.equal(Object.keys(E.enemies).length,29);
for(const id of cardIds){
 const card=E.cards[id];assert(card&&card.v8Card,id+' registered');assert(card.effects.length&&card.effects.every(e=>E.combatEffectKinds.includes(e.kind)),id+' uses supported effects');
 assert(E.cardPool(E.newRun('warden',100,[],0)).includes(id),id+' reachable through reward/shop pool');
 assert(E.cardText({id}).length>20,id+' has complete card rules text');
}
for(const id of relicIds){assert(E.relics[id]&&E.relics[id].desc.length>10,id+' codex text');assert(E.relics[id].hooks.length,id+' has a live hook');}
const selectedRelics=new Set();for(let i=0;i<5000;i++){const r={rng:(i*7919+12345)>>>0,relics:[]},id=E.randomRelic(r);if(relicIds.includes(id))selectedRelics.add(id);}for(const id of relicIds)assert(selectedRelics.has(id),id+' can be awarded by the ordinary weighted relic pool');
for(const id of enemyIds){
 const enemy=E.enemies[id];assert(enemy&&enemy.pattern.length>=4&&enemy.detail.length>40,id+' has a distinct documented cycle');
 const r={act:enemy.act,difficulty:0,enemySerial:0};const live=E.makeEnemy(r,id);
 for(let i=0;i<enemy.pattern.length;i++){live.step=i;assert.equal(E.intent(live).kind,enemy.pattern[i].kind,id+' intent '+i);}
 const pool=Object.values(E.enemies).filter(x=>x.act===enemy.act&&!x.boss&&(enemy.elite?x.elite:!x.elite)&&x.id!=='wisp').map(x=>x.id);
 assert(pool.includes(id),id+' included in actual encounter selection pool');
 const selected=new Set();for(let i=0;i<3000;i++)selected.add(E.pick({rng:(i*7919+12345)>>>0},pool));assert(selected.has(id),id+' can be selected by the ordinary encounter picker');
}
const seenEvents=new Set();
for(let i=0;i<1200;i++){const r={rng:(i*7919+12345)>>>0,eventsSeen:[],worldFlags:{}};E.chooseEvent(r);seenEvents.add(r.event);}
for(const id of eventIds)assert(seenEvents.has(id),id+' is reachable from an ordinary random event pick');
for(const id of eventIds){
 const event=E.events.find(x=>x.id===id);assert(event&&event.text.length>30&&event.choices.length>=2,id+' has complete story and choices');
 for(let i=0;i<event.choices.length;i++){const r=E.newRun('warden',800+i,[],0);r.phase='event';r.event=id;r.gold=999;assert(E.applyEvent(r,i),id+' choice '+i+' resolves');assert.equal(r.phase,'map');}
}
const battle=(relics,char='warden')=>{const r=E.newRun(char,9831,[],0);r.relics=relics.slice();r.current={type:'fight'};E.startBattle(r,['sentry']);return r;};
{
 const r=battle(['emberglass']);const b=r.battle;b.hand=[E.card(r,'ashletter')];b.energy=3;b.ember=2;b.empower='flare';assert(E.playCard(r,b.hand[0].uid));assert.equal(b.block,7,'flare block plus one-per-turn relic block');
}
{
 const r=battle(['ashscribe']);const b=r.battle;b.hand=[E.card(r,'guard'),E.card(r,'guard')];assert(E.burnCard(r,b.hand[0].uid));assert.equal(b.ember,1);assert(E.burnCard(r,b.hand[0].uid));assert.equal(b.ember,3,'second burn grants the relic ember');
}
{
 const r=battle(['returnclasp','returnloop'],'herbalist');const b=r.battle;b.hand=[E.card(r,'guard')];b.draw=[E.card(r,'bell')];b.discard=[];b.exhaust=[];b.burnedUids=[];assert(E.burnCard(r,b.hand[0].uid));assert.equal(E.recoverBurn(r,1).length,1);assert.equal(b.block,3);assert.equal(b.hand.length,1,'same first recovery triggers both relics');
}
{
 const r=battle(['mouldwick','greenledger']);const b=r.battle,e=b.enemies[0];b.hand=[E.card(r,'ashvenom')];b.exhaust=[];b.burnedUids=[];b.discard=[];e.status.poison=3;r.hp=20;assert(E.burnCard(r,b.hand[0].uid));assert.equal(E.recoverBurn(r,1).length,1);assert.equal(e.status.poison,4,'same poison recovery triggers both relics');assert.equal(r.hp,22);
}
{
 const r=battle(['coalreader']);const b=r.battle;b.hand=[E.card(r,'coalstep')];b.draw=[E.card(r,'bell')];b.exhaust=[];b.burnedUids=[];assert(E.burnCard(r,b.hand[0].uid));assert.equal(b.hand.length,1,'burning an attack draws through the relic');
}
{
 const r=E.newRun('warden',12,[],0);r.relics=['emberdebt'];r.gold=0;E.trigger(r,'map',{node:{type:'event'}});assert.equal(r.gold,12,'event route relic is dispatched');
}
const week='2026-12-14';assert.equal(E.weekKey(new Date('2026-12-16T12:00:00Z')),week);assert.equal(E.weeklySeed(week),E.weeklySeed(week));assert.notEqual(E.weeklySeed(week),E.weeklySeed('2026-12-21'));
{
 const r=E.newRun('warden',E.weeklySeed(week),[],0,{type:'weekly',weekKey:week});r.phase='lost';r.floor=4;r.started=Date.now();const m=E.loadMeta();E.settle(r,m);assert.equal(m.weeklyRecords[0].attempts,1);assert.equal(m.weeklyRecords[0].bestFloor,5);E.settle(r,m);assert.equal(m.weeklyRecords[0].attempts,1,'settlement is idempotent');
}
for(const sourceVersion of [1,2]){
 const r=E.newRun('warden',2200+sourceVersion,[],0);r.current={type:'fight'};E.startBattle(r,['sentry']);
 if(sourceVersion===2){const card=r.battle.hand[0];E.burnCard(r,card.uid);}
 r.version=sourceVersion;r.saveVersion=sourceVersion;delete r.challenge;
 if(sourceVersion===1){for(const k of ['saveVersion','eventsSeen','removals','deathCause','difficulty','unlocks','started','noDamageBossClears','bossDamageTaken','bossClearRecorded'])delete r[k];r.version=1;}
 const rng=r.rng,seed=r.seed,migrated=E.migrateSave(r);assert.equal(migrated.version,3);assert.equal(migrated.saveVersion,3);assert.equal(migrated.seed,seed);assert.equal(migrated.rng,rng);assert(E.validSave(migrated));
 if(sourceVersion===2)assert.equal(migrated.battle.burnedUids.length,1,'v2 recovery provenance survives migration');
}
const selftest=E.selftest();assert(selftest.pass,'inherited engine selftest passes');
console.log(JSON.stringify({pass:true,counts:{cards:Object.keys(E.cards).length,relics:Object.keys(E.relics).length,events:E.events.length,enemies:Object.keys(E.enemies).length},newCards:cardIds.length,newRelics:relicIds.length,newEvents:eventIds.length,newEnemies:enemyIds.length,migrations:[1,2,3],weeklySeed:E.weeklySeed(week),engineChecks:selftest.checks.length},null,2));
