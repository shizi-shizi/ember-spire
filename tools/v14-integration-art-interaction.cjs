'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs'),assert=require('node:assert/strict');
const dir='shots/v14-integration-art',file='versions/v14.html';
fs.mkdirSync(dir+'/details',{recursive:true});
const report={sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),errors:[],external:[],failed:[],cases:[],pass:false};
async function checkScene(page,label){
 const snapshot=await page.evaluate(()=>{
  const r=ES.UI.run,b=r.battle,all=s=>Array.from(document.querySelectorAll(s));
  const valid=all('.combat').length===1&&all('.battle-caption b')[0].textContent.includes('第 '+b.turn+' 回合')&&
   all('.hand [data-card]').map(el=>el.dataset.card).join()===b.hand.map(c=>c.uid).join()&&
   all('.enemy').length===b.enemies.length&&b.enemies.every(e=>{
    const el=document.querySelector('[data-enemy="'+e.uid+'"]');
    return el.querySelector('.hp-track span').textContent===Math.ceil(e.hp)+' / '+e.maxHp&&
     el.querySelector('.intent').textContent===ES.intentText(e,r);
   })&&parseInt(all('.energy-orb')[0].textContent,10)===b.energy&&
   parseInt(all('.hero .hp-track span')[0].textContent,10)===Math.ceil(r.hp)&&
   all('.hero .block-count')[0].textContent.includes(' '+b.block)&&b.fx.length===0;
  return {valid,turn:b.turn,hp:r.hp,block:b.block,energy:b.energy,hand:b.hand.length,enemies:b.enemies.map(e=>e.hp)};
 });
 assert(snapshot.valid,label+' '+JSON.stringify(snapshot));
 return {label,...snapshot};
}

(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  report.browser=browser.version();
  for(const [width,height] of [[667,375],[844,390],[1440,900]]){
   const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:true});
   page.on('pageerror',e=>report.errors.push(String(e)));
   page.on('requestfailed',r=>report.failed.push(r.failure()?.errorText||r.url()));
   await page.route(/^https?:/i,r=>{report.external.push(r.request().url());return r.abort()});
   await page.addInitScript(()=>localStorage.setItem('emberspire.settings',JSON.stringify({autoFullscreen:false})));
   await page.goto(pathToFileURL(file).href);
   await page.waitForFunction(()=>window.ES?.UI);
   const log={width,height,steps:[]};
   report.cases.push(log);
   const click=sel=>page.locator(sel).first().click({timeout:4500});
   const step=async label=>log.steps.push(await checkScene(page,label));
   await page.evaluate(()=>{
    const E=ES,r=E.newRun('warden',909090,[],0);
    E.UI.meta.tutorialSeen=true;
    r.tutorial={active:false};r.current={type:'fight'};r.act=2;
    r.relics=['salvagescale','embercasket','twinbell'];
    E.startBattle(r,['kilnlistener','sentry']);
    r.battle.hand=['ashweave','emberpulse','cinderloom','guard','emberrake'].map(id=>E.card(r,id));
    r.battle.fx=[];E.UI.run=r;E.UI.render();
   });
   await page.waitForTimeout(700);
   await step('initial');
   await page.evaluate(()=>document.querySelectorAll('.enemy')[1].click());
   assert(await page.locator('.enemy').nth(1).evaluate(el=>el.classList.contains('targeted')));
   await step('retarget');
   const select=async id=>{
    await page.locator('.hand [data-card-id="'+id+'"]').evaluate(el=>el.click());
    assert.equal(await page.locator('.hand .selected').getAttribute('data-card-id'),id);
   };
   await select('guard');
   await click('[data-action="burn"]');
   await step('burn');
   await select('emberpulse');
   await click('[data-action="play"]');
   await step('attack');
   assert(log.steps.at(-1).enemies[1]<log.steps[0].enemies[1]);
   await page.waitForTimeout(300);
   await select('cinderloom');
   await click('[data-action="play"]');
   await step('guard');
   assert(log.steps.at(-1).block>0);
   await page.setViewportSize({width:390,height:844});
   await page.waitForFunction(()=>document.querySelector('#app').inert&&document.querySelector('#overlay').inert);
   await page.keyboard.press('Space');
   assert.equal(await page.evaluate(()=>ES.UI.run.battle.turn),1);
   await page.setViewportSize({width,height});
   await page.waitForFunction(()=>!document.querySelector('#app').inert);
   await click('[data-action="end"]');
   await step('end after rotate');
   assert.equal(log.steps.at(-1).turn,2);
   await page.waitForTimeout(850);
   for(const [kind,selector] of [['enemy','[data-glossary="enemy:kilnlistener"]'],['relic','[data-glossary="relic:salvagescale"]']]){
    await click(selector);
    await page.waitForSelector('.'+kind+'-record');
    await page.evaluate(async()=>{for(const im of document.querySelectorAll('.modal img'))await im.decode()});
    await page.screenshot({path:dir+'/details/'+kind+'-'+width+'.png',animations:'disabled'});
    await click('[data-action="close"]');
   }
   await page.evaluate(()=>ES.UI.action('glossary'));
   for(const id of ['enemy','relic','card','event','status']){
    await click('[data-glossary-tab="'+id+'"]');
    await page.waitForFunction(id=>{
     const h=document.querySelector('#folio-'+id);
     return Math.abs(h.getBoundingClientRect().top-h.parentElement.getBoundingClientRect().top)<15;
    },id,{timeout:3500});
   }
   log.tabs=true;
   log.collection=await page.evaluate(()=>Object.fromEntries(['enemy','relic','card','event'].map(key=>[key,document.querySelectorAll('.glossary-list [data-glossary^="'+key+':"]').length])));
   assert.deepEqual(log.collection,{enemy:36,relic:60,card:143,event:38});
   for(const [tab,id,match] of [['event','pulsechoir','脉火编绳'],['card','loopflare','脉冲回环'],['event','sealedember','用旧灰换秤'],['card','emberpulse','余烬脉冲']]){
    await click('[data-glossary-tab="'+tab+'"]');
    await click('[data-glossary="'+tab+':'+id+'"]');
    assert((await page.locator('.modal').innerText()).includes(match));
    await page.screenshot({path:dir+'/details/'+tab+'-'+width+'.png',animations:'disabled'});
    await click('.folio-back button');
    await page.waitForSelector('[data-glossary-tab="'+tab+'"][aria-current]');
   }
   await click('[data-action="close"]');
   if(width===844){
    log.art=await page.evaluate(async()=>{
     const probe=document.createElement('div');
     probe.style.cssText='position:fixed;visibility:hidden;left:0;top:0';
     document.body.appendChild(probe);
     const urls=new Set(),missing=[],ids=Object.keys(ES.cards);
     for(const up of [false,true]){
      probe.innerHTML=ids.map(id=>ES.UI.cardHTML({id,up},true)).join('');
      for(const c of probe.children){
       const css=getComputedStyle(c.querySelector('.card-art'));
       const url=css.getPropertyValue('--card-illustration').trim().match(/url\(["']?([^"')]+)["']?\)/)?.[1];
       if(!url||!css.backgroundImage.includes(url))missing.push(c.dataset.cardId);
       else urls.add(url);
      }
     }
     probe.remove();
     for(const url of urls){const im=new Image();im.src=url;await im.decode()}
     return {forms:2*ids.length,decodedDistinct:urls.size,missing};
    });
    assert.deepEqual(log.art.missing,[]);
   }
   await page.close();
  }
  report.pass=!(report.external.length||report.failed.length||report.errors.length);
 }catch(err){report.errors.push(err.stack)}
 finally{
  await browser.close();
  fs.writeFileSync('reports/v14-integration-art-interaction.json',JSON.stringify(report,null,2)+'\n');
  console.log({pass:report.pass,errors:report.errors,art:report.cases[1]?.art});
  if(!report.pass)process.exitCode=1;
 }
})();
