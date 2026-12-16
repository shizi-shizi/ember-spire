'use strict';
// Layout checks also cover definitions outside the five-card review seed.
const fs=require('node:fs'), crypto=require('node:crypto'), {pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');
const {stage,measure}=require('./v9-art.cjs');
const file=process.argv[2]||'index.html', single=file!=='index.html';
const digest=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const report={file,sha256:digest(file),css:digest('css/style.css'),browser:null,checks:[],errors:[],requests:[],pass:false};
const fail=x=>report.errors.push(x);
const expect=(ok,msg)=>{if(!ok)fail(msg)};
const path='shots/v9-art/review/';
fs.mkdirSync(path,{recursive:true});
async function auditCards(){
 const E=ES, hand=document.querySelector('.hand'), batch=[], failures=[],urls=new Set();
 for(const id of Object.keys(E.cards))for(const up of [false,true]){
  const card={id,up,uid:id+up};
  batch.push(card,{...card,temper:E.temperOptions[E.cards[id].arch][0].id});
 }
 // Measure in the actual five-card fan, including the longest tempered names.
 const key=(c,s)=>c.id+(c.up?'+':'')+(c.temper?'*':'')+' '+s;
 let clippedRules=0;
 for(let i=0;i<batch.length;i+=5){
  const row=batch.slice(i,i+5);
  hand.innerHTML=row.concat(batch.slice(0,5-row.length)).map(c=>E.UI.cardHTML(c,false)).join('');
  for(let j=0;j<row.length;j++){
   const c=row[j],e=hand.children[j],title=e.querySelector('.card-head span'),art=e.querySelector('.card-art'),foot=e.querySelector('.card-foot'),p=e.querySelector('p');
   const src=getComputedStyle(art).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
   if(!src)failures.push(key(c,'no art'));else urls.add(src);
   if(title.scrollWidth>title.clientWidth+1||title.scrollHeight>title.clientHeight+1)failures.push(key(c,'title'));
   if(p.offsetTop+p.offsetHeight>foot.offsetTop+1||foot.scrollWidth>foot.clientWidth+1)failures.push(key(c,'footer'));
   if(p.scrollHeight>p.clientHeight+1)clippedRules++;
   if(!e.getAttribute('aria-label').includes(E.cardText(c)))failures.push(key(c,'aria'));
   if(art.querySelector('small').offsetTop<e.querySelector('.card-head').offsetHeight)failures.push(key(c,'ribbon'));
  }
 }
 await Promise.all([...urls].map(async url=>{const i=new Image();i.src=url;await i.decode()}));
 return {regularAndUpgraded:batch.length/2,withTemper:batch.length/2,decodedUnique:urls.size,shortenedRules:clippedRules,failures};
}
function auditEvents(){
 const r=ES.UI.run, choices=[],unreachable=[];
 for(const event of ES.events){
  r.event=event.id;ES.UI.render();
  const pane=document.querySelector('.node-scroll').getBoundingClientRect();
  const buttons=document.querySelectorAll('[data-action^="event:"]');
  if(buttons.length!==event.choices.length)unreachable.push(event.id+' missing choice');
  for(const btn of [...buttons,document.querySelector('[data-action="leave"]')]){
   const {x,y,width,height}=btn.getBoundingClientRect();
   if(ES.boonEvent(r)&&btn.dataset.action!=='leave'&&(y<pane.top-1||y+height>pane.bottom+1))
    unreachable.push(event.id+' clipped '+btn.dataset.action);
   if(!btn.contains(document.elementFromPoint(x+width/2,y+height/2)))unreachable.push(event.id+' '+btn.dataset.action);
  }
  choices.push(event.choices.length);
 }
 return {events:choices.length,choices:choices.reduce((x,y)=>x+y,0),unreachable};
}
function auditGlossary(){
 const list=document.querySelector('.glossary-list'), buttons=Array.from(list.children);
 const stamps=buttons.filter(e=>e.dataset.glossary.startsWith('relic:')).map(e=>getComputedStyle(e).getPropertyValue('--stamp')).filter(Boolean);
 return {entries:buttons.length,stamps:new Set(stamps).size,overflow:buttons.filter(e=>e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth+1).map(e=>e.dataset.glossary)};
}
async function review(page,width,height){
 const size=width+'x'+height;
 await page.setViewportSize({width,height});
 const data={size,targets:{}};report.checks.push(data);
 const go=async name=>{await page.evaluate(stage,{name,seed:'v9-art'});await page.evaluate(async()=>{await document.fonts.ready;await new Promise(requestAnimationFrame)})};
 const shot=async name=>{
  if(single)return;
  await page.evaluate(()=>document.querySelector('#toast').classList.remove('visible'));
  await page.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()))});
  await page.screenshot({path:path+name+'-'+size+'.png',animations:'disabled'});
 };
 for(const name of ['map','shop','rest','temper','reward','codex','event','chest','hand']){
  await go(name);
  if(name==='hand')await page.waitForTimeout(540);
  const m=await page.evaluate(measure);
  data.targets[name]={clipped:m.clipped,scroll:m.scroll};
  expect(m.doc===width&&!m.clipped.length,[size,name,m.clipped]);
  if(width===1440||name==='chest')await shot(name);
  if(name==='codex'){
   const g=data.codex=await page.evaluate(auditGlossary);
   expect(!g.overflow.length&&g.stamps===49&&g.entries===114,[size,g]);
   await page.evaluate(()=>{document.querySelector('.glossary-list').scrollTop=1e6});
   await shot('last-relics');
   await page.locator('.glossary-list>button:last-child').click();
   expect(await page.locator('.modal>.glossary-entry').count()===1,[size,'last entry']);
  }
  if(name==='event'){
   const v=data.events=await page.evaluate(auditEvents);
   expect(v.events===31&&v.choices===69&&!v.unreachable.length,[size,v]);
   if(width===667)for(const id of ['kilnVow','loomVow']){
    await page.evaluate(id=>{
     const r=ES.UI.run;
     r.event=id;r.act=ES.boonEvents.find(e=>e.id===id).act;ES.UI.render();
    },id);
    await shot(id);
   }
  }
  if(name==='hand'){
   expect(m.cards.length===5&&m.cards.every(([x,y,w,h])=>x>=0&&y>=0&&x+w<=width&&y+h<=height),[size,'fan',m.cards]);
   const c=data.cards=await page.evaluate(auditCards);
   expect(c.regularAndUpgraded===252&&!c.failures.length,[size,c.failures.slice(0,12)]);
   await go('hand');
   await page.evaluate(()=>{
    const r=ES.UI.run;
    ES.startBattle(r,['bandit','sentry','wisp']);
    r.battle.enemies.forEach((e,i)=>e.intent=[{kind:'charge',n:12},{kind:'debuff',n:2,status:'burn'},{kind:'attack',n:4,hits:2}][i]);
    r.relics=Object.keys(ES.relics).slice(0,12); ES.UI.render();
   });
   await page.waitForTimeout(540);
   const row=data.intentBounds=await page.evaluate(()=>Array.from(document.querySelectorAll('.intent'),e=>{
    const {left,right,top,bottom}=e.getBoundingClientRect();
    return [left,right,top,bottom,e.contains(document.elementFromPoint((left+right)/2,(top+bottom)/2))];
   }));
   expect(row.length===3&&row.every(([l,r,t,b,hit],i)=>hit&&l>=0&&r<=width&&(!i||row[i-1][1]<l)),[size,'intent overlap',row]);
   await shot('intents');
   await go('hand');
   await page.evaluate(()=>{
    const r=ES.UI.run;
    r.battle.hand=['parry','needle','cut','meteor','quietferry'].map((id,i)=>{
     if(i<2)id=Object.keys(ES.cards).sort((x,y)=>ES.cards[y].name.length-ES.cards[x].name.length)[i];
     return {...ES.card(r,id),up:true,temper:ES.temperOptions[ES.cards[id].arch][0].id};
    });ES.UI.render();
   });
   await page.waitForTimeout(540);
   await shot('tempered-hand');
   await page.locator('.hand .card-head').first().click();
   await page.locator('.hand .card-head').first().click();
   expect(await page.locator('.modal .card-inspection').count()===1,[size,'inspect']);
   await shot('inspection');
   await page.locator('.card-inspection section .keyword').first().click();
   expect(await page.locator('.modal>.glossary-entry').count()===1,[size,'keyword']);
  }
 }
 console.log(size,'checked',report.errors.length);
}
(async()=>{
 const b=await chromium.launch();report.browser=b.version();
 try{
  const ctx=await b.newContext({locale:'zh-CN',hasTouch:true,reducedMotion:'reduce'});
  await ctx.route(/^https?:/,r=>{report.requests.push(r.request().url());return r.abort()});
  await ctx.addInitScript(()=>localStorage.setItem('emberspire.settings',JSON.stringify({autoFullscreen:false,muted:true})));
  const p=await ctx.newPage();p.setDefaultTimeout(5000);
  p.on('pageerror',e=>fail(e.message));
  await p.goto(pathToFileURL(file).href);await p.waitForFunction(()=>window.ES?.UI);
  for(const [w,h] of [[667,375],[844,390],[1440,900]])await review(p,w,h);
  report.pass=!report.requests.length&&!report.errors.length;
  if(!report.pass)throw Error(JSON.stringify(report.errors).slice(0,1200));
 }finally{await b.close()}
})().catch(e=>{fail(e.message);console.error(e);process.exitCode=1}).finally(()=>fs.writeFileSync('reports/v9-art-check-'+(single?'single':'folder')+'.json',JSON.stringify(report,null,2)+'\n'));
