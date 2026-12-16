'use strict';
// Separate from FPS sampling: tracing perturbs timing and never determines FPS gates.
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {inputs,writeReport}=require('./v7-perf-io.cjs');
const args=Object.fromEntries(process.argv.slice(2).map(x=>{const [k,...v]=x.replace(/^--/,'').split('=');return[k,v.join('=')||true];}));
const reps=Number(args.reps||3),duration=Number(args.duration||2000),audioDuration=Number(args['audio-duration']||12000);
const files=args.file?[['target',args.file]]:[['v6','versions/v6.html'],['v7','index.html']];
const sizes=(args.sizes||'844x390,667x375').split(',').map(s=>{const [width,height]=s.split('x').map(Number);return{width,height};});
const kinds=(args.kinds||'idle,hit,burn,boss,audio').split(',');
const output=args.out||'reports/v7-perf-trace.json';
const median=xs=>{const a=[...xs].sort((a,b)=>a-b);return a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2;};
const round=x=>Number(x.toFixed(3));
const report={schema:1,created:new Date().toISOString(),reps,duration,audioDuration,method:{
 browser:'Chromium headless; one page; all scenes sequential; no screenshots or concurrent test browser',
 purpose:'CPU/render attribution only. Trace overhead means frame rates here are diagnostic, not before/after FPS evidence.',
 cpu:'Inclusive event durations grouped by thread/category. cpuMs uses tdur when supplied by Chromium; otherwise null. wallMs uses dur. Nested events overlap and must not be summed across groups.',
 raw:'All relevant complete events within measurement marks retained in each sample.rawEvents, including timing, pid/tid/category and args. Navigation/decode startup is a separate marked trace.',
 control:'Same page navigates to about:blank for transform/opacity control samples immediately before and after each game trace; no background game pages.',
 decode:'Cold navigation trace captures image decode events; explicit HTMLImageElement.decode wall latency/dimensions reported after staging. Browser trace may report no decode events when resources were cached.',
 audio:'Audio case explicitly starts native AudioContext and unmutes it, requests combat music, runs >=12 seconds by default to cover the next scheduling batch.',
 limits:'Shared VM software rendering; inclusive trace wall duration is not exclusive CPU time. No physical-phone FPS claim.'},cases:[],errors:[],external:[],host:{cpus:os.cpus().length,load:os.loadavg()}};
report.inputs=inputs([...files.map(([,file])=>file),'js/fx.js','js/audio.js','tools/v7-perf-trace.cjs']);
report.expectedCases=sizes.length*files.length*kinds.length;
const save=()=>writeReport(output,report);
const categories=['devtools.timeline','disabled-by-default-devtools.timeline','disabled-by-default-devtools.timeline.frame','blink.user_timing','cc','disabled-by-default-cc.debug','v8','audio','disabled-by-default-audio'].join(',');
const groupFor=name=>/RasterTask|Rasterizer|RasterBuffer|TileTask/.test(name)?'raster':/Decode Image|ImageDecode|DecodeImage|ImageDecoder|ImageFrameGenerator/.test(name)?'imageDecode':/^Paint$|PaintImage|PaintArtifact|RecordPaint/.test(name)?'paint':/^UpdateLayoutTree$|RecalculateStyles|RecalcStyle/.test(name)?'style':/^Layout$/.test(name)?'layout':/Animation|Animate|BeginFrame|UpdateLayer|CompositeLayers|Commit/.test(name)?'animationCompositing':/Audio|audio|Oscillator|Biquad|DynamicsCompressor/.test(name)?'audio':/FunctionCall|EvaluateScript|TimerFire|FireAnimationFrame|RunMicrotasks|V8.Execute/.test(name)?'script':null;
async function beginTrace(cdp){await cdp.send('Tracing.start',{categories,options:'record-as-much-as-possible',transferMode:'ReturnAsStream'});}
async function endTrace(cdp){
 const completed=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));
 await cdp.send('Tracing.end');const {stream}=await completed;let text='';
 while(true){const chunk=await cdp.send('IO.read',{handle:stream,size:1024*1024});text+=chunk.base64Encoded?Buffer.from(chunk.data,'base64').toString():chunk.data;if(chunk.eof)break;}
 await cdp.send('IO.close',{handle:stream});return JSON.parse(text).traceEvents||[];
}
function summarizeTrace(events){
 const marks=events.filter(e=>e.name==='v7-perf:start'||e.name==='v7-perf:end');
 const start=marks.find(e=>e.name==='v7-perf:start')?.ts??-Infinity,end=marks.find(e=>e.name==='v7-perf:end')?.ts??Infinity;
 const threads=Object.fromEntries(events.filter(e=>e.ph==='M'&&e.name==='thread_name').map(e=>[`${e.pid}:${e.tid}`,e.args?.name]));
 const grouped={},rawEvents=[];
 for(const e of events){const group=groupFor(e.name);if(!group||e.ts<start||e.ts>end||!['X','I','i'].includes(e.ph))continue;
  const raw={name:e.name,group,ph:e.ph,pid:e.pid,tid:e.tid,thread:threads[`${e.pid}:${e.tid}`]||null,cat:e.cat,ts:e.ts,dur:e.dur??null,tts:e.tts??null,tdur:e.tdur??null,args:e.args};rawEvents.push(raw);
  const key=`${raw.thread||raw.tid}:${group}`,row=grouped[key]||(grouped[key]={thread:raw.thread,pid:e.pid,tid:e.tid,group,events:0,wallMs:0,cpuMs:0,cpuEvents:0,maxWallMs:0});
  row.events++;row.wallMs+=(e.dur||0)/1000;row.maxWallMs=Math.max(row.maxWallMs,(e.dur||0)/1000);if(typeof e.tdur==='number'){row.cpuMs+=e.tdur/1000;row.cpuEvents++;}
 }
 const groups=Object.values(grouped).map(x=>({...x,wallMs:round(x.wallMs),cpuMs:x.cpuEvents?round(x.cpuMs):null,maxWallMs:round(x.maxWallMs)})).sort((a,b)=>b.wallMs-a.wallMs);
 const byName={};for(const e of rawEvents){const key=e.name,row=byName[key]||(byName[key]={name:key,group:e.group,count:0,wallMs:0,cpuMs:0,cpuEvents:0});row.count++;row.wallMs+=(e.dur||0)/1000;if(e.tdur!==null){row.cpuMs+=e.tdur/1000;row.cpuEvents++;}}
 return{marksFound:marks.length,windowMs:Number.isFinite(start)&&Number.isFinite(end)?round((end-start)/1000):null,totalTraceEvents:events.length,groups,names:Object.values(byName).map(x=>({...x,wallMs:round(x.wallMs),cpuMs:x.cpuEvents?round(x.cpuMs):null})).sort((a,b)=>b.wallMs-a.wallMs),rawEvents};
}
async function frames(page,ms,kind){return page.evaluate(({ms,kind})=>new Promise(resolve=>{
 const deltas=[],churn={added:0,removed:0,attributes:0,records:0};let start,last,maxFx=0;
 const observer=new MutationObserver(records=>{for(const r of records){churn.records++;churn.added+=r.addedNodes.length;churn.removed+=r.removedNodes.length;if(r.type==='attributes')churn.attributes++;}});observer.observe(document.body,{subtree:true,childList:true,attributes:true});
 performance.mark('v7-perf:start');
 function frame(t){if(start===undefined){start=t;const E=window.ES,r=E?.UI?.run,b=r?.battle;
  if(kind==='hit'){E.hitEnemy(r,b.enemies[0],42,true);E.UI.render();}
  if(kind==='burn'){E.applyStatus(r,b.enemies[0],'burn',3);const uid=b.hand[0].uid;E.fx.burn(uid);E.burnCard(r,uid);E.UI.render();}
  if(kind==='boss'){r.current={id:'trace-boss-trigger',type:'boss'};E.startBattle(r,['kiln']);E.UI.render();}
 }
 if(last!==undefined)deltas.push(t-last);last=t;
 maxFx=Math.max(maxFx,document.querySelectorAll('.v5-fx,.v5-spark,.flying-card').length);
 if(t-start>=ms){performance.mark('v7-perf:end');observer.disconnect();resolve({elapsedMs:t-start,fps:deltas.length*1000/(t-start),deltas,churn,maxFx,domNodes:document.querySelectorAll('*').length,quality:window.ES?.fx?.quality||null,audio:window.ES?.audio?{started:ES.audio.started,backend:ES.audio.backend,muted:ES.audio.muted}:null});}else requestAnimationFrame(frame);
 }requestAnimationFrame(frame);
}),{ms,kind});}
const controlHTML='<style>body{background:#151b17}i{position:absolute;width:100px;height:100px;background:#cb9;animation:a 2s infinite alternate}@keyframes a{to{transform:translateX(200px);opacity:.4}}</style><i></i>';
async function control(page){await page.goto('about:blank');await page.setContent(controlHTML);return frames(page,700,null);}
async function stage(page,kind){return page.evaluate(async kind=>{const E=ES,r=E.newRun('warden',123321,[],0);r.current={id:'trace-stage',type:kind==='boss'?'boss':'fight'};r.tutorial={active:false};E.startBattle(r,[kind==='boss'?'kiln':'bat']);for(const e of r.battle.enemies)e.hp=e.maxHp=5000;E.UI.meta.tutorialSeen=true;E.UI.run=r;E.UI.render();const start=performance.now();const images=await Promise.all([...document.images].map(async img=>{const t=performance.now();try{await img.decode();return{src:img.src.slice(0,90),naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight,width:img.width,height:img.height,decodeMs:performance.now()-t};}catch(e){return{error:String(e)};}}));return{totalDecodeMs:performance.now()-start,images};},kind);}
async function traceSample(page,cdp,file,kind){
 const pre=await control(page);await beginTrace(cdp);
 await page.goto('file://'+path.resolve(file),{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.ES?.UI&&ES.fx);const decode=await stage(page,kind);const startup=summarizeTrace(await endTrace(cdp));
 let audioUnlock=null;if(kind==='audio')audioUnlock=await page.evaluate(async()=>{ES.audio.muted=false;const ok=await ES.audio.start();ES.audio.scene('combat');return{ok,backend:ES.audio.backend,started:ES.audio.started};});
 await page.waitForTimeout(1300);await beginTrace(cdp);const game=await frames(page,kind==='audio'?audioDuration:duration,kind==='audio'?'idle':kind);const trace=summarizeTrace(await endTrace(cdp));const post=await control(page);
 return{pre,post,game,controlFps:(pre.fps+post.fps)/2,normalizedFps:game.fps/((pre.fps+post.fps)/2),decode,audioUnlock,startup,trace,hostLoad:os.loadavg()};
}
(async()=>{let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});report.browserVersion=browser.version();
 for(const viewport of sizes){const page=await browser.newPage({viewport,deviceScaleFactor:1});page.setDefaultTimeout(90000);page.on('pageerror',e=>report.errors.push(String(e)));page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push(r.url());});const cdp=await page.context().newCDPSession(page);
 for(const [edition,file]of files)for(const kind of kinds){const samples=[];for(let rep=0;rep<reps;rep++){console.log('trace',edition,`${viewport.width}x${viewport.height}`,kind,rep+1);samples.push(await traceSample(page,cdp,file,kind));}
  const groupNames=[...new Set(samples.flatMap(s=>s.trace.groups.map(g=>g.group)))],medians={};
  for(const group of groupNames){const wall=samples.map(s=>s.trace.groups.filter(g=>g.group===group).reduce((n,g)=>n+g.wallMs,0)),cpu=samples.map(s=>{const groups=s.trace.groups.filter(g=>g.group===group&&g.cpuMs!==null);return groups.length?groups.reduce((n,g)=>n+g.cpuMs,0):null;});medians[group]={inclusiveWallMs:round(median(wall)),cpuMs:cpu.every(x=>x!==null)?round(median(cpu)):null};}
  report.cases.push({edition,file,viewport:`${viewport.width}x${viewport.height}`,kind,medianFps:round(median(samples.map(s=>s.game.fps))),medianNormalizedFps:round(median(samples.map(s=>s.normalizedFps))),medianDecodeMs:round(median(samples.map(s=>s.decode.totalDecodeMs))),medians,samples});save();
 }await page.close();}
 report.inputsUnchanged=JSON.stringify(report.inputs)===JSON.stringify(inputs(report.inputs.map(x=>x.file)));
 report.finished=new Date().toISOString();
 report.pass=report.inputsUnchanged&&report.cases.length===report.expectedCases&&report.errors.length===0&&report.external.length===0&&report.cases.every(c=>c.samples.length===reps&&c.samples.every(s=>s.trace.marksFound===2&&(c.kind!=='audio'||s.audioUnlock?.ok)));
 }catch(e){report.failure=String(e.stack||e);process.exitCode=1;}finally{if(browser)await browser.close();save();}if(!report.pass)process.exitCode=1;
})();
