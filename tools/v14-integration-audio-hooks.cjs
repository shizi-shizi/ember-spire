"use strict";
const assert=require('node:assert/strict');
const {lab}=require('./v14-audio-lab.cjs');
lab('integration-hooks',async({open,report})=>{
 const page=await open();
 await page.mouse.click(16,16);await page.waitForFunction(()=>ES.audio.started);
 const checks=await page.evaluate(()=>{
  const E=ES,r=E.newRun('warden',140014,[],0),cues=[];
  E.UI.meta.tutorialSeen=true;r.tutorial={active:false};r.current={id:'audio-hook-check',type:'fight'};
  r.relics=['pulsebell','loopcinder','ashdial','cinderstamp'];E.startBattle(r,['loopauditor']);E.UI.run=r;E.UI.render();
  const original=E.audio.sfx;E.audio.sfx=(kind,options)=>{cues.push({kind,options});return true;};
  const tally=()=>Object.fromEntries([...new Set(cues.map(x=>x.kind))].map(k=>[k,cues.filter(x=>x.kind===k).length]));
  const marks=['pulsebell','loopcinder','ashdial','cinderstamp'].map(id=>({type:'status',target:'hero',n:E.relics[id].name}));
  r.battle.fx.push(...marks);E.UI.render();const first=tally(),queueConsumed=r.battle.fx.length===0;
  E.UI.render();const repeated=tally();
  E.startBattle(r,['loopauditor']);r.battle.fx.push(...marks.map(x=>({...x})));E.UI.render();const nextBattle=tally();
  const progress=[];
  for(const id of ['firstPulseReturn','tenPulseReturns','firstPulseLoop','firstFuelLoop']){
   const at=cues.length;E.UI.meta.codex.milestones.push(id);E.fx.afterRender(r);
   const after=cues.length;E.fx.afterRender(r);
   progress.push({id,kinds:cues.slice(at,after).map(x=>x.kind),repeated:cues.length-after});
  }
  const at=cues.length;E.UI.meta.codex.cards.push('pulseledger');E.fx.afterRender(r);
  const reveal=cues.slice(at).map(x=>x.kind);const after=cues.length;E.fx.afterRender(r);const revealRepeated=cues.length-after;
  const finalRun=E.newRun('warden',140015,[],0);finalRun.phase='lost';finalRun.stats.pulseReturns=1;finalRun.stats.pulseLoops=0;finalRun.stats.fuelledTurns=1;finalRun.relics=['cinderstamp'];finalRun.eventsSeen=['turningstitch'];
  E.UI.run=finalRun;const beforeSettlement=cues.length;E.UI.render();const settlement=cues.slice(beforeSettlement).map(x=>x.kind);
  const afterSettlement=cues.length;E.UI.render();const settlementRepeated=cues.length-afterSettlement;
  E.audio.sfx=original;
  return {first,repeated,nextBattle,queueConsumed,progress,reveal,revealRepeated,settlement,settlementRepeated,counts:{cards:Object.keys(E.cards).length,relics:Object.keys(E.relics).length,events:E.events.length,enemies:Object.keys(E.enemies).length},hooks:Object.fromEntries(['pulseMilestone','rekindleMilestone','contentReveal','pulseBell','loopCinder','ashDial'].map(k=>[k,E.audio.hooks[k]]))};
 });
 report.checks=checks;
 assert.deepEqual(checks.counts,{cards:143,relics:60,events:38,enemies:36});
 for(const kind of ['pulseBell','loopCinder','ashDial','relicTrigger']){assert.equal(checks.first[kind],1);assert.equal(checks.repeated[kind],1);assert.equal(checks.nextBattle[kind],2);}
 assert(checks.queueConsumed);
 for(const item of checks.progress){assert.deepEqual(item.kinds,[item.id==='firstFuelLoop'?'rekindleMilestone':'pulseMilestone']);assert.equal(item.repeated,0);}
 assert.deepEqual(checks.reveal,['contentReveal']);assert.equal(checks.revealRepeated,0);
 for(const k of ['pulseMilestone','rekindleMilestone','contentReveal'])assert.equal(checks.settlement.filter(x=>x===k).length,1);
 assert.equal(checks.settlementRepeated,0);
 assert(Object.entries(checks.hooks).every(([k,v])=>k===v));
 const failedBackend=await open(844,390,true);
 report.backendFailure=await failedBackend.evaluate(async()=>{window.AudioContext=undefined;window.webkitAudioContext=undefined;return {scenario:'audio API backend unavailable after page load',start:await ES.audio.start(),unknown:ES.audio.sfx('unregistered'),known:ES.audio.sfx('hit'),scene:ES.audio.scene('battle'),backend:ES.audio.backend};});
 assert.equal(report.backendFailure.start,false);assert.equal(report.backendFailure.unknown,false);assert.equal(report.backendFailure.known,false);assert.equal(report.backendFailure.backend,'silent');
 console.log(JSON.stringify(checks));
}).catch(e=>{console.error(e);process.exitCode=1;});
