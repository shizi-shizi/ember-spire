'use strict';
// Art-only browser fixtures: does not change production JS, data, or saves on disk.
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const args=process.argv.slice(2),get=(name,fallback)=>{const i=args.indexOf('--'+name);return i<0?fallback:args[i+1];};
const phase=get('phase','after'),entry=get('entry',phase==='before'?'versions/v6.html':'index.html');
if(!/^(before|after|single)$/.test(phase))throw Error('phase must be before, after, or single');
const root=path.resolve(__dirname,'..'),out=path.join(root,'shots/v7-art',phase),reportFile=path.join(root,'reports/v7-art-'+phase+'.json');
fs.mkdirSync(out,{recursive:true});
const report={phase,entry,entrySha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,entry))).digest('hex'),fixture:{seed:'v7-art-compare',hand:['cut','needle','thorns','meteor','quietferry'],reducedMotion:true},screenshots:[],geometry:[],cardMappings:[],errors:[],externalRequests:[],failedResources:[],ignoredInternalBlobAborts:[]};
const checkpoint=()=>fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');
const assert=(condition,message)=>{if(!condition)throw Error(message);};
let browser;
async function settle(page){
 await page.mouse.move(0,0);
 await page.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()));const toast=document.querySelector('#toast');if(toast){toast.classList.remove('visible');toast.textContent='';}await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);});
 await page.waitForTimeout(180);
}
async function shot(page,name){
 await settle(page);
 const size=page.viewportSize(),filename=name+'-'+size.width+'x'+size.height+'.png';
 const geometry=await page.evaluate(()=>{const box=el=>{const b=el.getBoundingClientRect();return {x:b.x,y:b.y,right:b.right,bottom:b.bottom,width:b.width,height:b.height};},hand=document.querySelector('.hand')?.getBoundingClientRect();return {width:innerWidth,height:innerHeight,docWidth:document.documentElement.scrollWidth,images:[...document.images].map(i=>({ok:i.complete&&i.naturalWidth>0})),cards:[...document.querySelectorAll('.hand .card')].map(c=>{const b=c.getBoundingClientRect();return {id:c.dataset.card,...box(c),inside:!!hand&&b.left>=hand.left-1&&b.right<=hand.right+1&&b.top>=0&&b.bottom<=innerHeight+1};}),actions:[...document.querySelectorAll('.combat-actions button')].map(box),intents:[...document.querySelectorAll('.intent')].map(box),portraits:[...document.querySelectorAll('.portrait')].map(box)};});
 report.geometry.push({name,viewport:size,...geometry});
 assert(geometry.docWidth<=size.width,'Horizontal overflow on '+filename);
 assert(geometry.images.every(i=>i.ok),'Broken image on '+filename);
 if(name.startsWith('battle')||name.startsWith('elite')||name.startsWith('boss')){
  assert(geometry.cards.length===5&&geometry.cards.every(c=>c.inside),'Five-card hand clipped on '+filename+' '+JSON.stringify(geometry.cards));
  assert(geometry.actions.every(b=>b.x>=0&&b.right<=size.width+1&&b.y>=0&&b.bottom<=size.height+1),'Battle actions clipped on '+filename);
  assert(geometry.intents.every(b=>b.x>=0&&b.right<=size.width+1&&b.y>=0&&b.bottom<=size.height+1),'Intent clipped on '+filename);
 }
 await page.screenshot({path:path.join(out,filename),animations:'disabled'});
 report.screenshots.push(path.relative(root,path.join(out,filename)));checkpoint();
}
async function stage(page,screen,act=1){
 await page.evaluate(({screen,act})=>{
  const E=ES;E.UI.meta.tutorialSeen=true;
  const r=E.newRun('warden','v7-art-compare',['herbalist','lamplighter','firepack','poisonpack','guardpack'],0);
  r.act=act;r.floor=4;r.stats.battles=5;r.gold=300;r.relics=['jadejar'];
  const battle=['battle','elite','boss'].includes(screen);
  r.current={id:'v7-art-'+screen+'-'+act,type:screen==='battle'?'fight':screen};
  if(battle){
   E.startBattle(r,screen==='boss'?[act===1?'kiln':'empress']:act===1?['bandit','sentry']:['moth','paper']);
   r.battle.hand=['cut','needle','thorns','meteor','quietferry'].map(id=>E.card(r,id));
   r.battle.energy=3;r.battle.ember=4;r.battle.block=8;r.battle.status={strength:2,regen:1};
   r.battle.enemies[0].status={poison:4,burn:2};r.battle.fx=[];
  }else{
   r.phase=screen;
   if(screen==='event')r.event='mural';
   if(screen==='shop'){E.createShop(r);r.shop.cards=['inferno','venom','quietferry'].map((id,i)=>({id,cost:60+i*15,sold:false}));}
  }
  E.UI.run=r;E.UI.render();
 },{screen,act});
 await settle(page);
 await page.waitForTimeout(650);
}
async function atlas(page){
 const mappings=await page.evaluate(async()=>{
  const host=document.createElement('div');host.id='art-mapping-check';host.style.cssText='position:fixed;left:-10000px;top:0';document.body.append(host);
  const out=[];
  for(const id of Object.keys(ES.cards))for(const up of [false,true]){
   host.innerHTML=ES.UI.cardHTML({id,up},true);
   const card=host.querySelector('.card'),value=getComputedStyle(card).getPropertyValue('--card-illustration').trim();
   out.push({id,up,name:ES.cards[id].name,mapping:value,ariaLabel:card.getAttribute('aria-label')});
  }
  host.remove();
  const paths=[...new Set(out.map(x=>x.mapping).filter(Boolean))];
  for(const value of paths){const match=value.match(/url\(["']?([^"')]+)["']?\)/);if(match){const image=new Image();image.src=match[1].startsWith('../')?match[1].slice(3):match[1];await image.decode();}}
  return out;
 });
 report.cardMappings=mappings.map(m=>({...m,mapping:m.mapping.startsWith('url("data:')?'embedded:'+crypto.createHash('sha256').update(m.mapping).digest('hex'):m.mapping}));
 assert(mappings.length===216,'Expected base and upgrade forms for 108 cards');
 assert(mappings.every(m=>m.mapping&&m.mapping!=='none'),'A card is missing its v7 illustration mapping');
 assert(new Set(mappings.filter(m=>!m.up).map(m=>m.mapping)).size===108,'Expected 108 distinct illustrations');
 for(let index=0;index<9;index++){
  await page.evaluate(index=>{
   const ids=Object.keys(ES.cards).slice(index*12,index*12+12);
   document.querySelector('#overlay').innerHTML='';
   document.querySelector('#app').innerHTML='<main class="v7-art-atlas" style="height:100vh;padding:12px;display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(2,1fr);gap:10px;background:#0a1718">'+ids.map(id=>ES.UI.cardHTML({id},true)).join('')+'</main>';
   for(const card of document.querySelectorAll('.v7-art-atlas .card'))card.style.cssText='width:100%;height:100%;min-width:0;transform:none;';
  },index);
  await shot(page,'atlas-'+String(index+1).padStart(2,'0'));
 }
}
async function main(){
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files']});
 for(const viewport of [{width:844,height:390},{width:667,height:375}]){
  const context=await browser.newContext({viewport,deviceScaleFactor:1,reducedMotion:'reduce',locale:'zh-CN'});
  const page=await context.newPage();
  page.on('pageerror',e=>report.errors.push(String(e)));
  page.on('request',r=>{if(/^https?:/.test(r.url()))report.externalRequests.push(r.url());});
  page.on('requestfailed',r=>{const error=r.failure()?.errorText;if(r.url().startsWith('blob:')&&error==='net::ERR_ABORTED')report.ignoredInternalBlobAborts.push(error);else report.failedResources.push({url:r.url().startsWith('data:')?'data URI':r.url(),error});});
  await page.goto('file://'+path.join(root,entry));await page.waitForFunction(()=>window.ES?.UI);
  await page.evaluate(()=>{ES.UI.meta.tutorialSeen=true;ES.UI.meta.history=[{char:'warden',result:'won',archetype:'铁誓',difficulty:0,when:1797336000000,act:2,floor:12,time:996,seed:'271828'},{char:'herbalist',result:'lost',archetype:'幽毒',difficulty:1,when:1797249600000,act:2,floor:8,time:872,seed:'314159'}];});
  await shot(page,'menu');
  await page.locator('[data-action="achievements"]').click();await shot(page,'achievements');
  await page.evaluate(()=>ES.UI.menu());await page.locator('[data-action="history"]').click();await shot(page,'history');
  await page.evaluate(()=>ES.UI.menu());await page.locator('[data-action="select"]').first().click();await shot(page,'select');
  await page.locator('[data-action="character:lamplighter"]').click();await shot(page,'select-lamplighter');
  for(const act of [1,2])for(const screen of ['map','battle','elite','boss','shop','event','rest']){await stage(page,screen,act);await shot(page,screen+(act===2?'-act2':''));}
  await stage(page,'battle',1);
  await page.locator('[data-action="pause"]').click();await page.locator('#overlay [data-action="glossary"]').click();await shot(page,'codex');
  assert(await page.locator('.glossary-entry').count()===77,'Expected 77 codex entries');
  await page.locator('[data-action="close"]').click();
  if(phase!=='before'&&viewport.width===844)await atlas(page);
  await context.close();
  console.log('Captured '+phase+' '+viewport.width+'x'+viewport.height);
 }
 assert(!report.errors.length,'Page errors: '+report.errors.join('; '));
 assert(!report.externalRequests.length,'Unexpected external requests');
 assert(!report.failedResources.length,'Failed resource requests: '+JSON.stringify(report.failedResources));
 report.pass=true;
}
(async()=>{try{await main();}catch(error){report.pass=false;report.failure=String(error.stack||error);console.error(error);process.exitCode=1;}finally{checkpoint();if(browser)await browser.close();}})();
