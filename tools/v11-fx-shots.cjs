'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'shots','v11-fx');
fs.mkdirSync(out,{recursive:true});
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(path.isAbsolute(file)?file:path.join(root,file))).digest('hex');
const report={test:'v11-fx combat feel snapshots',created:new Date().toISOString(),browser:'',viewports:[],errors:[],external:[],failed:[],pass:false};
const assert=(value,message)=>{if(!value)throw Error(message);};
async function freshBattle(page,type='fight'){
 await page.goto(pathToFileURL(path.join(root,'index.html')).href);
 await page.waitForFunction(()=>window.ES?.UI&&ES.fx);
 await page.evaluate(type=>{const E=ES,r=E.newRun('warden',420690,[],0);r.tutorial={active:false};E.UI.meta.tutorialSeen=true;r.current={id:type==='boss'?'kiln':'v11-fx-shot',type};E.startBattle(r,type==='boss'?['kiln']:['bat','sentry']);E.UI.run=r;r.battle.energy=10;r.battle.hand=r.battle.hand.slice(0,5);for(const e of r.battle.enemies){e.hp=e.maxHp=900;if(type==='boss')e.phase=1;}E.UI.render();},type);
 await page.waitForSelector('.combat');await page.mouse.move(1,1);await page.waitForTimeout(140);
}
async function freeze(page){await page.evaluate(()=>{for(const a of document.getAnimations({subtree:true}))try{a.pause();}catch(e){}});}
async function saveShot(page,width,height,name,setup,wait=260){
 const details=setup?await page.evaluate(setup):{};
 const expected={'burn-chain':'burn-chain','ember-conversion':'flare-impact','three-hit-rhythm':'shockwave','block-break':'shield-shatter','status-stack':'status-stack','intent-change':'intent-change','boss-phase':'boss-wave','target-lock':'target-lock'}[name];
 if(expected){
  try{await page.waitForFunction(({name,expected})=>{
   const shown=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>.08&&r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight;};
   const fx=[...document.querySelectorAll('[data-fx]')].filter(shown).map(e=>e.dataset.fx),callouts=[...document.querySelectorAll('.burn-chain-callout')].filter(shown).map(e=>e.textContent);
   if(name==='burn-chain')return callouts.some(text=>text.includes('连燃 ×3'))||fx.filter(kind=>kind==='burn-chain').length>=3;
   if(name==='three-hit-rhythm')return [...document.querySelectorAll('.damage-float')].filter(e=>shown(e)&&e.textContent==='−8').length>=3;
   return fx.includes(expected);
  },{name,expected},{timeout:Math.max(1400,wait)});}catch(e){}
  await page.waitForTimeout(70);
 }else if(wait)await page.waitForTimeout(wait);
 await freeze(page);
 await page.evaluate(()=>{const t=document.querySelector('#toast');if(t)t.style.display='none';});
 const visible=await page.evaluate(()=>{
  const shown=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>.08&&r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight;};
  return{fx:[...document.querySelectorAll('[data-fx]')].filter(shown).map(e=>e.dataset.fx).slice(0,30),callouts:[...document.querySelectorAll('.burn-chain-callout')].filter(shown).map(e=>e.textContent)};
 });
 if(expected){const hitCount=await page.evaluate(()=>[...document.querySelectorAll('.damage-float')].filter(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>.08&&r.width>0&&r.height>0&&e.textContent==='−8';}).length);const present=name==='burn-chain'?visible.callouts.some(text=>text.includes('连燃 ×3'))||visible.fx.filter(kind=>kind==='burn-chain').length>=3:name==='three-hit-rhythm'?hitCount>=3:visible.fx.includes(expected);assert(present,'expected visible '+expected+' in '+name+', got '+JSON.stringify({...visible,damageNumbers:hitCount}));}
 const file=path.join(out,width+'x'+height+'-'+name+'.png');await page.screenshot({path:file,animations:'allow'});
 return{name,file:path.relative(root,file),bytes:fs.statSync(file).size,sha256:hash(file),details,visibleFx:visible.fx,callouts:visible.callouts};
}
async function shot(page,width,height,name,setup,wait){await freshBattle(page,name==='boss-phase'?'boss':'fight');return saveShot(page,width,height,name,setup,wait);}
async function targetLockShot(page,width,height){
 await freshBattle(page);const card=page.locator('.hand .card[data-card]').first(),enemy=page.locator('[data-enemy]').first().locator('.portrait'),a=await card.boundingBox(),b=await enemy.boundingBox();
 assert(a&&b,'target-lock screenshot is missing hand card or enemy');
 await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:8});
 await page.waitForSelector('[data-fx="target-lock"]');const result=await saveShot(page,width,height,'target-lock',()=>({card:'drag proxy',target:document.querySelector('[data-fx="target-lock"]')?.textContent||''}),150);await page.mouse.up();return result;
}
async function runViewport(browser,width,height){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,reducedMotion:'no-preference'}),page=await context.newPage(),shots=[];
 page.on('pageerror',e=>report.errors.push(String(e)));page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push(r.url());});page.on('requestfailed',r=>report.failed.push({url:r.url(),error:r.failure()?.errorText}));
 try{
  shots.push(await shot(page,width,height,'burn-chain',()=>{const E=ES,r=E.UI.run,b=r.battle,cards=b.hand.slice(0,3);for(const c of cards){if(E.burnCard(r,c.uid))E.fx.burn(c.uid);}E.UI.render();return{burned:cards.length,arrivalGapMs:112};},620));
  shots.push(await shot(page,width,height,'ember-conversion',()=>{const E=ES,r=E.UI.run,b=r.battle,e=b.enemies[0],c=b.hand.find(x=>E.cards[x.id]?.type==='攻击')||b.hand[0];b.ember=5;b.empower='flare';if(!E.playCard(r,c.uid,e.uid))throw Error('flare card could not be played');E.fx.cardPlay(c.uid,e.uid);E.UI.render();return{card:c.id,mode:'flare'};},410));
  shots.push(await shot(page,width,height,'three-hit-rhythm',()=>{const E=ES,r=E.UI.run,b=r.battle,e=b.enemies[0];e.hp-=24;b.fx.push(...[0,1,2].map(i=>({type:'damage',target:e.uid,n:8,attack:true,source:'hero',tier:i===2?'ember':'small'})));E.UI.render();return{hits:3,spacingMs:92};},315));
  shots.push(await shot(page,width,height,'block-break',()=>{const E=ES,r=E.UI.run,b=r.battle,e=b.enemies[0];e.block=8;E.UI.render();e.block=0;e.hp-=12;b.fx.push({type:'damage',target:e.uid,n:12,attack:true,source:'hero',tier:'ember'});E.UI.render();return{guardBefore:8,broken:true};},350));
  shots.push(await shot(page,width,height,'status-stack',()=>{const E=ES,r=E.UI.run,b=r.battle,e=b.enemies[0];e.status.poison=1;E.UI.render();e.status.poison=5;b.fx.push({type:'poison',target:e.uid,n:4,apply:true},{type:'status',target:e.uid,status:'poison',n:4});E.UI.render();return{status:'poison',before:1,after:5,delta:4};},340));
  shots.push(await shot(page,width,height,'intent-change',()=>{const E=ES,r=E.UI.run,e=r.battle.enemies[0];e.intent={kind:'charge',n:9,hits:1,id:'v11-change'};E.UI.render();return{intent:e.intent.kind,turn:r.battle.turn};},240));
  shots.push(await shot(page,width,height,'boss-phase',()=>{const E=ES,r=E.UI.run,e=r.battle.enemies[0];e.phase=2;E.UI.render();return{enemy:e.uid,phase:e.phase};},240));
  shots.push(await targetLockShot(page,width,height));
  shots.push(await shot(page,width,height,'victory-result',()=>{const E=ES,r=E.UI.run;r.phase='won';E.UI.render();return{phase:r.phase};},260));
  report.viewports.push({width,height,shots,quality:await page.evaluate(()=>ES.fx.quality),backend:await page.evaluate(()=>ES.fx.backend)});
 }finally{await context.close();}
}
(async()=>{
 let browser;
 try{browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});report.browser=browser.version();for(const [width,height] of [[844,390],[667,375]])await runViewport(browser,width,height);report.sha256={'js/fx.js':hash('js/fx.js'),script:hash('tools/v11-fx-shots.cjs')};report.pass=report.errors.length===0&&report.external.length===0&&report.failed.length===0&&report.viewports.length===2&&report.viewports.every(v=>v.shots.length>=5);if(!report.pass)throw Error(JSON.stringify({errors:report.errors,external:report.external,failed:report.failed}));}
 catch(e){report.failure=String(e.stack||e);console.error(e);process.exitCode=1;}
 finally{if(browser)await browser.close();fs.writeFileSync(path.join(root,'reports','v11-fx-shots.json'),JSON.stringify(report,null,2)+'\n');console.log(report.pass?'PASS reports/v11-fx-shots.json':'FAIL reports/v11-fx-shots.json');}
})();
