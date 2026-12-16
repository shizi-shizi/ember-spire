'use strict';
// FX/audio integration proof. No screenshots, simulated FPS, or gameplay patches.
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const args=Object.fromEntries(process.argv.slice(2).map(s=>{const [k,...v]=s.replace(/^--/,'').split('=');return[k,v.join('=')||true];}));
const file=path.resolve(root,args.file||'index.html');
const report={created:new Date().toISOString(),file,checks:[],audio:[],errors:[],external:[],failed:[],pass:false};
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const inputFiles=['js/fx.js','js/audio.js','tools/v8-fx-verify.cjs'];
report.inputs=inputFiles.map(file=>({file,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')}));
let browser,activePage=null;
async function open(viewport,reduced=false){
 const [width,height]=viewport.split('x').map(Number),page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
 if(reduced)await page.emulateMedia({reducedMotion:'reduce'});
 page.on('pageerror',e=>report.errors.push(String(e)));
 page.on('request',r=>{if(/^https?:/.test(r.url()))report.external.push(r.url());});
 page.on('requestfailed',r=>report.failed.push({url:r.url(),error:r.failure()}));
 await page.goto('file://'+file,{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.ES?.fx&&ES.audio&&ES.UI);
 await page.evaluate(()=>{
  window.fxProof={animations:[],sounds:[],ducks:[],maxVisible:0};const sample=()=>{const n=document.querySelectorAll('.v5-fx,.v5-spark,.v5-projectile,.v5-rain,.flying-card').length;fxProof.maxVisible=Math.max(fxProof.maxVisible,n);requestAnimationFrame(sample);};sample();
  const oldAnimate=Element.prototype.animate;
  Element.prototype.animate=function(frames,options){fxProof.animations.push({t:performance.now(),kind:this.dataset?.fx||'',classes:this.className?.toString()||'',card:this.dataset?.card||'',frames,options});return oldAnimate.call(this,frames,options);};
  const oldSfx=ES.audio.sfx.bind(ES.audio),oldDuck=ES.audio.duck.bind(ES.audio);
  ES.audio.sfx=(kind,options)=>{const result=oldSfx(kind,options);fxProof.sounds.push({t:performance.now(),kind,options,result});return result;};
  ES.audio.duck=(level,duration)=>{const result=oldDuck(level,duration);fxProof.ducks.push({t:performance.now(),level,duration,result});return result;};
 });
 activePage=page;return page;
}
async function stage(page,ids=['borrowflame','cut','guard','cut','guard']){
 await page.evaluate(({ids})=>{const E=ES,r=E.newRun('warden',884401,[],0);r.current={id:'v8-fx-r5',type:'fight'};r.tutorial={active:false};E.startBattle(r,['bat','sentry']);for(const e of r.battle.enemies)e.hp=e.maxHp=900;r.battle.hand=ids.map(id=>E.card(r,E.cards[id]?id:'cut'));r.battle.energy=10;r.battle.fx=[];E.UI.run=r;E.UI.meta.tutorialSeen=true;E.UI.render();r.battle.fx=[];},{ids});
 await page.waitForTimeout(900);await page.evaluate(()=>{fxProof.animations=[];fxProof.sounds=[];fxProof.ducks=[];});
}
async function check(viewport,name,fn){const data=await fn(),budget=await activePage.evaluate(()=>({maximum:fxProof.maxVisible,current:document.querySelectorAll('.v5-fx,.v5-spark,.v5-projectile,.v5-rain,.flying-card').length}));assert(budget.maximum<=96&&budget.current<=96,'Visible transient cap exceeded '+JSON.stringify(budget));report.checks.push({viewport,name,pass:true,visibleTransientBudget:budget,data});console.log('PASS',viewport,name);return data;}
(async()=>{try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});report.browserVersion=browser.version();
 for(const viewport of ['844x390','667x375']){
  const p=await open(viewport);await p.evaluate(()=>ES.audio.start());
  await stage(p,['cut','guard','cut','guard','cut']);
  await check(viewport,'first-play rekindle',async()=>{const data=await p.evaluate(()=>{const E=ES,r=E.UI.run,b=r.battle,uid=b.hand[1].uid;E.burnCard(r,uid);E.fx.burn(uid);E.UI.render();b.ember=4;b.empower='rekindle';const play=b.hand[0].uid,ok=E.playCard(r,play,b.enemies[0].uid);E.fx.cardPlay(play,b.enemies[0].uid);const text=document.querySelector('[data-chain-kind="rekindle"]')?.textContent;E.UI.render();return{ok,text,played:b.played,rekindles:r.stats.rekindles,ring:!!document.querySelector('[data-fx="rekindle"]'),draw:E.fx.metrics.draw};});assert(data.ok&&data.played===1&&data.rekindles===1&&data.text==='回燃 · 旧牌再临'&&data.ring,'First rekindle not visible '+JSON.stringify(data));return data;});
  await stage(p,['cut','guard','cut','guard','cut']);
  await check(viewport,'flare + impact audio sync',async()=>{
   const start=await p.evaluate(()=>{const E=ES,r=E.UI.run,b=r.battle;b.ember=4;b.empower='flare';b.status.strength=30;const uid=b.hand[0].uid;E.playCard(r,uid,b.enemies[0].uid);E.fx.cardPlay(uid,b.enemies[0].uid);E.audio.sfx('card');const text=document.querySelector('[data-chain-kind="flare"]')?.textContent;E.UI.render();return{text,anticipation:!!document.querySelector('[data-fx="impact-anticipation"]'),flight:!!document.querySelector('.v8-flight')};});
   await p.waitForTimeout(700);const data=await p.evaluate(()=>{const a=fxProof.animations.find(a=>a.kind==='impact-core'),s=fxProof.sounds.find(s=>s.kind==='hit'),slow=fxProof.ducks;return{deltaMs:a&&s?s.t-a.t:null,sounds:fxProof.sounds,ducks:slow,numberDelay:fxProof.animations.find(a=>a.classes.includes('v8-weight'))?.options.delay};});
   assert(start.text==='烈燃 · 余烬加压'&&start.anticipation&&start.flight,'Flare not visible');assert(data.deltaMs!==null&&Math.abs(data.deltaMs)<85,'Impact SFX drift '+JSON.stringify(data));assert(data.ducks.some(d=>d.result),'BGM did not duck');return{...start,...data};
  });
  await stage(p,['cut','guard','cut','guard','cut']);
  await check(viewport,'burn-chain pitch escalation',async()=>{
   const steps=[];for(let i=0;i<3;i++){steps.push(await p.evaluate(()=>{const E=ES,r=E.UI.run,b=r.battle,uid=b.hand[0].uid;E.burnCard(r,uid);E.fx.burn(uid);E.audio.sfx('burn');const text=document.querySelector('[data-chain-kind="burn"]')?.textContent;E.UI.render();return{level:b.burnsThisTurn,text,flights:document.querySelectorAll('.fx-card-burn.v8-flight').length};}));await p.waitForTimeout(220);}
   const sounds=await p.evaluate(()=>fxProof.sounds.filter(s=>s.kind==='fire'&&s.options?.pitch));assert(steps[2].text==='连燃 ×3'&&steps.every(s=>s.flights>0),'Burn escalation missing');assert(sounds.length>=3&&sounds[0].options.pitch<sounds[1].options.pitch&&sounds[1].options.pitch<sounds[2].options.pitch,'Pitch escalation missing '+JSON.stringify(sounds));return{steps,sounds};
  });
  await stage(p,['burnfolio','cut','guard','cut','guard']);
  await check(viewport,'automatic multi-burn spectacle',async()=>{const data=await p.evaluate(()=>{const E=ES,r=E.UI.run,b=r.battle,uid=b.hand[0].uid,ok=E.playCard(r,uid,b.enemies[0].uid);E.fx.cardPlay(uid,b.enemies[0].uid);const data={ok,burns:b.burnsThisTurn,flights:document.querySelectorAll('.fx-card-burn.v8-flight').length,chain:document.querySelector('[data-chain-kind="burn"]')?.textContent};E.UI.render();return data;});assert(data.ok&&data.burns===4&&data.flights===4&&data.chain==='连燃 ×4','Automatic burn is numbers-only '+JSON.stringify(data));return data;});
  await stage(p,['cut','guard','cut','guard','cut']);
  await check(viewport,'draw discard and hand reflow',async()=>{const data=await p.evaluate(()=>{const E=ES,r=E.UI.run,b=r.battle,uid=b.hand[0].uid;E.playCard(r,uid,b.enemies[0].uid);E.fx.cardPlay(uid,b.enemies[0].uid);E.UI.render();const reflow=fxProof.animations.filter(a=>a.card&&a.options.duration===270).length;E.draw(r,1);E.UI.render();const draw=fxProof.animations.filter(a=>a.card&&a.options.duration===390).length;E.fx.discard(b.hand.map(c=>c.uid));return{reflow,draw,discard:document.querySelectorAll('.fx-card-discard.v8-flight').length,discardTiming:fxProof.animations.filter(a=>a.classes.includes('fx-card-discard')).map(a=>a.options)};});assert(data.reflow>0&&data.draw>0&&data.discard===5,'Card arc/reflow missing '+JSON.stringify(data));return data;});
  await stage(p,['cut','guard','cut','guard','cut']);
  await check(viewport,'distinct stacked damage language',async()=>{const data=await p.evaluate(()=>{const E=ES,r=E.UI.run,b=r.battle,target=b.enemies[0].uid;b.fx.push({type:'damage',target,n:32,attack:true,source:'hero',crit:true},{type:'burn',target,n:3,apply:true},{type:'poison',target,n:5});E.UI.render();return[...document.querySelectorAll('.damage-float')].map(e=>({text:e.textContent,left:e.style.left,top:parseFloat(e.style.top),color:e.style.color}));});assert(data.some(d=>d.text.includes('✦'))&&data.some(d=>d.text.includes('灼烧'))&&data.some(d=>d.text.includes('毒')),'Damage language missing');assert(new Set(data.map(d=>d.top)).size===3&&Math.abs(data[1].top-data[0].top)>=40,'Mixed labels overlap '+JSON.stringify(data));return data;});
  await check(viewport,'mute and unknown SFX',async()=>{const data=await p.evaluate(async()=>{const a=ES.audio;a.muted=true;const silent=a.sfx('hit',{pitch:1.3}),duck=a.duck(.4,200);a.muted=false;const buffer=await a._renderOffline({sfx:'unregistered-kind',duration:.2});return{silent,duck,unknownSilent:buffer.getChannelData(0).every(n=>n===0),volume:a.volume};});assert(data.silent===false&&data.duck===false&&data.unknownSilent,'Mute or unknown SFX failed');return data;});
  await p.close();
  const reduced=await open(viewport,true);await stage(reduced,['cut','guard','cut','guard','cut']);
  await check(viewport,'reduced motion settlement',async()=>{const data=await reduced.evaluate(()=>{const E=ES,r=E.UI.run,b=r.battle,uid=b.hand[0].uid;E.burnCard(r,uid);E.fx.burn(uid);b.fx.push({type:'damage',target:b.enemies[0].uid,n:40,attack:true,tier:'ember'});E.UI.render();return{reduced:E.fx.backend.reduced,tier:E.fx.quality.tier,ambient:!!document.querySelector('#ember-particles,#native-embers'),flights:document.querySelectorAll('.v8-flight').length,animations:fxProof.animations.length,labels:document.querySelectorAll('.damage-float').length,burns:b.burnsThisTurn};});assert(data.reduced&&data.tier==='reduced'&&!data.ambient&&data.flights===0&&data.animations===0&&data.labels>0&&data.burns===1,'Reduced motion failed');return data;});await reduced.close();
 }
 const ap=await open('844x390');
 for(const row of [{name:'chain-1',sfx:'fire',pitch:1,gain:.805},{name:'chain-3',sfx:'fire',pitch:1.21,gain:.895},{name:'chain-max',sfx:'fire',pitch:1.42,gain:.98},{name:'layered-boss',scene:'boss',events:[{at:.2,sfx:'card'},{at:.224,sfx:'slash'},{at:.358,sfx:'hit',pitch:1.16,gain:.94},{at:.6,sfx:'burn'},{at:.632,sfx:'fire',pitch:1},{at:.82,sfx:'burn'},{at:.852,sfx:'fire',pitch:1.105},{at:1.04,sfx:'burn'},{at:1.072,sfx:'fire',pitch:1.21},{at:1.3,sfx:'ultimate'}]}]){
  const data=await ap.evaluate(async options=>{const b=await ES.audio._renderOffline({...options,duration:3,volume:1});let sum=0,peak=0,count=0,clipped=0;for(let ch=0;ch<b.numberOfChannels;ch++)for(const x of b.getChannelData(ch)){sum+=x*x;peak=Math.max(peak,Math.abs(x));count++;if(Math.abs(x)>=1)clipped++;}return{name:options.name,rms:Math.sqrt(sum/count),peak,peakDb:20*Math.log10(peak),clipped};},row);report.audio.push(data);assert(data.clipped===0&&data.peakDb<-.2,'Audio clipping '+JSON.stringify(data));
 }await ap.close();
 report.pass=!report.errors.length&&!report.external.length&&!report.failed.length&&report.checks.length===16;assert(report.pass,'Missing checks or browser errors');
 }catch(e){report.failure=String(e.stack||e);process.exitCode=1;}finally{if(browser)await browser.close();report.finished=new Date().toISOString();fs.writeFileSync(path.resolve(root,args.out||'reports/v8-fx-verify.json'),JSON.stringify(report,null,2)+'\n');console.log('V8 FX verification',report.pass?'PASS':'FAIL',report.failure||'');}
})();
