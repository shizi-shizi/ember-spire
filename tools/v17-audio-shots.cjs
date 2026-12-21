'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'../.tools/node_modules/playwright');
const root=path.resolve(__dirname,'..');
const phase=process.argv[2]==='after'?'after':'before';
const input=path.resolve(root,process.argv[3]||(phase==='before'?'index.html':'dist/ember-spire-single.html'));
const outDir=path.join(root,'shots','v17-audio',phase);
const report={test:'v17-audio-four-size-shots',phase,input:path.relative(root,input),created:new Date().toISOString(),imageInputsUsed:false,visualReview:'PENDING supervisor review; numerical audit only',shots:[],errors:[],external:[],failed:[],pass:false};
const digest=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function save(){const file=path.join(root,'reports','v17-audio-'+phase+'-shots.json');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');}
async function setup(page){
 await page.addInitScript(()=>localStorage.setItem('emberspire.settings',JSON.stringify({muted:true,volume:.64,autoFullscreen:false})));
 await page.goto(pathToFileURL(input).href);await page.waitForFunction(()=>window.ES?.UI&&ES.audio);
 await page.evaluate(()=>{const E=ES;E.UI.meta.tutorialSeen=true;const r=E.newRun('warden',917017,[],0);r.tutorial={active:false};r.current={id:'v17-audio-shot',type:'fight'};E.startBattle(r,['bat','sentry']);r.battle.hand=['cut','guard','pulsebraid','ashloop','emberpulse'].map((id,i)=>({...E.card(r,id),up:i===0}));r.battle.fx=[];E.UI.run=r;E.UI.render();});
 await page.waitForTimeout(120);
}
function layout(page){return page.evaluate(()=>{
 const selector='.topbar button,.combat-actions button,.hand .card,.intent,.status-row .status-icon,[data-action="pause"],.rotate-overlay:not([hidden])';
 const els=[...document.querySelectorAll(selector)].filter(el=>{const r=el.getBoundingClientRect();return r.width&&r.height&&!el.closest('[inert]')});
 const outside=els.filter(el=>{const r=el.getBoundingClientRect();return r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1}).length;
 const overflow=[...document.querySelectorAll('main,.combat,.hand,#overlay')].filter(el=>el.scrollWidth-el.clientWidth>2).length;
 return {checked:els.length,outside,overflow,innerWidth,innerHeight,rotationVisible:!document.querySelector('.rotate-overlay')?.hidden};
});}
(async()=>{let browser;try{
 fs.mkdirSync(outDir,{recursive:true});browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});report.browser=browser.version();
 for(const [width,height] of [[667,375],[844,390],[1440,900],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,offline:true,reducedMotion:'reduce'});
  const label=width+'x'+height;page.on('pageerror',e=>report.errors.push({label,error:String(e)}));page.on('requestfailed',r=>report.failed.push({label,url:r.url(),error:r.failure()?.errorText||'unknown'}));await page.route(/^https?:/i,r=>{report.external.push({label,url:r.request().url()});return r.abort()});
  await setup(page);
  const file=path.join(outDir,'combat-'+label+'.png');await page.screenshot({path:file,animations:'disabled'});
  report.shots.push({label,kind:'combat',file:path.relative(root,file),viewport:{width,height},bytes:fs.statSync(file).size,sha256:digest(file),layout:await layout(page)});
  if(width===390){
   const portrait=report.shots.at(-1).layout;await page.setViewportSize({width:844,height:390});await page.waitForTimeout(350);
   const resumed=path.join(outDir,'resumed-844x390.png');await page.screenshot({path:resumed,animations:'disabled'});
   report.shots.push({label:'390x844->844x390',kind:'rotation-recovery',file:path.relative(root,resumed),viewport:{width:844,height:390},bytes:fs.statSync(resumed).size,sha256:digest(resumed),portraitLayout:portrait,layout:await layout(page),recovered:await page.evaluate(()=>document.querySelector('.rotate-overlay')?.hidden&&!document.querySelector('#app')?.inert)});
  }
  await page.close();save();
 }
 report.pass=report.shots.length===5&&report.shots.every(s=>s.bytes>10000&&s.layout.outside===0&&(s.kind==='rotation-recovery'||s.label==='390x844'||s.layout.overflow===0))&&report.shots.find(s=>s.kind==='rotation-recovery')?.recovered===true&&report.errors.length===0&&report.failed.length===0&&report.external.length===0;
 if(!report.pass)throw Error('v17 audio shot audit failed');
}catch(e){report.failure=String(e.stack||e);process.exitCode=1}finally{if(browser)await browser.close();report.completed=new Date().toISOString();save();console.log(JSON.stringify({pass:report.pass,shots:report.shots.length,errors:report.errors.length,external:report.external.length,failed:report.failed.length}));}})();
