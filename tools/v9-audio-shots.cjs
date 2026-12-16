'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {lab,root,round}=require('./v9-audio-lab.cjs');
const assert=require('node:assert/strict');
lab('shots',async({open,report})=>{
 const out=path.join(root,'shots','v9-audio');fs.mkdirSync(out,{recursive:true});report.shots=[];
 for(const [width,height] of [[844,390],[667,375]]){
  const p=await open(width,height);
  await p.evaluate(()=>{
   window.round=x=>Math.round(x*1000)/1000;window.__beats={animations:[],sounds:[]};
   const remove=window.__originalRemove=Element.prototype.remove;Element.prototype.remove=function(){if(['impact-core','shield-shatter','dissolve'].includes(this.dataset?.fx))return;return remove.call(this);};
   const animate=Element.prototype.animate;
   Element.prototype.animate=function(frames,options){
    const result=animate.call(this,frames,options),classes=typeof this.className==='string'?this.className:'';
    if(classes.includes('damage-float')||this.dataset?.fx==='impact-anticipation'||this.dataset?.fx==='impact-core'||this.dataset?.fx==='slash'||this.dataset?.fx==='shield-shatter')
     window.__beats.animations.push({t:performance.now(),cls:classes,kind:this.dataset?.fx||'',options,animation:result});
    return result;
   };
   const original=ES.audio.sfx.bind(ES.audio);
   ES.audio.sfx=(kind,options)=>{window.__beats.sounds.push({t:performance.now(),kind,options});return original(kind,options);};
  });
  await p.mouse.click(16,16);await p.waitForFunction(()=>ES.audio.started);
  await p.evaluate(()=>{
   const E=ES,r=E.newRun('warden',420690,[],0);r.tutorial={active:false};E.UI.meta.tutorialSeen=true;
   r.current={id:'phone-fx',type:'fight'};E.startBattle(r,['bat','sentry']);E.UI.run=r;
   for(const e of r.battle.enemies){e.hp=e.maxHp=900;}
   r.battle.energy=10;r.battle.hand=['cut','guard','cut','guard','cut'].map(id=>E.card(r,id));r.battle.fx=[];
   E.UI.render();
  });
  await p.evaluate(()=>{const t=document.querySelector('#toast');if(t)t.style.display='none';});
  await p.waitForTimeout(700);
  async function take(kind,seed,fn){
   await p.evaluate(()=>{
    window.__beats.animations=[];window.__beats.sounds=[];
    for(const node of document.querySelectorAll('.damage-float,.v8-flight,[data-fx]'))
     if(node.dataset?.fx||node.classList.contains('damage-float')||node.classList.contains('v8-flight'))window.__originalRemove.call(node);
   });
   const setup=await p.evaluate(fn),query={ 'damage-impact':'[data-fx="impact-core"]','shield-break':'[data-fx="shield-shatter"]',death:'[data-fx="dissolve"]'}[kind];
   if(query)await p.waitForSelector(query,{timeout:5000});
   else if(kind==='damage-windup')await p.waitForFunction(()=>window.__beats.sounds.some(x=>x.kind==='slash'),null,{timeout:5000});
   else if(kind==='damage-settle')await p.waitForFunction(()=>window.__beats.sounds.some(x=>x.kind==='hit'),null,{timeout:5000});
   await p.evaluate(async kind=>{
    const rows=window.__beats.animations;
    for(const row of rows){
     const a=row.animation,delay=Number(row.options?.delay)||0;if(!a)continue;
     try{a.pause();let time=0;
      if(row.kind==='impact-anticipation')time=kind==='damage-windup'?42:130;
      else if(row.kind==='impact-core')time=kind==='damage-settle'?35:12;
      else if(row.kind==='shield-shatter'||row.kind==='dissolve')time=28;
      else if(row.cls.includes('damage-float'))time=kind==='damage-windup'?delay-24:kind==='damage-settle'?delay+560:delay+58;
      else if(row.kind==='slash')time=140;
      else time=kind==='damage-windup'?55:120;
      a.currentTime=Math.max(0,time);
     }catch(e){}
    }
    void document.body.offsetHeight;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   },kind);
   const rec=await p.evaluate(()=>({
    sounds:window.__beats.sounds.map(s=>({kind:s.kind,atMs:window.round(s.t),pitch:s.options?.pitch??null,gain:s.options?.gain??null})),
    animations:window.__beats.animations.map(a=>({kind:a.kind||a.cls,atMs:window.round(a.t),delayMs:a.options?.delay||0,durationMs:a.options?.duration||0})),
    visibleLabels:[...document.querySelectorAll('.damage-float.v9-beat')].map(e=>e.textContent),
    visibleFX:[...document.querySelectorAll('[data-fx]')].map(e=>e.dataset.fx).slice(0,16),
    activeFX:ES.fx.activeCount,scene:ES.audio.currentScene,volume:ES.audio.volume,muted:ES.audio.muted
   }));
   const beat=setup.beat;
   assert(rec.scene==='battle'&&!rec.muted&&rec.volume>0,'Shot must have unmuted combat audio');
   if(kind.startsWith('damage')){
    assert(rec.animations.some(x=>x.kind==='impact-anticipation'),'Missing wind-up '+JSON.stringify({setup,rec,reduced:await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),metrics:await p.evaluate(()=>ES.fx.metrics)}));
    if(kind!=='damage-windup')assert(rec.animations.some(x=>x.kind==='impact-core'),'Missing impact');
    assert(rec.sounds.some(x=>x.kind==='slash'),'Missing wind-up cue '+JSON.stringify({setup,rec,metrics:await p.evaluate(()=>ES.fx.metrics)}));
    if(kind==='damage-impact'||kind==='damage-settle')assert(rec.sounds.some(x=>x.kind==='hit'),'Missing impact cue');
   }
   if(kind==='shield-break')assert(rec.sounds.some(x=>x.kind==='shieldBreak'),'Missing shield-break cue');
   if(kind==='death')assert(rec.sounds.some(x=>x.kind==='death'),'Missing death cue');
   const name=width+'x'+height+'-'+kind+'.png',dest=path.join(out,name);
   await p.screenshot({path:dest,animations:'allow'});
   report.shots.push({name,beat,viewport:{width,height},setup,observed:rec,size:fs.statSync(dest).size,
    sha256:crypto.createHash('sha256').update(fs.readFileSync(dest)).digest('hex')});
  }
  await take('damage-windup',{target:'elite'},()=>{
   const E=ES,r=E.UI.run,b=r.battle,target=b.enemies[0].uid;b.fx.push({type:'damage',target,n:31,attack:true,source:'hero',tier:'ember',crit:true});
   E.UI.render();return{target,beat:'142 ms heavy-hit anticipation'};
  });
  await take('damage-impact',{target:'elite'},()=>{
   const E=ES,r=E.UI.run,b=r.battle,target=b.enemies[0].uid;b.fx.push({type:'damage',target,n:31,attack:true,source:'hero',tier:'ember',crit:true});
   E.UI.render();return{target,beat:'142 ms contact and weighted-number apex'};
  });
  await take('damage-settle',{target:'elite'},()=>{
   const E=ES,r=E.UI.run,b=r.battle,target=b.enemies[0].uid;b.fx.push({type:'damage',target,n:31,attack:true,source:'hero',tier:'ember',crit:true});
   E.UI.render();return{target,beat:'Contact, rebound and settling number'};
  });
  await take('shield-break',{target:'hero'},()=>{
   const E=ES,r=E.UI.run,b=r.battle,e=b.enemies[0];e.intent={kind:'attack',n:8,hits:1};
   b.block=8;E.UI.render();b.block=0;b.fx.push({type:'damage',target:'hero',n:0,attack:true,source:e.uid});
   E.UI.render();return{source:e.uid,beat:'92 ms complete guard absorption, shatter cue'};
  });
  await take('death',{target:'sentry'},()=>{
   const E=ES,r=E.UI.run,b=r.battle,e=b.enemies[1];e.hp=0;b.fx.push({type:'death',target:e.uid,n:0});E.UI.render();
   return{target:e.uid,beat:'32 ms death dissolve onset'};
  });
  await p.close();
 }
}).catch(e=>{console.error(e);process.exitCode=1;});
