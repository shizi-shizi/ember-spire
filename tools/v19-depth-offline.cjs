'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),source=path.resolve(root,process.argv[2]||'shots/v19-depth/v19-single.html');
const report={source:path.relative(root,source),offline:true,counts:{},selftests:{},archives:[],errors:[],external:[],failed:[],pass:false};
let browser;
(async()=>{try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:844,height:390},offline:true,reducedMotion:'reduce'});
 const page=await context.newPage();page.setDefaultTimeout(12000);
 page.on('pageerror',e=>report.errors.push(String(e)));
 page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push(r.url());});
 page.on('requestfailed',r=>report.failed.push({url:r.url(),error:r.failure()?.errorText}));
 await page.goto(pathToFileURL(source).href);await page.waitForFunction(()=>window.ES&&ES.UI&&ES.loadRun);
 const result=await page.evaluate(()=>{
  const counts={version:ES.VERSION,schema:ES.SAVE_VERSION,cards:Object.keys(ES.cards).length,relics:Object.keys(ES.relics).length,events:ES.events.length,codexEvents:ES.events.filter(e=>!e.requiresFlag).length,enemies:Object.keys(ES.enemies).length,characters:Object.keys(ES.characters).length};
  const selftests={engine:ES.selftest(),cards:ES.cardEngineSelftest(),depth:ES.depthSelftest()};
  const archives=[];
  for(const [label,version,saveVersion] of [['v1',1,1],['v2.1',2.1,2],['v18',18,3]]){
   const seed=771700+archives.length,raw=ES.newRun('warden',seed,[]);raw.version=version;raw.saveVersion=saveVersion;
   delete raw.stats.pulseReturns;if(saveVersion<3)delete raw.challenge;raw.current={type:'fight'};ES.startBattle(raw,['sentry']);
   ES.store.set('run',raw);const loaded=ES.loadRun();
   const active=!!loaded&&loaded.phase==='battle'&&loaded.battle&&loaded.battle.enemies.length===1;
   const card=active?(loaded.battle.hand[0]||ES.card(loaded,'guard')):null;if(active&&!loaded.battle.hand.length)loaded.battle.hand.push(card);
   const continued=!!card&&ES.burnCard(loaded,card.uid)&&loaded.battle.exhaust.some(x=>x.uid===card.uid);
   archives.push({label,valid:!!loaded&&ES.validSave(loaded),schema:loaded&&loaded.saveVersion,version:loaded&&loaded.version,seedPreserved:!!loaded&&loaded.seed===seed,battleRestored:active,continuedAction:continued});
  }
  ES.store.set('meta',{shards:11,unlocks:[],codex:{cards:[],relics:[],events:[],enemies:[],fuelledTurns:4,pulseLoops:2,milestones:['firstFuelLoop']},weeklyRecords:[]});
  const meta=ES.loadMeta(),progress=ES.depthProgress(meta);
  return {counts,selftests:Object.fromEntries(Object.entries(selftests).map(([k,v])=>[k,{pass:v.pass,total:v.checks.length,failed:v.checks.filter(x=>!x.pass)}])),archives,progress:{v16:progress.codex.v16,v17:progress.codex.v17,v18:progress.codex.v18,v19:progress.codex.v19,milestones:progress.codex.milestones,nextGoal:progress.nextGoal}};
 });
 Object.assign(report,result);
 assert.deepEqual(report.counts,{version:'19.0.0',schema:3,cards:173,relics:71,events:48,codexEvents:45,enemies:46,characters:3});
 assert(report.selftests.engine.pass&&report.selftests.cards.pass&&report.selftests.depth.pass);
 assert(report.archives.length===3&&report.archives.every(x=>x.valid&&x.schema===3&&x.seedPreserved&&x.battleRestored&&x.continuedAction));
 assert(report.progress.v19.total===6&&report.progress.v19.found===0&&report.progress.nextGoal.includes('V19'));
 assert.equal(report.errors.length+report.external.length+report.failed.length,0);report.pass=true;await context.close();
}catch(e){report.error=String(e.stack||e);process.exitCode=1;}finally{if(browser)await browser.close();fs.writeFileSync('reports/v19-depth-offline.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({pass:report.pass,counts:report.counts,archives:report.archives,errors:report.errors.length,external:report.external.length,failed:report.failed.length,error:report.error?.split('\n')[0]}));}})();
