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
 const newCardPlays={emberpulse:0,cinderloom:0,ashweave:0,returnflame:0,cinderkey:0,emberrake:0,pulsebraid:0,loopflare:0,cinderorbit:0,ashloop:0,pulseledger:0,ashreturn:0,emberhinge:0,cinderhandoff:0,greenstitch:0,venomreturn:0,wickchorus:0,lampcoda:0,cinderbrace:0,emberrelay:0,verdigrisloom:0,venomsplice:0,wickturn:0,cinderchorus:0,ashmantle:0,pulsecleaver:0,venomspindle:0,pulsevenom:0,wickwitness:0,cinderreprise:0};let convertedEmber=0,relicTriggers=0,retortTriggers=0,kilnEchoTriggers=0,pulseTriggers=0,salvageTriggers=0,casketTriggers=0,listenerVents=0,ashlockCracks=0,pulseLoopTriggers=0,pulseBellTriggers=0,loopCinderTriggers=0,ashdialTriggers=0,pulseWispTriggers=0,loopWardenTriggers=0,cinderstampTriggers=0,loopAuditorPulses=0,loopAuditorClears=0,pulseHeraldTriggers=0,cinderRegistrarCracks=0,pulseFuseTriggers=0,returnCounterTriggers=0,wickRelayTriggers=0,recoveryCounterTriggers=0,emberSpendTriggers=0,cinderArchivistTriggers=0,returnScribeTriggers=0,pulsewardTriggers=0,returnquillTriggers=0,ashroamerTriggers=0,returnwardenTriggers=0,returnwardenClears=0;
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
   if(r.phase==='battle')enemiesSeen.push(...r.battle.enemies.map(e=>e.id));
   if(n.variant){
    assert.equal(r.battle.enemies[0].variant,n.variant);met.push([n.type,n.variant]);
   }
  }else if(r.phase==='battle'){
   const b=r.battle;
   for(const id of b.links)links.add(id);
   b.fx=[];
  const planned=E.AI.action(r),played=planned&&planned.type==='play'&&b.hand.find(c=>c.uid===planned.uid),sieveTurn=b.embersieveTurn,retortTurn=b.fuelReturnTurn,loopTurn=b.loopcinderTurn,ashdialTurn=b.ashdialTurn,stampTurn=b.cinderstampTurn,pulseFuseTurn=b.pulsefuseTurn,returnCounterTurn=b.returnCounterTurn,wickRelayTurn=b.wickRelayTurn,recoveryCounterTurn=b.recoveryCounterTurn,emberSpendTurn=b.embersieveTurn,pulseReturnTurn=b.pulseReturnTurn,pulsewardTurn=b.v17PulsewardTurn;
   assert(E.AI.step(r),'invalid action '+seed);if(r.relics.includes('pulseward')&&b.v17PulsewardTurn===b.turn&&pulsewardTurn!==b.turn)pulsewardTriggers++;if(r.relics.includes('returnquill')&&b.pulseReturnTurn===b.turn&&pulseReturnTurn!==b.turn)returnquillTriggers++;
  if(played&&Object.hasOwn(newCardPlays,played.id))newCardPlays[played.id]++;
  if(b.embersieveTurn===b.turn&&sieveTurn!==b.turn)relicTriggers++;
  if(b.fuelReturnTurn===b.turn&&retortTurn!==b.turn)retortTriggers++;
  if(b.loopcinderTurn===b.turn&&loopTurn!==b.turn)loopCinderTriggers++;if(b.ashdialTurn===b.turn&&ashdialTurn!==b.turn)ashdialTriggers++;if(b.cinderstampTurn===b.turn&&stampTurn!==b.turn)cinderstampTriggers++;if(b.pulsefuseTurn===b.turn&&pulseFuseTurn!==b.turn)pulseFuseTriggers++;if(b.returnCounterTurn===b.turn&&returnCounterTurn!==b.turn)returnCounterTriggers++;if(b.wickRelayTurn===b.turn&&wickRelayTurn!==b.turn)wickRelayTriggers++;if(b.recoveryCounterTurn===b.turn&&recoveryCounterTurn!==b.turn)recoveryCounterTriggers++;if(b.embersieveTurn===b.turn&&emberSpendTurn!==b.turn)emberSpendTriggers++;
  for(const fx of b.fx)if(fx.type==='ember'&&typeof fx.n==='string'&&fx.n.startsWith('−'))convertedEmber+=Number((fx.n.match(/\d+/)||['0'])[0]);
   for(const fx of b.fx)if(fx.type==='status'&&typeof fx.n==='string'){activations[fx.n]=(activations[fx.n]||0)+1;if(fx.n==='窑火回炼')kilnEchoTriggers++;if(fx.n==='余烬脉冲')pulseTriggers++;if(fx.n==='脉冲回环')pulseLoopTriggers++;if(fx.n==='脉鸣铃')pulseBellTriggers++;if(fx.n==='回环炭芯')loopCinderTriggers++;if(fx.n==='灰脉刻盘')ashdialTriggers++;if(fx.n==='拾灰秤')salvageTriggers++;if(fx.n==='封火匣')casketTriggers++;if(fx.n.startsWith('卸压'))listenerVents++;if(fx.n.startsWith('拆盾'))ashlockCracks++;if(fx.n.startsWith('脉听'))pulseWispTriggers++;if(fx.n.startsWith('脉冲拆盾'))loopWardenTriggers++;if(fx.n.startsWith('脉账'))loopAuditorPulses++;if(fx.n.startsWith('卸回'))loopAuditorClears++;if(fx.n.startsWith('鸣脉'))pulseHeraldTriggers++;if(fx.n.startsWith('回账'))cinderRegistrarCracks++;if(fx.n.startsWith('档案'))cinderArchivistTriggers++;if(fx.n.startsWith('归页'))returnScribeTriggers++;if(fx.n.startsWith('灰线'))ashroamerTriggers++;if(fx.n.startsWith('征收'))returnwardenTriggers++;if(fx.n.startsWith('卸税'))returnwardenClears++;}
   if(b.turn>100){r.phase='lost';r.deathCause='超时';}
  }else if(r.phase==='reward'){cardOffers.push(...r.reward.cards);assert(E.takeReward(r,E.AI.reward(r,arch)));}
  else if(r.phase==='event'){const eventId=r.event,deckBefore=r.deck.length,relicsBefore=r.relics.slice(),goldBefore=r.gold,hpBefore=r.hp;E.AI.nodeAction(r,arch);if(['pulseforge','sealedember','pulsechoir','loopledger','turningstitch','pulseweave','ashcrossing','v16cinderarchive','v16greenwick','v17ashweave','v17returnloom'].includes(eventId)){const addedCards=r.deck.slice(deckBefore).map(c=>c.id),addedRelics=r.relics.filter(id=>!relicsBefore.includes(id)),selected=addedCards[0]||addedRelics[0]||(r.hp<hpBefore?'heal+returnflame':'gold+ember');eventChoices.push({eventId,selected,addedCards,addedRelics,goldChange:r.gold-goldBefore,hpChange:r.hp-hpBefore});}}
  else E.AI.nodeAction(r,arch);
 }
 const win=r.phase==='won';
 if(win)assert(r.current.finale&&r.boons.length===2);
 const s=r.stats;
 const newCards=['emberpulse','cinderloom','ashweave','returnflame','cinderkey','emberrake','pulsebraid','loopflare','cinderorbit','ashloop','pulseledger','ashreturn','emberhinge','cinderhandoff','greenstitch','venomreturn','wickchorus','lampcoda','cinderbrace','emberrelay','verdigrisloom','venomsplice','wickturn','cinderchorus','ashmantle','pulsecleaver','venomspindle','pulsevenom','wickwitness','cinderreprise'];
 return {seed,char,arch,win,act:r.act,floor:r.floor+1,turns:s.turns,battles:s.battles,cards:r.deck.length,burns:s.burns,conversions:s.conversions||0,fuelledConversions:s.fuelledConversions||0,fuelledTurns:s.fuelledTurns||0,pulseTriggers:s.pulseTriggers||0,pulseLoops:s.pulseLoops||0,pulseReturns:s.pulseReturns||0,empowers:s.empowers||0,rekindles:s.rekindles||0,recovered:s.recovered||0,shown,met,offers,boons:r.boons||[],links:[...links],relics:r.relics,activations,cardOffers,eventsSeen,eventChoices,enemiesSeen,newCardCopies:Object.fromEntries(newCards.map(id=>[id,r.deck.filter(c=>c.id===id).length])),newCardPlays,convertedEmber,relicTriggers,retortTriggers,kilnEchoTriggers,pulseTriggers,pulseLoopTriggers,pulseBellTriggers,loopCinderTriggers,ashdialTriggers,salvageTriggers,casketTriggers,listenerVents,ashlockCracks,pulseWispTriggers,loopWardenTriggers,cinderstampTriggers,loopAuditorPulses,loopAuditorClears,pulseHeraldTriggers,cinderRegistrarCracks,pulseFuseTriggers,returnCounterTriggers,wickRelayTriggers,recoveryCounterTriggers,emberSpendTriggers,cinderArchivistTriggers,returnScribeTriggers,pulsewardTriggers,returnquillTriggers,ashroamerTriggers,returnwardenTriggers,returnwardenClears,finale:!!r.current?.finale,cause:win?'胜利':r.deathCause||'未知',firstThree:r.act>1||r.floor>=3,steps};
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
 cards:by(['emberpulse','cinderloom','ashweave','returnflame','cinderkey','emberrake','pulsebraid','loopflare','cinderorbit','ashloop','pulseledger','ashreturn','emberhinge','cinderhandoff','greenstitch','venomreturn','wickchorus','lampcoda','cinderbrace','emberrelay','verdigrisloom','venomsplice','wickturn','cinderchorus'],id=>{const offered=records.flatMap(r=>r.cardOffers).filter(x=>x===id).length,picked=records.reduce((n,r)=>n+r.newCardCopies[id],0),plays=records.reduce((n,r)=>n+r.newCardPlays[id],0);return {offers:offered,offerSlots:records.reduce((n,r)=>n+r.cardOffers.length,0),offerPercent:rate(offered,records.reduce((n,r)=>n+r.cardOffers.length,0)),deckCopies:picked,runsWithCopy:records.filter(r=>r.newCardCopies[id]>0).length,plays};}),
 relics:{salvagescale:{ownedRuns:records.filter(r=>r.relics.includes('salvagescale')).length,triggers:records.reduce((n,r)=>n+r.salvageTriggers,0)},embercasket:{ownedRuns:records.filter(r=>r.relics.includes('embercasket')).length,triggers:records.reduce((n,r)=>n+r.casketTriggers,0)},pulsebell:{ownedRuns:records.filter(r=>r.relics.includes('pulsebell')).length,triggers:records.reduce((n,r)=>n+r.pulseBellTriggers,0)},loopcinder:{ownedRuns:records.filter(r=>r.relics.includes('loopcinder')).length,triggers:records.reduce((n,r)=>n+r.loopCinderTriggers,0)},ashdial:{ownedRuns:records.filter(r=>r.relics.includes('ashdial')).length,triggers:records.reduce((n,r)=>n+r.ashdialTriggers,0)},cinderstamp:{ownedRuns:records.filter(r=>r.relics.includes('cinderstamp')).length,triggers:records.reduce((n,r)=>n+r.cinderstampTriggers,0)},pulsefuse:{ownedRuns:records.filter(r=>r.relics.includes('pulsefuse')).length,triggers:records.reduce((n,r)=>n+r.pulseFuseTriggers,0)},returncounter:{ownedRuns:records.filter(r=>r.relics.includes('returncounter')).length,triggers:records.reduce((n,r)=>n+r.returnCounterTriggers,0)},wickrelay:{ownedRuns:records.filter(r=>r.relics.includes('wickrelay')).length,triggers:records.reduce((n,r)=>n+r.wickRelayTriggers,0)},pulseanchor:{ownedRuns:records.filter(r=>r.relics.includes('pulseanchor')).length,triggers:records.reduce((n,r)=>n+r.recoveryCounterTriggers,0)},ashledger:{ownedRuns:records.filter(r=>r.relics.includes('ashledger')).length,triggers:records.reduce((n,r)=>n+r.emberSpendTriggers,0)}},
 events:by(['pulseforge','sealedember','pulsechoir','loopledger','turningstitch','pulseweave','ashcrossing','v16cinderarchive','v16greenwick'],id=>{const selected=records.flatMap(r=>r.eventChoices).filter(x=>x.eventId===id).map(x=>x.selected),counts={};for(const choice of selected)counts[choice]=(counts[choice]||0)+1;return {visits:records.reduce((n,r)=>n+r.eventsSeen.filter(x=>x===id).length,0),selectedChoices:counts};}),
 enemies:by(['kilnlistener','ashlock','pulsewisp','loopwarden','loopauditor','pulseherald','cinderregistrar','cinderarchivist','returnscribe'],id=>({encounters:records.reduce((n,r)=>n+r.enemiesSeen.filter(x=>x===id).length,0),runs:records.filter(r=>r.enemiesSeen.includes(id)).length,mechanicTriggers:id==='kilnlistener'?records.reduce((n,r)=>n+r.listenerVents,0):id==='ashlock'?records.reduce((n,r)=>n+r.ashlockCracks,0):id==='pulsewisp'?records.reduce((n,r)=>n+r.pulseWispTriggers,0):id==='loopwarden'?records.reduce((n,r)=>n+r.loopWardenTriggers,0):id==='loopauditor'?records.reduce((n,r)=>n+r.loopAuditorPulses,0):id==='pulseherald'?records.reduce((n,r)=>n+r.pulseHeraldTriggers,0):id==='cinderregistrar'?records.reduce((n,r)=>n+r.cinderRegistrarCracks,0):id==='cinderarchivist'?records.reduce((n,r)=>n+r.cinderArchivistTriggers,0):records.reduce((n,r)=>n+r.returnScribeTriggers,0),pulseClears:id==='loopauditor'?records.reduce((n,r)=>n+r.loopAuditorClears,0):id==='cinderregistrar'?records.reduce((n,r)=>n+r.cinderRegistrarCracks,0):id==='cinderarchivist'?records.reduce((n,r)=>n+r.cinderArchivistTriggers,0):id==='returnscribe'?records.reduce((n,r)=>n+r.returnScribeTriggers,0):0})),
 route:{meanBurns:mean(records,'burns'),meanConversions:mean(records,'conversions'),meanFuelledTurns:mean(records,'fuelledTurns'),meanPulseLoops:mean(records,'pulseLoops'),meanPulseReturns:mean(records,'pulseReturns'),meanRekindles:mean(records,'rekindles'),meanEmpowers:mean(records,'empowers'),kilnEchoTriggers:records.reduce((n,r)=>n+r.kilnEchoTriggers,0),emberPulseTriggers:records.reduce((n,r)=>n+r.pulseTriggers,0),pulseLoopTriggers:records.reduce((n,r)=>n+r.pulseLoopTriggers,0),salvageScaleTriggers:records.reduce((n,r)=>n+r.salvageTriggers,0),emberCasketTriggers:records.reduce((n,r)=>n+r.casketTriggers,0),pulseBellTriggers:records.reduce((n,r)=>n+r.pulseBellTriggers,0),loopCinderTriggers:records.reduce((n,r)=>n+r.loopCinderTriggers,0),ashdialTriggers:records.reduce((n,r)=>n+r.ashdialTriggers,0),pulseReturns:records.reduce((n,r)=>n+r.pulseReturns,0),cinderstampTriggers:records.reduce((n,r)=>n+r.cinderstampTriggers,0),loopAuditorPulses:records.reduce((n,r)=>n+r.loopAuditorPulses,0),loopAuditorClears:records.reduce((n,r)=>n+r.loopAuditorClears,0),pulseFuseTriggers:records.reduce((n,r)=>n+r.pulseFuseTriggers,0),returnCounterTriggers:records.reduce((n,r)=>n+r.returnCounterTriggers,0),wickRelayTriggers:records.reduce((n,r)=>n+r.wickRelayTriggers,0),pulseHeraldTriggers:records.reduce((n,r)=>n+r.pulseHeraldTriggers,0),cinderRegistrarCracks:records.reduce((n,r)=>n+r.cinderRegistrarCracks,0),recoveryCounterTriggers:records.reduce((n,r)=>n+r.recoveryCounterTriggers,0),emberSpendTriggers:records.reduce((n,r)=>n+r.emberSpendTriggers,0),cinderArchivistTriggers:records.reduce((n,r)=>n+r.cinderArchivistTriggers,0),returnScribeTriggers:records.reduce((n,r)=>n+r.returnScribeTriggers,0)}
};
const v17CardIds=['ashmantle','pulsecleaver','venomspindle','pulsevenom','wickwitness','cinderreprise'];
Object.assign(newContent.cards,by(v17CardIds,id=>{const offered=records.flatMap(r=>r.cardOffers).filter(x=>x===id).length,picked=records.reduce((n,r)=>n+r.newCardCopies[id],0),plays=records.reduce((n,r)=>n+r.newCardPlays[id],0);return {offers:offered,offerSlots:records.reduce((n,r)=>n+r.cardOffers.length,0),offerPercent:rate(offered,records.reduce((n,r)=>n+r.cardOffers.length,0)),deckCopies:picked,runsWithCopy:records.filter(r=>r.newCardCopies[id]>0).length,plays};}));
Object.assign(newContent.events,by(['v17ashweave','v17returnloom'],id=>{const selected=records.flatMap(r=>r.eventChoices).filter(x=>x.eventId===id).map(x=>x.selected),counts={};for(const choice of selected)counts[choice]=(counts[choice]||0)+1;return {visits:records.reduce((n,r)=>n+r.eventsSeen.filter(x=>x===id).length,0),selectedChoices:counts};}));
Object.assign(newContent.enemies,by(['ashroamer','returnwarden'],id=>({encounters:records.reduce((n,r)=>n+r.enemiesSeen.filter(x=>x===id).length,0),runs:records.filter(r=>r.enemiesSeen.includes(id)).length,mechanicTriggers:id==='ashroamer'?records.reduce((n,r)=>n+r.ashroamerTriggers,0):records.reduce((n,r)=>n+r.returnwardenTriggers+r.returnwardenClears,0),pulseClears:id==='ashroamer'?records.reduce((n,r)=>n+r.ashroamerTriggers,0):records.reduce((n,r)=>n+r.returnwardenClears,0)})));
newContent.relics.pulseward={ownedRuns:records.filter(r=>r.relics.includes('pulseward')).length,triggers:records.reduce((n,r)=>n+r.pulsewardTriggers,0)};
newContent.relics.returnquill={ownedRuns:records.filter(r=>r.relics.includes('returnquill')).length,triggers:records.reduce((n,r)=>n+r.returnquillTriggers,0)};
Object.assign(newContent.route,{pulsewardTriggers:records.reduce((n,r)=>n+r.pulsewardTriggers,0),returnquillTriggers:records.reduce((n,r)=>n+r.returnquillTriggers,0),ashroamerTriggers:records.reduce((n,r)=>n+r.ashroamerTriggers,0),returnwardenTriggers:records.reduce((n,r)=>n+r.returnwardenTriggers,0),returnwardenClears:records.reduce((n,r)=>n+r.returnwardenClears,0)});
const summary={
 version:E.VERSION,schema:E.SAVE_VERSION,baseline:{version:'16.0.0',runs:1200,wins:444,clearRate:37.00},
 policy:'普通难度，沿用 lane 内贪心战斗、路线与奖励策略；新增内容以低权重进入奖励，事件按构筑流派选择，脉回只在先燃牌、实际转化触发脉冲后成功回收时计入。出现率与强度只代表此贪心策略。',
 seedSequence:'(i*7919+12345) >>> 0, characters[i%3], archetypes[floor(i/3)%3]',
 ...outcomes(records),firstThreeSurvival:rate(records.filter(r=>r.firstThree).length,count),
 characters:charactersData,heroSpreadPP:+(Math.max(...rates)-Math.min(...rates)).toFixed(2),
 archetypes:by(arches,arch=>outcomes(records.filter(r=>r.arch===arch))),
 crossBreakdown:by(characters,char=>by(arches,arch=>outcomes(records.filter(r=>r.char===char&&r.arch===arch)))),
 meanTurns:mean(records,'turns'),meanBattles:mean(records,'battles'),meanBurns:mean(records,'burns'),meanConversions:mean(records,'conversions'),meanFuelledConversions:mean(records,'fuelledConversions'),meanFuelledTurns:mean(records,'fuelledTurns'),meanPulseLoops:mean(records,'pulseLoops'),meanEmpowers:mean(records,'empowers'),meanRekindles:mean(records,'rekindles'),meanRecovered:mean(records,'recovered'),
 affixes,boons:picks,newContent,finale:outcomes(records.filter(r=>r.finale)),
 links:by(E.relicSynergies.map(link=>link.id),id=>{
  const name=E.relicSynergies.find(link=>link.id===id).name;
  return {name,runsActive:records.filter(r=>r.links.includes(id)).length,triggers:procCount(records,name)};
 }),
 rares:by(['phoenixquill','venompress','ironloom','retortseal'],id=>({runsOwned:records.filter(r=>r.relics.includes(id)).length,triggers:id==='retortseal'?records.reduce((n,r)=>n+r.retortTriggers,0):procCount(records,E.relics[id].name)})),
 deaths:by([...new Set(records.filter(r=>!r.win).map(r=>r.cause))],c=>records.filter(r=>r.cause===c).length),
 timeouts:records.filter(r=>r.steps>4000||r.cause==='超时').length
};
summary.checks={withinClearRateTarget:summary.clearRate>=25&&summary.clearRate<=45,zeroTimeouts:summary.timeouts===0,heroSpreadUnder15PP:summary.heroSpreadPP<=15,allAffixesMet:Object.values(affixes).every(v=>Object.values(v.counts).every(c=>c.encountered>0)),allBoonsPicked:Object.values(picks).every(v=>v.picked>0),allNewCardsOfferedAndPicked:Object.values(newContent.cards).every(c=>c.offers>0&&c.deckCopies>0),allNewCardsPlayed:Object.values(newContent.cards).every(c=>c.plays>0),bothNewEventsSeen:Object.values(newContent.events).every(e=>e.visits>0),bothNewEnemiesMet:Object.values(newContent.enemies).every(e=>e.encounters>0),newPulseRouteUsed:newContent.route.emberPulseTriggers>0&&newContent.route.pulseLoopTriggers>0&&newContent.route.pulseReturns>0,newRelicEffectsUsed:newContent.route.salvageScaleTriggers>0&&newContent.route.emberCasketTriggers>0&&newContent.route.pulseBellTriggers>0&&newContent.route.loopCinderTriggers>0&&newContent.route.ashdialTriggers>0&&newContent.route.cinderstampTriggers>0&&newContent.route.pulseFuseTriggers>0&&newContent.route.returnCounterTriggers>0&&newContent.route.wickRelayTriggers>0&&newContent.route.recoveryCounterTriggers>0&&newContent.route.emberSpendTriggers>0,newEnemyMechanicsUsed:Object.values(newContent.enemies).every(e=>e.mechanicTriggers>0)&&newContent.enemies.loopauditor.pulseClears>0&&newContent.enemies.cinderregistrar.pulseClears>0&&newContent.enemies.cinderarchivist.pulseClears>0&&newContent.enemies.returnscribe.pulseClears>0&&newContent.enemies.ashroamer.pulseClears>0&&newContent.enemies.returnwarden.pulseClears>0,newV17RelicEffectsUsed:newContent.relics.pulseward.triggers>0&&newContent.relics.returnquill.triggers>0};
console.log(JSON.stringify(summary,null,2));
if(count===1200){
 fs.mkdirSync('reports',{recursive:true});
 fs.writeFileSync('reports/v17-depth-balance.json',JSON.stringify({summary,records})+'\n');
 for(const [key,value] of Object.entries(summary.checks))assert(value,key);
}
