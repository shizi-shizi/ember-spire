'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sources=['v1','v2','v2.1','v3','v4','v5','v6','v7'];
const report={sources:[],targets:[],errors:[],external:[],failed:[],pass:false};
const targetPath=path.resolve('index.html');
function monitor(page,label){page.on('pageerror',e=>report.errors.push({label,error:String(e)}));page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({label,url:r.url()});});page.on('requestfailed',r=>report.failed.push({label,url:r.url(),error:r.failure()}));}
async function main(){const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const fixtures=[];
  for(let i=0;i<sources.length;i++){
   const source=sources[i],context=await browser.newContext({viewport:{width:844,height:390}}),page=await context.newPage();monitor(page,'source-'+source);
   await page.goto('file://'+path.resolve('versions/'+source+'.html'));await page.waitForFunction(()=>window.ES&&ES.newRun);
   const fixture=await page.evaluate(i=>{const E=ES,run=E.newRun('warden',770001+i,['herbalist','firepack','poisonpack','guardpack'],0),map=E.clone(run),node=run.map.flat().find(n=>n.type==='fight');if(!node||!E.visit(run,node.id))throw Error('source checkpoint could not create a real battle');if(run.phase!=='battle')throw Error('source checkpoint did not enter battle');const card=run.battle.hand[0];if(card&&E.burnCard)E.burnCard(run,card.uid);return {product:E.VERSION,map,battle:run,burned:card&&card.uid};},i);
   fixtures.push({source,...fixture});report.sources.push({source,product:fixture.product,seed:fixture.map.seed,mapRows:fixture.map.map.length,battleEnemy:fixture.battle.battle.enemies[0].id,burned:fixture.burned});await context.close();
  }
  for(const fixture of fixtures){for(const phase of ['map','battle']){
   const raw=phase==='map'?fixture.map:fixture.battle,context=await browser.newContext({viewport:{width:844,height:390}}),page=await context.newPage(),label=fixture.source+' to v8 '+phase;monitor(page,label);
   await page.addInitScript(raw=>{localStorage.clear();localStorage.setItem('emberspire.meta',JSON.stringify({shards:25,unlocks:['herbalist','firepack','poisonpack','guardpack'],tutorialSeen:true}));localStorage.setItem('emberspire.settings',JSON.stringify({autoFullscreen:false,muted:true}));localStorage.setItem('emberspire.run',JSON.stringify(raw));},raw);
   await page.goto('file://'+targetPath);await page.waitForFunction(()=>window.ES&&ES.UI);
   const migrated=await page.evaluate(()=>{const r=ES.UI.run;return r&&{version:r.version,saveVersion:r.saveVersion,seed:r.seed,rng:r.rng,phase:r.phase,valid:ES.validSave(r),burnedUids:r.battle&&r.battle.burnedUids,exhaust:r.battle&&r.battle.exhaust.map(c=>c.uid),challenge:r.challenge};});
   assert(migrated,label+' did not load a save');assert(migrated.valid,label+' migrated save is invalid');assert.equal(migrated.version,3);assert.equal(migrated.saveVersion,3);assert.equal(migrated.seed,raw.seed);assert.equal(migrated.rng,raw.rng);assert.equal(migrated.phase,phase);assert.equal(migrated.challenge,null);
   if(phase==='battle'){
    assert(Array.isArray(migrated.burnedUids),label+' defaults recovery provenance');
    assert(migrated.exhaust.includes(fixture.burned),label+' preserves the old exhausted card');
    if(fixture.source==='v7')assert(migrated.burnedUids.includes(fixture.burned),label+' preserves v7 fuel provenance');
    else assert.equal(migrated.burnedUids.length,0,label+' does not grant new retroactive recovery');
   }
   await page.locator('[data-action="continue"]').click();await page.waitForFunction(()=>document.querySelector('.map-screen,.combat'));
   const screen=await page.evaluate(()=>({phase:ES.UI.run.phase,valid:ES.validSave(ES.UI.run),visible:!!document.querySelector('.map-screen,.combat')}));assert(screen.valid&&screen.visible,label+' cannot continue');
   report.targets.push({source:fixture.source,phase,schema:migrated.saveVersion,valid:migrated.valid,continued:true,seedPreserved:migrated.seed===raw.seed,rngPreserved:migrated.rng===raw.rng});await context.close();
  }}
  assert.equal(report.errors.length,0,JSON.stringify(report.errors));assert.equal(report.external.length,0,JSON.stringify(report.external));assert.equal(report.failed.length,0,JSON.stringify(report.failed));report.pass=true;
 }catch(e){report.failure=String(e.stack||e);console.error(e);}finally{await browser.close();fs.mkdirSync('reports',{recursive:true});fs.writeFileSync('reports/v8-content-legacy.json',JSON.stringify(report,null,2));console.log(JSON.stringify({pass:report.pass,sources:report.sources.length,migrations:report.targets.length,errors:report.errors.length,external:report.external.length,failed:report.failed.length,failure:report.failure},null,2));}
}
main().catch(e=>{report.failure=String(e.stack||e);console.error(e);process.exitCode=1;});
