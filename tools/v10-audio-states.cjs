'use strict';
const {lab}=require('./v10-audio-lab.cjs');
const assert=require('node:assert/strict');
lab('states',async({open,report})=>{
 const p=await open(844,390),beforeUnlock=await p.evaluate(()=>ES.audio.started);
 assert.equal(beforeUnlock,false);
 await p.evaluate(()=>{window.__unlock=[];for(const name of ['ember-audio-unlocked','ember-audio-ready'])window.addEventListener(name,e=>window.__unlock.push({name,detail:e.detail}));});
 await p.mouse.click(16,16);
 await p.waitForFunction(()=>ES.audio.started);
 const unlock=await p.evaluate(()=>window.__unlock);assert(unlock.some(x=>x.name==='ember-audio-unlocked'&&x.detail.ok)&&unlock.some(x=>x.name==='ember-audio-ready'));
 const initial=await p.evaluate(()=>ES.audio.currentScene);
 assert.equal(initial,'menu');report.states=[{phase:'menu',scene:initial}];report.firstTouchUnlock=unlock;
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
 const registry=await p.evaluate(async()=>{
  const recipe={tones:[{hz:640,at:0,duration:.14,gain:.11,wave:'triangle',attack:.01,release:.1}],noises:[{at:.02,duration:.06,gain:.025,filter:'bandpass',cutoff:1900}]};
  const accepted=ES.audio.registerSfx('futureAshPulse',recipe),reserved=ES.audio.registerSfx('hit',recipe),invalid=ES.audio.registerSfx('bad name',recipe);
  const rendered=await ES.audio._renderOffline({sfx:'futureAshPulse',duration:.8,volume:.78});let peak=0;for(let ch=0;ch<rendered.numberOfChannels;ch++)for(const v of rendered.getChannelData(ch))peak=Math.max(peak,Math.abs(v));
  const removed=ES.audio.unregisterSfx('futureAshPulse'),after=await ES.audio._renderOffline({sfx:'futureAshPulse',duration:.8,volume:.78});let unknownPeak=0;for(let ch=0;ch<after.numberOfChannels;ch++)for(const v of after.getChannelData(ch))unknownPeak=Math.max(unknownPeak,Math.abs(v));
  return{accepted,reserved,invalid,peak,removed,unknownPeak,registered:ES.audio.registeredSfx};
 });
 assert(registry.accepted&&!registry.reserved&&!registry.invalid&&registry.peak>0&&registry.removed&&registry.unknownPeak===0);report.registry=registry;
 await p.evaluate(()=>{ES.audio.setVolume(.42);ES.audio.setReducedDynamics(true);});
 const persisted=await p.evaluate(()=>JSON.parse(localStorage.getItem('emberspire.settings')));
 assert.equal(persisted.volume,.42);assert.equal(persisted.muted,false);assert.equal(persisted.reducedDynamics,true);
 const muted=await p.evaluate(()=>{ES.audio.muted=true;return{muted:ES.audio.muted,sfx:ES.audio.sfx('hit',{tier:2}),gains:Object.values(ES.audio.layers)};});
 assert(muted.muted);assert.equal(muted.sfx,false);await p.waitForTimeout(100);
 const stopped=await p.evaluate(()=>({active:Object.keys(ES.audio.layers).length,scene:ES.audio.currentScene}));
 assert.equal(stopped.active,0);
 await p.reload();await p.waitForFunction(()=>ES.audio&&ES.UI);const settings=await p.evaluate(()=>({volume:ES.audio.volume,muted:ES.audio.muted,reducedDynamics:ES.audio.reducedDynamics,scene:ES.audio.currentScene}));
 assert(Math.abs(settings.volume-.42)<.001&&settings.muted&&settings.reducedDynamics);report.persistence={persisted,settings};
 await p.mouse.click(16,16);await p.waitForFunction(()=>ES.audio.started);
 const unmuted=await p.evaluate(()=>{ES.audio.muted=false;return ES.audio.muted;});assert.equal(unmuted,false);
 await p.waitForFunction(()=>ES.audio.currentScene==='menu'&&Object.values(ES.audio.layers).some(x=>x>.02),null,{timeout:3000});
 report.mapUsesSeparateScore=true;report.mutedMixStopped=stopped.active===0;
 await p.addInitScript(()=>{if(window.name.startsWith('v10-audio-save:')){localStorage.setItem('emberspire.run',decodeURIComponent(window.name.slice(15)));window.name='';}});
 const legacy=[];
 for(const version of [1,2]){
  const raw=await p.evaluate(version=>{
   const r=ES.newRun('warden',790700+version,[],0);r.saveVersion=version;r.version=version;
   if(version===1)for(const key of ['challenge','eventsSeen','removals','deathCause','difficulty','unlocks'])delete r[key];
   return JSON.stringify(r);
  },version);
  await p.evaluate(raw=>{window.name='v10-audio-save:'+encodeURIComponent(raw);},raw);
  await p.reload();await p.waitForFunction(()=>ES.audio&&ES.UI);
  const loaded=await p.evaluate(()=>({version:ES.UI.run&&ES.UI.run.saveVersion,seed:ES.UI.run&&ES.UI.run.seed,phase:ES.UI.run&&ES.UI.run.phase,valid:!!ES.UI.run&&ES.validSave(ES.UI.run)}));
  legacy.push({sourceVersion:version,loaded,sourceBytes:raw.length});
  assert(loaded.valid&&loaded.version===3&&loaded.seed===790700+version&&loaded.phase==='map',JSON.stringify(loaded));
 }
 report.legacyArchives=legacy;
}).catch(e=>{console.error(e);process.exitCode=1;});
