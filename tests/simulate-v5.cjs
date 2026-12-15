const E=require('./harness.cjs')();const fs=require('node:fs'),vm=require('node:vm');
const context={ES:E,window:{ES:E},console};vm.runInNewContext(fs.readFileSync('js/ai.js','utf8'),context);
const count=Number(process.argv[2]||1200),characters=['warden','herbalist','lamplighter'],archetypes=['ember','poison','guard'],records=[];
for(let i=0;i<count;i++){
 const char=characters[i%characters.length],arch=archetypes[Math.floor(i/characters.length)%archetypes.length],seed=(i*7919+12345)>>>0;
 const r=E.newRun(char,seed,['herbalist','firepack','poisonpack','guardpack'],0);let steps=0,firstThree=true,picks=[];
 while(!['won','lost'].includes(r.phase)&&steps++<4000){
  if(r.phase==='map'){const n=E.AI.node(r);if(!n)throw Error('Unreachable map '+seed);E.visit(r,n.id);}
  else if(r.phase==='battle'){if(!E.AI.step(r))throw Error('AI invalid action '+seed);if(r.battle.turn>100){r.phase='lost';r.deathCause='超时';}r.battle.fx=[];}
  else if(r.phase==='reward'){const pick=E.AI.reward(r,arch);if(pick)picks.push(pick);E.takeReward(r,pick);}
  else E.AI.nodeAction(r,arch);
  if(r.phase==='lost'&&r.act===1&&r.floor<3)firstThree=false;
 }
 records.push({seed,char,arch,difficulty:r.difficulty,win:r.phase==='won',act:r.act,floor:r.floor+1,turns:r.stats.turns,battles:r.stats.battles,cards:r.deck.length,burns:r.stats.burns,cause:r.phase==='won'?'胜利':r.deathCause||r.battle?.enemies.filter(e=>e.hp>0).map(e=>e.id).join('+')||'未知',firstThree,steps,picks});
}
const wins=records.filter(r=>r.win).length,mean=(arr,key)=>+(arr.reduce((s,r)=>s+r[key],0)/Math.max(1,arr.length)).toFixed(2);
const summary={version:E.VERSION,policy:'deterministic-greedy-v2; all three characters and card packs; ascension 0; no meta stat bonuses; fixed seed sequence',runs:count,wins,clearRate:+(100*wins/count).toFixed(2),firstThreeSurvival:+(100*records.filter(r=>r.firstThree).length/count).toFixed(2),meanTurns:mean(records,'turns'),meanBattles:mean(records,'battles'),estimatedMinutes:+((mean(records,'turns')*10+mean(records,'battles')*18+24*12)/60).toFixed(1),archetypes:Object.fromEntries(archetypes.map(arch=>{const a=records.filter(r=>r.arch===arch);return [arch,{runs:a.length,wins:a.filter(r=>r.win).length,clearRate:+(100*a.filter(r=>r.win).length/a.length).toFixed(2)}];})),characters:Object.fromEntries(characters.map(char=>{const a=records.filter(r=>r.char===char);return [char,{runs:a.length,wins:a.filter(r=>r.win).length,clearRate:+(100*a.filter(r=>r.win).length/a.length).toFixed(2)}];})),deaths:Object.fromEntries([...new Set(records.filter(r=>!r.win).map(r=>r.cause))].map(c=>[c,records.filter(r=>!r.win&&r.cause===c).length]).sort((a,b)=>b[1]-a[1])),timeouts:records.filter(r=>r.steps>=4000||r.cause==='超时').length};
fs.mkdirSync('reports',{recursive:true});fs.writeFileSync('reports/v5-balance.json',JSON.stringify({summary,records},null,2));console.log(JSON.stringify(summary,null,2));
