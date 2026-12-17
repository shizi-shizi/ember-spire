'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
function stage({name,seed}){
 const E=ES;E.UI.meta.tutorialSeen=true;
 const r=E.newRun('warden',seed,['herbalist','lamplighter','firepack','poisonpack','guardpack'],0);
 r.hp-=24;r.floor=4;r.lane=1;r.gold=234;r.relics=['jadejar','twinbell','bronzeleaf'];
 const phase=({hand:'fight',hand2:'fight',temper:'rest',upgrade:'rest',codex:'map',detail:'map',map2:'map',event2:'event',relics:'map'})[name]||name;
 if(name.endsWith('2')){r.act=2;r.map=E.generateMap(r);}
 r.map.slice(0,r.floor+1).forEach(row=>row[1].done=true);
 r.phase=phase;r.current={type:phase,id:'art-'+name};
 if(phase==='fight'){
  E.startBattle(r,['bandit','sentry']);
  r.battle.hand=['cut','needle','thorns','meteor','quietferry'].map((id,i)=>({...E.card(r,id),up:i===0||i===2}));
  r.battle.ember=4;r.battle.block=8;r.battle.status={strength:2,regen:1};
  r.battle.enemies[0].status={poison:4,burn:2};r.battle.fx=[];
 }
 if(phase==='event')r.event=name==='event'?'ferry':'emberarchive';
 if(phase==='reward')r.reward={gold:32,relic:'jadejar',cards:['needle','thorns','meteor']};
 if(phase==='shop'){
  E.createShop(r);
  r.shop.cards=['inferno','venom','quietferry'].map((id,i)=>({id,cost:60+i*15,sold:false}));
 }
 E.UI.run=r;E.UI.render();
 if(name==='temper'||name==='upgrade')E.UI.action('rest:'+name);
 if(name==='codex'||name==='detail')E.UI.action('glossary');
 if(name==='detail')document.querySelector('.glossary-entry').click();
 if(name==='relics')E.UI.action('relics');
}
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const report={created:new Date().toISOString(),browser:browser.version(),shots:[],errors:[],external:[],failed:[]};
 try{
  const edition=process.argv[2]||'before',file=process.argv[3]||'.tools/art-r3/v9.html';
  for(const [width,height] of [[667,375],[844,390],[390,844],[1440,900]]){
   const label='combat-'+width;
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,offline:true});
   page.on('pageerror',e=>report.errors.push({edition,label,error:String(e)}));
   page.on('requestfailed',r=>report.failed.push({edition,label,url:r.url(),error:r.failure()?.errorText}));
   await page.route(/^https?:/i,r=>{report.external.push({edition,label,url:r.request().url()});return r.abort()});
   await page.goto(pathToFileURL(path.resolve(file)).href);await page.waitForFunction(()=>window.ES?.UI);await page.waitForTimeout(250);
   const capture=async name=>{
    await page.waitForTimeout(360);
    await page.waitForFunction(()=>!document.querySelector('#toast.visible'),null,{timeout:18000});
    await page.waitForTimeout(200);
    await page.evaluate(()=>Promise.all(Array.from(document.images,im=>im.decode().catch(()=>null))));
    const out='shots/v10-art/'+edition+'/'+name+'-'+width+'.png';
    fs.mkdirSync(path.dirname(out),{recursive:true});
    await page.screenshot({path:out,animations:'disabled'});
    report.shots.push({edition,viewport:{width,height},file:out,bytes:fs.statSync(out).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex')});
   };
   if(width>height)await capture('menu');
   await page.evaluate(()=>{localStorage.setItem('emberspire.settings',JSON.stringify({muted:true,volume:.42,autoFullscreen:false}));const E=ES;E.UI.meta.tutorialSeen=true;const r=E.newRun('warden',909090,[],0);r.tutorial={active:false};r.current={id:'v9-review',type:'fight'};E.startBattle(r,['bat','sentry']);E.UI.run=r;E.UI.render();});
   await capture('combat');
   if(width<height){
    report.rotation=await page.evaluate(()=>!document.querySelector('.rotate-overlay').hidden && document.querySelector('#app').inert);
    await page.setViewportSize({width:height,height:width});await page.waitForTimeout(350);
    report.resume=await page.evaluate(()=>document.querySelector('.rotate-overlay').hidden&&!document.querySelector('#app').inert&&!!document.querySelector('.combat'));
   }else{
    for(const name of (process.env.PLATES||'hand hand2 reward shop event map map2 event2 rest codex detail').split(' ')){
     await page.evaluate(stage,{name,seed:909090});await capture(name);
     if(name==='codex'||name==='detail')await page.evaluate(()=>{ const close=document.querySelector('.modal [data-action="close"]'); if(close)close.click(); else ES.UI.action('close'); });
    }
   }
   await page.close();
  }
  if(!report.rotation||!report.resume||report.errors.length+report.failed.length+report.external.length)throw Error('check report');
 }catch(e){report.error=String(e.stack||e);process.exitCode=1}finally{await browser.close();fs.writeFileSync('reports/v10-art-'+(process.argv[2]||'before')+'.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({shots:report.shots.length,errors:report.errors.length,external:report.external.length,failed:report.failed.length,error:report.error||null}));if(report.errors.length||report.external.length||report.failed.length)process.exitCode=1}
})();
