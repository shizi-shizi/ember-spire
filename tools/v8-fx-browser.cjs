'use strict';

const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
const args=Object.fromEntries(process.argv.slice(2).map(x=>{const [k,...v]=x.replace(/^--/,'').split('=');return[k,v.join('=')||true];}));
const file=path.resolve(root,args.file||'index.html'),edition=String(args.edition||'folder'),outDir=path.join(root,'shots/v8-fx',edition);
const captureKinds=new Set(String(args.captureKinds||'hit,burn-chain,kill').split(','));
const report={schema:1,created:new Date().toISOString(),edition,file,viewports:['844x390','667x375'],scenarios:['hit','burn-chain','kill'],screenshots:[],checks:[],errors:[],external:[],failed:[],pass:false};
const assert=(condition,message)=>{if(!condition)throw Error(message);};
const strip=(frames,dest,title)=>{
 const py=["from PIL import Image,ImageDraw","from pathlib import Path","import json,sys","paths=json.loads(sys.argv[1]);out=Path(sys.argv[2]);title=sys.argv[3]","imgs=[Image.open(p).convert('RGB') for p in paths];w,h=imgs[0].size","canvas=Image.new('RGB',(w*len(imgs),h+30),'#101713');draw=ImageDraw.Draw(canvas)","for i,img in enumerate(imgs):canvas.paste(img,(i*w,30));draw.text((i*w+8,8),title+' \u00b7 '+str(i+1),fill='#f1d19a')","canvas.save(out)"].join('\n');
 const run=cp.spawnSync('python3',['-c',py,JSON.stringify(frames),dest,title],{encoding:'utf8'});if(run.status!==0)throw Error('Could not build frame strip: '+run.stderr);
};
async function main(){
 let browser;
 try{
  fs.mkdirSync(outDir,{recursive:true});browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});report.browserVersion=browser.version();
  async function open(viewport,reduce=false){
   const [width,height]=viewport.split('x').map(Number),page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
   await page.addInitScript(()=>{Math.random=()=>.5;});if(reduce)await page.emulateMedia({reducedMotion:'reduce'});
   page.on('pageerror',e=>report.errors.push({viewport,error:String(e)}));
   page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push(r.url());});
   page.on('requestfailed',r=>report.failed.push({url:r.url(),failure:r.failure()}));
   await page.goto('file://'+file,{waitUntil:'domcontentloaded',timeout:90000});
   await page.waitForFunction(()=>window.ES?.UI&&window.ES?.fx);await page.addStyleTag({content:'#toast{display:none!important}'});return page;
  }
  async function stage(page,enemies=['bat','sentry']){
   return page.evaluate(({enemies})=>{
    const E=ES,r=E.newRun('warden',884401,[],0);r.current={id:'v8-fx-proof',type:'fight'};E.startBattle(r,enemies);
    for(const e of r.battle.enemies){e.hp=e.maxHp=900;e.block=0;}
    r.battle.fx=[];E.UI.meta.tutorialSeen=true;E.UI.run=r;E.UI.render();r.battle.fx=[];
    return{seed:r.seed,enemies:r.battle.enemies.map(e=>e.uid),hand:r.battle.hand.map(c=>c.uid)};
   },{enemies});
  }
  async function shoot(page,{kill=false}){
   return page.evaluate(({kill})=>{
    const E=ES,r=E.UI.run,b=r.battle,target=b.enemies[0];let card=b.hand.find(c=>{const d=E.getCard(c);return d&&d.type==='攻击'&&(d.effects||[]).some(x=>String(x.kind).startsWith('damage'));});
    if(!card){card=E.card(r,'cut');b.hand.unshift(card);E.UI.render();b.fx=[];}
    b.status.strength=36;target.hp=kill?1:900;const uid=card.uid,ok=E.playCard(r,uid,target.uid);if(!ok)throw Error('Could not play deterministic attack card '+uid);
    E.fx.cardPlay(uid,target.uid);E.audio.sfx('card');E.UI.render();return{uid,target:target.uid,hp:target.hp,phase:r.phase,card:E.getCard(card).name,visualState:{number:document.querySelectorAll('.damage-float.v8-weight').length,anticipation:document.querySelectorAll('[data-fx="impact-anticipation"]').length,flight:document.querySelectorAll('.v8-flight').length,transients:document.querySelectorAll('.v5-fx,.v5-spark,.v5-projectile,.flying-card').length}};
   },{kill});
  }
  async function captureFrame(page,viewport,kind,index){const p=path.join(outDir,viewport+'-'+kind+'-'+String(index).padStart(2,'0')+'.png');if(captureKinds.has(kind)){await page.screenshot({path:p,animations:'allow',timeout:90000});report.screenshots.push(p.replace(root+path.sep,''));}else assert(fs.existsSync(p),'Missing existing frame '+p);return p;}
  function makeStrip(frames,viewport,kind){const dest=path.join(outDir,viewport+'-'+kind+'-strip.png');if(captureKinds.has(kind)){strip(frames,dest,viewport+' '+kind);report.screenshots.push(dest.replace(root+path.sep,''));}else{assert(fs.existsSync(dest),'Missing existing strip '+dest);(report.reusedStrips||(report.reusedStrips=[])).push(dest.replace(root+path.sep,''));}return dest;}
  async function saveFrames(page,viewport,kind,times,ready){if(ready)await page.waitForFunction(ready,null,{timeout:9000});const frames=[],t0=Date.now();for(let i=0;i<times.length;i++){const wait=Math.max(0,times[i]-(Date.now()-t0));if(wait)await page.waitForTimeout(wait);frames.push(await captureFrame(page,viewport,kind,i+1));}return makeStrip(frames,viewport,kind);}
  for(const viewport of report.viewports){
   let page=await open(viewport);await stage(page);await page.waitForTimeout(760);const hit=await shoot(page,{kill:false});
   const hitState=hit.visualState;
   assert(hitState.number>0,'Weighted damage number did not appear at '+viewport);assert(hitState.flight>0,'Card play arc did not appear at '+viewport);
   const hitStrip=await saveFrames(page,viewport,'hit',[0,90,220,390],()=>[...document.querySelectorAll('.damage-float.v8-weight')].some(e=>Number(getComputedStyle(e).opacity)>.2));report.checks.push({viewport,scenario:'hit',attack:hit,visualState:hitState,strip:hitStrip.replace(root+path.sep,'')});await page.close();

   page=await open(viewport);await stage(page);await page.waitForTimeout(760);
   const burnSteps=[],burnFrames=[];for(let i=0;i<3;i++){
    const step=await page.evaluate(async()=>{const E=ES,r=E.UI.run,b=r.battle,uid=b.hand[0].uid;const ok=E.burnCard(r,uid);if(!ok)throw Error('Fuel card burn failed');E.fx.burn(uid);E.audio.sfx('burn');E.UI.render();const opacitySamples=[];let visibleBeforeCapture=false;await new Promise(resolve=>{const start=performance.now();const sample=()=>{const e=document.querySelector('.burn-chain-callout'),opacity=e?Number(getComputedStyle(e).opacity):0;opacitySamples.push(opacity);if(e&&opacity>.5){visibleBeforeCapture=true;resolve();}else if(performance.now()-start>2200)resolve();else requestAnimationFrame(sample);};sample();});return{count:b.burnsThisTurn,ember:b.ember,card:uid,chainText:document.querySelector('.burn-chain-callout')?.textContent||'',metric:E.fx.metrics.burnChain||0,visibleBeforeCapture,opacitySamples};});
    const expected=step.count===1?'燃牌 · 余烬入塔':'连燃 ×'+step.count;assert(step.visibleBeforeCapture&&step.chainText===expected,'Callout was not visibly sampled in the same burn action '+JSON.stringify(step));burnSteps.push(step);burnFrames.push(await captureFrame(page,viewport,'burn-chain',i+1));if(i<2)await page.waitForTimeout(110);
   }
   const burnState=await page.evaluate(()=>({callouts:[...document.querySelectorAll('.burn-chain-callout')].map(e=>e.textContent),cards:document.querySelectorAll('.v8-flight').length,transients:document.querySelectorAll('.v5-fx,.v5-spark,.v5-projectile,.flying-card').length}));
   assert(burnSteps[2].count===3&&burnSteps[2].metric===3&&burnSteps[2].chainText==='连燃 ×3'&&burnSteps[2].visibleBeforeCapture,'Burn chain counter did not visibly reach three '+JSON.stringify(burnSteps));assert(burnState.transients<=96,'Transient FX cap exceeded '+burnState.transients);
   const burnStrip=makeStrip(burnFrames,viewport,'burn-chain');report.checks.push({viewport,scenario:'burn-chain',steps:burnSteps,visualState:burnState,strip:burnStrip.replace(root+path.sep,'')});await page.close();

   page=await open(viewport);await stage(page);await page.waitForTimeout(760);const kill=await shoot(page,{kill:true});await page.waitForTimeout(210);
   const killState=await page.evaluate(()=>({phase:ES.UI.run.phase,dead:ES.UI.run.battle.enemies[0].hp<=0,wave:document.querySelectorAll('[data-fx="kill-wave"]').length,ghosts:document.querySelectorAll('.fx-dissolve-silhouette').length,deadClass:document.querySelector('[data-entity="'+ES.UI.run.battle.enemies[0].uid+'"]')?.classList.contains('dead')||false,transients:document.querySelectorAll('.v5-fx,.v5-spark,.v5-projectile,.flying-card').length}));
   assert(killState.dead,'Kill fixture did not kill the enemy');assert(killState.phase==='battle','Kill scene must retain the battlefield');assert(killState.ghosts>0,'Kill portrait was not preserved for dissolve');
   const killStrip=await saveFrames(page,viewport,'kill',[0,100,250,440],()=>document.querySelector('.fx-dissolve-silhouette')&&document.querySelector('[data-fx="kill-wave"]'));report.checks.push({viewport,scenario:'kill',attack:kill,visualState:killState,strip:killStrip.replace(root+path.sep,'')});await page.close();
  }

  for(const viewport of report.viewports){
   const page=await open(viewport);await stage(page);await page.waitForTimeout(740);
   const picks=await page.evaluate(()=>{
    const E=ES,r=E.UI.run;let reward=null,shop=null;
    r.phase='reward';r.reward={cards:['cut','guard'],gold:15,relic:null};E.UI.render();
    const choice=document.querySelector('.reward-choice');if(choice){choice.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse'}));reward={exists:true,count:E.fx.metrics.rewardPick||0,ring:document.querySelectorAll('[data-fx="choice-pick"]').length};}
    r.phase='shop';r.current={id:'v8-fx-shop',type:'shop'};E.createShop(r);r.gold=250;E.UI.render();
    const button=document.querySelector('.node-screen [data-action^="buy:"]');if(button){button.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse'}));shop={exists:true,count:E.fx.metrics.shopPick||0,ring:document.querySelectorAll('[data-fx="choice-pick"]').length};}
    return{reward,shop};
   });
   assert(picks.reward&&picks.reward.count===1,'Reward pick feedback did not fire '+JSON.stringify(picks));assert(picks.shop&&picks.shop.count===1,'Shop pick feedback did not fire '+JSON.stringify(picks));report.checks.push({viewport,scenario:'reward-shop-pick',picks});await page.close();
  }

  const reducedPage=await open('844x390',true);await stage(reducedPage);const reduced=await reducedPage.evaluate(()=>{
   const E=ES,r=E.UI.run,b=r.battle;const target=b.enemies[0];b.fx.push({type:'damage',target:target.uid,n:8,attack:true,source:'hero',tier:'small'});E.UI.render();return{reduced:E.fx.backend.reduced,tier:E.fx.quality.tier,ambient:!!document.querySelector('#ember-particles,#native-embers'),visibleText:!!document.querySelector('.damage-float'),transients:document.querySelectorAll('.v5-fx,.v5-spark,.v5-projectile,.flying-card').length};
  });
  assert(reduced.reduced&&reduced.tier==='reduced'&&!reduced.ambient&&reduced.visibleText&&reduced.transients===0,'Reduced-motion behavior failed '+JSON.stringify(reduced));report.checks.push({scenario:'reduced-motion',state:reduced});await reducedPage.close();
  report.pass=report.errors.length===0&&report.external.length===0&&report.failed.length===0&&report.checks.length===9;
 }catch(e){report.failure=String(e.stack||e);process.exitCode=1;}
  finally{if(browser)await browser.close();report.finished=new Date().toISOString();fs.mkdirSync(path.join(root,'reports'),{recursive:true});const reportName='v8-fx-browser-'+edition+'.json';fs.writeFileSync(path.join(root,'reports',reportName),JSON.stringify(report,null,2));console.log('v8 FX browser',report.pass?'PASS':'FAIL',report.failure||'',reportName);if(!report.pass)process.exitCode=1;}
}
main();
