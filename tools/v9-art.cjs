'use strict';
// Run from project root. Each review uses a temporary, isolated browser context.
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),{pathToFileURL}=require('node:url'),crypto=require('node:crypto');
const mode=require.main===module?process.argv[2]||'after':'after',entry=require.main===module?process.argv[3]||'index.html':'index.html';
const check=(ok,note)=>{if(!ok)throw Error(note);};
check(['before','after','single'].includes(mode),'bad mode');
const dir='shots/v9-art/'+mode;
if(require.main===module)for(const p of ['reports',dir])fs.mkdirSync(p,{recursive:true});
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const report={mode,entry,entrySHA:sha(entry),cssSHA:sha('css/style.css'),seed:'v9-art',errors:[],network:[],screens:[]};
const save=()=>fs.writeFileSync('reports/v9-art-'+mode+'.json',JSON.stringify(report,null,2)+'\n');
function stage({name,seed}){
 const E=ES;E.UI.meta.tutorialSeen=true;
 const r=E.newRun('warden',seed,['herbalist','lamplighter','firepack','poisonpack','guardpack'],0);
 r.hp-=24;r.floor=4;r.lane=1;r.gold=234;r.relics=['jadejar','twinbell','bronzeleaf'];
 const phase=({hand:'fight',temper:'rest',upgrade:'rest',codex:'map',detail:'map',map2:'map',event2:'event',relics:'map'})[name]||name;
 if(name.endsWith('2')){r.act=2;r.map=E.generateMap(r);}
 r.map.slice(0,r.floor+1).forEach(row=>row[1].done=true);
 r.phase=phase;r.current={type:phase,id:'art-'+name};
 if(phase==='fight'){
  E.startBattle(r,['bandit','sentry']);
  r.battle.hand=['cut','needle','thorns','meteor','quietferry'].map((id,i)=>({...E.card(r,id),up:i===0||i===2}));
  r.battle.ember=4;r.battle.block=8;r.battle.status={strength:2,regen:1};
  r.battle.enemies[0].status={poison:4,burn:2};r.battle.fx=[];
 }
 if(phase==='event')r.event=name==='event'?'ferry':'emberarchive';
 if(phase==='reward')r.reward={gold:32,relic:'jadejar',cards:['needle','thorns','meteor']};
 if(phase==='shop'){
  E.createShop(r);
  r.shop.cards=['inferno','venom','quietferry'].map((id,i)=>({id,cost:60+i*15,sold:false}));
 }
 E.UI.run=r;E.UI.render();
 if(name==='temper'||name==='upgrade')E.UI.action('rest:'+name);
 if(name==='codex'||name==='detail')E.UI.action('glossary');
 if(name==='detail')document.querySelector('.glossary-entry').click();
 if(name==='relics')E.UI.action('relics');
}
function measure(){
 const all=s=>Array.from(document.querySelectorAll(s));
 const box=e=>{const {x,y,width,height}=e.getBoundingClientRect();return [x,y,width,height].map(Math.round)};
 const hit=e=>{const [x,y,w,h]=box(e);return e.contains(document.elementFromPoint(x+w/2,y+h/2))};
 const cards=all('.hand .card');
 const targets=document.querySelector('.modal')?all('.modal header button,.deck-grid>.temper-card:first-child [data-action],.glossary-list button:first-child'):all('.combat .intent,.combat .battle-relic,.combat .status-icon,.node-options button:not(.keyword),.node-footer button,.reward-choice>.outline,.reward-screen>.text-button,.combat-actions button,.map-node.reachable,.hand .card');
 return {doc:document.documentElement.scrollWidth,clipped:targets.filter(e=>!hit(e)&&!e.disabled).map(e=>e.dataset.action||e.dataset.card||e.dataset.glossary),scroll:all('.node-scroll,.shop-screen>section,.reward-screen,.modal,.glossary-list,.hand').map(e=>[e.className,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]),
 cards:cards.map(box),fonts:['.card-head','.cost','.card-art small','.card p','.keyword'].map(s=>document.querySelector(s)?getComputedStyle(document.querySelector(s)).fontSize:null),
 broken:all('img').filter(i=>!i.naturalWidth).length};
}
async function view(page,name){
 await page.evaluate(stage,{name,seed:report.seed});
 await page.evaluate(async()=>{document.querySelector('#toast').classList.remove('visible');await document.fonts.ready;await Promise.all(Array.from(document.images,i=>i.decode()));await new Promise(requestAnimationFrame)});
 await page.waitForTimeout(name==='hand'?520:115);
 const {width:w,height:h}=page.viewportSize(),id=name+'-'+w+'x'+h;
 const m=await page.evaluate(measure);
 const shot=async (base,clip)=>{
  const path=dir+'/'+base+'.png';
  const data=await page.screenshot({path:mode==='single'?undefined:path,clip,animations:'disabled'});
  if(mode==='single')check(data.equals(fs.readFileSync('shots/v9-art/after/'+base+'.png')),'single differs '+base);
 };
 await shot(id);
 if(name==='hand')await shot('close-'+id,{x:0,y:h-136,width:w,height:136});
 report.screens.push({id,...m});save();
 check(!m.broken&&m.doc<=w,'page overflow or image error '+id);
 if(m.clipped.length){console.log(id,m.clipped);check(mode==='before','unreachable control '+id)}
}
async function main(){
 const browser=await chromium.launch({headless:true});
 try{
  const ctx=await browser.newContext({reducedMotion:'reduce',locale:'zh-CN',hasTouch:true});
  await ctx.route(/^https?:/,route=>{report.network.push(route.request().url());return route.abort()});
  const page=await ctx.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('requestfailed',req=>{if(!req.url().startsWith('blob:')||req.failure().errorText!=='net::ERR_ABORTED')report.errors.push(req.url().slice(0,160))});
  await page.goto(pathToFileURL(entry).href);
  await page.waitForFunction(()=>window.ES?.UI);
  for(const [width,height] of [[844,390],[667,375]]){
   await page.setViewportSize({width,height});
   for(const name of ['map','shop','event','rest','temper','reward','codex','hand','map2','event2','upgrade','detail','relics'])await view(page,name);
  }
  check(!report.errors.length&&!report.network.length,JSON.stringify([report.errors,report.network]));
  report.pass=true;report.screenshotCount=report.screens.length+2;report.matchedAfter=mode==='single'?report.screenshotCount:undefined;console.log(mode,report.screens.length,'scenes');
 }finally{await browser.close();save()}
}
module.exports={stage,measure};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
