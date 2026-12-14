const {chromium}=require('../.tools/node_modules/playwright');
const path=require('node:path');
const assert=(value,message)=>{if(!value)throw Error(message);};
const target=process.argv[2]||'index.html';
const screens=['menu','select','map','combat','elite','boss-phase','reward','rest','event','shop','chest','interlude','lost','won','deck-modal','help-modal','card-detail','shop-remove-modal','rest-upgrade-modal'];
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:844,height:390}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('file://'+path.resolve(target));
 const result=await page.evaluate(screens=>{
  const E=window.ES,cases=[];let clock=100000;
  function setup(screen){
   E.UI.run=null;E.UI.menu();
   if(screen==='menu')return;
   if(screen==='select'){E.UI.action('select');E.UI.action('character:warden');return;}
   const r=E.newRun('warden',20261215,['herbalist','firepack','poisonpack','guardpack'],0);E.UI.run=r;
   if(screen==='map')r.phase='map';
   else if(screen==='combat'||screen==='deck-modal'){const n=r.map[0].find(x=>x.type==='fight');E.visit(r,n.id);}
   else if(screen==='elite'){r.current={type:'elite'};E.startBattle(r,['bellkeeper']);}
   else if(screen==='boss-phase'){r.act=2;r.current={type:'boss'};E.startBattle(r,['empress']);const e=r.battle.enemies[0];e.hp=Math.floor(e.maxHp*.45);e.intent=E.intent(e,r);}
   else if(screen==='reward'){r.phase='reward';r.current={type:'fight'};r.reward={cards:['kindle','needle','counter'],gold:22,relic:null};}
   else if(screen==='rest'||screen==='rest-upgrade-modal'){r.phase='rest';r.current={type:'rest'};}
   else if(screen==='event'){r.phase='event';r.current={type:'event'};r.event='ferry';r.gold=300;}
   else if(screen==='shop'||screen==='shop-remove-modal'){r.phase='shop';r.current={type:'shop'};r.gold=500;E.createShop(r);}
   else if(screen==='chest'){r.phase='chest';r.current={type:'chest'};r.chest='twinbell';}
   else if(screen==='interlude'){r.phase='interlude';r.act=2;}
   else if(screen==='lost'||screen==='won'){r.phase=screen;r.act=screen==='won'?2:1;r.floor=screen==='won'?11:7;r.deathCause='忘川织母';}
   E.UI.render();
   if(screen==='deck-modal')E.UI.action('deck');
   if(screen==='help-modal')E.UI.action('help');
   if(screen==='card-detail'){r.phase='reward';r.current={type:'fight'};r.reward={cards:['kindle','needle','counter'],gold:22,relic:null};E.UI.render();document.querySelector('.reward-choice .card').click();}
   if(screen==='shop-remove-modal')E.UI.action('remove');
   if(screen==='rest-upgrade-modal')E.UI.action('rest:upgrade');
  }
  function snap(){const r=E.UI.run;return JSON.stringify({run:r,meta:E.UI.meta});}
  for(const screen of screens){
   setup(screen);
   const actions=[...document.querySelectorAll('button[data-action]')].map((b,i)=>({action:b.dataset.action,occurrence:[...document.querySelectorAll('button[data-action]')].slice(0,i+1).filter(x=>x.dataset.action===b.dataset.action).length-1}));
   for(const item of actions)cases.push({screen,...item});
  }
  const commits=new Set(['start','node','reward','nextact','leave','rest','upgrade','event','buy','remove','removecard','chest','play','burn','empower','ultimate','end']);
  const failures=[];let attempted=0;
  for(const item of cases){
   setup(item.screen);clock+=221;Date.now=()=>clock;
   if(item.screen==='combat'||item.screen==='elite'||item.screen==='boss-phase'){const b=E.UI.run.battle;b.energy=9;if(item.action==='empower')b.ember=2;if(item.action==='ultimate')b.ember=6;E.UI.render();if(['play','burn'].includes(item.action)){const c=document.querySelector('.hand .card');if(c&&!c.classList.contains('selected'))c.click();}}
   if(item.screen==='rest'&&item.action==='rest:upgrade'){/* already on rest */}
   if(item.action==='removecard'||item.action.startsWith('removecard:'))E.UI.action('remove');
   const all=()=>[...document.querySelectorAll('button[data-action]')].filter(b=>b.dataset.action===item.action);
   const first=all()[item.occurrence]||all()[0];
   if(!first){failures.push({...item,error:'button disappeared during fixture setup'});continue;}
   attempted++;const before=snap();if(!first.disabled)first.click();const afterOne=snap();
   const again=all()[item.occurrence]||all()[0];if(again&&!again.disabled)again.click();const afterTwo=snap();
   const key=item.action.split(':')[0];if(commits.has(key)&&afterOne!==afterTwo)failures.push({...item,error:'double tap changed state twice'});
   if(!before)failures.push({...item,error:'snapshot failed'});
  }
  Date.now=()=>clock;return {attempted,commitCases:cases.filter(x=>commits.has(x.action.split(':')[0])).length,failures,uniqueActions:[...new Set(cases.map(x=>x.action.split(':')[0]))]};
 },screens);
 assert(result.attempted>0,'no buttons exercised');
 assert(result.failures.length===0,'rapid double tap failures: '+JSON.stringify(result.failures));
 assert(errors.length===0,'page errors: '+errors.join('; '));
 console.log('PASS '+target+': double-tapped '+result.attempted+' buttons across '+screens.length+' screens; '+result.commitCases+' state-changing controls guarded; actions '+result.uniqueActions.join(', '));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
