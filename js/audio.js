(function(E){
 'use strict';

 const stored=E.store.get('settings',{}),saved=stored&&typeof stored==='object'?stored:{};
 // The default leaves headroom for small phone speakers while preserving the synthesized mid band.
 let muted=!!saved.muted,volume=clamp(Number.isFinite(Number(saved.volume))?Number(saved.volume):.64,0,1),reducedDynamics=!!saved.reducedDynamics;
 let requestedScene='menu',requestedCharacter='warden',started=false,starting=null,ctx=null,master=null,musicBus=null,sfxBus=null,dynamicsCompressor=null;
 let sceneQueued=false,activeTrack=null,unlockNotified=false,duckTimer=0,duckLevel=1;
 const unlockListeners=[];
 const sourcesByContext=new WeakMap();
 const seenFxAudioSignals=new WeakSet();
 const seenRelicTurns=new WeakMap(),seenWeeklyRuns=new WeakSet();
 const emittedProgressRuns=new WeakSet();
 const metaAudioSnapshot=(()=>{
  const raw=E.store&&typeof E.store.get==='function'?E.store.get('meta',{}):{};
  const c=raw&&raw.codex&&typeof raw.codex==='object'?raw.codex:{};
  return {milestones:new Set(Array.isArray(c.milestones)?c.milestones:[]),cards:new Set(Array.isArray(c.cards)?c.cards:[]),relics:new Set(Array.isArray(c.relics)?c.relics:[]),events:new Set(Array.isArray(c.events)?c.events:[]),enemies:new Set(Array.isArray(c.enemies)?c.enemies:[])};
 })();
 // One 120 BPM transport keeps the eleven mixes in phase. The scene decorations
 // share the same contour; their rhythm, timbre and register carry the setting.
 const BAR=2,FADE=1.36,MUSIC_GAIN=1.4,SFX_GAIN=2.7;
 const stems=['hearth','flute','lute','drums','strings','horn','pulse','chimes','motif','eliteLayer','bossLayer','ambient','roleLayer'];
 const scenes={
  menu:   [1,   1,   .12, 0,   0,   0,   0,  .12, .48, 0,   0,   .48, .1],
  map:    [.98, .46, 1,   .12, 0,   0,   0,  .22, .42, 0,   0,   .52, .12],
  shop:   [.94, .62, 1.18,.06, 0,   .08, 0,  .58, .7,  0,   0,   .64, .14],
  event:  [.9,  .58, .42, 0,   .48, .18, 0,  .5,  .78, 0,   0,   .72, .13],
  battle: [.91, .18, .58, .92, .62, 0,   0,  0,   .52, 0,   0,   .54, .12],
  elite:  [.84, .36, .25, 1,   1,   .34, 0,  0,   .58, .72, 0,   .52, .15],
  boss:   [.8,  0,   0,   1,   .76, 1,   0,  .12, .66, 0,   .84, .5,  .14],
  lowHP:  [.93, .28, 0,   .18, .42, .16, 1,  0,   .62, .2,  .28, .55, .15],
  victory:[.95, .48, .36, 0,   0,   .18, 0,  1,   .5,  0,   0,   .44, .12],
  settlement:[.84, .62, .42, 0, .25, .3,  0,  1,   .76, 0,   0,   .56, .13],
  // Codex used to be the quiet outlier. Raise its hearth/paper bed so the
  // scene family remains audible without changing the semantic cue layer.
  codex: [.82, .39, .48, 0,  .44, .12,  0,  .88, .64, 0,   0,   .84, .18]
 };
 const characterMotifs={
  warden:{root:50,pattern:[[0,7,10,7],[0,5,7,3],[3,7,12,10],[0,7,10,12]],steps:[0,2,4,6],wave:'triangle',filter:1180,detune:-3,gain:.12},
  herbalist:{root:69,pattern:[[0,2,5,9],[2,5,9,12],[0,4,7,11],[2,5,12,9]],steps:[0,1.5,4,6],wave:'sine',filter:2500,detune:2,gain:.105},
  lamplighter:{root:57,pattern:[[0,5,7,12],[0,7,12,5],[2,7,9,14],[0,5,12,7]],steps:[0,1,4.5,7],wave:'square',filter:1750,detune:5,gain:.1}
 };
 const characterLayers={
  warden:{root:50,pattern:[[0,7,12,7],[0,5,10,5],[3,7,12,7],[0,7,10,12]],steps:[0,1.5,4,6.5],wave:'sawtooth',filter:920,detune:-8,gain:.034},
  herbalist:{root:69,pattern:[[0,5,9,12],[2,7,11,14],[0,4,9,12],[2,5,9,16]],steps:[.5,2,3.5,6],wave:'sine',filter:3100,detune:3,gain:.031},
  lamplighter:{root:57,pattern:[[0,7,12,19],[0,5,12,17],[2,7,14,19],[0,7,12,16]],steps:[0,2.5,4.5,6.5],wave:'triangle',filter:1420,detune:7,gain:.036}
 };
 const characterNames=new Set(Object.keys(characterMotifs));
 const ambientKinds={menu:'hearth-bell',map:'wind-bell',shop:'coin-hearth',event:'whisper-wind',battle:'hearth-wind',elite:'wind-metal',boss:'deep-wind',lowHP:'wind-pulse',victory:'hearth-bell',settlement:'dawn-bell',codex:'paper-bell'};
 const sceneThemeContour=Object.freeze([12,19,24,19]);
 const sceneMotifs={
  menu:{steps:[0,2,5,7],notes:sceneThemeContour,wave:'sine',gain:.023},
  map:{steps:[0,1.5,4.5,6.5],notes:sceneThemeContour,wave:'triangle',gain:.026},
  shop:{steps:[0,.75,3.5,6],notes:sceneThemeContour,wave:'sine',gain:.031},
  event:{steps:[0,3,4,7],notes:sceneThemeContour,wave:'triangle',gain:.026},
  victory:{steps:[0,2,4,7],notes:sceneThemeContour,wave:'sine',gain:.03},
  settlement:{steps:[0,1.5,4,6,7],notes:[...sceneThemeContour,12],wave:'sine',gain:.031},
  codex:{steps:[0,2.5,3.5,7],notes:sceneThemeContour,wave:'sine',gain:.029}
 };
 const sharedMotif={steps:[0,2,4,6],notes:[0,7,12,7],wave:'triangle',gain:.0085};
 const combatIntensity={battle:1,lowHP:1.07,elite:1.16,boss:1.26};
 const sceneTrimDb={menu:-.2,map:.1,shop:-.55,event:.2,battle:.5,elite:.4,boss:-.1,lowHP:.05,victory:-.1,settlement:-.4,codex:.45};
 const combatStemIndices=[3,4,5,6,9,10];
 function sceneMix(name){
  const mix=scenes[name].slice(),intensity=combatIntensity[name]||1;
  if(intensity!==1)for(const index of combatStemIndices)mix[index]*=intensity;
  const trim=Math.pow(10,sceneTrimDb[name]/20);
  for(let i=0;i<mix.length;i++)mix[i]*=trim;
  return mix;
 }
 const normalizeScene=name=>name==='low-HP'||name==='low-hp'?'lowHP':
  name==='archive'||name==='collection'||name==='glossary'?'codex':
  name==='combat'?'battle':name==='store'?'shop':name==='settle'||name==='result'?'settlement':
  Object.prototype.hasOwnProperty.call(scenes,name)?name:'battle';
 function resolveScene(name){
  const base=normalizeScene(name),run=E.UI&&E.UI.run,phase=run&&run.phase;
  if(base!=='codex'&&document.querySelector('#overlay .modal .glossary-list,#overlay .modal .folio-back'))return 'codex';
  // Existing UI/FX callers pass map/victory/menu for these phases. Resolve the
  // more specific mix from the live run without requiring a cross-lane edit.
  if(base==='map'){
   if(phase==='shop')return 'shop';
   if(phase==='event'||phase==='chest'||phase==='rest')return 'event';
  }
  if((base==='menu'||base==='victory')&&phase==='interlude')return 'settlement';
  if(base==='victory'&&(phase==='reward'||phase==='won'))return 'settlement';
  return base;
 }
 const normalizeCharacter=name=>characterNames.has(name)?name:'warden';
 function currentCharacter(){
  const run=E.UI&&E.UI.run;
  return normalizeCharacter(run&&run.char||requestedCharacter);
 }
 const semitone=m=>440*Math.pow(2,(m-69)/12);
 function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
 function safeTime(c,t,end){return Number.isFinite(t)&&t>=0&&(!Number.isFinite(end)||t<end);}
 function rememberSource(c,node,track){
  if(track&&track.sources)track.sources.add(node);
  if(!sourcesByContext.has(c))sourcesByContext.set(c,new Set());
  sourcesByContext.get(c).add(node);
  node.onended=()=>{const set=sourcesByContext.get(c);if(set)set.delete(node);if(track&&track.sources)track.sources.delete(node);try{node.disconnect();}catch(e){}};
  return node;
 }
 function voice(c,out,at,duration,opts,track,end){
  opts=opts||{};if(!safeTime(c,at,end))return;
  const attack=Math.max(.003,opts.attack||.012),release=Math.max(.025,opts.release||.12),decay=Math.max(.01,opts.decay||.09);
  const peak=Math.max(.0001,opts.gain||.1),sustain=clamp(opts.sustain===undefined?.38:opts.sustain,.03,1);
  const osc=c.createOscillator(),env=c.createGain(),filter=opts.filter?c.createBiquadFilter():null;
  if(activeCueCapture)activeCueCapture.push({gain:env.gain,source:osc});
  osc.type=opts.type||'triangle';osc.frequency.setValueAtTime(Math.max(20,opts.freq||440),at);
  if(opts.endFreq)osc.frequency.exponentialRampToValueAtTime(Math.max(20,opts.endFreq),at+Math.max(.01,duration));
  if(opts.detune)osc.detune.setValueAtTime(opts.detune,at);
  if(filter){filter.type=opts.filterType||'lowpass';filter.frequency.setValueAtTime(opts.cutoff||2400,at);if(opts.cutoffEnd)filter.frequency.exponentialRampToValueAtTime(Math.max(80,opts.cutoffEnd),at+Math.max(.01,duration));filter.Q.value=opts.q||.7;}
  env.gain.setValueAtTime(.0001,at);env.gain.linearRampToValueAtTime(peak,at+attack);
  env.gain.exponentialRampToValueAtTime(Math.max(.0001,peak*sustain),at+attack+decay);
  env.gain.setValueAtTime(Math.max(.0001,peak*sustain),at+duration);
  env.gain.exponentialRampToValueAtTime(.0001,at+duration+release);
  osc.connect(filter||env);if(filter)filter.connect(env);env.connect(out);
  rememberSource(c,osc,track);osc.start(at);osc.stop(at+duration+release+.025);
  return osc;
 }
 function noiseBuffer(c){
  let b=noiseBuffers.get(c);if(b)return b;
  b=c.createBuffer(1,Math.floor(c.sampleRate*.55),c.sampleRate);const d=b.getChannelData(0);let seed=0x51f15e;
  for(let i=0;i<d.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;d[i]=(seed/2147483648)-1;}
  noiseBuffers.set(c,b);return b;
 }
 const noiseBuffers=new WeakMap();
 function noise(c,out,at,duration,peak,filterType,cutoff,track,end){
  if(!safeTime(c,at,end))return;
  const src=c.createBufferSource(),filter=c.createBiquadFilter(),env=c.createGain();
  if(activeCueCapture)activeCueCapture.push({gain:env.gain,source:src});
  src.buffer=noiseBuffer(c);filter.type=filterType||'highpass';filter.frequency.setValueAtTime(cutoff||1600,at);filter.Q.value=.65;
  env.gain.setValueAtTime(.0001,at);env.gain.linearRampToValueAtTime(Math.max(.0001,peak),at+.006);
  env.gain.exponentialRampToValueAtTime(.0001,at+duration);
  src.connect(filter);filter.connect(env);env.connect(out);rememberSource(c,src,track);src.start(at);src.stop(at+duration+.015);return src;
 }
 function outputChain(c,level,reduce){
  const gain=c.createGain(),hp=c.createBiquadFilter(),comp=c.createDynamicsCompressor(),ceiling=c.createWaveShaper();
  gain.gain.value=level;
  hp.type='highpass';hp.frequency.value=100;hp.Q.value=-3; // Q in dB for Web Audio highpass
  comp.threshold.value=reduce?-22:-9;comp.knee.value=reduce?18:5;comp.ratio.value=reduce?9:7;comp.attack.value=reduce?.006:.003;comp.release.value=reduce?.24:.16;
  // Unity through +/-0.6, soft knee above it, including simultaneous full-volume cues.
  ceiling.curve=Float32Array.from({length:2049},(_,i)=>{
   const x=i/1024-1,a=Math.abs(x);
   return a<=.6?x:Math.sign(x)*(.6+.34*Math.tanh((a-.6)/.34));
  });
  gain.connect(hp);hp.connect(comp);comp.connect(ceiling);ceiling.connect(c.destination);return {gain,compressor:comp};
 }
 function buses(c,level,reduce=reducedDynamics){
  const chain=outputChain(c,level,reduce),out=chain.gain,music=c.createGain(),fx=c.createGain();
  music.gain.value=MUSIC_GAIN;fx.gain.value=SFX_GAIN;music.connect(out);fx.connect(out);
  return {out,music,fx,compressor:chain.compressor};
 }
 function scheduleBar(c,track,bar,at,end){
  // D minor, two four-bar phrases. The response ends on A major.
  const i=bar%8,root=[50,46,53,48,50,46,55,45][i],third=[3,4,4,4,3,4,3,4][i];
  const chord=[0,third,7,12,12+third,19],t=step=>at+step*.25;
  const note=(stem,step,interval,length,gain,params={})=>voice(c,track.nodes[stem],t(step),length,
   {freq:semitone(root+interval),gain,...params},track,end);
  const breath=(stem,step,duration,gain,hz)=>noise(c,track.nodes[stem],t(step),duration,gain,'bandpass',hz,track,end);
  // Sustained open fifth, bass and a moving inner third carry energy through a fade.
  [0,7,12+third,24].forEach((p,j)=>note('hearth',0,p,1.99,[.086,.047,.051,.028][j],
   {type:j===2?'triangle':'sine',attack:.084,decay:.22,sustain:.86,release:.26,detune:j*1.8}));
  const phrase=[[5,4,3],[4,3,2],[3,2,4],[4,3,2],[5,4,5],[4,5,3],[3,4,2],[4,2,3]][i];
  [0,3,5].forEach((step,j)=>note('flute',step,chord[phrase[j]]+12,j===1?.39:.61,.077,
   {attack:.064,decay:.16,sustain:.62,release:.25,filter:true,cutoff:1950,cutoffEnd:1120,detune:-5}));
  [3,4,5,4,2,3,4,5].forEach((degree,j)=>note('lute',j,chord[degree]+12,.18,j%4?.069:.097,
   {attack:.005,decay:.13,sustain:.19,release:.24,filter:true,cutoff:3500,cutoffEnd:1100}));
  for(const step of [0,4]){
   note('drums',step,0,.16,.17,{type:'sine',freq:206,endFreq:103,attack:.004,decay:.118,sustain:.07,release:.074});
   breath('drums',step+2,.15,.085,1750);
   breath('drums',step+1,.06,.03,5800);breath('drums',step+3,.07,.048,4700);
   // A short answering heartbeat 175 ms behind each primary beat.
   for(const j of [0,1])note('pulse',step+j*.7,0,.15,j?.115:.18,
    {type:'sine',freq:j?179:218,endFreq:116,attack:.012,decay:.103,sustain:.14,release:.085});
  }
  [0,2,3,5,6,7].forEach((step,j)=>note('strings',step,[7,12,12+third,7,19,12][j],.17,j%3?.065:.094,
   {type:'sawtooth',attack:.018,decay:.1,sustain:.38,release:.08,filter:true,cutoff:1680,cutoffEnd:530,detune:-6}));
  [0,3,4].forEach((step,j)=>note('horn',step,[12,19,12+third][j],j===1?.22:.69,.088,
   {type:'sawtooth',attack:.07,decay:.12,sustain:.64,release:.18,filter:true,cutoff:780,cutoffEnd:1480,detune:7}));
  [0,1,2,4,6].forEach((step,j)=>{
   const p=[12,12+third,19,24,31][j];
   note('chimes',step,p+12,.34,.076,{type:'sine',attack:.008,decay:.22,sustain:.29,release:.53});
   note('chimes',step,p+24,.16,.029,{type:'sine',attack:.006,decay:.095,sustain:.13,release:.22,detune:7});
  });
  const motif=characterMotifs[track.character]||characterMotifs.warden,motifPhrase=motif.pattern[i%motif.pattern.length];
  motifPhrase.forEach((interval,j)=>note('motif',motif.steps[j],interval+motif.root-root,.28,motif.gain*(j===3?.82:1),{type:motif.wave,attack:.018,decay:.12,sustain:.34,release:.18,filter:true,cutoff:motif.filter,cutoffEnd:Math.max(520,motif.filter*.62),detune:motif.detune}));
  const role=characterLayers[track.character]||characterLayers.warden,rolePhrase=role.pattern[i%role.pattern.length];
  rolePhrase.forEach((interval,j)=>note('roleLayer',role.steps[j]+(i%2?.12:0),interval+role.root-root,.34,role.gain*(j===0?.92:1),{type:role.wave,attack:.028,decay:.13,sustain:.26,release:.2,filter:true,cutoff:role.filter,cutoffEnd:Math.max(480,role.filter*.58),detune:role.detune}));
  // Every scene carries the same four-note EMBER SPIRE anchor; scene-specific
  // motifs decorate it instead of replacing it during a transition.
  sharedMotif.notes.forEach((interval,j)=>note('motif',sharedMotif.steps[j],interval,.2,sharedMotif.gain,{type:sharedMotif.wave,attack:.012,decay:.1,sustain:.12,release:.16,filter:true,cutoff:2100,cutoffEnd:1180}));
  const sceneTune=sceneMotifs[track.name];
  if(sceneTune)sceneTune.notes.forEach((interval,j)=>note('chimes',sceneTune.steps[j],interval,.24,sceneTune.gain,{type:sceneTune.wave,attack:.012,decay:.14,sustain:.11,release:.2,filter:true,cutoff:2300,cutoffEnd:1280}));
  if(track.name==='elite'){
   const intensity=combatIntensity.elite;
   [0,3,6].forEach((step,j)=>note('eliteLayer',step,[0,7,12][j],.38,.024*intensity,{type:'sawtooth',attack:.025,decay:.16,sustain:.3,release:.2,filter:true,cutoff:980,cutoffEnd:420,detune:-11}));
   breath('eliteLayer',1.5,.18,.025*intensity,980);breath('eliteLayer',5.5,.18,.025*intensity,1260);
   [1.5,5].forEach((step,j)=>note('eliteLayer',step,[12,17][j],.2,.018*intensity,{type:'triangle',attack:.012,decay:.08,sustain:.18,release:.14,filter:true,cutoff:2100,cutoffEnd:760,detune:11}));
   [1.5,5.5].forEach((step,j)=>note('eliteLayer',step,[26,29][j],.24,.013*intensity,{type:'sine',attack:.003,decay:.12,sustain:.035,release:.12,filter:true,cutoff:4200,cutoffEnd:2450,detune:j?9:-9}));
  }
  if(track.name==='boss'){
   const intensity=combatIntensity.boss;
   [0,2,4,6].forEach((step,j)=>note('bossLayer',step,[0,7,12,7][j],.46,.03*intensity,{type:'sawtooth',freq:semitone(root-12+[0,7,12,7][j]),endFreq:semitone(root-14+[0,7,12,7][j]),attack:.035,decay:.18,sustain:.46,release:.22,filter:true,cutoff:720,cutoffEnd:290,detune:-8}));
   if(i%2===1)[1,5].forEach((step,j)=>note('bossLayer',step,[24,19][j],.28,.006*intensity,{type:'sine',attack:.014,decay:.12,sustain:.08,release:.22,filter:true,cutoff:1850,cutoffEnd:920}));
   breath('bossLayer',1.25,.32,.034*intensity,330);breath('bossLayer',5.25,.32,.034*intensity,280);
   [1,3,5,7].forEach((step,j)=>note('bossLayer',step,[12,5,7,0][j],.24,.019*intensity,{type:'triangle',freq:semitone(root-24+[12,5,7,0][j]),endFreq:semitone(root-26+[12,5,7,0][j]),attack:.022,decay:.12,sustain:.28,release:.18,filter:true,cutoff:540,cutoffEnd:240,detune:5}));
   [.75,4.75].forEach((step,j)=>note('bossLayer',step,[17,19][j],.3,.016*intensity,{type:'triangle',freq:semitone(root-12+[17,19][j]),endFreq:semitone(root-14+[15,17][j]),attack:.02,decay:.11,sustain:.15,release:.14,filter:true,cutoff:960,cutoffEnd:430,detune:j?3:-4}));
  }
  const ambient=ambientKinds[track.name]||'hearth-wind';
  // Slow filtered room tones sit under the score: fire crackle, moving air, and
  // distant bell partials have separate envelopes and stay inside the ambient stem.
  if(ambient.includes('hearth')){
   breath('ambient',0,.42,.012,720);breath('ambient',1.65,.075,.009,3650);
   breath('ambient',2.2,.09,.007,4920);breath('ambient',5.1,.13,.008,2550);
  }
  if(ambient.includes('wind')){
   const low=ambient==='deep-wind'?320:ambient==='wind-pulse'?510:ambient==='wind-metal'?610:570;
   breath('ambient',.55,.58,.012,low);breath('ambient',4.45,.52,.009,low*1.34);
  }
  if(ambient.includes('paper')){
   breath('ambient',.2,.22,.007,1450);breath('ambient',3.8,.17,.005,2750);
   breath('ambient',6.4,.2,.004,2050);
  }
  if(ambient.includes('bell')){
   const dawn=ambient==='dawn-bell';
   note('ambient',dawn ? .5 : 4,dawn ? 24 : 31,dawn ? .62 : .58,dawn ? .012 : .008,{type:'sine',attack:.025,decay:.3,sustain:.08,release:.82});
   note('ambient',dawn ? 4.5 : 4,dawn ? 31 : 38,dawn ? .52 : .44,dawn ? .006 : .004,{type:'sine',attack:.025,decay:.26,sustain:.06,release:.72});
   if(dawn)note('ambient',7,36,.4,.0045,{type:'sine',attack:.02,decay:.22,sustain:.05,release:.6});
  }
  if(ambient==='coin-hearth'){
   breath('ambient',.42,.12,.014,2600);
   note('ambient',.5,31,.16,.028,{type:'sine',attack:.004,decay:.08,sustain:.12,release:.22});
   note('ambient',1.12,36,.2,.024,{type:'triangle',attack:.004,decay:.1,sustain:.1,release:.26});
   note('ambient',3.62,38,.16,.02,{type:'sine',attack:.004,decay:.08,sustain:.1,release:.2});
  }else if(ambient==='whisper-wind'){
   breath('ambient',.32,.58,.009,760);breath('ambient',3.72,.46,.008,1120);
   note('ambient',1.62,19,.72,.012,{type:'sine',attack:.12,decay:.3,sustain:.22,release:.42,filter:true,cutoff:1350,cutoffEnd:620});
  }else if(ambient==='wind-metal'){
   note('ambient',5,31,.28,.012,{type:'triangle',attack:.012,decay:.14,sustain:.12,release:.3,filter:true,cutoff:2800,cutoffEnd:1200,detune:-8});
  }
  if(track.name==='shop'){
   [0,2,4,6].forEach((step,j)=>note('lute',step,[24,31,36,31][j],.28,.032,{type:'triangle',attack:.008,decay:.11,sustain:.16,release:.2,filter:true,cutoff:2800,cutoffEnd:1200}));
  }else if(track.name==='event'){
   [1,5].forEach((step,j)=>note('strings',step,[19,24][j],.52,.026,{type:'sine',attack:.08,decay:.22,sustain:.3,release:.36,filter:true,cutoff:1320,cutoffEnd:700}));
  }else if(track.name==='settlement'){
   [0,2,4,6].forEach((step,j)=>note('chimes',step,[24,31,36,43][j],.48,.034,{type:'sine',attack:.01,decay:.24,sustain:.2,release:.56}));
  }
 }
 function score(c,out,name,fade=0,character=requestedCharacter){
  const nodes={},mix=sceneMix(name),now=c.currentTime;
  stems.forEach((stem,i)=>{
   const node=nodes[stem]=c.createGain();node.connect(out);
   node.gain.setValueAtTime(fade?0:mix[i],now);
   if(fade)node.gain.linearRampToValueAtTime(mix[i],now+fade);
  });
  return {nodes,name,character:characterNames.has(character)?character:'warden',from:fade?stems.map(()=>0):mix,start:now,until:now+fade,sources:new Set()};
 }
 function crossfade(track,name,at){
  if(track.name===name)return;
  const ratio=track.until<=at?1:clamp((at-track.start)/(track.until-track.start),0,1);
  const current=sceneMix(track.name),target=sceneMix(name);
  // Reconstruct the interrupted ramp, including in OfflineAudioContext where
  // AudioParam.value is still at t=0 when future transitions are scheduled.
  const from=stems.map((stem,i)=>{
   const gain=track.nodes[stem].gain,val=track.from[i]+ratio*(current[i]-track.from[i]);
   gain.cancelScheduledValues(at);
   if(ratio<1)gain.linearRampToValueAtTime(val,at);else gain.setValueAtTime(val,at);
   gain.linearRampToValueAtTime(target[i],at+FADE);
   return val;
  });
  Object.assign(track,{name,from,start:at,until:at+FADE});
 }
 function transitionScene(name,fade){
  requestedScene=resolveScene(name);requestedCharacter=currentCharacter();if(!started||!ctx||muted)return;
  if(activeTrack){activeTrack.character=requestedCharacter;crossfade(activeTrack,requestedScene,ctx.currentTime);return;}
  const track=activeTrack=score(ctx,musicBus,requestedScene,fade||FADE,requestedCharacter);
  let next=ctx.currentTime+.035,bar=0;
  function pump(){
   if(track!==activeTrack||ctx.state==='closed')return;
   if(ctx.state==='running'&&next<ctx.currentTime+.45){
    next=Math.max(next,ctx.currentTime+.01);
    scheduleBar(ctx,track,bar++,next);next+=BAR;
   }
   track.timer=setTimeout(pump,220);
  }
  pump();
 }
 function stopMusic(){
  if(activeTrack)clearTimeout(activeTrack.timer);
  activeTrack=null;
  // Cancel delayed notes too. A rapid unmute must not reveal an old cue.
  const stop=ctx.currentTime+.032;
  for(const source of sourcesByContext.get(ctx)||[])try{source.stop(stop);}catch(e){}
  clearTimeout(duckTimer);duckTimer=0;duckLevel=1;
  musicBus.gain.cancelScheduledValues(ctx.currentTime);musicBus.gain.value=MUSIC_GAIN;
 }
 function persist(){
  const current=E.store.get('settings',{}),all=current&&typeof current==='object'?current:{};
  E.store.set('settings',Object.assign({},all,{muted,volume:Number(volume.toFixed(3)),reducedDynamics}));
 }
 function emitChange(){
 const detail={muted,volume,reducedDynamics,scene:requestedScene,character:requestedCharacter};
  try{if(typeof window.CustomEvent==='function')window.dispatchEvent(new CustomEvent('ember-audio-change',{detail}));}catch(e){}
 }
 function notifyUnlock(ok){
  if(unlockNotified)return;unlockNotified=true;
  const detail={ok:!!ok,backend:ok?'native':'silent',muted,volume};
  try{if(typeof window.CustomEvent==='function')window.dispatchEvent(new CustomEvent('ember-audio-unlocked',{detail}));window.dispatchEvent(new CustomEvent('ember-audio-ready',{detail}));}catch(e){}
  for(const fn of unlockListeners.slice()){try{fn(detail);}catch(e){}}
  if(E.UI&&typeof E.UI.toast==='function')E.UI.toast(ok?(muted?'声音已就绪 · 当前静音':'声音已开启'):'此设备暂不支持音频');
 }
 function ensureBuses(){
  ({out:master,music:musicBus,fx:sfxBus,compressor:dynamicsCompressor}=buses(ctx,muted?0:volume,reducedDynamics));
 }
 function duckMusic(level,duration){
  if(!started||!ctx||!musicBus||muted)return false;
  const target=clamp(Number(level)||.48,.78,1),life=clamp(Number(duration)||480,120,1800),now=ctx.currentTime;
  duckLevel=duckTimer?Math.min(duckLevel,target):target;
  musicBus.gain.cancelScheduledValues(now);musicBus.gain.setValueAtTime(musicBus.gain.value,now);
  musicBus.gain.setTargetAtTime(MUSIC_GAIN*duckLevel,now,.024);clearTimeout(duckTimer);
  duckTimer=setTimeout(()=>{
   if(!ctx||!musicBus||ctx.state==='closed')return;
   const t=ctx.currentTime;musicBus.gain.cancelScheduledValues(t);musicBus.gain.setValueAtTime(musicBus.gain.value,t);
   musicBus.gain.setTargetAtTime(MUSIC_GAIN,t,.2);duckLevel=1;duckTimer=0;
  },life);
  return true;
 }

 const sfxAlias={card:'cardPlay',draw:'cardDraw',click:'uiClick',ui:'uiClick',hover:'uiHover',select:'uiSelect',cancel:'uiCancel',error:'uiError','shield-break':'shieldBreak',blockBreak:'shieldBreak','block-crack':'blockCrack',transform:'transmute',conversion:'transmute',phase:'phaseShift','phase-transition':'phaseShift',rekindle:'rekindle','ember-loop':'rekindle','ember-pulse':'emberPulse','pulse-milestone':'pulseMilestone','rekindle-milestone':'rekindleMilestone','new-content':'contentReveal','content-reveal':'contentReveal','pulse-bell':'pulseBell','loop-cinder':'loopCinder','ash-dial':'ashDial',relic:'relicTrigger','relic-trigger':'relicTrigger','relic-loop':'relicLoop','weekly-challenge':'weeklyChallenge','ambient-hearth':'ambientHearth','ambient-wind':'ambientWind','ambient-bell':'ambientBell'};
 const uiCueSemantics=Object.freeze({
  uiHover:{family:'ui-hover',gap:.075,priorityWindow:.09,priority:0},
  uiClick:{family:'ui-action',gap:.052,priorityWindow:.09,priority:0},
  uiSelect:{family:'ui-action',gap:.052,priorityWindow:.09,priority:3},
  uiCancel:{family:'ui-action',gap:.052,priorityWindow:.09,priority:2},
  uiError:{family:'ui-error',gap:.09,priorityWindow:.09,priority:4}
 });
 const varied=new Set(['hit','block','slash','shieldBreak','blockCrack','death','burn','fire','poison','cardPlay','cardDraw','uiClick','uiHover','uiSelect','uiCancel','uiError','heal','ultimate','victory','defeat','transmute','rekindle','relicTrigger','relicLoop','emberPulse','weeklyChallenge','ambientHearth','ambientWind','ambientBell','eliteAccent','bossAccent','combo','phaseShift','pulseMilestone','rekindleMilestone','contentReveal','pulseBell','loopCinder','ashDial']);
 const variations=new WeakMap(),lastCue=new Map(),customSfx=new Map();
 let activeCueCapture=null;
 const reservedSfx=new Set(['cardPlay','cardDraw','uiClick','uiHover','uiSelect','uiCancel','uiError','slash','hit','block','shieldBreak','blockCrack','death','burn','poison','fire','heal','reward','victory','defeat','ultimate','turn','upgrade','transmute','rekindle','relicTrigger','relicLoop','emberPulse','weeklyChallenge','ambientHearth','ambientWind','ambientBell','eliteAccent','bossAccent','combo','phaseShift','pulseMilestone','rekindleMilestone','contentReveal','pulseBell','loopCinder','ashDial']);
 function cleanRecipe(recipe){
  if(!recipe||typeof recipe!=='object')return null;
  const tones=Array.isArray(recipe.tones)?recipe.tones.slice(0,12).filter(x=>x&&Number.isFinite(Number(x.hz))&&Number(x.hz)>=80).map(x=>({
   hz:clamp(Number(x.hz),80,7600),at:clamp(Number(x.at)||0,0,3),duration:clamp(Number(x.duration)||.12,.025,1.2),
   gain:clamp(Number(x.gain)||.05,.001,.18),wave:['sine','triangle','square','sawtooth'].includes(x.wave)?x.wave:'triangle',
   attack:clamp(Number(x.attack)||.008,.003,.3),release:clamp(Number(x.release)||.09,.025,.6),filter:!!x.filter,cutoff:clamp(Number(x.cutoff)||2600,160,9000)
  })):[];
  const noises=Array.isArray(recipe.noises)?recipe.noises.slice(0,6).filter(Boolean).map(x=>({
   at:clamp(Number(x.at)||0,0,3),duration:clamp(Number(x.duration)||.08,.02,.7),gain:clamp(Number(x.gain)||.025,.001,.12),
   filter:['lowpass','bandpass','highpass'].includes(x.filter)?x.filter:'bandpass',cutoff:clamp(Number(x.cutoff)||2200,160,9000)
  })):[];
  return tones.length||noises.length?{tones,noises}:null;
 }
 function registerSfx(name,recipe){
  const key=typeof name==='string'?name.trim():'';
  if(!/^[a-z][a-zA-Z0-9_-]{0,47}$/.test(key)||reservedSfx.has(key)||Object.prototype.hasOwnProperty.call(sfxAlias,key))return false;
  const normalized=cleanRecipe(recipe);if(!normalized)return false;
  customSfx.set(key,normalized);return true;
 }
 function unregisterSfx(name){return typeof name==='string'?customSfx.delete(name.trim()):false;}
 function hitGrade(options){
  const named={light:0,small:0,medium:1,heavy:2,ember:3,critical:3,ultimate:3};
  if(typeof options.tier==='string'&&Object.prototype.hasOwnProperty.call(named,options.tier))return named[options.tier];
  const raw=options.tier??options.damageTier;
  if(raw!==undefined&&Number.isFinite(Number(raw)))return clamp(Math.floor(Number(raw)),0,3);
  if(Number(options.pitch)>=1.1)return 3;
  if(Number(options.pitch)>0&&Number(options.pitch)<=.97)return 2;
  return 1;
 }
 function scheduleSfx(c,out,kind,at,track,end,options){
  kind=sfxAlias[kind]||kind;options=options||{};
  const level=clamp(Number(options.gain??1),0,1.15);
  if(!level)return false;
  let pitch=Number(options.pitch)||1;
  if(varied.has(kind)||customSfx.has(kind)){
   if(!variations.has(c))variations.set(c,new Map());
   const count=variations.get(c),previous=count.get(kind);let cents=(Math.random()*70)-35;
   if(previous!==undefined&&Math.abs(cents-previous)<7)cents=cents<0?cents-11:cents+11;
   cents=clamp(cents,-46,46);count.set(kind,cents);pitch*=Math.pow(2,cents/1200);
  }
  pitch=clamp(pitch,.75,1.6);
  const ping=(freq,offset,dur,gain,type,extras)=>{const opts=Object.assign({freq:freq*pitch,type:type||'sine',gain:gain*level,attack:.006,decay:.05,sustain:.18,release:.07},extras||{});if(extras&&extras.endFreq)opts.endFreq=extras.endFreq*pitch;return voice(c,out,at+offset,dur,opts,track,end);};
  const noiseAt=(offset,dur,peak,filterType,cutoff)=>noise(c,out,at+offset,dur,peak*level,filterType,Math.min(c.sampleRate*.45,cutoff*pitch),track,end);
  const recipe=customSfx.get(kind);
  if(recipe){
   recipe.tones.forEach(t=>voice(c,out,at+t.at,t.duration,{freq:t.hz*pitch,type:t.wave,gain:t.gain*level,attack:t.attack,decay:Math.min(.16,t.duration*.55),sustain:.12,release:t.release,filter:t.filter,cutoff:Math.min(c.sampleRate*.45,t.cutoff*pitch)},track,end));
   recipe.noises.forEach(n=>noiseAt(n.at,n.duration,n.gain,n.filter,n.cutoff));
   return true;
  }
  switch(kind){
   case 'cardPlay':
    ping(660,0,.085,.14,'triangle');ping(990,.065,.12,.095,'sine');noiseAt(0,.045,.023,'highpass',2800);break;
   case 'cardDraw':
    noiseAt(0,.19,.075,'bandpass',1250);ping(540,.105,.11,.075,'sine');break;
   case 'slash':
    noiseAt(0,.22,.15,'bandpass',3600);
    ping(1280,0,.2,.105,'sawtooth',{endFreq:260,attack:.004,decay:.12,sustain:.08,release:.08,filter:true,cutoff:5100,cutoffEnd:500});break;
   case 'hit':{
    // Grade changes body weight and brightness while keeping a phone-speaker harmonic.
    const grade=hitGrade(options),body=[278,248,214,182][grade],crack=[.108,.118,.13,.142][grade];
    noiseAt(0,.054,crack,'bandpass',[2580,2380,2110,1840][grade]);
    ping(body,0,.118,[.15,.16,.17,.18][grade],'sine',{endFreq:Math.max(112,body*.5),attack:.003,decay:.085,sustain:.055,release:.065});
    ping(body*2,.004,.079,[.052,.055,.06,.064][grade],'triangle',{endFreq:body*.91,attack:.003,decay:.046,sustain:.05});break;}
   case 'block':
    noiseAt(0,.054,.084,'bandpass',3400);
    ping(510,0,.17,.113,'triangle',{attack:.003,release:.13});
    ping(765,.013,.21,.075,'sine',{release:.18});ping(1020,.032,.26,.042,'sine',{release:.19});break;
   case 'shieldBreak':
    noiseAt(0,.188,.162,'bandpass',3750);
    ping(515,0,.087,.1,'triangle',{endFreq:288,attack:.003});
    [1810,2495,1367,2920,956].forEach((f,i)=>ping(f,[0,.024,.057,.109,.181][i],.144,.074-i*.008,'sine',
     {endFreq:f*.9,attack:.003,decay:.067,sustain:.13,release:.134}));break;
   case 'blockCrack':
    // A dry ceramic split sits above the existing shield-break swell.
    noiseAt(0,.075,.12,'highpass',4200);noiseAt(.048,.19,.075,'bandpass',2350);
    ping(710,0,.085,.105,'square',{endFreq:178,attack:.002,decay:.055,sustain:.035,release:.08,filter:true,cutoff:3600,cutoffEnd:620});
    ping(1430,.018,.12,.052,'triangle',{endFreq:390,attack:.002,decay:.07,sustain:.03,release:.1});break;
   case 'death':
    noiseAt(.036,.5,.092,'bandpass',810);
    [392,293.66,196].forEach((f,i)=>ping(f,i*.102,.42,.101-i*.012,'triangle',
     {endFreq:f*.64,attack:.023,decay:.22,sustain:.3,release:.32,filter:true,cutoff:1440,cutoffEnd:370}));break;
   case 'burn':
    noiseAt(0,.34,.15,'bandpass',1150);noiseAt(.035,.24,.054,'highpass',3200);
    [.084,.16,.218].forEach((t,i)=>noiseAt(t,.054,.085-i*.014,'bandpass',2850+i*590));
    ping(326,0,.31,.12,'sawtooth',{endFreq:139,attack:.015,decay:.17,sustain:.14,release:.12,filter:true,cutoff:1800,cutoffEnd:380});break;
   case 'poison':
    [0,.092,.211].forEach((t,i)=>ping(380+i*111,t,.115,.083-i*.007,'sine',{endFreq:225+i*53,attack:.008,decay:.067,sustain:.24,release:.079}));
    ping(790,.128,.061,.04,'sine',{endFreq:1210,attack:.011,decay:.032});break;
   case 'fire':
    noiseAt(0,.28,.105,'bandpass',2400);ping(320,0,.24,.115,'triangle',{endFreq:720,attack:.018,decay:.08,sustain:.25,release:.09});
    ping(1180,.05,.16,.035,'sine',{endFreq:690,attack:.006,decay:.08,sustain:.12,release:.06});break;
   case 'heal':
    [523.25,659.25,783.99,1046.5].forEach((f,i)=>ping(f,i*.085,.23,.09-i*.008,'sine',{release:.21}));break;
   case 'uiClick':
    ping(740,0,.035,.055,'sine',{attack:.002,decay:.018,sustain:.06,release:.018});break;
   case 'uiHover':
    ping(587.33,0,.026,.055,'sine',{attack:.003,decay:.014,sustain:.055,release:.014});break;
   case 'uiSelect':
    ping(523.25,0,.052,.07,'triangle',{attack:.003,decay:.024,sustain:.08,release:.026});
    ping(783.99,.032,.062,.05,'sine',{attack:.003,decay:.026,sustain:.07,release:.03});break;
   case 'uiCancel':
    ping(493.88,0,.048,.06,'sine',{endFreq:392,attack:.003,decay:.022,sustain:.06,release:.023});break;
   case 'uiError':
    ping(293.66,0,.072,.064,'triangle',{endFreq:246.94,attack:.004,decay:.038,sustain:.055,release:.03});
    ping(369.99,.008,.055,.026,'sine',{attack:.004,decay:.028,sustain:.04,release:.02});break;
   case 'reward':
    [523.25,659.25,783.99,1046.5,1318.5].forEach((f,i)=>ping(f,i*.095,.34,.095-i*.009,'sine',{release:.3}));break;
   case 'victory':
    [[392,0],[523.25,.02],[659.25,.045],[783.99,.12],[1046.5,.28],[1318.5,.48]].forEach(([f,t],i)=>ping(f,t,.72,.095-i*.006,i<3?'triangle':'sine',{attack:.025,decay:.16,sustain:.45,release:.48}));break;
   case 'defeat':
    [[392,0],[311.13,.24],[233.08,.51],[155.56,.82]].forEach(([f,t],i)=>ping(f,t,.5,.12-i*.014,'triangle',{endFreq:f*.985,attack:.035,decay:.18,sustain:.4,release:.35,filter:true,cutoff:1250,cutoffEnd:460}));break;
   case 'ultimate':
    noiseAt(0,.42,.13,'lowpass',900);ping(185,0,.58,.162,'sine',{endFreq:110,attack:.008,decay:.2,sustain:.16,release:.24});
    [392,587.33,783.99,1174.66].forEach((f,i)=>ping(f,.12+i*.08,.38,.082,'sawtooth',{attack:.012,decay:.11,sustain:.22,release:.2,filter:true,cutoff:2400,cutoffEnd:1200}));break;
   case 'turn':
    ping(294,0,.12,.08,'sine');ping(392,.11,.16,.07,'triangle');break;
   case 'upgrade':
    [440,554.37,659.25,880].forEach((f,i)=>ping(f,i*.075,.22,.085,'sine',{release:.19}));break;
   case 'transmute':
    noiseAt(0,.18,.048,'bandpass',1800);
    [220,330,495,742.5].forEach((f,i)=>ping(f,i*.075,.22,.067,i%2?'triangle':'sine',{attack:.009,decay:.1,sustain:.2,release:.16,filter:true,cutoff:1800+i*420,cutoffEnd:760}));break;
   case 'rekindle':
    noiseAt(0,.16,.04,'bandpass',1250);
    [196,247,330,494,659].forEach((f,i)=>ping(f,i*.068,.2,.06,i%2?'triangle':'sine',{attack:.008,decay:.09,sustain:.18,release:.16,filter:true,cutoff:1500+i*360,cutoffEnd:820}));
    ping(988,.28,.28,.038,'sine',{attack:.01,decay:.12,sustain:.18,release:.24});break;
   case 'relicTrigger':
    noiseAt(0,.09,.042,'highpass',3600);
    ping(740,0,.16,.062,'triangle',{attack:.004,decay:.08,sustain:.16,release:.12,filter:true,cutoff:3400,cutoffEnd:1800});
    ping(1110,.09,.25,.05,'sine',{attack:.006,decay:.12,sustain:.2,release:.24,filter:true,cutoff:4200,cutoffEnd:1900});
    ping(1480,.18,.34,.03,'sine',{attack:.008,decay:.16,sustain:.14,release:.3});break;
   case 'combo':
    [330,415.3,523.25,659.25].forEach((f,i)=>ping(f,i*.052,.11,.062,i===3?'sine':'triangle',{attack:.004,decay:.055,sustain:.16,release:.09}));
    noiseAt(.11,.16,.036,'highpass',2800);break;
   case 'phaseShift':
    noiseAt(0,.42,.066,'lowpass',560);
    ping(196,0,.5,.11,'sawtooth',{endFreq:98,attack:.014,decay:.18,sustain:.26,release:.22,filter:true,cutoff:1200,cutoffEnd:340});
    ping(2093,.09,.34,.105,'sine',{endFreq:3136,attack:.008,decay:.13,sustain:.18,release:.18});break;
   case 'emberPulse':
    noiseAt(0,.105,.045,'bandpass',1780);
    [330,495,660,990].forEach((f,i)=>ping(f,i*.062,.15,.062,i===3?'sine':'triangle',{attack:.005,decay:.07,sustain:.16,release:.15}));break;
   case 'relicLoop':
    noiseAt(0,.11,.03,'highpass',3400);
    [392,587.33,783.99,587.33,392].forEach((f,i)=>ping(f,i*.073,.2,.059,i%2?'sine':'triangle',{attack:.007,decay:.1,sustain:.18,release:.19,filter:true,cutoff:3200,cutoffEnd:1500}));
    ping(196,.31,.32,.04,'sine',{attack:.018,decay:.16,sustain:.12,release:.28});break;
   case 'weeklyChallenge':
    noiseAt(0,.095,.052,'bandpass',1050);
    ping(220,0,.16,.074,'triangle',{endFreq:165,attack:.003,decay:.09,sustain:.1,release:.11});
    [440,659.25,880,1174.66].forEach((f,i)=>ping(f,.13+i*.105,.3,.065-i*.006,i===3?'sine':'triangle',{attack:.008,decay:.13,sustain:.16,release:.28}));break;
  case 'pulseMilestone':
   noiseAt(0,.12,.034,'bandpass',1680);
   [247,370,494,740,988].forEach((f,i)=>ping(f,i*.074,.24,.056-i*.004,i===4?'sine':'triangle',{attack:.009,decay:.11,sustain:.2,release:.22,filter:i<3,cutoff:1900+i*280,cutoffEnd:980}));
   ping(1480,.34,.5,.026,'sine',{attack:.012,decay:.22,sustain:.08,release:.46});break;
  case 'rekindleMilestone':
   noiseAt(0,.16,.038,'bandpass',920);
   [196,247,294,392,494].forEach((f,i)=>ping(f,i*.082,.28,.061-i*.004,i%2?'triangle':'sine',{attack:.012,decay:.13,sustain:.24,release:.24,filter:true,cutoff:1450+i*220,cutoffEnd:720}));
   ping(784,.39,.46,.034,'triangle',{attack:.018,decay:.16,sustain:.16,release:.42});break;
  case 'contentReveal':
   noiseAt(0,.12,.04,'highpass',3200);
   ping(277.18,0,.26,.052,'triangle',{attack:.008,decay:.12,sustain:.18,release:.2,filter:true,cutoff:2600,cutoffEnd:1180});
   [554.37,830.61,1108.73,1661.22].forEach((f,i)=>ping(f,.12+i*.085,.42,.052-i*.006,'sine',{attack:.014,decay:.18,sustain:.12,release:.36}));break;
  case 'pulseBell':
   noiseAt(0,.08,.026,'highpass',3800);
   [659.25,987.77,1318.51].forEach((f,i)=>ping(f,i*.09,.42,.064-i*.009,'sine',{attack:.009,decay:.2,sustain:.08,release:.42}));break;
  case 'loopCinder':
   noiseAt(0,.14,.032,'bandpass',1420);
   ping(196,0,.28,.074,'triangle',{endFreq:392,attack:.006,decay:.11,sustain:.16,release:.2,filter:true,cutoff:1600,cutoffEnd:900});
   ping(293.66,.1,.3,.056,'sine',{endFreq:587.33,attack:.008,decay:.13,sustain:.12,release:.24});
   ping(783.99,.22,.38,.038,'sine',{attack:.01,decay:.16,sustain:.1,release:.34});break;
  case 'ashDial':
   noiseAt(0,.11,.028,'highpass',2800);
   [415.3,523.25,622.25,783.99].forEach((f,i)=>ping(f,i*.075,.31,.052-i*.005,i%2?'triangle':'sine',{attack:.007,decay:.14,sustain:.12,release:.28,filter:true,cutoff:2400+i*260,cutoffEnd:1100}));break;
   case 'ambientHearth':
    noiseAt(0,.46,.036,'bandpass',860);
    [.08,.19,.34].forEach((t,i)=>noiseAt(t,.055,.036-i*.007,'highpass',3150+i*620));
    ping(174.61,.02,.3,.042,'sine',{endFreq:196,attack:.05,decay:.12,sustain:.2,release:.15});break;
   case 'ambientWind':
    noiseAt(0,.48,.031,'bandpass',530);noiseAt(.12,.39,.02,'bandpass',840);
    ping(293.66,.08,.42,.026,'sine',{endFreq:261.63,attack:.1,decay:.18,sustain:.12,release:.25,filter:true,cutoff:1150,cutoffEnd:680});break;
   case 'ambientBell':
    [523.25,659.25,783.99].forEach((f,i)=>ping(f,i*.09,.6,.044-i*.008,'sine',{attack:.014,decay:.28,sustain:.08,release:.55}));break;
   case 'eliteAccent':
    noiseAt(0,.15,.058,'bandpass',2850);
    ping(247,0,.22,.075,'sawtooth',{endFreq:311,attack:.003,decay:.12,sustain:.1,release:.13,filter:true,cutoff:1950,cutoffEnd:3100});
    ping(987.77,.035,.23,.052,'triangle',{endFreq:1174.66,attack:.003,decay:.1,sustain:.12,release:.18});
    ping(1480,.11,.28,.033,'sine',{attack:.005,decay:.14,sustain:.08,release:.25});break;
   case 'bossAccent':
    noiseAt(0,.34,.073,'lowpass',620);
    ping(146.83,0,.48,.125,'sawtooth',{endFreq:110,attack:.008,decay:.2,sustain:.17,release:.23,filter:true,cutoff:920,cutoffEnd:310});
    ping(293.66,.045,.35,.07,'triangle',{endFreq:220,attack:.008,decay:.14,sustain:.13,release:.22});
    ping(587.33,.13,.28,.043,'sine',{attack:.01,decay:.13,sustain:.09,release:.23});break;
   default:return false;
  }
  return true;
 }
 function setMuted(value){
  muted=!!value;persist();lastCue.clear();
  if(master){const now=ctx.currentTime;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(muted?0:volume,now,muted?.005:.025);if(muted)stopMusic();}
  if(started&&!muted&&!activeTrack)transitionScene(requestedScene,1.05);
  emitChange();return muted;
 }
 function setVolume(value){
  const n=Number(value);if(!Number.isFinite(n))return volume;
  volume=clamp(n,0,1);persist();if(master&&!muted)master.gain.setTargetAtTime(volume,ctx.currentTime,.035);emitChange();return volume;
 }
 function setReducedDynamics(value){
  reducedDynamics=!!value;persist();
  if(dynamicsCompressor&&ctx&&ctx.state!=='closed'){
   const now=ctx.currentTime,mode=reducedDynamics;
   dynamicsCompressor.threshold.setTargetAtTime(mode?-22:-9,now,.025);
   dynamicsCompressor.knee.setTargetAtTime(mode?18:5,now,.025);
   dynamicsCompressor.ratio.setTargetAtTime(mode?9:7,now,.025);
   dynamicsCompressor.attack.setTargetAtTime(mode?.006:.003,now,.025);
   dynamicsCompressor.release.setTargetAtTime(mode?.24:.16,now,.025);
  }
  emitChange();return reducedDynamics;
 }
 function setCharacter(value){
  requestedCharacter=normalizeCharacter(value);
  if(activeTrack)activeTrack.character=requestedCharacter;
  emitChange();return requestedCharacter;
 }
 function consumeProgressAudioSignals(run){
  const meta=E.UI&&E.UI.meta&&typeof E.UI.meta==='object'?E.UI.meta:(E.store&&E.store.get?E.store.get('meta',{}):{}),c=meta&&meta.codex&&typeof meta.codex==='object'?meta.codex:{};
  const added={milestones:[],cards:[],relics:[],events:[],enemies:[]};
  for(const key of Object.keys(added)){
   const current=Array.isArray(c[key])?c[key]:[],seen=metaAudioSnapshot[key];
   for(const id of current)if(!seen.has(id)){seen.add(id);added[key].push(id);}
  }
  const pulseMilestone=added.milestones.some(id=>/^(?:firstPulseLoop|tenPulseLoops|firstPulseReturn|tenPulseReturns)$/.test(id));
  const rekindleMilestone=added.milestones.some(id=>/^firstFuelLoop$|^tenFuelLoops$/.test(id));
  const contentReveal=added.cards.length+added.relics.length+added.events.length+added.enemies.length>0;
  if(run&&run.settled&&!emittedProgressRuns.has(run)){
   emittedProgressRuns.add(run);
   if(!pulseMilestone&&(Number(run.stats&&run.stats.pulseLoops)>0||Number(run.stats&&run.stats.pulseReturns)>0))audio.sfx('pulseMilestone',{gain:.76});
   if(!rekindleMilestone&&Number(run.stats&&run.stats.fuelledTurns)>0)audio.sfx('rekindleMilestone',{gain:.76});
   if(!contentReveal&&((run.eventsSeen||[]).some(id=>/^(?:pulsechoir|loopledger|turningstitch)$/.test(id))||(run.relics||[]).some(id=>/^(?:pulsebell|loopcinder|ashdial|cinderstamp)$/.test(id))))audio.sfx('contentReveal',{gain:.7});
  }
  if(pulseMilestone)audio.sfx('pulseMilestone',{gain:.82});
  if(rekindleMilestone)audio.sfx('rekindleMilestone',{gain:.82});
  if(contentReveal)audio.sfx('contentReveal',{gain:.72});
 }
 function consumePendingAudioSignals(run){
  consumeProgressAudioSignals(run);
  if(run&&typeof run==='object'&&run.challenge&&run.challenge.type==='weekly'&&!seenWeeklyRuns.has(run)&&started){
   seenWeeklyRuns.add(run);audio.sfx('weeklyChallenge',{gain:.76});
  }
  const queue=run&&run.battle&&run.battle.fx;if(!Array.isArray(queue))return;
  const battle=run&&run.battle,turn=Number(battle&&battle.turn);
  // Scope turn de-duplication to the current battle object. A new battle can
  // legitimately reuse the same numeric turn and must get its own relic cue.
  let seenTurns=seenRelicTurns.get(battle);
  if(!seenTurns){seenTurns=new Set();if(battle)seenRelicTurns.set(battle,seenTurns);}
  const turnCue=(key,kind,options)=>{
   const marker=key+':'+(Number.isFinite(turn)?turn:'unknown');
   if(seenTurns.has(marker))return;
   seenTurns.add(marker);audio.sfx(kind,options);
  };
  if(battle&&Number.isFinite(turn)){
   if(battle.embersieveTurn===turn&&run.relics?.includes('embersieve'))turnCue('embersieve','relicLoop',{pitch:1.08,gain:.8});
   if(battle.fuelReturnTurn===turn&&run.relics?.includes('retortseal'))turnCue('retortseal','relicTrigger',{pitch:.96,gain:.8});
  }
  for(const event of queue){
   if(!event||typeof event!=='object'||seenFxAudioSignals.has(event))continue;
   if(event.type!=='status'||event.target!=='hero'||typeof event.n!=='string')continue;
   if(event.n==='余烬脉冲'){seenFxAudioSignals.add(event);turnCue('emberPulse','emberPulse',{gain:.9});continue;}
   let relicId=null;
   if(Array.isArray(run.relics))relicId=run.relics.find(id=>E.relics&&E.relics[id]&&E.relics[id].name===event.n)||null;
   if(relicId){
    seenFxAudioSignals.add(event);
    // The loop relic returns with its circular motif; other relics use the
    // separate three-note trigger signature.
    const relicKind={embersieve:'relicLoop',retortseal:'relicTrigger',pulsebell:'pulseBell',loopcinder:'loopCinder',ashdial:'ashDial'}[relicId]||'relicTrigger';
    turnCue(relicId==='embersieve'||relicId==='retortseal'||relicId==='pulsebell'||relicId==='loopcinder'||relicId==='ashdial'?relicId:'status:'+relicId,relicKind,{pitch:relicId==='embersieve'?1.08:relicId==='pulsebell'?1.04:relicId==='loopcinder'?.92:relicId==='ashdial'?1.12:.96,gain:.8});
   }else if(event.n.startsWith('回收')){
    seenFxAudioSignals.add(event);turnCue('recover','relicLoop',{pitch:1.02,gain:.76});
   }
  }
 }
 const audio={
  get currentScene(){return requestedScene;},
  get character(){return requestedCharacter;},
  get intensityProfile(){return combatIntensity[requestedScene]||1;},
  get themeMotif(){return sharedMotif;},
  get sceneThemeContour(){return sceneThemeContour.slice();},
  get layers(){return activeTrack?Object.fromEntries(stems.map(k=>[k,activeTrack.nodes[k].gain.value])):{};},
  get started(){return started;},
  get muted(){return muted;},set muted(v){setMuted(v);},
  get volume(){return volume;},set volume(v){setVolume(v);},
  get reducedDynamics(){return reducedDynamics;},set reducedDynamics(v){setReducedDynamics(v);},
  backend:'silent',
  start(){
   if(started){if(ctx&&ctx.state==='suspended')return ctx.resume().then(()=>true).catch(()=>false);return Promise.resolve(true);}
   if(starting)return starting;
   const C=window.AudioContext||window.webkitAudioContext;
   if(!C){notifyUnlock(false);return Promise.resolve(false);}
   try{ctx=new C();ensureBuses();this.backend='native';}
   catch(e){this.backend='silent';notifyUnlock(false);return Promise.resolve(false);}
   starting=Promise.resolve(ctx.resume()).then(()=>{
    started=true;this.backend='native';starting=null;
    if(!muted)transitionScene(requestedScene,1.45);
    try{consumePendingAudioSignals(E.UI&&E.UI.run);}catch(e){}
    notifyUnlock(true);return true;
   }).catch(()=>{this.backend='silent';starting=null;notifyUnlock(false);return false;});
   return starting;
  },
  scene(name){
   const previousScene=requestedScene;
   requestedScene=resolveScene(name);
   requestedCharacter=currentCharacter();
   try{consumePendingAudioSignals(E.UI&&E.UI.run);}catch(e){}
   if(started&&!muted&&requestedScene!==previousScene){
    try{if(requestedScene==='elite')audio.sfx('eliteAccent',{gain:.72});else if(requestedScene==='boss')audio.sfx('bossAccent',{gain:.72});}catch(e){}
   }
   // UI sets a coarse scene before rendering. afterRender refines it in this task.
   if(started&&!muted&&!sceneQueued){
    sceneQueued=true;
    Promise.resolve().then(()=>{sceneQueued=false;try{transitionScene(requestedScene);}catch(e){}});
   }
   return requestedScene;
  },
  sfx(kind,options){
   if(!started||muted||!volume||!sfxBus||!kind)return false;
   try{
    const key=sfxAlias[kind]||String(kind),now=ctx.currentTime;
    // Merge same-frame area hits and the UI + FX ultimate pair. Keep real volleys.
    const semantic=uiCueSemantics[key],uiAction=!!semantic,family=semantic?.family||key;
    const gap=semantic?.gap||(key==='ultimate'?.18:.032);
    const previous=lastCue.get(family),previousUi=uiAction?lastCue.get('ui-priority'):null,priority=semantic?.priority||0;
    const withinGap=!!previous&&now-previous.at<gap;
    const withinPriorityWindow=!!previousUi&&now-previousUi.at<(semantic?.priorityWindow||.09);
    if(withinGap&&priority<=previous.priority)return false;
    if(withinPriorityWindow&&priority<previousUi.priority)return false;
    const targets=uiAction?[]:null;activeCueCapture=targets;
    let scheduled=false;
    try{scheduled=scheduleSfx(ctx,sfxBus,key,now+.005,null,undefined,options);}
    finally{activeCueCapture=null;}
    if(!scheduled)return false;
    const superseded=withinPriorityWindow&&priority>previousUi.priority?previousUi:
     withinGap&&priority>previous.priority?previous:null;
    if(superseded)for(const target of superseded.targets||[]){
     try{
      const param=target.gain;param.cancelScheduledValues(now);
      param.setValueAtTime(Math.max(.0001,param.value),now);
      param.linearRampToValueAtTime(.0001,now+.012);target.source.stop(now+.018);
     }catch(e){}
    }
    const record={at:now,priority,targets:targets||[]};
    lastCue.set(key,record);lastCue.set(family,record);if(uiAction)lastCue.set('ui-priority',record);return true;
   }catch(e){return false;}
  },
  duck(level,duration){try{return duckMusic(level,duration);}catch(e){return false;}},
  toggle(){return setMuted(!muted);},
  setVolume,
  setReducedDynamics,
  setCharacter,
  registerSfx,unregisterSfx,
  get registeredSfx(){return [...customSfx.keys()];},
  get uiCueSemantics(){return uiCueSemantics;},
  onUnlock(fn){if(typeof fn!=='function')return()=>{};unlockListeners.push(fn);if(unlockNotified){try{fn({ok:this.backend==='native',backend:this.backend,muted,volume});}catch(e){}}return()=>{const i=unlockListeners.indexOf(fn);if(i>=0)unlockListeners.splice(i,1);};},
  hooks:{cardPlay:'cardPlay',cardDraw:'cardDraw',slash:'slash',hit:'hit',block:'block',shieldBreak:'shieldBreak',blockCrack:'blockCrack',death:'death',burn:'burn',poison:'poison',fire:'fire',heal:'heal',uiClick:'uiClick',uiHover:'uiHover',uiSelect:'uiSelect',uiCancel:'uiCancel',uiError:'uiError',reward:'reward',victory:'victory',defeat:'defeat',ultimate:'ultimate',transmute:'transmute',rekindle:'rekindle',relicTrigger:'relicTrigger',relicLoop:'relicLoop',emberPulse:'emberPulse',weeklyChallenge:'weeklyChallenge',ambientHearth:'ambientHearth',ambientWind:'ambientWind',ambientBell:'ambientBell',eliteAccent:'eliteAccent',bossAccent:'bossAccent',combo:'combo',phaseShift:'phaseShift',pulseMilestone:'pulseMilestone',rekindleMilestone:'rekindleMilestone',contentReveal:'contentReveal',pulseBell:'pulseBell',loopCinder:'loopCinder',ashDial:'ashDial',elite:'upgrade',boss:'ultimate'},
  async _renderOffline(options){
   options=options||{};const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
   if(!Offline)throw new Error('OfflineAudioContext unavailable');
   const kind=options.sfx,sceneName=normalizeScene(options.scene||'menu'),seconds=Math.max(.2,Number(options.duration)||(kind?2:12)),rate=48000,character=normalizeCharacter(options.character||'warden');
   const c=new Offline(2,Math.ceil(seconds*rate),rate);c.__emberEnd=seconds;
   const {music,fx}=buses(c,options.volume===undefined?volume:clamp(options.volume,0,1),options.reducedDynamics===undefined?reducedDynamics:!!options.reducedDynamics);
   const events=Array.isArray(options.events)?options.events:[];
   if(options.scene||(!kind&&!Array.isArray(options.events))){
    const track=score(c,music,sceneName,0,character);
    // Schedule bars in transport order so an offline transition also gets the
    // destination scene's motif and dedicated layers. Runtime pumping does this
    // naturally; the offline renderer must interleave scene events explicitly.
    const sceneEvents=events.filter(event=>event&&event.scene).map(event=>({
     at:.045+Math.max(0,Number(event.at)||0),name:normalizeScene(event.scene)
    })).sort((a,b)=>a.at-b.at);
    let sceneIndex=0;
    for(let bar=0;bar*BAR+.045<seconds;bar++){
     const at=.045+bar*BAR;
     while(sceneIndex<sceneEvents.length&&sceneEvents[sceneIndex].at<=at){
      crossfade(track,sceneEvents[sceneIndex].name,sceneEvents[sceneIndex].at);sceneIndex++;
     }
     scheduleBar(c,track,bar,at,seconds);
    }
    while(sceneIndex<sceneEvents.length){
     crossfade(track,sceneEvents[sceneIndex].name,sceneEvents[sceneIndex].at);sceneIndex++;
    }
   }
   if(kind)scheduleSfx(c,fx,String(kind),.045,null,seconds,options);
   for(const event of events)if(event.sfx)scheduleSfx(c,fx,String(event.sfx),.045+Math.max(0,Number(event.at)||0),null,seconds,event);
   return c.startRendering();
  }
 };
 E.audio=audio;
 const interactiveUI='button,[role="button"],[data-action],input[type="button"],input[type="submit"]';
 const errorMessage=/(?:不足|需要选择|无法|失败|错误|无效|不允许|不可|not enough|cannot|invalid|error|failed)/i;
 let lastHoveredUI=null,lastErrorToast='';
 document.addEventListener('pointerover',e=>{
  if(e.pointerType==='touch')return;
  const target=e.target&&typeof e.target.closest==='function'?e.target.closest(interactiveUI):null;
  if(!target||target.disabled||target.getAttribute('aria-disabled')==='true'||target===lastHoveredUI||target.contains(e.relatedTarget))return;
  lastHoveredUI=target;audio.sfx('uiHover',{gain:.76});
 },true);
 document.addEventListener('pointerout',e=>{
  if(lastHoveredUI&&!lastHoveredUI.contains(e.relatedTarget))lastHoveredUI=null;
 },true);
 document.addEventListener('click',e=>{
  const target=e.target&&typeof e.target.closest==='function'?e.target.closest(interactiveUI):null;
  if(!target||target.disabled||target.getAttribute('aria-disabled')==='true')return;
  const action=String(target.dataset.action||'').toLowerCase(),label=String(target.getAttribute('aria-label')||target.textContent||'').trim();
  const cancel=/^(?:cancel|close|back|dismiss|return)(?::|$)/.test(action)||/^(?:取消|关闭|返回|←\s*返回图鉴)/.test(label);
  audio.sfx(cancel?'uiCancel':'uiSelect',{gain:.76});
 },true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.repeat)audio.sfx('uiCancel',{gain:.76});},true);
 document.addEventListener('invalid',()=>audio.sfx('uiError',{gain:.76}),true);
 const toast=document.getElementById('toast');
 if(toast&&window.MutationObserver){
  const toastObserver=new MutationObserver(()=>{
   const message=toast.textContent.trim(),visible=toast.classList.contains('visible');
   if(!visible){lastErrorToast='';return;}
   if(message&&message!==lastErrorToast&&errorMessage.test(message)){lastErrorToast=message;audio.sfx('uiError',{gain:.76});}
  });
  toastObserver.observe(toast,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class']});
 }
 const overlay=document.getElementById('overlay');
 if(overlay&&window.MutationObserver){
  let codexActive=false,sceneBeforeCodex='menu';
  const syncCodexScene=()=>{
   const open=!!overlay.querySelector('.modal .glossary-list,.modal .folio-back');
   if(open&&!codexActive){codexActive=true;sceneBeforeCodex=requestedScene==='codex'?'menu':requestedScene;audio.scene('codex');}
   else if(!open&&codexActive){codexActive=false;const restore=sceneBeforeCodex;sceneBeforeCodex='menu';audio.scene(restore==='codex'?'menu':restore);}
  };
  new MutationObserver(syncCodexScene).observe(overlay,{childList:true,subtree:true});
  syncCodexScene();
 }
 document.addEventListener('pointerdown',()=>audio.start(),{once:true,passive:true});
 document.addEventListener('keydown',()=>audio.start(),{once:true});
 document.addEventListener('visibilitychange',()=>{
  if(!ctx||!started)return;
  if(document.hidden&&ctx.state==='running')ctx.suspend().catch(()=>{});
  else if(!document.hidden&&ctx.state==='suspended')ctx.resume().then(()=>{if(!muted&&!activeTrack)transitionScene(requestedScene,1.05);}).catch(()=>{});
 });
})(window.ES);
