'use strict';
const {lab}=require('./v19-audio-lab.cjs');
const assert=require('node:assert/strict');
lab('levels',async({open,report})=>{
 const p=await open();
 await p.mouse.click(16,16);await p.waitForFunction(()=>ES.audio.started);
 const result=await p.evaluate(async()=>{
   const rate=48000,defaultVolume=ES.audio.volume,dB=v=>20*Math.log10(Math.max(1e-9,v)),round=x=>+x.toFixed(4);
  const render=async opts=>{const buffer=await ES.audio._renderOffline(opts);if(typeof globalThis.gc==='function')globalThis.gc();return buffer;};
  const names=['menu','map','shop','event','battle','elite','boss','lowHP','victory','settlement','codex'];
  const cues=['hit','block','blockCrack','burn','poison','shieldBreak','death','uiClick','uiHover','uiSelect','uiCancel','uiError','fire','transmute','rekindle','relicTrigger','relicLoop','emberPulse','weeklyChallenge','ambientHearth','ambientWind','ambientBell','eliteAccent','bossAccent','pulseMilestone','rekindleMilestone','contentReveal','pulseBell','loopCinder','ashDial','combo','phaseShift','cardPlay','cardDraw','slash','turn','heal','reward','upgrade','ultimate','victory','defeat'];
  // Hann-windowed short-time power spectrum. Both channels are identical mono synthesis.
  function spectrum(data){
   const size=16384,half=size/2,power=new Float64Array(half),re=new Float64Array(size),im=new Float64Array(size);
   for(let base=-half;base<data.length;base+=half){
    im.fill(0);
    for(let i=0,j=0;i<size;i++){
     re[j]=(data[base+i]||0)*(.5-.5*Math.cos(i*Math.PI/half));
     let k=half;for(;k&&(j&k);k>>=1)j^=k;j^=k;
    }
    for(let n=2;n<=size;n*=2){
     const h=n/2;
     for(let j=0;j<h;j++){
      const x=Math.cos(-Math.PI*j/h),y=Math.sin(-Math.PI*j/h);
      for(let i=j;i<size;i+=n){
       const r=x*re[i+h]-y*im[i+h],v=x*im[i+h]+y*re[i+h];
       re[i+h]=re[i]-r;im[i+h]=im[i]-v;re[i]+=r;im[i]+=v;
      }
     }
    }
    for(let j=0;j<half;j++)power[j]+=re[j]*re[j]+im[j]*im[j];
   }
   let sum=0,sub=0,bass=0,upper=0,max=0,weighted=0;
   power.forEach((v,j)=>{
    const hz=j*rate/size;
    sum+=v;if(hz<80)sub+=v;if(hz<150)bass+=v;if(hz>=2000)upper+=v;
    if(v>power[max])max=j;weighted+=v*hz;
   });
   return {dominantHz:round(max*rate/size),centroidHz:round(weighted/sum),below80Pct:round(sub*100/sum),below150Pct:round(bass*100/sum),above2kPct:round(upper*100/sum)};
  }
  function levels(b,from=0,to=b.duration,spectral=false){
   const a=Math.round(from*rate),z=Math.round(to*rate);let ss=0,peak=0,clipped=0,start=z,end=-1;
   for(let ch=0;ch<b.numberOfChannels;ch++){
    const d=b.getChannelData(ch);
    for(let j=a;j<z;j++){
     const v=Math.abs(d[j]);ss+=v*v;peak=Math.max(peak,v);
     if(v>=1)clipped++;
     if(v>=.001){start=Math.min(j,start);end=Math.max(j,end);}
    }
   }
   if(!Number.isFinite(ss))throw Error('Invalid PCM');
   const rms=Math.sqrt(ss/((z-a)*b.numberOfChannels));
   return {peak:round(peak),peakDb:round(dB(peak)),rms:round(rms),rmsDb:round(dB(rms)),clipped,
    onsetMs:end<0?null:round(1000*start/rate-45),durationMs:round(1000*Math.max(0,end-start+1)/rate),
    ...(spectral?spectrum(b.getChannelData(0).subarray(a,z)):{})};
  }
  const states=[],sounds=[],transitions=[],stress=[],variation={},hitTiers=[],loopContinuity=[],roleMotifs=[],specialLayers=[],sceneMaxVolume=[];
  const cueHookProbe=(()=>{
   const original=ES.audio.sfx,cues=[];
   ES.audio.sfx=(kind,options)=>{cues.push({kind,options});return true;};
   const run={phase:'battle',char:'warden',relics:['embersieve','retortseal'],battle:{turn:4,embersieveTurn:4,fuelReturnTurn:4,fx:[]}};
   ES.UI.run=run;ES.audio.scene('battle');ES.audio.scene('battle');
   run.battle.fx.push({type:'status',target:'hero',n:'回收 1'});ES.audio.scene('battle');
   // A fresh battle may restart at the same turn number; its object identity
   // must reset turn-scoped relic de-duplication.
   run.battle={turn:4,embersieveTurn:4,fuelReturnTurn:4,fx:[]};
   ES.audio.scene('battle');
   run.battle.fx.push({type:'status',target:'hero',n:'余烬脉冲'});ES.audio.scene('battle');
   ES.UI.run={phase:'map',char:'warden',challenge:{type:'weekly'},relics:[]};
   ES.audio.scene('map');ES.audio.scene('map');
   ES.UI.run={phase:'battle',char:'warden',relics:['pulsebell','loopcinder','ashdial'],battle:{turn:2,fx:[{type:'status',target:'hero',n:'脉鸣铃'},{type:'status',target:'hero',n:'回环炭芯'},{type:'status',target:'hero',n:'灰脉刻盘'}]}};
   ES.audio.scene('battle');
   ES.UI.run={phase:'victory',char:'warden',settled:true,stats:{fuelledTurns:1,pulseLoops:1},eventsSeen:['pulsechoir'],relics:['pulsebell']};
   ES.audio.scene('victory');
   ES.audio.sfx=original;
   return cues;
  })();
  const uiPriorityProbe=(()=>{
   const click=ES.audio.sfx('uiClick'),select=ES.audio.sfx('uiSelect');
   const lowAfterSelect=ES.audio.sfx('uiClick'),cancelAfterSelect=ES.audio.sfx('uiCancel');
   const error=ES.audio.sfx('uiError'),duplicateError=ES.audio.sfx('uiError');
   const lowAfterError=ES.audio.sfx('uiClick');
   return {click,select,lowAfterSelect,cancelAfterSelect,error,duplicateError,lowAfterError};
  })();
  console.log('[v19-audio] cue semantics probe complete');
  for(const scene of names){
   const b=await render({scene,duration:18.1});
   states.push({scene,...levels(b,2.05,18.05,true),barRmsDb:Array.from({length:8},(_,i)=>levels(b,2.05+2*i,4.05+2*i).rmsDb)});
   const boundary=Math.round(16.045*rate),near=Math.round(.1*rate),samples=b.getChannelData(0),steps=[];
   for(let i=Math.max(1,boundary-near);i<Math.min(samples.length,boundary+near);i++)steps.push(Math.abs(samples[i]-samples[i-1]));
   const rmsWindows=Array.from({length:20},(_,i)=>levels(b,15.945+i*.01,15.955+i*.01).rmsDb);
   loopContinuity.push({scene,boundarySeconds:16.045,boundarySampleDelta:round(Math.abs(samples[boundary]-samples[boundary-1])),nearbyMaxSampleDelta:round(Math.max(...steps)),nearbyP99SampleDelta:round(steps.slice().sort((a,b)=>a-b)[Math.floor(steps.length*.99)]),rms10msDb:rmsWindows,minRms10msDb:round(Math.min(...rmsWindows))});
  }
  console.log('[v19-audio] scene RMS, spectrum and loop checks complete',states.length);
  for(const scene of names){
   const b=await render({scene,duration:18.1,volume:1});
   sceneMaxVolume.push({scene,...levels(b,2.05,18.05)});
  }
  console.log('[v19-audio] scene full-volume peaks complete',sceneMaxVolume.length);
  for(const character of ['warden','herbalist','lamplighter']){
   const b=await render({scene:'battle',character,duration:18.1});
   roleMotifs.push({character,...levels(b,2.05,18.05,true)});
   for(const scene of ['elite','boss']){
    const layer=await render({scene,character,duration:10.1});
    specialLayers.push({character,scene,...levels(layer,2.05,10.05,true)});
   }
  }
  console.log('[v19-audio] role and special layer spectra complete',specialLayers.length);
  // Every directed pair at a common position in the phrase. Compare the bar
  // before, the crossfade bar and the next complete bar, plus 1 s windows.
  for(const from of names)for(const to of names)if(from!==to){
   const b=await render({scene:from,events:[{scene:to,at:4}],duration:8.1});
   const windows=Array.from({length:6},(_,i)=>levels(b,2.05+i,3.05+i).rmsDb);
   const bars=[2,4,6].map(t=>levels(b,t+.05,t+2.05).rmsDb);
   transitions.push({from,to,bars,windows,peakDb:levels(b).peakDb,
    maxStepDb:round(Math.max(...windows.slice(1).map((x,i)=>Math.abs(x-windows[i]))))});
   if(transitions.length%10===0)console.log('[v19-audio] directed transitions complete',transitions.length);
  }
  for(const sfx of cues){
   const b=await render({sfx,duration:2.2}),full=levels(b);
   const stats=levels(b,(45+full.onsetMs)/1000,(45+full.onsetMs+full.durationMs)/1000,true);
   const max=levels(await render({sfx,volume:1,duration:2.2}));
   sounds.push({sfx,...stats,peakAtVolume1Db:max.peakDb});
   if(sounds.length%6===0)console.log('[v19-audio] cue spectra and peaks complete',sounds.length);
  }
  for(let tier=0;tier<4;tier++){
   const b=await render({sfx:'hit',tier,duration:1.1}),loud=await render({sfx:'hit',tier,volume:1,duration:1.1});
   hitTiers.push({tier,...levels(b,.045,.8,true),peakAtVolume1Db:levels(loud).peakDb});
  }
  const normalDynamics=levels(await render({scene:'boss',duration:18.1,reducedDynamics:false}),2.05,18.05);
  const limitedDynamics=levels(await render({scene:'boss',duration:18.1,reducedDynamics:true}),2.05,18.05);
  const dynamicsComparison={normal:{rmsDb:normalDynamics.rmsDb,peakDb:normalDynamics.peakDb,crestDb:round(normalDynamics.peakDb-normalDynamics.rmsDb)},reduced:{rmsDb:limitedDynamics.rmsDb,peakDb:limitedDynamics.peakDb,crestDb:round(limitedDynamics.peakDb-limitedDynamics.rmsDb)}};
  dynamicsComparison.crestReductionDb=round(dynamicsComparison.normal.crestDb-dynamicsComparison.reduced.crestDb);
  const boundedRecipe={tones:Array.from({length:12},(_,i)=>({hz:180+i*510,at:0,duration:.8,gain:.18,wave:'square',attack:.003,release:.025})),noises:Array.from({length:6},(_,i)=>({at:i*.005,duration:.7,gain:.12,filter:'bandpass',cutoff:1800+i*240}))};
  if(!ES.audio.registerSfx('boundedRegistryStress',boundedRecipe))throw Error('registry rejected bounded stress recipe');
  const boundedRegistryStress=levels(await render({sfx:'boundedRegistryStress',gain:1.15,volume:1,duration:1.2}),0,1.2,true);
  ES.audio.unregisterSfx('boundedRegistryStress');
  // Observe the first oscillator for each replay through the production scheduler.
  const original=AudioParam.prototype.setValueAtTime;
  const variationTargets=['emberPulse','relicLoop','weeklyChallenge','ambientHearth','ambientWind','ambientBell','eliteAccent','bossAccent','pulseMilestone','rekindleMilestone','contentReveal','pulseBell','loopCinder','ashDial','uiHover','uiSelect','uiCancel','uiError'];
  for(const sfx of variationTargets){
   const hz=[];
    AudioParam.prototype.setValueAtTime=function(v,t){
    const i=Math.floor(t-.045+1e-6);if(i>=0&&i<7&&v>20&&this.defaultValue===440&&hz[i]===undefined)hz[i]=round(v);
    return original.call(this,v,t);
   };
   try{await render({duration:7.1,events:Array.from({length:7},(_,at)=>({sfx,at}))});}
   finally{AudioParam.prototype.setValueAtTime=original;}
   variation[sfx]=hz;
   if(Object.keys(variation).length%6===0)console.log('[v19-audio] variation probes complete',Object.keys(variation).length);
  }
  const dense=['card','slash','hit','block','burn','poison','shieldBreak','death','ui','ultimate','emberPulse','relicLoop','weeklyChallenge','eliteAccent','bossAccent'];
  for(const [name,events] of [
   ['simultaneous',dense.map(sfx=>({sfx,at:.5,gain:1.15}))],
   ['rapid',Array.from({length:64},(_,i)=>({sfx:dense[i%dense.length],at:.1+i*.055}))],
   ['interrupt',names.concat(names.slice().reverse()).map((scene,i)=>({scene,at:.5+i*.22}))]
  ])stress.push({name,...levels(await render({scene:'boss',volume:1,events,duration:6}),0,6,true)});
  const silent=[];
  for(const opts of [{sfx:'missing'},{sfx:'hit',gain:0},{scene:'boss',volume:0,events:[{sfx:'death'}]}]){
   silent.push(levels(await render({...opts,duration:1})).peak);
  }
  const values=states.map(v=>v.rmsDb);
  const distinctNames=['emberPulse','relicLoop','relicTrigger','weeklyChallenge','ambientHearth','ambientWind','ambientBell','eliteAccent','bossAccent','pulseMilestone','rekindleMilestone','contentReveal','pulseBell','loopCinder','ashDial','transmute','rekindle','combo','blockCrack','phaseShift','uiHover','uiSelect','uiCancel','uiError'];
  const distinctCues=distinctNames.map(sfx=>sounds.find(x=>x.sfx===sfx));
  const audioHooks=['uiHover','uiSelect','uiCancel','uiError','emberPulse','relicLoop','relicTrigger','weeklyChallenge','ambientHearth','ambientWind','ambientBell','eliteAccent','bossAccent','pulseMilestone','rekindleMilestone','contentReveal','pulseBell','loopCinder','ashDial'];
  const hookCoverage=audioHooks.map(name=>({name,kind:ES.audio.hooks[name],registered:ES.audio.hooks[name]===name}));
  const landmarkScenes=['menu','map','shop','event','settlement','codex'],sceneSignatureCount=new Set(states.filter(x=>landmarkScenes.includes(x.scene)).map(x=>[x.dominantHz,x.centroidHz,x.below150Pct,x.above2kPct].join(':'))).size,specialLayerSignatureCount=new Set(specialLayers.map(x=>[x.dominantHz,x.centroidHz,x.below150Pct,x.above2kPct].join(':'))).size;
  const baseline={stateSpreadDb:1.448,maxTransitionStepDb:2.1179};
  const sceneThemeContour=ES.audio.sceneThemeContour;
  return {version:'v19',rate,channels:2,volume:defaultVolume,units:'dBFS, stereo sample peak and RMS. Default volume .64. State window 2.05–18.05 s. SFX duration and RMS between first and last samples >= -60 dBFS. Onset relative to scheduled source. Hann FFT 16384, 50% overlap, power percentages. Loop continuity checks 10 ms RMS windows at the 16.045 s phrase boundary.',
   baseline,sceneCount:states.length,transitionCount:transitions.length,cueCount:sounds.length,themeAnchor:'sharedMotif+sceneThemeContour',sharedMotifPresent:Array.isArray(ES.audio.themeMotif?.notes)&&ES.audio.themeMotif.notes.length===4,sceneThemeContour,sceneThemeContourPresent:Array.isArray(sceneThemeContour)&& sceneThemeContour.join(',')==='12,19,24,19',uiCueSemantics:ES.audio.uiCueSemantics,
   cueHookProbe,uiPriorityProbe,hookCoverage,states,sceneMaxVolume,sceneSignatureCount,specialLayerSignatureCount,sounds,roleMotifs,specialLayers,distinctCues,hitTiers,loopContinuity,dynamicsComparison,boundedRegistryStress,variationHz:variation,transitions,stress,silentPeaks:silent,
   stateSpreadDb:round(Math.max(...values)-Math.min(...values)),maxTransitionStepDb:Math.max(...transitions.map(x=>x.maxStepDb))};
 });
 Object.assign(report,result);
 console.log(JSON.stringify({scenes:result.sceneCount,transitions:result.transitionCount,cues:result.cueCount}));
 console.log('spread',result.stateSpreadDb,'max 1s step',result.maxTransitionStepDb);
 assert(result.sceneCount===11&&result.transitionCount===110&&result.cueCount===42);
 assert(result.stateSpreadDb<=result.baseline.stateSpreadDb&&result.maxTransitionStepDb<=result.baseline.maxTransitionStepDb);
 assert(result.volume===.64&&result.sceneSignatureCount===6);
 assert(result.states.every(s=>s.rmsDb>=-23&&s.rmsDb<=-1&&s.peakDb<=-1)&&result.sceneMaxVolume.every(s=>s.rmsDb<=-1&&s.peakDb<=-1));
 assert(result.transitions.every(t=>t.peakDb<=-1));
 assert(result.sounds.every(s=>s.durationMs>18&&s.durationMs<2100&&s.peakAtVolume1Db<=-1&&s.rmsDb>=-36&&s.rmsDb<=-1&&s.onsetMs<16));
 assert([...result.states,...result.sounds,...result.stress].every(s=>s.below80Pct<1&&s.peakDb<=-1&&!s.clipped));
 assert(result.hitTiers.length===4&&new Set(result.hitTiers.map(x=>x.centroidHz)).size===4&&result.hitTiers.every(x=>x.peakAtVolume1Db<=-1&&x.peakDb<=-1&&x.below80Pct<1&&!x.clipped));
 assert(result.loopContinuity.every(x=>x.minRms10msDb>-30&&x.nearbyMaxSampleDelta<.6));
 assert(result.dynamicsComparison.crestReductionDb>.5&&result.dynamicsComparison.reduced.peakDb<=-1);
 assert(result.boundedRegistryStress.peakDb<=-1&&result.boundedRegistryStress.below80Pct<1&&!result.boundedRegistryStress.clipped);
 assert(Object.values(result.variationHz).every(row=>row.length===7&&new Set(row).size===7));
 assert(result.silentPeaks.every(v=>v===0));
  assert(result.roleMotifs.length===3&&new Set(result.roleMotifs.map(x=>x.centroidHz)).size===3);
  assert(result.specialLayers.length===6&&result.specialLayerSignatureCount===6&&result.specialLayers.every(x=>x.rmsDb>=-23&&x.peakDb<=-1));
  assert(result.distinctCues.length===24&&result.distinctCues.every(x=>x&&x.peakAtVolume1Db<=-1&&x.peakDb<=-1&&x.durationMs>18));
  assert(new Set(result.distinctCues.map(x=>[x.centroidHz,x.above2kPct,x.below150Pct,x.durationMs].join(':'))).size===result.distinctCues.length);
  assert(result.hookCoverage.every(x=>x.registered));
  assert(result.sharedMotifPresent&&result.sceneThemeContourPresent&&result.uiCueSemantics.uiSelect.priority>result.uiCueSemantics.uiClick.priority&&result.uiCueSemantics.uiError.priority>result.uiCueSemantics.uiSelect.priority&&result.uiCueSemantics.uiError.family==='ui-error');
  assert.deepEqual(result.uiPriorityProbe,{click:true,select:true,lowAfterSelect:false,cancelAfterSelect:false,error:true,duplicateError:false,lowAfterError:false});
  assert.deepEqual(result.cueHookProbe.map(x=>x.kind),['relicLoop','relicTrigger','relicLoop','relicLoop','relicTrigger','emberPulse','weeklyChallenge','pulseBell','loopCinder','ashDial','pulseMilestone','rekindleMilestone','contentReveal']);
}).catch(e=>{console.error(e);process.exitCode=1;});
