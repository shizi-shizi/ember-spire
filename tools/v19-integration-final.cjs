'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');process.chdir(root);
const targets=[['folder','index.html'],['single','dist/ember-spire-single.html']];
const viewports=[[667,375],[844,390],[1440,900]];
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const report={
 test:'v19 final offline interaction and screenshot capture',created:new Date().toISOString(),
 method:'Fixed offline Chromium contexts, DPR1 touch; deterministic combat fixture followed by real card, target, burn, end-turn, settings, reload and continue input. No game styling or timing overrides.',
 inputs:Object.fromEntries([...targets.map(x=>x[1]),'css/style.css','js/core.js','js/ui.js','js/combat.js','js/storage.js','js/fx.js','js/audio.js'].map(file=>[file,hash(file)])),
 beforeReport:'reports/v19-integration-visual.json',
 beforePaths:['shots/v19-integration/before/combat-667x375.png','shots/v19-integration/before/combat-844x390.png','shots/v19-integration/before/combat-1440x900.png'],
 cases:[],errors:[],external:[],failed:[],pass:false
};
const output='reports/v19-integration-final.json',save=()=>fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
function layout(){
 const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
 const selectors=['.topbar','.battlefield','.hand','.combat-actions','.hero .portrait','.enemy .portrait','.intent'];
 const boxes=selectors.flatMap(selector=>[...document.querySelectorAll(selector)].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0}).map(e=>({selector,box:rect(e)})));
 const outside=boxes.filter(x=>x.box.x< -2||x.box.y< -2||x.box.right>innerWidth+2||x.box.bottom>innerHeight+2);
 const controls=[...document.querySelectorAll('.topbar button,.combat-actions button,.intent')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility==='visible'});
 const missed=[],clipped=[],textClipped=[],clipModes=new Set(['hidden','clip','auto','scroll']);
 for(const e of controls){
  const r=e.getBoundingClientRect(),entry={text:e.textContent.trim().slice(0,80),box:rect(e)};
  for(const fx of (e.matches('.intent')?[.15,.5,.85]:[.5]))for(const fy of (e.matches('.intent')?[.2,.5,.8]:[.5])){
   const hit=document.elementFromPoint(r.x+r.width*fx,r.y+r.height*fy);
   if(!hit||!e.contains(hit))missed.push({...entry,fx,fy,hit:hit?.className||hit?.tagName||null});
  }
  for(let a=e.parentElement;a&&a!==document.documentElement;a=a.parentElement){
   const s=getComputedStyle(a);if(s.display==='contents')continue;
   const ar=a.getBoundingClientRect(),left=ar.left+a.clientLeft,top=ar.top+a.clientTop,right=left+a.clientWidth,bottom=top+a.clientHeight;
   if(clipModes.has(s.overflowX)&&(r.x<left-1||r.right>right+1)||clipModes.has(s.overflowY)&&(r.y<top-1||r.bottom>bottom+1))clipped.push({...entry,ancestor:a.className,clip:{left,top,right,bottom}});
  }
  if(e.matches('.intent')&&(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2))textClipped.push(entry);
 }
 const hand=document.querySelector('.hand');
 return{viewport:{width:innerWidth,height:innerHeight},document:{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight},overlayHidden:document.querySelector('.rotate-overlay')?.hidden===true,appInert:document.querySelector('#app')?.inert===true,boxes,outside,missed,clipped,textClipped,handOverflow:hand?hand.scrollWidth-hand.clientWidth:0};
}
async function capture(page,edition,width,height,state){
 await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));
 await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
 const file='shots/v19-integration/final/'+edition+'/'+width+'x'+height+'-'+state+'.png';
 fs.mkdirSync(path.dirname(file),{recursive:true});await page.screenshot({path:file,animations:'disabled'});
 return{state,file,bytes:fs.statSync(file).size,sha256:hash(file),layout:await page.evaluate(layout)};
}
(async()=>{
 let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});report.browser=browser.version();
  for(const [edition,target] of targets)for(const [width,height] of viewports){
   const label=edition+'-'+width+'x'+height,context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,offline:true});
   const page=await context.newPage();page.setDefaultTimeout(15000);
   page.on('pageerror',e=>report.errors.push({label,error:String(e)}));
   page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({label,url:r.url()});});
   page.on('requestfailed',r=>report.failed.push({label,url:r.url(),error:r.failure()?.errorText||'failed'}));
   await page.route(/^https?:/i,r=>{report.external.push({label,url:r.request().url(),blocked:true});return r.abort();});
   await page.addInitScript(()=>{
    if(!sessionStorage.getItem('v19-final-initialized')){
     localStorage.clear();localStorage.setItem('emberspire.settings',JSON.stringify({autoFullscreen:false,muted:true}));
     localStorage.setItem('emberspire.meta',JSON.stringify({tutorialSeen:true}));
     sessionStorage.setItem('v19-final-initialized','1');
    }
   });
   await page.goto(pathToFileURL(path.join(root,target)).href);await page.waitForFunction(()=>window.ES?.UI&&ES.fx);
   const setup=await page.evaluate(()=>{
    const E=ES,r=E.newRun('warden',1901900+innerWidth,[],0);r.tutorial={active:false};r.current={id:'v19-final-integration',type:'fight'};
    E.startBattle(r,['bat','sentry']);r.battle.hand=['cut','guard','spark','kindle','cleave'].map(id=>E.card(r,id));r.battle.fx=[];E.UI.run=r;E.UI.render();
    return{version:E.VERSION,schema:E.SAVE_VERSION,seed:r.seed,phase:r.phase,turn:r.battle.turn,hand:r.battle.hand.map(c=>({uid:c.uid,id:c.id})),enemyHp:r.battle.enemies[0].hp,energy:r.battle.energy};
   });
   assert.equal(setup.version,'19.0.0');assert.equal(setup.schema,3);assert.equal(setup.phase,'battle');
   const row={edition,target,targetSha256:report.inputs[target],viewport:{width,height},setup,shots:[],pass:false};report.cases.push(row);save();
   row.shots.push(await capture(page,edition,width,height,'before-action'));
   const cut=setup.hand.find(c=>c.id==='cut');
   await page.locator('[data-card="'+cut.uid+'"] .card-head').click();
   await page.locator('.enemy[data-enemy]').first().click();
   await page.waitForFunction(({uid,hp})=>{const r=ES.UI.run;return r.battle.enemies[0].hp<hp&&!r.battle.hand.some(c=>c.uid===uid)}, {uid:cut.uid,hp:setup.enemyHp});
   row.played=await page.evaluate(()=>({turn:ES.UI.run.battle.turn,energy:ES.UI.run.battle.energy,enemyHp:ES.UI.run.battle.enemies[0].hp,discard:ES.UI.run.battle.discard.map(c=>c.id)}));
   assert(row.played.energy<setup.energy&&row.played.discard.includes('cut'));
   row.shots.push(await capture(page,edition,width,height,'after-card-play'));
   const guard=setup.hand.find(c=>c.id==='guard');
   await page.locator('[data-card="'+guard.uid+'"] .card-head').click();await page.locator('[data-action="burn"]').click();
   row.burned=await page.evaluate(uid=>({ember:ES.UI.run.battle.ember,exhausted:ES.UI.run.battle.exhaust.some(c=>c.uid===uid),inHand:ES.UI.run.battle.hand.some(c=>c.uid===uid)}),guard.uid);
   assert(row.burned.exhausted&&!row.burned.inHand&&row.burned.ember>=1);
   await page.locator('[data-action="end"]').click();await page.waitForFunction(turn=>ES.UI.run?.battle?.turn>turn,row.played.turn);
   row.ended=await page.evaluate(()=>({turn:ES.UI.run.battle.turn,phase:ES.UI.run.phase,seed:ES.UI.run.seed,rng:ES.UI.run.rng}));
   assert.equal(row.ended.phase,'battle');
   row.shots.push(await capture(page,edition,width,height,'after-end-turn'));
   await page.locator('[data-action="pause"]').click();await page.waitForSelector('.modal [data-action="close"]');
   row.saved=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem('emberspire.run'));return{seed:r.seed,phase:r.phase,turn:r.battle.turn,rng:r.rng}});
   assert.deepEqual(row.saved,row.ended);
   await page.reload();await page.waitForFunction(()=>window.ES?.UI);
   await page.locator('[data-action="continue"]').click();await page.waitForSelector('.combat');
   row.resumed=await page.evaluate(()=>({turn:ES.UI.run.battle.turn,phase:ES.UI.run.phase,seed:ES.UI.run.seed,rng:ES.UI.run.rng}));
   assert.deepEqual(row.resumed,row.saved);
   row.shots.push(await capture(page,edition,width,height,'after-reload-continue'));
   row.pass=row.shots.every(s=>{const l=s.layout;return s.bytes>10000&&l.overlayHidden&&!l.appInert&&!l.outside.length&&!l.missed.length&&!l.clipped.length&&!l.textClipped.length&&l.handOverflow<=2&&l.document.width<=width+1&&l.document.height<=height+1});
   save();console.log(JSON.stringify({label,pass:row.pass,shots:row.shots.length}));await context.close();
  }
  report.pass=report.cases.length===6&&report.cases.every(c=>c.pass)&&!report.errors.length&&!report.external.length&&!report.failed.length;
 }catch(e){report.error=String(e.stack||e);process.exitCode=1;}
 finally{if(browser)await browser.close();report.completed=new Date().toISOString();save();console.log(JSON.stringify({report:output,pass:report.pass,cases:report.cases.length,errors:report.errors.length,external:report.external.length,failed:report.failed.length,error:report.error}));if(!report.pass)process.exitCode=1;}
})();
