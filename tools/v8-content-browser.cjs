'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const target=process.argv[2]||'index.html',tagPrefix=target==='index.html'?'':'single-';
const report={target,viewports:[{width:844,height:390},{width:667,height:375}],checks:[],screenshots:[],errors:[],external:[],failed:[]};
const check=(name,value)=>{assert(value,name);report.checks.push({name,pass:true});};
async function settle(page){await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));await page.waitForTimeout(80);}
async function shot(page,name){const file='shots/v8-content/'+tagPrefix+name+'.png';await settle(page);await page.evaluate(()=>{const el=document.querySelector('#toast');if(el){el.classList.remove('visible');el.textContent='';}});await page.screenshot({path:file,animations:'disabled',timeout:60000});report.screenshots.push(file);}
async function main(){
 fs.mkdirSync('shots/v8-content',{recursive:true});fs.mkdirSync('reports',{recursive:true});
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{for(const viewport of report.viewports){
  const tag=viewport.width+'x'+viewport.height,context=await browser.newContext({viewport,isMobile:true,hasTouch:true,reducedMotion:'reduce'}),page=await context.newPage();
  page.on('pageerror',e=>report.errors.push({viewport:tag,error:String(e)}));
  page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({viewport:tag,url:r.url()});});
  page.on('requestfailed',r=>report.failed.push({viewport:tag,url:r.url(),error:r.failure()}));
  await page.addInitScript(()=>{if(!sessionStorage.getItem('v8-content-browser-ready')){localStorage.clear();localStorage.setItem('emberspire.meta',JSON.stringify({shards:25,unlocks:['herbalist','lamplighter'],tutorialSeen:true}));localStorage.setItem('emberspire.settings',JSON.stringify({autoFullscreen:false,muted:true}));sessionStorage.setItem('v8-content-browser-ready','1');}});
  await page.goto('file://'+path.resolve(target));await page.waitForFunction(()=>window.ES&&ES.UI);await settle(page);
  await page.locator('[data-action="weekly"]').click();await settle(page);
  const weekly=await page.evaluate(()=>({key:ES.weekKey(),seed:ES.weeklySeed(ES.weekKey()),title:document.querySelector('h1')?.textContent,record:ES.UI.meta.weeklyRecords.length}));
  check(tag+' weekly challenge displays fixed seed and local-only description',weekly.title==='本周燃痕'&&await page.locator('text=记录只写入此设备的本地存档').count()===1);
  check(tag+' weekly seed is deterministic for the displayed UTC week',await page.locator('article b').first().innerText()==='固定种子 · '+weekly.seed);
  await page.locator('[data-action="weeklyStart:warden"]').click();await settle(page);
  check(tag+' weekly challenge starts a normal reachable map with challenge metadata',await page.evaluate(()=>{const r=ES.UI.run;return r.phase==='map'&&r.challenge.type==='weekly'&&r.challenge.seed===r.seed&&r.seed===ES.weeklySeed(r.challenge.weekKey)&&r.difficulty===0&&r.map.length===12;}));
  await shot(page,'weekly-'+tag);
  const stage=await page.evaluate(()=>{
   const E=ES,base=E.UI.run,r=E.newRun(base.char,base.seed,base.unlocks,0,base.challenge);r.current={type:'fight'};E.startBattle(r,['ashcarrier']);const b=r.battle;b.hand=['coalstep','ashletter','smokepulse','emberguard','lastwick'].map(id=>E.card(r,id));b.draw=[];b.discard=[];b.exhaust=[];b.burnedUids=[];b.energy=9;b.ember=2;b.enemies[0].hp=b.enemies[0].maxHp=180;r.tutorial={active:false};E.UI.run=r;E.UI.render();return {ids:b.hand.map(c=>c.id),enemy:b.enemies[0].id};
  });await settle(page);
  const allFaceArt=await page.evaluate(async()=>{const ids=['coalstep','ashletter','lamplight','returnkiln','embertide','smokepulse','venomember','ashvenom','emberguard','fuelcounter','ashpledge','lastwick'],proof=document.createElement('div');proof.style.cssText='position:fixed;left:-10000px;top:0;z-index:-1';proof.innerHTML=ids.map(id=>ES.UI.cardHTML(ES.card(ES.UI.run,id),true)).join('');document.body.appendChild(proof);const imgs=[...proof.querySelectorAll('.card-art img')];await Promise.all(imgs.map(img=>img.decode()));const ok=imgs.length===ids.length&&imgs.every(img=>img.naturalWidth>0)&&ids.every(id=>!ES.cards[id].art);proof.remove();return {ok,ids:ids.length};});
  check(tag+' all 12 new card faces decode through archetype fallback and data-card-id',allFaceArt.ok&&allFaceArt.ids===12&&stage.enemy==='ashcarrier'&&stage.ids.length===5&&await page.locator('.hand .card[data-card-id^="coalstep"],.hand .card[data-card-id^="ashletter"],.hand .card[data-card-id^="smokepulse"],.hand .card[data-card-id^="emberguard"],.hand .card[data-card-id^="lastwick"]').count()===5&&await page.evaluate(()=>[...document.querySelectorAll('.hand .card')].every(c=>c.dataset.cardId&&c.querySelector('.card-art img')?.complete&&c.querySelector('.card-art img')?.naturalWidth>0)));
  await shot(page,'cards-'+tag);
  await page.locator('[data-glossary="enemy:ashcarrier"]').click();await settle(page);
  check(tag+' new enemy has a full in-game codex',await page.locator('.modal').innerText().then(t=>t.includes('行动轮转')&&t.includes('蓄力4')&&t.includes('负薪行者')));await page.locator('#overlay [data-action="close"]').click();await settle(page);
  const event=await page.evaluate(()=>{
   const E=ES,r=E.UI.run;r.phase='map';r.battle=null;r.floor=-1;r.lane=1;r.stats.battles=0;r.eventsSeen=[];
   const first=r.map[0].find(n=>n.lane===1);if(!first||!E.visit(r,first.id))throw Error('generated opening fight node was not reachable');
   let steps=0;while(r.phase==='battle'&&steps++<400){for(const enemy of r.battle.enemies)if(enemy.hp>0)E.hitEnemy(r,enemy,999,false);E.checkBattle(r);r.battle.fx=[];}
   if(r.phase==='reward')E.takeReward(r,null);if(r.phase!=='map')throw Error('could not pass the opening real encounter: '+r.phase);
   const node=r.map[1].find(n=>n.type==='event');if(!node||!E.canVisit(r,node))throw Error('generated second-row event is not reachable');
   let chosen=-1;for(let state=0;state<10000;state++){const probe={rng:state};if(E.pick(probe,E.events).id==='fuelcontract'){chosen=state;break;}}if(chosen<0)throw Error('no seed state found for an available v8 event');r.rng=chosen;if(!E.visit(r,node.id))throw Error('valid event visit failed');E.UI.run=r;E.UI.render();return {id:r.event,name:E.events.find(e=>e.id===r.event).name,phase:r.phase,firstFightSteps:steps};
  });await settle(page);
  check(tag+' scripted browser path reaches a new event through a generated reachable map node',event.id==='fuelcontract'&&event.phase==='event'&&await page.locator('h1').innerText()==='焚契旧牍');
  await shot(page,'event-'+tag);
  await page.locator('[data-action="event:0"]').click();await settle(page);
  check(tag+' new event choice applies real effects and returns to map',await page.evaluate(()=>ES.UI.run.phase==='map'&&ES.UI.run.deck.some(c=>c.id==='ashletter')&&ES.UI.run.reserveEmber===1));
  await page.evaluate(()=>{const r=ES.UI.run;r.phase='lost';r.deathCause='浏览器留存流程';r.floor=3;ES.UI.render();});await settle(page);
  await page.locator('[data-action="weekly"]').click();await settle(page);
  check(tag+' weekly local record updates with attempt and best floor',await page.locator('text=1 次尝试 · 0 场胜利 · 最远 第1幕 · 第4层').count()===1);
  await shot(page,'weekly-record-'+tag);
  await page.reload();await page.waitForFunction(()=>window.ES&&ES.UI);await settle(page);await page.locator('[data-action="weekly"]').click();await settle(page);
  check(tag+' weekly record survives reload on this device',await page.locator('text=1 次尝试 · 0 场胜利 · 最远 第1幕 · 第4层').count()===1);
  check(tag+' no horizontal overflow in retention UI',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await context.close();
 }
 const source=fs.readFileSync('js/ui.js','utf8');
 check('fullscreen five-fix code paths remain present',source.includes("addEventListener('pointerdown',autoFullscreen")&&source.includes("addEventListener('click',autoFullscreen")&&source.includes("if(settings.autoFullscreen)enterFullscreen();else exitFullscreen()")&&source.includes("screen.orientation.lock('landscape')")&&source.includes('data-action="fullscreenToggle"'));
 assert.equal(report.errors.length,0,JSON.stringify(report.errors));assert.equal(report.external.length,0,JSON.stringify(report.external));assert.equal(report.failed.length,0,JSON.stringify(report.failed));report.pass=true;
 }finally{await browser.close();fs.writeFileSync(target==='index.html'?'reports/v8-content-browser.json':'reports/v8-content-browser-single.json',JSON.stringify(report,null,2));console.log(JSON.stringify({pass:report.pass,checks:report.checks.length,screenshots:report.screenshots.length,errors:report.errors.length,external:report.external.length,failed:report.failed.length},null,2));}
}
main().catch(e=>{report.pass=false;report.failure=String(e.stack||e);console.error(e);process.exitCode=1;});
