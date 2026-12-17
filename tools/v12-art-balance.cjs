'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const E=require('../tests/harness.cjs')();
vm.runInNewContext(fs.readFileSync('js/ai.js','utf8'),{window:{ES:E}});
const characters=['warden','herbalist','lamplighter'],arches=['ember','poison','guard'];
const variants=Object.keys(E.eliteModifiers),boons=Object.keys(E.boons);
const count=Number(process.argv[2]||1200);
const records=[];
function run(i){
 const char=characters[i%3],arch=arches[Math.floor(i/3)%3],seed=(i*7919+12345)>>>0;
 const r=E.newRun(char,seed,['herbalist','firepack','poisonpack','guardpack'],0);
 const shown=[],met=[],offers=[],links=new Set(),activations={},cardOffers=[],eventsSeen=[],eventChoices=[],enemiesSeen=[];
 const newCardPlays={emberstrike:0,cinderward:0,kilnscript:0,ashrake:0,kilnveil:0};let convertedEmber=0,relicTriggers=0,retortTriggers=0,kilnEchoTriggers=0;
 const chart=()=>shown.push(...r.map.flat().filter(n=>n.variant).map(n=>[n.type,n.variant]));
 chart();
 let steps=0;
 while(!['won','lost'].includes(r.phase)&&++steps<=4000){
  const ev=E.boonEvent(r);
  if(ev){
   offers.push(...ev.choices.map(c=>c.id));
   const choice=ev.choices.find(c=>c.arch===arch);
   assert(E.chooseBoon(r,choice.id));
   if(ev.act===1)chart();
  }else if(r.phase==='map'){
   const n=E.AI.node(r);assert(n&&E.visit(r,n.id),'unreachable map '+seed);
   if(r.phase==='event')eventsSeen.push(r.event);
   if(r.battle)enemiesSeen.push(...r.battle.enemies.map(e=>e.id));
   if(n.variant){
    assert.equal(r.battle.enemies[0].variant,n.variant);met.push([n.type,n.variant]);
   }
  }else if(r.phase==='battle'){
   const b=r.battle;
   for(const id of b.links)links.add(id);
   b.fx=[];
  const planned=E.AI.action(r),played=planned&&planned.type==='play'&&b.hand.find(c=>c.uid===planned.uid),sieveTurn=b.embersieveTurn,retortTurn=b.fuelReturnTurn;
   assert(E.AI.step(r),'invalid action '+seed);
  if(played&&Object.hasOwn(newCardPlays,played.id))newCardPlays[played.id]++;
  if(b.embersieveTurn===b.turn&&sieveTurn!==b.turn)relicTriggers++;
  if(b.fuelReturnTurn===b.turn&&retortTurn!==b.turn)retortTriggers++;
  for(const fx of b.fx)if(fx.type==='ember'&&typeof fx.n==='string'&&fx.n.startsWith('−'))convertedEmber+=Number((fx.n.match(/\d+/)||['0'])[0]);
   for(const fx of b.fx)if(fx.type==='status'&&typeof fx.n==='string'){activations[fx.n]=(activations[fx.n]||0)+1;if(fx.n==='窑火回炼')kilnEchoTriggers++;}
   if(b.turn>100){r.phase='lost';r.deathCause='超时';}
  }else if(r.phase==='reward'){cardOffers.push(...r.reward.cards);assert(E.takeReward(r,E.AI.reward(r,arch)));}
  else if(r.phase==='event'){const eventId=r.event,deckBefore=r.deck.length,relicsBefore=r.relics.slice();E.AI.nodeAction(r,arch);if(['kilnledger','afterfire'].includes(eventId))eventChoices.push({eventId,newCardAdded:r.deck.length>deckBefore&&r.deck.some(c=>['emberstrike','kilnscript'].includes(c.id)),newRelicAdded:!relicsBefore.includes('embersieve')&&r.relics.includes('embersieve')||!relicsBefore.includes('retortseal')&&r.relics.includes('retortseal')});}
  else E.AI.nodeAction(r,arch);
 }
 const win=r.phase==='won';
 if(win)assert(r.current.finale&&r.boons.length===2);
 const s=r.stats;
 const newCards=['emberstrike','cinderward','kilnscript','ashrake','kilnveil'];
 return {seed,char,arch,win,act:r.act,floor:r.floor+1,turns:s.turns,battles:s.battles,cards:r.deck.length,burns:s.burns,conversions:s.conversions||0,fuelledConversions:s.fuelledConversions||0,fuelledTurns:s.fuelledTurns||0,empowers:s.empowers||0,rekindles:s.rekindles||0,recovered:s.recovered||0,shown,met,offers,boons:r.boons||[],links:[...links],relics:r.relics,activations,cardOffers,eventsSeen,eventChoices,enemiesSeen,newCardCopies:Object.fromEntries(newCards.map(id=>[id,r.deck.filter(c=>c.id===id).length])),newCardPlays,convertedEmber,relicTriggers,retortTriggers,kilnEchoTriggers,finale:!!r.current?.finale,cause:win?'胜利':r.deathCause||'未知',firstThree:r.act>1||r.floor>=3,steps};
}
for(let i=0;i<count;i++){records.push(run(i));if((i+1)%200===0)console.error('Simulated '+(i+1)+'/'+count);}
const rate=(n,d)=>d?+(100*n/d).toFixed(2):null;
const mean=(arr,key)=>+(arr.reduce((s,r)=>s+r[key],0)/Math.max(1,arr.length)).toFixed(2);
const outcomes=a=>{const wins=a.filter(r=>r.win).length;return {runs:a.length,wins,clearRate:rate(wins,a.length)};};
const by=(ids,fn)=>Object.fromEntries(ids.map(id=>[id,fn(id)]));
const charactersData=by(characters,c=>outcomes(records.filter(r=>r.char===c)));
const rates=Object.values(charactersData).map(x=>x.clearRate);
const affixes=by(['elite','boss'],type=>{
 const ids=variants.filter(id=>type==='elite'||E.eliteModifiers[id].boss);
 const list=field=>records.flatMap(r=>r[field]).filter(a=>a[0]===type).map(a=>a[1]);
 const met=list('met'),shown=list('shown');
 return {nodes:shown.length,encounters:met.length,counts:by(ids,id=>{
  const seen=met.filter(x=>x===id).length;
  return {shown:shown.filter(x=>x===id).length,encountered:seen,encounterPercent:rate(seen,met.length)};
 })};
});
const procCount=(a,name)=>a.reduce((sum,r)=>sum+(r.activations[name]||0),0);
const picks=by(boons,id=>{
 const offered=records.filter(r=>r.offers.includes(id)).length,a=records.filter(r=>r.boons.includes(id));
 return {offered,picked:a.length,pickPercent:rate(a.length,offered),...outcomes(a),meanBurns:mean(a,'burns'),meanRecovered:mean(a,'recovered')};
});
const newContent={
 cards:by(['emberstrike','cinderward','kilnscript','ashrake','kilnveil'],id=>{const offered=records.flatMap(r=>r.cardOffers).filter(x=>x===id).length,picked=records.reduce((n,r)=>n+r.newCardCopies[id],0),plays=records.reduce((n,r)=>n+r.newCardPlays[id],0);return {offers:offered,offerSlots:records.reduce((n,r)=>n+r.cardOffers.length,0),offerPercent:rate(offered,records.reduce((n,r)=>n+r.cardOffers.length,0)),deckCopies:picked,runsWithCopy:records.filter(r=>r.newCardCopies[id]>0).length,plays};}),
 relic:{id:'retortseal',ownedRuns:records.filter(r=>r.relics.includes('retortseal')).length,ownedPercent:rate(records.filter(r=>r.relics.includes('retortseal')).length,records.length),triggers:records.reduce((n,r)=>n+r.retortTriggers,0),embersieveRuns:records.filter(r=>r.relics.includes('embersieve')).length},
 event:{id:'afterfire',visits:records.reduce((n,r)=>n+r.eventsSeen.filter(id=>id==='afterfire').length,0),allEventVisits:records.reduce((n,r)=>n+r.eventsSeen.length,0),cardChoices:records.reduce((n,r)=>n+r.eventChoices.filter(x=>x.eventId==='afterfire'&&x.newCardAdded).length,0),relicChoices:records.reduce((n,r)=>n+r.eventChoices.filter(x=>x.eventId==='afterfire'&&x.newRelicAdded).length,0)},
 enemy:{id:'cinderwinder',encounters:records.reduce((n,r)=>n+r.enemiesSeen.filter(id=>id==='cinderwinder').length,0),allEncounters:records.reduce((n,r)=>n+r.enemiesSeen.length,0)},
 route:{runsWithConversionCard:records.filter(r=>r.newCardCopies.emberstrike+r.newCardCopies.cinderward+r.newCardCopies.ashrake+r.newCardCopies.kilnveil>0).length,runsWithKilnScript:records.filter(r=>r.newCardCopies.kilnscript>0).length,meanBurns:mean(records,'burns'),meanConversions:mean(records,'conversions'),meanFuelledTurns:mean(records,'fuelledTurns'),meanRekindles:mean(records,'rekindles'),meanEmpowers:mean(records,'empowers'),kilnEchoTriggers:records.reduce((n,r)=>n+r.kilnEchoTriggers,0),retortTriggers:records.reduce((n,r)=>n+r.retortTriggers,0)}
};
const summary={
 version:E.VERSION,schema:E.SAVE_VERSION,baseline:{version:'11.0.0',runs:1200,wins:339,clearRate:28.25},
 policy:'普通难度，完整沿用 v11 贪心战斗/路线/奖励策略与固定种子序列；每次塔主立约按指定构筑流派选择。美术 lane 不修改策略、规则或数值，出现率仅代表此策略。',
 seedSequence:'(i*7919+12345) >>> 0, characters[i%3], archetypes[floor(i/3)%3]',
 ...outcomes(records),firstThreeSurvival:rate(records.filter(r=>r.firstThree).length,count),
 characters:charactersData,heroSpreadPP:+(Math.max(...rates)-Math.min(...rates)).toFixed(2),
 archetypes:by(arches,arch=>outcomes(records.filter(r=>r.arch===arch))),
 crossBreakdown:by(characters,char=>by(arches,arch=>outcomes(records.filter(r=>r.char===char&&r.arch===arch)))),
 meanTurns:mean(records,'turns'),meanBattles:mean(records,'battles'),meanBurns:mean(records,'burns'),meanConversions:mean(records,'conversions'),meanFuelledConversions:mean(records,'fuelledConversions'),meanFuelledTurns:mean(records,'fuelledTurns'),meanEmpowers:mean(records,'empowers'),meanRekindles:mean(records,'rekindles'),meanRecovered:mean(records,'recovered'),
 affixes,boons:picks,newContent,finale:outcomes(records.filter(r=>r.finale)),
 links:by(E.relicSynergies.map(link=>link.id),id=>{
  const name=E.relicSynergies.find(link=>link.id===id).name;
  return {name,runsActive:records.filter(r=>r.links.includes(id)).length,triggers:procCount(records,name)};
 }),
 rares:by(['phoenixquill','venompress','ironloom','retortseal'],id=>({runsOwned:records.filter(r=>r.relics.includes(id)).length,triggers:id==='retortseal'?records.reduce((n,r)=>n+r.retortTriggers,0):procCount(records,E.relics[id].name)})),
 deaths:by([...new Set(records.filter(r=>!r.win).map(r=>r.cause))],c=>records.filter(r=>r.cause===c).length),
 timeouts:records.filter(r=>r.steps>4000||r.cause==='超时').length
};
summary.checks={withinClearRateTarget:summary.clearRate>=25&&summary.clearRate<=45,zeroTimeouts:summary.timeouts===0,heroSpreadUnder15PP:summary.heroSpreadPP<=15,allAffixesMet:Object.values(affixes).every(v=>Object.values(v.counts).every(c=>c.encountered>0)),allBoonsPicked:Object.values(picks).every(v=>v.picked>0),allNewCardsOfferedAndPicked:Object.values(newContent.cards).every(c=>c.offers>0&&c.deckCopies>0),newEventSeen:newContent.event.visits>0,newEnemyMet:newContent.enemy.encounters>0,newLoopUsed:newContent.route.kilnEchoTriggers>0&&newContent.route.retortTriggers>0};
summary.checks.unchangedFromV11 = count!==1200 || (summary.wins===339 && summary.clearRate===28.25);
console.log(JSON.stringify({runs:summary.runs,wins:summary.wins,clearRate:summary.clearRate,heroSpreadPP:summary.heroSpreadPP,timeouts:summary.timeouts,checks:summary.checks},null,2));
if(count===1200){
 fs.mkdirSync('reports',{recursive:true});
 fs.writeFileSync('reports/v12-art-balance.json',JSON.stringify({summary,records})+'\n');
 for(const [key,value] of Object.entries(summary.checks))assert(value,key);
}
