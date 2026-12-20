'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'../.tools/node_modules/playwright');
const root=path.resolve(__dirname,'..');
const perfReportPath=path.resolve(root,process.env.V16_FX_REPORT||'reports/v16-fx-performance.json');
const saveReport=report=>{fs.mkdirSync(path.dirname(perfReportPath),{recursive:true});const tmp=perfReportPath+'.pending';fs.writeFileSync(tmp,JSON.stringify(report,null,2)+'\n');fs.renameSync(tmp,perfReportPath);};
const round=x=>Math.round(x*1000)/1000;
const stats=a=>{const s=[...a].sort((x,y)=>x-y),p=q=>round(s[Math.max(0,Math.ceil(q*s.length)-1)]||0);return{n:s.length,mean:round(a.reduce((n,x)=>n+x,0)/Math.max(1,a.length)),p50:p(.5),p95:p(.95),p99:p(.99),max:p(1)}};
const ablations={optimized:''};
const idleOnly=process.env.V16_FX_IDLE_ONLY==='1';
const affinityCpu=Number.isInteger(Number(process.env.V16_FX_CPU))?Number(process.env.V16_FX_CPU):null;
const coreUtil=(()=>{const previous=new Map();return cpu=>{if(cpu==null||!Number.isFinite(cpu))return null;try{const line=fs.readFileSync('/proc/stat','utf8').split('\n').find(x=>new RegExp('^cpu'+cpu+'\\s').test(x));if(!line)return null;const v=line.trim().split(/\s+/).slice(1,11).map(Number),idle=v[3]+v[4],total=v.reduce((a,b)=>a+b,0),old=previous.get(cpu);previous.set(cpu,{idle,total});if(!old||total<=old.total)return null;return (1-(idle-old.idle)/(total-old.total));}catch(e){return null;}};})();
const hostLoad=()=>{let cpuPressure='unavailable';try{cpuPressure=fs.readFileSync('/proc/pressure/cpu','utf8').trim();}catch(e){}const snap={logicalCpus:os.cpus().length,loadAverage:os.loadavg(),cpuPressure};if(affinityCpu!=null)snap.affinityCpu=affinityCpu;return snap;};
const pressureAvg10=s=>{const m=String(s||'').match(/^some\s+avg10=([\d.]+)/m);return m?Number(m[1]):Infinity;};
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function idleWindow(label){const samples=[];let quiet=0;const started=Date.now(),isolated=!idleOnly&&process.env.V16_FX_ISOLATED==='1',maxWaitMs=Number(process.env.V16_FX_GATE_WAIT_MS)||90000;while(Date.now()-started<maxWaitMs){const snap=hostLoad(),normalized=snap.loadAverage[0]/Math.max(1,snap.logicalCpus),pressure=pressureAvg10(snap.cpuPressure),affinity=isolated&&affinityCpu!=null?coreUtil(affinityCpu):null;samples.push({at:new Date().toISOString(),normalizedLoad:+normalized.toFixed(3),pressureAvg10:pressure,affinityUtilization:affinity==null?null:+affinity.toFixed(3),snap});const loadOk=isolated?(affinity!=null?affinity<=.35:normalized<=.95):normalized<=.35,pressureOk=isolated?pressure<=60:pressure<=8;if(loadOk&&pressureOk){quiet++;if(quiet>=2)return{label,waitMs:Date.now()-started,quiet:true,criterion:isolated?(affinityCpu!=null?'cpu-affinity-core':'cpu-affinity'):'host-idle',samples};}else quiet=0;await sleep(1500);}return{label,waitMs:Date.now()-started,quiet:false,criterion:isolated?(affinityCpu!=null?'cpu-affinity-core-timeout':'cpu-affinity-timeout'):'host-idle-timeout',samples};}

async function sample(page,mode){
 return page.evaluate(async mode=>{
  const E=ES,r=E.UI.run,b=r.battle,target=b.enemies[0].uid,rafTimes=[],wallTimes=[],cost=[],actions=[];
  let prev=0,prevWall=0,first=0,peak=0;
  const duration=5200;
  return new Promise(resolve=>{
   function frame(now){
    const stamp=performance.now();
    rafTimes.push(+now.toFixed(3));wallTimes.push(+stamp.toFixed(3));
    if(!prev)first=now;
    prev=now;prevWall=stamp;const elapsed=now-first;
    if(mode!=='idle'&&elapsed>=actions.length*550+100&&elapsed<duration-220){
     const i=actions.length%5;
     if(mode==='chain'){
      if(i===0)b.fx.push(...[1,2,3].map(n=>({type:'damage',n:6,attack:true,source:'hero',target,tier:n===3?'ember':'small'})));
      if(i===1)b.fx.push({type:'ember',n:1,target:'hero'},{type:'burn',n:3,apply:true,target},{type:'status',n:3,status:'burn',target},{type:'status',target:'hero',n:'余烬脉冲'},{type:'status',target:'hero',n:'脉冲回环'},{type:'status',target:'hero',n:'脉鸣铃'},{type:'status',target:'hero',n:'回环炭芯'},{type:'status',target:'hero',n:'拾灰秤'},{type:'status',target:'hero',n:'封火匣'});
      if(i===2)b.fx.push({type:'block',n:8,target:'hero'},{type:'damage',n:12,attack:true,source:'hero',target,tier:'ember'});
      if(i===3)b.fx.push({type:'poison',n:4,apply:true,target},{type:'damage',n:7,attack:true,source:'hero',target});
      if(i===4)b.fx.push({type:'heal',n:3,target:'hero'},{type:'ember',n:1,target:'hero'});
     }else{
      if(i===0||i===2)b.fx.push({type:'damage',n:i===0?7:31,attack:true,tier:i===0?'small':'ember',target,source:'hero'});
      if(i===1)b.fx.push({type:'block',n:9,target:'hero'});
      if(i===3)b.fx.push({type:'poison',n:4,target},{type:'burn',n:3,apply:true,target});
      if(i===4)b.fx.push(...[1,2,3].map(()=>({type:'damage',n:5,attack:true,source:'hero',target})));
     }
     const begin=performance.now();if(mode==='render')E.UI.render();else E.fx.afterRender(r);
     cost.push(performance.now()-begin);actions.push(+elapsed.toFixed(1));
    }
    peak=Math.max(peak,E.fx.activeCount);
    if(elapsed<duration)requestAnimationFrame(frame);else resolve({rafTimes,wallTimes,cost,actions,peak,music:E.audio.currentScene,unmuted:E.audio.started&&!E.audio.muted&&E.audio.volume>0,quality:E.fx.quality,runningAnimations:document.getAnimations({subtree:true}).filter(a=>a.playState==='running').length});
   }
   requestAnimationFrame(frame);
  });
 },mode);
}

(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 let report={complete:false,test:idleOnly?'v16-fx resumed serial idle window':'v16-fx resumed integrated combat',scope:idleOnly?'serial-idle-only':'integrated-combat',browser:browser.version(),created:new Date().toISOString(),
  method:'Headless Chromium with background timer, renderer and occlusion throttling disabled; file://, touch, DPR 1, live audio. Modes run serially; each viewport begins after two consecutive quiet host samples while no game page is open (normalized load <=0.35 and CPU pressure some.avg10 <=8). An isolated CPU-affinity run may bind the browser to V16_FX_CPU and require that core utilization <=35% plus pressure <=60 when V16_FX_ISOLATED=1; full host load and pressure remain in every row. Each mode samples 5.2 s. Frame intervals come from consecutive requestAnimationFrame timestamps; separate wall-clock gaps use performance.now(), and callbackCount retains the raw callback total. FX triggers are spaced 550 ms apart. Uses shipped styles and scene composites.',
  ablations,results:[],errors:[],external:[],failed:[]};
 if(process.env.V16_FX_RESUME==='1'&&fs.existsSync(perfReportPath)){try{const prior=JSON.parse(fs.readFileSync(perfReportPath,'utf8'));report={...report,...prior,resumedAt:new Date().toISOString()};}catch(e){report.resumeError=String(e);}}
 report.hostLoad={...(report.hostLoad||{}),start:hostLoad(),end:null};
 try{
  for(const [width,height] of [[1440,900],[844,390]]){
   const quietWindow=await idleWindow(width+'x'+height+' blank-browser gate');
   report.environmentWindows=(report.environmentWindows||[]).concat(quietWindow);saveReport(report);
   if(!quietWindow.quiet)throw Error('Quiet host unavailable before '+width+'x'+height+'; no competitive samples accepted');
    const tests=Object.keys(ablations);
    const pending=tests.some(mode=>!report.results.some(x=>x.width===width&&x.height===height&&x.mode===mode));
    if(!pending)continue;
   for(const ablation of tests){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true});
    page.on('pageerror',e=>report.errors.push(String(e)));
    page.on('requestfailed',r=>report.failed.push(r.failure()?.errorText||r.url()));
    await page.route(/^https?:/i,r=>{report.external.push(r.request().url());return r.abort()});
    await page.goto(pathToFileURL(path.join(root,'index.html')).href);
    await page.waitForFunction(()=>window.ES?.UI&&ES.audio&&ES.fx);
    await page.keyboard.press('Shift');await page.waitForFunction(()=>ES.audio.started);
    await page.evaluate(()=>{const E=ES,r=E.newRun('warden',909090,[],0);r.tutorial={active:false};E.UI.meta.tutorialSeen=true;r.current={id:'perf',type:'fight'};E.startBattle(r,['bat','sentry']);E.UI.run=r;r.battle.fx=[];E.UI.render()});
    await page.evaluate(async()=>{
     const scene=document.querySelector('.combat');
     for(const act of [2,1]){
      scene.classList.toggle('act2',act===2);
      const url=getComputedStyle(scene).backgroundImage;
      if(!url.includes('combat-composite-act'+act+'.webp'))throw Error('Missing composite '+act);
      const image=new Image();
      image.src=url.slice(5,-2);
      await image.decode();
      if(image.naturalWidth!==1600||image.naturalHeight!==642)throw Error('Unexpected scene dimensions');
     }
    });
    await page.waitForTimeout(4000);
    for(const mode of (idleOnly?['idle']:['idle','fx','chain','render'])){
     if(report.results.some(x=>x.width===width&&x.height===height&&x.ablation===ablation&&x.mode===mode))continue;
     const hostBefore=hostLoad(),metricsBefore=await page.evaluate(()=>({...ES.fx.metrics}));
     const raw=await sample(page,mode),{rafTimes,wallTimes,cost,...info}=raw;
     const raf=rafTimes.slice(1).map((time,i)=>time-rafTimes[i]),wall=wallTimes.slice(1).map((time,i)=>time-wallTimes[i]);
     const row={width,height,ablation,mode,...info,quietWindow,hostBefore,metricsBefore,metricsAfter:await page.evaluate(()=>({...ES.fx.metrics})),hostAfter:hostLoad(),callbackCount:rafTimes.length,rafMs:stats(raf),wallMs:stats(wall),handlerMs:cost.length?stats(cost):null};
     report.results.push(row);saveReport(report);
     console.log(JSON.stringify({width,height,mode,rafMs:row.rafMs,wallMs:row.wallMs,quality:row.quality,peak:row.peak}));
     await page.waitForTimeout(600);
    }
    await page.close();
   }
  }
 }catch(e){report.errors.push(String(e.stack||e));process.exitCode=1}
 finally{
  await browser.close();
  report.hostLoad.end=hostLoad();report.complete=report.results.length===(idleOnly?2:8);
  const assess=ablation=>{
   const rows=report.results.filter(x=>x.ablation===ablation);
   const expected=idleOnly?2:8,viewports=new Set(rows.filter(x=>x.mode==='idle').map(x=>x.width));
   const complete=idleOnly?rows.length===expected&&viewports.has(1440)&&viewports.has(844):rows.length===expected;
   return{cases:rows.length,scope:idleOnly?'idle-only':'integrated-combat',allWithinP95:complete&&rows.every(x=>x.quietWindow.quiet&&x.rafMs.n>0&&x.rafMs.p95<=17&&x.unmuted&&(x.mode==='idle'||x.actions.length>0&&x.peak>0)),
    p95ByViewport:Object.fromEntries([1440,844].map(width=>[width,Object.fromEntries(rows.filter(x=>x.width===width).map(x=>[x.mode,x.rafMs.p95]))]))};
  };
  report.frameBudget={targetP95Ms:17,scope:idleOnly?'serial-idle-only':'all-modes',optimized:assess('optimized')};
  report.pass=report.errors.length===0&&report.external.length===0&&report.failed.length===0&&report.frameBudget.optimized.allWithinP95;
  if(!report.pass)process.exitCode=1;
  report.sha256=Object.fromEntries(['index.html','js/audio.js','js/fx.js','css/style.css','js/ui.js','assets/scenes/combat-composite-act1.webp','assets/scenes/combat-composite-act2.webp','tools/v16-fx-perf.cjs'].map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')]));
  fs.mkdirSync(path.dirname(perfReportPath),{recursive:true});
  saveReport(report);
  console.log(JSON.stringify({report: path.relative(root,perfReportPath),pass:report.pass,frameBudget:report.frameBudget}));
 }
})().catch(e=>{console.error(e);process.exitCode=1});
