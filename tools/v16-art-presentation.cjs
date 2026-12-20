'use strict';
// Computed styles and geometry only: no image is returned to model context.
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');
const {stage}=require('./v16-art-shots.cjs');
const edition=process.argv[2]||'after',input=process.argv[3]||'index.html';
const output=process.env.ART_PRESENTATION_REPORT||'reports/v16-art-presentation-'+edition+'.json';
const report={created:new Date().toISOString(),edition,input,method:'Offline Chromium computed styles, hand geometry across all base/upgraded cards at three landscape sizes, and modal hit/scroll checks. Reduced motion stabilizes geometry; performance is measured separately with motion enabled.',imageInputsUsed:false,visualReview:'Pending supervisor integration; numerical evidence is not a visual-quality claim.',scenes:[],cards:[],modals:[],inspections:[],errors:[],external:[],failed:[]};
const save=()=>fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
async function computed(page){return page.evaluate(()=>{
 const rows=[];
 const selectors=[['.scene','::before'],['.scene','::after'],['.battlefield','::before'],['.battlefield','::after'],['.combatant .portrait','::before'],['.hero .portrait>img'],['.enemy .portrait>img'],['.battle-relics'],['.map-note'],['.node-illustration','::before'],['.journey-hero'],['.hand .card-head span'],['.hand .card p'],['.hand .card-foot'],['.modal-backdrop'],['.modal header']];
 for(const [selector,pseudo] of selectors)for(const el of document.querySelectorAll(selector)){
  const s=getComputedStyle(el,pseudo),r=el.getBoundingClientRect();
  rows.push({selector,pseudo:pseudo||null,rect:[r.x,r.y,r.width,r.height].map(v=>+v.toFixed(2)),display:s.display,filter:s.filter,backdrop:s.backdropFilter,blend:s.mixBlendMode,fontSize:s.fontSize,lineHeight:s.lineHeight,z:s.zIndex,opacity:s.opacity,background:s.backgroundImage});
 }
 return rows;
})}
async function cards(page,width,height){
 await page.setViewportSize({width,height});await page.evaluate(stage,{name:'hand',seed:909090});
 return page.evaluate(()=>{
  const faces=Object.keys(ES.cards).flatMap(id=>[false,true].map(up=>({id,up}))),rows=[];
  for(let i=0;i<faces.length;i+=5){
   ES.UI.run.battle.hand=faces.slice(i,i+5).map(c=>({...ES.card(ES.UI.run,c.id),up:c.up}));ES.UI.render();
   for(const card of document.querySelectorAll('.hand .card')){
    const title=card.querySelector('.card-head span'),p=card.querySelector('p'),foot=card.querySelector('.card-foot');
    const extent=el=>{const r=el.getBoundingClientRect();return [+r.width.toFixed(2),+r.height.toFixed(2),el.scrollWidth,el.scrollHeight,el.clientWidth,el.clientHeight]};
    rows.push({id:card.dataset.cardId,up:card.classList.contains('upgraded'),title:title.textContent,nameFont:getComputedStyle(title).fontSize,rulesFont:getComputedStyle(p).fontSize,footFont:getComputedStyle(foot).fontSize,titleSize:extent(title),rulesSize:extent(p),footSize:extent(foot),titleClipped:title.scrollWidth>title.clientWidth+1,footClipped:foot.scrollWidth>foot.clientWidth+1,rulesClamped:p.scrollHeight>p.clientHeight+2,accessibleCopy:card.getAttribute('aria-label')?.includes(ES.getCard({id:card.dataset.cardId,up:card.classList.contains('upgraded')}).name)});
   }
  }
  return {width:innerWidth,height:innerHeight,forms:rows.length,titleClipped:rows.filter(r=>r.titleClipped),footClipped:rows.filter(r=>r.footClipped),rulesClamped:rows.filter(r=>r.rulesClamped),accessible:rows.every(r=>r.accessibleCopy),rows};
 });
}
(async()=>{
 let browser;save();
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,offline:true,reducedMotion:'reduce'});
  page.on('pageerror',e=>report.errors.push(String(e)));page.on('requestfailed',r=>report.failed.push({url:r.url(),error:r.failure()}));
  await page.route(/^https?:/i,r=>{report.external.push(r.request().url());return r.abort()});
  await page.addInitScript(()=>{localStorage.setItem('emberspire.settings',JSON.stringify({muted:true,autoFullscreen:false}));localStorage.setItem('emberspire.meta',JSON.stringify({tutorialSeen:true}))});
  await page.goto(pathToFileURL(path.resolve(input)).href);await page.waitForFunction(()=>window.ES?.UI);
  for(const name of ['hand','boss','boss2','map','map2','event','event2','shop','reward','victory','defeat']){
   await page.evaluate(stage,{name,seed:909090});report.scenes.push({name,nodes:await computed(page)});save();
  }
  await page.evaluate(stage,{name:'hand',seed:909090});
  for(const tier of ['full','balanced','economy']){
   await page.evaluate(t=>document.documentElement.dataset.emberQuality=t,tier);
   report.scenes.push({name:'static-art-quality-'+tier,nodes:await computed(page)});save();
  }
  for(const [width,height] of [[667,375],[844,390],[1440,900]]){
   report.cards.push(await cards(page,width,height));save();
   await page.evaluate(()=>ES.UI.action('glossary'));
   const modal=await page.evaluate(()=>{const el=document.querySelector('.modal'),close=el.querySelector('[data-action="close"]'),r=close.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {present:!!el,closeReachable:close.contains(hit),overflowX:el.scrollWidth-el.clientWidth,bodyScrollable:el.scrollHeight>=el.clientHeight}});
   report.modals.push({width,height,...modal,nodes:await computed(page)});await page.evaluate(()=>ES.UI.action('close'));save();
   const inspection=await page.evaluate(()=>{
    const forms=Object.keys(ES.cards).flatMap(id=>[false,true].map(up=>({id,up}))),rows=[];
    for(const c of forms){
     const run=ES.UI.run;run.battle.hand=[{...ES.card(run,c.id),up:c.up}];ES.UI.render();
     document.querySelector('.hand [data-card]').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));
     const section=document.querySelector('.card-inspection>section');
     const copy=section?.querySelector('h3+p'),expected=ES.cardText(c);
     rows.push({id:c.id,up:c.up,fullCopy:copy?.textContent===expected,noClamp:copy&&['none',''].includes(getComputedStyle(copy).webkitLineClamp),overflowX:section?section.scrollWidth-section.clientWidth:null,scrollable:!!document.querySelector('.modal')});
     ES.UI.action('close');
    }
    return {width:innerWidth,height:innerHeight,forms:rows.length,pass:rows.every(r=>r.fullCopy&&r.noClamp&&r.overflowX<=2&&r.scrollable),failures:rows.filter(r=>!r.fullCopy||!r.noClamp||r.overflowX>2||!r.scrollable)};
   });report.inspections.push(inspection);save();
  }
  report.pass=report.cards.every(c=>c.forms===310&&c.accessible&&c.titleClipped.length===0&&c.footClipped.length===0)&&report.modals.every(m=>m.present&&m.closeReachable&&m.overflowX<=2)&&report.inspections.every(i=>i.forms===310&&i.pass)&&!report.errors.length&&!report.external.length&&!report.failed.length;
 }catch(e){report.error=String(e.stack||e);report.pass=false;process.exitCode=1}
 finally{if(browser)await browser.close();report.completed=new Date().toISOString();save();console.log(JSON.stringify({pass:report.pass,cards:report.cards.map(c=>({width:c.width,forms:c.forms,titlesClipped:c.titleClipped.length,feetClipped:c.footClipped.length,rulesClamped:c.rulesClamped.length})),modals:report.modals.map(({nodes,...m})=>m),error:report.error||null}));if(!report.pass)process.exitCode=1}
})();
