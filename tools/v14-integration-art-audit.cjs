'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');
const hash=file=>require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const get=k=>JSON.parse(fs.readFileSync('reports/v14-integration-art-'+k+'.json'));
const dir='shots/v14-integration-art',build=JSON.parse(fs.readFileSync('reports/v14-integration-build.json','utf8')),before=get('before'),after=get('after');
const log={version:'v14 art',sha256:hash(build.output),errors:[],external:[],failed:[],paired:[],newPages:[],audited:0,checks:[],pass:false};
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  assert.equal(log.sha256,build.sha256);
  assert.equal(after.sha256,build.sha256);
  for(const set of [before,after]){
   assert.equal(hash(set.input),set.sha256);
   assert(set.rotation&&set.portraitBlocked&&set.resume);
   assert.equal(set.external.length+set.errors.length+set.failed.length,0);
   for(const shot of set.shots){
    const img=fs.readFileSync(shot.file);
    assert.equal(hash(shot.file),shot.sha256);
    assert.equal(shot.viewport.width,img.readUInt32BE(16));
    assert.equal(shot.viewport.height,img.readUInt32BE(20));
    if(set!==after)continue;
    const {hits,outside,overflow,checked}=shot.layout;
    assert.equal(hits.length+outside.length+overflow.length,0,shot.file);
    log.audited+=checked;
    const baseline=before.shots.find(s=>s.name===shot.name&&s.viewport.width===shot.viewport.width);
    if(baseline)log.paired.push([baseline.file,shot.file]);
    else log.newPages.push(shot.file);
   }
  }
  assert.equal(log.paired.length,65);
  assert.equal(log.newPages.length,12);
  for(const sample of [[667,375],[844,390],[1440,900]]){
   const [width,height]=sample;
   const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:true,reducedMotion:'reduce'});
   page.on('pageerror',e=>log.errors.push(e.message));
   page.on('requestfailed',r=>log.failed.push(r.url().slice(0,120)));
   await page.route(/^https?:/i,r=>{log.external.push(r.request().url());return r.abort()});
   await page.goto(pathToFileURL(path.resolve(build.output)).href);
   await page.waitForFunction(()=>window.ES?.UI);
   await page.evaluate(()=>{ES.store.set('settings',{autoFullscreen:false});ES.UI.meta.tutorialSeen=true;ES.UI.meta.unlocks=['lamplighter','herbalist'];ES.UI.action('weekly')});
   const check={width,height};
   log.checks.push(check);
   await page.locator('[data-action="weeklyStart:herbalist"]').click();
   const start=await page.evaluate(()=>{const r=ES.UI.run;return r.char==='herbalist'&&r.seed===ES.weeklySeed(ES.weekKey())&&r.phase==='map'&&document.querySelectorAll('.map-node.reachable').length===r.map[0].length});
   assert(start);check.weeklySeedAndMap=start;
   await page.evaluate(()=>{
    const r=ES.UI.run;r.phase='lost';r.hp=0;r.stats.fuelledTurns=11;r.stats.conversions=18;r.stats.pulseLoops=3;r.stats.pulseReturns=2;r.floor=3;
    ES.UI.render();
   });
   const verify=await page.evaluate(async()=>{
    const hero=document.querySelector('.journey-hero');await hero.decode();
    const stats=[...document.querySelectorAll('.result-stats b')];
    const buttons=[...document.querySelectorAll('.settings-actions button')];
    return {stats:stats.map(x=>x.textContent),hero:hero.naturalWidth>0,weekly:document.querySelector('.settings-actions [data-action="weekly"]')!==null,
     inBounds:buttons.every(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth}),
     reduced:stats.every(b=>getComputedStyle(b).animationName==='none')};
   });
   check.settlement=verify;
   assert(verify.stats[3]==='18'&&verify.stats[4]==='11'&&verify.stats[5]==='3'&&verify.stats[6]==='2'&&verify.weekly&&verify.hero&&verify.inBounds&&verify.reduced,JSON.stringify(verify));
   await page.screenshot({path:dir+'/details/weekly-result-'+width+'.png',animations:'disabled'});
   await page.locator('.settings-actions [data-action="weekly"]').click();
   assert.deepEqual(await page.locator('.week-tally b').allTextContents(),['11','3','2']);
   await page.evaluate(()=>ES.UI.action('achievements'));
   assert.equal(await page.locator('.kiln-trail .lit').count(),4);
   check.milestones=await page.evaluate(()=>[...document.querySelectorAll('.kiln-trail span')].map(el=>{const r=el.getBoundingClientRect(),n=el.querySelector('small');return {name:el.querySelector('em').textContent,value:n.textContent,inBounds:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,unclipped:el.scrollWidth<=el.clientWidth+1,numberLineHeight:n.getBoundingClientRect().height}}));
   assert.equal(check.milestones.length,6);
   assert(check.milestones.every(x=>x.inBounds&&x.unclipped),JSON.stringify(check.milestones));
   await page.evaluate(()=>ES.UI.action('glossary'));
   const book=await page.evaluate(()=>{
    const list=document.querySelector('.glossary-list');
    const cards=[...list.querySelectorAll('[data-glossary^="card:"]')];
    const urls=cards.map(el=>getComputedStyle(el.querySelector('.swatch')).backgroundImage);
    return {cards:urls.length,missing:urls.filter(url=>url==='none').length,featured:new Set(urls.slice(0,10)).size,conditional:[...list.querySelectorAll('[data-glossary^="event:"]')].filter(el=>el.innerText.includes('不计入收藏')).length};
   });
   check.book=book;
   assert.equal(book.cards,143);assert.equal(book.missing,0);assert(book.featured>=8);assert.equal(book.conditional,3);
   await page.close();
  }
  const viewer=await browser.newPage({offline:true,viewport:{width:1200,height:750}});
  viewer.on('pageerror',e=>log.errors.push(e.message));
  viewer.on('requestfailed',r=>log.failed.push(r.url().slice(0,120)));
  await viewer.goto(pathToFileURL(path.resolve(dir+'/compare.html')).href);
  await viewer.locator('#slider').check();
  for(const width of ['667','844','1440','390']){
   await viewer.locator('#size').selectOption(width);
   const count=await viewer.evaluate(async()=>{
    const scene=document.querySelector('#scene');
    for(const el of document.images)if(el.offsetWidth)await el.decode();
    for(const item of scene.options){
     scene.value=item.value;scene.dispatchEvent(new Event('change'));
     for(const el of document.images)if(el.offsetWidth)await el.decode();
    }
    return scene.length;
   });
   assert.equal(count,width==='390'?2:25);
  }
  log.viewer=true;
  assert.equal(log.errors.length+log.failed.length+log.external.length,0);
  log.pass=true;
 }catch(e){log.error=e.stack;process.exitCode=1}
 finally{
  await browser.close();
  fs.writeFileSync('reports/v14-integration-art-audit.json',JSON.stringify(log,null,2)+'\n');
  console.log({pass:log.pass,error:log.error,controls:log.audited,pairs:log.paired.length,added:log.newPages.length});
 }
})();
