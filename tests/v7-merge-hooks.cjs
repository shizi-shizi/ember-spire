'use strict';
// Integration-only visual contracts: immutable v6 comparison, act scenery, all card forms.
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const report={version:'7.0.0',method:'Deterministic same-scene v6/v7 comparison; file://; reduced motion; 844x390 and 667x375. Data-act checked after changing acts and rendering again. All base/upgraded card backgrounds decoded.',editions:[],screenshots:[],errors:[],external:[],failed:[],internalBlobAborts:[],pass:false};
const directory='shots/v7-merge';fs.mkdirSync(directory,{recursive:true});
const save=()=>fs.writeFileSync('reports/v7-merge-hooks.json',JSON.stringify(report,null,2)+'\n');
async function settled(page){await page.mouse.move(0,0);await page.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()));const t=document.querySelector('#toast');if(t){t.textContent='';t.classList.remove('visible');}for(const a of document.getAnimations()){a.pause();a.currentTime=0;}await new Promise(requestAnimationFrame);});}
async function shot(page,edition,size,name){await settled(page);const file=directory+'/'+edition+'-'+size+'-'+name+'.png';await page.screenshot({path:file,animations:'disabled'});report.screenshots.push(file);save();}
async function stage(page,type,act=1){await page.evaluate(({type,act})=>{
 const E=ES,r=E.newRun('warden',123321,['herbalist','firepack','poisonpack','guardpack'],0);r.act=act;r.tutorial={active:false};r.stats.battles=5;r.gold=300;
 if(type==='map'){r.map=E.generateMap(r);r.floor=1;r.lane=1;r.phase='map';}
 else if(type==='battle'){r.current={id:'merge-visual',type:'fight'};E.startBattle(r,['bandit','sentry']);r.battle.hand=['cut','needle','thorns','meteor','quietferry'].map(id=>E.card(r,id));r.battle.energy=3;r.battle.ember=3;}
 else{r.phase=type;r.current={id:'merge-'+type,type};if(type==='shop'){E.createShop(r);r.shop.cards=['inferno','venom','quietferry'].map((id,i)=>({id,cost:60+i*15,sold:false}));}if(type==='event')r.event='mural';if(type==='chest')r.chest='returnclasp';}
 E.UI.run=r;E.UI.render();
},{type,act});await settled(page);}
(async()=>{let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [edition,file]of [['v6','versions/v6.html'],['folder','index.html'],['single','dist/ember-spire-single.html']])for(const [width,height]of [[844,390],[667,375]]){
  const size=width+'x'+height,context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,locale:'zh-CN',reducedMotion:'reduce'});
  await context.addInitScript(()=>{Math.random=()=>0.5;localStorage.clear();localStorage.setItem('emberspire.settings',JSON.stringify({autoFullscreen:false,muted:true}));});
  const page=await context.newPage();page.setDefaultTimeout(60000);const row={edition,file,viewport:size,checks:[]};report.editions.push(row);
  page.on('pageerror',e=>report.errors.push({edition,error:String(e)}));page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push(r.url());});page.on('requestfailed',r=>{const item={url:r.url(),error:r.failure()};if(r.url().startsWith('blob:')&&r.failure()?.errorText==='net::ERR_ABORTED')report.internalBlobAborts.push(item);else report.failed.push(item);});
  await page.goto('file://'+path.resolve(file));await page.waitForFunction(()=>window.ES?.UI);await settled(page);
  if(edition!=='v6')assert.equal(await page.evaluate(()=>ES.VERSION),'7.0.0');
  for(const type of ['menu','map','battle','shop']){
   if(type!=='menu')await stage(page,type);await shot(page,edition,size,type);
   const geometry=await page.evaluate(()=>{const box=el=>{const b=el.getBoundingClientRect();return b.x>=-1&&b.right<=innerWidth+1&&b.y>=0&&b.bottom<=innerHeight+1;};return {noOverflow:document.documentElement.scrollWidth<=innerWidth,hand:[...document.querySelectorAll('.hand .card')].map(box),actions:[...document.querySelectorAll('.combat-actions button')].map(box)};});
   assert(geometry.noOverflow);if(type==='battle'){assert.equal(geometry.hand.length,5);assert(geometry.hand.every(Boolean)&&geometry.actions.every(Boolean),'full hand/actions fit '+edition+size);}
   row.checks.push({type,...geometry});
  }
  if(edition!=='v6'){
   row.nodes=[];
   for(const type of ['shop','event','rest','chest']){
    await stage(page,type,1);const first=await page.locator('.node-screen').evaluate(el=>({act:el.dataset.act,background:getComputedStyle(el).backgroundImage}));assert.equal(first.act,'1');
    await page.evaluate(()=>{ES.UI.run.act=2;ES.UI.render();});await settled(page);const second=await page.locator('.node-screen').evaluate(el=>({act:el.dataset.act,background:getComputedStyle(el).backgroundImage}));assert.equal(second.act,'2');assert.notEqual(first.background,second.background,'act scenery changes '+type);
    await page.evaluate(()=>ES.UI.render());assert.equal(await page.locator('.node-screen').getAttribute('data-act'),'2','rerender keeps act');
    row.nodes.push({type,first,second,pass:true});if(type==='shop'||type==='event')await shot(page,edition,size,type+'-act2');
   }
   const mappings=await page.evaluate(async()=>{
    const host=document.createElement('div');host.style.cssText='position:fixed;left:-10000px;top:0';document.body.append(host);const rows=[];
    for(const id of Object.keys(ES.cards))for(const up of [false,true]){host.innerHTML=ES.UI.cardHTML({id,up},true);const card=host.querySelector('.card'),background=getComputedStyle(card).getPropertyValue('--card-illustration').trim();rows.push({id,up,stable:card.dataset.cardId,background});}host.remove();
    for(const value of new Set(rows.map(r=>r.background))){const match=value.match(/url\(["']?([^"')]+)["']?\)/);if(!match)throw Error('missing card background '+value);const image=new Image();image.src=match[1].startsWith('../')?match[1].slice(3):match[1];await image.decode();}
    return rows;
   });assert.equal(mappings.length,228);assert(mappings.every(r=>r.id===r.stable&&r.background&&r.background!=='none'));
   const artIds=fs.readdirSync('assets/cards/v7').map(name=>name.replace('.svg',''));assert.equal(new Set(mappings.filter(r=>!r.up&&artIds.includes(r.id)).map(r=>r.background)).size,108);
   row.cardMappings={forms:mappings.length,originalUniqueArt:108,depthReusedArt:6,allDecoded:true,stableIds:true};
   await page.evaluate(()=>ES.UI.action('achievements'));const locked=await page.locator('.relic-entry.is-locked').evaluateAll(nodes=>nodes.map(el=>({locked:el.dataset.locked,opacity:getComputedStyle(el).opacity})));assert(locked.length&&locked.every(r=>r.locked==='true'&&Number(r.opacity)>=.74));row.lockedAchievements={count:locked.length,minimumOpacity:Math.min(...locked.map(r=>Number(r.opacity)))};
  }
  await context.close();save();console.log('PASS integration visuals',edition,size);
 }
 assert.equal(report.errors.length,0);assert.equal(report.external.length,0);assert.equal(report.failed.length,0);
 const comparison=cp.spawnSync('python3',['-c',[
  'from PIL import Image,ImageDraw',
  'from pathlib import Path',
  'root=Path("shots/v7-merge")',
  'canvas=Image.new("RGB",(1688,8*415),"#101a1b")',
  'draw=ImageDraw.Draw(canvas)',
  'for i,(size,screen) in enumerate((s,k) for s in ["844x390","667x375"] for k in ["menu","map","battle","shop"]):',
  ' for x,edition in [(0,"v6"),(844,"single")]:',
  '  image=Image.open(root/(edition+"-"+size+"-"+screen+".png")).convert("RGB")',
  '  canvas.paste(image,(x,i*415+25));draw.text((x+8,i*415+6),edition+" "+size+" "+screen,fill="#efd7a5")',
  'canvas.save(root/"v6-v7-comparison.png")',
 ].join('\n')],{encoding:'utf8'});assert.equal(comparison.status,0,comparison.stderr);report.comparison=directory+'/v6-v7-comparison.png';report.pass=true;
}catch(e){report.failure=String(e.stack||e);console.error(e);process.exitCode=1;}finally{if(browser)await browser.close();save();}})();
