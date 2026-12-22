'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {stage}=require('./v17-art-shots.cjs');
const tag=process.env.V18_SHOT_TAG||'initial';
const targets=process.argv.slice(2);if(!targets.length)targets.push('index.html','dist/ember-spire-single.html');
const dest='reports/v18-integration-presentation-'+tag+'.json';
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const report={created:new Date().toISOString(),test:'v18 offline presentation geometry',method:'Fixed-size offline contexts; DOM bounds, actual overflow clipping ancestors and pointer hit tests; PNGs recorded without viewing.',beforePaths:['shots/v17-integration/integration/menu-667.png','shots/v17-integration/integration/combat-667.png','shots/v17-integration/integration/hand-667.png','shots/v17-integration/integration/menu-844.png','shots/v17-integration/integration/combat-844.png','shots/v17-integration/integration/hand-844.png','shots/v17-integration/integration/menu-1440.png','shots/v17-integration/integration/combat-1440.png','shots/v17-integration/integration/hand-1440.png'],inputs:Object.fromEntries([...targets,'css/style.css','js/ui.js','js/fx.js'].map(f=>[f,hash(f)])),shots:[],errors:[],external:[],failed:[],pass:false};
const save=()=>fs.writeFileSync(dest,JSON.stringify(report,null,2)+'\n');
function geometry(){
 const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
 const describe=e=>e?.tagName.toLowerCase()+(e?.id?'#'+e.id:'')+(typeof e?.className==='string'?'.'+e.className.trim().split(/\s+/).join('.'):'');
 const modal=document.querySelector('.modal-backdrop');
 const selectors='.menu-actions button,.topbar button,.interlude>button,.hand .card,.combat-actions button,.status-row .status-icon,.intent,.shop-items article>button,.shop-relics .choice,.node-footer button,.reward-choice>button,.settings-actions button,.map-node.reachable,.node-options>.choice,.result button';
 const items=[...document.querySelectorAll(selectors)].filter(e=>{const r=rect(e),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility==='visible'&&s.display!=='none'&&!e.closest('[inert]')&&(!modal||modal.contains(e));});
 const outside=[],hits=[],clipped=[],textClipped=[];
 const clipModes=new Set(['hidden','clip','auto','scroll']);
 for(const e of items){
  const r=rect(e),key=describe(e),entry={key,text:e.textContent.trim().slice(0,100),rect:r};
  if(r.x< -1||r.y< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)outside.push(entry);
  const fractions=e.matches('.intent')?[.15,.5,.85]:[.5];
  for(const fraction of fractions)for(const vertical of (e.matches('.intent')?[.2,.5,.8]:[.5])){
   const x=r.x+r.width*fraction,y=r.y+r.height*vertical,hit=document.elementFromPoint(x,y);
   if(!hit||!e.contains(hit))hits.push({...entry,fraction,vertical,hit:describe(hit)});
  }
  for(let a=e.parentElement;a&&a!==document.documentElement;a=a.parentElement){
   const s=getComputedStyle(a);if(s.display==='contents')continue;const ar=a.getBoundingClientRect(),left=ar.left+a.clientLeft,top=ar.top+a.clientTop;
   const right=left+a.clientWidth,bottom=top+a.clientHeight;
   const badX=clipModes.has(s.overflowX)&&(r.x<left-1||r.right>right+1),badY=clipModes.has(s.overflowY)&&(r.y<top-1||r.bottom>bottom+1);
   if(badX||badY)clipped.push({...entry,ancestor:describe(a),overflow:[s.overflowX,s.overflowY],clip:{left,top,right,bottom}});
  }
  if(e.matches('.intent')&&(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2))textClipped.push({...entry,scroll:[e.scrollWidth,e.scrollHeight],client:[e.clientWidth,e.clientHeight]});
 }
 const overflow=[];
 if(document.documentElement.scrollWidth>innerWidth+1||document.documentElement.scrollHeight>innerHeight+1)overflow.push({element:'html',width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,viewport:[innerWidth,innerHeight]});
 const intents=[...document.querySelectorAll('.intent')].map(e=>({text:e.textContent.trim(),rect:rect(e),style:{top:getComputedStyle(e).top,left:getComputedStyle(e).left,zIndex:getComputedStyle(e).zIndex}}));
 const landmarks=['.battle-caption','.topbar','.battlefield','.hero','.enemy-line','.hand','.combat-actions'].map(sel=>{const e=document.querySelector(sel);return e?{selector:sel,rect:rect(e),zIndex:getComputedStyle(e).zIndex}:null;}).filter(Boolean);
 return {checked:items.length,viewport:{width:innerWidth,height:innerHeight},outside,hits,clipped,textClipped,overflow,intents,landmarks};
}
(async()=>{
 let browser;try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});report.browser=browser.version();
  for(const target of targets)for(const [width,height] of [[667,375],[844,390],[1440,900]]){
   const edition=target.startsWith('dist/')?'single':'folder';
   const context=await browser.newContext({viewport:{width,height},offline:true,deviceScaleFactor:1,hasTouch:true});
   const page=await context.newPage(),label=edition+'-'+width;
   page.on('pageerror',e=>report.errors.push({label,error:String(e)}));
   page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push({label,url:r.url()});});
   page.on('requestfailed',r=>report.failed.push({label,url:r.url(),error:r.failure()?.errorText}));
   await page.addInitScript(()=>{
    localStorage.clear();localStorage.setItem('emberspire.settings',JSON.stringify({autoFullscreen:false,muted:true}));
   });
   await page.goto(pathToFileURL(path.resolve(target)).href);
   await page.waitForFunction(()=>window.ES?.UI&&ES.fx);
   const capture=async name=>{
    await page.waitForTimeout(450);
    if(!['victory','defeat'].includes(name))await page.waitForFunction(()=>!document.querySelector('#toast.visible'),null,{timeout:18000});
    await page.evaluate(async()=>{
     const images=[...document.images];for(const e of document.querySelectorAll('main.scene,.card-art,.node-illustration,.map-note')){
      for(const [,src] of getComputedStyle(e).backgroundImage.matchAll(/url\("([^"]+)"\)/g)){const image=new Image();image.src=src;images.push(image);}
     }
     await Promise.all(images.map(i=>{i.loading='eager';return i.decode();}));
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    });
    const layout=await page.evaluate(geometry);
    const file='shots/v18-integration/'+tag+'/'+edition+'/'+name+'-'+width+'.png';
    fs.mkdirSync(path.dirname(file),{recursive:true});
    await page.screenshot({path:file,animations:'disabled'});
    report.shots.push({file,target,name,viewport:{width,height},bytes:fs.statSync(file).size,sha256:hash(file),layout});
    save();
   };
   await capture('menu');
   await page.evaluate(()=>{
    const E=ES;E.UI.meta.tutorialSeen=true;
    const r=E.newRun('warden',909090,[],0);r.tutorial={active:false};r.current={id:'v18-presentation',type:'fight'};
    E.startBattle(r,['bat','sentry']);r.battle.fx=[];E.UI.run=r;E.UI.render();
   });
   await capture('combat');
   for(const name of ['hand','hand2','v18-hand','elite','boss','boss2','trio','map','map2','event','shop','reward','victory','defeat']){
    if(name==='elite'){await page.evaluate(()=>{const E=ES,r=E.newRun('warden',909091,[],0);r.act=2;r.map=E.generateMap(r);r.tutorial={active:false};r.relics=['fuelgasket','ashpendulum'];r.current={id:'v18-elite-audit',type:'elite'};E.startBattle(r,['embermarshal']);E.UI.run=r;E.UI.render();});}else{await page.evaluate(stage,{name:name==='v18-hand'?'hand':name,seed:909090});if(name==='v18-hand')await page.evaluate(()=>{const E=ES,r=E.UI.run;r.battle.hand=['kilnreturn','pulsecoda','venomlatch','greenrefrain','wickcircuit'].map(id=>E.card(r,id));E.UI.render();});}await capture(name);
   }
   await context.close();
  }
  report.pass=!report.errors.length&&!report.external.length&&!report.failed.length&&report.shots.every(s=>['outside','hits','clipped','textClipped','overflow'].every(k=>s.layout[k].length===0));
  save();if(!report.pass)process.exitCode=1;
 }catch(e){report.failure=String(e.stack||e);save();process.exitCode=1;console.error(e);}
 finally{if(browser)await browser.close();console.log(JSON.stringify({report:dest,pass:report.pass,shots:report.shots.length,problems:report.shots.filter(s=>['outside','hits','clipped','textClipped','overflow'].some(k=>s.layout[k].length)).map(s=>({file:s.file,counts:Object.fromEntries(['outside','hits','clipped','textClipped','overflow'].map(k=>[k,s.layout[k].length]))}))}));}
})();
