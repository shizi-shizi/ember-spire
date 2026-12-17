'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const E=require('../tests/harness.cjs')();
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const tests=[['engine',E.selftest()],['cards',E.cardEngineSelftest()],['depth',E.depthSelftest()]];
for(const [name,result] of tests)assert(result.pass,name+': '+JSON.stringify(result.checks.filter(x=>!x.pass)));
const counts={cards:Object.keys(E.cards).length,relics:Object.keys(E.relics).length,events:E.events.length,enemies:Object.keys(E.enemies).length,characters:Object.keys(E.characters).length,schema:E.SAVE_VERSION};
assert.equal(E.VERSION,'11.0.0');assert.deepEqual(counts,{cards:131,relics:54,events:33,enemies:31,characters:3,schema:3});
assert(E.cards.kilnscript.kilnEcho&&E.cardKeywords.kilnLoop);assert(E.relics.retortseal.hooks.some(h=>h.when==='afterFuelConversion'));
assert(E.events.some(e=>e.id==='afterfire'));assert(E.enemies.cinderwinder&&!E.enemies.cinderwinder.elite);
const seedA=E.newRun('warden',110011,['herbalist','firepack','poisonpack','guardpack'],0),seedB=E.newRun('warden',110011,['herbalist','firepack','poisonpack','guardpack'],0);
assert.deepEqual(seedA.map,seedB.map);assert.equal(seedA.rng,seedB.rng);
const weekKey='2026-12-14',weeklyA=E.newRun('warden',E.weeklySeed(weekKey),[],0,{type:'weekly',weekKey}),weeklyB=E.newRun('lamplighter',E.weeklySeed(weekKey),[],0,{type:'weekly',weekKey});
assert.equal(weeklyA.seed,weeklyB.seed);assert.deepEqual(weeklyA.map,weeklyB.map);
const schemaMigrations=[];
for(const source of [1,2,3]){
 const legacy=E.newRun('warden',110020+source,[]);legacy.version=source;legacy.saveVersion=source;delete legacy.codexSeen;delete legacy.stats.conversions;delete legacy.stats.fuelledConversions;delete legacy.stats.fuelledTurns;
 const migrated=E.migrateSave(legacy);assert(migrated&&E.validSave(migrated),'schema '+source+' migration');
 assert.equal(migrated.codexSeen.enemies.length,0);assert.equal(migrated.stats.fuelledTurns,0);schemaMigrations.push({source,schema:migrated.saveVersion,valid:true});
}
E.store.set('meta',{shards:25,unlocks:[]});const oldMeta=E.loadMeta();assert.equal(oldMeta.codex.cards.length,0);assert.equal(E.codexProgress(oldMeta.codex).cards.total,131);
const meta=oldMeta,tracked=E.newRun('warden',110030,[]);tracked.deck=[E.card(tracked,'kilnscript')];tracked.relics=['retortseal'];tracked.eventsSeen=['afterfire'];tracked.codexSeen.enemies=['cinderwinder'];tracked.stats.conversions=4;tracked.stats.fuelledTurns=10;
const codexDelta=E.recordCodex(tracked,meta);assert.equal(codexDelta.new.cards,1);assert.equal(codexDelta.new.relics,1);assert.equal(codexDelta.new.events,1);assert.equal(codexDelta.new.enemies,1);assert(meta.codex.milestones.includes('tenFuelLoops'));
E.store.set('meta',meta);const reloadedMeta=E.loadMeta();assert.equal(reloadedMeta.codex.fuelledTurns,10);assert(reloadedMeta.codex.cards.includes('kilnscript'));
const report={version:E.VERSION,saveSchema:E.SAVE_VERSION,counts,pass:true,selftests:Object.fromEntries(tests.map(([name,result])=>[name,{passed:result.checks.filter(c=>c.pass).length,total:result.checks.length}])),checks:{newRuleAssertions:true,contentRegistration:true,seedDeterminism:true,weeklySeedStable:true,legacySchemasValid:true,optionalCodexMigration:true,codexProgressAndMilestones:true},schemaMigrations,codexProgress:E.codexProgress(reloadedMeta.codex),inputHashes:Object.fromEntries(['js/core.js','js/data/cards.js','js/data/relics.js','js/data/events.js','js/data/enemies.js','js/cards.js','js/relics.js','js/map.js','js/storage.js','js/ai.js'].map(file=>[file,hash(file)]))};
fs.mkdirSync('reports',{recursive:true});fs.writeFileSync('reports/v12-art-validation-engine.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({pass:report.pass,version:report.version,schema:report.saveSchema,counts,checks:report.checks,selftests:report.selftests},null,2));
