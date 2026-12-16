'use strict';
/* Screenshot comparison isolates packaging: packed and --unpacked builds of the SAME
 * sources. Ambient canvas is hidden in both; deterministic WAAPI/timer seeking
 * captures transient effects at the same local effect time despite VM load.
 * Run after build.py and build.py --unpacked --output tools/v7-perf-artifacts/unpacked.html.
 */
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {fingerprint,inputs,writeReport}=require('./v7-perf-io.cjs');
const root=path.resolve(__dirname,'..'),shots=path.join(root,'shots/v7-perf/package');
const editions=[['unpacked',path.resolve(process.argv[2]||path.join(root,'tools/v7-perf-artifacts/unpacked.html'))],['packed',path.resolve(process.argv[3]||path.join(root,'dist/ember-spire-single.html'))]];
const report={created:new Date().toISOString(),method:'Same-source --unpacked versus packed; file://; DecompressionStream explicitly unavailable; constant random=0.5; ambient particles hidden in both (resource pixels/source fidelity are the subject); governor suspended by document.hidden override after high-tier recovery; all pre-existing animations finished or paused at time 0; transient WAAPI and timers seek to same local effect time. Ambient-visible screenshots are separate. Packed/unpacked pixels must match or have mean channel error <=0.1/255 for transient portrait rasterization.',cases:[],errors:[],external:[],failed:[],pass:false};
function assert(value,message){if(!value)throw Error(message);}
async function stage(page){await page.evaluate(()=>{const E=ES,r=E.newRun('lamplighter',123321,[],0);r.current={id:'package-proof',type:'fight'};r.tutorial={active:false};E.startBattle(r,['bandit','sentry']);r.battle.enemies.forEach(e=>e.hp=e.maxHp=500);E.UI.meta.tutorialSeen=true;E.UI.run=r;E.UI.render();});await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));await page.waitForTimeout(1200);}
async function freeze(page){await page.evaluate(()=>{if(ES.fx._qualitySample)for(let i=0;i<1026;i++)ES.fx._qualitySample(16);Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});if(window.tsParticles)for(const c of (tsParticles.items || (typeof tsParticles.dom==='function' ? tsParticles.dom() : [])))c.pause();for(const a of document.getAnimations()){const timing=a.effect?.getComputedTiming();try{if(timing?.iterations===Infinity){a.pause();a.currentTime=0;}else a.finish();}catch{a.pause();a.currentTime=0;}}});}
async function effect(page,kind,time){return page.evaluate(({kind,time})=>{
  // Run only effects' timer jobs whose local deadlines precede the evidence time.
  const timeout=window.setTimeout,clear=window.clearTimeout,animate=Element.prototype.animate;
  const jobs=[];let now=0,serial=0;const cancelled=new Set();
  window.setTimeout=(fn,delay=0,...args)=>{const id=++serial;jobs.push({id,at:now+Number(delay||0),fn:()=>typeof fn==='function'?fn(...args):null});return id;};
  window.clearTimeout=id=>cancelled.add(id);
  Element.prototype.animate=function(frames,options){const a=animate.call(this,frames,options);a.pause();const timing=a.effect?.getComputedTiming();a.currentTime=timing?.iterations===Infinity?0:Math.max(0,time-now);return a;};
  try{
    const E=ES,r=E.UI.run,e=r.battle.enemies[0];
    if(kind==='slash'){E.hitEnemy(r,e,42,true);}
    else if(kind==='burn'){E.applyStatus(r,e,'burn',3);}
    else if(kind==='ultimate'){r.battle.ember=6;if(!E.ultimate(r))throw Error('ultimate rejected');}
    else if(kind==='death'){e.hp=5;E.hitEnemy(r,e,12,true);}
    E.UI.render();
    while(true){jobs.sort((a,b)=>a.at-b.at);const job=jobs.shift();if(!job||job.at>time)break;if(cancelled.has(job.id))continue;now=job.at;job.fn();}
    for(const a of document.getAnimations()){if(a.playState==='paused')continue;try{const timing=a.effect?.getComputedTiming();a.pause();a.currentTime=timing?.iterations===Infinity?0:Math.min(time,Number(timing?.endTime)||time);}catch{}}
    document.querySelector('.battlefield')?.classList.remove('hit-stop');
    // The HP ghost drains via a scheduled rAF; fix it to the eventual width.
    document.querySelectorAll('.hp-ghost').forEach(g=>g.remove());
    return {kind,time,nodes:[...document.querySelectorAll('[data-fx]')].map(n=>n.dataset.fx),metrics:{...E.fx.metrics}};
  }finally{window.setTimeout=timeout;window.clearTimeout=clear;Element.prototype.animate=animate;}
},{kind,time});}
module.exports={stage,freeze,effect};
if(require.main===module)(async()=>{fs.mkdirSync(shots,{recursive:true});report.inputs=inputs([...editions.map(([,file])=>file),'tools/v7-perf-package-proof.cjs']);let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [width,height]of [[844,390],[667,375]])for(const [edition,file]of editions){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
  await context.addInitScript(()=>{Math.random=()=>0.5;window.DecompressionStream=undefined;});
  const page=await context.newPage();page.on('pageerror',e=>report.errors.push({edition,error:String(e)}));page.on('request',r=>{if(/^https?:/.test(r.url()))report.external.push(r.url());});page.on('requestfailed',r=>report.failed.push({url:r.url(),failure:r.failure()}));
  await page.goto('file://'+file);await page.waitForFunction(()=>window.ES?.UI);await page.addStyleTag({content:'#ember-particles,#native-embers{visibility:hidden!important}'});
  const info=await page.evaluate(()=>({libraries:{gsap:!!window.gsap,tsParticles:!!window.tsParticles,Tone:!!window.Tone},decompressionStream:typeof DecompressionStream,package:window.__PACKAGE_METRICS__||null}));
  assert(Object.values(info.libraries).every(Boolean),edition+' vendor load');assert(info.decompressionStream==='undefined','fallback scenario');
  if(edition==='packed')assert(info.package?.format==='lossless-deflate-base85','packed loader metrics');
  for(const kind of ['menu','battle','slash','burn','ultimate','death']){
   // Reload each effect: deterministic timer seeking discards future cleanup
   // jobs, so reusing that document would retain the preceding effect's nodes.
   if(kind!=='menu'){await page.goto('file://'+file,{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.ES?.UI);await page.addStyleTag({content:'#ember-particles,#native-embers{visibility:hidden!important}'});}
   if(kind!=='menu')await stage(page);else{await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));await page.waitForTimeout(500);}
   await freeze(page);let fx=null;if(!['menu','battle'].includes(kind))fx=await effect(page,kind,{slash:125,burn:190,ultimate:250,death:240}[kind]);
   const name=`${edition}-${width}x${height}-${kind}.png`;await page.screenshot({path:path.join(shots,name),animations:'allow'});
   const images=await page.evaluate(()=>[...document.images].map(i=>({src:i.src.slice(0,64),loaded:i.complete&&i.naturalWidth>0,width:i.naturalWidth,height:i.naturalHeight})));
   assert(images.every(i=>i.loaded),edition+' decoded images '+kind);report.cases.push({edition,viewport:`${width}x${height}`,kind,screenshot:'shots/v7-perf/package/'+name,screenshotFile:fingerprint(path.join(shots,name)),info,fx,images});
   writeReport('reports/v7-perf-package-proof.json',report);
  }
  await context.close();
 }
 const result=cp.spawnSync('python3',['-c',`
from PIL import Image,ImageChops,ImageStat,ImageDraw
import json,pathlib
p=pathlib.Path(${JSON.stringify(shots)})
rows=[];tiles=[]
for size in ['844x390','667x375']:
 for kind in ['menu','battle','slash','burn','ultimate','death']:
  a=Image.open(p/('unpacked-'+size+'-'+kind+'.png')).convert('RGB');b=Image.open(p/('packed-'+size+'-'+kind+'.png')).convert('RGB')
  diff=ImageChops.difference(a,b);st=ImageStat.Stat(diff);ext=diff.getextrema();bbox=diff.getbbox()
  rows.append({'viewport':size,'kind':kind,'pixelIdentical':bbox is None,'meanAbsoluteChannelError':sum(st.mean)/3,'maxChannelError':max(v[1] for v in ext),'changedBounds':bbox})
  if kind in ['menu','battle']:
   tile=Image.new('RGB',(844*2,415),'#111716');tile.paste(a,(0,25));tile.paste(b,(844,25));ImageDraw.Draw(tile).text((8,6),size+' '+kind+' | unpacked / packed',fill='white');tiles.append(tile)
canvas=Image.new('RGB',(1688,415*len(tiles)),'#111716')
for i,t in enumerate(tiles):canvas.paste(t,(0,415*i))
canvas.save(p/'comparison.png');print(json.dumps(rows))
`],{encoding:'utf8'});assert(result.status===0,result.stderr);report.pixelComparisons=JSON.parse(result.stdout);
 report.inputsUnchanged=JSON.stringify(report.inputs)===JSON.stringify(inputs(report.inputs.map(x=>x.file)));
 report.pass=report.inputsUnchanged&&report.cases.length===24&&report.errors.length===0&&report.external.length===0&&report.failed.length===0&&report.pixelComparisons.length===12&&report.pixelComparisons.every(c=>c.pixelIdentical||c.meanAbsoluteChannelError<=.1);
 report.finished=new Date().toISOString();
 if(!report.pass)process.exitCode=1;
}catch(e){report.failure=String(e.stack||e);process.exitCode=1;}finally{if(browser)await browser.close();writeReport('reports/v7-perf-package-proof.json',report);console.log('Package proof',report.pass?'PASS':'FAIL',report.failure||'');}})();
