'use strict';
// Relative art-cost proxy only: same existing v6 FX, browser and viewport; never a physical-device claim.
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path');
const reverse=process.argv.includes('--reverse'),reportPath=reverse?'reports/v7-art-performance-control.json':'reports/v7-art-performance.json';
const editions=[['v6','versions/v6.html'],['v7','index.html']];if(reverse)editions.reverse();
const report={method:'Sequential v6/v7 headless Chromium, normal motion, same five-card fixture, 3 x 1500ms RAF samples after warmup; shared VM proxy, no physical phone data',editionOrder:editions.map(x=>x[0]),cases:[],errors:[],external:[]};
(async()=>{for(const [edition,entry] of editions)for(const [width,height]of [[844,390],[667,375]]){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{const page=await browser.newPage({viewport:{width,height}});page.on('pageerror',e=>report.errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))report.external.push(r.url());});
 await page.goto('file://'+path.resolve(entry));await page.waitForFunction(()=>window.ES?.UI);
 await page.evaluate(()=>{const r=ES.newRun('warden','v7-art-compare',[],0);r.current={id:'art-perf',type:'fight'};r.stats.battles=5;ES.startBattle(r,['bandit','sentry']);r.battle.hand=['cut','needle','thorns','meteor','quietferry'].map(id=>ES.card(r,id));ES.UI.meta.tutorialSeen=true;ES.UI.run=r;ES.UI.render();});
 await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));await page.waitForTimeout(1800);
 const samples=[];for(let n=0;n<3;n++)samples.push(await page.evaluate(()=>new Promise(resolve=>{let start,last;const deltas=[];function tick(t){if(start===undefined)start=t;if(last!==undefined)deltas.push(t-last);last=t;if(t-start<1500)requestAnimationFrame(tick);else resolve({fps:+(deltas.length*1000/(t-start)).toFixed(1),maxFrameMs:+Math.max(...deltas).toFixed(1),over33:deltas.filter(x=>x>33.4).length});}requestAnimationFrame(tick);})));const median=samples.map(s=>s.fps).sort((a,b)=>a-b)[1];
 report.cases.push({edition,width,height,samples,medianFps:median});fs.writeFileSync(reportPath,JSON.stringify(report,null,2));console.log(edition,width,median);
 }finally{await browser.close();}}
 report.comparison=[844,667].map(width=>{const before=report.cases.find(c=>c.width===width&&c.edition==='v6'),after=report.cases.find(c=>c.width===width&&c.edition==='v7');return {width,beforeMedianFps:before.medianFps,afterMedianFps:after.medianFps,ratio:+(after.medianFps/before.medianFps).toFixed(3),target60Reached:after.medianFps>=59};});report.noRuntimeErrors=!report.errors.length&&!report.external.length;fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
})().catch(e=>{report.failure=String(e.stack||e);fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');process.exitCode=1;});
