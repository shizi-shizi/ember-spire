'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'../.tools/node_modules/playwright');
const root=path.resolve(__dirname,'..');
const round=x=>Math.round(x*1000)/1000;
const stats=a=>{const s=[...a].sort((x,y)=>x-y),p=q=>round(s[Math.max(0,Math.ceil(q*s.length)-1)]||0);return{n:s.length,mean:round(a.reduce((n,x)=>n+x,0)/Math.max(1,a.length)),p50:p(.5),p95:p(.95),p99:p(.99),max:p(1)}};
const ablations={optimized:''};

async function sample(page,mode){
 return page.evaluate(async mode=>{
  const E=ES,r=E.UI.run,b=r.battle,target=b.enemies[0].uid,raf=[],wall=[],cost=[],actions=[];
  let prev=0,prevWall=0,first=0,peak=0;
  const duration=mode==='idle'?2500:5200;
  return new Promise(resolve=>{
   function frame(now){
    const stamp=performance.now();
    if(prev){raf.push(+(now-prev).toFixed(2));wall.push(+(stamp-prevWall).toFixed(2));}else first=now;
    prev=now;prevWall=stamp;const elapsed=now-first;
    if(mode!=='idle'&&elapsed>=actions.length*550+100&&elapsed<duration-220){
     const i=actions.length%5;
     if(i===0||i===2)b.fx.push({type:'damage',n:i===0?7:31,attack:true,tier:i===0?'small':'ember',target,source:'hero'});
     if(i===1)b.fx.push({type:'block',n:9,target:'hero'});
     if(i===3)b.fx.push({type:'poison',n:4,target},{type:'burn',n:3,apply:true,target});
     if(i===4)b.fx.push(...[1,2,3].map(()=>({type:'damage',n:5,attack:true,source:'hero',target})));
     const start=performance.now();if(mode==='render')E.UI.render();else E.fx.afterRender(r);
     cost.push(performance.now()-start);actions.push(+elapsed.toFixed(1));
    }
    peak=Math.max(peak,E.fx.activeCount);
    if(elapsed<duration)requestAnimationFrame(frame);else resolve({raf,wall,cost,actions,peak,music:E.audio.currentScene,unmuted:E.audio.started&&!E.audio.muted&&E.audio.volume>0});
   }
   requestAnimationFrame(frame);
  });
 },mode);
}

(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const report={test:'v10-fx comparison on v9 FX',browser:browser.version(),created:new Date().toISOString(),
  method:'Foreground Chromium, file://, touch, DPR 1, live audio. Each idle rAF sample runs 2.5 s. FX and full-render samples run 5.2 s with 550 ms event spacing. Uses the shipped stylesheet and scene composites without overrides.',
  ablations,results:[],errors:[],external:[],failed:[]};
 try{
  for(const [width,height] of [[844,390],[667,375]]){
   const tests=Object.keys(ablations);
   for(const ablation of tests){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true});
    page.on('pageerror',e=>report.errors.push(String(e)));
    page.on('requestfailed',r=>report.failed.push(r.failure()?.errorText||r.url()));
    await page.route(/^https?:/i,r=>{report.external.push(r.request().url());return r.abort()});
    await page.goto(pathToFileURL(path.join(root,'.v10-fx-baseline.html')).href);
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
    await page.waitForTimeout(1000);
    for(const mode of ['idle','fx','render']){
     const raw=await sample(page,mode),{raf,wall,cost,...info}=raw;
     const row={width,height,ablation,mode,...info,rafMs:stats(raf),wallMs:stats(wall),handlerMs:cost.length?stats(cost):null};
     report.results.push(row);
     console.log(JSON.stringify(row));
     await page.waitForTimeout(600);
    }
    await page.close();
   }
  }
 }catch(e){report.errors.push(String(e.stack||e));process.exitCode=1}
 finally{
  await browser.close();
  const assess=ablation=>{
   const rows=report.results.filter(x=>x.ablation===ablation);
   return{cases:rows.length,allWithinP95:rows.length===6&&rows.every(x=>x.rafMs.n>0&&x.rafMs.p95<=17&&x.unmuted&&(x.mode==='idle'||x.actions.length>0&&x.peak>0)),
    p95ByViewport:Object.fromEntries([844,667].map(width=>[width,Object.fromEntries(rows.filter(x=>x.width===width).map(x=>[x.mode,x.rafMs.p95]))]))};
  };
  report.frameBudget={targetP95Ms:17,optimized:assess('optimized')};
  report.pass=report.errors.length===0&&report.external.length===0&&report.failed.length===0&&report.frameBudget.optimized.allWithinP95;
  if(!report.pass)process.exitCode=1;
  report.sha256=Object.fromEntries(['index.html','js/audio.js','js/fx.js','css/style.css','js/ui.js','assets/scenes/combat-composite-act1.webp','assets/scenes/combat-composite-act2.webp','tools/v10-fx-perf-baseline.cjs','../v9-art/js/fx.js'].map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')]));
  fs.writeFileSync(path.join(root,'reports/v10-fx-perf-baseline.json'),JSON.stringify(report,null,2)+'\n');
 }
})().catch(e=>{console.error(e);process.exitCode=1});
