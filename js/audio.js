(function(E){
 'use strict';

 const stored=E.store.get('settings',{}),saved=stored&&typeof stored==='object'?stored:{};
 let muted=!!saved.muted,volume=clamp(Number.isFinite(Number(saved.volume))?Number(saved.volume):.78,0,1);
 let requestedScene='menu',started=false,starting=null,ctx=null,master=null,musicBus=null,sfxBus=null;
 let activeTrack=null,unlockNotified=false,duckTimer=0,duckLevel=1;
 const unlockListeners=[];
 const sourcesByContext=new WeakMap();
 const scenes={
  menu:{bpm:88,roots:[50,46,41,48],quality:['m','M','M','M'],melody:[0,3,7,10,7,3,null,5],bass:[0,7,12,7],voice:'triangle',pad:680,drum:.62,lead:.72},
  combat:{bpm:116,roots:[50,48,46,45],quality:['m','M','M','M'],melody:[0,7,10,7,3,5,7,10],bass:[0,0,7,10],voice:'sawtooth',pad:1350,drum:1,lead:.82},
  elite:{bpm:122,roots:[53,49,44,48],quality:['m','M','M','M'],melody:[0,3,7,10,12,10,7,3],bass:[0,7,0,10],voice:'triangle',pad:980,drum:1.08,lead:.83},
  boss:{bpm:132,roots:[48,44,41,43],quality:['m','M','m','M'],melody:[0,7,12,10,7,3,5,10],bass:[0,0,7,10],voice:'sawtooth',pad:1180,drum:1.2,lead:.9}
 };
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
  src.buffer=noiseBuffer(c);filter.type=filterType||'highpass';filter.frequency.setValueAtTime(cutoff||1600,at);filter.Q.value=.65;
  env.gain.setValueAtTime(.0001,at);env.gain.linearRampToValueAtTime(Math.max(.0001,peak),at+.006);
  env.gain.exponentialRampToValueAtTime(.0001,at+duration);
  src.connect(filter);filter.connect(env);env.connect(out);rememberSource(c,src,track);src.start(at);src.stop(at+duration+.015);return src;
 }
 function outputChain(c,level){
  const gain=c.createGain(),comp=c.createDynamicsCompressor();
  gain.gain.value=level;comp.threshold.value=-8;comp.knee.value=5;comp.ratio.value=7;comp.attack.value=.004;comp.release.value=.19;
  gain.connect(comp);comp.connect(c.destination);return gain;
 }
 function chordNotes(root,quality){return [root+12,root+12+(quality==='m'?3:4),root+19,root+24];}
 function scheduleBar(c,out,score,bar,at,track,end){
  const barSeconds=240/score.bpm,half=barSeconds/8,beat=barSeconds/4,ix=bar%4,root=score.roots[ix],quality=score.quality[ix];
  const chord=chordNotes(root,quality);
  chord.forEach((m,i)=>voice(c,out,at+(i===3?.018:0),barSeconds*.95,{freq:semitone(m),type:i===0?'triangle':'sine',gain:i===0?.047:.032,attack:.22,decay:.24,sustain:.58,release:.28,filter:true,cutoff:score.pad,cutoffEnd:score.pad*.72},track,end));
  const bassSteps=score.bass;
  for(let b=0;b<4;b++){
   const when=at+b*beat,semi=root-12+bassSteps[b];
   voice(c,out,when,beat*.69,{freq:semitone(semi),type:'sine',gain:.105,attack:.012,decay:.14,sustain:.62,release:.1},track,end);
   voice(c,out,when,beat*.52,{freq:semitone(semi+12),type:'triangle',gain:.037,attack:.008,decay:.1,sustain:.4,release:.07,filter:true,cutoff:350},track,end);
  }
  const intensity=score.drum;
  if(score.bpm<100){
   noise(c,out,at+beat*1.5,.12,.018*intensity,'highpass',4400,track,end);
   noise(c,out,at+beat*3.5,.12,.024*intensity,'highpass',3700,track,end);
   voice(c,out,at+beat*2,.065,{freq:semitone(root+31),endFreq:semitone(root+17),type:'sine',gain:.04,attack:.004,decay:.08,sustain:.12,release:.04},track,end);
  }else{
   for(const b of [0,2]){
    const when=at+b*beat;
    voice(c,out,when,.15,{freq:132,endFreq:48,type:'sine',gain:.22*intensity,attack:.003,decay:.12,sustain:.05,release:.09},track,end);
    noise(c,out,when,.028,.045*intensity,'lowpass',720,track,end);
   }
   for(const b of [1,3]){
    const when=at+b*beat;
    noise(c,out,when,.17,.072*intensity,'bandpass',1750,track,end);
    voice(c,out,when,.09,{freq:b===1?196:164,type:'triangle',gain:.055*intensity,attack:.003,decay:.08,sustain:.1,release:.05},track,end);
   }
   for(const eighth of [1,3,5,7])noise(c,out,at+eighth*half,.045,(eighth===7?.034:.022)*intensity,'highpass',eighth===7?8200:6800,track,end);
   if(score.bpm>120){voice(c,out,at+half*3,.07,{freq:semitone(root+24),endFreq:semitone(root+18),type:'sine',gain:.035,attack:.003,decay:.06,sustain:.15,release:.035},track,end);}
  }
  score.melody.forEach((step,i)=>{
   if(step===null)return;
   const when=at+i*half,rootTone=root+24+step+(bar===2&&i===4?12:0),length=(i%4===3?.36:.68)*half;
   voice(c,out,when,length,{freq:semitone(rootTone),type:score.voice,gain:score.lead*.105,attack:.014,decay:.1,sustain:.34,release:.15,filter:true,cutoff:score.pad*2.7,cutoffEnd:score.pad*1.5,detune:i%2?3:-3},track,end);
   if(i===0||i===4)voice(c,out,when,length*.72,{freq:semitone(rootTone+12),type:'sine',gain:score.lead*.027,attack:.012,decay:.1,sustain:.22,release:.12},track,end);
  });
 }
 function normalizeScene(name){return scenes[name]?name:name==='menu'||name==='map'?'menu':'combat';}
 function makeTrack(name,fade){
  const c=ctx,score=scenes[name],node=c.createGain(),now=c.currentTime,track={name,node,sources:new Set(),timer:0,disposed:false};
  node.gain.setValueAtTime(.0001,now);node.connect(musicBus);node.gain.linearRampToValueAtTime(1,now+fade);
  const loop=()=>{
   if(track.disposed||!ctx||ctx.state==='closed')return;
   const start=Math.max(ctx.currentTime+.035,track.nextStart||ctx.currentTime+.035);
   for(let bar=0;bar<4;bar++)scheduleBar(ctx,node,score,bar,start+bar*(240/score.bpm),track);
   const cycle=960/score.bpm;track.nextStart=start+cycle;
   track.timer=setTimeout(loop,Math.max(300,(cycle-.28)*1000));
  };
  loop();return track;
 }
 function disposeTrack(track,at){
  if(!track||track.disposed)return;track.disposed=true;if(track.timer)clearTimeout(track.timer);
  const stopAt=Math.max(ctx.currentTime+.02,at||ctx.currentTime+.02);
  track.sources.forEach(s=>{try{s.stop(stopAt);}catch(e){}});
  setTimeout(()=>{try{track.node.disconnect();}catch(e){}},Math.max(0,(stopAt-ctx.currentTime)*1000)+60);
 }
 function transitionScene(name,fade){
  requestedScene=normalizeScene(name);if(!started||!ctx||muted)return;
  if(activeTrack&&activeTrack.name===requestedScene&&!activeTrack.disposed)return;
  const now=ctx.currentTime,seconds=fade||1.15,old=activeTrack;
  if(old){old.node.gain.cancelScheduledValues(now);old.node.gain.setValueAtTime(old.node.gain.value,now);old.node.gain.linearRampToValueAtTime(.0001,now+seconds);disposeTrack(old,now+seconds+.035);}
  activeTrack=makeTrack(requestedScene,seconds);
 }
 function persist(){
  const current=E.store.get('settings',{}),all=current&&typeof current==='object'?current:{};
  E.store.set('settings',Object.assign({},all,{muted,volume:Number(volume.toFixed(3))}));
 }
 function emitChange(){
  const detail={muted,volume,scene:requestedScene};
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
  master=outputChain(ctx,volume);musicBus=ctx.createGain();musicBus.gain.value=1.28;musicBus.connect(master);
  sfxBus=ctx.createGain();sfxBus.gain.value=2.8;sfxBus.connect(master);
 }
 function duckMusic(level,duration){
  if(!started||!ctx||!musicBus||muted)return false;
  const target=clamp(Number(level)||.48,.28,1),life=clamp(Number(duration)||480,120,1800),now=ctx.currentTime;
  duckLevel=duckTimer?Math.min(duckLevel,target):target;
  musicBus.gain.cancelScheduledValues(now);musicBus.gain.setValueAtTime(musicBus.gain.value,now);
  musicBus.gain.setTargetAtTime(1.28*duckLevel,now,.024);clearTimeout(duckTimer);
  duckTimer=setTimeout(()=>{
   if(!ctx||!musicBus||ctx.state==='closed')return;
   const t=ctx.currentTime;musicBus.gain.cancelScheduledValues(t);musicBus.gain.setValueAtTime(musicBus.gain.value,t);
   musicBus.gain.setTargetAtTime(1.28,t,.2);duckLevel=1;duckTimer=0;
  },life);
  return true;
 }

 const sfxAlias={card:'cardPlay',draw:'cardDraw',click:'uiClick',ui:'uiClick',fire:'fire',burn:'burn',ultimate:'ultimate',turn:'turn',upgrade:'upgrade'};
 function scheduleSfx(c,out,kind,at,track,end,options){
  kind=sfxAlias[kind]||kind;
  options=options||{};const pitch=clamp(Number(options.pitch??1),.75,1.6),level=clamp(Number(options.gain??1),0,1.15);
  const ping=(freq,offset,dur,gain,type,extras)=>{const opts=Object.assign({freq:freq*pitch,type:type||'sine',gain:gain*level,attack:.006,decay:.05,sustain:.18,release:.07},extras||{});if(extras&&extras.endFreq)opts.endFreq=extras.endFreq*pitch;return voice(c,out,at+offset,dur,opts,track,end);};
  const noiseAt=(offset,dur,peak,filterType,cutoff)=>noise(c,out,at+offset,dur,peak*level,filterType,Math.min(c.sampleRate*.45,cutoff*pitch),track,end);
  switch(kind){
   case 'cardPlay':
    ping(660,0,.085,.14,'triangle');ping(990,.065,.12,.095,'sine');noiseAt(0,.045,.023,'highpass',2800);break;
   case 'cardDraw':
    noiseAt(0,.19,.075,'bandpass',1250);ping(540,.105,.11,.075,'sine');break;
   case 'slash':
    noiseAt(0,.22,.15,'bandpass',3600);
    ping(1280,0,.2,.105,'sawtooth',{endFreq:260,attack:.004,decay:.12,sustain:.08,release:.08,filter:true,cutoff:5100,cutoffEnd:500});break;
   case 'hit':
    noiseAt(0,.12,.15,'lowpass',430);
    ping(148,0,.16,.22,'sine',{endFreq:55,attack:.003,decay:.1,sustain:.035,release:.07});break;
   case 'block':
    ping(510,0,.2,.095,'triangle',{release:.18});ping(765,.028,.28,.072,'sine',{release:.23});ping(1020,.055,.34,.043,'sine',{release:.28});break;
   case 'burn':
    noiseAt(0,.34,.15,'lowpass',1150);noiseAt(.035,.24,.07,'highpass',3200);
    ping(210,0,.31,.12,'sawtooth',{endFreq:74,attack:.015,decay:.17,sustain:.14,release:.12,filter:true,cutoff:1800,cutoffEnd:280});break;
   case 'poison':
    [0,.095,.2].forEach((t,i)=>ping(360+i*105,t,.14,.075,'sine',{endFreq:210+i*55,attack:.008,decay:.07,sustain:.24,release:.07,filter:true,cutoff:960,cutoffEnd:420}));break;
   case 'fire':
    noiseAt(0,.28,.105,'bandpass',2400);ping(320,0,.24,.115,'triangle',{endFreq:720,attack:.018,decay:.08,sustain:.25,release:.09});
    ping(1180,.05,.16,.035,'sine',{endFreq:690,attack:.006,decay:.08,sustain:.12,release:.06});break;
   case 'heal':
    [523.25,659.25,783.99,1046.5].forEach((f,i)=>ping(f,i*.085,.23,.09-i*.008,'sine',{release:.21}));break;
   case 'uiClick':
    noiseAt(0,.022,.085,'highpass',2600);ping(1180,0,.04,.06,'triangle',{attack:.002,decay:.025,sustain:.08,release:.025});break;
   case 'reward':
    [523.25,659.25,783.99,1046.5,1318.5].forEach((f,i)=>ping(f,i*.095,.34,.095-i*.009,'sine',{release:.3}));break;
   case 'victory':
    [[392,0],[523.25,.02],[659.25,.045],[783.99,.12],[1046.5,.28],[1318.5,.48]].forEach(([f,t],i)=>ping(f,t,.72,.095-i*.006,i<3?'triangle':'sine',{attack:.025,decay:.16,sustain:.45,release:.48}));break;
   case 'defeat':
    [[392,0],[311.13,.24],[233.08,.51],[155.56,.82]].forEach(([f,t],i)=>ping(f,t,.5,.12-i*.014,'triangle',{endFreq:f*.985,attack:.035,decay:.18,sustain:.4,release:.35,filter:true,cutoff:1250,cutoffEnd:460}));break;
   case 'ultimate':
    noiseAt(0,.42,.13,'lowpass',900);ping(92,0,.58,.2,'sine',{endFreq:46,attack:.008,decay:.2,sustain:.16,release:.24});
    [392,587.33,783.99,1174.66].forEach((f,i)=>ping(f,.12+i*.08,.38,.082,'sawtooth',{attack:.012,decay:.11,sustain:.22,release:.2,filter:true,cutoff:2400,cutoffEnd:1200}));break;
   case 'turn':
    ping(294,0,.12,.08,'sine');ping(392,.11,.16,.07,'triangle');break;
   case 'upgrade':
    [440,554.37,659.25,880].forEach((f,i)=>ping(f,i*.075,.22,.085,'sine',{release:.19}));break;
   default:return;
  }
 }
 function setMuted(value){
  muted=!!value;persist();
  if(master){const now=ctx.currentTime;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(muted?0:volume,now,.025);}
  if(started&&!muted&&!activeTrack)transitionScene(requestedScene,1.05);
  emitChange();return muted;
 }
 function setVolume(value){
  const n=Number(value);if(!Number.isFinite(n))return volume;
  volume=clamp(n,0,1);persist();if(master&&!muted)master.gain.setTargetAtTime(volume,ctx.currentTime,.035);emitChange();return volume;
 }
 const audio={
  get started(){return started;},
  get muted(){return muted;},set muted(v){setMuted(v);},
  get volume(){return volume;},set volume(v){setVolume(v);},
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
    notifyUnlock(true);return true;
   }).catch(()=>{this.backend='silent';starting=null;notifyUnlock(false);return false;});
   return starting;
  },
  scene(name){requestedScene=normalizeScene(name);try{if(started&&!muted)transitionScene(requestedScene);}catch(e){}return requestedScene;},
  sfx(kind,options){if(!started||muted||!sfxBus||!kind)return false;try{scheduleSfx(ctx,sfxBus,String(kind),ctx.currentTime+.008,null,undefined,options);}catch(e){return false;}return true;},
  duck(level,duration){try{return duckMusic(level,duration);}catch(e){return false;}},
  toggle(){return setMuted(!muted);},
  setVolume,
  onUnlock(fn){if(typeof fn!=='function')return()=>{};unlockListeners.push(fn);if(unlockNotified){try{fn({ok:this.backend==='native',backend:this.backend,muted,volume});}catch(e){}}return()=>{const i=unlockListeners.indexOf(fn);if(i>=0)unlockListeners.splice(i,1);};},
  hooks:{cardPlay:'cardPlay',cardDraw:'cardDraw',slash:'slash',hit:'hit',block:'block',burn:'burn',poison:'poison',fire:'fire',heal:'heal',uiClick:'uiClick',reward:'reward',victory:'victory',defeat:'defeat',ultimate:'ultimate',elite:'upgrade',boss:'ultimate'},
  async _renderOffline(options){
   options=options||{};const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
   if(!Offline)throw new Error('OfflineAudioContext unavailable');
   const kind=options.sfx,sceneName=normalizeScene(options.scene||'menu'),seconds=Math.max(.2,Number(options.duration)||(kind?2:12)),rate=48000;
   const c=new Offline(2,Math.ceil(seconds*rate),rate);c.__emberEnd=seconds;
   const out=outputChain(c,options.volume===undefined?.78:clamp(options.volume,0,1));
   const music=c.createGain(),fx=c.createGain();music.gain.value=1.28;fx.gain.value=2.8;music.connect(out);fx.connect(out);
   if(kind)scheduleSfx(c,fx,String(kind),.045,null,seconds,{pitch:options.pitch,gain:options.gain});
   else if(!Array.isArray(options.events)||options.scene){const score=scenes[sceneName],barSeconds=240/score.bpm,count=Math.ceil((seconds-.045)/barSeconds);const track={sources:new Set()};for(let b=0;b<count;b++)scheduleBar(c,music,score,b,.045+b*barSeconds,track,seconds);}
   for(const event of Array.isArray(options.events)?options.events:[])scheduleSfx(c,fx,String(event.sfx||''),.045+Math.max(0,Number(event.at)||0),null,seconds,{pitch:event.pitch,gain:event.gain});
   return c.startRendering();
  }
 };
 E.audio=audio;
 document.addEventListener('pointerdown',()=>audio.start(),{once:true,passive:true});
 document.addEventListener('keydown',()=>audio.start(),{once:true});
 document.addEventListener('visibilitychange',()=>{
  if(!ctx||!started)return;
  if(document.hidden&&ctx.state==='running')ctx.suspend().catch(()=>{});
  else if(!document.hidden&&ctx.state==='suspended')ctx.resume().then(()=>{if(!muted&&!activeTrack)transitionScene(requestedScene,1.05);}).catch(()=>{});
 });
})(window.ES);
