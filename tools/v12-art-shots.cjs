'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
function stage({name,seed}){
 const E=ES;E.UI.meta.tutorialSeen=true;
 const r=E.newRun('warden',seed,['herbalist','lamplighter','firepack','poisonpack','guardpack'],0);
 r.hp-=24;r.floor=4;r.lane=1;r.gold=234;r.relics=['embersieve','retortseal','twinbell'];r.tutorial={active:false};
 const phase=({hand:'fight',hand2:'fight',temper:'rest',upgrade:'rest',codex:'map',bestiary:'map',detail:'map',map2:'map',event2:'event',relics:'map',achievements:'map',victory:'won',defeat:'lost'})[name]||name;
 if(name.endsWith('2')){r.act=2;r.map=E.generateMap(r);}
 r.map.slice(0,r.floor+1).forEach(row=>row[1].done=true);
 r.phase=phase;r.current={type:phase,id:'art-'+name};
 if(phase==='fight'){
  E.startBattle(r,name==='hand2'?['cinderwinder','sentry']:['bandit','sentry']);
  r.battle.hand=['kilnscript','ashrake','kilnveil','meteor','quietferry'].map((id,i)=>({...E.card(r,id),up:i===0||i===2}));
  r.battle.ember=4;r.battle.block=8;r.battle.status={strength:2,regen:1};
  r.battle.enemies[0].status={poison:4,burn:2};r.battle.fx=[];
 }
 if(phase==='event')r.event=name==='event'?'ferry':'afterfire';
 if(phase==='reward')r.reward={gold:32,relic:'retortseal',cards:['kilnscript','ashrake','kilnveil']};
 if(phase==='shop'){
  E.createShop(r);
  r.shop.cards=['inferno','venom','quietferry'].map((id,i)=>({id,cost:60+i*15,sold:false}));
 }
 if(phase==='chest')r.chest='embersieve';
 if(name==='victory'||name==='defeat'){r.act=2;r.floor=11;r.stats.kills=24;r.stats.burns=38;r.stats.rekindles=7;r.stats.battles=14;r.hp=name==='victory'?24:0;}
 E.UI.run=r;E.UI.render();
 if(name==='temper'||name==='upgrade')E.UI.action('rest:'+name);
 if(['codex','detail','bestiary'].includes(name))E.UI.action('glossary');
 if(name==='detail')document.querySelector('.glossary-entry').click();
 if(name==='relics')E.UI.action('relics');
 if(name==='achievements'){E.UI.meta.achievements=['first_journey','burn_1'];E.UI.action('achievements');}
 if(name==='bestiary')document.querySelector('[data-glossary-tab="enemy"]')?.click();
}
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const report={created:new Date().toISOString(),browser:browser.version(),shots:[],errors:[],external:[],failed:[]};
 try{
  const edition=process.argv[2]||'before',file=process.argv[3]||'versions/v11.html';
  report.input=file;
  report.sha256=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  for(const [width,height] of [[667,375],[844,390],[390,844],[1440,900]]){
   if(process.env.ART_WIDTH&&width!==Number(process.env.ART_WIDTH))continue;
   const label='combat-'+width;
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,offline:true});
   page.on('pageerror',e=>report.errors.push({edition,label,error:String(e)}));
   page.on('requestfailed',r=>report.failed.push({edition,label,url:r.url(),error:r.failure()?.errorText}));
   await page.route(/^https?:/i,r=>{report.external.push({edition,label,url:r.request().url()});return r.abort()});
   await page.goto(pathToFileURL(path.resolve(file)).href);await page.waitForFunction(()=>window.ES?.UI);await page.waitForTimeout(250);
   const capture=async name=>{
    await page.waitForTimeout(360);
    if(!['victory','defeat'].includes(name))await page.waitForFunction(()=>!document.querySelector('#toast.visible'),null,{timeout:18000});
    await page.waitForTimeout(200);
    await page.evaluate(async()=>{
     const images=[...document.images];
     for(const el of document.querySelectorAll('main.scene,.reward-choice .card-art')){
      for(const [,src] of getComputedStyle(el).backgroundImage.matchAll(/url\("([^"]+)"\)/g)){
       const im=new Image();im.src=src;images.push(im);
      }
     }
     await Promise.all(images.map(im=>{im.loading='eager';return im.decode()}));
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    });
    if(name==='reward')await page.waitForTimeout(750);
    const out='shots/v12-art/'+edition+'/'+name+'-'+width+'.png';
    fs.mkdirSync(path.dirname(out),{recursive:true});
    await page.screenshot({path:out,animations:'disabled'});
    report.shots.push({edition,name,viewport:page.viewportSize(),file:out,bytes:fs.statSync(out).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex')});
   };
   if(width>height)await capture('menu');
   await page.evaluate(()=>{localStorage.setItem('emberspire.settings',JSON.stringify({muted:true,volume:.42,autoFullscreen:false}));const E=ES;E.UI.meta.tutorialSeen=true;const r=E.newRun('warden',909090,[],0);r.tutorial={active:false};r.current={id:'v9-review',type:'fight'};E.startBattle(r,['bat','sentry']);E.UI.run=r;E.UI.render();});
   await capture('combat');
   if(width<height){
    report.rotation=await page.evaluate(()=>!document.querySelector('.rotate-overlay').hidden && document.querySelector('#app').inert);
    await page.setViewportSize({width:height,height:width});await page.waitForTimeout(350);await capture('resumed');
    report.resume=await page.evaluate(()=>document.querySelector('.rotate-overlay').hidden&&!document.querySelector('#app').inert&&!!document.querySelector('.combat'));
   }else{
    for(const name of (process.env.PLATES||'hand2 reward chest shop map map2 event2 codex bestiary relics achievements victory defeat').split(' ')){
     await page.evaluate(stage,{name,seed:909090});await capture(name);
     if(['codex','detail','relics','bestiary'].includes(name))await page.evaluate(()=>{ const close=document.querySelector('.modal [data-action="close"]'); if(close)close.click(); else ES.UI.action('close'); });
    }
   }
   await page.close();
  }
  const portraitRequested=!process.env.ART_WIDTH||process.env.ART_WIDTH==='390';
  if(!report.shots.length||(portraitRequested&&(!report.rotation||!report.resume))||report.errors.length+report.failed.length+report.external.length)throw Error('check report');
 }catch(e){report.error=String(e.stack||e);process.exitCode=1}finally{await browser.close();fs.writeFileSync('reports/v12-art-'+(process.argv[2]||'before')+'.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({shots:report.shots.length,errors:report.errors.length,external:report.external.length,failed:report.failed.length,error:report.error||null}));if(report.errors.length||report.external.length||report.failed.length)process.exitCode=1}
})();
