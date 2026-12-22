'use strict';
const {chromium}=require('../.tools/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
function stage({name,seed,char='warden'}){
 const E=ES;const m=E.UI.meta;m.tutorialSeen=true;
 Object.assign(m.codex,{cards:['cut','guard','pulsebraid','ashloop'],enemies:['pulsewisp','sentry'],events:['sealedember'],relics:['embercasket'],fuelledTurns:7,pulseLoops:3,pulseTriggers:8,conversions:19,milestones:['firstFuelLoop','firstPulseLoop']});
 Object.assign(m,{unlocks:['herbalist'],weeklyRecords:[{weekKey:E.weekKey(),seed:E.weeklySeed(E.weekKey()),attempts:4,wins:1,bestAct:2,bestFloor:12,fuelledTurns:7,pulseLoops:3,pulseTriggers:8,latestCharacter:'warden',latestResult:'won'},{weekKey:'2026-12-07',seed:E.weeklySeed('2026-12-07'),wins:1,attempts:3,bestAct:2,bestFloor:12,fuelledTurns:16,pulseLoops:5}]});
 if(name==='weekly'){E.UI.action('weekly');return}
  const r=E.newRun(char,seed,['herbalist','lamplighter','firepack','poisonpack','guardpack'],0);
 r.hp-=24;r.floor=4;r.lane=1;r.gold=234;r.relics=['pulsebell','loopcinder','ashdial'];r.tutorial={active:false};
 const phase=({archive:'map',chronicle:'map',folio:'map',record:'map',boss:'fight',boss2:'fight',trio:'fight',hand:'fight',hand2:'fight',temper:'rest',upgrade:'rest',codex:'map',bestiary:'map',detail:'map',map2:'map',event2:'event',relics:'map',achievements:'map',victory:'won',defeat:'lost'})[name]||name;
 if(name.endsWith('2')){r.act=2;r.map=E.generateMap(r);}
 r.map.slice(0,r.floor+1).forEach(row=>row[1].done=true);
 r.phase=phase;r.current={type:name.startsWith('boss')?'boss':phase,id:'art-'+name};
 if(phase==='fight'){
  E.startBattle(r,name.startsWith('boss')?[name==='boss2'?'empress':'kiln']:name==='trio'?['bat','sentry','scribe']:name==='hand2'?['loopwarden','pulsewisp']:['pulsewisp','sentry']);
  r.battle.hand=['pulsebraid','loopflare','cinderorbit','ashloop','emberpulse'].map((id,i)=>({...E.card(r,id),up:i===0||i===2}));
  r.battle.ember=4;r.battle.block=8;r.battle.status={strength:2,regen:1};
  r.battle.enemies[0].status={poison:4,burn:2};r.battle.fx=[];
 }
 if(phase==='event')r.event=name==='event'?'pulsechoir':'loopledger';
 if(phase==='reward')r.reward={gold:32,relic:'pulsebell',cards:['pulsebraid','loopflare','cinderorbit']};
 if(phase==='shop'){
  E.createShop(r);r.shop.relics=['pulsebell','ashdial'].map(id=>({id,cost:135,sold:false}));
  r.shop.cards=['inferno','ashloop','loopflare'].map((id,i)=>({id,cost:60+i*15,sold:false}));
 }
 if(phase==='chest')r.chest='loopcinder';
 if(name==='victory'||name==='defeat'){r.act=2;r.floor=11;r.stats.conversions=16;r.stats.fuelledTurns=8;r.stats.pulseLoops=3;r.stats.pulseTriggers=8;r.stats.kills=24;r.stats.burns=38;r.stats.rekindles=7;r.stats.battles=14;r.hp=name==='victory'?24:0;}
 E.UI.run=r;E.UI.render();
 if(name==='temper'||name==='upgrade')E.UI.action('rest:'+name);
 if(['archive','chronicle','record','folio','codex','detail','bestiary'].includes(name))E.UI.action('glossary');
 if(name==='detail')document.querySelector('.glossary-entry').click();
 if(name==='relics')E.UI.action('relics');
 if(name==='achievements'){E.UI.meta.achievements=['first_journey','burn_1'];E.UI.action('achievements');}
 const tab=({bestiary:'enemy',folio:'relic',archive:'card',chronicle:'event'})[name];
 if(tab)document.querySelector('[data-glossary-tab="'+tab+'"]')?.click();
 if(name==='record')document.querySelector('[data-glossary="enemy:loopwarden"]').click();
 if(name==='bestiary'||name==='folio')document.querySelector('[data-glossary="'+(name==='folio'?'relic:loopcinder':'enemy:pulsewisp')+'"]').scrollIntoView({block:'center'});
}
if(require.main===module)(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const report={created:new Date().toISOString(),browser:browser.version(),shots:[],errors:[],external:[],failed:[]};
 try{
  const edition=process.argv[2]||'before',file=process.argv[3]||(edition==='before'?'versions/v18.html':'shots/v19-art/ember-spire-single.html');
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
     for(const el of document.querySelectorAll('main.scene,.reward-choice .card-art,.node-illustration,.map-note')){
      for(const [,src] of getComputedStyle(el).backgroundImage.matchAll(/url\("([^"]+)"\)/g)){
       const im=new Image();im.src=src;images.push(im);
      }
     }
     await Promise.all(images.map(im=>{im.loading='eager';return im.decode()}));
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    });
    if(name==='reward')await page.waitForTimeout(750);
    const out='shots/v19-art/'+edition+'/'+name+'-'+width+'.png';
    fs.mkdirSync(path.dirname(out),{recursive:true});
    await page.screenshot({path:out,animations:'disabled'});
    const layout=await page.evaluate(()=>{
     const audit='.topbar button,.interlude>button,.hand .card,.combat-actions button,.status-row .status-icon,.intent,.shop-items article>button,.shop-relics .choice,.node-footer button,.reward-choice>button,.settings-actions button,.contender button,.folio-nav button,.map-node.reachable,.node-options>.choice,.rotate-overlay:not([hidden])';
     const rect=el=>el.getBoundingClientRect();
     const items=[...document.querySelectorAll(audit)].filter(el=>rect(el).width&&rect(el).height&&!el.closest('[inert]'));
     const outside=items.filter(el=>{const r=rect(el);return r.x< -1||r.y< -1||r.right>innerWidth+1||r.bottom>innerHeight+1}).map(el=>el.className);
     const hits=items.filter(el=>{
      const r=rect(el),top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      // A visible glossary modal intentionally places its backdrop above the
      // underlying map controls. Those controls cannot receive the pointer.
      if(!el.contains(top)&&!top?.closest('.modal-backdrop'))return true;
       if(el.matches('.intent'))for(const fraction of [.15,.85]){const edge=document.elementFromPoint(r.x+r.width*fraction,r.y+r.height/2);if(!el.contains(edge)&&!edge?.closest('.modal-backdrop'))return true;}
       return false;
     }).map(el=>el.className);
     const overflow=[...document.querySelectorAll('main,.shop-screen>section,.glossary-list,.modal,.hand')].filter(el=>!el.closest('[inert]')&&el.scrollWidth-el.clientWidth>2).map(el=>[el.className,el.scrollWidth-el.clientWidth]);
     const geometry=selector=>[...document.querySelectorAll(selector)].filter(el=>{const r=rect(el);return r.width>0&&r.height>0&&getComputedStyle(el).display!=='none'}).map(el=>{const r=rect(el),q=getComputedStyle(el);return {selector,class:String(el.className||''),key:el.dataset.portrait||el.dataset.cardId||el.dataset.action||null,rect:[r.x,r.y,r.width,r.height].map(v=>+v.toFixed(1)),areaRatio:+(r.width*r.height/(innerWidth*innerHeight)).toFixed(4),font:q.fontSize,weight:q.fontWeight,color:q.color,background:q.backgroundColor,filter:q.filter,backdrop:q.backdropFilter,blend:q.mixBlendMode,shadow:q.boxShadow,display:q.display,position:q.position,flex:q.flex,zIndex:q.zIndex,fit:q.objectFit,opacity:q.opacity,text:(el.innerText||'').trim().replace(/\s+/g,' ').slice(0,60),natural:el.tagName==='IMG'?[el.naturalWidth,el.naturalHeight]:undefined}});
     const selectors=['.hero .portrait','.enemy .portrait','.hero .portrait>img','.enemy .portrait>img','.intent','.battle-caption','.topbar','.resources','.combat-actions','.hand .card','.hand .card-art','.hand .card-art img','.shop-screen .card-art','.reward-choice .card-art','.card-grade','.map-screen','.map-scroll','.map-row','.map-node','.map-note','.node-screen>section','.node-illustration','.shop-items','.glossary-list','.folio-nav','.modal','.node-options>.choice','.shop-items article','.shop-relics>.choice','.journey-hero','.glossary-entry'];
     const actors=selectors.flatMap(geometry);
     const costly=[...document.querySelectorAll('main.scene *')].flatMap(el=>{const r=rect(el),q=getComputedStyle(el);if(!r.width||!r.height||q.display==='none'||(q.filter==='none'&&q.backdropFilter==='none'&&q.mixBlendMode==='normal'))return [];return [{tag:el.tagName,cls:String(el.className||''),parent:String(el.parentElement?.className||''),id:String(el.id||''),rect:[+r.x.toFixed(1),+r.y.toFixed(1),+r.width.toFixed(1),+r.height.toFixed(1)],pixels:Math.round(r.width*r.height),filter:q.filter,backdrop:q.backdropFilter,blend:q.mixBlendMode}];}).sort((a,b)=>b.pixels-a.pixels);
     const surfaces=[...document.querySelectorAll('main.scene,.combat-ambient,.battlefield,.hero .portrait,.enemy .portrait,.map-screen,.node-illustration,.journey-hero')].flatMap(el=>['before','after'].flatMap(p=>{const q=getComputedStyle(el,'::'+p),r=rect(el);return q.content==='none'||q.content==='normal'?[]:[{host:String(el.className||el.tagName),pseudo:p,rect:[+r.x.toFixed(1),+r.y.toFixed(1),+r.width.toFixed(1),+r.height.toFixed(1)],filter:q.filter,backdrop:q.backdropFilter,blend:q.mixBlendMode,shadow:q.boxShadow,background:String(q.backgroundImage).slice(0,220),color:q.color,opacity:q.opacity}]}));
     return {checked:items.length,outside,hits,overflow,actors,costly:costly.slice(0,20),surfaces};
    });
    let interaction=null;if(name==='codex')interaction=await page.evaluate(()=>{const nav=document.querySelector('.folio-nav'),list=document.querySelector('.glossary-list'),modal=document.querySelector('.modal');return {navRect:nav&&(()=>{const r=nav.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})(),listRect:list&&(()=>{const r=list.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})(),navInsideHeader:!!nav?.closest('.modal>header'),navVisible:!!nav&&getComputedStyle(nav).display!=='none',horizontalOverflow:!!list&&list.scrollWidth-list.clientWidth>2,modalScrollHeight:modal?.scrollHeight,viewportHeight:innerHeight}});
    report.shots.push({edition,name,layout,interaction,viewport:page.viewportSize(),file:out,bytes:fs.statSync(out).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex')});
   };
   if(width>height)await capture('menu');
   await page.evaluate(()=>{localStorage.setItem('emberspire.settings',JSON.stringify({muted:true,volume:.42,autoFullscreen:false}));const E=ES;E.UI.meta.tutorialSeen=true;const r=E.newRun('warden',909090,[],0);r.tutorial={active:false};r.current={id:'v9-review',type:'fight'};E.startBattle(r,['bat','sentry']);E.UI.run=r;E.UI.render();});
   await capture('combat');
   if(width<height){
    report.rotation=await page.evaluate(()=>!document.querySelector('.rotate-overlay').hidden && document.querySelector('#app').inert);
    const turn=await page.evaluate(()=>ES.UI.run.battle.turn);
    await page.keyboard.press('Space');
    report.portraitBlocked=await page.evaluate(t=>document.querySelector('#overlay').inert&&ES.UI.run.battle.turn===t,turn);
    await page.setViewportSize({width:height,height:width});await page.waitForTimeout(350);await capture('resumed');
    report.resume=await page.evaluate(()=>document.querySelector('.rotate-overlay').hidden&&!document.querySelector('#app').inert&&!!document.querySelector('.combat'));
   }else{
    for(const name of (process.env.PLATES||('hand hand2 boss boss2 trio map map2 interlude event event2 shop reward victory defeat codex bestiary detail')).split(' ')){
     await page.evaluate(stage,{name,seed:909090});await capture(name);
     if(['archive','chronicle','record','folio','codex','detail','relics','bestiary'].includes(name))await page.evaluate(()=>{ const close=document.querySelector('.modal [data-action="close"]'); if(close)close.click(); else ES.UI.action('close'); });
    }
   }
   await page.close();
  }
  const portraitRequested=!process.env.ART_WIDTH||process.env.ART_WIDTH==='390';
  if(!report.shots.length||(portraitRequested&&(!report.rotation||!report.resume||!report.portraitBlocked))||report.errors.length+report.failed.length+report.external.length)throw Error('check report');
 }catch(e){report.error=String(e.stack||e);process.exitCode=1}finally{await browser.close();fs.writeFileSync(process.env.ART_REPORT||('reports/v19-art-'+(process.argv[2]||'before')+'.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({shots:report.shots.length,errors:report.errors.length,external:report.external.length,failed:report.failed.length,error:report.error||null}));if(report.errors.length||report.external.length||report.failed.length)process.exitCode=1}
})();

module.exports={stage};
