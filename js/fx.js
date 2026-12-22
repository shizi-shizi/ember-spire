(function(E){
 'use strict';
 const motionQuery=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)');
 let reduced=!!(motionQuery&&motionQuery.matches);
 const FX_CAP=96,activeFx=new Set(),fxNodePool=[],damageLabelPool=[],fxTimers=new WeakMap(),rects=new Map(),phases=new Map(),priorStatuses=new Map(),priorVitals=new Map(),metrics={};
 const sparkParticles=[],sparkPool=[],sparkSprites=new Map();
 const cueLabelPool=[];
 let sparkCanvas=null,sparkContext=null,sparkRaf=0,motionEpoch=0;
 function readResourceScale(){const area=Math.max(1,innerWidth*innerHeight),areaScale=Math.max(.66,Math.min(1,Math.sqrt(920000/area))),device=typeof navigator==='undefined'?{}:navigator,cores=Math.max(1,Number(device.hardwareConcurrency)||8),memory=Math.max(1,Number(device.deviceMemory)||8),cpuScale=cores<=2?.72:cores<=4?.84:cores<=8?.93:1,memoryScale=memory<=2?.72:memory<=4?.86:memory<=8?.94:1;return Math.max(.5,Math.min(1,areaScale*cpuScale*memoryScale));}
 let resourceScale=readResourceScale();
 function activeFxLimit(){return Math.max(32,Math.round(FX_CAP*resourceScale));}
 function sparkLimit(){return Math.max(20,Math.round(52*resourceScale));}
 const idleMotions=new Map(),rewardMotions=new WeakSet(),intentSignals=new Map();
 let handLayout=new Map(),handLayoutScratch=new Map();
  const CARD_EASE='cubic-bezier(.16,.86,.24,1)',CARD_BOUNCE='cubic-bezier(.18,1.08,.28,1)',HIT_CHAIN_GAP=112,BURN_CHAIN_GAP=112;
  let container=null,library=null,canvas=null,ctx=null,embers=[],raf=0,lastScene='',encounterKey='',phaseKey='',lastTurn=null,hitStopTimer=0,heldField=null,holdUntil=0,playContext=null,lastRekindles=0,playRun=null,playBattle=null,lastBurnedCounts=new Map(),dragState=null,dragVisual=null,lastMapBeatKey='',lastWeeklyTrailKey='',lastPickTarget=null,lastPickTime=0,pendingChoiceCue=null,achievementObserver=null,observedToast=null,lastAchievementToast='',lastMusicScene='',lastEconomyBattleKey='',pendingMapTravel=null,lastDeckState=null,lastLowHealthCue=new Set(),lastPotionCueAt=0,lastMapHover=null,lastTouchTarget=null;
 // Quality budgets scale decoration and optional accents. Rule text, damage
 // numbers and attack timing remain stable at every tier; saves are untouched.
 const qualityTiers=[
  {tier:'full',ambientFps:60,particleScale:1,transientScale:.9},
   {tier:'balanced',ambientFps:30,particleScale:.45,transientScale:.65},
   {tier:'economy',ambientFps:20,particleScale:.12,transientScale:.45}
 ];
 let qualityIndex=resourceScale<.76?2:0,qualityReason='initial-resource-budget',qualityRaf=0,qualityLast=0;
 let qualityElapsed=0,qualityFrames=0,lowWindows=0,goodWindows=0,qualityThrottleTimer=0;
 let ambientAdjustTimer=0,ambientTarget=0,ambientLayer=null;
 const ambientNodes=new Map(),atmosphereMotions=new Set();
 const qualityStyle=document.createElement('style');
 qualityStyle.id='ember-performance-style';
 // Slow atmosphere can hold a frame at low quality; exposure/grain stay intact.
 // Large-area layer promotion was slower in the measured software renderer.
 qualityStyle.textContent=`
  .damage-float.v9-beat{animation:none!important}
  .damage-float.v9-beat.big-hit:before{animation:none!important;display:none}
  html[data-ember-quality="economy"] .combat-ambient:after,
  html[data-ember-quality="economy"] .combat:before{animation-play-state:paused!important}
  html[data-ember-quality="economy"] .v6-atmosphere i,html[data-ember-quality="economy"] .v10-status-aura{animation-play-state:paused!important}
  .v10-status-aura{position:absolute;inset:12% 9% 5%;z-index:2;pointer-events:none;border-radius:48%;mix-blend-mode:screen;filter:blur(3px);background:radial-gradient(ellipse at 50% 72%,var(--fx-status-color,rgba(206,194,153,.3)),transparent 68%);opacity:.16;animation:ember-fx-aura 4.1s ease-in-out infinite;transform-origin:50% 78%}
  html[data-ember-quality="economy"] .scene:after{opacity:.035!important;background-image:none!important;mix-blend-mode:normal!important}
  html[data-ember-quality="economy"] .combat:before,html[data-ember-quality="economy"] .combat .combat-ambient:after,html[data-ember-quality="economy"] .combat .portrait,html[data-ember-quality="economy"] .map-node.reachable{animation:none!important}
  html[data-ember-quality="economy"] .battlefield:before,html[data-ember-quality="economy"] .battlefield:after{filter:none!important;opacity:.26!important}
  html[data-ember-quality="economy"] .portrait>img{filter:none!important}
  @keyframes ember-fx-aura{0%,100%{opacity:.1;transform:scale(.985)}50%{opacity:.23;transform:scale(1.02)}}
  @media(prefers-reduced-motion:reduce){.v10-status-aura{animation:none;opacity:.12}}
 `;
 document.head.appendChild(qualityStyle);
 function resetQualityWindow(){qualityElapsed=0;qualityFrames=0;lowWindows=0;goodWindows=0;qualityLast=0;}
 function ambientBudget(){return reduced?0:Math.round((innerWidth<900?18:40)*qualityTiers[qualityIndex].particleScale*resourceScale);}
 function addAmbientEmber(){
  const el=document.createElement('i'),x=Math.random()*100,drift=(Math.random()-.5)*12;
  const radius=.65+Math.random()*1.55,alpha=.15+Math.random()*.4;
  const colors=['#d8a06a','#a6b29a','#f0d099','#cc795b','#e7ba78'];
  Object.assign(el.style,{position:'absolute',left:'0',top:'0',width:(radius*2)+'px',height:(radius*2)+'px',borderRadius:'50%',background:colors[Math.floor(Math.random()*colors.length)],pointerEvents:'none'});
  ambientLayer.appendChild(el);
  // A tiny composited quad replaces a viewport-sized canvas on phones. Motion
  // and the five v6 ember colors stay continuous without per-frame DOM writes.
  const frames=[0,.25,.5,.75,1].map((t,i)=>({offset:t,transform:'translate3d('+(x+drift*t+Math.sin(t*Math.PI*2)*.7)+'vw,'+(104-108*t)+'vh,0)',opacity:i===0||i===4?0:alpha*(i===2?1:.72)}));
  const duration=22000+Math.random()*42000;
  const animation=el.animate(frames,{duration,iterations:Infinity,easing:'linear'});
  animation.currentTime=Math.random()*duration;
  if(document.hidden)animation.pause();
  ambientNodes.set(el,animation);
 }
 function adjustAmbient(){
  clearTimeout(ambientAdjustTimer);ambientAdjustTimer=0;
  if(document.hidden||reduced)return;
  if(ambientLayer){
   if(ambientNodes.size>ambientTarget){
    const remove=Math.min(4,ambientNodes.size-ambientTarget);for(let i=0;i<remove;i++){const [el,a]=ambientNodes.entries().next().value;ambientNodes.delete(el);a.cancel();el.remove();}
   }else if(ambientNodes.size<ambientTarget)addAmbientEmber();
   if(ambientNodes.size!==ambientTarget)ambientAdjustTimer=setTimeout(adjustAmbient,140);
   return;
  }
  if(!container)return;
  const current=container.particles.count;
  // One faint ember at a time avoids a visible pop or a tsParticles refresh.
  if(current>ambientTarget)container.particles.removeQuantity(Math.min(4,current-ambientTarget));
  else if(current<ambientTarget)container.particles.push(1);
  if(container.particles.count!==ambientTarget)ambientAdjustTimer=setTimeout(adjustAmbient,140);
 }
 function applyQuality(){
  const q=qualityTiers[qualityIndex];
  document.documentElement.dataset.emberQuality=reduced?'reduced':q.tier;
  ambientTarget=ambientBudget();
  if(ambientLayer)adjustAmbient();
  if(container){container.fpsLimit=q.ambientFps;container.actualOptions.fpsLimit=q.ambientFps;adjustAmbient();}
  for(const animation of idleMotions.values()){
   if(reduced||qualityIndex===2)animation.pause();else if(animation.playState==='paused')animation.play();
  }
  for(const animation of ambientNodes.values()){
   if(reduced||qualityIndex===2)animation.pause();else if(animation.playState==='paused')animation.play();
  }
 for(const animation of atmosphereMotions){
  if(reduced||qualityIndex===2)animation.pause();else if(animation.playState==='paused')animation.play();
 }
 }
 function qualitySample(ms){
  if(reduced||document.hidden||!Number.isFinite(ms)||ms<=0)return;
  qualityElapsed+=ms;qualityFrames++;
  if(qualityElapsed<900)return;
  const fps=qualityFrames*1000/qualityElapsed;
  qualityElapsed=0;qualityFrames=0;
  if(fps<42){lowWindows++;goodWindows=0;}
  else if(fps>=55){goodWindows++;lowWindows=0;}
  else{lowWindows=0;goodWindows=0;}
  if(lowWindows>=1&&qualityIndex<2){qualityIndex++;qualityReason='sustained-low-fps';lowWindows=0;applyQuality();}
  else if(goodWindows>=6&&qualityIndex>0){qualityIndex--;qualityReason='sustained-recovery';goodWindows=0;applyQuality();}
 }
 function qualityFrame(t){
  if(reduced||qualityIndex===2){qualityRaf=0;return;}
  if(!document.hidden&&qualityLast)qualitySample(t-qualityLast);
  qualityLast=document.hidden?0:t;
  // Sampling must remain on consecutive rAFs: a timer gap is not render cost.
  qualityRaf=requestAnimationFrame(qualityFrame);
 }
 document.addEventListener('visibilitychange',()=>{
  resetQualityWindow();
  for(const a of ambientNodes.values()){if(reduced||document.hidden||qualityIndex===2)a.pause();else a.play();}
  if(ambientLayer&&!document.hidden)adjustAmbient();
  if(container){if(reduced||document.hidden)container.pause();else{container.play();adjustAmbient();}}
  if(document.hidden&&sparkRaf){cancelAnimationFrame(sparkRaf);sparkRaf=0;}else if(sparkParticles.length)startSparkFrame();
 });
 window.addEventListener('resize',()=>{resourceScale=readResourceScale();renderEntities=null;portraitRects.clear();ambientTarget=ambientBudget();adjustAmbient();resizeSparkCanvas();},{passive:true});
 applyQuality();
 if(!reduced)qualityRaf=requestAnimationFrame(qualityFrame);
 const tick=kind=>metrics[kind]=(metrics[kind]||0)+1;
 function burnedCounts(run){const counts=new Map();for(const uid of run&&run.battle&&run.battle.burnedUids||[]){const key=String(uid);counts.set(key,(counts.get(key)||0)+1);}return counts;}
 function syncRunSignals(run){if(run===playRun&&run?.battle===playBattle)return;const changed=run!==playRun;playRun=run;playBattle=run&&run.battle;lastRekindles=run&&run.stats&&run.stats.rekindles||0;lastBurnedCounts=burnedCounts(run);if(changed){lastMapBeatKey='';lastWeeklyTrailKey='';pendingChoiceCue=null;lastEconomyBattleKey='',pendingMapTravel=null;lastMusicScene='';lastDeckState=null;lastLowHealthCue.clear();lastMapHover=null;handLayout.clear();handLayoutScratch.clear();}}
 function collectNewBurns(run){const counts=new Map(),added=[];for(const uid of run&&run.battle&&run.battle.burnedUids||[]){const key=String(uid),count=(counts.get(key)||0)+1;counts.set(key,count);if(count>(lastBurnedCounts.get(key)||0))added.push(uid);}lastBurnedCounts=counts;return added;}
 let renderEntities=null;const portraitRects=new Map();
 const entity=uid=>uid==null?null:renderEntities?renderEntities.get(String(uid))||null:[...document.querySelectorAll('[data-entity]')].find(el=>el.dataset.entity===String(uid))||null;
 const center=r=>({x:r.left+r.width/2,y:r.top+r.height/2});
 function motion(el,frames,duration,easing,fill,delay){if(!el||reduced)return null;try{return el.animate(frames,{duration:duration||360,easing:easing||'cubic-bezier(.18,.78,.24,1)',fill:fill||'forwards',delay:delay||0});}catch(e){return null;}}
 function releaseSpark(index){const p=sparkParticles.splice(index,1)[0];if(p){sparkPool.push(p);metrics.sparkPoolReturns=(metrics.sparkPoolReturns||0)+1;}}
  function retire(el){
   if(!el)return;
   const timer=fxTimers.get(el);
   if(timer!==undefined){clearTimeout(timer);fxTimers.delete(el);}
   activeFx.delete(el);
   try{el.getAnimations({subtree:true}).forEach(a=>a.cancel());}catch(e){}
   if(el.parentNode)el.remove();
   if(!el.dataset)return;
   if(el.dataset.fxPool==='node'){
    el.className='';el.textContent='';el.removeAttribute('data-fx');el.style.cssText='';
    if(fxNodePool.length<24)fxNodePool.push(el);else el.removeAttribute('data-fx-pool');
   }else if(el.dataset.fxPool==='cue'){
    el.className='';el.textContent='';el.removeAttribute('data-fx');el.removeAttribute('aria-hidden');el.style.cssText='';
    tick('cuePoolReturns');if(cueLabelPool.length<24)cueLabelPool.push(el);else el.removeAttribute('data-fx-pool');
   }else if(el.dataset.fxPool==='label'){
    el.className='';el.textContent='';el.removeAttribute('data-fx');el.removeAttribute('data-fx-sequence');el.removeAttribute('data-fx-source');el.removeAttribute('data-fx-cumulative');el.removeAttribute('aria-hidden');el.style.cssText='';
    metrics.fxLabelPoolReturns=(metrics.fxLabelPoolReturns||0)+1;
    if(damageLabelPool.length<32)damageLabelPool.push(el);else el.removeAttribute('data-fx-pool');
   }
  }
 function track(el,life){if(!el)return el;while(activeFx.size+sparkParticles.length>=activeFxLimit()){const oldest=activeFx.values().next().value;if(oldest)retire(oldest);else releaseSpark(0);}activeFx.add(el);fxTimers.set(el,setTimeout(()=>retire(el),life||700));return el;}
 const economyDropKinds=new Set(['impact-anticipation','impact-windup','white-flash','toxic-haze','impact-settle','number-ring','shield-impact','status']);
 function fxNodeElement(){const cached=fxNodePool.pop(),el=cached||document.createElement('i');if(el.parentNode)el.remove();el.style.cssText='';el.dataset.fxPool='node';metrics[cached?'fxNodePoolHits':'fxNodeAllocations']=(metrics[cached?'fxNodePoolHits':'fxNodeAllocations']||0)+1;return el;}
 function fxNode(kind,rect,life,css){if(reduced||!rect||qualityIndex===2&&activeFx.size+sparkParticles.length>=Math.max(16,Math.floor(activeFxLimit()*.55))&&economyDropKinds.has(kind))return null;const el=fxNodeElement();el.className='v4-fx v5-fx v6-fx fx-'+kind;el.dataset.fx=kind;Object.assign(el.style,{position:'fixed',left:(rect.left+rect.width/2)+'px',top:(rect.top+rect.height*.43)+'px',width:'80px',height:'80px',display:'block',pointerEvents:'none',zIndex:'14500',transform:'translate(-50%,-50%) scale(.7)',transformOrigin:'50% 50%',opacity:'0',background:'transparent',border:'0',borderRadius:'50%',boxShadow:'none',filter:'none',clipPath:'none',willChange:'transform,opacity',mixBlendMode:'screen',contain:'layout style paint',...css});document.body.appendChild(el);return track(el,life||700);}
 function sound(kind,delay,options){
  if(delay>0){setTimeout(()=>sound(kind,0,options),delay);return;}
  try{E.audio.sfx(kind,options);}catch(e){}
 }
 function hookSfx(name,options){
  try{const hook=E.audio&&E.audio.hooks&&E.audio.hooks[name]||name;if(E.audio&&typeof E.audio.sfx==='function')E.audio.sfx(hook,options);}catch(e){}
 }
 function musicFor(r){
  if(['won','reward','interlude'].includes(r.phase))return 'victory';
  if(r.phase==='lost')return 'menu';
  if(r.phase!=='battle')return 'map';
  if(r.hp<r.maxHp*.25)return 'lowHP';
  return ['elite','boss'].includes(r.current?.type)?r.current.type:'battle';
 }
 function banner(text,duration,cls){if(reduced)return null;const weekly=cls&&cls.includes('weekly'),ultimate=cls&&cls.includes('ultimate'),boss=cls&&cls.includes('boss'),el=document.createElement('div');el.className='turn-banner '+(cls||'');el.textContent=text;Object.assign(el.style,{position:'fixed',left:'0',right:'0',top:ultimate?'21%':boss?'24%':weekly?'10%':'16%',zIndex:'15002',display:'flex',justifyContent:'center',alignItems:'center',minHeight:weekly?'34px':'46px',padding:weekly?'8px 18px':'12px 26px',pointerEvents:'none',textAlign:'center',fontFamily:'Georgia,serif',fontSize:ultimate?'clamp(24px,5vw,52px)':weekly?'clamp(13px,2.2vw,20px)':'clamp(18px,3vw,34px)',letterSpacing:ultimate?'.2em':weekly?'.16em':'.12em',color:weekly?'#cfe4d1':cls&&cls.includes('phase')?'#ffe8bb':'#ffe2b4',textShadow:weekly?'0 1px 3px #101b16,0 0 14px #8ebf9a':'0 2px 4px #120d09,0 0 22px #df8a48',borderTop:weekly?'1px solid #98c5a488':'1px solid #d49a5a88',borderBottom:weekly?'1px solid #98c5a488':'1px solid #d49a5a88',background:weekly?'linear-gradient(90deg,transparent,#15241fd9 28%,#15241fd9 72%,transparent)':'linear-gradient(90deg,transparent,#131812dd 24%,#131812dd 76%,transparent)',opacity:'0',transform:'translateY(12px) scale(.97)',willChange:'transform,opacity'});document.body.appendChild(el);motion(el,[{opacity:0,transform:'translateY(12px) scale(.97)',offset:0},{opacity:1,transform:'translateY(-2px) scale(1.015)',offset:.19},{opacity:1,transform:'translateY(0) scale(1)',offset:.34},{opacity:1,transform:'translateY(0) scale(1)',offset:.72},{opacity:0,transform:'translateY(-9px) scale(1.01)',offset:1}],duration||760,'cubic-bezier(.16,.86,.24,1)','forwards');return track(el,(duration||760)+40);}
 function screenFlash(kind,life){if(reduced||qualityIndex===2&&kind==='hurt')return null;const el=document.createElement('i'),colors={hurt:'radial-gradient(ellipse,transparent 52%,#d9584532 100%)',boss:'radial-gradient(ellipse,transparent 26%,#16120fd0 100%)',ultimate:'radial-gradient(ellipse,#fff0c440 0,#ec9c3c28 23%,transparent 72%)',victory:'radial-gradient(ellipse at 50% 0,#f6d68a38,transparent 70%)',defeat:'radial-gradient(ellipse,transparent 15%,#713c3c50 100%)'};el.className='battle-screen-flash fx-'+kind;Object.assign(el.style,{position:'fixed',inset:'0',zIndex:'13900',pointerEvents:'none',background:colors[kind]||'transparent',opacity:'0',willChange:'opacity',mixBlendMode:'screen'});document.body.appendChild(el);motion(el,[{opacity:0,offset:0},{opacity:kind==='boss'?.46:.8,offset:kind==='boss'?.16:.12},{opacity:kind==='boss'?.28:.14,offset:.46},{opacity:0,offset:1}],life||420,'cubic-bezier(.14,.76,.25,1)','forwards');return track(el,(life||420)+35);}
 function phaseTransitionBeat(enemy,oldPhase,nextPhase,run){
  if(!enemy||oldPhase===nextPhase)return;tick('phaseTransition');
  const node=entity(enemy.uid),rect=portraitRect(node)||node&&node.getBoundingClientRect();if(!rect)return;
  const boss=run?.current?.type==='boss',elite=run?.current?.type==='elite',second=nextPhase>=2;
  const color=boss?'rgba(245,195,137,.94)':elite?'rgba(207,185,146,.9)':'rgba(222,201,155,.82)';
  const label=boss?(second?'塔主二相 · 炉心苏醒':'塔主阶段转换'):elite?(second?'精英变式 · 压灯':'精英阶段转换'):'阶段转换 · '+nextPhase;
    if(reduced){cueLabel('phase-shift-static',label,rect,boss?'#f5c389':elite?'#cfb992':'#dec99b',0);hookSfx('phaseShift',{pitch:boss?.9:elite?.98:1.04,gain:boss?.92:.78,tier:boss?3:2});return;}
   banner(label,boss?980:760,boss?'boss-intro boss-phase-v15':'phase-shift-v15');
  ring('phase-seal',rect,color,boss?138:108,boss?560:430,32);
  ring('phase-wave',rect,boss?'rgba(244,178,113,.86)':'rgba(210,194,157,.68)',boss?188:142,boss?620:470,92);
  burst(rect.left+rect.width/2,rect.top+rect.height*.42,boss?10:6,boss?'ember':'gold',{gravity:-10});
  if(boss)screenFlash('boss',520);else if(elite)screenFlash('hurt',260);
  hookSfx('phaseShift',{pitch:boss?.9:elite?.98:1.04,gain:boss?.92:.78,tier:boss?3:2});
  hitStop(boss?2:1);shake(boss?'boss':elite?'heavy':'medium');
 }
 function lowHealthBeat(owner,run){
  if(!owner||lastLowHealthCue.has(owner.uid))return;lastLowHealthCue.add(owner.uid);tick('lowHealth');
  const node=entity(owner.uid),rect=portraitRect(node)||node&&node.getBoundingClientRect();if(!rect||reduced)return;
  const hero=owner.uid==='hero',boss=run?.current?.type==='boss'&&owner.uid!=='hero';
  cueLabel('low-health-cue',hero?'濒死 · 余火将熄':boss?'斩杀线 · 塔主摇曳':'斩杀线',rect,hero?'#ffb191':'#e8cb98',0);
  ring('low-health-ring',rect,hero?'rgba(225,112,91,.78)':'rgba(224,190,137,.72)',hero?104:92,420,0);
  if(hero)screenFlash('hurt',180);
  hookSfx(hero?'lowHP':'eliteAccent',{pitch:hero?.92:1.08,gain:.72,tier:hero?2:1});
 }
 function executionBeat(f,rect,run){
  tick('execution');if(reduced||!rect)return;
  const boss=run?.current?.type==='boss',elite=run?.current?.type==='elite',label=boss?'斩杀 · 塔主陨落':elite?'斩杀 · 精英熄灭':'斩杀';
  cueLabel('execution-cue',label,rect,boss?'#ffd28d':'#e9c795',0);
  ring('execution-seal',rect,boss?'rgba(255,206,143,.98)':'rgba(234,193,136,.84)',boss?156:112,boss?620:460,38);
  burst(rect.left+rect.width/2,rect.top+rect.height*.44,boss?12:7,boss?'ember':'gold',{rise:true,gravity:-12});
  if(boss)screenFlash('boss',440);
  hookSfx(boss?'bossAccent':elite?'eliteAccent':'death',{pitch:boss?.86:1.03,gain:boss?.96:.8,tier:boss?3:2});
 }
 function settlementBeat(type,rect,f){
  if(f.apply||!rect)return;const poison=type==='poison';tick(poison?'poisonSettle':'burnSettle');if(reduced)return;
  const color=poison?'#b7d89d':'#ffc277',text=poison?'毒蚀结算':'灼烧爆发';
  cueLabel(poison?'poison-settle':'burn-settle',text,rect,color,0);
  ring(poison?'poison-settle-ring':'burn-settle-ring',rect,poison?'rgba(157,205,126,.78)':'rgba(247,157,84,.84)',poison?86:94,poison?360:400,20);
 }
 function ring(kind,rect,color,size,duration,delay){if(qualityIndex===2&&!/^(reward|upgrade|temper|choice|touch|phase-|execution-|shield-shatter|poison-settle|burn-settle|potion-use|shuffle-|ember-pulse-wave|ember-sieve-loop|retort-return|kiln-echo|salvage-scale|ember-casket|pulse-loop|pulsebell|loopcinder|ashdial|rekindle-milestone|map-travel)/.test(kind))return null;const d=size||92,el=fxNode(kind,rect,duration+80,{width:d+'px',height:d+'px',border:'1px solid '+color,borderRadius:'50%',background:'transparent',boxShadow:'0 0 16px '+color,opacity:'0',transform:'translate(-50%,-50%) scale(.42)'});if(el)motion(el,[{opacity:0,transform:'translate(-50%,-50%) scale(.42)',offset:0},{opacity:.82,transform:'translate(-50%,-50%) scale(.82)',offset:.28},{opacity:.45,transform:'translate(-50%,-50%) scale(1.22)',offset:.64},{opacity:0,transform:'translate(-50%,-50%) scale(1.72)',offset:1}],duration,'cubic-bezier(.13,.76,.25,1)','forwards',delay||0);return el;}
 function sparkColor(kind){return {ember:'#f6a35d',gold:'#f6d99e',toxic:'#9acb78',shard:'#a9cbd0',light:'#d5dbb3',ash:'#aaa79a'}[kind]||'#f0bd79';}
 function sparkSprite(color){if(sparkSprites.has(color))return sparkSprites.get(color);let sprite=null,c=null;try{sprite=typeof OffscreenCanvas==='function'?new OffscreenCanvas(32,32):document.createElement('canvas');sprite.width=32;sprite.height=32;c=sprite.getContext('2d');}catch(e){}if(!c){sprite=document.createElement('canvas');sprite.width=32;sprite.height=32;c=sprite.getContext('2d');}if(!c)return null;const glow=c.createRadialGradient(16,16,1,16,16,16);glow.addColorStop(0,'rgba(255,246,215,.9)');glow.addColorStop(.32,color);glow.addColorStop(1,'rgba(91,57,42,0)');c.fillStyle=glow;c.beginPath();c.ellipse(16,16,10,15,-.22,0,Math.PI*2);c.fill();const core=c.createLinearGradient(7,27,24,4);core.addColorStop(0,'#8d553c');core.addColorStop(.42,color);core.addColorStop(1,'#fff2c5');c.fillStyle=core;c.beginPath();c.ellipse(16,16,4,12,-.22,0,Math.PI*2);c.fill();sparkSprites.set(color,sprite);metrics.sparkSpriteBuilds=(metrics.sparkSpriteBuilds||0)+1;return sprite;}
 function resizeSparkCanvas(){if(!sparkCanvas||!sparkContext)return;const area=Math.max(1,innerWidth*innerHeight),ratio=Math.min(1,window.devicePixelRatio||1,Math.sqrt(1450000/area)),width=Math.max(1,Math.round(innerWidth*ratio)),height=Math.max(1,Math.round(innerHeight*ratio));if(sparkCanvas.width!==width||sparkCanvas.height!==height){sparkCanvas.width=width;sparkCanvas.height=height;}sparkContext.setTransform(ratio,0,0,ratio,0,0);}
 function ensureSparkCanvas(){if(sparkCanvas&&sparkContext)return true;sparkCanvas=document.createElement('canvas');sparkCanvas.className='ember-fx-sparks';sparkCanvas.setAttribute('aria-hidden','true');Object.assign(sparkCanvas.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',zIndex:'14530',pointerEvents:'none',display:'none',mixBlendMode:'screen'});try{sparkContext=sparkCanvas.getContext('2d',{alpha:true,desynchronized:true})||sparkCanvas.getContext('2d');}catch(e){sparkContext=sparkCanvas.getContext('2d');}if(!sparkContext){sparkCanvas=null;return false;}document.body.appendChild(sparkCanvas);resizeSparkCanvas();return true;}
 function drawSparkFrame(now){sparkRaf=0;if(document.hidden||!sparkContext)return;const t=Number.isFinite(now)?now:performance.now();sparkContext.clearRect(0,0,innerWidth,innerHeight);sparkContext.globalCompositeOperation='screen';for(let i=sparkParticles.length-1;i>=0;i--){const p=sparkParticles[i],age=t-p.started;if(age>=p.life){releaseSpark(i);continue;}const progress=Math.max(0,age/p.life),travel=1-Math.pow(1-progress,1.18),alpha=p.alpha*Math.min(1,progress/.12)*Math.pow(1-progress,.72),w=p.width*(.72+.32*Math.sin(progress*Math.PI)),h=p.height*(.72+.36*Math.sin(progress*Math.PI));sparkContext.save();sparkContext.globalAlpha=alpha;sparkContext.translate(p.x+p.dx*travel,p.y+p.dy*travel+p.gravity*progress*progress);sparkContext.rotate((p.rotation+progress*230)*Math.PI/180);sparkContext.drawImage(p.sprite,-w/2,-h/2,w,h);sparkContext.restore();}sparkContext.globalAlpha=1;sparkContext.globalCompositeOperation='source-over';metrics.sparkFrames=(metrics.sparkFrames||0)+1;if(sparkParticles.length)sparkRaf=requestAnimationFrame(drawSparkFrame);else{sparkContext.clearRect(0,0,innerWidth,innerHeight);sparkCanvas.style.display='none';}}
 function startSparkFrame(){if(!sparkRaf&&sparkParticles.length&&!document.hidden){if(sparkCanvas)sparkCanvas.style.display='block';sparkRaf=requestAnimationFrame(drawSparkFrame);}}
  function cueLabel(kind,text,rect,color,delay){
   if(!rect)return null;const cached=cueLabelPool.pop(),el=cached||document.createElement('span'),half=Math.min(176,Math.max(82,text.length*6.2+18)),x=Math.max(half,Math.min(innerWidth-half,rect.left+rect.width/2)),y=Math.max(28,rect.top-18);tick(cached?'cuePoolHits':'cueAllocations');el.dataset.fx=kind;el.dataset.fxPool='cue';el.setAttribute('aria-hidden','true');el.textContent=text;Object.assign(el.style,{position:'fixed',left:x+'px',top:y+'px',zIndex:'15055',pointerEvents:'none',whiteSpace:'nowrap',padding:'4px 9px',border:'1px solid '+color+'88',borderRadius:'999px',background:'linear-gradient(90deg,#14211fee,#263027f2,#14211fee)',color,font:'800 clamp(10px,1.55vw,14px) Georgia,serif',letterSpacing:'.035em',textShadow:'0 1px 3px #111,0 0 8px '+color+'66',boxShadow:'0 2px 9px #07101466',transform:reduced?'translate(-50%,0) scale(1)':'translate(-50%,5px) scale(.88)',opacity:reduced?'1':'0',willChange:reduced?'auto':'transform,opacity'});document.body.appendChild(el);if(!reduced)motion(el,[{opacity:0,transform:'translate(-50%,7px) scale(.84)',offset:0},{opacity:1,transform:'translate(-50%,-1px) scale(1.04)',offset:.24},{opacity:.96,transform:'translate(-50%,0) scale(1)',offset:.48},{opacity:0,transform:'translate(-50%,-10px) scale(.98)',offset:1}],500,CARD_EASE,'forwards',delay||0);return track(el,reduced?1550:545+(delay||0));
  }
  function relicProcBeat(name,visual=true){
   const specs={
    '余烬回环':{kind:'ember-sieve-loop',label:'余烬回环 · +1余烬',color:'#c4d8bf',metric:'emberSieveProc'},
    '回薪扣':{kind:'retort-return',label:'回薪扣 · +1余烬',color:'#e4bd85',metric:'retortSealProc'},
    '窑火回炼':{kind:'kiln-echo',label:'窑火回炼 · 格挡 +3 · 抽 1',color:'#e6d3a4',metric:'kilnLoopProc'},
    '拾灰秤':{kind:'salvage-scale',label:'拾灰秤 · 格挡 +2 · 抽 1',color:'#b9d6d1',metric:'salvageScaleProc'},
    '封火匣':{kind:'ember-casket',label:'封火匣 · 格挡 +4 · 抽 1',color:'#e3b477',metric:'emberCasketProc'},
    '脉鸣铃':{kind:'pulsebell-return',label:'脉鸣铃 · +1能量 · 抽 1',color:'#e7d59a',metric:'pulseBellProc'},
    '回环炭芯':{kind:'loopcinder-return',label:'回环炭芯 · +1余烬 · 格挡 +3',color:'#ddb47c',metric:'loopcinderProc'},
    '灰脉刻盘':{kind:'ashdial-pulse',label:'灰脉刻盘 · 回收后抽 1',color:'#b7d3c8',metric:'ashdialProc'}
   };
   const spec=specs[name];if(!spec)return;tick(spec.metric);if(reduced||!visual)return;
   const counter=document.querySelector('.ember-count'),pile=document.querySelector('.resources .pile-btn'),energy=document.querySelector('.energy-orb'),hero=entity('hero');
   const heroRect=portraitRect(hero)||hero?.getBoundingClientRect(),counterRect=counter?.getBoundingClientRect(),pileRect=pile?.getBoundingClientRect(),energyRect=energy?.getBoundingClientRect();
   const heroAnchor=['窑火回炼','拾灰秤','封火匣','回环炭芯'].includes(name),pulseAnchor=name==='脉鸣铃'||name==='灰脉刻盘';
   const rect=(heroAnchor?heroRect:pulseAnchor?(name==='脉鸣铃'?energyRect:pileRect):counterRect)||heroRect||counterRect||pileRect||energyRect;if(!rect)return;
   if(qualityIndex===2){ring(spec.kind,rect,spec.color,58,280,0);cueLabel(spec.kind+'-label',spec.label,rect,spec.color,18);return;}
   const wide=['窑火回炼','拾灰秤','封火匣','回环炭芯'].includes(name),width=wide?88:name==='封火匣'?78:72,height=wide?52:44;
   const orbit=fxNode(spec.kind,rect,610,{width:width+'px',height:height+'px',border:'1px solid '+spec.color,borderRadius:'50%',background:'radial-gradient(ellipse,transparent 55%, '+spec.color+'18 72%, transparent 82%)',boxShadow:'0 0 13px '+spec.color+'55',transform:'translate(-50%,-50%) rotate(-24deg) scale(.6)',opacity:'0'});
   if(orbit)motion(orbit,[{opacity:0,transform:'translate(-50%,-50%) rotate(-24deg) scale(.58)',offset:0},{opacity:.82,transform:'translate(-50%,-50%) rotate(32deg) scale(1.02)',offset:.3},{opacity:.44,transform:'translate(-50%,-50%) rotate(112deg) scale(1.1)',offset:.68},{opacity:0,transform:'translate(-50%,-50%) rotate(176deg) scale(1.3)',offset:1}],520,CARD_EASE,'forwards');
   if(name==='余烬回环'){if(counterRect&&heroRect)particleLine(counterRect,heroRect,'shard',36);ring('ember-loop-return',counterRect||rect,'rgba(196,216,191,.78)',66,420,35);}
   else if(name==='回薪扣'){if(pileRect&&counterRect)particleLine(pileRect,counterRect,'gold',28);}
   else if(name==='窑火回炼')ring('kiln-echo-shield',rect,'rgba(230,211,164,.78)',86,410,45);
   else if(name==='拾灰秤'){if(pileRect&&heroRect)particleLine(pileRect,heroRect,'shard',34);if(pileRect)ring('salvage-scale-source',pileRect,'rgba(185,214,209,.72)',52,360,0);ring('salvage-scale-shield',rect,'rgba(185,214,209,.82)',92,430,54);}
   else if(name==='封火匣'){if(counterRect&&heroRect)particleLine(counterRect,heroRect,'ember',42);if(counterRect)ring('casket-source',counterRect,'rgba(227,180,119,.72)',56,360,0);ring('casket-shield',rect,'rgba(227,180,119,.82)',96,440,64);}
   else if(name==='脉鸣铃'){if(counterRect&&energyRect)particleLine(counterRect,energyRect,'light',28);if(energyRect){ring('pulsebell-wave',energyRect,'rgba(231,213,154,.82)',54,350,0);ring('pulsebell-wave',energyRect,'rgba(231,213,154,.48)',78,430,74);}}
   else if(name==='回环炭芯'){if(counterRect&&heroRect)particleLine(counterRect,heroRect,'ember',42);if(counterRect)ring('loopcinder-core',counterRect,'rgba(221,180,124,.7)',52,360,0);ring('loopcinder-shield',rect,'rgba(221,180,124,.78)',84,410,50);}
   else if(name==='灰脉刻盘'){if(counterRect&&pileRect)particleLine(counterRect,pileRect,'shard',38);ring('ashdial-recovery',rect,'rgba(183,211,200,.74)',64,410,30);}
   cueLabel(spec.kind+'-label',spec.label,rect,spec.color,45);
  }
  function pulseLoopBeat(rect){
   tick('pulseLoop');if(reduced)return;
   const counter=document.querySelector('.ember-count'),pile=document.querySelector('.resources .pile-btn'),counterRect=counter?.getBoundingClientRect()||rect,pileRect=pile?.getBoundingClientRect();if(!counterRect)return;
   if(qualityIndex===2){ring('pulse-loop-echo',counterRect,'rgba(183,211,200,.78)',64,300,0);cueLabel('pulse-loop-echo-label','脉冲回环 · 再燃回响',counterRect,'#c4ddd2',20);return;}
   const orbit=fxNode('pulse-loop-echo',counterRect,560,{width:'76px',height:'48px',border:'1px solid rgba(183,211,200,.82)',borderRadius:'50%',background:'conic-gradient(from 35deg,transparent 0 18%,rgba(190,220,207,.62) 28%,transparent 42% 66%,rgba(231,195,132,.72) 78%,transparent 90%)',boxShadow:'0 0 13px rgba(183,211,200,.35)',transform:'translate(-50%,-50%) rotate(0deg) scale(.62)',opacity:'0'});
   if(orbit)motion(orbit,[{opacity:0,transform:'translate(-50%,-50%) rotate(0deg) scale(.62)',offset:0},{opacity:.85,transform:'translate(-50%,-50%) rotate(-92deg) scale(1)',offset:.34},{opacity:.48,transform:'translate(-50%,-50%) rotate(-248deg) scale(1.08)',offset:.72},{opacity:0,transform:'translate(-50%,-50%) rotate(-360deg) scale(1.24)',offset:1}],480,CARD_EASE,'forwards');
   if(pileRect)particleLine(pileRect,counterRect,'shard',58);ring('pulse-loop-return',counterRect,'rgba(196,216,191,.72)',58,380,58);cueLabel('pulse-loop-echo-label','脉冲回环 · 再燃回响',counterRect,'#c4ddd2',48);
  }
  function emberPulseBeat(rect){
   tick('emberPulse');if(reduced)return;const counter=document.querySelector('.ember-count'),energy=document.querySelector('.energy-orb'),pile=document.querySelector('.resources .pile-btn'),source=counter?.getBoundingClientRect()||rect,target=energy?.getBoundingClientRect()||rect;if(!source)return;
   if(qualityIndex===2){ring('ember-pulse-wave',source,'rgba(182,216,185,.72)',72,260,0);cueLabel('ember-pulse-label','余烬脉冲 · +1能量 · 抽1',target,'#d4e6c2',0);return;}
   ring('ember-pulse-source',source,'rgba(255,224,159,.86)',58,300,0);ring('ember-pulse-wave',source,'rgba(182,216,185,.72)',92,430,42);burst(source.left+source.width/2,source.top+source.height*.5,5,'light',{rise:true,gravity:-5});if(energy)particleLine(source,target,'shard',36);if(pile&&energy)particleLine(target,pile.getBoundingClientRect(),'gold',118);motion(energy||counter,[{transform:'scale(1)',filter:'brightness(1)',offset:0},{transform:'scale(1.16)',filter:'brightness(1.35)',offset:.28},{transform:'scale(.98)',filter:'brightness(1.05)',offset:.7},{transform:'scale(1)',filter:'brightness(1)',offset:1}],360,CARD_BOUNCE,'none');cueLabel('ember-pulse-label','余烬脉冲 · +1能量 · 抽牌',target,'#d4e6c2',54);try{E.audio.duck(.82,300);}catch(e){}
  }
 function burst(x,y,n,kind,opts){if(reduced)return;opts=opts||{};const mobile=innerWidth<900,scaled=Math.floor(n*(mobile?.72:1)*qualityTiers[qualityIndex].transientScale*resourceScale),count=Math.min(mobile?10:16,sparkLimit()-sparkParticles.length,activeFxLimit()-activeFx.size-sparkParticles.length,Math.max(0,scaled)),color=sparkColor(kind),sprite=count>0?sparkSprite(color):null;if(!count||!sprite||!ensureSparkCanvas())return;const started=performance.now();let reused=0;for(let i=0;i<count;i++){const cached=sparkPool.pop(),p=cached||{},angle=opts.rise?(-Math.PI*.78+Math.random()*.48):Math.random()*Math.PI*2,speed=(opts.rise?26:20)+Math.random()*(opts.rise?42:54),width=2+Math.random()*2.1,height=4+Math.random()*5.5;if(cached)reused++;p.x=x;p.y=y;p.dx=Math.cos(angle)*speed+(opts.wind||0);p.dy=Math.sin(angle)*speed+(opts.gravity||20)+((opts.rise?-18:0));p.gravity=opts.gravity||20;p.width=width*3.6;p.height=height*2.2;p.life=360+Math.random()*260;p.started=started;p.alpha=.54+Math.random()*.4;p.rotation=Math.random()*90-45;p.sprite=sprite;sparkParticles.push(p);}metrics.sparkSpawned=(metrics.sparkSpawned||0)+count;metrics.sparkPoolHits=(metrics.sparkPoolHits||0)+reused;startSparkFrame();}
 function particleLine(a,b,kind,delay){if(reduced||!a||!b)return null;const x1=a.left+a.width/2,y1=a.top+a.height/2,x2=b.left+b.width/2,y2=b.top+b.height/2,dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);if(len<12)return null;const el=fxNodeElement(),angle=Math.atan2(dy,dx),color=sparkColor(kind);el.className='v5-projectile v6-trail streak-'+kind;el.dataset.fx='streak-'+kind;Object.assign(el.style,{position:'fixed',left:x1+'px',top:y1+'px',width:len+'px',height:'3px',zIndex:'14520',pointerEvents:'none',transformOrigin:'0 50%',transform:'rotate('+angle+'rad) scaleX(.02)',borderRadius:'100%',background:'linear-gradient(90deg,transparent 0%,rgba(255,247,219,.88) 36%,'+color+' 67%,transparent 100%)',boxShadow:'0 0 7px '+color,opacity:'0',willChange:'transform,opacity',mixBlendMode:'screen'});document.body.appendChild(el);motion(el,[{transform:'rotate('+angle+'rad) scaleX(.02)',opacity:0,offset:0},{transform:'rotate('+angle+'rad) scaleX(.38)',opacity:.6,offset:.24},{transform:'rotate('+angle+'rad) scaleX(1)',opacity:.82,offset:.6},{transform:'rotate('+angle+'rad) scaleX(1.12)',opacity:0,offset:1}],320,'cubic-bezier(.16,.84,.24,1)','forwards',delay||0);return track(el,380+(delay||0));}
 function portraitRect(el){if(el&&renderEntities&&el.dataset&&renderEntities.get(el.dataset.entity)===el&&portraitRects.has(el.dataset.entity))return portraitRects.get(el.dataset.entity);const p=el&&el.querySelector('.portrait');return p&&p.getBoundingClientRect();}
 function dissolveGhost(img){const r=img.getBoundingClientRect();if(!r.width||!r.height)return;img.classList.add('fx-dissolve-silhouette');img.dataset.fx='dissolve-silhouette';img.setAttribute('aria-hidden','true');Object.assign(img.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',maxWidth:'none',margin:'0',zIndex:'14512',pointerEvents:'none',objectFit:'contain',objectPosition:'center bottom',filter:'grayscale(.2) sepia(.22) brightness(1.78) contrast(1.14) drop-shadow(0 0 12px #ec9754d9)',mixBlendMode:'normal',willChange:'transform,opacity',transformOrigin:'50% 85%',opacity:'.94'});document.body.appendChild(img);track(img,720);}
 function portraitScale(img){const compact=innerHeight<=450,hero=!!img.closest('.hero');return compact?(hero?1.12:1.08):(hero?1.17:1.13);}
 function idle(el){if(reduced||!el||el.closest('.dead'))return;const img=el.querySelector('.portrait img');if(!img||idleMotions.has(img))return;try{const scale=portraitScale(img),a=img.animate([{transform:'translateY(0) scale('+scale+')',opacity:1},{transform:'translateY(-1.5px) scale('+(scale*1.006)+')',opacity:1},{transform:'translateY(0) scale('+scale+')',opacity:1}],{duration:4300+Math.random()*800,easing:'ease-in-out',iterations:Infinity});idleMotions.set(img,a);if(qualityIndex===2)a.pause();}catch(e){}}
 function cleanupIdle(){for(const [img,a] of idleMotions){if(!img.isConnected){a.cancel();idleMotions.delete(img);}}}
 function castPose(target,skill){if(reduced||!target)return;const actor=entity('hero'),portrait=actor&&actor.querySelector('.portrait');if(!portrait)return;const targetRect=target.getBoundingClientRect(),heroRect=portrait.getBoundingClientRect(),dir=Math.sign(targetRect.left-heroRect.left)||1;if(skill)motion(portrait,[{transform:'translate(0,0) rotate(0deg) scale(1)',offset:0},{transform:'translate('+(-dir*4)+'px,4px) rotate('+(-dir*2)+'deg) scale(.99,1.015)',offset:.2},{transform:'translate('+(dir*5)+'px,-1px) rotate('+(dir*3)+'deg) scale(1.015,.99)',offset:.56},{transform:'translate(0,0) rotate(0deg) scale(1)',offset:1}],330,'cubic-bezier(.16,.86,.24,1)');}
 function releaseHold(){
  clearTimeout(hitStopTimer);
  if(heldField)heldField.classList.remove('hit-stop');
  for(const [img,a] of idleMotions)if(img.isConnected&&qualityIndex!==2&&a.playState==='paused')a.play();
  heldField=null;holdUntil=0;
 }
 function hitStop(size){
  if(reduced)return;
  const field=document.querySelector('.battlefield');if(!field)return;
  if(heldField&&heldField!==field)releaseHold();
  heldField=field;field.classList.add('hit-stop');tick('hitStop');
  for(const a of idleMotions.values())if(a.playState==='running')a.pause();
  // Only the actors hold. Rules, the interface, numbers and particles keep moving.
  const now=performance.now();holdUntil=Math.max(holdUntil,now+holdMs[size]);
  clearTimeout(hitStopTimer);hitStopTimer=setTimeout(releaseHold,holdUntil-now);
 }
 function shake(kind,dir=1,delay=0){
  if(reduced)return;
  const field=document.querySelector('.battlefield');if(!field)return;tick('shake');
  const [amplitude,duration]=({boss:[4.6,242],heavy:[3.7,206],medium:[2.4,168],light:[1.28,132]})[kind];
  const a=amplitude*(innerWidth<900?.84:1);
  const frame=(offset,x,y)=>({offset,transform:'translate3d('+(dir*x*a)+'px,'+(y*a)+'px,0)'});
  motion(field,[frame(0,0,0),frame(.105,1,-.32),frame(.29,-.61,.26),frame(.49,.34,-.14),
   frame(.71,-.13,.06),frame(1,0,0)],duration,'linear','none',delay);
 }
 function whiteFlash(el){if(reduced)return;const r=portraitRect(el);if(!r)return;const f=fxNode('white-flash',r,85,{width:r.width+'px',height:r.height+'px',borderRadius:'46% 46% 30% 30%',background:'radial-gradient(ellipse,#fffdf0 0,#fff2d5a8 36%,#fff0d51c 66%,transparent 80%)',opacity:'0',mixBlendMode:'screen'});if(f)motion(f,[{opacity:0,transform:'translate(-50%,-50%) scale(.96)',offset:0},{opacity:.88,transform:'translate(-50%,-50%) scale(1.015)',offset:.18},{opacity:0,transform:'translate(-50%,-50%) scale(1.08)',offset:1}],60,'cubic-bezier(.18,.8,.24,1)','forwards');}
 function impactCore(rect,size,color){const r=portraitRect(rect&&rect.node)||rect;if(!r)return;const s=[38,48,60,76][Math.min(3,size||0)],warm=color==='#ffc17a',core=fxNode('impact-core',r,88,{width:s+'px',height:s+'px',borderRadius:'50%',background:warm?'radial-gradient(circle,#fffdf0 0,#fff0bc 18%,rgba(255,201,102,.9) 36%,rgba(226,112,47,.34) 61%,transparent 78%)':'radial-gradient(circle,#fffdf0 0,#fff5df 18%,rgba(244,220,174,.82) 36%,rgba(191,178,151,.28) 61%,transparent 78%)',opacity:'0'});if(core)motion(core,[{opacity:0,transform:'translate(-50%,-50%) scale(.52)',offset:0},{opacity:.96,transform:'translate(-50%,-50%) scale(1)',offset:.2},{opacity:0,transform:'translate(-50%,-50%) scale(1.55)',offset:1}],60,'cubic-bezier(.18,.82,.25,1)','forwards');}
 function impactWindup(rect,size,color){const d=42+(size||0)*12,node=fxNode('impact-windup',rect,108,{width:d+'px',height:d+'px',border:'1px solid '+color,borderRadius:'50%',background:'radial-gradient(circle,transparent 38%,rgba(255,240,205,.1) 52%,transparent 72%)',boxShadow:'0 0 9px '+color,opacity:'0'});if(node)motion(node,[{opacity:0,transform:'translate(-50%,-50%) scale(.58)',offset:0},{opacity:.24,transform:'translate(-50%,-50%) scale(.78)',offset:.38},{opacity:.12,transform:'translate(-50%,-50%) scale(.96)',offset:.72},{opacity:0,transform:'translate(-50%,-50%) scale(1.05)',offset:1}],64,'cubic-bezier(.16,.78,.24,1)','forwards');}
 function slashArc(rect,size){
  const w=[150,176,206,238][Math.min(3,size||0)],h=[94,110,132,158][Math.min(3,size||0)],el=fxNode('slash',rect,390,{width:w+'px',height:h+'px',border:'0',borderRadius:'0',background:'transparent',opacity:'0',mixBlendMode:'screen'});
  if(!el)return;
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 220 130');svg.setAttribute('width','100%');svg.setAttribute('height','100%');svg.style.overflow='visible';
  const defs=document.createElementNS(ns,'defs'),grad=document.createElementNS(ns,'linearGradient');
  grad.setAttribute('id','slash-'+Math.random().toString(36).slice(2));grad.setAttribute('x1','0');grad.setAttribute('x2','1');defs.appendChild(grad);
  [['0%','#bd7650'],['34%','#f0c28c'],['57%','#fff4d4'],['78%','#ffc267'],['100%','#b95743']].forEach(pair=>{const stop=document.createElementNS(ns,'stop');stop.setAttribute('offset',pair[0]);stop.setAttribute('stop-color',pair[1]);grad.appendChild(stop);});svg.appendChild(defs);
  const blade=document.createElementNS(ns,'path');blade.setAttribute('d','M9 114 C31 72 54 35 103 16 C142 1 181 14 211 36 C177 28 145 25 119 34 C74 49 43 82 9 114 Z');blade.setAttribute('fill','url(#'+grad.id+')');blade.setAttribute('opacity','.9');svg.appendChild(blade);
  const tail=document.createElementNS(ns,'path');tail.setAttribute('d','M8 116 C51 42 119 13 209 35');tail.setAttribute('fill','none');tail.setAttribute('stroke','url(#'+grad.id+')');tail.setAttribute('stroke-width','2.5');tail.setAttribute('stroke-linecap','round');tail.setAttribute('opacity','.72');svg.appendChild(tail);
  const core=document.createElementNS(ns,'path');core.setAttribute('d','M12 109 C61 45 132 16 201 34');core.setAttribute('fill','none');core.setAttribute('stroke','#fff4d4');core.setAttribute('stroke-width','1.4');core.setAttribute('stroke-linecap','round');core.setAttribute('opacity','.62');svg.appendChild(core);el.appendChild(svg);
  motion(tail,[{opacity:0,offset:0},{opacity:.72,offset:.32},{opacity:.52,offset:.64},{opacity:0,offset:1}],260,'cubic-bezier(.16,.76,.24,1)','forwards',70);
  motion(core,[{opacity:0,offset:0},{opacity:.68,offset:.38},{opacity:.4,offset:.68},{opacity:0,offset:1}],210,'cubic-bezier(.16,.76,.24,1)','forwards',82);
  motion(el,[{transform:'translate(-50%,-50%) rotate(-31deg) scale(.74,.7)',opacity:0,offset:0},{transform:'translate(-50%,-50%) rotate(-27deg) scale(.82,.75)',opacity:.2,offset:.12},{transform:'translate(-50%,-50%) rotate(-5deg) scale(1.04,1.02)',opacity:1,offset:.4},{transform:'translate(-50%,-50%) rotate(13deg) scale(1.2,.9)',opacity:.62,offset:.7},{transform:'translate(-50%,-50%) rotate(22deg) scale(1.3,.8)',opacity:0,offset:1}],300,'cubic-bezier(.12,.88,.22,1)','forwards',24);
  return el;
 }

 function attackPose(f,el){if(reduced)return;const from=entity(f.source)||entity('hero'),ap=from&&from.querySelector('.portrait'),to=portraitRect(el);if(!ap||!to)return;const a=ap.getBoundingClientRect(),c=center(to),p=center(a),dx=Math.max(-24,Math.min(24,(c.x-p.x)*.14)),dy=Math.max(-10,Math.min(10,(c.y-p.y)*.12)),sign=Math.sign(dx)||1;motion(ap,[{transform:'translate(0,0) rotate(0deg) scale(1)',offset:0},{transform:'translate('+(-sign*3)+'px,5px) rotate('+(-sign*1.5)+'deg) scale(.985,1.035)',offset:.18},{transform:'translate('+dx+'px,'+dy+'px) rotate('+(sign*2.5)+'deg) scale(1.025,.98)',offset:.48},{transform:'translate('+(dx*.45)+'px,'+(dy*.3)+'px) rotate('+(sign*1)+'deg) scale(1.008,.995)',offset:.72},{transform:'translate(0,0) rotate(0deg) scale(1)',offset:1}],295,'cubic-bezier(.14,.88,.22,1)');}
 function recoil(el,sign,size){const img=el&&el.querySelector('.portrait img');if(!img||reduced)return;const scale=portraitScale(img);motion(img,[{transform:'translateX(0) rotate(0deg) scale('+scale+')',offset:0},{transform:'translateX('+(sign*3)+'px) rotate('+(sign*-2)+'deg) scale('+(scale*1.035)+','+(scale*.96)+')',offset:.22},{transform:'translateX('+(sign*-2)+'px) rotate('+(sign*1.2)+'deg) scale('+(scale*.99)+','+(scale*1.015)+')',offset:.54},{transform:'translateX(0) rotate(0deg) scale('+scale+')',offset:1}],250+size*22,'cubic-bezier(.16,.82,.24,1)');}
 function impact(f,rect,el){const amount=Number(f.n)||0,size=f.tier==='ultimate'?3:f.tier==='ember'||amount>=25?2:amount>=14?1:0,targetRect=portraitRect(el)||rect,run=E.UI&&E.UI.run,enemy=run&&run.battle&&run.battle.enemies&&run.battle.enemies.find(e=>e.uid===f.target),killed=!!(enemy&&enemy.hp<=0),boss=!!(run&&run.current&&run.current.type==='boss');
  if(f.attack){attackPose(f,el);slashArc(targetRect,size);sound('slash',48);}
  if(amount===0){const aura=ring('shield',targetRect,'rgba(178,220,228,.9)',92,390,18);if(aura)aura.style.boxShadow='0 0 18px rgba(175,225,231,.65)';sound('block',36);setTimeout(()=>hitStop(0),48);return;}
  const color=f.tier==='ember'?'#ffc17a':'#f3dfb5',onset=f.attack?90:66;if(!f.attack)impactWindup(targetRect,size,color);setTimeout(()=>{if(el&&!el.isConnected)return;impactCore({node:el},size,color);ring('shockwave',targetRect,f.tier==='ember'?'rgba(255,166,90,.9)':'rgba(244,220,174,.82)',62+size*22,300,0);burst(targetRect.left+targetRect.width/2,targetRect.top+targetRect.height*.42,7+size*3,f.tier==='ember'?'ember':'gold',{gravity:20});whiteFlash(el);recoil(el,f.target==='hero'?-1:1,size);sound('hit',0);setTimeout(()=>hitStop(size),4);shake(killed?(boss?'boss':'heavy'):size?'medium':'light');pulseLantern(f.tier==='ember'?'ember':'gold');if(f.target==='hero')screenFlash('hurt',210);if(killed)ring('kill-wave',targetRect,boss?'rgba(245,199,139,.9)':'rgba(227,177,122,.78)',82+size*16,430,60);},onset);
 }
 function sparkStream(sx,sy,dx,dy,color){if(reduced)return;const base=innerWidth<900?4:6,count=Math.min(base,Math.floor(base*qualityTiers[qualityIndex].transientScale),FX_CAP-activeFx.size);for(let i=0;i<count;i++){const el=document.createElement('i'),curl=(i%2?1:-1)*(9+i*2),rise=5+i*3;Object.assign(el.style,{position:'fixed',left:sx+'px',top:sy+'px',width:(3+Math.random()*2)+'px',height:(6+Math.random()*4)+'px',zIndex:'15031',pointerEvents:'none',borderRadius:'70% 35% 70% 35%',background:'linear-gradient(180deg,#fff2be,'+color+' 55%,#a34f39)',boxShadow:'0 0 8px '+color,opacity:'0',transform:'translate(-50%,-50%) rotate(-25deg) scale(.7)',willChange:'transform,opacity',mixBlendMode:'screen'});document.body.appendChild(el);track(el,470+i*34);motion(el,[{opacity:0,transform:'translate(-50%,-50%) rotate(-25deg) scale(.7)',offset:0},{opacity:.9,transform:'translate(calc(-50% + '+(dx*.38-curl)+'px),calc(-50% + '+(dy*.38-rise)+'px)) rotate(28deg) scale(1)',offset:.42},{opacity:.55,transform:'translate(calc(-50% + '+(dx*.72+curl)+'px),calc(-50% + '+(dy*.72-rise*1.8)+'px)) rotate(114deg) scale(.72)',offset:.74},{opacity:0,transform:'translate('+dx+'px,'+dy+'px) rotate(220deg) scale(.12)',offset:1}],360+i*22,'cubic-bezier(.12,.72,.23,1)','forwards',i*30);}}
 function igniteEdges(card){if(!card||reduced)return;const edges=[['top','scaleX'],['right','scaleY'],['bottom','scaleX'],['left','scaleY']];for(let i=0;i<edges.length;i++){const edge=document.createElement('i'),side=edges[i][0],axis=edges[i][1];Object.assign(edge.style,{position:'absolute',zIndex:'8',pointerEvents:'none',background:'linear-gradient(90deg,transparent,#fff0b9,#ff9b46,#d95234,transparent)',boxShadow:'0 0 8px #ed713a',opacity:'0',transformOrigin:side==='right'?'50% 0':side==='bottom'?'100% 50%':side==='left'?'50% 100%':'0 50%',transform:axis==='scaleX'?'scaleX(0)':'scaleY(0)'});if(side==='top'||side==='bottom'){edge.style.left='2%';edge.style.width='96%';edge.style.height='3px';edge.style[side]='2px';}else{edge.style.top='2%';edge.style.height='96%';edge.style.width='3px';edge.style[side]='2px';}card.appendChild(edge);track(edge,450+i*28);const end=axis==='scaleX'?'scaleX(1)':'scaleY(1)';motion(edge,[{opacity:0,transform:axis==='scaleX'?'scaleX(0)':'scaleY(0)',offset:0},{opacity:.95,transform:end,offset:.66},{opacity:0,transform:end,offset:1}],230,'cubic-bezier(.13,.82,.22,1)','forwards',i*34);}}
 function playPose(skill,target){const actor=entity('hero');if(!actor)return;castPose(target,skill);}
 function cloneCard(uid,kind,target,empowered,skill,stagger){const card=[...document.querySelectorAll('.hand [data-card]')].find(el=>el.dataset.card===String(uid));if(!card||reduced)return;const a=card.getBoundingClientRect(),clone=card.cloneNode(true);clone.classList.remove('selected','tutorial-highlight','empower-ready');clone.classList.add('flying-card','fx-card-'+kind);if(empowered)clone.classList.add('empowered-projectile');clone.removeAttribute('data-card');clone.setAttribute('aria-hidden','true');Object.assign(clone.style,{position:'fixed',left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px',margin:'0',zIndex:'15030',pointerEvents:'none',transformOrigin:'50% 54%',overflow:'hidden',willChange:'transform,opacity',boxShadow:kind==='burn'?'0 0 25px #ed783c,0 10px 28px #000b':'0 0 20px #f2c57a66,0 10px 28px #000b'});document.body.appendChild(clone);track(clone,kind==='burn'?740:kind==='discard'?520:600);
  let dest=target;if(kind==='burn')dest=document.querySelector('.ember-count');if(typeof dest==='string')dest=entity(dest);const b=dest&&dest.getBoundingClientRect()||document.querySelector('.battlefield')?.getBoundingClientRect(),sx=a.left+a.width/2,sy=a.top+a.height*.43,dx=b?b.left+b.width/2-sx:0,dy=b?b.top+b.height/2-sy:-90;
  if(kind==='burn'){igniteEdges(clone);fxNode('ember-flare',{left:sx-20,top:sy-24,width:40,height:48},380,{width:'54px',height:'64px',background:'radial-gradient(ellipse,#fff0bf 0,#ffad4f88 28%,#dc542e2a 56%,transparent 76%)',opacity:'0'});burst(sx,sy,7,'ember',{rise:true,gravity:-6});}
  particleLine({left:sx-1,top:sy-1,width:2,height:2},b||{left:sx+dx,top:sy+dy,width:2,height:2},kind==='burn'||empowered?'ember':'gold',(kind==='burn'?85:28)+(stagger||0));
  if(kind==='burn')setTimeout(()=>sparkStream(sx,sy,dx,dy,'#f4a05c'),105);
  if(kind==='play')playPose(!!skill,dest);
  const frames=kind==='burn'?[{transform:'translate(0,0) rotate(0deg) scale(1)',opacity:1,offset:0},{transform:'translate(-2px,6px) rotate(-3deg) scale(1.015)',opacity:1,offset:.18},{transform:'translate('+(dx*.24)+'px,'+(dy*.24-12)+'px) rotate(-5deg) scale(.96)',opacity:1,offset:.38},{transform:'translate('+(dx*.68)+'px,'+(dy*.68-20)+'px) rotate(-13deg) scale(.72)',opacity:.92,offset:.75},{transform:'translate('+dx+'px,'+dy+'px) rotate(-24deg) scale(.2)',opacity:0,offset:1}]:kind==='discard'?[{transform:'translate(0,0) rotate(0deg) scale(1)',opacity:1,offset:0},{transform:'translate(-3px,4px) rotate(-4deg) scale(1.02)',opacity:1,offset:.13},{transform:'translate('+dx+'px,'+dy+'px) rotate(18deg) scale(.3)',opacity:0,offset:1}]:[{transform:'translate(0,0) rotate(0deg) scale(1)',opacity:1,offset:0},{transform:'translate(-2px,7px) rotate(-4deg) scale(.96)',opacity:1,offset:.12},{transform:'translate('+(dx*.37)+'px,'+(dy*.37-24)+'px) rotate(7deg) scale(.93)',opacity:1,offset:.48},{transform:'translate('+(dx*.84)+'px,'+(dy*.84-5)+'px) rotate(15deg) scale(.55)',opacity:.9,offset:.82},{transform:'translate('+dx+'px,'+dy+'px) rotate(21deg) scale(.16)',opacity:0,offset:1}];
  const duration=kind==='burn'?590:kind==='discard'?360:430,anim=motion(clone,frames,duration,'cubic-bezier(.14,.82,.23,1)','forwards',stagger||0);if(kind==='burn'){setTimeout(()=>{const counter=document.querySelector('.ember-count');if(counter){counter.classList.add('ember-charge');motion(counter,[{transform:'scale(1)',opacity:1},{transform:'scale(1.16)',opacity:1,offset:.38},{transform:'scale(.99)',opacity:1,offset:.74},{transform:'scale(1)',opacity:1}],320,'cubic-bezier(.16,1.2,.3,1)');setTimeout(()=>counter.classList.remove('ember-charge'),520);}pulseLantern('ember');sound('fire');},duration-85);if(anim)anim.onfinish=()=>{clone.style.visibility='hidden';};}}
 function cardData(uid){const b=E.UI&&E.UI.run&&E.UI.run.battle;if(!b)return null;const c=[...(b.hand||[]),...(b.discard||[]),...(b.exhaust||[]),...(b.draw||[])].find(x=>String(x.uid)===String(uid));return c&&(E.cards[c.id]||E.getCard&&E.getCard(c))||null;}
 function label(f,rect,offset){if(!rect)return null;const n=Number(f.n)||0,big=f.type==='damage'&&(n>=14||f.tier==='ember'||f.tier==='ultimate'),el=document.createElement('span'),names=E.statusNames||{},icons=E.statusIcons||{};el.className='damage-float float-'+f.type+(big?' big-hit':'')+(f.tier==='ultimate'?' ultimate-hit':'');let text;if(f.type==='status')text=(icons[f.status]||'✧')+' '+(names[f.status]||'')+' +'+f.n;else if(f.apply)text='+'+f.n+' '+(f.type==='poison'?'中毒':'灼烧');else if(f.type==='heal')text='+'+f.n;else if(f.type==='block')text='⬡ +'+f.n;else if(f.type==='damage'&&n===0)text='格挡';else text=typeof f.n==='number'?(n===0?'格挡':'−'+n):f.n;el.textContent=text;const x=rect.left+rect.width/2+(offset%3-1)*16,y=rect.top+rect.height*.3-(offset%4)*12,color=f.type==='poison'?'#c8e5a5':f.type==='burn'||f.type==='ember'?'#ffd08b':f.type==='block'?'#c5e3e8':f.type==='heal'?'#d4e6b0':f.type==='status'?'#e4d5b3':'#f3dfc0';Object.assign(el.style,{position:'fixed',left:Math.max(44,Math.min(innerWidth-44,x))+'px',top:y+'px',zIndex:'15001',pointerEvents:'none',whiteSpace:'nowrap',fontFamily:'Georgia,serif',fontSize:(big?'34px':f.type==='status'?'16px':'23px'),fontWeight:'800',color:color,textShadow:'0 2px 3px #0a100d,0 0 11px #18110b',transform:'translate(-50%,0) scale(.72)',opacity:reduced?'1':'0',willChange:'transform,opacity'});document.body.appendChild(el);if(!reduced)motion(el,[{transform:'translate(-50%,9px) scale(.68)',opacity:0,offset:0},{transform:'translate(-50%,-2px) scale(1.16)',opacity:1,offset:.15},{transform:'translate(-50%,0) scale(.96)',opacity:1,offset:.27},{transform:'translate(-50%,-1px) scale(1.015)',opacity:1,offset:.4},{transform:'translate(-50%,-6px) scale(1)',opacity:1,offset:.64},{transform:'translate(-50%,-27px) scale(.94)',opacity:0,offset:1}],big?880:740,'cubic-bezier(.16,.82,.22,1)','forwards');track(el,big?1000:870);if(big&&!reduced)ring('number-ring',rect,'rgba(255,219,151,.78)',84,390,35);return el;}
 function pulseLantern(kind){if(reduced)return;const combat=document.querySelector('.combat');if(!combat)return;const rect=combat.getBoundingClientRect(),color=kind==='toxic'?'rgba(164,209,121,.22)':kind==='gold'?'rgba(232,210,155,.22)':'rgba(235,137,78,.24)',el=fxNode('lantern-pulse',{left:rect.left+rect.width*.12,top:rect.top+rect.height*.1,width:rect.width*.76,height:rect.height*.82},620,{width:(rect.width*.76)+'px',height:(rect.height*.82)+'px',background:'radial-gradient(ellipse at 28% 62%,'+color+' 0,transparent 56%)',borderRadius:'0',opacity:'0',zIndex:'6'});if(el)motion(el,[{opacity:0,transform:'translate(-50%,-50%) scale(.96)',offset:0},{opacity:.76,transform:'translate(-50%,-50%) scale(1.015)',offset:.18},{opacity:.24,transform:'translate(-50%,-50%) scale(1.03)',offset:.55},{opacity:0,transform:'translate(-50%,-50%) scale(1.04)',offset:1}],470,'cubic-bezier(.14,.8,.22,1)','forwards');}
 function rewardShine(choice,delay){if(reduced||!choice)return;const card=choice.querySelector('.card');if(card){const shine=document.createElement('i');Object.assign(shine.style,{position:'absolute',top:'-20%',bottom:'-20%',left:'-65%',width:'48%',zIndex:'5',pointerEvents:'none',background:'linear-gradient(105deg,transparent 8%,#fff3d426 38%,#fff8d9b8 51%,#e7b96d30 64%,transparent 92%)',transform:'translateX(-120%) skewX(-14deg)',opacity:'0',willChange:'transform,opacity'});card.appendChild(shine);track(shine,960+delay);motion(shine,[{transform:'translateX(-120%) skewX(-14deg)',opacity:0,offset:0},{transform:'translateX(-25%) skewX(-14deg)',opacity:.85,offset:.3},{transform:'translateX(235%) skewX(-14deg)',opacity:0,offset:1}],540,'cubic-bezier(.16,.76,.24,1)','forwards',delay+145);}
  motion(choice,[{transform:'perspective(700px) rotateY(70deg) translateY(14px) scale(.95)',opacity:.15,offset:0},{transform:'perspective(700px) rotateY(-8deg) translateY(-3px) scale(1.015)',opacity:1,offset:.68},{transform:'perspective(700px) rotateY(2deg) translateY(1px) scale(.997)',opacity:1,offset:.84},{transform:'perspective(700px) rotateY(0deg) translateY(0) scale(1)',opacity:1,offset:1}],630,'cubic-bezier(.17,.87,.24,1)','forwards',delay);}
 function telegraphPulse(intent){if(!intent||reduced)return;const shifted=innerWidth<=700&&innerHeight<=450,base=shifted?'translate(-50%,-100%)':'translateX(-50%)';motion(intent,[{transform:base+' scale(.9)',opacity:.5,offset:0},{transform:base+' scale(1.09)',opacity:1,offset:.36},{transform:base+' scale(.98)',opacity:.9,offset:.68},{transform:base+' scale(1)',opacity:1,offset:1}],520,'cubic-bezier(.16,.88,.24,1)');}
 const intentKindName={attack:'攻击',guard:'格挡',charge:'蓄力',buff:'强化',debuff:'弱化',junk:'塞牌',summon:'召唤'};
 function syncStatusAuras(r){
  if(!r.battle)return;
  const all=[{uid:'hero',status:r.battle.status,block:r.battle.block},...r.battle.enemies];
  for(const e of all){
   const owner=entity(e.uid),portrait=owner&&owner.querySelector('.portrait');if(!portrait)continue;
   const status=e.status||{},active=Object.keys(status).filter(key=>Number(status[key])>0);if(e.block>0)active.push('block');
   let aura=portrait.querySelector('.v10-status-aura');
   if(!active.length){if(aura)aura.remove();continue;}
   if(!aura){aura=document.createElement('i');aura.className='v10-status-aura';aura.dataset.fx='status-aura';aura.setAttribute('aria-hidden','true');portrait.appendChild(aura);}
   const color=status.burn>0?'rgba(250,139,76,.56)':status.poison>0?'rgba(145,205,116,.48)':status.vulnerable>0?'rgba(209,133,116,.44)':status.weak>0?'rgba(171,150,130,.42)':e.block>0?'rgba(153,207,221,.48)':status.strength>0||status.dex>0||status.thorns>0?'rgba(237,198,119,.43)':'rgba(202,198,163,.34)';
   aura.dataset.status=[...new Set(active)].join(' ');aura.style.setProperty('--fx-status-color',color);
  }
 }
 function intentChangeCue(node,intent,newTurn){
  if(!node||reduced)return;const r=node.getBoundingClientRect();if(!r.width||!r.height)return;
  const cue=document.createElement('span'),name=intentKindName[intent&&intent.kind]||'意图';cue.className='v10-intent-change';cue.dataset.fx='intent-change';cue.textContent=(newTurn?'新回合 · ':'意图变化 · ')+name;
  Object.assign(cue.style,{position:'fixed',left:Math.max(55,Math.min(innerWidth-55,r.left+r.width/2))+'px',top:Math.max(7,r.top-19)+'px',zIndex:'15040',pointerEvents:'none',whiteSpace:'nowrap',fontFamily:'Georgia,serif',fontSize:'11px',fontWeight:'800',letterSpacing:'.06em',color:'#f0d39a',textShadow:'0 1px 3px #111,0 0 8px #d58b50',opacity:'0',transform:'translate(-50%,5px) scale(.92)',willChange:'transform,opacity'});
  document.body.appendChild(cue);motion(cue,[{opacity:0,transform:'translate(-50%,5px) scale(.92)',offset:0},{opacity:.95,transform:'translate(-50%,-2px) scale(1.04)',offset:.24},{opacity:.86,transform:'translate(-50%,0) scale(1)',offset:.58},{opacity:0,transform:'translate(-50%,-8px) scale(.98)',offset:1}],520,CARD_EASE,'forwards');track(cue,560);tick('intentChange');
 }
 function trackIntentChanges(r){
  if(!r.battle)return;const seen=new Set(),turn=r.battle.turn;
  for(const enemy of r.battle.enemies){
   const node=entity(enemy.uid)?.querySelector('.intent');if(!node)continue;const i=enemy.intent||{},key=[i.kind,i.n,i.hits,i.status,i.id].join('|'),old=intentSignals.get(enemy.uid);
   if(old&&old.key!==key){telegraphPulse(node);intentChangeCue(node,i,old.turn!==turn);}
   intentSignals.set(enemy.uid,{key,turn});seen.add(enemy.uid);
  }
  for(const uid of intentSignals.keys())if(!seen.has(uid))intentSignals.delete(uid);
 }

 function depthDrift(){if(reduced)return;const layers=[['.scene-layer.far',-1.2],['.scene-layer.middle',1.8],['.scene-layer.near',-2.4]];for(const [selector,dx] of layers){const layer=document.querySelector(selector);if(layer)motion(layer,[{transform:'translate3d(0,0,0) scale(1)',opacity:1},{transform:'translate3d('+dx+'px,-1px,0) scale(1.006)',opacity:1,offset:.68},{transform:'translate3d(0,0,0) scale(1)',opacity:1}],980,'cubic-bezier(.2,.76,.24,1)');}}
 function cleanupAtmosphere(){for(const animation of atmosphereMotions){const target=animation.effect&&animation.effect.target;if(!target||!target.isConnected){animation.cancel();atmosphereMotions.delete(animation);}}}
 function ensureAtmosphere(){
  if(reduced)return;cleanupAtmosphere();const combat=document.querySelector('.combat');if(!combat||combat.dataset.fxAtmosphere)return;combat.dataset.fxAtmosphere='v11';
  const layer=document.createElement('div');layer.className='v6-atmosphere';Object.assign(layer.style,{position:'absolute',inset:'0',zIndex:'0',pointerEvents:'none',overflow:'hidden',contain:'paint'});
  const lamps=[{left:'-10%',bottom:'16%',width:'48%',height:'48%',background:'radial-gradient(ellipse,rgba(224,143,85,.12),transparent 66%)',duration:5100},{right:'-12%',top:'5%',width:'44%',height:'44%',background:'radial-gradient(ellipse,rgba(154,181,150,.075),transparent 68%)',duration:6200}];
  for(const o of lamps){const glow=document.createElement('i'),{duration,...style}=o;Object.assign(glow.style,{position:'absolute',pointerEvents:'none',borderRadius:'50%',mixBlendMode:'screen',willChange:'transform,opacity',...style});layer.appendChild(glow);try{const animation=glow.animate([{opacity:.52,transform:'scale(.985)'},{opacity:1,transform:'scale(1.015)'},{opacity:.62,transform:'scale(1)'}],{duration,easing:'ease-in-out',iterations:Infinity,direction:'alternate'});atmosphereMotions.add(animation);if(qualityIndex===2)animation.pause();}catch(e){}}
  combat.insertBefore(layer,combat.firstChild);
 }
  function fanDraw(f,index){if(reduced)return;const card=[...document.querySelectorAll('.hand [data-card]')].find(el=>el.dataset.card===String(f.card));if(!card)return;const pile=document.querySelector('.resources .pile-btn'),a=card.getBoundingClientRect(),p=pile&&pile.getBoundingClientRect(),sx=p?p.left+p.width/2:a.left+a.width*.72,sy=p?p.top+p.height/2:a.top+a.height+28,dx=sx-(a.left+a.width/2),dy=sy-(a.top+a.height/2),delay=Math.min(index,5)*43;motion(card,[{transform:'translate('+dx+'px,'+dy+'px) rotate(7deg) scale(.82)',opacity:.1,offset:0},{transform:'translate('+(dx*.4)+'px,'+(dy*.4-9)+'px) rotate(2deg) scale(.98)',opacity:.75,offset:.58},{transform:'translate(0,0) rotate(0deg) scale(1)',opacity:1,offset:1}],340,CARD_EASE,'none',delay);}
 function shuffleBeat(){
  tick('shuffle');if(reduced)return;
  const pile=document.querySelector('.resources .pile-btn'),rect=pile&&pile.getBoundingClientRect();if(!rect)return;
  cueLabel('shuffle-label','洗牌 · 灰烬回流',rect,'#d3c7a6',0);
  ring('shuffle-ring',rect,'rgba(207,197,163,.78)',78,420,0);
  const handRect=document.querySelector('.hand')?.getBoundingClientRect();if(handRect)particleLine(rect,handRect,'shard',44);
  burst(rect.left+rect.width/2,rect.top+rect.height/2,5,'ash',{rise:true,gravity:-5});
  sound('cardDraw',70,{pitch:.78,gain:.62});
 }
 function statusStackCue(icon,delta,key){if(reduced||!icon||delta<2)return;const r=icon.getBoundingClientRect(),el=document.createElement('span'),color=key==='burn'?'#ffc17a':key==='poison'?'#b8d69c':'#f0d39a';el.className='v11-status-stack';el.dataset.fx='status-stack';el.setAttribute('aria-hidden','true');el.textContent='+'+delta;Object.assign(el.style,{position:'fixed',left:Math.min(innerWidth-28,r.right+3)+'px',top:Math.max(4,r.top-7)+'px',zIndex:'15045',pointerEvents:'none',fontFamily:'Georgia,serif',fontSize:'13px',fontWeight:'900',color,textShadow:'0 1px 3px #101512,0 0 8px '+color,opacity:'0',transform:'translateY(4px) scale(.8)',willChange:'transform,opacity'});document.body.appendChild(el);motion(el,[{opacity:0,transform:'translateY(4px) scale(.8)',offset:0},{opacity:1,transform:'translateY(-2px) scale(1.15)',offset:.3},{opacity:.9,transform:'translateY(0) scale(1)',offset:.62},{opacity:0,transform:'translateY(-8px) scale(.96)',offset:1}],560,CARD_EASE,'forwards');track(el,600);}
 function markStatuses(r){
  if(!r.battle)return;
  const all=[{uid:'hero',status:r.battle.status,block:r.battle.block},...r.battle.enemies];
  for(const e of all){
   const el=entity(e.uid);if(!el)continue;const status=e.status||{};
   for(const key of ['poison','burn'])el.classList.toggle('has-'+key,(status[key]||0)>0);
   el.classList.toggle('has-block',e.block>0);const prior=priorStatuses.get(e.uid)||{};
   for(const [key,n] of Object.entries(status)){
    const delta=(Number(n)||0)-(Number(prior[key])||0);if(delta<=0)continue;
    const icon=el.querySelector('[data-status="'+key+'"]');if(!icon||reduced)continue;
    if(!['poison','burn'].includes(key)){motion(icon,[{transform:'scale(1)',opacity:.75},{transform:'scale(1.28)',opacity:1,offset:.34},{transform:'scale(1)',opacity:1}],350,'cubic-bezier(.16,.92,.24,1)');const ir=icon.getBoundingClientRect();burst(ir.left+ir.width/2,ir.top+ir.height/2,5,key==='weak'||key==='vulnerable'?'shard':'light');}
    statusStackCue(icon,delta,key);
   }
   priorStatuses.set(e.uid,Object.assign({},status));
  }
 }
 function updateVitals(r){if(!r.battle)return;const entries=[{uid:'hero',hp:r.hp,maxHp:r.maxHp,block:r.battle.block},...r.battle.enemies.map(e=>({uid:e.uid,hp:e.hp,maxHp:e.maxHp,block:e.block}))];for(const e of entries){const el=entity(e.uid),old=priorVitals.get(e.uid);if(el&&old){if(e.hp<old.hp){const bar=el.querySelector('.hp-track'),fill=bar&&bar.querySelector(':scope > i');if(bar&&fill&&!reduced){const ghost=document.createElement('b');ghost.className='hp-ghost';ghost.style.width=Math.max(0,Math.min(100,old.hp/Math.max(1,e.maxHp)*100))+'%';bar.insertBefore(ghost,bar.querySelector('span'));requestAnimationFrame(()=>{ghost.classList.add('draining');ghost.style.width=Math.max(0,Math.min(100,e.hp/Math.max(1,e.maxHp)*100))+'%';});setTimeout(()=>ghost.remove(),760);}}}
   const enemy=e.uid!=='hero'&&r.battle.enemies.find(x=>x.uid===e.uid);
   let incoming=0;
   if(enemy?.intent?.kind==='attack'){
    const raw=enemy.intent.n+(enemy.status.chargedDamage||0);
    incoming=E.damageNumber(E.enemyAttack(r,enemy,raw),enemy.status,r.battle.status);
   }
   if(old&&old.hp>e.maxHp*.25&&e.hp>0&&e.hp<=e.maxHp*.25)lowHealthBeat(e.uid==='hero'?{uid:'hero'}:(enemy||e),r);
   priorVitals.set(e.uid,{hp:e.hp,block:e.block,incoming,turn:r.battle.turn});
  }
 }
 function decorateBattle(r){const b=r.battle;for(const card of document.querySelectorAll('.hand [data-card]')){card.classList.toggle('empower-ready',!!b.empower);let flame=card.querySelector('.empower-flare');if(b.empower&&!flame){flame=document.createElement('i');flame.className='empower-flare';flame.setAttribute('aria-hidden','true');card.appendChild(flame);}else if(!b.empower&&flame)flame.remove();}
  for(const e of b.enemies){const el=entity(e.uid),intent=el&&el.querySelector('.intent');if(!intent)continue;let amount=0;if(e.intent&&e.intent.kind==='attack'){const raw=e.intent.n+(e.status.chargedDamage||0),hit=E.enemyAttack?E.enemyAttack(r,e,raw):raw,scaled=E.damageNumber?E.damageNumber(hit,e.status,b.status):hit;amount=scaled*(e.intent.hits||1);}const lethal=Math.max(0,amount-b.block)>=r.hp;intent.classList.toggle('lethal-intent',lethal);}
  if(lastTurn!==b.turn){lastTurn=b.turn;for(const e of b.enemies){const el=entity(e.uid);if(el&&!el.classList.contains('dead'))telegraphPulse(el.querySelector('.intent'));}depthDrift();pulseLantern('ember');}}
  function decorateMap(){document.querySelectorAll('.map-node.reachable').forEach((el,i)=>{el.classList.add('path-lit');el.style.setProperty('--node-delay',(i*85)+'ms');});document.querySelectorAll('.map-connections path').forEach((el,i)=>{el.classList.add('path-glimmer');el.style.setProperty('--path-delay',(i%8*100)+'ms');});}
  function rememberMapTravel(e){const node=e.target&&e.target.closest&&e.target.closest('.map-node.reachable');if(!node)return;const r=node.getBoundingClientRect();if(r.width&&r.height)pendingMapTravel={action:node.dataset.action,rect:{left:r.left,top:r.top,width:r.width,height:r.height},at:performance.now()};}
  document.addEventListener('click',rememberMapTravel,{capture:true});
  function mapTravelArrival(run){const cue=pendingMapTravel;pendingMapTravel=null;if(!cue||reduced||performance.now()-cue.at>1300||run.phase==='map')return;const anchor=document.querySelector('.node-illustration img,.enemy-line,.combat .enemy-line,.node-screen .node-illustration,.scene');const target=anchor&&anchor.getBoundingClientRect();if(!target||!target.width||!target.height)return;particleLine(cue.rect,target,'gold',52);ring('map-travel-arrival',target,'rgba(221,197,145,.72)',76,410,72);tick('mapTravelFlight');}
  function mapJourneyBeat(run){
   const challenge=run.challenge&&run.challenge.type==='weekly',challengeKey=challenge?'weekly:'+String(run.challenge.weekKey||''):'standard',key=[challengeKey,run.seed,run.act,run.floor].join(':');if(key===lastMapBeatKey)return;lastMapBeatKey=key;tick('mapTravel');if(reduced)return;const nodes=(run.map||[]).flat(),done=nodes.filter(n=>n.done).sort((a,b)=>b.row-a.row)[0],reachable=nodes.filter(n=>E.canVisit&&E.canVisit(run,n));const elFor=n=>n&&[...document.querySelectorAll('.map-node')].find(el=>el.dataset.action==='node:'+n.id),from=elFor(done),next=reachable.map(elFor).filter(Boolean);
   if(challenge&&lastWeeklyTrailKey!==key){lastWeeklyTrailKey=key;tick('weeklyTrail');banner('余烬轨迹 · '+String(run.challenge.weekKey||'本周燃痕'),760,'weekly-trail');const trailFrom=from&&from.getBoundingClientRect();next.slice(0,3).forEach((el,i)=>{const b=el.getBoundingClientRect();if(trailFrom)particleLine(trailFrom,b,'shard',42+i*68);ring('weekly-trail-node',b,'rgba(169,207,190,.78)',40,460,72+i*78);});if(trailFrom)ring('weekly-trail-start',trailFrom,'rgba(169,207,190,.7)',38,360,0);}
   if(from){const a=from.getBoundingClientRect();ring('waypoint-leave',a,'rgba(205,196,157,.7)',34,360,0);next.slice(0,2).forEach((el,i)=>{const b=el.getBoundingClientRect();particleLine(a,b,'gold',44+i*74);ring('waypoint-arrive',b,'rgba(246,205,135,.8)',42,460,70+i*85);});}else next.slice(0,3).forEach((el,i)=>ring('waypoint-arrive',el.getBoundingClientRect(),'rgba(246,205,135,.74)',38,420,i*90));
  }
  function choiceResolveBeat(cue){
   if(!cue)return;tick(cue.kind==='temper'?'temperResolve':cue.kind==='upgrade'?'upgradeResolve':'rewardResolve');if(reduced)return;const scene=document.querySelector('.node-screen,.map-screen,.reward-screen'),anchor=cue.kind==='reward'?null:scene?.querySelector('.node-illustration,.map-node.done')||scene,rect=anchor?.getBoundingClientRect()||cue.rect;if(!rect)return;const forge=cue.kind==='temper'||cue.kind==='upgrade',color=cue.kind==='temper'?'rgba(183,205,167,.9)':cue.kind==='upgrade'?'rgba(232,190,125,.9)':'rgba(238,207,144,.9)';ring(forge?'forge-resolve':'reward-resolve',rect,color,forge?96:84,460,0);burst(rect.left+rect.width/2,rect.top+rect.height*.42,forge?5:4,forge?'light':'gold',{rise:true,gravity:-7});cueLabel(forge?'forge-resolve-label':'reward-resolve-label',cue.kind==='temper'?'分支落印':cue.kind==='upgrade'?'锻造完成':'奖励入匣',rect,forge?(cue.kind==='temper'?'#c7d9b4':'#efd09a'):'#f0d59e',46);if(forge){tick('forgeImpact');ring('forge-hammer',rect,cue.kind==='temper'?'rgba(188,214,174,.84)':'rgba(241,196,126,.9)',58,260,62);burst(rect.left+rect.width*.52,rect.top+rect.height*.38,3,cue.kind==='temper'?'light':'gold',{rise:true,gravity:-16});hookSfx('upgrade',{pitch:cue.kind==='temper'?1.08:1.02,gain:.68,tier:1});}
  }
 function decorateReward(){document.querySelectorAll('.reward-choice').forEach((el,i)=>{el.classList.add('reward-flip-in');el.style.setProperty('--reward-delay',(i*110)+'ms');if(!rewardMotions.has(el)){rewardMotions.add(el);rewardShine(el,i*105);}});}
 function rain(kind,count){if(reduced)return;const colors=kind==='ash'?'ash':'ember',mobile=innerWidth<900,n=Math.min(count,mobile?9:16,Math.floor(count*qualityTiers[qualityIndex].transientScale),FX_CAP-activeFx.size);for(let i=0;i<n;i++){const x=Math.random()*innerWidth,y=-8-Math.random()*innerHeight*.2,dx=(Math.random()-.48)*(mobile?60:90),dy=innerHeight+40,life=1850+Math.random()*550,p=document.createElement('i');p.className='v5-rain '+colors+' v6-rain';Object.assign(p.style,{position:'fixed',left:x+'px',top:y+'px',width:(2.5+Math.random()*2)+'px',height:(5+Math.random()*7)+'px',zIndex:'14500',pointerEvents:'none',borderRadius:'70% 35% 65% 35%',background:kind==='ash'?'linear-gradient(#ddd9cb,#797a73)':'linear-gradient(#fff0c0,#f5a653 55%,#ba5b43)',opacity:'0',boxShadow:kind==='ash'?'0 0 4px #d8d3c4':'0 0 7px #ed9b58',transform:'translateY(-8px) rotate(0deg)',willChange:'transform,opacity'});document.body.appendChild(p);track(p,life+50);motion(p,[{opacity:0,transform:'translate(0,-8px) rotate(0deg)',offset:0},{opacity:.85,transform:'translate('+(dx*.08)+'px,'+(dy*.14)+'px) rotate(42deg)',offset:.2},{opacity:.55,transform:'translate('+(dx*.54)+'px,'+(dy*.72)+'px) rotate(182deg)',offset:.76},{opacity:0,transform:'translate('+dx+'px,'+dy+'px) rotate(270deg)',offset:1}],life,'linear','forwards',Math.random()*220);}}
  function encounter(r){if(r.phase!=='battle')return;const key=[r.seed,r.act,r.floor,r.current&&r.current.id].join(':');if(key===encounterKey)return;encounterKey=key;phases.clear();priorStatuses.clear();priorVitals.clear();intentSignals.clear();lastLowHealthCue.clear();lastDeckState=null;lastTurn=null;tick('encounter');const boss=r.current&&r.current.type==='boss',enemy=r.battle.enemies[0],name=enemy&&enemy.name||'塔主';banner(boss?name:r.current&&r.current.type==='elite'?'精英 · 灯火试炼':'灯火交锋',boss?1100:620,boss?'boss-intro boss-slam':'');if(boss){screenFlash('boss',720);sound('ultimate',170);const line=document.querySelector('.enemy-line');if(line){const rect=line.getBoundingClientRect(),wave=ring('boss-wave',rect,'rgba(240,190,132,.8)',130,620,80);if(wave)wave.style.borderWidth='2px';motion(line,[{opacity:.35,transform:'translateY(-12px) scale(.96)'},{opacity:1,transform:'translateY(0) scale(1.025)',offset:.7},{opacity:1,transform:'translateY(0) scale(1)'}],560,'cubic-bezier(.16,.88,.24,1)');}shake('boss');}}
  function nodeArrivalBeat(){const scene=document.querySelector('.node-screen');if(!scene||reduced)return;const art=scene.querySelector('.node-illustration img');if(art)motion(art,[{opacity:.15,transform:'scale(1.045) translateX(-8px)',offset:0},{opacity:.8,transform:'scale(1.012) translateX(1px)',offset:.64},{opacity:1,transform:'scale(1) translateX(0)',offset:1}],560,'cubic-bezier(.18,.82,.23,1)','none');scene.querySelectorAll('.node-options > *').forEach((el,i)=>motion(el,[{opacity:0,transform:'translateX(13px)',offset:0},{opacity:1,transform:'translateX(-2px)',offset:.76},{opacity:1,transform:'translateX(0)',offset:1}],330,CARD_EASE,'none',75+i*58));tick('nodeArrival');}
  function resultReveal(win){const result=document.querySelector('.result');if(!result||reduced)return;const items=[result.querySelector('.seal'),result.querySelector('.eyebrow'),result.querySelector('h1'),...result.querySelectorAll(':scope > .muted'),result.querySelector('.result-stats'),result.querySelector('.settings-actions')].filter(Boolean);items.forEach((el,i)=>motion(el,[{opacity:0,transform:'translateY('+(win?10:6)+'px) scale(.99)',offset:0},{opacity:1,transform:'translateY(-1px) scale(1.004)',offset:.72},{opacity:1,transform:'translateY(0) scale(1)',offset:1}],win?470:560,'cubic-bezier(.16,.82,.23,1)','none',i*(win?82:104)));const stats=result.querySelector('.result-stats');stats?.querySelectorAll('.stat').forEach((el,i)=>motion(el,[{opacity:0,transform:'translateY(7px) scale(.97)',offset:0},{opacity:1,transform:'translateY(-1px) scale(1.025)',offset:.68},{opacity:1,transform:'translateY(0) scale(1)',offset:1}],win?340:390,'cubic-bezier(.16,.82,.23,1)','none',(win?250:330)+i*52));const seal=result.querySelector('.seal');if(seal){const r=seal.getBoundingClientRect();ring(win?'dawn-seal':'ember-seal',r,win?'rgba(246,216,155,.84)':'rgba(156,185,174,.68)',72,620,win?170:280);}tick('resultReveal');}
 function sceneResult(run){const win=run.phase==='won',result=document.querySelector('.result');if(result)result.classList.add(win?'result-victory':'result-defeat');resultReveal(win);screenFlash(win?'victory':'defeat',760);if(win){rain('ember',18);sound('victory',115);tick('victory');}else{rain('ash',14);sound('defeat',115);tick('defeat');}}
  function rekindleMilestoneBeat(toast,name){
   if(!toast)return;tick('rekindleMilestone');if(reduced)return;const rect=toast.getBoundingClientRect();
   const pulse=['脉环初鸣','十次回声','脉回初见','十回脉归'].includes(name),color=pulse?'rgba(174,211,198,.84)':'rgba(220,199,145,.84)',ink=pulse?'#c4ddd2':'#e8d59d';
   ring('rekindle-milestone-seal',rect,color,Math.min(212,Math.max(92,rect.width*.58)),540,0);
   cueLabel('rekindle-milestone-label',(pulse?'脉冲里程碑 · ':'回炼里程碑 · ')+name,rect,ink,64);
  }
  function achievementUnlockBeat(toast){
   if(!toast)return;const text=(toast.textContent||'').trim(),milestone=['初识回炼','十次续火','脉环初鸣','十次回声','脉回初见','十回脉归'].find(name=>text.includes(name));
   if(milestone){rekindleMilestoneBeat(toast,milestone);return;}
   tick('achievementUnlock');if(reduced)return;const r=toast.getBoundingClientRect();ring('achievement-unlock',r,'rgba(247,218,155,.82)',Math.min(220,Math.max(90,r.width*.62)),520,0);cueLabel('achievement-unlock-label','✦ 成就留痕',r,'#f3d69b',60);burst(r.left+r.width/2,r.top+r.height/2,5,'light',{rise:true,gravity:-8});
  }
  function watchAchievementToast(){const toast=document.getElementById('toast');if(!toast)return;if(toast!==observedToast){if(achievementObserver)achievementObserver.disconnect();observedToast=toast;achievementObserver=new MutationObserver(()=>{const text=(toast.textContent||'').trim();if(!text.startsWith('成就达成 ·')){lastAchievementToast='';return;}if(text===lastAchievementToast)return;lastAchievementToast=text;achievementUnlockBeat(toast);});achievementObserver.observe(toast,{childList:true,subtree:true,characterData:true});}const current=(toast.textContent||'').trim();if(current.startsWith('成就达成 ·')&&current!==lastAchievementToast){lastAchievementToast=current;achievementUnlockBeat(toast);}}
 function hitSize(f){
  return f.tier==='ultimate'?3:f.tier==='ember'||f.crit||f.n>=25?2:f.n>=14?1:0;
 }
 const holdMs=[32,48,68,92],windMs=[92,116,142,170],attackFlightMs=[176,198,222,246];
 function planBeats(r,events){
  const byEvent=new Map(),last=new Map(),deaths=new Set(events.filter(f=>f.type==='death').map(f=>f.target));
  const shields=new Map(),turn=r.battle.turn,seriesTotals=new Map(),seriesSeen=new Map(),seriesDamage=new Map();
  const seriesKey=f=>['damage','burn','poison'].includes(f.type)&&!f.apply&&f.target!=null&&f.source!=null?JSON.stringify([String(f.target),String(f.source)]):null;
  for(const f of events){
   const key=seriesKey(f);if(!key)continue;
   const row=seriesTotals.get(key)||{count:0,total:0};row.count++;row.total+=Math.max(0,Number(f.n)||0);seriesTotals.set(key,row);
  }
  for(const [id,old] of priorVitals){
   // Enemies shed guard before acting. Hero guard expires after attacks.
   if(id==='hero'||turn===old.turn)shields.set(id,old.block);
  }
  let mirror=E.has(r,'mirrorplate')&&!r.battle.mirrorplateUsed,comboCounts=new Map();
  for(const f of events){
   const target=f.target,previous=last.get(target),size=hitSize(f),key=seriesKey(f);
   if(f.type==='block')shields.set(target,(shields.get(target)||0)+Number(f.n));
   if(f.type==='death'){
    byEvent.set(f,{strike:previous?previous.strike+holdMs[previous.size]+24:32});continue;
   }
   if(!['damage','burn','poison'].includes(f.type)||f.apply)continue;
   const synced=!!(f.attack&&!previous&&playContext&&playContext.target===target),wind=f.attack?(synced?playContext.strikeMs:windMs[size]):f.type==='damage'?68:54;
   const cadence=previous?HIT_CHAIN_GAP+(previous.combo%3===2?28:0)+Math.round(holdMs[previous.size]*.25):0;
   const strike=previous?Math.max(wind,previous.strike+cadence):wind;
   const combo=previous?(comboCounts.get(target)||1)+1:1;comboCounts.set(target,combo);
   const beat={strike,wind,size,repeat:!!previous,combo,broken:false};
   if(key){
    const series=seriesTotals.get(key),index=(seriesSeen.get(key)||0)+1,cumulative=(seriesDamage.get(key)||0)+Math.max(0,Number(f.n)||0);
    seriesSeen.set(key,index);seriesDamage.set(key,cumulative);
    beat.seriesIndex=index;beat.seriesCount=series.count;beat.seriesDamage=cumulative;beat.seriesTotal=series.total;
    const source=String(f.source),owner=source==='hero'?null:r.battle.enemies.find(e=>String(e.uid)===source);
    beat.seriesSource=source==='hero'?'我方':owner?.name||'对方';
   }
   byEvent.set(f,beat);last.set(target,beat);
   const guard=shields.get(target)||0;
   if(!guard||f.type==='poison')continue;
   const hero=target==='hero',after=hero?r.battle.block:r.battle.enemies.find(e=>e.uid===target)?.block;
   // A positive damage event pierced guard. Zero may mean an exact block,
   // partial absorption, or normal turn expiry. Use the last shown intent
   // for hero attacks across turn boundaries, never the post-turn zero alone.
   let spent=f.type==='burn'?Number(f.n):f.n>0?guard:0;
   if(!spent&&hero&&f.attack){
    spent=priorVitals.get(f.source)?.incoming||0;
    if(mirror)spent=Math.max(0,spent-2);
   }
   if(hero&&f.attack)mirror=false;
   if(!spent&&!hero&&after===0&&!events.slice(events.indexOf(f)+1).some(x=>x.target===target&&x.type==='damage'))spent=guard;
   if(spent>=guard)beat.broken=true;
   shields.set(target,Math.max(0,guard-spent));
  }
  for(const target of deaths)if(last.has(target))last.get(target).killed=true;
  return byEvent;
 }
 let labelObstacles=null;
 const labelReservations=new Map();
 function placeDamageFloat(el,baseTop,center,delay,life){
  const compact=innerHeight<=450,width=el.offsetWidth,height=el.offsetHeight,scale=reduced?1:compact?1.16:1.34,rise=reduced?0:compact?16:25;
  const half=width*scale/2+4,above=rise+height*(scale-1)/2+3,below=height*(scale+1)/2+9;
  const clampX=x=>Math.max(half,Math.min(innerWidth-half,x)),clampY=y=>Math.max(above+4,Math.min(innerHeight-below-4,y));
  if(!labelObstacles){
   labelObstacles=[];const selectors='.intent,.hp-track,.enemy-name,.status-row,.battle-caption,.topbar,.combat-actions,.hand,.resources .pile-btn,.energy-orb,.ember-count';
   for(const node of document.querySelectorAll(selectors)){const style=getComputedStyle(node),r=node.getBoundingClientRect();if(style.display!=='none'&&style.visibility!=='hidden'&&r.width&&r.height&&r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight)labelObstacles.push({left:r.left-3,right:r.right+3,top:r.top-3,bottom:r.bottom+3});}
  }
  const now=performance.now(),start=now+(reduced?0:delay),end=start+life,baseX=clampX(center),baseY=clampY(baseTop);
  const xs=[baseX],ys=[baseY];
  for(const r of labelObstacles){xs.push(clampX(r.left-half),clampX(r.right+half));ys.push(clampY(r.top-below),clampY(r.bottom+above));}
  for(const [node,r] of labelReservations){if(!node.isConnected||r.end<now){labelReservations.delete(node);continue;}xs.push(clampX(r.left-half),clampX(r.right+half));}
  let bestX=baseX,bestY=baseY,bestCritical=Infinity,bestCrowding=Infinity,bestDistance=Infinity;
  for(const y of new Set(ys))for(const x of new Set(xs)){
   const left=x-half,right=x+half,top=y-above,bottom=y+below;let critical=0,crowding=0;
   const area=r=>Math.max(0,Math.min(right,r.right)-Math.max(left,r.left))*Math.max(0,Math.min(bottom,r.bottom)-Math.max(top,r.top));
   for(const r of labelObstacles)critical+=area(r);
   for(const r of labelReservations.values())if(r.start<end&&r.end>start)crowding+=area(r);
   const distance=Math.abs(x-baseX)+Math.abs(y-baseY)*1.2;
   if(critical<bestCritical||critical===bestCritical&&(crowding<bestCrowding||crowding===bestCrowding&&distance<bestDistance)){bestX=x;bestY=y;bestCritical=critical;bestCrowding=crowding;bestDistance=distance;}
  }
  el.style.left=bestX+'px';el.style.top=bestY+'px';labelReservations.set(el,{left:bestX-half,right:bestX+half,top:bestY-above,bottom:bestY+below,start,end});
  if(bestDistance>0)tick('labelPlacementShifts');tick(bestCritical===0?'labelSafePlacements':'labelCollisionFallbacks');
 }
 function labelV8(f,rect,slot,total,beat){
  if(!rect)return null;
  const n=Number(f.n)||0,big=(f.type==='damage'&&(n>=14||f.tier==='ember'||f.tier==='ultimate'||f.crit))||(f.type==='burn'&&!f.apply&&n>=8);
  const critical=!!f.crit||f.tier==='ultimate'||n>=25,series=beat&&beat.seriesCount>1&&beat.seriesIndex;
  const cached=damageLabelPool.pop(),el=cached||document.createElement('span');
  metrics[cached?'fxLabelPoolHits':'fxLabelAllocations']=(metrics[cached?'fxLabelPoolHits':'fxLabelAllocations']||0)+1;
  el.replaceChildren();el.style.cssText='';el.className='damage-float v9-beat float-'+f.type+(big?' big-hit v8-weight':'')+(critical?' v8-critical':'')+(f.tier==='ember'?' v8-ember':'')+(total>1?' v8-stack':'')+(series?' v18-traced':'');
  el.dataset.fx='damage-float';el.dataset.fxPool='label';el.setAttribute('aria-hidden','true');
  const names=E.statusNames||{},icons=E.statusIcons||{};
  if(f.type==='status')el.textContent=typeof f.n==='string'&&f.n.startsWith('回收')?'回燃 · '+f.n:({'余烬回环':'↻ +1 余烬','回薪扣':'↶ +1 余烬','窑火回炼':'窑火回炼 · +3格挡 · 抽1','拾灰秤':'拾灰秤 · +2格挡 · 抽1','封火匣':'封火匣 · +4格挡 · 抽1','脉鸣铃':'脉鸣铃 · +1能量 · 抽1','回环炭芯':'回环炭芯 · +1余烬 · +3格挡','灰脉刻盘':'灰脉刻盘 · 再抽1','脉冲回环':'↻ 脉冲回环 · 再燃回响','余烬脉冲':'✺ 余烬脉冲 · +1能量 · 抽1'}[f.n]||((icons[f.status]||'✧')+' '+(names[f.status]||'')+' +'+f.n));
  else if(f.apply)el.textContent='+'+f.n+' '+(f.type==='poison'?'中毒':f.type==='burn'?'灼烧':f.type==='ember'?'余烬':'状态');
  else if(f.type==='heal')el.textContent='+'+f.n;else if(f.type==='block')el.textContent='⬡ +'+f.n;
  else if(f.type==='damage'&&n===0)el.textContent='格挡';else if(f.type==='poison')el.textContent='毒 −'+n;else if(f.type==='burn')el.textContent='灼 −'+n;
  else if(f.type==='damage')el.textContent=(critical?'✦ ':'')+'−'+n;else el.textContent=typeof f.n==='number'?(n===0?'格挡':'−'+n):String(f.n??'');
  const columns=total>3&&f.target!=='hero'?3:total>3?2:1,col=(slot||0)%columns,row=Math.floor((slot||0)/columns),spread=columns===3?78:70,x=rect.left+rect.width/2+(col-(columns-1)/2)*spread,y=Math.max(8,rect.top+rect.height*.56)+row*40,tone=f.type==='poison'?'#b8d69c':f.type==='burn'||f.type==='ember'?'#ffc36e':f.type==='block'?'#bed9de':f.type==='heal'?'#c5dba9':f.type==='status'?'#e4d5b3':critical?'#ffd58a':'#f4e4c8',weight=big?Math.min(42,34+(n>=30?4:0)):f.type==='status'?15:22,delay=beat?beat.strike:Math.min(3,slot||0)*42;
  Object.assign(el.style,{position:'fixed',left:Math.max(40,Math.min(innerWidth-40,x))+'px',top:y+'px',zIndex:'15001',pointerEvents:'none',whiteSpace:'nowrap',fontFamily:'Georgia,serif',fontSize:'clamp(15px,'+weight+'px,42px)',fontWeight:'900',letterSpacing:big?'.025em':'.01em',lineHeight:'1',color:tone,textShadow:critical?'0 2px 3px #0a100d,0 0 8px #17110b,0 0 17px #ef9a4a':'0 2px 3px #0a100d,0 0 10px #18110b',transform:'translate(-50%,5px) scale(.72)',opacity:reduced?'1':'0',willChange:reduced?'auto':'transform,opacity'});
  if(series){
   el.dataset.fxSequence=beat.seriesIndex+'/'+beat.seriesCount;el.dataset.fxSource=beat.seriesSource;el.dataset.fxCumulative=String(beat.seriesDamage);
   const trace=document.createElement('span');trace.className='fx-hit-trace';trace.textContent=beat.seriesSource+' · '+beat.seriesIndex+'/'+beat.seriesCount+' · 累计 '+beat.seriesDamage;
   Object.assign(trace.style,{display:'inline-block',maxWidth:'min(72vw,320px)',marginTop:'3px',padding:'2px 7px',border:'1px solid '+tone+'77',borderRadius:'999px',background:'rgba(10,17,16,.94)',color:tone,fontFamily:'Arial,sans-serif',fontSize:'clamp(9px,1.1vw,11px)',fontWeight:'800',letterSpacing:'.025em',lineHeight:'1.2',textShadow:'0 1px 2px #050806',boxShadow:'0 2px 5px #03060588'});
   el.appendChild(trace);el.style.display='inline-flex';el.style.flexDirection='column';el.style.alignItems='center';tick('multiHitTrace');
  }
  document.body.appendChild(el);
  const life=big?880:720;
  if(innerHeight<=450){el.style.fontSize=(big?28:f.type==='status'?13:20)+'px';const trace=el.querySelector('.fx-hit-trace');if(trace){trace.style.fontSize='9px';trace.style.marginTop='2px';trace.style.padding='1px 5px';}}
  placeDamageFloat(el,y,x,delay,life);
  if(reduced)el.style.transform='translateX(-50%)';
  else if(qualityIndex===2){el.style.transform='translate(-50%,0) scale(.96)';el.style.opacity='1';return track(el,Math.min(520,life));}
  else{
   const frame=(offset,y,sx,sy,opacity=1)=>({offset,opacity,transform:'translate(-50%,'+(innerHeight<=450?Math.max(-16,y):y)+'px) scale('+(innerHeight<=450?Math.min(1.16,sx):sx)+','+(innerHeight<=450?Math.min(1.16,sy):sy)+')'});
   motion(el,[frame(0,7,.65,.45,0),frame(.026,2,1.05,.83,.96),frame(.067,big?-7:-4,big?1.25:1.12,big?1.34:1.17),frame(.13,big?-7:-4,big?1.21:1.1,big?1.26:1.13),frame(.225,1,1.06,.91),frame(.31,-2,.99,1.045),frame(.42,0,1,1),frame(.69,-3,1,1),frame(1,-25,.93,.93,0)],life,'linear','forwards',delay);
  }
  return track(el,reduced?Math.max(1300,delay+1300):life+delay+45);
 }
 function impactAnticipationV8(rect,size,color,life){const d=42+(size||0)*13,el=fxNode('impact-anticipation',rect,(life||120)+80,{width:d+'px',height:d+'px',border:'1px solid '+color,borderRadius:'50%',background:'radial-gradient(circle,transparent 38%,rgba(255,239,202,.12) 53%,transparent 73%)',boxShadow:'0 0 10px '+color,opacity:'0'});if(el)motion(el,[{opacity:0,transform:'translate(-50%,-50%) scale(.42)',offset:0},{opacity:.16,transform:'translate(-50%,-50%) scale(.7)',offset:.38},{opacity:.82,transform:'translate(-50%,-50%) scale(1.02)',offset:.83},{opacity:0,transform:'translate(-50%,-50%) scale(1.2)',offset:1}],life||120,'linear','forwards');}
 function knockback(el,dir,size){
  const img=el?.querySelector('.portrait img');if(!img||reduced)return;
  const scale=portraitScale(img),distance=3+size*2,life=216+size*31,hold=holdMs[size]/life;
  const frame=(offset,x,angle,sx,sy)=>({offset,transform:'translateX('+(dir*x)+'px) rotate('+(dir*angle)+'deg) scale('+(scale*sx)+','+(scale*sy)+')'});
  motion(img,[frame(0,0,0,1,1),frame(.05,distance,-2.3,1.045,.95),frame(hold,distance,-2.3,1.045,.95),
   frame(.49,-2,1.1,.98,1.02),frame(.72,.7,-.4,1.01,.99),frame(1,0,0,1,1)],life,'linear','none');
 }
 function lunge(from,dir,beat){
  const portrait=from?.querySelector('.portrait');if(!portrait)return;
  const {size,strike}=beat,life=strike+holdMs[size]+172,x=dir*(14+size*3);
  const frame=(ms,dx,dy,tilt)=>({offset:ms/life,transform:'translate('+dx+'px,'+dy+'px) rotate('+tilt+'deg)'});
  motion(portrait,[frame(0,0,0,0),frame(strike*.48,-dir*4,3,-dir*2),frame(strike,x,-2,dir*2.4),
   frame(strike+holdMs[size],x,-2,dir*2.4),frame(life-58,-dir*2,1,-dir*.6),frame(life,0,0,0)],life,'linear','none');
 }
 function impactBeat(f,rect,el,beat){
  const {strike,size,broken,killed,repeat}=beat,run=E.UI?.run,boss=run?.current?.type==='boss';if(!repeat)tick('anticipation');
  const targetRect=portraitRect(el)||rect,from=entity(f.source)||entity('hero');
  const dir=f.target==='hero'?-1:1,ember=f.tier==='ember',poison=f.type==='poison',blocked=f.type==='damage'&&!f.n,critical=!!f.crit;
  const cue=blocked?'block':poison?'poison':f.type==='burn'?'burn':'hit';
  const accent=ember?'#ffc17a':poison?'#abc98c':'#f3dfb5';
  if(critical){tick('critical');if(!reduced){cueLabel('critical-hit','暴击',targetRect,'#ffd58a',Math.max(0,strike-32));ring('critical-ring',targetRect,'rgba(255,213,138,.9)',86+size*12,320,Math.max(0,strike-24));burst(targetRect.left+targetRect.width/2,targetRect.top+targetRect.height*.4,4,'ember',{gravity:8});}hookSfx('hit',{pitch:1.18,gain:.9,tier:3});}
  // Economy keeps the readable cadence and audio while moving only a small
  // visual token. Full arcs, portrait poses and particle bursts are reserved
  // for balanced/full tiers so one event batch cannot create a long task.
  if(qualityIndex===2){
   setTimeout(()=>{
    if(run&&E.UI?.run!==run)return;
    sound(cue,0,{...(cue==='hit'?{tier:size}:{}),pitch:ember?1.12:size>=2?.96:1,gain:repeat?.8:1});
    if(repeat){tick('comboBeat');if((beat.combo||2)===2||(beat.combo||2)%3===0)cueLabel('combo-label','连击 ×'+(beat.combo||2),targetRect,'#f3d39a',0);return;}
    if(blocked)return;
    ring('economy-impact',targetRect,ember?'rgba(246,166,90,.75)':'rgba(244,220,174,.62)',54+size*12,190,0);
   },Math.min(strike,120));
   return;
  }
  if(f.attack&&!repeat){
   sound('slash',Math.round(strike*.25),{pitch:playContext?.rekindle?1.12:ember?1.16:size>=2?1.08:1,gain:.86});
   if(!reduced){
    lunge(from,dir,beat);
    const arc=slashArc(targetRect,size);
    // Bring the brightest point of the legacy arc to contact.
    if(arc)for(const a of arc.getAnimations())a.effect.updateTiming({easing:'linear',delay:strike*.2,duration:strike*2});
   }
  }
  if(!reduced&&!repeat)impactAnticipationV8(targetRect,size,accent,strike);
  setTimeout(()=>{
   if(run&&E.UI?.run!==run)return;tick('impact');
   sound(cue,0,{...(cue==='hit'?{tier:size}:{}),pitch:ember?1.12:size>=2?.96:1,gain:repeat?.8:1});
   if(repeat&&E.audio&&typeof E.audio.sfx==='function'&&E.audio.hooks&&E.audio.hooks.combo)try{E.audio.sfx(E.audio.hooks.combo,{pitch:1.04+size*.025,gain:.78,tier:size});}catch(e){}
   if(broken){tick('blockBreak');sound('shieldBreak',0,{gain:.91});if(E.audio&&typeof E.audio.sfx==='function'&&E.audio.hooks&&E.audio.hooks.blockCrack)try{E.audio.sfx(E.audio.hooks.blockCrack,{pitch:.96,gain:.76,tier:size});}catch(e){}}
   if(broken&&!reduced){cueLabel('block-break-label','格挡破碎',targetRect,'#c8e4e8',0);ring('block-break-seal',targetRect,'rgba(180,218,229,.94)',102+size*8,420,18);burst(targetRect.left+targetRect.width/2,targetRect.top+targetRect.height*.44,6+size*2,'shard',{gravity:10});}
   if(killed||size>=2)try{E.audio.duck(killed?.78:.84,killed?720:460);}catch(e){}
   if(reduced)return;
   const x=targetRect.left+targetRect.width/2,y=targetRect.top+targetRect.height*.43;
   if(repeat){
    tick('comboBeat');
    ring('combo-beat',targetRect,'rgba(246,213,153,.72)',54+Math.min(4,beat.combo||2)*8,240,0);
    if((beat.combo||2)===2||(beat.combo||2)>=3&&(beat.combo||2)%3===0)cueLabel('combo-label','连击 ×'+(beat.combo||2),targetRect,'#f3d39a',18);
    burst(x,y,2,'gold',{gravity:8});
    if(broken){ring('shield-shatter',targetRect,'rgba(180,218,229,.9)',82,390,0);burst(x,y,4,'shard');}
    if(blocked){hitStop(0);return;}
    // Repeated hits keep their sound, ring and readable cadence. The first hit
    // owns the expensive core, flash, portrait recoil and field shake.
    if(killed){executionBeat(f,targetRect,run);ring('combo-finale',targetRect,'rgba(255,215,153,.92)',96+size*14,430,54);}
    hitStop(0);
    shake('light',dir,24);
    return;
   }
   if(broken){
    ring('shield-shatter',targetRect,'rgba(180,218,229,.9)',82,390,0);
    burst(x,y,7,'shard');
   }
   if(blocked){
    if(!broken)ring('shield-impact',targetRect,'rgba(178,220,228,.9)',76,330,0);
    hitStop(0);return;
   }
   impactCore(targetRect,size,accent);
   ring('shockwave',targetRect,ember?'rgba(246,166,90,.92)':poison?'rgba(169,199,139,.78)':'rgba(244,220,174,.82)',68+size*23,310,0);
   burst(x,y,repeat?4:6+size*2,ember?'ember':poison?'toxic':'gold',{gravity:18});
   if(el?.isConnected){whiteFlash(el);knockback(el,dir,size);}
   hitStop(size);
   shake(killed&&boss?'boss':killed||size>=2?'heavy':size?'medium':'light',dir,holdMs[size]*.55);
   if(!repeat&&innerWidth>=900)pulseLantern(poison?'toxic':ember?'ember':'gold');
   if(f.target==='hero'&&!repeat)screenFlash('hurt',220);
   if(killed){
    executionBeat(f,targetRect,run);
    ring('kill-wave',targetRect,boss?'rgba(245,199,139,.96)':'rgba(227,177,122,.84)',92+size*17,470,45);
    if(boss)screenFlash('boss',420);
   }else if(size>=2)ring('impact-settle',targetRect,'rgba(225,198,154,.64)',74+size*12,330,94);
   if(repeat&&killed){ring('combo-finale',targetRect,'rgba(255,215,153,.92)',96+size*14,430,54);burst(x,y,8,'ember',{gravity:10});shake(size>=2?'heavy':'medium',dir,24);}
  },strike);
 }
 function deathBeat(el,rect,delay){
  const pr=portraitRect(el)||rect;
  if(!reduced){
   const img=el?.querySelector('.portrait img');
   if(img){
    if(document.querySelector('[data-death-uid="'+el.dataset.entity+'"]'))img.style.visibility='hidden';
    else preserveDeathV8(el.dataset.entity);
   }
  }
  setTimeout(()=>{
   sound('death');
   if(reduced||!pr)return;
   const veil=fxNode('dissolve',pr,620,{width:pr.width+'px',height:pr.height+'px',background:'radial-gradient(ellipse,#eee0c47a 0,#bba88148 34%,transparent 73%)'});
   motion(veil,[{opacity:0,transform:'translate(-50%,-50%) scale(.72)'},{opacity:.62,transform:'translate(-50%,-53%) scale(1)',offset:.32},
    {opacity:0,transform:'translate(-50%,-70%) scale(1.28)'}],560,'cubic-bezier(.16,.77,.24,1)');
   burst(pr.left+pr.width/2,pr.top+pr.height*.6,8,'ash',{rise:true,gravity:-12});
   burst(pr.left+pr.width/2,pr.top+pr.height*.65,4,'ember',{rise:true,gravity:-18});
  },delay);
 }
 function preserveDeathV8(uid){if(reduced)return;const el=entity(uid),img=el&&el.querySelector('.portrait img');if(!img||img.dataset.v8Death==='true')return;img.dataset.v8Death='true';img.dataset.deathUid=uid;const idleAnimation=idleMotions.get(img);if(idleAnimation){idleAnimation.cancel();idleMotions.delete(img);}dissolveGhost(img);motion(img,[{opacity:.94,transform:'translateY(0) scale(1)',offset:0},{opacity:.9,transform:'translateY(-4px) scale(.995)',offset:.48},{opacity:.52,transform:'translateY(-17px) scale(.97)',offset:.82},{opacity:0,transform:'translateY(-32px) scale(.93)',offset:1}],640,'cubic-bezier(.16,.77,.24,1)','forwards');}
 function chainStamp(level,mode,rect){if(reduced||!rect)return null;const key=mode==='flare'?'flare':mode==='rekindle'?'rekindle':'burn';for(const old of document.querySelectorAll('.burn-chain-callout'))if(old.dataset.chainKind===key)retire(old);const el=document.createElement('span'),n=Math.max(1,Math.floor(level||1)),flare=mode==='flare',rekindle=mode==='rekindle';el.dataset.chainKind=key;el.className='burn-chain-callout v8-chain';el.textContent=rekindle?'回燃 · 旧牌再临':flare?'烈燃 · 余烬加压':n===1?'燃牌 · 余烬入塔':'连燃 ×'+n;Object.assign(el.style,{position:'fixed',left:Math.max(118,Math.min(innerWidth-118,rect.left+rect.width/2))+'px',top:Math.max(40,rect.top-34)+'px',zIndex:'15050',pointerEvents:'none',whiteSpace:'nowrap',padding:'6px 14px',borderRadius:'999px',border:'1px solid '+(rekindle?'#d4d9b1aa':'#e8b36caa'),background:'linear-gradient(90deg,#17201bf2,#292116f5,#17201bf2)',fontFamily:'Georgia,serif',fontWeight:'850',fontSize:'clamp(14px,2.2vw,19px)',letterSpacing:'.08em',color:rekindle?'#d4d9b1':flare?'#ffd17e':'#f5c37b',textShadow:'0 1px 3px #101512,0 0 10px #dd8646',transform:'translate(-50%,5px) scale(.72)',opacity:'0',willChange:'transform,opacity'});document.body.appendChild(el);motion(el,[{opacity:0,transform:'translate(-50%,7px) scale(.72)',offset:0},{opacity:1,transform:'translate(-50%,-2px) scale(1.14)',offset:.25},{opacity:1,transform:'translate(-50%,0) scale(1)',offset:.55},{opacity:0,transform:'translate(-50%,-16px) scale(.96)',offset:1}],720,'cubic-bezier(.16,.9,.22,1)','forwards');return track(el,760);}
 function burnChainV8(level,rect){const n=Math.max(1,Math.min(12,Math.floor(level||1))),r=rect||document.querySelector('.ember-count')?.getBoundingClientRect();if(!r)return;chainStamp(n,'burn',r);const x=r.left+r.width/2,y=r.top+r.height*.45;ring('burn-chain',r,n>=3?'rgba(237,142,73,.96)':'rgba(241,192,115,.8)',50+n*10,340,18);burst(x,y,4+n*2,n>=3?'ember':'gold',{rise:true,gravity:-11});if(n>=3){pulseLantern('ember');try{E.audio.duck(.58,680);}catch(e){}}tick('burnChain');}
 function rekindleBeat(){if(E.audio&&typeof E.audio.sfx==='function'&&E.audio.hooks&&E.audio.hooks.transmute)setTimeout(()=>{try{E.audio.sfx(E.audio.hooks.transmute,{pitch:1.1,gain:.82,tier:1});}catch(e){}},95);if(reduced)return;const source=document.querySelector('.resources .pile-btn'),hero=entity('hero'),target=portraitRect(hero)||hero&&hero.getBoundingClientRect();if(source&&target){const sr=source.getBoundingClientRect();particleLine(sr,target,'ember',34);sparkStream(sr.left+sr.width/2,sr.top+sr.height/2,target.left+target.width/2,target.top+target.height*.42,'#d9c990');}if(target){ring('rekindle',target,'rgba(205,213,169,.88)',104,520,50);burst(target.left+target.width/2,target.top+target.height*.5,8,'light',{rise:true,gravity:-10});}try{E.audio.duck(.68,520);}catch(e){}}
 function cardFlightFrame(t,dx,dy,scale,opacity,rotation,lift,reverse){const progress=reverse?1-t:t;return{offset:t,transform:'translate('+Math.round(dx*progress)+'px,'+Math.round(dy*progress-Math.sin(Math.PI*t)*(lift||0))+'px) rotate('+rotation+'deg) scale('+scale+')',opacity};}
 function cloneCardV8(uid,kind,target,meta,stagger){
  const source=[...document.querySelectorAll('.hand [data-card]')].find(el=>el.dataset.card===String(uid));if(!source||reduced)return;meta=meta||{};
  const pending=kind==='play'&&dragVisual&&dragVisual.pending&&dragVisual.uid===String(uid)?dragVisual:null;
  const origin=pending?pending.el:source,a=origin.getBoundingClientRect();if(!a.width||!a.height)return;
  const clone=pending?origin:source.cloneNode(true);if(pending){dragVisual=null;source.style.opacity=pending.opacity;clone.classList.remove('v10-drag-proxy','v11-drag-proxy');clone.style.transition='none';clone.style.left=a.left+'px';clone.style.top=a.top+'px';clone.style.width=a.width+'px';clone.style.height=a.height+'px';clone.style.transform='none';}
  clone.classList.remove('selected','tutorial-highlight','empower-ready');clone.classList.add('flying-card','fx-card-'+kind,'v8-flight');if(meta.empowered)clone.classList.add('empowered-projectile');clone.removeAttribute('data-card');clone.setAttribute('aria-hidden','true');
  Object.assign(clone.style,{position:'fixed',left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px',margin:'0',zIndex:'15030',pointerEvents:'none',transformOrigin:'50% 54%',overflow:'hidden',willChange:'transform,opacity',boxShadow:kind==='burn'?'0 0 25px #ed783c,0 10px 28px #000b':meta.empowered?'0 0 28px #f4bd64b8,0 10px 28px #000b':'0 0 20px #f2c57a66,0 10px 28px #000b'});if(!pending)document.body.appendChild(clone);
  const isBurn=kind==='burn',isDiscard=kind==='discard';let dest=isBurn?document.querySelector('.ember-count'):isDiscard?document.querySelector('.resources .pile-btn'):target;if(typeof dest==='string')dest=entity(dest);
  const b=dest&&(isBurn||isDiscard?dest.getBoundingClientRect():portraitRect(dest)||dest.getBoundingClientRect())||document.querySelector('.battlefield')?.getBoundingClientRect(),sx=a.left+a.width/2,sy=a.top+a.height*.43,dx=b?b.left+b.width/2-sx:0,dy=b?b.top+b.height/2-sy:-90,level=Math.max(1,meta.chainLevel||1),arch=isBurn?28+Math.min(4,level)*5:meta.empowered?46:isDiscard?34:meta.skill?34:24,turn=Math.sign(dx)||1,rot=isBurn?turn*(12+level*2):isDiscard?turn*20:turn*(meta.empowered?11:6),delay=stagger||0;
  const duration=isBurn?470+Math.min(3,level-1)*25:isDiscard?420:meta.strikeTime|| (meta.empowered?370:340);
  const frame=(t,scale,opacity,twist,lift)=>cardFlightFrame(t,dx,dy,scale,opacity,rot*t+twist,lift===undefined?arch:lift,false);
  const frames=isBurn?[frame(0,.94,1,0),frame(.12,1.08,1,-turn*3,arch*.5),frame(.48,.94,1,turn*2),frame(.82,.62,.78,turn*8),frame(1,.06,0,turn*15)]:isDiscard?[frame(0,1,1,0),frame(.18,1.04,1,-turn*3),frame(.72,.82,.82,turn*12),frame(1,.1,0,turn*20)]:[frame(0,.94,1,0,0),frame(.12,1.075,1,-turn*3,arch*.55),frame(.72,.91,1,turn*3),frame(.91,1.02,.96,turn*8,arch*.15),frame(1,.14,0,turn*11,0)];
  track(clone,duration+delay+50);motion(clone,frames,duration,CARD_EASE,'forwards',delay);tick(kind==='burn'?'burnFlight':kind==='play'?'cardFlight':'discardFlight');
  if(b)particleLine({left:sx-1,top:sy-1,width:2,height:2},b,isBurn||meta.empowered?'ember':'gold',Math.min(70,delay+18));
  if(isBurn){
   igniteEdges(clone);fxNode('ember-flare',{left:sx-20,top:sy-24,width:40,height:48},390,{width:'58px',height:'68px',background:'radial-gradient(ellipse,#fff0bf 0,rgba(255,173,79,.78) 28%,rgba(220,84,46,.26) 56%,transparent 76%)',opacity:'0'});
   burst(sx,sy,3,'ember',{rise:true,gravity:-6});setTimeout(()=>sparkStream(sx,sy,dx,dy,level>=3?'#ec8950':'#f4a05c'),Math.min(170,90+delay));
   const arrival=delay+Math.round(duration*.78);setTimeout(()=>burnChainV8(level,document.querySelector('.ember-count')?.getBoundingClientRect()),arrival);
   sound('fire',arrival,{pitch:1+Math.min(4,level-1)*.105,gain:Math.min(.98,.76+level*.045)});
  }
  else if(kind==='play'){
   playPose(!!meta.skill,dest);
   if(meta.mode){const cueRect=portraitRect(dest)||dest?.getBoundingClientRect()||a,arrival=Math.max(0,meta.strikeTime||0);setTimeout(()=>{
    chainStamp(1,meta.mode,cueRect);
    if(meta.mode==='flare'){const x=cueRect.left+cueRect.width/2,y=cueRect.top+cueRect.height*.42;ring('flare-impact',cueRect,'rgba(255,196,111,.88)',82,340,0);burst(x,y,6,'ember',{rise:true,gravity:-7});pulseLantern('ember');try{E.audio.duck(.68,540);}catch(e){}}
   },arrival);}
   const settleAt=Math.max(80,Math.round(duration*.78));setTimeout(()=>{const cueRect=portraitRect(dest)||dest?.getBoundingClientRect()||b;if(!cueRect)return;tick('cardSettle');if(reduced)return;ring('card-settle',cueRect,meta.empowered?'rgba(255,194,109,.9)':'rgba(242,215,166,.72)',meta.empowered?94:72,260,0);burst(cueRect.left+cueRect.width/2,cueRect.top+cueRect.height*.42,meta.empowered?4:2,meta.empowered?'ember':'gold',{gravity:9});},delay+settleAt);
  }
 }

  function fanDrawV8(f,index,cards){if(reduced)return;const card=cards?cards.get(String(f.card)):[...document.querySelectorAll('.hand [data-card]')].find(el=>el.dataset.card===String(f.card));if(!card)return;const pile=document.querySelector('.resources .pile-btn');if(!pile){fanDraw(card&&f,index);return;}const a=card.getBoundingClientRect(),p=pile.getBoundingClientRect(),dx=p.left+p.width/2-(a.left+a.width/2),dy=p.top+p.height/2-(a.top+a.height/2),delay=Math.min(index,5)*46,frame=(t,scale,opacity,rotation,lift)=>cardFlightFrame(t,dx,dy,scale,opacity,rotation*(1-t),lift,true);motion(card,[frame(0,.78,.16,-7,12),frame(.24,.94,.72,-3,18),frame(.76,1.045,1,1,5),frame(1,1,1,0,0)],410,CARD_EASE,'none',delay);}
 let handRunKey='';
 function reflowHandV8(run,drawn){const key=[run.seed,run.act,run.floor].join(':');if(key!==handRunKey){handRunKey=key;handLayout.clear();handLayoutScratch.clear();}const previous=handLayout,next=handLayoutScratch;next.clear();for(const card of document.querySelectorAll('.hand .card[data-card]')){const uid=card.dataset.card,x=card.offsetLeft,y=card.offsetTop,prev=previous.get(uid);if(prev&&!drawn.has(uid)&&!card.classList.contains('selected')){const dx=prev.x-x,dy=prev.y-y;if(Math.abs(dx)>3||Math.abs(dy)>3){motion(card,[{transform:'translate3d('+dx+'px,'+dy+'px,0) scale(.965)',offset:0},{transform:'translate3d('+(dx*.1)+'px,-4px,0) scale(1.018)',offset:.76},{transform:'translate3d(0,0,0) scale(1)',offset:1}],270,CARD_EASE,'none');}}next.set(uid,{x,y});}handLayout=next;handLayoutScratch=previous;handLayoutScratch.clear();}
  function actionPickCue(target){const action=target&&target.dataset&&target.dataset.action||'';if(action.startsWith('reward:')&&action!=='reward:skip'){const r=target.getBoundingClientRect();ring('reward-claim',r,'rgba(238,207,144,.86)',76,340,0);cueLabel('reward-claim-label','记忆入匣',r,'#f0d59e',45);tick('rewardClaim');return;}if(/^(rest:upgrade|upgrade:|rest:temper|temper:)/.test(action)){const temper=action.includes('temper'),r=target.getBoundingClientRect();ring(temper?'temper-pick':'upgrade-pick',r,temper?'rgba(183,205,167,.84)':'rgba(232,190,125,.88)',70,330,0);cueLabel(temper?'temper-label':'upgrade-label',temper?'淬炼落印':'锻造落锤',r,temper?'#c7d9b4':'#efd09a',42);tick(temper?'temperPick':'upgradePick');}}
  function pickFeedback(e){if(reduced)return;const target=e.target&&e.target.closest&&e.target.closest('.reward-screen .reward-choice,.reward-screen button,.shop-screen button,.shop-screen .card,.node-screen .node-options > button,.node-screen [data-action^="buy:"],.node-screen [data-action="remove"],.node-screen [data-action^="removecard:"],#overlay [data-action^="upgrade:"],#overlay [data-action^="temper:"]');if(!target)return;const r=target.getBoundingClientRect();if(!r.width||!r.height)return;const action=target.dataset.action||'',size=Math.min(116,Math.max(42,Math.max(r.width,r.height)*.44)),shop=!!target.closest('.shop-screen')||target.matches('[data-action^="buy:"],[data-action="remove"],[data-action^="removecard:"]');ring('choice-pick',r,'rgba(235,199,133,.82)',size,260,0);motion(target,[{transform:'scale(1)',offset:0},{transform:'scale(.975)',offset:.26},{transform:'scale(1.018)',offset:.72},{transform:'scale(1)',offset:1}],230,CARD_EASE,'none');actionPickCue(target);if(/^rest:upgrade|^upgrade:/.test(action))pendingChoiceCue={kind:'upgrade',rect:{left:r.left,top:r.top,width:r.width,height:r.height},at:performance.now()};else if(/^rest:temper|^temper:/.test(action))pendingChoiceCue={kind:'temper',rect:{left:r.left,top:r.top,width:r.width,height:r.height},at:performance.now()};else if(action.startsWith('reward:')&&action!=='reward:skip')pendingChoiceCue={kind:'reward',rect:{left:r.left,top:r.top,width:r.width,height:r.height},at:performance.now()};tick(shop?'shopPick':action.startsWith('reward:')?'rewardPick':'nodePick');lastPickTarget=target;lastPickTime=performance.now();}
  function keyboardPickFeedback(e){const target=e.target&&e.target.closest&&e.target.closest('.reward-screen .reward-choice,.reward-screen button,.shop-screen button,.shop-screen .card,.node-screen .node-options > button,#overlay [data-action^="upgrade:"],#overlay [data-action^="temper:"]');if(!target||target===lastPickTarget&&performance.now()-lastPickTime<500)return;pickFeedback({target});}
  function touchFeedback(e){if(e.pointerType!=='touch'&&e.pointerType!=='pen')return;const target=e.target&&e.target.closest&&e.target.closest('button,[role="button"],.hand .card');if(!target)return;tick('touchFeedback');if(reduced){const prior=target.style.outline,applied='2px solid rgba(244, 211, 151, 0.92)';target.style.outline=applied;setTimeout(()=>{if(target.isConnected&&target.style.outline===applied)target.style.outline=prior;},100);return;}const point={left:e.clientX-.5,top:e.clientY-.5,width:1,height:1},el=fxNode('touch-response',point,250,{width:'38px',height:'38px',border:'1px solid rgba(248,220,164,.9)',boxShadow:'0 0 14px rgba(235,176,102,.48)',background:'radial-gradient(circle,rgba(255,236,196,.16),transparent 70%)',opacity:'0',transform:'translate(-50%,-50%) scale(.5)'});if(el)motion(el,[{opacity:.9,transform:'translate(-50%,-50%) scale(.48)',offset:0},{opacity:.72,transform:'translate(-50%,-50%) scale(.86)',offset:.26},{opacity:0,transform:'translate(-50%,-50%) scale(1.5)',offset:1}],250,CARD_EASE,'forwards');}
 function mapNodeFeedback(e,enter){
  const node=e.target&&e.target.closest&&e.target.closest('.map-node.reachable,.map-node.done');if(!node)return;if(enter&&lastMapHover===node)return;
  if(!enter&&e.relatedTarget&&node.contains(e.relatedTarget))return;
  if(enter){lastMapHover=node;tick('mapHover');const r=node.getBoundingClientRect();if(reduced){node.style.outline='1px solid rgba(245,211,150,.72)';return;}ring('map-node-hover',r,'rgba(245,211,150,.82)',Math.min(104,Math.max(46,Math.max(r.width,r.height)*.7)),260,0);motion(node,[{transform:'scale(1)',offset:0},{transform:'scale(1.035)',offset:.42},{transform:'scale(1.012)',offset:1}],210,CARD_BOUNCE,'none');}
  else{if(lastMapHover===node)lastMapHover=null;if(reduced){node.style.outline='';return;}motion(node,[{transform:'scale(1.012)',offset:0},{transform:'scale(1)',offset:1}],160,CARD_EASE,'none');}
 }
 function potionUse(source,target,label){
  tick('potionUse');if(reduced)return;
  const from=source?.getBoundingClientRect?.()||source||document.querySelector('.combat-actions')?.getBoundingClientRect(),to=target?.getBoundingClientRect?.()||target||document.querySelector('.battlefield')?.getBoundingClientRect();if(!from||!to)return;
  const text=label||'药水 · 余火入脉';cueLabel('potion-label',text,to,'#c9dbb7',36);particleLine(from,to,'toxic',24);ring('potion-use',to,'rgba(184,215,157,.86)',82,360,52);burst(to.left+to.width/2,to.top+to.height*.42,5,'toxic',{rise:true,gravity:-10});hookSfx('potionUse',{pitch:1.06,gain:.7,tier:1});
 }
 function potionPointerFeedback(e){const target=e.target&&e.target.closest&&e.target.closest('[data-potion],.potion,[data-action^="potion:"]');if(!target)return;const r=target.getBoundingClientRect(),now=performance.now();if(now-lastPotionCueAt<180)return;lastPotionCueAt=now;potionUse(r,r,target.dataset.potionLabel||target.getAttribute('aria-label')||'药水 · 余火入脉');}
 function touchEndFeedback(e){if(e.pointerType!=='touch'&&e.pointerType!=='pen')return;const target=e.target&&e.target.closest&&e.target.closest('button,[role="button"],.hand .card');if(!target)return;tick('touchRelease');if(reduced)return;const r=target.getBoundingClientRect();ring('touch-release',r,'rgba(236,205,151,.72)',Math.min(74,Math.max(34,Math.max(r.width,r.height)*.32)),220,0);}
  document.addEventListener('pointerdown',pickFeedback,{capture:true,passive:true});document.addEventListener('pointerdown',touchFeedback,{capture:true,passive:true});document.addEventListener('pointerup',touchEndFeedback,{capture:true,passive:true});document.addEventListener('pointerdown',potionPointerFeedback,{capture:true,passive:true});document.addEventListener('pointerover',e=>mapNodeFeedback(e,true),{capture:true,passive:true});document.addEventListener('pointerout',e=>mapNodeFeedback(e,false),{capture:true,passive:true});document.addEventListener('click',keyboardPickFeedback,{capture:true});
 function clearDragTarget(state){if(!state)return;if(state.lockNode)retire(state.lockNode);state.lockNode=null;state.lockedEnemy=null;}
 function updateDragTarget(state,x,y){
  const hit=document.elementFromPoint(x,y),enemy=hit&&hit.closest('[data-enemy]');
  if(enemy===state.lockedEnemy&&state.lockNode?.isConnected)return;
  clearDragTarget(state);if(!enemy)return;state.lockedEnemy=enemy;
  const portrait=enemy.querySelector('.portrait'),r=portrait&&portrait.getBoundingClientRect();if(!r||!r.width||!r.height)return;
  const frame=document.createElement('span'),edge=document.createElement('i'),label=document.createElement('b');
  frame.className='v11-target-lock';frame.dataset.fx='target-lock';frame.setAttribute('aria-hidden','true');
  Object.assign(frame.style,{position:'fixed',left:(r.left-6)+'px',top:(r.top-6)+'px',width:(r.width+12)+'px',height:(r.height+12)+'px',zIndex:'15045',pointerEvents:'none',contain:'layout style paint'});
  Object.assign(edge.style,{position:'absolute',inset:'0',display:'block',border:'1px solid rgba(255,219,157,.94)',borderRadius:'48% 48% 38% 38%',boxShadow:'0 0 12px rgba(245,169,91,.55)',opacity:'.9'});
  Object.assign(label.style,{position:'absolute',left:'50%',top:'-15px',transform:'translateX(-50%)',padding:'2px 7px',border:'1px solid rgba(255,219,157,.72)',borderRadius:'999px',background:'rgba(22,25,21,.92)',color:'#ffe2b4',font:'800 10px Georgia,serif',letterSpacing:'.08em',whiteSpace:'nowrap',boxShadow:'0 1px 6px #100c09'});
  label.textContent='锁定';frame.append(edge,label);document.body.appendChild(frame);state.lockNode=track(frame,12000);tick('targetLock');
  if(!reduced)motion(edge,[{opacity:.35,transform:'scale(.94)'},{opacity:1,transform:'scale(1.025)',offset:.42},{opacity:.88,transform:'scale(1)',offset:1}],220,CARD_EASE,'none');
 }
 function returnDrag(state){
  if(!state)return;clearDragTarget(state);if(state.card&&state.card.isConnected)state.card.style.opacity=state.opacity||'';const ghost=state.ghost;if(!ghost||!ghost.isConnected)return;
  const r=ghost.getBoundingClientRect(),dx=state.rect.left-r.left,dy=state.rect.top-r.top;ghost.style.transition='none';ghost.style.left=r.left+'px';ghost.style.top=r.top+'px';ghost.style.transform='none';if(reduced){ghost.remove();return;}
  motion(ghost,[{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+dx+'px,'+dy+'px) scale(.88)',opacity:0}],210,CARD_EASE,'forwards');track(ghost,235);
 }
  document.addEventListener('pointerdown',e=>{if(innerHeight>innerWidth||e.button>0)return;const card=e.target.closest&&e.target.closest('.hand .card[data-card]');if(!card)return;dragState={uid:String(card.dataset.card),card,rect:card.getBoundingClientRect(),x:e.clientX,y:e.clientY,pointerId:e.pointerId,opacity:card.style.opacity,ghost:null,lockedEnemy:null,lockNode:null,lastTrailAt:0,lastTrailPoint:null};},{capture:true,passive:true});
 document.addEventListener('pointermove',e=>{const state=dragState;if(!state||state.pointerId!=null&&state.pointerId!==e.pointerId)return;if(!state.ghost&&Math.hypot(e.clientX-state.x,e.clientY-state.y)>13){const ghost=state.card.cloneNode(true);ghost.classList.remove('selected','tutorial-highlight','empower-ready');ghost.classList.add('flying-card','v11-drag-proxy');ghost.dataset.fx='card-drag';ghost.removeAttribute('data-card');ghost.setAttribute('aria-hidden','true');Object.assign(ghost.style,{position:'fixed',left:state.rect.left+'px',top:state.rect.top+'px',width:state.rect.width+'px',height:state.rect.height+'px',margin:'0',zIndex:'15031',pointerEvents:'none',transformOrigin:'50% 54%',willChange:'transform,opacity',transition:reduced?'none':'transform 64ms '+CARD_EASE,opacity:'.98'});document.body.appendChild(ghost);state.ghost=ghost;state.card.style.opacity='.16';}
  if(state.ghost){const now=performance.now(),point={left:e.clientX-.5,top:e.clientY-.5,width:1,height:1},prior=state.lastTrailPoint;if(!reduced&&prior&&now-state.lastTrailAt>38&&Math.hypot(e.clientX-prior.x,e.clientY-prior.y)>20){particleLine({left:prior.x-.5,top:prior.y-.5,width:1,height:1},point,'gold',0);state.lastTrailAt=now;tick('dragTrail');}state.lastTrailPoint={x:e.clientX,y:e.clientY};const dx=e.clientX-state.x,dy=e.clientY-state.y,angle=Math.sign(dx)||1;state.ghost.style.transform=reduced?'translate3d('+dx+'px,'+(dy-9)+'px,0)':'translate3d('+dx+'px,'+(dy-13)+'px,0) scale(1.045) rotate('+(angle*1.1)+'deg)';updateDragTarget(state,e.clientX,e.clientY);}
 },{capture:true,passive:true});
 document.addEventListener('pointerup',e=>{const state=dragState;if(!state||state.pointerId!=null&&state.pointerId!==e.pointerId)return;dragState=null;clearDragTarget(state);if(!state.ghost)return;const hit=document.elementFromPoint(e.clientX,e.clientY),enemy=hit&&hit.closest('[data-enemy]');if(enemy){tick('dragCommit');if(!reduced){const r=enemy.querySelector('.portrait')?.getBoundingClientRect()||enemy.getBoundingClientRect();ring('drag-commit',r,'rgba(255,220,164,.88)',88,260,0);}dragVisual={uid:state.uid,el:state.ghost,opacity:state.opacity,pending:true};setTimeout(()=>{if(dragVisual&&dragVisual.el===state.ghost){dragVisual=null;returnDrag(state);}},90);}else returnDrag(state);},{capture:true,passive:true});
 document.addEventListener('pointercancel',()=>{const state=dragState;dragState=null;if(state)returnDrag(state);},{capture:true,passive:true});
 window.addEventListener('blur',()=>{const state=dragState;dragState=null;if(state)returnDrag(state);},{passive:true});
 document.addEventListener('pointerover',e=>{if(reduced||dragState||e.pointerType==='touch')return;const card=e.target.closest&&e.target.closest('.hand .card');if(!card||e.relatedTarget&&card.contains(e.relatedTarget))return;const base=card.classList.contains('selected')?'translateY(-14px) scale(1.055)':'translateY(-10px) scale(1.035)',lift=card.classList.contains('selected')?'translateY(-17px) scale(1.075) rotate(-.4deg)':'translateY(-13px) scale(1.055) rotate(-.4deg)';motion(card,[{transform:getComputedStyle(card).transform==='none'?'translateY(0) scale(1)':getComputedStyle(card).transform,offset:0},{transform:lift,offset:.66},{transform:base,offset:1}],250,CARD_BOUNCE,'none');});
 document.addEventListener('pointerout',e=>{if(reduced||dragState||e.pointerType==='touch')return;const card=e.target.closest&&e.target.closest('.hand .card');if(!card||e.relatedTarget&&card.contains(e.relatedTarget))return;const target=card.classList.contains('selected')?'translateY(-14px) scale(1.055)':'translateY(0) scale(1)';motion(card,[{transform:getComputedStyle(card).transform,offset:0},{transform:target,offset:1}],190,CARD_EASE,'none');});

 E.fx={
  metrics,
  get activeCount(){return activeFx.size+sparkParticles.length;},
  get quality(){return reduced?{tier:'reduced',ambientFps:0,particleScale:0,transientScale:0,resourceScale,reason:'prefers-reduced-motion'}:{...qualityTiers[qualityIndex],resourceScale,activeBudget:activeFxLimit(),sparkBudget:sparkLimit(),sparkParticles:sparkParticles.length,sparkPool:sparkPool.length,sparkSprites:sparkSprites.size,reason:qualityReason,ambientTarget,ambientParticles:ambientLayer?ambientNodes.size:container?container.particles.count:embers.length};},
  _qualitySample:qualitySample,
  get backend(){return {animation:'native',particles:library,transientParticles:'pooled-canvas',spriteCache:typeof OffscreenCanvas==='function'?'offscreen':'canvas',reduced};},
  enter(sceneName){lastScene=sceneName;if(reduced)return;const el=document.querySelector('.scene');if(el){el.classList.add('scene-enter-v5');motion(el,[{opacity:.78,transform:'translateY(5px) scale(.997)'},{opacity:1,transform:'translateY(-1px) scale(1.002)',offset:.74},{opacity:1,transform:'translateY(0) scale(1)'}],300,'cubic-bezier(.16,.84,.24,1)');setTimeout(()=>el.classList.remove('scene-enter-v5'),340);if(el.matches('.node-screen'))nodeArrivalBeat();}},
  cardPlay(uid,targetUid){
   tick('cardPlay');const r=E.UI&&E.UI.run,b=r&&r.battle,data=cardData(uid);syncRunSignals(r);if(b)for(const f of b.fx)if(f.type==='death')preserveDeathV8(f.target);const empowered=!!(b&&b.effectTier==='ember'),rekindled=!!((r&&r.stats&&(r.stats.rekindles||0)>lastRekindles)||(b&&b.fx&&b.fx.some(f=>f.type==='status'&&typeof f.n==='string'&&f.n.startsWith('回收 ')))),mode=rekindled?'rekindle':empowered?'flare':null;
   if(r&&r.stats)lastRekindles=r.stats.rekindles||0;const newlyBurned=collectNewBurns(r),hits=(data&&data.effects||[]).reduce((n,e)=>n+Math.max(1,e.hits||1),0);const firstAttack=(b&&b.fx||[]).find(f=>f.attack&&f.target===targetUid&&!f.apply&&['damage','burn','poison'].includes(f.type)),strikeMs=firstAttack?attackFlightMs[hitSize(firstAttack)]:0;playContext={turn:b&&b.turn,uid,target:targetUid,type:data&&data.type,name:data&&data.name,hits,empowered,rekindle:rekindled,mode,strikeMs,ashdial:!!(b&&b.ashdialTurn===b.turn&&b.recoveryTurn===b.turn&&b.fx.some(f=>f.type==='status'&&f.n==='余烬脉冲'))};
   const dest=entity(targetUid)||entity('hero'),skill=!!(data&&['技能','能力'].includes(data.type));cloneCardV8(uid,'play',dest,{empowered,skill,mode,strikeTime:strikeMs});newlyBurned.forEach((burnedUid,i)=>{tick('burnCard');cloneCardV8(burnedUid,'burn',document.querySelector('.ember-count'),{chainLevel:Math.max(1,(b&&b.burnsThisTurn||1)-newlyBurned.length+i+1)},i*BURN_CHAIN_GAP);});
  },
  burn(uid){const r=E.UI&&E.UI.run,b=r&&r.battle,level=Math.max(1,b&&b.burnsThisTurn||1);syncRunSignals(r);lastBurnedCounts=burnedCounts(r);tick('burnCard');cloneCardV8(uid,'burn',document.querySelector('.ember-count'),{chainLevel:level});},
  discard(uids){if(!uids||!uids.length)return;tick('discardCards');uids.slice(0,8).forEach((uid,i)=>cloneCardV8(uid,'discard',null,{},i*34));},
  encounter,
  potionUse,
  afterRender(r){
   labelObstacles=null;
   syncRunSignals(r);
   // Audio also consumes progress and relic cues before the FX queue is drained.
   const music=musicFor(r);try{E.audio.scene(music);lastMusicScene=music;}catch(e){}
   const entityNodes=[...document.querySelectorAll('[data-entity]')];
   let rebuildEntities=!renderEntities||renderEntities.size!==entityNodes.length;
   if(!rebuildEntities)for(const el of entityNodes){if(renderEntities.get(el.dataset.entity)!==el){rebuildEntities=true;break;}}
   if(rebuildEntities){renderEntities=new Map(entityNodes.map(el=>[el.dataset.entity,el]));portraitRects.clear();for(const[uid,el]of renderEntities){const portrait=el.querySelector('.portrait');if(portrait)portraitRects.set(uid,portrait.getBoundingClientRect());}}
   const economyBattleKey=r.battle&&[r.battle.turn,r.hp,r.battle.block,r.battle.empower,...r.battle.enemies.map(e=>[e.uid,e.hp,e.block,e.phase,e.intent&&e.intent.kind,e.intent&&e.intent.n,Object.entries(e.status||{}).sort().join(',')].join(':'))].join('|')||'';
   const economyRefresh=qualityIndex!==2||economyBattleKey!==lastEconomyBattleKey;
   if(qualityIndex===2&&economyBattleKey)lastEconomyBattleKey=economyBattleKey;
   if(qualityIndex!==2||!observedToast)watchAchievementToast();
   if(pendingChoiceCue){const age=performance.now()-pendingChoiceCue.at;if(age<900){choiceResolveBeat(pendingChoiceCue);pendingChoiceCue=null;}else pendingChoiceCue=null;}
   try{
   const scene=r.phase+':'+r.act+':'+r.floor;if(scene!==phaseKey){phaseKey=scene;this.enter(scene);if(r.phase==='reward'){sound('reward',430);tick('reward');decorateReward();}if(r.phase==='won'||r.phase==='lost')sceneResult(r);}
   if(r.phase==='map'){decorateMap();mapJourneyBeat(r);}else mapTravelArrival(r);if(r.phase==='reward')decorateReward();if(!r.battle){cleanupIdle();return;}
   if(r.phase==='battle'){encounter(r);if(qualityIndex!==2||economyRefresh){ensureAtmosphere();for(const el of entityNodes)idle(el);cleanupIdle();markStatuses(r);syncStatusAuras(r);decorateBattle(r);trackIntentChanges(r);for(const e of r.battle.enemies){const old=phases.get(e.uid);if(old!==undefined&&e.phase!==old)phaseTransitionBeat(e,old,e.phase,r);phases.set(e.uid,e.phase);}for(const el of entityNodes)rects.set(el.dataset.entity,el.getBoundingClientRect());}}
   const events=r.battle.fx.splice(0),draw=events.filter(f=>f.type==='draw'),deckState={draw:r.battle.draw?.length||0,discard:r.battle.discard?.length||0};
   if(qualityIndex===2){
    const economyBeats=planBeats(r,events);
    // Economy keeps the readable rule tokens and distinct relic/pulse cues,
    // then skips the full arc/pose/particle choreography for this batch.
    const counterNode=document.querySelector('.ember-count'),labelSlots=new Map(),labelTotals=new Map(),labelKey=f=>(f.type==='ember'?'counter:':'entity:')+f.target;
    for(const f of events)if(['damage','block','poison','burn','heal','ember','status'].includes(f.type)){const key=labelKey(f);labelSlots.set(f,labelTotals.get(key)||0);labelTotals.set(key,(labelTotals.get(key)||0)+1);}
    let hitSounded=false,relicVisuals=0;
    for(const f of events){
     if(!['damage','block','poison','burn','heal','ember','status','death','ultimate'].includes(f.type))continue;
     tick(f.type);if(f.type==='draw'||f.type==='discard')continue;
      const el=entity(f.target),rect=f.type==='ember'&&counterNode?counterNode.getBoundingClientRect():rects.get(f.target)||portraitRect(el),labelRect=el&&['damage','block','poison','burn','heal','status'].includes(f.type)?portraitRect(el)||rect:rect,relicProc=f.type==='status'&&['余烬回环','回薪扣','窑火回炼','拾灰秤','封火匣','脉鸣铃','回环炭芯','灰脉刻盘'].includes(f.n),pulseProc=f.type==='status'&&f.n==='余烬脉冲',pulseLoop=f.type==='status'&&f.n==='脉冲回环';
      if(rect&&(reduced||!relicProc&&!pulseProc&&!pulseLoop))labelV8(f,labelRect||rect,labelSlots.get(f)||0,labelTotals.get(labelKey(f))||1,economyBeats.get(f)||{strike:Math.min(180,(labelSlots.get(f)||0)*52),size:hitSize(f),repeat:false,combo:1});
     if(f.type==='damage'&&!hitSounded){sound('hit',0,{tier:hitSize(f)});hitSounded=true;}
     else if(f.type==='block')sound('block',0,{gain:.72});
     else if(f.type==='poison'&&f.apply)sound('poison',0,{gain:.68});
     else if(f.type==='burn'&&f.apply)sound('fire',0,{gain:.68});
     if(f.type==='status'&&typeof f.n==='string'){
      if(f.n==='余烬脉冲'){emberPulseBeat(rect);if(playContext?.ashdial)relicProcBeat('灰脉刻盘',true);}
      else if(f.n==='脉冲回环')pulseLoopBeat(rect);
      else if(f.n.startsWith('回收'))rekindleBeat();
      else if(relicProc)relicProcBeat(f.n,true);
     }
    }
    if(lastDeckState&&lastDeckState.draw===0&&lastDeckState.discard>0&&draw.length)shuffleBeat();
    lastDeckState=deckState;
    if(r.phase==='battle')updateVitals(r);
    playContext=null;
    return;
   }
   const beats=planBeats(r,events);
   if(lastDeckState&&lastDeckState.draw===0&&lastDeckState.discard>0&&draw.length)shuffleBeat();
   lastDeckState=deckState;
   if(r.phase==='battle')updateVitals(r);
   const labelSlots=new Map(),labelTotals=new Map(),labelKey=f=>(f.type==='ember'?'counter:':'entity:')+f.target;
   for(const f of events)if(['damage','block','poison','burn','heal','ember','status'].includes(f.type)){
    const key=labelKey(f);labelSlots.set(f,labelTotals.get(key)||0);labelTotals.set(key,(labelTotals.get(key)||0)+1);
   }
   reflowHandV8(r,new Set(draw.map(f=>String(f.card))));
   if(draw.length){sound('cardDraw',35);tick('draw');const handCards=new Map([...document.querySelectorAll('.hand [data-card]')].map(el=>[String(el.dataset.card),el]));draw.forEach((f,i)=>fanDrawV8(f,i,handCards));}
   const counter=document.querySelector('.ember-count');
   let relicVisuals=0;
   for(const f of events){
    if(!['damage','block','poison','burn','heal','ember','status','death','ultimate','draw','discard'].includes(f.type))continue;
    tick(f.type);if(f.type==='draw'||f.type==='discard')continue;
    const el=entity(f.target),beat=beats.get(f),rect=f.type==='ember'&&counter?counter.getBoundingClientRect():rects.get(f.target),labelRect=el&&['damage','block','poison','burn','heal','status'].includes(f.type)?portraitRect(el)||rect:rect;
    if(f.type==='death'){deathBeat(el,rect,beat.strike);continue;}
    if(!rect)continue;
    if(f.type==='ultimate'){sound('ultimate',75);if(!reduced){screenFlash('ultimate',350);const target=entity(f.target)||entity('hero'),tr=target&&target.getBoundingClientRect()||rect;ring('ultimate',tr,'rgba(255,225,172,.94)',126,620,54);const centerRect={left:innerWidth*.22,top:innerHeight*.12,width:innerWidth*.56,height:innerHeight*.7},nova=fxNode('nova',centerRect,850,{width:'min(66vw,620px)',height:'min(64vh,420px)',background:'radial-gradient(ellipse,#fff4d7b8 0,#ffd07877 13%,#e7814142 32%,rgba(101,61,48,.12) 56%,transparent 74%)',borderRadius:'50%',opacity:'0'});if(nova)motion(nova,[{opacity:0,transform:'translate(-50%,-50%) scale(.36)',offset:0},{opacity:.84,transform:'translate(-50%,-50%) scale(.86)',offset:.25},{opacity:.4,transform:'translate(-50%,-50%) scale(1.12)',offset:.68},{opacity:0,transform:'translate(-50%,-50%) scale(1.23)',offset:1}],620,'cubic-bezier(.12,.8,.22,1)');const char=E.UI&&E.UI.run&&E.UI.run.char;banner((E.characters[char]?.ultimate||'万灯归烬')+' · 绝式',820,'ultimate-banner');burst(innerWidth*.5,innerHeight*.45,14,'ember',{gravity:12});pulseLantern('ember');if(!events.some(x=>x.type==='damage')){shake('heavy');hitStop(3);}}continue;}
    const relicProc=f.type==='status'&&['余烬回环','回薪扣','窑火回炼','拾灰秤','封火匣','脉鸣铃','回环炭芯'].includes(f.n),pulseProc=f.type==='status'&&f.n==='余烬脉冲',pulseLoop=f.type==='status'&&f.n==='脉冲回环';
     if(reduced||!relicProc&&!pulseProc&&!pulseLoop)labelV8(f,labelRect||rect,labelSlots.get(f)||0,labelTotals.get(labelKey(f))||1,beat);
    if(f.type==='damage')impactBeat(f,rect,el,beat);
   else if(f.type==='block'){sound('block',26);if(!reduced){const pr=portraitRect(el)||rect;ring('shield',pr,'rgba(166,218,230,.9)',98,420,24);if(qualityIndex!==2)burst(rect.left+rect.width/2,rect.top+rect.height*.4,5,'light',{gravity:8});}}
    else if(f.type==='poison'){if(f.apply)sound('poison',45);if(!reduced){const pr=portraitRect(el)||rect;if(qualityIndex===2){ring('economy-poison',pr,'rgba(169,199,139,.55)',58,240,20);}else{const haze=fxNode('toxic-haze',{left:pr.left-15,top:pr.top+pr.height*.3,width:pr.width+30,height:pr.height*.65},720,{width:(pr.width+42)+'px',height:(pr.height*.72)+'px',background:'radial-gradient(ellipse at 48% 72%,rgba(147,196,119,.44),transparent 68%),radial-gradient(circle at 29% 48%,rgba(188,216,145,.24),transparent 34%)',opacity:'0'});if(haze)motion(haze,[{opacity:0,transform:'translate(-50%,-50%) scale(.72)',offset:0},{opacity:.72,transform:'translate(-50%,-55%) scale(1)',offset:.28},{opacity:.28,transform:'translate(-50%,-72%) scale(1.16)',offset:.68},{opacity:0,transform:'translate(-50%,-88%) scale(1.26)',offset:1}],700,'cubic-bezier(.15,.76,.24,1)');ring('toxic-ring',pr,'rgba(169,199,139,.62)',74,380,60);burst(pr.left+pr.width/2,pr.top+pr.height*.55,f.apply?8:4,'toxic',{rise:true,gravity:-9});pulseLantern('toxic');}}}
    else if(f.type==='burn'){if(f.apply)sound('fire',55);if(!reduced){const pr=portraitRect(el)||rect;if(qualityIndex===2){ring('economy-burn',pr,'rgba(238,165,103,.62)',62,240,20);}else{const flame=fxNode('fire',pr,650,{width:Math.max(50,pr.width*.54)+'px',height:Math.max(76,pr.height*.68)+'px',borderRadius:'46% 46% 30% 30%',background:'radial-gradient(ellipse at 50% 84%,#fff0b4 0,rgba(255,174,76,.76) 14%,rgba(232,111,48,.44) 39%,rgba(174,75,52,.08) 66%,transparent 74%)',opacity:'0'});if(flame)motion(flame,[{opacity:0,transform:'translate(-50%,-38%) scale(.6,.55)',offset:0},{opacity:.82,transform:'translate(-50%,-48%) scale(.86,1.02)',offset:.22},{opacity:.58,transform:'translate(-50%,-63%) scale(1.08,.94)',offset:.62},{opacity:0,transform:'translate(-50%,-77%) scale(1.12,.8)',offset:1}],600,'cubic-bezier(.14,.78,.23,1)');ring('burn-ring',pr,'rgba(238,165,103,.72)',88,420,30);burst(pr.left+pr.width/2,pr.top+pr.height*.72,f.apply?9:5,'ember',{rise:true,gravity:-10});pulseLantern('ember');}}}
    else if(f.type==='heal'){sound('heal',28);if(!reduced){const pr=portraitRect(el)||rect;ring('heal',pr,'rgba(188,217,157,.84)',108,520,25);burst(rect.left+rect.width/2,rect.top+rect.height*.55,6,'light',{rise:true,gravity:-18});}}
    else if(f.type==='ember'){if(typeof f.n==='string'&&f.n.startsWith('−')){if(E.audio&&typeof E.audio.sfx==='function'&&E.audio.hooks&&E.audio.hooks.transmute)try{E.audio.sfx(E.audio.hooks.transmute,{pitch:1.02,gain:.84,tier:2});}catch(e){}}else sound('fire',82);if(!reduced){fxNode('ember-flare',rect,300,{width:'72px',height:'84px',background:'radial-gradient(ellipse,#fff1c6 0,rgba(250,164,71,.68) 25%,rgba(214,85,46,.2) 52%,transparent 74%)',opacity:'0'});burst(rect.left+rect.width/2,rect.top+rect.height*.35,6,'ember',{rise:true,gravity:-7});if(counter){counter.classList.add('ember-charge');motion(counter,[{transform:'scale(1)',opacity:1},{transform:'scale(1.2)',opacity:1,offset:.34},{transform:'scale(.99)',opacity:1,offset:.73},{transform:'scale(1)',opacity:1}],300,'cubic-bezier(.16,1.15,.3,1)');setTimeout(()=>counter.classList.remove('ember-charge'),430);}pulseLantern('ember');}}
    else if(f.type==='status'){sound('uiClick',32,{pitch:.82,gain:.72});if(!reduced){const pr=portraitRect(el)||rect;if(!relicProc&&!pulseProc&&!pulseLoop)ring('status',pr,'rgba(222,192,138,.78)',82,410,25);const icon=el&&el.querySelector('[data-status="'+f.status+'"]'),ir=icon&&icon.getBoundingClientRect();if(ir&&!relicProc&&!pulseProc&&!pulseLoop)burst(ir.left+ir.width/2,ir.top+ir.height/2,5,'light',{rise:true,gravity:-5});}if(typeof f.n==='string'){if(f.n==='余烬脉冲'){emberPulseBeat(rect);if(playContext?.ashdial)relicProcBeat('灰脉刻盘',relicVisuals++<2);}else if(f.n==='脉冲回环')pulseLoopBeat(rect);else if(f.n.startsWith('回收'))rekindleBeat();else if(relicProc)relicProcBeat(f.n,relicVisuals++<2);}}
    if((f.type==='poison'||f.type==='burn')&&!f.apply&&Number(f.n)>0){settlementBeat(f.type,rect,f);impactBeat(f,rect,el,beat);}
   }
   }finally{playContext=null;}
  }
 };
 async function particles(){if(reduced)return;const epoch=motionEpoch,layer=document.createElement('div');layer.id='ember-particles';Object.assign(layer.style,{position:'fixed',inset:'0',pointerEvents:'none'});document.body.prepend(layer);
  if(typeof layer.animate==='function'){
   library='compositor';ambientLayer=layer;
   for(let i=0;i<ambientBudget();i++)addAmbientEmber();
   applyQuality();return;
  }
  if(window.tsParticles&&tsParticles.load){try{container=await tsParticles.load({id:'ember-particles',options:{fullScreen:{enable:false},fpsLimit:qualityTiers[qualityIndex].ambientFps,detectRetina:false,background:{color:'transparent'},interactivity:{events:{onHover:{enable:false},onClick:{enable:false}}},particles:{number:{value:ambientBudget()},color:{value:['#d8a06a','#a6b29a','#f0d099','#cc795b','#e7ba78']},opacity:{value:{min:.15,max:.55},animation:{enable:true,speed:.28,minimumValue:.1,sync:false}},size:{value:{min:.65,max:2.2}},move:{enable:true,direction:'top',speed:{min:.16,max:.58},drift:{min:-.12,max:.34},wobble:{enable:true,distance:8,speed:3},outModes:{default:'out'}},links:{enable:false}}}});if(epoch!==motionEpoch||reduced){container.destroy();container=null;layer.remove();return;}library='tsParticles';applyQuality();return;}catch(e){}}
  library='canvas';canvas=document.getElementById('native-embers');if(!canvas){canvas=document.createElement('canvas');canvas.id='native-embers';document.body.prepend(canvas);}ctx=canvas.getContext('2d');if(!ctx)return;let w=0,h=0,dpr=1,last=0,wind=0;const resize=()=>{w=innerWidth;h=innerHeight;dpr=Math.min(1.5,window.devicePixelRatio||1);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.setTransform(dpr,0,0,dpr,0,0);};resize();window.addEventListener('resize',resize,{passive:true});let lastDraw=0;function frame(t){raf=requestAnimationFrame(frame);if(!ctx||document.hidden){last=0;lastDraw=0;return;}if(lastDraw&&t-lastDraw<1000/qualityTiers[qualityIndex].ambientFps-1)return;lastDraw=t;const cap=ambientBudget(),dt=last?Math.min(8,(t-last)/16.67):1;last=t;wind=.095+Math.sin(t*.00016)*.075;if(embers.length<cap&&Math.random()<.19*dt)embers.push({x:Math.random()*w,y:h+8,v:.22+Math.random()*.52,r:.45+Math.random()*1.55,a:.14+Math.random()*.38,phase:Math.random()*6,wind:(Math.random()-.42)*.22});ctx.clearRect(0,0,w,h);for(const p of embers){p.y-=p.v*dt;p.x+=(wind+p.wind+Math.sin(p.y*.014+p.phase)*.12)*dt;const life=Math.max(0,Math.min(1,(h-p.y)/h)),flicker=.78+.22*Math.sin(t*.002+p.phase);ctx.fillStyle='rgba(231,164,103,'+(p.a*flicker*Math.max(0,Math.sin(life*Math.PI)))+')';ctx.beginPath();ctx.ellipse(p.x,p.y,p.r*.72,p.r,Math.sin(p.phase)*.24,0,Math.PI*2);ctx.fill();}embers=embers.filter(p=>p.y>-12);}frame(0);}
 particles();
 function motionPreferenceChanged(event){
  const next=!!event.matches;if(next===reduced)return;reduced=next;motionEpoch++;resetQualityWindow();
  if(next){
   clearTimeout(qualityThrottleTimer);clearTimeout(ambientAdjustTimer);qualityThrottleTimer=ambientAdjustTimer=0;
   if(qualityRaf)cancelAnimationFrame(qualityRaf);qualityRaf=0;if(raf)cancelAnimationFrame(raf);raf=0;releaseHold();
   for(const el of [...activeFx])retire(el);while(sparkParticles.length)releaseSpark(sparkParticles.length-1);
   if(sparkRaf)cancelAnimationFrame(sparkRaf);sparkRaf=0;if(sparkContext)sparkContext.clearRect(0,0,innerWidth,innerHeight);if(sparkCanvas)sparkCanvas.style.display='none';
   for(const [img,a] of idleMotions){a.cancel();idleMotions.delete(img);}for(const a of atmosphereMotions)a.cancel();atmosphereMotions.clear();
   for(const [el,a] of ambientNodes){a.cancel();el.remove();}ambientNodes.clear();if(ambientLayer)ambientLayer.remove();ambientLayer=null;
   if(container){try{container.destroy();}catch(e){}container=null;}if(canvas){canvas.remove();canvas=null;ctx=null;embers=[];}library='disabled';
   try{for(const animation of document.getAnimations())animation.cancel();}catch(e){}document.documentElement.dataset.emberQuality='reduced';return;
  }
  qualityReason='motion-preference-restored';applyQuality();if(qualityIndex!==2)qualityRaf=requestAnimationFrame(qualityFrame);particles();
 }
 if(motionQuery){if(typeof motionQuery.addEventListener==='function')motionQuery.addEventListener('change',motionPreferenceChanged);else if(typeof motionQuery.addListener==='function')motionQuery.addListener(motionPreferenceChanged);}
})(window.ES);
