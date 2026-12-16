'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),E=require('./harness.cjs')();
const checks=[];
const check=(name,fn)=>{fn();checks.push({name,pass:true});};
function battle(variant,level=0){
 const r=E.newRun('warden',17301,[],level);r.current={id:'variant-test',type:'elite',variant};r.relics=[];E.startBattle(r,['bellkeeper']);
 r.battle.enemies[0].hp=r.battle.enemies[0].maxHp=500;r.battle.energy=30;r.battle.ember=8;return r;
}
function play(r,id,mode=null){const c=E.card(r,id);r.battle.hand.push(c);r.battle.empower=mode;assert(E.playCard(r,c.uid,r.battle.enemies[0].uid));return c;}
function burn(r,id='guard'){const c=E.card(r,id);r.battle.hand.push(c);assert(E.burnCard(r,c.uid));return c;}
check('three complete modifier codex entries',()=>{assert.equal(Object.keys(E.eliteModifiers).length,3);for(const v of Object.values(E.eliteModifiers)){assert(v.name&&v.summary&&v.detail.includes('进阶V'));}});
check('elite map modifier assignment is deterministic without RNG consumption',()=>{
 const a=E.newRun('warden',54701,[],4),b=E.newRun('warden',54701,[],4);assert.equal(JSON.stringify(a.map),JSON.stringify(b.map));assert.equal(a.rng,b.rng);
 const saved=E.eliteModifiers,rng=a.rng,normal=E.generateMap(a);E.eliteModifiers={};b.rng=rng;E.generateMap(b);E.eliteModifiers=saved;assert.equal(a.rng,b.rng);assert(normal.flat().filter(n=>n.type==='elite').every(n=>E.eliteModifiers[n.variant]));
});
check('all three variants reach both actual elite map pools',()=>{
 for(const act of [1,2]){const found=new Set();for(let seed=1;seed<=30;seed++){const r=E.newRun('warden',seed,[],0);r.act=act;r.map=E.generateMap(r);const n=r.map.flat().find(n=>n.type==='elite');r.floor=n.row-1;r.lane=n.lane;assert(E.visit(r,n.id));const e=r.battle.enemies[0];assert(E.enemies[e.id].elite);assert.equal(e.variant,n.variant);found.add(e.variant);}assert.equal(found.size,3);}
});
check('ordinary enemies and legacy encounters without variant remain safe',()=>{const r=E.newRun('warden',82,[],0);r.current={type:'fight'};E.startBattle(r,['sentry']);assert.equal(r.battle.enemies[0].variant,undefined);const c=burn(r);assert(r.battle.exhaust.some(x=>x.uid===c.uid));play(r,'cut','flare');assert.equal(E.eliteModifierHint(r,r.battle.enemies[0]),'');});
check('cinderseal burn charge is cancelled by empower, preserving original charge',()=>{const r=battle('cinderseal'),e=r.battle.enemies[0];e.status.chargedDamage=5;burn(r);assert.equal(e.status.chargedDamage,9);burn(r);assert.equal(e.status.chargedDamage,9);play(r,'guard','flare');assert.equal(e.status.chargedDamage,5);assert.equal(e.variantHeat,0);});
check('mirror rewards ordinary attack before empower and caps ward per turn',()=>{let r=battle('mirror'),e=r.battle.enemies[0];play(r,'guard','flare');assert.equal(e.block,6);play(r,'guard','flare');assert.equal(e.block,6);r=battle('mirror');e=r.battle.enemies[0];play(r,'cut');play(r,'guard','flare');assert.equal(e.block,0);});
check('tithe changes burn economics and excludes returned card from recovery',()=>{const r=battle('tithe'),e=r.battle.enemies[0],c=burn(r,'spark');assert(r.battle.discard.some(x=>x.uid===c.uid));assert(!r.battle.exhaust.some(x=>x.uid===c.uid));assert(!r.battle.burnedUids.includes(c.uid));assert.equal(e.block,5);const second=burn(r);assert(r.battle.exhaust.some(x=>x.uid===second.uid));assert.equal(e.block,5);});
check('ascension V adds modifier cadence rather than only stats',()=>{
 let r=battle('cinderseal',5),e=r.battle.enemies[0];burn(r);burn(r);burn(r);assert.equal(e.variantHeat,8);assert.equal(e.status.chargedDamage,8);
 r=battle('tithe',5);e=r.battle.enemies[0];const a=burn(r),b=burn(r),c=burn(r);assert(r.battle.discard.some(x=>x.uid===a.uid));assert(r.battle.discard.some(x=>x.uid===b.uid));assert(r.battle.exhaust.some(x=>x.uid===c.uid));assert.equal(e.block,10);
 r=battle('mirror',5);e=r.battle.enemies[0];play(r,'cut');play(r,'guard','flare');assert.equal(e.block,6);
 r=battle('mirror',5);e=r.battle.enemies[0];play(r,'cut');play(r,'cut');play(r,'guard','flare');assert.equal(e.block,0);
});
check('variant state and pending charge survive schema 2 round trip',()=>{const r=battle('cinderseal');burn(r);E.save(r);const loaded=E.loadRun();assert(loaded);assert.equal(loaded.battle.enemies[0].variant,'cinderseal');assert.equal(loaded.battle.enemies[0].variantHeat,4);play(loaded,'guard','flare');assert.equal(loaded.battle.enemies[0].status.chargedDamage,0);});
fs.writeFileSync('reports/v7-depth-world.json',JSON.stringify({version:E.VERSION,pass:true,checks},null,2));console.log('PASS '+checks.length+' v7 world groups');
