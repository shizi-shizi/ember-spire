'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'shots','v10-fx');
fs.mkdirSync(out,{recursive:true});
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const report={test:'v10-fx-shots',created:new Date().toISOString(),viewports:[],external:[],failed:[],errors:[],pass:false,sha256:{'js/fx.js':hash('js/fx.js'),script:hash('tools/v10-fx-shots.cjs')}};
const assert=(value,message)=>{if(!value)throw Error(message);};
async function open(width,height){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,reducedMotion:'no-preference'});
 const page=await context.newPage();
 page.on('pageerror',e=>report.errors.push(String(e)));
 page.on('requestfailed',r=>report.failed.push([r.url(),r.failure()?.errorText]));
 await page.route(/^https?:/i,r=>{report.external.push(r.request().url());return r.abort();});
 await page.goto(pathToFileURL(path.join(root,'index.html')).href);
 await page.waitForFunction(()=>window.ES?.UI&&ES.fx);
 return {browser,context,page};
}
async function prepare(page){
 await page.evaluate(()=>{
  const E=ES,r=E.newRun('warden',420690,[],0);
  r.tutorial={active:false};E.UI.meta.tutorialSeen=true;r.current={id:'v10-fx-shot',type:'fight'};
  E.startBattle(r,['bat','sentry']);E.UI.run=r;
  r.battle.energy=10;r.battle.hand=r.battle.hand.slice(0,5);
  for(const e of r.battle.enemies){e.hp=e.maxHp=900;}
  E.UI.render();
 });
 await page.waitForSelector('.combat');
 await page.waitForTimeout(180);
}
async function freeze(page){
 await page.evaluate(()=>{
  for(const a of document.getAnimations({subtree:true})){
   try{a.pause();}catch(e){}
  }
 });
}
async function shot(page,width,height,name,setup,waitMs){
 await page.evaluate(()=>{
  for(const el of document.querySelectorAll('[data-fx],.damage-float,.v8-flight,.flying-card,.v10-intent-change'))el.remove();
 });
 const info=await page.evaluate(setup);
 if(waitMs)await page.waitForTimeout(waitMs);
 await freeze(page);
 await page.evaluate(()=>{const toast=document.querySelector('#toast');if(toast)toast.style.display='none';});
 const file=path.join(out,width+'x'+height+'-'+name+'.png');
 await page.screenshot({path:file,animations:'allow'});
 return {name,viewport:{width,height},file:path.relative(root,file),bytes:fs.statSync(file).size,sha256:hash(file),setup:info,visibleFx:await page.evaluate(()=>[...document.querySelectorAll('[data-fx]')].map(e=>e.dataset.fx).slice(0,24)),activeFx:await page.evaluate(()=>ES.fx.activeCount)};
}
async function runViewport(width,height){
 const {browser,context,page}=await open(width,height),shots=[];
 try{
  await prepare(page);
  shots.push(await shot(page,width,height,'damage-anticipation',()=>{const r=ES.UI.run,t=r.battle,target=t.enemies[0].uid;t.fx.push({type:'damage',target,n:31,attack:true,source:'hero',tier:'ember',crit:true});ES.UI.render();return{target,beat:'anticipation'}},80));
  await prepare(page);
  shots.push(await shot(page,width,height,'damage-impact',()=>{const r=ES.UI.run,t=r.battle,target=t.enemies[0].uid;t.fx.push({type:'damage',target,n:31,attack:true,source:'hero',tier:'ember',crit:true});ES.UI.render();return{target,beat:'burst and hit-stop'}},245));
  await prepare(page);
  shots.push(await shot(page,width,height,'card-play',()=>{const E=ES,r=E.UI.run,t=r.battle,uid=t.hand[1].uid,target=t.enemies[0].uid;if(!E.playCard(r,uid,target))throw Error('shot card could not be played');E.fx.cardPlay(uid,target);E.UI.render();return{uid,target,beat:'card flight and synchronized hit'}},90));
  await prepare(page);
  shots.push(await shot(page,width,height,'card-burn',()=>{const E=ES,r=E.UI.run,uid=r.battle.hand[1].uid;if(!E.burnCard(r,uid))throw Error('shot card could not be burned');E.fx.burn(uid);E.UI.render();return{uid,beat:'burn to ember tray'}},120));
  await prepare(page);
  shots.push(await shot(page,width,height,'status-auras',()=>{const r=ES.UI.run;r.battle.status={burn:2,strength:3,block:0};r.battle.block=4;r.battle.enemies[0].status.poison=5;r.battle.enemies[1].status.vulnerable=2;ES.UI.render();return{hero:['burn','strength','block'],enemy0:['poison'],enemy1:['vulnerable']}},2100));
  await prepare(page);
  shots.push(await shot(page,width,height,'intent-change',()=>{const r=ES.UI.run,e=r.battle.enemies[0];ES.UI.render();e.intent={kind:'charge',n:9,hits:1,id:'changed'};ES.UI.render();return{enemy:e.uid,beat:'intent update'}},240));
  await prepare(page);
  shots.push(await shot(page,width,height,'ultimate',()=>{const r=ES.UI.run,t=r.battle,target=t.enemies[0].uid;t.fx.push({type:'ultimate',target,n:0});ES.UI.render();return{target,beat:'full-screen ultimate'}},260));
  report.viewports.push({width,height,shots,quality:await page.evaluate(()=>ES.fx.quality),backend:await page.evaluate(()=>ES.fx.backend)});
 }finally{await context.close();await browser.close();}
}
(async()=>{try{await runViewport(844,390);await runViewport(667,375);report.pass=report.errors.length===0&&report.external.length===0&&report.failed.length===0&&report.viewports.every(v=>v.shots.length>=5);if(!report.pass)throw Error(JSON.stringify({errors:report.errors,external:report.external,failed:report.failed}));}catch(e){report.failure=String(e.stack||e);console.error(e);process.exitCode=1;}finally{fs.writeFileSync(path.join(root,'reports','v10-fx-shots.json'),JSON.stringify(report,null,2)+'\n');console.log(report.pass?'PASS reports/v10-fx-shots.json':'FAIL reports/v10-fx-shots.json');}})();
