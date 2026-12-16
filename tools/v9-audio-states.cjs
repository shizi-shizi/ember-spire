'use strict';
const {lab}=require('./v9-audio-lab.cjs');
const assert=require('node:assert/strict');
lab('states',async({open,report})=>{
 const p=await open(844,390);await p.mouse.click(16,16);
 await p.waitForFunction(()=>ES.audio.started);
 const initial=await p.evaluate(()=>ES.audio.currentScene);
 assert.equal(initial,'menu');report.states=[{phase:'menu',scene:initial}];
 await p.evaluate(()=>{
  const E=ES,r=E.newRun('warden',790621,[],0);
  E.UI.meta.tutorialSeen=true;r.tutorial={active:false};r.current={id:'state-proof',type:'fight'};
  E.UI.run=r;E.UI.render();
 });
 const run=await p.evaluate(()=>ES.UI.run.seed);
 async function check(phase,expected,setup){
  await p.evaluate(({phase,setup})=>{
   const E=ES,r=E.UI.run;
   if(setup==='battle'){
    r.current.type='fight';E.startBattle(r,['bat','sentry']);
   }else if(setup==='elite'||setup==='boss'){
    r.current.type=setup;E.startBattle(r,[setup==='boss'?'kiln':'sentry']);
   }else if(setup==='reward'){
    r.current.type='fight';E.rewards(r);
   }else if(setup==='map')r.phase='map';
   else if(setup==='won')r.phase='won';
   else if(setup==='title')E.UI.menu();
   else if(setup==='low')r.hp=Math.floor(r.maxHp*.24);
   else if(setup==='healthy')r.hp=Math.ceil(r.maxHp*.8);
   if(setup!=='title')E.UI.render();
  },{phase,setup});
  await p.waitForFunction(expected=>ES.audio.currentScene===expected,expected);
  await p.waitForTimeout(80);
  const row=await p.evaluate(({phase,expected})=>({
   phase,scene:ES.audio.currentScene,
   sceneMatches:ES.audio.currentScene===expected,
   gains:Object.entries(ES.audio.layers).map(([layer,gain])=>[layer,+gain.toFixed(4)]),
   sharedTransport:ES.audio.layers&&Object.keys(ES.audio.layers).length===8,
   mute:ES.audio.muted,volume:ES.audio.volume,
   saveVersion:ES.UI.run.saveVersion
  }),{phase,expected});
  assert(row.sceneMatches&&row.sharedTransport&&row.gains.some(([,v])=>v>0),'No active BGM stem '+JSON.stringify(row));
  assert.equal(row.saveVersion,3);report.states.push(row);
 }
 await check('map','map','map');
 await check('fight','battle','battle');
 await check('elite','elite','elite');
 await check('elite low health','lowHP','low');
 await check('elite recovered','elite','healthy');
 await check('boss','boss','boss');
 await check('boss low health','lowHP','low');
 await check('boss recovered','boss','healthy');
 await check('reward','victory','reward');
 await check('victory result','victory','won');
 // Leave boss in the future event queue and interrupt the live mix rapidly.
 await check('rapid interrupt to map','map','map');
 await check('rapid interrupt to menu','menu','title');
 await p.evaluate(()=>ES.audio.setVolume(.42));
 const persisted=await p.evaluate(()=>JSON.parse(localStorage.getItem('emberspire.settings')));
 assert.equal(persisted.volume,.42);assert.equal(persisted.muted,false);
 const muted=await p.evaluate(()=>{ES.audio.muted=true;return{muted:ES.audio.muted,gains:Object.values(ES.audio.layers)};});
 assert(muted.muted);await p.waitForTimeout(100);
 const stopped=await p.evaluate(()=>({active:Object.keys(ES.audio.layers).length,scene:ES.audio.currentScene}));
 assert.equal(stopped.active,0);
 const unmuted=await p.evaluate(()=>{ES.audio.muted=false;return ES.audio.muted;});assert.equal(unmuted,false);
 await p.waitForFunction(()=>ES.audio.currentScene==='menu'&&Object.values(ES.audio.layers).some(x=>x>.02),null,{timeout:3000});
 await p.reload();await p.waitForFunction(()=>ES.audio&&ES.UI);const settings=await p.evaluate(()=>({volume:ES.audio.volume,muted:ES.audio.muted,scene:ES.audio.currentScene}));
 assert(Math.abs(settings.volume-.42)<.001&&!settings.muted);report.persistence={persisted,settings};
 report.mapUsesSeparateScore=true;report.mutedMixStopped=stopped.active===0;
}).catch(e=>{console.error(e);process.exitCode=1;});
