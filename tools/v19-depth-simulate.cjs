'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),E=require('../tests/harness.cjs')();
vm.runInNewContext(fs.readFileSync(path.join(root,'js/ai.js'),'utf8'),{window:{ES:E}});
const characters=['warden','herbalist','lamplighter'],arches=['ember','poison','guard'],count=Number(process.argv[2]||1200),records=[];
const v19Cards=Object.values(E.cards).filter(x=>x.v19Card).map(x=>x.id),v19Events=E.events.filter(x=>x.v19Event).map(x=>x.id),v19Enemies=Object.values(E.enemies).filter(x=>x.v19Enemy).map(x=>x.id),v19Relics=Object.values(E.relics).filter(x=>x.v19Relic).map(x=>x.id);
function run(i){
 const char=characters[i%3],arch=arches[Math.floor(i/3)%3],seed=(i*7919+12345)>>>0,r=E.newRun(char,seed,['herbalist','firepack','poisonpack','guardpack'],0);
 const offers=[],picked=[],played=[],eventsSeen=[],eventChoices=[],enemiesSeen=[],procs=[],mechanics=[];let steps=0;
 while(!['won','lost'].includes(r.phase)&&++steps<=4000){
  const boon=E.boonEvent(r);
  if(boon){const choice=boon.choices.find(x=>x.arch===arch);assert(choice&&E.chooseBoon(r,choice.id),'boon choice '+seed);continue;}
  if(r.phase==='map'){const node=E.AI.node(r);assert(node&&E.visit(r,node.id),'unreachable map '+seed);if(r.phase==='event')eventsSeen.push(r.event);if(r.phase==='battle')enemiesSeen.push(...r.battle.enemies.map(x=>x.id));continue;}
  if(r.phase==='battle'){
   const b=r.battle,action=E.AI.action(r),card=action?.type==='play'?b.hand.find(x=>x.uid===action.uid):null;b.fx=[];
   assert(E.AI.step(r),'invalid battle action '+seed);if(card&&v19Cards.includes(card.id))played.push(card.id);
   for(const fx of b.fx){if(typeof fx.n==='string'&&['灰序罗针','续芯棘轮'].includes(fx.n))procs.push(fx.n);if(typeof fx.n==='string'&&/返灰|监印/.test(fx.n))mechanics.push(fx.n);}
   if(b.turn>100){r.phase='lost';r.deathCause='超时';}continue;
  }
  if(r.phase==='reward'){
   const shown=(r.reward.cards||[]).filter(id=>v19Cards.includes(id));offers.push(...shown);const choice=E.AI.reward(r,arch);if(choice&&v19Cards.includes(choice))picked.push(choice);assert(E.takeReward(r,choice),'reward action '+seed);continue;
  }
  if(r.phase==='event'){
   const id=r.event,before={deck:r.deck.length,relics:r.relics.slice(),gold:r.gold,hp:r.hp};E.AI.nodeAction(r,arch);
   if(v19Events.includes(id)){const addedCards=r.deck.slice(before.deck).map(x=>x.id),addedRelics=r.relics.filter(x=>!before.relics.includes(x));eventChoices.push({id,choice:addedCards[0]?'card':addedRelics[0]?'relic':r.hp>before.hp?'heal':r.gold>before.gold?'gold':'other',addedCards,addedRelics,hpDelta:r.hp-before.hp,goldDelta:r.gold-before.gold});}continue;
  }
  E.AI.nodeAction(r,arch);
 }
 if(steps>4000&& !['won','lost'].includes(r.phase)){r.phase='lost';r.deathCause='超时';}
 const copies=Object.fromEntries(v19Cards.map(id=>[id,r.deck.filter(c=>c.id===id).length]));
 return {seed,char,arch,win:r.phase==='won',cause:r.deathCause||'',act:r.act,floor:r.floor+1,turns:r.stats.turns,battles:r.stats.battles,steps,eventsSeen,enemiesSeen,relics:r.relics.filter(id=>v19Relics.includes(id)),cardOffers:offers,cardPicks:picked,cardPlays:played,cardCopies:copies,eventChoices,relicProcs:procs,enemyMechanics:mechanics,finale:!!r.current?.finale};
}
const rate=(n,d)=>d?+(100*n/d).toFixed(2):0,mean=(rows,key)=>+(rows.reduce((n,x)=>n+(x[key]||0),0)/Math.max(1,rows.length)).toFixed(2),wins=rows=>rows.filter(x=>x.win).length;
const byId=(ids,fn)=>Object.fromEntries(ids.map(id=>[id,fn(id)]));
function main(){
 for(let i=0;i<count;i++){records.push(run(i));if((i+1)%200===0)console.error('Simulated '+(i+1)+'/'+count);}
 const totalWins=wins(records),timeouts=records.filter(x=>x.cause==='超时'||x.steps>4000).length,charactersSummary=byId(characters,id=>{const subset=records.filter(x=>x.char===id);return{runs:subset.length,wins:wins(subset),clearRate:rate(wins(subset),subset.length)};});
 const cards=byId(v19Cards,id=>({offers:records.reduce((n,x)=>n+x.cardOffers.filter(v=>v===id).length,0),picks:records.reduce((n,x)=>n+x.cardPicks.filter(v=>v===id).length,0),runsWithCopy:records.filter(x=>x.cardCopies[id]>0).length,copies:records.reduce((n,x)=>n+x.cardCopies[id],0),plays:records.reduce((n,x)=>n+x.cardPlays.filter(v=>v===id).length,0)}));
 const events=byId(v19Events,id=>({visits:records.reduce((n,x)=>n+x.eventsSeen.filter(v=>v===id).length,0),choices:records.flatMap(x=>x.eventChoices).filter(x=>x.id===id).reduce((a,x)=>(a[x.choice]=(a[x.choice]||0)+1,a),{})}));
 const enemies=byId(v19Enemies,id=>({encounters:records.reduce((n,x)=>n+x.enemiesSeen.filter(v=>v===id).length,0),runs:records.filter(x=>x.enemiesSeen.includes(id)).length,mechanicTriggers:records.reduce((n,x)=>n+x.enemyMechanics.filter(v=>id==='returnhusk'?v.startsWith('返灰'):v.startsWith('监印')).length,0)}));
 const relics=byId(v19Relics,id=>({ownedRuns:records.filter(x=>x.relics.includes(id)).length,triggers:records.reduce((n,x)=>n+x.relicProcs.filter(v=>v===(id==='ashcompass'?'灰序罗针':'续芯棘轮')).length,0)}));
 const summary={version:E.VERSION,schema:E.SAVE_VERSION,balance:E.balance,baseline:{version:'18.0.0',runs:1200,wins:463,clearRate:38.58,timeouts:0},runs:count,wins:totalWins,clearRate:rate(totalWins,count),timeouts,seedSequence:'(i*7919+12345) >>> 0; characters[i%3]; archetypes[floor(i/3)%3]',policy:'固定种子、普通难度、v18继承的贪心路线/战斗/奖励策略、三种角色与流派均衡轮换；仅新增v19内容进入现有奖励和地图池。',counts:{cards:Object.keys(E.cards).length,relics:Object.keys(E.relics).length,events:E.events.length,discoverableEvents:E.events.filter(x=>!x.requiresFlag).length,enemies:Object.keys(E.enemies).length,characters:Object.keys(E.characters).length},characters:charactersSummary,meanTurns:mean(records,'turns'),meanBattles:mean(records,'battles'),newContent:{cards,events,enemies,relics},checks:{schema3:E.SAVE_VERSION===3,targetCounts:Object.keys(E.cards).length===173&&Object.keys(E.relics).length===71&&E.events.length===48&&Object.keys(E.enemies).length===46&&Object.keys(E.characters).length===3,clearRate25to45:rate(totalWins,count)>=25&&rate(totalWins,count)<=45,zeroTimeouts:timeouts===0}};
 summary.acceptancePass=Object.values(summary.checks).every(Boolean);
 const files=['js/core.js','js/data/cards.js','js/data/relics.js','js/data/events.js','js/data/enemies.js','js/cards.js','js/relics.js','js/combat.js','js/enemies.js','js/storage.js','tools/v19-depth-simulate.cjs','tests/harness.cjs','js/ai.js'];summary.sourceSha256=Object.fromEntries(files.map(file=>[file,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')]));
 const output=path.resolve(root,process.env.V19_DEPTH_BALANCE_REPORT||'reports/v19-depth-balance.json');fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify({summary,records},null,2)+'\n');console.log(JSON.stringify({acceptancePass:summary.acceptancePass,summary}));if(count===1200&&!summary.acceptancePass)process.exitCode=1;
}
try{main();}catch(error){const output=path.join(root,'reports/v19-depth-balance-error.json');fs.writeFileSync(output,JSON.stringify({pass:false,error:String(error.stack||error)},null,2)+'\n');console.error(String(error.stack||error));process.exitCode=1;}
