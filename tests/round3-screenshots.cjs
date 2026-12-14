const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path');
const target=process.argv[2]||'index.html';
const label=process.argv[3]||'round3-pre';
const viewports=[['desktop',{width:1440,height:900}],['phone-844x390',{width:844,height:390}],['phone-667x375',{width:667,height:375}]];
const screens=['menu','select','map','combat','elite','boss-phase','reward','rest','event','shop','chest','interlude','lost','won','deck-modal','help-modal','card-detail'];
const assert=(value,message)=>{if(!value)throw Error(message);};
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const result=[];
 for(const [size,viewport] of viewports){
  const page=await browser.newPage({viewport});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto('file://'+path.resolve(target)+'?autotest=1');
  await page.waitForFunction(()=>window.__AUTOTEST__);
  const autotest=await page.evaluate(()=>window.__AUTOTEST__);assert(autotest.pass,'autotest '+size+': '+JSON.stringify(autotest));
  await page.locator('#autotest-results').evaluate(e=>e.remove());
  for(const screen of screens){
   await page.evaluate(screen=>{
    const E=window.ES;
    if(screen==='menu'){E.UI.run=null;E.UI.menu();return;}
    if(screen==='select'){E.UI.run=null;E.UI.action('select');return;}
    const r=E.newRun('warden',20261215,['herbalist','firepack','poisonpack','guardpack'],0);
    E.UI.run=r;
    if(screen==='map'){r.phase='map';}
    else if(screen==='combat'||screen==='deck-modal'){const n=r.map[0].find(x=>x.type==='fight');E.visit(r,n.id);}
    else if(screen==='elite'){r.current={type:'elite'};E.startBattle(r,['bellkeeper']);}
    else if(screen==='boss-phase'){r.act=2;r.current={type:'boss'};E.startBattle(r,['empress']);const e=r.battle.enemies[0];e.hp=Math.floor(e.maxHp*.45);e.intent=E.intent(e);}
    else if(screen==='reward'){r.phase='reward';r.current={type:'fight'};r.reward={cards:['kindle','needle','counter'],gold:22,relic:null};}
    else if(screen==='rest'){r.phase='rest';r.current={type:'rest'};}
    else if(screen==='event'){r.phase='event';r.current={type:'event'};r.event='ferry';r.gold=100;}
    else if(screen==='shop'){r.phase='shop';r.current={type:'shop'};r.gold=300;E.createShop(r);}
    else if(screen==='chest'){r.phase='chest';r.current={type:'chest'};r.chest='twinbell';}
    else if(screen==='interlude'){r.phase='interlude';r.act=2;}
    else if(screen==='lost'||screen==='won'){r.phase=screen;r.act=screen==='won'?2:1;r.floor=screen==='won'?11:7;r.deathCause='忘川织母';}
    E.UI.render();
    if(screen==='deck-modal')E.UI.action('deck');
    if(screen==='help-modal')E.UI.action('help');
    if(screen==='card-detail'){r.phase='reward';r.current={type:'fight'};r.reward={cards:['kindle','needle','counter'],gold:22,relic:null};E.UI.render();document.querySelector('.reward-choice .card').click();}
   },screen);
   await page.waitForTimeout(120);
   const filename=`${label}-${size}-${screen}.png`;
   await page.screenshot({path:path.join('shots',filename),fullPage:true,animations:'disabled'});
   const images=await page.locator('#app img').evaluateAll(nodes=>nodes.map(i=>({src:i.getAttribute('src'),ok:i.complete&&i.naturalWidth>0})));assert(images.every(i=>i.ok),size+' '+screen+' missing SVG '+JSON.stringify(images.filter(i=>!i.ok)));
   const geometry=await page.evaluate(()=>({width:innerWidth,height:innerHeight,docWidth:document.documentElement.scrollWidth,docHeight:document.documentElement.scrollHeight,screen:document.querySelector('#app main')?.className||'',title:document.querySelector('#app h1')?.innerText||document.querySelector('#app h2')?.innerText||'',buttons:[...document.querySelectorAll('#app button,.modal button')].map(b=>{const r=b.getBoundingClientRect();return {text:b.innerText.trim().replace(/\s+/g,' ').slice(0,24),width:Math.round(r.width),height:Math.round(r.height),visible:r.width>0&&r.height>0,clipped:r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight};}),cards:[...document.querySelectorAll('.hand .card,.reward-cards .card')].map(c=>{const r=c.getBoundingClientRect();return {width:Math.round(r.width),height:Math.round(r.height),clipped:r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight};})}));
   result.push({size,screen,file:filename,geometry});
  }
  assert(errors.length===0,size+' runtime errors: '+errors.join('; '));
  await page.close();
 }
 fs.writeFileSync(path.join('reports',label+'-screens.json'),JSON.stringify(result,null,2));
 await browser.close();
 console.log(`PASS ${label}: ${screens.length} screens × ${viewports.length} viewports; screenshots in shots/`);
})().catch(e=>{console.error(e);process.exit(1);});
