'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const targets=process.argv.slice(2);if(!targets.length)targets.push('index.html','shots/v7-depth/ember-spire-single.html');
const report={kind:'real-checkpoint-save-migration',viewport:{width:844,height:390},sources:[],targets:[],errors:[],external:[],failed:[]};
let browser;
const checkpoint=()=>fs.writeFileSync('reports/v7-depth-legacy.json',JSON.stringify(report,null,2));
function monitor(page,label){page.on('pageerror',e=>report.errors.push({label,error:String(e)}));page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({label,url:r.url()});});page.on('requestfailed',r=>report.failed.push({label,url:r.url(),error:r.failure()}));}
async function settle(page){await page.waitForFunction(()=>window.ES&&ES.UI);await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));await page.evaluate(()=>new Promise(requestAnimationFrame));}
async function open(file,raw,label){const context=await browser.newContext({viewport:report.viewport});const page=await context.newPage();monitor(page,label);await page.addInitScript(raw=>{localStorage.clear();localStorage.setItem('emberspire.meta',JSON.stringify({shards:25,unlocks:[],tutorialSeen:true}));localStorage.setItem('emberspire.settings',JSON.stringify({autoFullscreen:false,muted:true}));if(raw!==null)localStorage.setItem('emberspire.run',raw);},raw===undefined?null:raw);await page.goto('file://'+path.resolve(file));await settle(page);return {context,page};}
(async()=>{
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  const fixtures=[];
  for(let v=1;v<=6;v++){
   const source='versions/v'+v+'.html',{context,page}=await open(source,undefined,'source-v'+v);
   const generated=await page.evaluate(v=>{
    const E=ES,seed=770000+v,r=E.newRun('warden',seed,['herbalist','firepack','poisonpack','guardpack'],0),map=JSON.parse(JSON.stringify(r));
    if(!E.visit(r,r.map[0][0].id)||r.phase!=='battle')throw Error('checkpoint could not enter battle');
    const burned=r.battle.hand[0];if(!E.burnCard(r,burned.uid))throw Error('checkpoint burn failed');r.battle.empower=true;
    return {product:E.VERSION,map,battle:JSON.parse(JSON.stringify(r)),burnedUid:burned.uid};
   },v);
   assert.equal(generated.map.phase,'map');assert.equal(generated.battle.phase,'battle');assert(generated.battle.battle.exhaust.some(c=>c.uid===generated.burnedUid));
   assert.equal(generated.battle.battle.burnedUids,undefined,'source must be real pre-v7 data');
   fixtures.push({version:v,source,...generated});report.sources.push({version:v,source,product:generated.product,seed:generated.map.seed,mapRows:generated.map.map.length,burnedUid:generated.burnedUid});checkpoint();await context.close();
  }
  for(const target of targets){
   const result={target,protocol:'file:',migration:[],corrupt:[]};report.targets.push(result);
   for(const f of fixtures)for(const phase of ['map','battle']){
    const save=f[phase],label=target+':v'+f.version+'-'+phase,{context,page}=await open(target,JSON.stringify(save),label);
    const loaded=await page.evaluate(()=>{const E=ES,r=E.UI.run;return r&&{product:E.VERSION,version:r.version,saveVersion:r.saveVersion,seed:r.seed,rng:r.rng,phase:r.phase,valid:E.validSave(r),stats:r.stats,hand:r.battle&&r.battle.hand.map(c=>c.uid),burnedUids:r.battle&&r.battle.burnedUids,rekindled:r.battle&&r.battle.rekindledThisTurn,empower:r.battle&&r.battle.empower,canRekindle:r.battle&&E.canRekindle(r),exhaust:r.battle&&r.battle.exhaust.map(c=>c.uid)};});
    assert(loaded,label+' did not load');assert(loaded.valid,label+' invalid after migration');assert.equal(loaded.version,2);assert.equal(loaded.saveVersion,2);assert.equal(loaded.seed,save.seed);assert.equal(loaded.rng,save.rng);assert.equal(loaded.phase,phase);assert.equal(loaded.stats.rekindles,0);assert.equal(loaded.stats.empowers,0);assert.equal(loaded.stats.recovered,0);
    if(phase==='battle'){
     assert.deepEqual(loaded.burnedUids,[]);assert.equal(loaded.rekindled,false);assert.equal(loaded.empower,true);assert.equal(loaded.canRekindle,false,'legacy exhaust must not be retrospectively recovered');assert(loaded.exhaust.includes(f.burnedUid));assert.deepEqual(loaded.hand,save.battle.hand.map(c=>c.uid));
    }
    await page.locator('[data-action="continue"]').click();await settle(page);assert.equal(await page.locator(phase==='battle'?'.combat':'.map-screen').count(),1);
    const continuation=await page.evaluate(phase=>{
     const E=ES,r=E.UI.run;
     if(phase==='map'){const n=r.map.flat().find(n=>E.canVisit(r,n)&&n.type==='fight');if(!n||!E.visit(r,n.id))return {pass:false};E.UI.render();return {pass:r.phase==='battle',phase:r.phase};}
     const b=r.battle,oldExhaust=b.exhaust.map(c=>c.uid),burn=b.hand[0];E.burnCard(r,burn.uid);b.ember=Math.max(2,b.ember);const newlyRecoverable=E.canRekindle(r)&&b.burnedUids.length===1&&b.burnedUids[0]===burn.uid;
     const c=b.hand.find(c=>E.getCard(c).cost<=b.energy);b.empower=true;const played=c&&E.playCard(r,c.uid,b.enemies.find(e=>e.hp>0).uid);E.UI.render();return {pass:!!played&&newlyRecoverable&&oldExhaust.every(uid=>b.exhaust.some(c=>c.uid===uid)),newBurnRecoverable:newlyRecoverable,oldExhaustRetained:oldExhaust.every(uid=>b.exhaust.some(c=>c.uid===uid)),legacyEmpowerResolved:!!played&&r.stats.empowers===1&&b.empower===false&&b.log.some(line=>line.includes(' · 烈燃')),phase:r.phase};
    },phase);
    assert(continuation.pass,label+' could not continue '+JSON.stringify(continuation));if(phase==='battle')assert(continuation.legacyEmpowerResolved,label+' legacy boolean empower must remain烈燃');await settle(page);
    result.migration.push({source:f.source,product:f.product,phase,seed:loaded.seed,rngPreserved:true,schema:loaded.saveVersion,missingV7FieldsDefaulted:true,noRetrospectiveRecovery:phase==='battle'?true:undefined,continuation});checkpoint();await context.close();
   }
   const base=fixtures.find(f=>f.version===6).battle,malformed=[['invalid-json','{'],['null','null'],['array','[]'],['partial',JSON.stringify({version:2,char:'warden'})],['invalid-old-enemies',JSON.stringify({...base,version:1,saveVersion:1,battle:{...base.battle,enemies:{}}})],['missing-old-hand',JSON.stringify({...base,version:1,saveVersion:1,battle:{...base.battle,hand:null}})],['unknown-old-card',JSON.stringify({...base,deck:[{uid:'broken',id:'missing-card',up:false}]})]];
   for(const [name,raw]of malformed){const {context,page}=await open(target,raw,target+':'+name);assert(await page.evaluate(()=>ES.UI.run===null&&!!document.querySelector('.menu')),'unsafe bad save '+name);assert.equal(await page.locator('[data-action="continue"]').count(),0);result.corrupt.push({name,pass:true});checkpoint();await context.close();}
   result.pass=true;
  }
  assert.equal(report.errors.length,0,'page errors '+JSON.stringify(report.errors));assert.equal(report.external.length,0,'external requests');assert.equal(report.failed.length,0,'failed resources '+JSON.stringify(report.failed));report.pass=true;console.log('PASS real v1-v6 map+battle migrations × '+targets.length+' target(s); malformed saves; zero page errors/external/failed resources');
 }catch(e){report.pass=false;report.failure=String(e.stack||e);console.error(e);process.exitCode=1;}finally{checkpoint();if(browser)await browser.close();}
})();
