'use strict';
const E=require('../tests/harness.cjs')();
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context={ES:E,window:{ES:E},console};vm.runInNewContext(fs.readFileSync('js/ai.js','utf8'),context);
const count=Number(process.argv[2]||1200),characters=['warden','herbalist','lamplighter'],archetypes=['ember','poison','guard'],records=[];
for(let i=0;i<count;i++){
 const char=characters[i%3],arch=archetypes[Math.floor(i/3)%3],seed=(i*7919+12345)>>>0;
 const r=E.newRun(char,seed,['herbalist','firepack','poisonpack','guardpack'],0);let steps=0,firstThree=true,variants={};
 while(!['won','lost'].includes(r.phase)&&steps++<4000){
  if(r.phase==='map'){const n=E.AI.node(r);if(!n)throw Error('Unreachable map '+seed);E.visit(r,n.id);if(n.type==='elite'&&r.battle)for(const e of r.battle.enemies)if(e.variant)variants[e.variant]=(variants[e.variant]||0)+1;}
  else if(r.phase==='battle'){if(!E.AI.step(r))throw Error('AI invalid action '+seed);if(r.battle.turn>100){r.phase='lost';r.deathCause='超时';}r.battle.fx=[];}
  else if(r.phase==='reward'){E.takeReward(r,E.AI.reward(r,arch));}
  else E.AI.nodeAction(r,arch);
  if(r.phase==='lost'&&r.act===1&&r.floor<3)firstThree=false;
 }
 records.push({seed,char,arch,win:r.phase==='won',act:r.act,floor:r.floor+1,turns:r.stats.turns,battles:r.stats.battles,cards:r.deck.length,burns:r.stats.burns,empowers:r.stats.empowers||0,rekindles:r.stats.rekindles||0,recovered:r.stats.recovered||0,variants,cause:r.phase==='won'?'胜利':r.deathCause||r.battle?.enemies.filter(e=>e.hp>0).map(e=>e.id).join('+')||'未知',firstThree,steps});
 if((i+1)%200===0)console.error('Simulated '+(i+1)+'/'+count);
}
const wins=records.filter(r=>r.win).length,mean=(arr,key)=>+(arr.reduce((s,r)=>s+(r[key]||0),0)/Math.max(1,arr.length)).toFixed(2),summary={
 version:E.VERSION,baseline:{version:'7.0.0',runs:1200,wins:439,clearRate:36.58},policy:'Deterministic v7 greedy policy run against v8 content using its existing per-effect weights; ordinary difficulty, no meta stat bonuses. This is not a human win rate.',seedSequence:'(i*7919+12345) >>> 0; characters[i%3], archetypes[floor(i/3)%3]',runs:count,wins,clearRate:+(100*wins/count).toFixed(2),firstThreeSurvival:+(100*records.filter(r=>r.firstThree).length/count).toFixed(2),meanTurns:mean(records,'turns'),meanBattles:mean(records,'battles'),archetypes:Object.fromEntries(archetypes.map(arch=>{const a=records.filter(r=>r.arch===arch);return [arch,{runs:a.length,wins:a.filter(r=>r.win).length,clearRate:+(100*a.filter(r=>r.win).length/a.length).toFixed(2)}];})),characters:Object.fromEntries(characters.map(char=>{const a=records.filter(r=>r.char===char);return [char,{runs:a.length,wins:a.filter(r=>r.win).length,clearRate:+(100*a.filter(r=>r.win).length/a.length).toFixed(2)}];})),crossBreakdown:Object.fromEntries(characters.map(char=>[char,Object.fromEntries(archetypes.map(arch=>{const a=records.filter(r=>r.char===char&&r.arch===arch);return [arch,{runs:a.length,wins:a.filter(r=>r.win).length,clearRate:+(100*a.filter(r=>r.win).length/a.length).toFixed(2)}];}))])),variantEncounters:Object.fromEntries(Object.keys(E.eliteModifiers).map(id=>[id,records.reduce((s,r)=>s+(r.variants[id]||0),0)])),deaths:Object.fromEntries([...new Set(records.filter(r=>!r.win).map(r=>r.cause))].map(c=>[c,records.filter(r=>!r.win&&r.cause===c).length]).sort((a,b)=>b[1]-a[1])),timeouts:records.filter(r=>r.steps>=4000||r.cause==='超时').length,meanEmpowers:mean(records,'empowers'),meanRekindles:mean(records,'rekindles'),meanRecovered:mean(records,'recovered')
};
summary.checks={withinClearRateTarget:summary.clearRate>=25&&summary.clearRate<=45,zeroTimeouts:summary.timeouts===0};
fs.mkdirSync('reports',{recursive:true});fs.writeFileSync('reports/v8-content-balance.json',JSON.stringify({summary,records},null,2));console.log(JSON.stringify(summary,null,2));
if(count===1200){assert(summary.checks.withinClearRateTarget,'1200-run clear rate must be 25-45%');assert(summary.checks.zeroTimeouts,'simulation must complete without timeouts');}
