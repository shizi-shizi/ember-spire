'use strict';
const {lab,round}=require('./v9-audio-lab.cjs');
const assert=require('node:assert/strict');
function stats(list){
 const a=[...list].sort((x,y)=>x-y);
 const p=f=>round(a[Math.ceil(f*a.length)-1]);
 return {n:a.length,mean:round(a.reduce((s,v)=>s+v,0)/a.length),p50:p(.5),p95:p(.95),p99:p(.99),max:p(1)};
}
lab('frames',async({open,report})=>{
 report.method='Foreground headless Chromium, touch, DPR 1. Live music and SFX. rAF timestamps in ms, no time emulation or discarded intervals. 60 Hz comparison uses p95 <= 17 ms (timestamp rounding). Full render includes game and DOM rebuild. FX-only consumes battle.fx over the same existing DOM.';
 report.windows=[];
 for(const [width,height] of [[844,390],[667,375]]){
  const p=await open(width,height);
  await p.keyboard.press('Shift');
  await p.waitForFunction(()=>ES.audio.started);
  await p.evaluate(()=>{
   const E=ES,r=E.newRun('warden',909090,[],0);
   r.tutorial={active:false};E.UI.meta.tutorialSeen=true;r.current={id:'perf',type:'fight'};
   E.startBattle(r,['bat','sentry']);E.UI.run=r;r.battle.fx=[];E.UI.render();
  });
  await p.waitForTimeout(1750);
  for(const mode of ['idle','fx','render']){
   const result=await p.evaluate(async mode=>{
    const E=ES,r=E.UI.run,b=r.battle,target=b.enemies[0].uid,intervals=[],wall=[],costs=[],actions=[],tiers=[];
    let last=0,first=0,lastWall=0,peakNodes=0;
    const duration=mode==='idle'?2300:6500;
    return new Promise(resolve=>{
     function frame(now){
      const start=performance.now();
      if(last){intervals.push(+(now-last).toFixed(2));wall.push(+(start-lastWall).toFixed(2));}else first=now;
      last=now;lastWall=start;
      const ms=now-first;
      if(mode!=='idle'&&ms>=actions.length*550+100&&ms<duration-210){
       const index=actions.length%5;
       if(index===0||index===2)b.fx.push({type:'damage',n:index===0?7:31,attack:true,tier:index===0?'small':'ember',target,source:'hero'});
       if(index===1)b.fx.push({type:'block',n:9,target:'hero'});
       if(index===3)b.fx.push({type:'poison',n:4,target},{type:'burn',n:3,apply:true,target});
       if(index===4)b.fx.push(...[1,2,3].map(()=>({type:'damage',n:5,attack:true,source:'hero',target})));
       if(mode==='render')E.UI.render();else E.fx.afterRender(r);
       costs.push(performance.now()-start);actions.push(+ms.toFixed(1));
      }
      if(tiers.at(-1)!==E.fx.quality.tier)tiers.push(E.fx.quality.tier);
      peakNodes=Math.max(peakNodes,E.fx.activeCount);
      if(ms<duration)requestAnimationFrame(frame);
      else resolve({intervals,wall,costs,actions,peakNodes,tiers,music:E.audio.currentScene,unmuted:E.audio.started&&!E.audio.muted&&E.audio.volume>0});
     }
     requestAnimationFrame(frame);
    });
   },mode);
   const {intervals,wall,costs,...info}=result,rafMs=stats(intervals),fps=round(intervals.length*1000/intervals.reduce((a,b)=>a+b,0));
   const row={width,height,mode,...info,rafMs,wallMs:stats(wall),fps,over20:intervals.filter(d=>d>20).length,
    over33:intervals.filter(d=>d>33).length,withinP95:rafMs.p95<=17,handlerMs:costs.length?stats(costs):null,intervals};
   console.log(width,mode,fps,rafMs,row.handlerMs,info.peakNodes);
   report.windows.push(row);
   assert(info.peakNodes<=96&&info.music==='battle'&&info.unmuted);
   await p.waitForTimeout(900);
  }
  await p.close();
 }
 report.p95BudgetMet=report.windows.every(row=>row.withinP95);
 assert(report.p95BudgetMet,'Frame p95 exceeds 17 ms');
}).catch(e=>{console.error(e);process.exitCode=1;});
