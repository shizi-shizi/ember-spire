'use strict';
// Supplemental R12 cases. Use the in-memory storage harness and skip previously tested selftests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const E = require('../tests/harness.cjs')();
const checks = [];
const equal = assert.equal;
const same = (actual,expected) => assert.deepEqual(E.clone(actual),E.clone(expected));
function test(name,fn) {
  try {
    fn();
    checks.push({name,pass:true});
  } catch (error) {
    checks.push({name,pass:false,error:String(error)});
    console.error(name,error);
    process.exitCode=1;
  }
}
const foe = r => r.battle.enemies[0];
function reload(r) {
  assert(E.validSave(r) && E.save(r));
  const saved = E.loadRun();
  assert(saved && E.validSave(saved));
  same([saved.seed,saved.rng,saved.challenge,saved.phase,saved.boons,saved.saveVersion],
       [r.seed,r.rng,r.challenge,r.phase,r.boons,3]);
  return saved;
}
function fight(variant,level=0,relics=[],enemy='cinderwrit') {
  const r=E.newRun('lamplighter',9012,[],level);
  r.relics=relics;
  r.current={type:E.enemies[enemy].boss?'boss':'elite',variant};
  E.startBattle(r,[enemy]);
  r.battle.hand=[];
  return r;
}
function use(r,id,mode) {
  const c=E.card(r,id);
  r.battle.hand.push(c);
  if (mode==='fuel') assert(E.burnCard(r,c.uid));
  else {
    r.battle.empower=mode||false;
    assert(E.playCard(r,c.uid,foe(r).uid));
  }
  return c.uid;
}
const burn=(r,id='cut')=>use(r,id,'fuel');
const next=r=>{ E.endTurn(r); equal(r.phase,'battle'); };
const finish=r=>{ for (const e of r.battle.enemies) E.hitEnemy(r,e,10000,false); assert(E.checkBattle(r)); };
const week='2024-12-30';
const weekly=(char='lamplighter',weekKey=week)=>E.newRun(char,E.weeklySeed(weekKey),[],0,{type:'weekly',weekKey});

test('v9 data, choice costs, glossary and rare relic availability',()=>{
  same([E.VERSION,E.SAVE_VERSION,Object.keys(E.cards).length,Object.keys(E.relics).length,E.events.length,Object.keys(E.enemies).length],
       ['9.0.0',3,126,52,31,29]);
  same(E.boonEvents.map(ev=>ev.id),['kilnVow','loomVow']);
  for (const ev of E.boonEvents) {
    same(ev.choices.map(c=>c.arch),['ember','poison','guard']);
    for (const c of ev.choices) {
      assert(c.gift && c.price && c.desc.includes(c.price) && c.desc.includes(c.gift));
      equal(E.statusHelp['boon-'+c.id],c.desc);
      assert(E.cardKeywords['boon-'+c.id].detail);
    }
  }
  for (const id of ['phoenixquill','venompress','ironloom']) {
    equal(E.relics[id].rarity,'稀有');
    const r={rng:1,relics:Object.keys(E.relics).filter(x=>x!==id)};
    equal(E.randomRelic(r,'稀有'),id);
    E.addRelic(r,id);
    equal(E.randomRelic(r),null);
  }
});
test('Random events exclude both vows even after exhausting the available pool',()=>{
  const pick=E.pick;
  const pools=[];
  try {
    E.pick=(r,pool)=>{pools.push(pool);return pick(r,pool);};
    for (const eventsSeen of [[],E.events.map(ev=>ev.id)]) E.chooseEvent({rng:1,eventsSeen,worldFlags:{ledgerMark:true}});
  } finally { E.pick=pick; }
  equal(pools.length,2);
  for (const pool of pools) {
    equal(pool.length,29);
    assert(!pool.some(ev=>E.boonEvents.includes(ev)));
  }
});
test('Both acts, ascensions 0–5 and unsigned seed boundaries preserve route RNG',()=>{
  for (const seed of [0,0xffffffff,E.weeklySeed(week)]) for (let level=0;level<=5;level++) {
    const bosses=[];
    for (const act of [1,2]) {
      const r={seed,rng:seed,act,difficulty:level}, ref={rng:seed};
      const nodes=E.generateMap(r).flat();
      for (const node of nodes) {
        E.rand(ref);
        if (node.type==='boss') bosses.push(node.variant);
        if (['elite','boss'].includes(node.type)) {
          assert(E.eliteModifiers[node.variant]);
          equal(E.eliteVariantForNode(r,node),node.variant);
          equal(E.eliteVariantForNode({...r,rng:123456},node),node.variant);
        } else assert(!node.variant);
      }
      equal(nodes.filter(n=>n.type==='elite').length,level>=4?3:2);
      equal(r.rng,ref.rng);
    }
    equal(new Set(bosses).size,2);
    assert(bosses.every(id=>E.eliteModifiers[id].boss));
  }
});
test('Empress summons have no affix and do not inherit phase-two bonuses',()=>{
  const r=fight('levy',5,[],'empress');
  next(r);
  const [boss,child]=r.battle.enemies;
  equal(child.id,'wisp');
  assert(!child.variant && !E.eliteModifierHint(r,child));
  boss.hp=Math.floor(boss.maxHp/2);
  boss.step=1;
  equal(E.intent(boss).n,13);
  boss.step=3;
  equal(E.intent(boss).n,4);
  boss.step=0;
  same(E.intent(boss),{kind:'charge',n:8});
  equal(foe(reload(r)).variant,'levy');
});
test('Briar strips only the bonus, preserves native thorns and resets once',()=>{
  let r=fight('briar',5,[],'thornqueen');
  equal(foe(r).status.thorns,6);
  burn(r,'guard');
  r=reload(r);
  equal(foe(r).briar,3);
  burn(r);
  equal(foe(r).status.thorns,3);
  const hp=r.hp;
  use(r,'cut');
  equal(hp-r.hp,3);
  next(r);
  equal(foe(r).status.thorns,6);
  next(r);
  equal(foe(r).status.thorns,6);
});
test('Only successful recoveries postpone hourglass, including nested recovery',()=>{
  let r=fight('hourglass',5,['phoenixquill']);
  equal(E.recoverBurn(r,2).length,0);
  equal(foe(r).rageAt,3);
  burn(r); burn(r);
  r=reload(r);
  equal(foe(r).rageAt,4);
  next(r); next(r);
  assert(!foe(r).status.strength);
  next(r);
  equal(foe(r).status.strength,3);
  equal(foe(r).rageAt,6);
  equal(E.recoverBurn(r,2).length,1);
  equal(foe(r).rageAt,7);
  equal(foe(r).status.strength,3);
});
test('Levy ignores invalid targets, resolves before damage, then stays paid through reload',()=>{
  let r=fight('levy',5);
  use(r,'spark');
  const attack=E.card(r,'cut');
  r.battle.hand.push(attack);
  assert(!E.playCard(r,attack.uid,'missing'));
  assert(!foe(r).levyPaid);
  assert(E.playCard(r,attack.uid,foe(r).uid));
  equal(foe(r).hp,foe(r).maxHp);
  equal(foe(r).block,0);
  r=reload(r);
  use(r,'spark');use(r,'spark');
  equal(r.battle.discard.filter(c=>c.id==='debris').length,1);
  next(r);
  assert(!foe(r).levyPaid);
});
test('Fireveil cycle and first successful burn application after loading',()=>{
  for (const level of [0,2,3,4,5]) {
    let r=fight('fireveil',level,['obsidian']);
    const amount=level===5?2:1;
    const blocked=()=>{equal(E.applyStatus(r,foe(r),'burn',2),0);assert(!foe(r).status.weak);};
    blocked();
    if (level===5) {burn(r);r=reload(r);blocked();}
    equal(E.applyStatus(r,foe(r),'poison',1),1);
    burn(r);
    equal(E.applyStatus(r,foe(r),'burn',2),2);
    equal(foe(r).status.weak,1);
    next(r); equal(foe(r).veil,level>=3?amount:0);
    next(r); equal(foe(r).veil,level>=3?0:1);
    next(r); equal(foe(r).veil,level>=3?amount:0);
  }
});
test('Tithe returns both cards on V, leaving no fuel for quill or rekindle',()=>{
  const r=fight('tithe',5,['phoenixquill']);
  const uids=[burn(r),burn(r)];
  same(r.battle.discard.map(c=>c.uid),uids);
  equal(foe(r).block,10);
  equal(r.battle.energy,3);
  assert(!E.canRekindle(reload(r)));
  equal(E.recoverBurn(r,2).length,0);
  const third=burn(r);
  same(E.recoverBurn(r,2).map(c=>c.uid),[third]);
});
test('Empower clears only cinderseal charge and mirror checks two prior attacks on V',()=>{
  let r=fight('cinderseal',5);
  foe(r).status.chargedDamage=7;
  burn(r);burn(r);
  r=reload(r);
  equal(foe(r).status.chargedDamage,15);
  use(r,'spark','rekindle');
  equal(foe(r).status.chargedDamage,7);
  for (const n of [1,2]) {
    r=fight('mirror',5);
    for (let i=0;i<n;i++) use(r,'cut');
    r.battle.ember=6;
    r=reload(r);
    use(r,'spark','flare');use(r,'spark','flare');
    equal(foe(r).block,n===1?6:0);
  }
});
test('All 27 family thresholds, duplicate IDs and cross-family stacking',()=>{
  const {ember,poison,guard}=E.relicFamilies;
  const all=Object.values(E.relicFamilies).flatMap(f=>f.members);
  equal(new Set(all).size,23);
  for (const [family,def] of Object.entries(E.relicFamilies))
    for (const id of def.members) equal(E.relics[id].family,family);
  for (let a=0;a<3;a++) for (let b=0;b<3;b++) for (let c=0;c<3;c++) {
    const ids=[...ember.members.slice(0,a),...poison.members.slice(0,b),...guard.members.slice(0,c)];
    const expected={stoke:a===2,culture:b===2,forge:c===2,fume:a&&b,temper:a&&c,antidote:b&&c};
    const links=E.activeSynergies({relics:ids.concat(ids)});
    same(links.map(x=>x.id).sort(),Object.keys(expected).filter(id=>expected[id]).sort());
    for (const link of links) assert(E.cardKeywords['link-'+link.id].one.includes(link.desc));
  }
});
test('Six links and three rares stack, retain turn limits on reload and reset next turn',()=>{
  const relics=['emberpin','phoenixquill','venompress','venombead','ironloom','wardknot'];
  let r=fight('hourglass',0,relics);
  foe(r).status.poison=1;
  r.battle.status.burn=2;
  burn(r,'guard');
  const needle=burn(r,'needle');
  same(r.battle.discard.map(c=>c.uid),[needle]);
  equal(foe(r).hp,foe(r).maxHp-3);
  same([r.battle.block,r.battle.energy,r.battle.status.burn,foe(r).status.poison,foe(r).status.burn],[14,4,1,8,1]);
  use(r,'spark','flare');
  equal(r.battle.hand.length,1);
  r.battle.links=['bogus'];
  r=reload(r);
  equal(new Set(r.battle.links).size,6);
  burn(r,'guard');burn(r,'needle');use(r,'spark','flare');
  equal(E.recoverBurn(r,1).length,1);
  same([r.battle.block,r.battle.energy,r.battle.hand.length,r.battle.status.burn,foe(r).status.poison],[14,4,1,1,8]);
  next(r);
  r.battle.status.burn=2;
  const before=foe(r).status.poison;
  burn(r,'guard');burn(r,'needle');
  same([r.battle.block,r.battle.energy,r.battle.status.burn,foe(r).status.poison,foe(r).status.burn],[18,4,1,before+7,1]);
});
test('Neutral fuel does not count as guard, and a later recovery cannot activate culture',()=>{
  const r=fight('levy',0,['ironloom','venombead','sporecharm']);
  foe(r).status.poison=1;
  burn(r,'quietferry');
  equal(r.battle.block,0);
  E.recoverBurn(r,1);
  burn(r,'needle');E.recoverBurn(r,1);
  equal(foe(r).status.poison,1);
  burn(r,'guard');
  equal(r.battle.block,6);
});

// Jump to the boss node, then use the live visit, reward, event, save and settlement paths.
function bossReward(r,legacy=false) {
  if (r.phase==='interlude') r.phase='map';
  r.floor=10;
  const node=r.map[11][0];
  if (legacy) delete node.variant;
  assert(E.visit(r,node.id));
  equal(foe(r).variant,node.variant);
  finish(r);
  equal(r.phase,'reward');
  return r;
}
function pending(r,card=false) {
  r=reload(bossReward(r));
  const deckSize=r.deck.length, rng=r.rng;
  assert(!E.takeReward(r,'missing'));
  assert(E.takeReward(r,card?r.reward.cards[0]:null));
  equal(r.deck.length,deckSize+Number(card));
  equal(r.rng,rng);
  equal(r.eventsSeen.length,0);
  equal(E.boonEvent(r).act,r.act);
  return reload(r);
}
const first=['wildfire','graft','rampart'], last=['torch','distill','ironveil'];
const guardians=[['thornqueen','mirror'],['ashnotary','levy'],['executioner','briar']];
for (const [i,a] of first.entries()) for (const [j,b] of last.entries()) {
  test('Weekly vows and guardian reload — '+a+' + '+b,()=>{
    let r=pending(weekly(),i===1);
    const snapshot=JSON.stringify(r);
    for (const bad of [-1,3,0.5,'1']) assert(!E.applyEvent(r,bad));
    assert(!E.chooseBoon(r,b));
    equal(JSON.stringify(r),snapshot);
    const old=r.current.variant;
    r.hp=10;
    assert(E.applyEvent(r,i));
    assert(!E.chooseBoon(r,a));
    equal(r.phase,'interlude');
    equal(r.hp,22);
    assert(r.map[11][0].variant!==old);
    r=pending(reload(r),j===1);
    same(r.boons,[a]);
    r.hp=i===2?r.maxHp-1:15;
    assert(E.chooseBoon(r,b));
    assert(!E.applyEvent(r,j) && !E.takeReward(r,null));
    equal(r.hp,i===2?r.maxHp:35);
    assert(r.current.finale);
    r=reload(r);
    same([foe(r).id,foe(r).variant],guardians[j]);
    same(r.boons,[a,b]);
    for (const id of r.boons) equal(r.battle.status['boon-'+id],1);
    equal(r.battle.energy,3-Number(i===2)-Number(j===2));
    next(r);
    equal(r.battle.energy,3-Number(j===2));
    const gold=r.gold, rng=r.rng, battles=r.stats.battles;
    finish(r);
    same([r.phase,r.reward,r.gold,r.rng,r.stats.battles],['won',null,gold,rng,battles+1]);
    const recap=E.buildRecap(reload(r));
    same(recap.boons,[a,b]);
    same(recap.links,r.battle.links);
  });
}
test('Reloaded footer selects the stated guard choice once at each vow',()=>{
  let r=pending(weekly());
  r.phase='map';
  same(r.boons,['rampart']);
  equal(r.phase,'interlude');
  r=pending(r);
  r.phase='map';
  same(r.boons,['rampart','ironveil']);
  equal(r.phase,'battle');
  equal(r.battle.energy,1);
});
test('Legacy boss reward skips vows, newly rolled second act accepts a single final vow',()=>{
  let r=reload(bossReward(weekly(),true));
  assert(E.takeReward(r,null));
  equal(r.phase,'interlude');
  assert(!r.boons);
  const legacy=reload(bossReward(E.clone(r),true));
  assert(E.takeReward(legacy,null));
  equal(reload(legacy).phase,'won');
  assert(!legacy.boons && !legacy.current.finale);
  r=pending(r);
  assert(E.chooseBoon(r,'torch'));
  same(reload(r).boons,['torch']);
  equal(foe(r).variant,'mirror');
});
test('Weekly UTC year boundary, shared previews and stable weekly seed',()=>{
  equal(E.weekKey(new Date('2024-12-29T23:59:59.999Z')),'2024-12-23');
  equal(E.weekKey(new Date('2024-12-30T00:00:00.000Z')),week);
  equal(E.weekKey(new Date('2025-01-05T18:59:59-05:00')),week);
  equal(E.weekKey(new Date('2025-01-05T19:00:00-05:00')),'2025-01-06');
  equal(E.weeklySeed(week),625833820);
  assert(E.weeklySeed(week)!==E.weeklySeed('2025-01-06'));
  const ref=weekly();
  for (const hero of Object.keys(E.characters)) {
    const r=reload(weekly(hero));
    same(r.challenge,{type:'weekly',weekKey:week,seed:625833820});
    same(r.map,ref.map);
    equal(r.rng,ref.rng);
  }
});
test('Weekly guardian loss, win and early loss keep the original week and best progress',()=>{
  E.store.set('meta',null);
  let r=pending(weekly());
  assert(E.chooseBoon(r,'wildfire'));
  r=pending(r);
  assert(E.chooseBoon(r,'distill'));
  const checkpoint=reload(r);
  for (const result of ['lost','won']) {
    const run=E.clone(checkpoint);
    if (result==='won') finish(run);
    else {
      run.hp=1;
      run.battle.status.burn=2;
      E.endTurn(run);
    }
    equal(run.phase,result);
    const meta=E.loadMeta();
    assert(E.settle(run,meta)>0);
    // Loading a fresh profile fills in zeroes for missing character counters.
    const before=E.loadMeta(), restored=E.loadMeta();
    equal(E.settle(reload(run),restored),0);
    same(restored,before);
    same(E.loadMeta(),before);
    same(meta.history[0].recap.boons,['wildfire','distill']);
    equal(meta.history[0].result,result);
  }
  const early=weekly('warden');
  early.phase='lost';early.floor=2;
  E.settle(early,E.loadMeta());
  const after=E.loadMeta();
  same(after.weeklyRecords,[{weekKey:week,seed:625833820,attempts:3,wins:1,bestAct:2,bestFloor:12,latestResult:'lost',latestCharacter:'warden'}]);
  const normal=E.newRun('warden',early.seed,[],0);
  normal.phase='lost';
  E.settle(normal,E.loadMeta());
  same(E.loadMeta().weeklyRecords,after.weeklyRecords);
});
test('Weekly records keep the latest twelve distinct weeks in descending order',()=>{
  E.store.set('meta',null);
  const keys=[];
  for (let i=0;i<14;i++) {
    const key=E.weekKey(new Date(Date.UTC(2025,0,6+7*i)));
    keys.push(key);
    const r=weekly('warden',key);
    r.phase='lost';
    E.settle(r,E.loadMeta());
  }
  same(E.loadMeta().weeklyRecords.map(row=>row.weekKey),keys.slice(-12).reverse());
});
const rejected=[];
function reject(r,label,damage) {
  const copy=E.clone(r);
  damage(copy);
  assert(E.store.set('run',copy));
  equal(E.loadRun(),null,label);
  equal(E.store.get('run',null),null,label);
  rejected.push(label);
}
test('Invalid affix state cannot resume and clears the corrupt slot',()=>{
  for (const [variant,field,value] of [
    ['briar','briar',4],['briar','briar',-1],['hourglass','rageAt',1],
    ['levy','levyPaid',0],['fireveil','veil',3],['fireveil','veil',0.5],['levy','variant','unknown']
  ]) reject(fight(variant),variant+'.'+field+'='+value,r=>{foe(r)[field]=value;});
});
test('Invalid challenge metadata and inconsistent vows or guardians cannot resume',()=>{
  const r=pending(weekly());
  reject(r,'challenge type',x=>{x.challenge.type='daily';});
  reject(r,'malformed week',x=>{x.challenge.weekKey='week-1';});
  reject(r,'seed mismatch',x=>{x.challenge.seed++;});
  reject(r,'unsupported schema',x=>{x.saveVersion=4;});
  reject(r,'wrong event act',x=>{x.event='loomVow';});
  reject(r,'non-boss event',x=>{x.current.type='fight';});
  reject(r,'premature boon',x=>{x.boons=['wildfire'];});
  assert(E.chooseBoon(r,'graft'));
  const s=pending(r);
  reject(s,'invalid list',x=>{x.boons='graft';});
  reject(s,'unknown boon',x=>{x.boons=['unknown'];});
  reject(s,'duplicate act',x=>{x.boons.push('wildfire');});
  reject(s,'early final choice',x=>{x.boons.push('torch');});
  assert(E.chooseBoon(s,'ironveil'));
  reject(s,'missing final choice',x=>{x.boons.pop();});
  reject(s,'reversed choices',x=>{x.boons.reverse();});
  reject(s,'missing finale',x=>{delete x.current.finale;});
  reject(s,'wrong guardian',x=>{foe(x).id='thornqueen';});
  reject(s,'wrong finale node affix',x=>{x.current.variant='levy';});
  equal(reload(s).phase,'battle');
});
const root=path.resolve(__dirname,'..');
const inputs=['tools/v9-depth-engine.cjs','tests/harness.cjs',...['core','data/cards','data/characters','data/enemies','data/relics','data/events',
  'cards','enemies','map','relics','events','combat','storage','autotest'].map(file=>'js/'+file+'.js')];
const inputHashes=Object.fromEntries(inputs.map(file=>[file,createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')]));
const result={version:E.VERSION,schema:E.SAVE_VERSION,node:process.version,
  method:'Targeted in-memory fixtures. Boss tests jump to floor 12 and force victories to exercise reward, vow, guardian and settlement transitions.',
  passed:checks.filter(c=>c.pass).length,total:checks.length,pass:checks.every(c=>c.pass),checks,rejected,inputHashes};
fs.writeFileSync(path.join(root,'reports/v9-depth-engine.json'),JSON.stringify(result,null,2)+'\n');
console.log(result.passed+'/'+result.total+' supplemental checks passed, '+rejected.length+' invalid saves rejected');
