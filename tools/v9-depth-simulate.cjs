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
 const shown=[],met=[],offers=[],links=new Set(),activations={};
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
   if(n.variant){
    assert.equal(r.battle.enemies[0].variant,n.variant);met.push([n.type,n.variant]);
   }
  }else if(r.phase==='battle'){
   const b=r.battle;
   for(const id of b.links)links.add(id);
   b.fx=[];
   assert(E.AI.step(r),'invalid action '+seed);
   for(const fx of b.fx)if(fx.type==='status'&&typeof fx.n==='string')activations[fx.n]=(activations[fx.n]||0)+1;
   if(b.turn>100){r.phase='lost';r.deathCause='超时';}
  }else if(r.phase==='reward')assert(E.takeReward(r,E.AI.reward(r,arch)));
  else E.AI.nodeAction(r,arch);
 }
 const win=r.phase==='won';
 if(win)assert(r.current.finale&&r.boons.length===2);
 const s=r.stats;
 return {seed,char,arch,win,act:r.act,floor:r.floor+1,turns:s.turns,battles:s.battles,cards:r.deck.length,burns:s.burns,empowers:s.empowers||0,rekindles:s.rekindles||0,recovered:s.recovered||0,shown,met,offers,boons:r.boons||[],links:[...links],relics:r.relics,activations,finale:!!r.current?.finale,cause:win?'胜利':r.deathCause||'未知',firstThree:r.act>1||r.floor>=3,steps};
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
const summary={
 version:E.VERSION,baseline:{version:'8.0.0',runs:1200,wins:416,clearRate:34.67},
 policy:'Ordinary difficulty. Unmodified v8 greedy actions, route and rewards. Each boss choice follows the assigned reward archetype. Frequencies describe this policy only.',
 seedSequence:'(i*7919+12345) >>> 0, characters[i%3], archetypes[floor(i/3)%3]',
 ...outcomes(records),firstThreeSurvival:rate(records.filter(r=>r.firstThree).length,count),
 characters:charactersData,heroSpreadPP:+(Math.max(...rates)-Math.min(...rates)).toFixed(2),
 archetypes:by(arches,arch=>outcomes(records.filter(r=>r.arch===arch))),
 crossBreakdown:by(characters,char=>by(arches,arch=>outcomes(records.filter(r=>r.char===char&&r.arch===arch)))),
 meanTurns:mean(records,'turns'),meanBattles:mean(records,'battles'),meanBurns:mean(records,'burns'),meanEmpowers:mean(records,'empowers'),meanRekindles:mean(records,'rekindles'),meanRecovered:mean(records,'recovered'),
 affixes,boons:picks,finale:outcomes(records.filter(r=>r.finale)),
 links:by(E.relicSynergies.map(link=>link.id),id=>{
  const name=E.relicSynergies.find(link=>link.id===id).name;
  return {name,runsActive:records.filter(r=>r.links.includes(id)).length,triggers:procCount(records,name)};
 }),
 rares:by(['phoenixquill','venompress','ironloom'],id=>({runsOwned:records.filter(r=>r.relics.includes(id)).length,triggers:procCount(records,E.relics[id].name)})),
 deaths:by([...new Set(records.filter(r=>!r.win).map(r=>r.cause))],c=>records.filter(r=>r.cause===c).length),
 timeouts:records.filter(r=>r.steps>4000||r.cause==='超时').length
};
summary.checks={withinClearRateTarget:summary.clearRate>=25&&summary.clearRate<=45,zeroTimeouts:summary.timeouts===0,allAffixesMet:Object.values(affixes).every(v=>Object.values(v.counts).every(c=>c.encountered>0)),allBoonsPicked:Object.values(picks).every(v=>v.picked>0)};
console.log(JSON.stringify(summary,null,2));
if(count===1200){
 fs.mkdirSync('reports',{recursive:true});
 fs.writeFileSync('reports/v9-depth-balance.json',JSON.stringify({summary,records})+'\n');
 for(const [key,value] of Object.entries(summary.checks))assert(value,key);
}
