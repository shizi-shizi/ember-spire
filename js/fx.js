(function(E){
 'use strict';
 const reduced=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 let container=null,library=null,lastScene='',lastTurn=0,lastHandTurn=0,canvas=null,ctx=null,embers=[],raf=0;
 const nativeAnimate=(el,frames,options)=>{try{return el.animate(frames,options);}catch(e){return null;}};
 function animate(el,frames,options){if(!el||reduced)return;if(window.gsap){try{const tl=gsap.timeline();frames.forEach((f,i)=>{if(!i)gsap.set(el,f);else tl.to(el,Object.assign({duration:(options.duration||250)/1000/(frames.length-1),ease:'power2.out'},f));});return tl;}catch(e){}}return nativeAnimate(el,frames,options);}
 function fallbackParticles(){canvas=document.getElementById('native-embers');if(!canvas){canvas=document.createElement('canvas');canvas.id='native-embers';document.body.prepend(canvas);}ctx=canvas.getContext('2d');if(!ctx||reduced)return;function frame(){canvas.width=innerWidth;canvas.height=innerHeight;if(embers.length<Math.min(44,Math.floor(innerWidth/28)))embers.push({x:Math.random()*innerWidth,y:innerHeight+10,v:.25+Math.random()*.5,life:Math.random(),r:Math.random()*1.7+.5});ctx.clearRect(0,0,canvas.width,canvas.height);embers.forEach(p=>{p.y-=p.v;p.x+=Math.sin(p.y*.02)*.1;ctx.fillStyle='rgba(224,151,81,'+Math.max(0,.5*Math.sin((1-p.y/innerHeight)*Math.PI))+')';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();});embers=embers.filter(p=>p.y>0);raf=requestAnimationFrame(frame);}frame();}
 async function particles(){if(reduced)return;const layer=document.createElement('div');layer.id='ember-particles';document.body.prepend(layer);if(window.tsParticles&&tsParticles.load){try{container=await tsParticles.load({id:'ember-particles',options:{fullScreen:{enable:false},background:{color:'transparent'},fpsLimit:60,detectRetina:true,interactivity:{events:{onHover:{enable:false},onClick:{enable:false}}},particles:{number:{value:innerWidth<1000?22:48},color:{value:['#dd9359','#b3a46d','#f1cd91']},opacity:{value:{min:.12,max:.5}},size:{value:{min:.4,max:1.8}},move:{enable:true,direction:'top',speed:{min:.2,max:.65},outModes:{default:'out'}},links:{enable:false}}}});library='tsParticles';return;}catch(e){}}library='canvas';fallbackParticles();}
 function burst(x,y,n){if(reduced)return;for(let i=0;i<(n||13);i++){const p=document.createElement('i');p.className='ember-spark';p.style.left=x+'px';p.style.top=y+'px';document.body.appendChild(p);const dx=(Math.random()-.5)*130,dy=-25-Math.random()*100;animate(p,[{x:0,y:0,opacity:1,scale:1},{x:dx,y:dy,opacity:0,scale:.15}],{duration:650,fill:'forwards'});if(!window.gsap)nativeAnimate(p,[{transform:'translate(0,0)',opacity:1},{transform:'translate('+dx+'px,'+dy+'px)',opacity:0}],{duration:650,fill:'forwards'});setTimeout(()=>p.remove(),750);}}

 const metrics={},rects=new Map(),phases=new Map(),priorStatuses=new Map();
 let encounterKey='',phaseKey='',lastDrawTurn='',lastSoundAt={};
 const tick=(kind)=>metrics[kind]=(metrics[kind]||0)+1;
 const sound=kind=>{const now=performance.now();if(now-(lastSoundAt[kind]||-1000)<85)return;lastSoundAt[kind]=now;try{E.audio.sfx(kind);}catch(e){}};
 const entity=uid=>document.querySelector('[data-entity="'+uid+'"]');
 const motion=(el,frames,duration)=>{if(!el||reduced)return;try{return el.animate(frames,{duration:duration||400,easing:'cubic-bezier(.2,.7,.3,1)',fill:'none'});}catch(e){}};
 function node(kind,rect,life){const el=document.createElement('i');el.className='v4-fx fx-'+kind;el.dataset.fx=kind;el.style.left=(rect.left+rect.width/2)+'px';el.style.top=(rect.top+rect.height*.38)+'px';document.body.appendChild(el);setTimeout(()=>el.remove(),life||800);return el;}
 function screenFlash(kind,life){if(reduced)return;const el=document.createElement('i');el.className='battle-screen-flash fx-'+kind;document.body.appendChild(el);setTimeout(()=>el.remove(),life||600);}
 function banner(text,duration,cls){const el=document.createElement('div');el.className='turn-banner '+(cls||'');el.textContent=text;document.body.appendChild(el);setTimeout(()=>el.remove(),duration||850);}
 function label(f,rect,offset){const el=document.createElement('span');el.className='damage-float float-'+f.type+(Number(f.n)>=15?' big-hit':'')+(f.tier==='ultimate'?' ultimate-hit':'');
  const name=E.statusNames[f.status]||'';
  el.textContent=f.type==='status'?(E.statusIcons[f.status]||'✧')+' '+name+' +'+f.n:f.apply?'+'+f.n+' '+(f.type==='poison'?'中毒':'灼烧'):f.type==='heal'?'+'+f.n:f.type==='block'?'⬡ +'+f.n:typeof f.n==='number'?(f.n===0?'格挡':'−'+f.n):f.n;
  el.style.left=rect.left+rect.width/2+(offset%3-1)*18+'px';el.style.top=rect.top+rect.height*.3-(offset%4)*13+'px';document.body.appendChild(el);setTimeout(()=>el.remove(),1000);
 }
 function impact(f,rect,el){const size=f.tier==='ultimate'?3:f.tier==='ember'||Number(f.n)>=25?2:Number(f.n)>=15?1:0;
  if(f.attack){sound('slash');const arc=node('slash',rect,420);arc.classList.add('tier-'+size);motion(arc,[{transform:'translate(-50%,-50%) rotate(-35deg) scale(.35)',opacity:0},{opacity:1,offset:.3},{transform:'translate(-50%,-50%) rotate(25deg) scale(1.15)',opacity:0}],410);
   const attacker=entity(f.source);if(attacker)motion(attacker.querySelector('.portrait'),[{transform:'translateX(0)'},{transform:'translateX('+(f.target==='hero'?-25:24)+'px)'},{transform:'translateX(0)'}],300);
  }
  if(Number(f.n)===0){node('shield',rect,650);sound('block');return;}
  sound('hit');const pop=node('impact',rect,500);pop.classList.add('tier-'+size);burst(rect.left+rect.width/2,rect.top+rect.height*.38,8+size*5);
  motion(el&&el.querySelector('.portrait'),[{filter:'brightness(2.2)',transform:'translateX(0)'},{transform:'translateX(-'+(3+size*2)+'px)',filter:'brightness(1.4)'},{transform:'translateX(0)',filter:'brightness(1)'}],200+size*35);
  if(f.target==='hero')screenFlash('hurt',450);
  const field=document.querySelector('.battlefield');if(field){field.classList.add('hit-stop');setTimeout(()=>field.classList.remove('hit-stop'),55+size*25);if(size||f.target==='hero')motion(field,[{transform:'translate(0)'},{transform:'translate(-'+(2+size*2)+'px,1px)'},{transform:'translate('+(2+size*2)+'px,-1px)'},{transform:'translate(0)'}],160+size*35);}
 }
 function cloneCard(uid,kind,target){const card=document.querySelector('.hand [data-card="'+uid+'"]');if(!card||reduced)return;const a=card.getBoundingClientRect(),clone=card.cloneNode(true);clone.classList.remove('selected','tutorial-highlight');clone.classList.add('flying-card','fx-card-'+kind);clone.removeAttribute('data-card');clone.setAttribute('aria-hidden','true');clone.style.cssText='position:fixed;left:'+a.left+'px;top:'+a.top+'px;width:'+a.width+'px;height:'+a.height+'px;margin:0;z-index:15000;pointer-events:none';document.body.appendChild(clone);
  const b=target&&target.getBoundingClientRect();let dx=b?b.left+b.width/2-a.left-a.width/2:kind==='discard'?innerWidth-a.left:-15,dy=b?b.top+b.height/2-a.top:-70;
  if(kind==='burn')burst(a.left+a.width/2,a.top+a.height/2,24);
  motion(clone,[{transform:'translate(0,0) scale(1)',opacity:1,filter:'brightness(1)'},{transform:'translate('+dx+'px,'+dy+'px) rotate('+(kind==='burn'?-12:18)+'deg) scale(.3)',opacity:0,filter:kind==='burn'?'brightness(3) sepia(1)':'brightness(1.3)'}],kind==='discard'?420:380);setTimeout(()=>clone.remove(),440);
 }
 function markStatuses(r){if(!r.battle)return;const all=[{uid:'hero',status:r.battle.status,block:r.battle.block},...r.battle.enemies];for(const e of all){const el=entity(e.uid);if(!el)continue;const status=e.status||{};for(const kind of ['poison','burn'])el.classList.toggle('has-'+kind,(status[kind]||0)>0);el.classList.toggle('has-block',e.block>0);
   const prior=priorStatuses.get(e.uid)||{};for(const [key,n] of Object.entries(status)){if(n>(prior[key]||0)&&!['poison','burn'].includes(key)){const icon=el.querySelector('[data-status="'+key+'"]');motion(icon,[{transform:'scale(1.65)',filter:'brightness(2)'},{transform:'scale(1)',filter:'brightness(1)'}],550);}}
   priorStatuses.set(e.uid,Object.assign({},status));
  }
 }
 function encounter(r){if(r.phase!=='battle')return;const key=[r.seed,r.act,r.floor,r.current&&r.current.id].join(':');if(key===encounterKey)return;encounterKey=key;phases.clear();priorStatuses.clear();lastDrawTurn='';tick('encounter');const boss=r.current.type==='boss';banner(boss?E.enemies[r.battle.enemies[0].id].name:r.current.type==='elite'?'精英 · 灯火试炼':'灯火交锋',boss?1500:650,boss?'boss-intro':'');if(boss){screenFlash('boss',1100);sound('ultimate');motion(document.querySelector('.enemy-line'),[{opacity:0,transform:'translateY(-18px) scale(.86)'},{opacity:1,transform:'translateY(0) scale(1)'}],850);}}
 E.fx={
  metrics,
  get backend(){return {animation:window.gsap?'GSAP':'native',particles:library,reduced};},
  enter(scene){if(reduced)return;const el=document.querySelector('main');motion(el,[{opacity:.65},{opacity:1}],250);},
  cardPlay(uid,target){tick('cardPlay');cloneCard(uid,'play',entity(target)||entity('hero'));},
  burn(uid){tick('burnCard');cloneCard(uid,'burn');},
  discard(uids){if(!uids.length)return;tick('discardCards');uids.forEach(uid=>cloneCard(uid,'discard'));},
  encounter,
  afterRender(r){
   const scene=r.phase+':'+r.act+':'+r.floor;if(scene!==phaseKey){phaseKey=scene;this.enter(scene);if(r.phase==='reward'){sound('reward');tick('reward');}if(r.phase==='won'||r.phase==='lost'){const won=r.phase==='won';sound(won?'victory':'defeat');tick(won?'victory':'defeat');screenFlash(won?'victory':'defeat',1600);document.querySelector('.result')?.classList.add(won?'result-victory':'result-defeat');banner(won?'火种长明':'灯火暂歇',1400,'result-banner');}}
   if(!r.battle)return;
   if(r.phase==='battle'){encounter(r);markStatuses(r);for(const e of r.battle.enemies){const old=phases.get(e.uid);if(e.phase===2&&old!==undefined&&old!==2){tick('phase');banner(e.name+' · 二相觉醒',1600,'boss-intro');screenFlash('boss',1200);sound('ultimate');}phases.set(e.uid,e.phase);}
    for(const el of document.querySelectorAll('[data-entity]'))rects.set(el.dataset.entity,el.getBoundingClientRect());
   }
   const events=r.battle.fx.splice(0),draw=events.filter(f=>f.type==='draw');if(draw.length){sound('cardDraw');tick('draw');for(const f of draw){const card=document.querySelector('.hand [data-card="'+f.card+'"]');motion(card,[{transform:'translate(-35px,35px) rotate(-8deg)',opacity:.2},{transform:'translate(0,0) rotate(0)',opacity:1}],330);}}
   let index=0;for(const f of events){if(!['damage','block','poison','burn','heal','ember','status','death','ultimate','draw','discard'].includes(f.type))continue;tick(f.type);if(f.type==='draw')continue;if(f.type==='discard'){if(!reduced&&r.phase==='battle'){const rect={left:innerWidth*.73,top:innerHeight*.7,width:30,height:40};node('discard',rect,600);}continue;}
    const el=entity(f.target),rect=el&&el.getBoundingClientRect()||rects.get(f.target);if(!rect)continue;
    if(f.type==='death'){if(!reduced)node('dissolve',rect,850);continue;}
    if(f.type==='ultimate'){sound('ultimate');if(!reduced){screenFlash('ultimate',850);node('ultimate',rect,950);}continue;}
    label(f,rect,index++);
    if(f.type==='damage'){if(!reduced)impact(f,rect,el);else sound(Number(f.n)>0?'hit':'block');}
    else if(f.type==='block'){sound('block');if(!reduced)node('shield',rect,650);}
    else if(f.type==='poison'||f.type==='burn'){sound(f.type==='poison'?'poison':'fire');if(!reduced)node(f.type==='poison'?'poison':'fire',rect,850);}
    else if(f.type==='heal'){sound('heal');if(!reduced)node('heal',rect,850);}
    else if(f.type==='status'){sound('hit');if(!reduced)node('status',rect,650);}
   }
  }
 };
 particles();
})(window.ES);
