'use strict';
// Package loader + real battle input + reload + all portraits + native/reduced fallback.
const {chromium} = require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {inputs,writeReport}=require('../tools/v7-perf-io.cjs');
const root=path.resolve(__dirname,'..');
const assetCount=JSON.parse(fs.readFileSync(path.join(root,'assets/manifest.json'),'utf8')).assets.length;
const report={created:new Date().toISOString(),method:'Sequential file:// single-file browser smoke. Click a playable attack and burn a card through UI; end turn; reload saved battle. All 28 portraits decoded. Separate native and reduced-motion contexts. No HTTP server.',cases:[],errors:[],external:[],failed:[],pass:false};
const entry='file://'+path.join(root,'dist/ember-spire-single.html');
report.inputs=inputs(['dist/ember-spire-single.html','tests/v7-perf-smoke.cjs']);
(async()=>{let browser;try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  for(const mode of ['default','native','reduced']){
    const context=await browser.newContext({viewport:{width:667,height:375},deviceScaleFactor:1,reducedMotion:mode==='reduced'?'reduce':'no-preference'});
    await context.addInitScript(mode=>{
      window.DecompressionStream=undefined;
      if(mode==='native')for(const name of ['gsap','tsParticles','Tone'])Object.defineProperty(window,name,{configurable:true,get:()=>undefined,set:()=>{}});
    },mode);
    const page=await context.newPage();page.setDefaultTimeout(90000);
    page.on('pageerror',e=>report.errors.push({mode,error:String(e)}));
    page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push(r.url());});
    page.on('requestfailed',r=>report.failed.push({mode,url:r.url(),failure:r.failure()}));
    await page.goto(entry,{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.ES?.UI&&ES.fx);
    const info=await page.evaluate(()=>({package:window.__PACKAGE_METRICS__,backend:ES.fx.backend,quality:ES.fx.quality,assets:Object.keys(window.__ASSETS__).length}));
    assert.equal(info.package.format,'lossless-deflate-base85');assert.equal(info.assets,assetCount);
    assert.equal(info.backend.reduced,mode==='reduced');if(mode==='native')assert.equal(info.backend.particles,'compositor');
    const portraits=await page.evaluate(async()=>{
      const keys=Object.keys(__ASSETS__).filter(k=>k.startsWith('assets/portraits-ai/'));const results=[];
      for(const key of keys){const img=new Image();img.src=__ASSETS__[key];await img.decode();results.push({path:key,width:img.naturalWidth,height:img.naturalHeight});}
      return results;
    });assert.equal(portraits.length,28);assert(portraits.every(p=>p.width>0&&p.height>0));
    const fixture=await page.evaluate(()=>{
      ES.UI.meta.tutorialSeen=true;const r=ES.newRun('warden',123321,[],0);r.current={id:'v7-smoke',type:'fight'};r.tutorial={active:false};ES.startBattle(r,['bandit','sentry']);
      r.battle.enemies.forEach(e=>{e.hp=e.maxHp=5000;});ES.UI.run=r;ES.UI.render();
      const c=r.battle.hand.find(c=>ES.getCard(c).cost<=r.battle.energy&&ES.getCard(c).effects.some(e=>['damage','damageEmber','damagePoison','damageBlock'].includes(e.kind)));
      if(!c)throw Error('fixture needs playable attack');return{card:c.uid,target:r.battle.enemies[0].uid,hp:r.battle.enemies[0].hp,turn:r.battle.turn};
    });
    await page.locator('[data-card="'+fixture.card+'"] .card-head').click();await page.locator('[data-enemy="'+fixture.target+'"]').click();
    await page.waitForFunction(hp=>ES.UI.run.battle.enemies[0].hp<hp,fixture.hp);
    await page.waitForTimeout(350);
    const uid=await page.evaluate(()=>ES.UI.run.battle.hand[0].uid);
    await page.locator('[data-card="'+uid+'"] .card-head').click();await page.locator('[data-action="burn"]').click();
    await page.waitForFunction(uid=>!ES.UI.run.battle.hand.some(c=>c.uid===uid),uid);
    await page.waitForTimeout(350);
    const end=page.locator('[data-action="endTurn"]');
    if(await end.count())await end.click();else await page.locator('[data-action="end"]').click();
    await page.waitForFunction(turn=>ES.UI.run.battle.turn>turn,fixture.turn);
    const beforeReload=await page.evaluate(()=>{ES.store.set('run',ES.UI.run);return{seed:ES.UI.run.seed,hp:ES.UI.run.hp,turn:ES.UI.run.battle.turn,fx:{...ES.fx.metrics}};});
    await page.reload({waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.ES?.UI);
    const afterReload=await page.evaluate(()=>{const r=ES.store.get('run',null);return{seed:r?.seed,hp:r?.hp,turn:r?.battle?.turn};});
    assert.equal(afterReload.seed,beforeReload.seed);assert.equal(afterReload.hp,beforeReload.hp);assert.equal(afterReload.turn,beforeReload.turn);
    const resources=await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>r.name));
    assert(resources.every(s=>s.startsWith('blob:')||s.startsWith('data:')),'single file must request only embedded resource URLs');
    report.cases.push({mode,info,portraits,beforeReload,afterReload,resourceCount:resources.length});
    await context.close();writeReport('reports/v7-perf-smoke.json',report);
  }
  report.inputsUnchanged=JSON.stringify(report.inputs)===JSON.stringify(inputs(report.inputs.map(x=>x.file)));
  report.finished=new Date().toISOString();
  report.pass=report.inputsUnchanged&&report.cases.length===3&&!report.errors.length&&!report.external.length&&!report.failed.length;
}catch(e){report.failure=String(e.stack||e);process.exitCode=1;}finally{if(browser)await browser.close();writeReport('reports/v7-perf-smoke.json',report);console.log('Single-file smoke',report.pass?'PASS':'FAIL',report.failure||'');}if(!report.pass)process.exitCode=1;})();
