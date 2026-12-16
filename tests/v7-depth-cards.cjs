'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),E=require('./harness.cjs')();
const checks=[];
const check=(name,fn)=>{fn();checks.push({name,pass:true});};
const fresh=(relics=[],char='warden',ids=['sentry'])=>{const r=E.newRun(char,77120,[],0);r.current={type:'fight'};r.relics=relics;E.startBattle(r,ids);r.battle.enemies.forEach(e=>{e.hp=e.maxHp=500;});r.battle.hand=[];r.battle.draw=[];r.battle.discard=[];r.battle.fx=[];r.battle.energy=30;return r;};
const put=(r,id,up=false)=>{const c=E.card(r,id,up);r.battle.hand.push(c);return c;};
const fuel=(r,id='guard')=>{const c=put(r,id);assert(E.burnCard(r,c.uid));return c;};
const play=(r,c,mode=null)=>{r.battle.empower=mode;assert(E.playCard(r,c.uid,r.battle.enemies[0].uid),c.id);};
check('six focused cards, three relics, complete upgrade text and reusable art',()=>{
 const cards=Object.values(E.cards).filter(c=>c.v7Card);assert.equal(cards.length,6);
 assert.equal(Object.keys(E.cards).length,114);assert.equal(Object.keys(E.relics).length,43);
 for(const d of cards){assert(d.art);assert(d.tags.length);assert(!E.cardText({id:d.id}).includes('未知效果'));assert.notEqual(JSON.stringify(E.getCard({id:d.id}).effects),JSON.stringify(E.getCard({id:d.id,up:true}).effects));}
 for(const key of ['recoverBurn','burnChain','empowerDraw'])assert(E.cardKeywords[key].one&&E.cardKeywords[key].detail);
 assert(E.characters.warden.deck.includes('oathsalvage'));assert(E.characters.warden.deck.includes('emberstitch'));assert.equal(E.characters.warden.deck.length,10);assert.equal(E.characters.warden.hp,88);
 for(const id of ['returnclasp','emberloom','mouldwick'])assert(E.relics[id].desc&&E.relics[id].hooks.length);
});
check('all new cards resolve base and upgrade with each empower branch',()=>{
 for(const d of Object.values(E.cards).filter(c=>c.v7Card))for(const up of [false,true])for(const mode of [null,'flare','rekindle']){
  const r=fresh();fuel(r);fuel(r,'cut');const c=put(r,d.id,up);r.battle.ember=8;r.battle.draw=[E.card(r,'guard'),E.card(r,'cut'),E.card(r,'guard')];play(r,c,mode);
  assert(Number.isFinite(r.hp)&&Number.isFinite(r.battle.ember)&&Number.isFinite(r.battle.block),d.id);assert(r.battle.enemies.every(e=>Number.isFinite(e.hp)),d.id);
 }
});
check('连薪斩 needs a target and rewards this turn fuel, with flare doubling',()=>{
 const r=fresh();fuel(r);fuel(r);const c=put(r,'cinderrelay');r.battle.ember=2;assert.equal(E.playCard(r,c.uid),false);const before=r.battle.enemies[0].hp;play(r,c,'flare');assert.equal(before-r.battle.enemies[0].hp,12);assert.equal(r.battle.enemies[0].status.burn,4);
});
check('连燃 only refunds ember after second burn and never doubles the refund',()=>{
 for(const burns of [1,2])for(const up of [false,true]){const r=fresh();for(let i=0;i<burns;i++)fuel(r);const c=put(r,'smokeseed',up);r.battle.ember=4;play(r,c,'flare');assert.equal(r.battle.ember,2+(burns===2?(up?2:1):0));}
});
check('recovery cards return burned cards and exclude played powers',()=>{
 const r=fresh(),power=put(r,'focus');play(r,power);const burned=fuel(r,'kindle'),c=put(r,'oathsalvage',true);r.battle.ember=2;r.battle.block=0;play(r,c,'flare');assert.equal(r.battle.block,16);assert(r.battle.discard.some(x=>x.uid===burned.uid));assert(r.battle.exhaust.some(x=>x.uid===power.uid));assert(!r.battle.discard.some(x=>x.uid===power.uid));
});
check('烬读 triggers on both branches and its draw count does not double',()=>{
 for(const mode of [null,'flare','rekindle']){const r=fresh();fuel(r);const c=put(r,'charredmap',true);r.battle.draw=Array.from({length:8},()=>E.card(r,'cut'));r.battle.ember=4;play(r,c,mode);assert.equal(r.battle.hand.length,mode==='rekindle'?3:mode==='flare'?2:0);}
});
check('归薪扣 grants block once per turn after actual recovery',()=>{
 const r=fresh(['returnclasp']);fuel(r);r.battle.block=0;E.recoverBurn(r,1);assert.equal(r.battle.block,3);fuel(r);E.recoverBurn(r,1);assert.equal(r.battle.block,3);E.playerTurn(r);fuel(r);r.battle.block=0;E.recoverBurn(r,1);assert.equal(r.battle.block,3);
});
check('余温梭 requires attack fuel before an ember play and caps once per turn',()=>{
 const r=fresh(['emberloom']);fuel(r,'cut');r.battle.ember=0;play(r,put(r,'spark'));assert.equal(r.battle.ember,2);play(r,put(r,'spark'));assert.equal(r.battle.ember,3);E.playerTurn(r);r.battle.ember=0;play(r,put(r,'spark'));assert.equal(r.battle.ember,1);
});
check('霉芯签 rewards poison recovery without seeding untouched enemies',()=>{
 const r=fresh(['mouldwick'],'herbalist',['sentry','sentry']);r.battle.poisonAppliedThisTurn=true;r.battle.enemies[0].status.poison=4;fuel(r,'needle');E.recoverBurn(r,1);assert.equal(r.battle.enemies[0].status.poison,5);assert.equal(r.battle.enemies[1].status.poison||0,0);fuel(r,'needle');E.recoverBurn(r,1);assert.equal(r.battle.enemies[0].status.poison,5);
});
check('沈烬回收返还只在每回合首次有效回收触发并遵守余烬上限',()=>{
 const r=fresh([], 'warden');r.battle.ember=4;assert.equal(E.recoverBurn(r,1).length,0);assert.equal(r.battle.ember,4);
 fuel(r);r.battle.ember=4;E.recoverBurn(r,1);assert.equal(r.battle.ember,6);
 fuel(r);r.battle.ember=4;E.recoverBurn(r,1);assert.equal(r.battle.ember,4);
 E.playerTurn(r);fuel(r);r.battle.ember=12;E.recoverBurn(r,1);assert.equal(r.battle.ember,12);
 E.playerTurn(r);fuel(r);r.battle.ember=4;E.recoverBurn(r,1);assert.equal(r.battle.ember,6);
 const branch=fresh([], 'warden');fuel(branch,'cut');const card=put(branch,'guard');branch.battle.ember=1;assert(!E.canRekindle(branch),'refund must not front the two ember cost');branch.battle.ember=2;play(branch,card,'rekindle');assert.equal(branch.battle.ember,2);assert.equal(branch.stats.rekindles,1);assert.equal(branch.stats.recovered,1);
});
check('dynamic combat registry rejects unknown card primitives',()=>{
 assert(Array.isArray(E.combatEffectKinds));const effects=E.cards.cinderrelay.effects;
 try{effects.push({kind:'v7UnknownPrimitive',n:1,up:0});const result=E.selftest(),coverage=result.checks.find(c=>c.name==='卡牌效果均由规则原语覆盖');assert.equal(result.pass,false);assert.equal(coverage.pass,false);assert(coverage.detail.includes('v7UnknownPrimitive'));}finally{effects.pop();}
 assert.equal(E.selftest().pass,true);
});
const report={version:E.VERSION,pass:true,checks};fs.writeFileSync('reports/v7-depth-cards.json',JSON.stringify(report,null,2));console.log('PASS '+checks.length+' v7 depth card groups');
