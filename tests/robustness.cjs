const {chromium}=require('../.tools/node_modules/playwright');
const path=require('node:path');
const assert=(value,message)=>{if(!value)throw Error(message);};
const target=process.argv[2]||'index.html';
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const bad=['{','null','[]',JSON.stringify({version:2,char:'warden'}),JSON.stringify({version:2,saveVersion:2,char:'warden',phase:'battle',battle:{enemies:{}}})];
 for(const raw of bad){
  const page=await browser.newPage({viewport:{width:844,height:390}}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(value=>localStorage.setItem('emberspire.run',value),raw);
  await page.goto('file://'+path.resolve(target)+'?autotest=1');
  await page.waitForFunction(()=>window.__AUTOTEST__);
  const state=await page.evaluate(()=>({run:ES.UI.run,screen:!!document.querySelector('.menu'),autotest:window.__AUTOTEST__.pass}));
  assert(state.run===null&&state.screen&&state.autotest,'corrupt/partial save did not safely reset: '+raw);
  assert(errors.length===0,'corrupt save produced page error: '+errors.join('; '));
  await page.close();
 }
 const page=await browser.newPage({viewport:{width:844,height:390}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('file://'+path.resolve(target));await page.evaluate(()=>localStorage.clear());
 await page.evaluate(()=>{const r=ES.newRun('warden',445566,['herbalist','firepack','poisonpack','guardpack'],0);r.version=1;r.saveVersion=1;r.map=r.map.slice(0,7);localStorage.setItem('emberspire.run',JSON.stringify(r));});
 await page.reload();await page.waitForSelector('[data-action="continue"]');await page.locator('[data-action="continue"]').click();await page.waitForSelector('.map-screen');
 assert(await page.evaluate(()=>ES.UI.run.version===2&&ES.UI.run.map.length===7),'v1 map save migration failed');
 await page.evaluate(()=>{const r=ES.newRun('warden',778899,['herbalist','firepack','poisonpack','guardpack'],0);ES.visit(r,r.map[0][0].id);r.version=1;r.saveVersion=1;ES.UI.run=r;localStorage.setItem('emberspire.run',JSON.stringify(r));});
 await page.reload();await page.waitForSelector('[data-action="continue"]');await page.locator('[data-action="continue"]').click();await page.waitForSelector('.combat');
 assert(await page.evaluate(()=>ES.UI.run.version===2&&ES.UI.run.phase==='battle'&&ES.validSave(ES.UI.run)),'v1 in-combat save migration failed');
 const tutorial=await page.evaluate(()=>({text:document.querySelector('.battle-hint').innerText,started:ES.UI.run.battle.turn}));
 assert(tutorial.text.includes('1/2')&&tutorial.text.includes('燃牌'),'first battle did not teach burn immediately');
 await page.locator('.hand .card').first().click();await page.locator('[data-action="burn"]').click();
 assert((await page.locator('.battle-hint').innerText()).includes('2/2'),'burn lesson did not advance to empowerment');
 await page.locator('[data-action="empower"]').click();
 const playable=await page.evaluate(()=>ES.UI.run.battle.hand.find(c=>ES.getCard(c).cost<=ES.UI.run.battle.energy));
 await page.locator('[data-card="'+playable.uid+'"]').click();await page.locator('[data-action="play"]').click();
 const elapsed=await page.evaluate(()=>({burns:ES.UI.run.stats.burns,empowered:ES.UI.run.battle.log.some(x=>x.includes('· 烬化')),turn:ES.UI.run.battle.turn}));
 assert(elapsed.burns===1&&elapsed.empowered,'30 second tutorial did not demonstrate burn and empower: '+JSON.stringify(elapsed));
 const before=await page.evaluate(()=>ES.UI.run.battle.turn);
 await page.evaluate(()=>{ES.UI.action('end');ES.UI.action('end');});
 assert(await page.evaluate(()=>ES.UI.run.battle.turn)===before+1,'rapid duplicate end-turn was not suppressed');
 for(const viewport of [{width:667,height:375},{width:390,height:844},{width:844,height:390},{width:1440,height:900}]){
  await page.setViewportSize(viewport);await page.waitForTimeout(80);
  const box=await page.evaluate(()=>({width:innerWidth,docWidth:document.documentElement.scrollWidth,main:document.querySelector('#app main')?.getBoundingClientRect().toJSON(),actions:[...document.querySelectorAll('.combat-actions button')].map(x=>{const r=x.getBoundingClientRect();return {visible:r.width>0&&r.height>0,inside:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight};})}));
  assert(box.docWidth<=viewport.width,'resize produced horizontal overflow '+JSON.stringify({viewport,box}));
  assert(box.actions.every(a=>a.visible&&a.inside),'resize clipped combat action '+JSON.stringify({viewport,actions:box.actions}));
 }
 for(let i=0;i<20;i++)await page.evaluate(()=>{ES.UI.menu();ES.UI.action('select');ES.UI.action('menu');});
 await page.waitForTimeout(450);
 const layers=await page.evaluate(()=>({particleLayers:document.querySelectorAll('#ember-particles').length,nativeCanvases:document.querySelectorAll('#native-embers').length,sparks:document.querySelectorAll('.ember-spark').length,floats:document.querySelectorAll('.damage-float').length,dom:document.body.querySelectorAll('*').length}));
 assert(layers.particleLayers<=1&&layers.nativeCanvases<=1&&layers.sparks===0&&layers.floats===0,'transient FX leaked after long session: '+JSON.stringify(layers));
 assert(errors.length===0,'browser runtime errors: '+errors.join('; '));
 console.log('PASS '+target+': corrupt/partial and v1 saves; 30-second burn lesson; duplicate submit; rotate/resize; 20-session transient layer check '+JSON.stringify(layers));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
