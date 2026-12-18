'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
function stage({name,seed}){
 const E=ES;const m=E.UI.meta;m.tutorialSeen=true;
 Object.assign(m.codex,{cards:['cut','guard','pulsebraid','ashloop'],enemies:['pulsewisp','sentry'],events:['sealedember'],relics:['embercasket'],fuelledTurns:7,pulseLoops:3,pulseReturns:2,pulseTriggers:8,conversions:19,milestones:['firstFuelLoop','firstPulseLoop']});
 Object.assign(m,{unlocks:['herbalist'],weeklyRecords:[{weekKey:E.weekKey(),seed:E.weeklySeed(E.weekKey()),attempts:4,wins:1,bestAct:2,bestFloor:12,fuelledTurns:7,pulseLoops:3,pulseReturns:2,pulseTriggers:8,latestCharacter:'warden',latestResult:'won'},{weekKey:'2026-12-07',seed:E.weeklySeed('2026-12-07'),wins:1,attempts:3,bestAct:2,bestFloor:12,fuelledTurns:16,pulseLoops:5,pulseReturns:4}]});
 if(name==='weekly'){E.UI.action('weekly');return}
  const r=E.newRun('warden',seed,['herbalist','lamplighter','firepack','poisonpack','guardpack'],0);
 r.hp-=24;r.floor=4;r.lane=1;r.gold=234;r.relics=['pulsebell','loopcinder','ashdial'];r.tutorial={active:false};
 const phase=({'depth-hand':'fight','depth-event':'event','depth-relic':'map','depth-progress':'map',archive:'map',chronicle:'map',folio:'map',record:'map',hand:'fight',hand2:'fight',temper:'rest',upgrade:'rest',codex:'map',bestiary:'map',detail:'map',map2:'map',event2:'event',relics:'map',achievements:'map',victory:'won',defeat:'lost'})[name]||name;
 if(name.endsWith('2')){r.act=2;r.map=E.generateMap(r);}
 r.map.slice(0,r.floor+1).forEach(row=>row[1].done=true);
 r.phase=phase;r.current={type:phase,id:'art-'+name};
 if(phase==='fight'){
  E.startBattle(r,name==='depth-hand'?['loopauditor','pulsewisp']:name==='hand2'?['loopwarden','pulsewisp']:['pulsewisp','sentry']);
  r.battle.hand=['pulsebraid','loopflare','cinderorbit','ashloop','emberpulse'].map((id,i)=>({...E.card(r,id),up:i===0||i===2}));
  if(name==='depth-hand')r.battle.hand=['pulseledger','ashreturn','pulsebraid','cinderorbit','ashloop'].map(id=>E.card(r,id));
  r.battle.ember=4;r.battle.block=8;r.battle.status={strength:2,regen:1};
  r.battle.enemies[0].status={poison:4,burn:2};r.battle.fx=[];
 }
 if(phase==='event')r.event=name==='depth-event'?'turningstitch':name==='event'?'pulsechoir':'loopledger';
 if(phase==='reward')r.reward={gold:32,relic:'pulsebell',cards:['pulsebraid','loopflare','cinderorbit']};
 if(phase==='shop'){
  E.createShop(r);r.shop.relics=['pulsebell','ashdial'].map(id=>({id,cost:135,sold:false}));
  r.shop.cards=['inferno','ashloop','loopflare'].map((id,i)=>({id,cost:60+i*15,sold:false}));
 }
 if(phase==='chest')r.chest='loopcinder';
 if(name==='victory'||name==='defeat'){r.act=2;r.floor=11;r.stats.conversions=16;r.stats.fuelledTurns=8;r.stats.pulseLoops=3;r.stats.pulseReturns=2;r.stats.pulseTriggers=8;r.stats.kills=24;r.stats.burns=38;r.stats.rekindles=7;r.stats.battles=14;r.hp=name==='victory'?24:0;}
 if(name==='depth-relic')r.relics.push('cinderstamp');
 E.UI.run=r;E.UI.render();
 if(name==='temper'||name==='upgrade')E.UI.action('rest:'+name);
 if(['archive','chronicle','record','folio','codex','detail','bestiary'].includes(name))E.UI.action('glossary');
 if(name==='detail')document.querySelector('.glossary-entry').click();
 if(name==='relics'||name==='depth-relic')E.UI.action('relics');
 if(name==='depth-progress'){E.UI.action('glossary');document.querySelector('[data-glossary="depthProgress"]').click();}
 if(name==='achievements'){E.UI.meta.achievements=['first_journey','burn_1'];E.UI.action('achievements');}
 const tab=({bestiary:'enemy',folio:'relic',archive:'card',chronicle:'event'})[name];
 if(tab)document.querySelector('[data-glossary-tab="'+tab+'"]')?.click();
 if(name==='record')document.querySelector('[data-glossary="enemy:loopwarden"]').click();
 if(name==='bestiary'||name==='folio')document.querySelector('[data-glossary="'+(name==='folio'?'relic:loopcinder':'enemy:pulsewisp')+'"]').scrollIntoView({block:'center'});
}
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const report={created:new Date().toISOString(),browser:browser.version(),shots:[],errors:[],external:[],failed:[]};
 try{
  const edition=process.argv[2]||'before',file=process.argv[3]||(edition==='before'?'versions/v13.html':'versions/v14.html');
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
    await page.waitForTimeout(180);
    if(!['victory','defeat'].includes(name))await page.waitForFunction(()=>!document.querySelector('#toast.visible'),null,{timeout:18000});
    await page.waitForTimeout(110);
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
    const out='shots/v14-integration-art/'+edition+'/'+name+'-'+width+'.png';
    fs.mkdirSync(path.dirname(out),{recursive:true});
    await page.screenshot({path:out,animations:'disabled'});
    const layout=await page.evaluate(()=>{
     const audit='.hand .card,.combat-actions button,.status-row .status-icon,.intent,.shop-items article>button,.shop-relics .choice,.node-footer button,.reward-choice>button,.settings-actions button,.contender button,.folio-nav button,.map-node.reachable,.node-options>.choice,.rotate-overlay:not([hidden])';
     const rect=el=>el.getBoundingClientRect();
     const items=[...document.querySelectorAll(audit)].filter(el=>rect(el).width&&rect(el).height&&!el.closest('[inert]'));
     const outside=items.filter(el=>{const r=rect(el);return r.x< -1||r.y< -1||r.right>innerWidth+1||r.bottom>innerHeight+1}).map(el=>el.className);
     const hits=items.filter(el=>{
      const r=rect(el),top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      // A visible glossary modal intentionally places its backdrop above the
      // underlying map controls. Those controls cannot receive the pointer.
      return !el.contains(top)&&!top?.closest('.modal-backdrop');
     }).map(el=>el.className);
     const overflow=[...document.querySelectorAll('main,.shop-screen>section,.glossary-list,.modal,.hand')].filter(el=>!el.closest('[inert]')&&el.scrollWidth-el.clientWidth>2).map(el=>[el.className,el.scrollWidth-el.clientWidth]);
     return {checked:items.length,outside,hits,overflow};
    });
    report.shots.push({edition,name,layout,viewport:page.viewportSize(),file:out,bytes:fs.statSync(out).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex')});
   };
   if(width>height)await capture('menu');
   await page.evaluate(()=>{localStorage.setItem('emberspire.settings',JSON.stringify({muted:true,volume:.42,autoFullscreen:false}));const E=ES;E.UI.meta.tutorialSeen=true;const r=E.newRun('warden',909090,[],0);r.tutorial={active:false};r.current={id:'v9-review',type:'fight'};E.startBattle(r,['bat','sentry']);if(name==='depth-relic')r.relics.push('cinderstamp');
 E.UI.run=r;E.UI.render();});
   await capture('combat');
   if(width<height){
    report.rotation=await page.evaluate(()=>!document.querySelector('.rotate-overlay').hidden && document.querySelector('#app').inert);
    const turn=await page.evaluate(()=>ES.UI.run.battle.turn);
    await page.keyboard.press('Space');
    report.portraitBlocked=await page.evaluate(t=>document.querySelector('#overlay').inert&&ES.UI.run.battle.turn===t,turn);
    await page.setViewportSize({width:height,height:width});await page.waitForTimeout(350);await capture('resumed');
    report.resume=await page.evaluate(()=>document.querySelector('.rotate-overlay').hidden&&!document.querySelector('#app').inert&&!!document.querySelector('.combat'));
   }else{
    for(const name of (process.env.PLATES||('hand hand2 reward chest shop map map2 event event2 codex bestiary record folio '+ 'archive chronicle ' +'achievements weekly victory defeat'+(edition==='after'?' depth-hand depth-event depth-relic depth-progress':''))).split(' ')){
     await page.evaluate(stage,{name,seed:909090});await capture(name);
     if(['depth-relic','depth-progress','archive','chronicle','record','folio','codex','detail','relics','bestiary'].includes(name))await page.evaluate(()=>{ const close=document.querySelector('.modal [data-action="close"]'); if(close)close.click(); else ES.UI.action('close'); });
    }
   }
   await page.close();
  }
  const portraitRequested=!process.env.ART_WIDTH||process.env.ART_WIDTH==='390';
  if(!report.shots.length||(portraitRequested&&(!report.rotation||!report.resume||!report.portraitBlocked))||report.errors.length+report.failed.length+report.external.length)throw Error('check report');
 }catch(e){report.error=String(e.stack||e);process.exitCode=1}finally{await browser.close();fs.writeFileSync('reports/v14-integration-art-'+(process.argv[2]||'before')+'.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({shots:report.shots.length,errors:report.errors.length,external:report.external.length,failed:report.failed.length,error:report.error||null}));if(report.errors.length||report.external.length||report.failed.length)process.exitCode=1}
})();
