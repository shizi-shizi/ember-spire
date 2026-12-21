'use strict';
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../.tools/node_modules/playwright');
const root=path.resolve(__dirname,'..');
const output=path.join(root,'reports','v17-fx-performance-resume.json');
if(fs.existsSync(output))throw Error('refusing to overwrite the existing FX continuation checkpoint');
const logicalCpus=os.cpus().length;
const limits={busyCores:0.6,pressureAvg10:2,normalizedLoad1:0.35,rafP95Ms:17};
const report={
 test:'v17 FX resumed serial idle requestAnimationFrame budget',
 created:new Date().toISOString(),
 method:'Single serial headless Chromium continuation; offline local index; one idle rAF window after startup settling. Quiet gate uses three consecutive one-second host samples and the v16 thresholds. The independent report is atomically checkpointed after each host sample and measurement phase; failed gates or contention are recorded as contested.',
 input:'index.html',logicalCpus,limits,gate:[],during:[],errors:[],external:[],failed:[],status:'in progress'
};
function persist(){
 const temporary=output+'.tmp';
 fs.writeFileSync(temporary,JSON.stringify(report,null,2)+'\n');
 fs.renameSync(temporary,output);
}
persist();
function cpuSnapshot(){
 const rows=fs.readFileSync('/proc/stat','utf8').split(/\r?\n/).filter(x=>/^cpu\d+\s/.test(x));
 return rows.map(row=>row.trim().split(/\s+/).slice(1).map(Number));
}
function pressureAvg10(){
 try{const row=fs.readFileSync('/proc/pressure/cpu','utf8').split(/\r?\n/).find(x=>x.startsWith('some '));const m=row&&row.match(/avg10=([\d.]+)/);return m?Number(m[1]):null;}catch(e){return null;}
}
function hostNow(){
 const load=os.loadavg();
 return {utc:new Date().toISOString(),load,normalizedLoad1:load[0]/logicalCpus,pressureAvg10:pressureAvg10()};
}
function delay(ms){return new Promise(resolve=>setTimeout(resolve,ms));}
async function sampleHost(){
 const before=cpuSnapshot(),started=Date.now(),start=hostNow();
 await delay(1000);
 const after=cpuSnapshot(),ended=Date.now(),end=hostNow();
 let busyCores=0;
 for(let i=0;i<Math.min(before.length,after.length);i++){
  const totalA=before[i].reduce((a,b)=>a+b,0),totalB=after[i].reduce((a,b)=>a+b,0);
  const idleA=(before[i][3]||0)+(before[i][4]||0),idleB=(after[i][3]||0)+(after[i][4]||0);
  const total=totalB-totalA,idle=idleB-idleA;
  if(total>0)busyCores+=Math.max(0,Math.min(1,(total-idle)/total));
 }
 const sample={start,end,seconds:(ended-started)/1000,busyCores:Number(busyCores.toFixed(3))};
 sample.quiet=sample.busyCores<limits.busyCores&&end.pressureAvg10!==null&&end.pressureAvg10<=limits.pressureAvg10&&end.normalizedLoad1<=limits.normalizedLoad1;
 return sample;
}
function percentile95(values){
 const sorted=values.slice().sort((a,b)=>a-b);
 return sorted.length?sorted[Math.ceil(sorted.length*.95)-1]:null;
}
(async()=>{
 let browser;
 try{
  for(let i=0;i<3;i++){report.gate.push(await sampleHost());persist();}
  report.gateQuiet=report.gate.length===3&&report.gate.every(x=>x.quiet);
  persist();
  if(!report.gateQuiet){
   report.status='contested';
   report.reason='host did not pass the single quiet gate; rAF window skipped';
  }else{
   browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
   report.browser=browser.version();
   const context=await browser.newContext({offline:true,reducedMotion:'no-preference'});
   const page=await context.newPage();
   page.on('pageerror',e=>report.errors.push(String(e)));
   page.on('request',r=>{if(/^https?:/i.test(r.url()))report.external.push(r.url());});
   page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')report.failed.push({url:r.url(),error:r.failure()?.errorText});});
   await page.goto(pathToFileURL(path.join(root,'index.html')).href);
   await page.waitForFunction(()=>window.ES?.UI&&ES.fx);
   report.startup=await page.evaluate(()=>({selftest:ES.selftest().pass,visibility:document.visibilityState,backend:ES.fx.backend}));
   persist();
   if(!report.startup.selftest)throw Error('application selftest failed before rAF measurement');
   await page.waitForTimeout(900);
   let stopMonitor=false;
   const monitor=(async()=>{while(!stopMonitor&&report.during.length<8){report.during.push(await sampleHost());persist();}})();
   const raw=await page.evaluate(async()=>{
    await new Promise(resolve=>{let n=0;const warm=()=>{if(++n>=60)resolve();else requestAnimationFrame(warm);};requestAnimationFrame(warm);});
    const rows=await new Promise(resolve=>{const values=[];const frame=t=>{values.push({raf:t,now:performance.now()});if(values.length>=241)resolve(values);else requestAnimationFrame(frame);};requestAnimationFrame(frame);});
    return {visibility:document.visibilityState,rows};
   });
   stopMonitor=true;
   await monitor;
   const intervals=raw.rows.slice(1).map((row,i)=>Number((row.raf-raw.rows[i].raf).toFixed(4)));
   report.measurement={visibility:raw.visibility,warmupFrames:60,measuredIntervals:intervals.length,rafIntervalsMs:intervals,p95Ms:percentile95(intervals),maxMs:Math.max(...intervals),meanMs:Number((intervals.reduce((a,b)=>a+b,0)/intervals.length).toFixed(4)),rawTimestamps:raw.rows};
   persist();
   report.measurementQuiet=report.during.length>0&&report.during.every(x=>x.quiet);
   if(!report.measurementQuiet){report.status='contested';report.reason='host contention was observed during the single rAF window';}
   else if(report.measurement.p95Ms>limits.rafP95Ms){report.status='contested';report.reason='measured rAF p95 exceeded 17 ms';}
   else if(report.errors.length||report.external.length||report.failed.length){report.status='contested';report.reason='browser errors or network activity invalidated the run';}
   else{report.status='pass';report.reason='quiet single idle rAF window met the 17 ms p95 budget';}
   await context.close();
  }
 }catch(e){
  report.status='contested';report.reason='single attempt ended with an execution error';report.failure=String(e.stack||e);
 }finally{
  if(browser)await browser.close();
  report.completed=new Date().toISOString();
  persist();
  console.log(report.status+' '+path.relative(root,output));
 }
})();
