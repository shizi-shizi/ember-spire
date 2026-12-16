'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const report={created:new Date().toISOString(),checks:[],screenshots:[],errors:[],external:[],failed:[],pass:false};
const ids=['coalstep','ashletter','lamplight','returnkiln','embertide','smokepulse','venomember','ashvenom','emberguard','fuelcounter','ashpledge','lastwick'];
const dir='shots/v8-contracts';fs.mkdirSync(dir,{recursive:true});
const check=(name,value,detail)=>{assert(value,name+' '+JSON.stringify(detail||''));report.checks.push({name,pass:true,detail});};
async function settle(p){await p.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()));const t=document.querySelector('#toast');if(t){t.classList.remove('visible');t.textContent='';}});await p.waitForTimeout(80);}
async function shot(p,name){await settle(p);const file=dir+'/'+name+'.png';await p.screenshot({path:file,animations:'disabled'});report.screenshots.push(file);}
async function stage(p,character='warden',hand=ids.slice(0,5)){
 await p.evaluate(({character,hand})=>{const E=ES,r=E.newRun(character,123321,['herbalist','lamplighter','firepack','poisonpack','guardpack'],0);r.current={type:'fight'};r.tutorial={active:false};E.startBattle(r,['ashcarrier']);const b=r.battle;b.hand=hand.map(id=>E.card(r,id));b.energy=9;b.ember=3;b.enemies[0].hp=b.enemies[0].maxHp=5000;E.UI.meta.tutorialSeen=true;E.UI.run=r;E.UI.render();},{character,hand});await settle(p);
}
(async()=>{let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [edition,file] of [['folder','index.html'],['single','dist/ember-spire-single.html']])for(const [width,height]of [[1440,900],[844,390],[667,375]]){
  const label=edition+'-'+width+'x'+height,context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'}),p=await context.newPage();p.setDefaultTimeout(60000);
  p.on('pageerror',e=>report.errors.push({label,error:String(e)}));p.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({label,url:r.url()});});p.on('requestfailed',r=>report.failed.push({label,url:r.url(),failure:r.failure()}));
  await p.addInitScript(()=>{localStorage.clear();localStorage.setItem('emberspire.meta',JSON.stringify({shards:25,tutorialSeen:true,unlocks:['herbalist','lamplighter','firepack','poisonpack','guardpack']}));localStorage.setItem('emberspire.settings',JSON.stringify({autoFullscreen:false,muted:true}));});
  await p.goto('file://'+path.resolve(file));await p.waitForFunction(()=>window.ES?.UI);await p.evaluate(()=>{ES.UI.meta.unlocks=['herbalist','lamplighter'];ES.UI.meta.shards=25;ES.store.set('meta',ES.UI.meta);});await settle(p);
  check(label+' exact product/schema',await p.evaluate(()=>ES.VERSION==='8.0.0'&&ES.SAVE_VERSION===3));
  for(let group=0;group<3;group++){
   const hand=ids.slice(group*5,group*5+5);while(hand.length<5)hand.push(['cut','guard','needle'][hand.length-2]);
   await stage(p,'warden',hand);
   const faces=await p.locator('.hand .card').evaluateAll(cards=>cards.map(c=>({id:c.dataset.cardId,art:getComputedStyle(c).getPropertyValue('--card-illustration'),background:getComputedStyle(c.querySelector('.card-art')).backgroundImage,box:c.getBoundingClientRect().toJSON()})));
   check(label+' visible five-card group '+group,faces.length===5&&faces.every(c=>c.art&&c.art!=='none'&&c.background.includes('url(')&&c.box.left>=-1&&c.box.right<=width+1&&c.box.bottom<=height+1),faces);
   await shot(p,label+'-cards-'+(group+1));
  }
  for(const character of ['herbalist','lamplighter']){await stage(p,character,['cut','guard','needle','ashletter','lastwick']);await shot(p,label+'-'+character);}
  for(const event of ['fuelcontract','ashmarket','cinderchoir','blueashledger','kilnreply']){
   await p.evaluate(id=>{const r=ES.UI.run;r.phase='event';r.battle=null;r.current={type:'event'};r.event=id;r.gold=300;ES.UI.render();},event);await settle(p);
   check(label+' event '+event,await p.locator('.node-screen .choice').count()>=2);await shot(p,label+'-event-'+event);
  }
  await p.evaluate(()=>ES.UI.action('weekly'));await shot(p,label+'-weekly');
  check(label+' weekly layout',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('[data-action^="weeklyStart:"]')].length===3));
  const challengeRows=[];
  for(const character of ['warden','herbalist','lamplighter']){
   await p.locator('[data-action="weeklyStart:'+character+'"]').click();
   const info=await p.evaluate(()=>{const r=ES.UI.run,s=ES.store.get('run');return {char:r.char,seed:r.seed,route:JSON.stringify(r.map),saved:r.challenge.type==='weekly'&&s.challenge.weekKey===r.challenge.weekKey&&s.challenge.seed===r.seed&&s.saveVersion===3};});
   check(label+' weekly saved journey '+character,info.saved&&info.char===character,info);challengeRows.push(info);await p.evaluate(()=>ES.UI.action('weekly'));
  }
  check(label+' all unlocked characters share the weekly route',challengeRows.every(r=>r.seed===challengeRows[0].seed&&r.route===challengeRows[0].route));
  await stage(p,'warden',['cut','guard','guard','needle','ashletter']);
  await p.evaluate(()=>{window.mergeProof=[];for(const name of ['cardPlay','burn','discard']){const original=ES.fx[name].bind(ES.fx);ES.fx[name]=(...args)=>{const uids=name==='discard'?args[0]:[args[0]];mergeProof.push({name,oldDOM:uids.every(uid=>!!document.querySelector('.hand .card[data-card="'+uid+'"]')),turn:ES.UI.run.battle.turn});return original(...args);};}const original=ES.fx.afterRender.bind(ES.fx);ES.fx.afterRender=r=>{const before=r.battle?.fx?.length||0;const out=original(r);if(before)mergeProof.push({name:'afterRender',before,after:r.battle.fx.length,handMatches:r.battle.hand.length===document.querySelectorAll('.hand .card').length});return out;};});
  const attack=await p.evaluate(()=>({card:ES.UI.run.battle.hand[0].uid,target:ES.UI.run.battle.enemies[0].uid}));
  await p.locator('.hand [data-card="'+attack.card+'"] .card-head').click();await p.locator('[data-enemy="'+attack.target+'"] .portrait').click();
  const burn=await p.evaluate(()=>ES.UI.run.battle.hand[0].uid);await p.locator('.hand [data-card="'+burn+'"] .card-head').click();await p.locator('[data-action="burn"]').click();await p.locator('[data-action="end"]').click();
  const hooks=await p.evaluate(()=>mergeProof);
  check(label+' FX before-render order and queue consumption',['cardPlay','burn','discard'].every(name=>hooks.some(h=>h.name===name&&h.oldDOM))&&hooks.filter(h=>h.name==='afterRender').length>=3&&hooks.filter(h=>h.name==='afterRender').every(h=>h.after===0&&h.handMatches),hooks);
  check(label+' audio optional API',await p.evaluate(()=>typeof ES.audio.duck==='function'&&typeof ES.audio.sfx==='function'));
  await shot(p,label+'-fullscreen-button');check(label+' fullscreen control',await p.locator('[data-action="fullscreenToggle"]').isVisible());
  if(width===667){await p.setViewportSize({width:390,height:844});await p.waitForFunction(()=>!document.querySelector('.rotate-overlay').hidden&&document.querySelector('#app').inert);await shot(p,edition+'-portrait-guide');const turn=await p.evaluate(()=>ES.UI.run.battle.turn);await p.keyboard.press('Space');await p.evaluate(()=>ES.UI.action('end'));check(label+' portrait guard',await p.evaluate(turn=>ES.UI.run.battle.turn===turn&&document.querySelector('#overlay').inert,turn));await p.setViewportSize({width,height});await p.waitForFunction(()=>document.querySelector('.rotate-overlay').hidden&&!document.querySelector('#app').inert);}
  await context.close();console.log('PASS v8 contracts',label);
 }
 check('zero browser errors/external requests/failed resources',!report.errors.length&&!report.external.length&&!report.failed.length,{errors:report.errors,external:report.external,failed:report.failed});report.pass=true;
}catch(e){report.failure=String(e.stack||e);console.error(e);process.exitCode=1;}finally{if(browser)await browser.close();fs.writeFileSync('reports/v8-merge-contracts.json',JSON.stringify(report,null,2)+'\n');}})();
