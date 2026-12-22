(function(E){
 'use strict';
 const phases=['map','battle','reward','rest','shop','event','chest','interlude','won','lost'];
 const finite=v=>typeof v==='number'&&Number.isFinite(v);
 const emptyMeta=()=>({shards:25,unlocks:[],runs:0,wins:0,achievements:[],history:[],weeklyRecords:[],unlockedAscension:0,selectedAscension:0,ascensionClears:[],characterClears:{},totalBurns:0,totalDamage:0,totalKills:0,poisonKills:0,noDamageBossClears:0,maxRelics:0,maxTempered:0,maxAct:1,longestWinningTurns:0,seededRuns:0,codex:{cards:[],relics:[],events:[],enemies:[],fuelledRuns:0,fuelledTurns:0,conversions:0,pulseTriggers:0,pulseLoops:0,pulseReturns:0,milestones:[]}});
 E.store={get:(k,fallback)=>{try{const x=JSON.parse(localStorage.getItem('emberspire.'+k));return x===null?fallback:x;}catch(e){return fallback;}},set:(k,v)=>{try{localStorage.setItem('emberspire.'+k,JSON.stringify(v));return true;}catch(e){return false;}}};
 const cardValid=c=>c&&typeof c.uid==='string'&&!!E.cards[c.id]&&typeof c.up==='boolean';
 E.migrateSave=r=>{
  if(!r||typeof r!=='object')return null;const sourceVersion=r.saveVersion||r.version;if(![1,2,3].includes(sourceVersion))return null;
  if(sourceVersion===1){if(r.phase==='event'&&!E.events.some(e=>e.id===r.event))r.phase='map';if(r.phase==='shop'&&!r.shop)r.phase='map';r.eventsSeen=[];r.removals=0;r.deathCause='';r.difficulty=0;r.unlocks=Array.isArray(r.unlocks)?r.unlocks:[];}
  if(sourceVersion<=2&&!r.challenge)r.challenge=null;
  r.saveVersion=E.SAVE_VERSION;r.version=E.SAVE_VERSION;
  if(!Array.isArray(r.eventsSeen))r.eventsSeen=[];if(!finite(r.removals))r.removals=0;if(!Array.isArray(r.unlocks))r.unlocks=[];
  r.difficulty=Math.max(0,Math.min(5,Math.floor(Number(r.difficulty)||0)));
  if(!finite(r.seed))r.seed=finite(r.rng)?r.rng>>>0:Date.now()>>>0;else r.seed=r.seed>>>0;
  if(!finite(r.started))r.started=Date.now();r.noDamageBossClears=finite(r.noDamageBossClears)?r.noDamageBossClears:0;if(typeof r.bossDamageTaken==='boolean')r.bossDamageTaken=r.bossDamageTaken;else r.bossDamageTaken=r.phase==='battle'&&!!(r.current&&r.current.type==='boss');r.bossClearRecorded=!!r.bossClearRecorded;
  r.stats=r.stats||{};for(const key of ['damage','burns','turns','battles','kills','poisonKills','empowers','rekindles','recovered','conversions','fuelledConversions','fuelledTurns','pulseTriggers','pulseLoops','pulseReturns'])if(!finite(r.stats[key]))r.stats[key]=0;
  r.codexSeen=r.codexSeen&&typeof r.codexSeen==='object'?r.codexSeen:{};r.codexSeen.enemies=Array.isArray(r.codexSeen.enemies)?r.codexSeen.enemies.filter(id=>typeof id==='string'&&E.enemies[id]):[];
  if(r.battle){const b=r.battle;b.powers=b.powers||{};b.status=b.status||{};b.discard=b.discard||[];b.exhaust=b.exhaust||[];b.fx=[];b.log=b.log||[];b.burnsTotal=b.burnsTotal||0;b.previousBurns=b.previousBurns||0;b.attacksThisTurn=b.attacksThisTurn||0;b.burnedUids=Array.isArray(b.burnedUids)?b.burnedUids.filter(uid=>typeof uid==='string'&&b.exhaust.some(c=>c.uid===uid)):[];b.rekindledThisTurn=!!b.rekindledThisTurn;for(const key of ['pulseReadyTurn','pulseEchoArmedTurn','pulseEchoBurnTurn','pulsebellTurn','loopcinderTurn','ashdialTurn','fuelledPulseTurn','fuelledRecoveryTurn','recoveredFuelPulseTurn','pulseReturnTurn','cinderstampTurn','recoveryCounterTurn','pulsefuseTurn','returnCounterTurn','wickRelayTurn','v17PulsewardTurn','v19RatchetTurn'])if(!finite(b[key]))b[key]=0;if(![true,false,'flare','rekindle'].includes(b.empower))b.empower=false;b.enemies&&b.enemies.forEach(e=>{e.status=e.status||{};e.ascension=r.difficulty;});}
  if(r.battle)r.battle.links=E.activeSynergies(r).map(link=>link.id);
  E.bindBoonEvent(r);
  return r;
 };
 E.validSave=r=>{
  if(!r||!E.characters[r.char]||!phases.includes(r.phase)||![1,2].includes(r.act)||!finite(r.hp)||!finite(r.maxHp)||r.maxHp<1||r.hp<0||r.hp>r.maxHp||!finite(r.gold)||r.gold<0||!finite(r.rng)||!finite(r.serial)||!finite(r.floor)||!finite(r.lane))return false;
  if(r.challenge!==undefined&&r.challenge!==null&&(!r.challenge||r.challenge.type!=='weekly'||typeof r.challenge.weekKey!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.challenge.weekKey)||r.challenge.seed!==(r.seed>>>0)))return false;
  if(!Array.isArray(r.deck)||r.deck.some(c=>!cardValid(c))||!Array.isArray(r.relics)||r.relics.some(id=>!E.relics[id])||!Array.isArray(r.map)||!r.map.length||r.map.some(row=>!Array.isArray(row)||!row.length||row.some(n=>!n||!finite(n.row)||!finite(n.lane)||typeof n.id!=='string'||!['fight','elite','boss','rest','shop','event','chest'].includes(n.type))))return false;
  if(!r.stats||['damage','burns','turns','battles','kills','poisonKills'].some(k=>!finite(r.stats[k])))return false;
  if(r.phase!=='map'&&r.phase!=='interlude'&&!['won','lost'].includes(r.phase)&&(!r.current||!r.current.type))return false;
  if(r.phase==='battle'){const b=r.battle;if(!b||!finite(b.energy)||!finite(b.ember)||!finite(b.block)||!finite(b.turn)||!b.status||!b.powers||!Array.isArray(b.enemies)||!b.enemies.length||b.enemies.some(e=>!e||!E.enemies[e.id]||!finite(e.hp)||!finite(e.maxHp)||!finite(e.block)||!finite(e.step)||typeof e.uid!=='string'||!e.intent||!e.status))return false;for(const p of ['hand','draw','discard','exhaust'])if(!Array.isArray(b[p])||b[p].some(c=>!cardValid(c)))return false;}
  if(r.phase==='reward'&&(!r.reward||!Array.isArray(r.reward.cards)||r.reward.cards.some(id=>!E.cards[id])))return false;
  if(r.phase==='event'&&!E.events.some(e=>e.id===r.event))return false;
  if(r.boons!==undefined&&!Array.isArray(r.boons))return false;
  const boons=r.boons||[],pending=E.boonEvent(r);
  const acts=boons.map(id=>E.boonEvents.find(ev=>ev.choices.some(c=>c.id===id))?.act);
  if(acts.some((act,i)=>!act||act<=acts[i-1])||(acts.length&&r.act!==2))return false;
  if(pending&&(pending.act!==r.act||r.current.type!=='boss'||acts.includes(r.act)))return false;
  if(acts.includes(2)!==!!r.current?.finale)return false;
  if(r.current?.finale){
   const choice=E.boons[boons[boons.length-1]];
   if(!['battle','won','lost'].includes(r.phase)||r.current.type!=='elite'||r.current.variant!==choice.variant||r.battle?.enemies?.[0]?.id!==choice.enemy)return false;
  }
  if(r.phase==='battle'&&r.battle.enemies.some(e=>{
   if(e.variant&&!Object.hasOwn(E.eliteModifiers,e.variant))return true;
   if(e.variant==='briar')return !Number.isInteger(e.briar)||e.briar<0||e.briar>(e.status.thorns||0);
   if(e.variant==='hourglass')return !Number.isInteger(e.rageAt)||(e.hp>0&&e.rageAt<=r.battle.turn);
   if(e.variant==='levy')return typeof e.levyPaid!=='boolean';
   if(e.variant==='fireveil')return !Number.isInteger(e.veil)||e.veil<0||e.veil>2;
   return false;
  }))return false;
  if(r.phase==='shop'&&(!r.shop||!Array.isArray(r.shop.cards)||r.shop.cards.some(c=>!E.cards[c.id]||!finite(c.cost))||!Array.isArray(r.shop.relics)||r.shop.relics.some(x=>!E.relics[x.id]||!finite(x.cost))))return false;
  return true;
 };
 E.loadRun=()=>{try{const r=E.migrateSave(E.store.get('run',null));if(!E.validSave(r)){E.store.set('run',null);return null;}E.save(r);return r;}catch(e){E.store.set('run',null);return null;}};
 E.save=r=>{r.saveVersion=E.SAVE_VERSION;return E.store.set('run',r);};
 E.loadMeta=()=>{
  const raw=E.store.get('meta',null);if(!raw||!Array.isArray(raw.unlocks)||!finite(raw.shards)||raw.shards<0)return emptyMeta();
  const m=Object.assign(emptyMeta(),raw);m.unlocks=m.unlocks.filter(id=>E.unlocks.some(u=>u.id===id));
  for(const key of ['runs','wins','totalBurns','totalDamage','totalKills','poisonKills','noDamageBossClears','maxRelics','maxTempered','seededRuns'])m[key]=finite(m[key])&&m[key]>=0?m[key]:0;
  m.maxAct=finite(m.maxAct)?Math.max(1,Math.min(2,m.maxAct)):1;m.longestWinningTurns=finite(m.longestWinningTurns)?Math.max(0,m.longestWinningTurns):0;
  m.achievements=Array.isArray(m.achievements)?Array.from(new Set(m.achievements.filter(x=>typeof x==='string'))):[];
  m.history=Array.isArray(m.history)?m.history.filter(h=>h&&typeof h==='object'&&E.characters[h.char]&&finite(h.seed)&&['won','lost'].includes(h.result)).slice(0,20):[];
  m.ascensionClears=Array.isArray(m.ascensionClears)?Array.from(new Set(m.ascensionClears.filter(x=>Number.isInteger(x)&&x>=1&&x<=5))):[];
  m.unlockedAscension=Math.max(0,Math.min(5,Math.floor(Number(m.unlockedAscension)||0)));m.selectedAscension=Math.max(0,Math.min(m.unlockedAscension,Math.floor(Number(m.selectedAscension)||0)));
  m.characterClears=m.characterClears&&typeof m.characterClears==='object'&&!Array.isArray(m.characterClears)?m.characterClears:{};for(const id of Object.keys(E.characters))m.characterClears[id]=finite(m.characterClears[id])&&m.characterClears[id]>=0?m.characterClears[id]:0;
  m.weeklyRecords=Array.isArray(m.weeklyRecords)?m.weeklyRecords.filter(x=>x&&typeof x.weekKey==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.weekKey)&&finite(x.seed)&&finite(x.attempts)&&finite(x.wins)).map(x=>({weekKey:x.weekKey,seed:x.seed>>>0,attempts:Math.max(0,Math.floor(x.attempts)),wins:Math.max(0,Math.floor(x.wins)),bestAct:Math.max(1,Math.min(2,Math.floor(Number(x.bestAct)||1))),bestFloor:Math.max(0,Math.min(12,Math.floor(Number(x.bestFloor)||0))),latestResult:['won','lost'].includes(x.latestResult)?x.latestResult:'',latestCharacter:E.characters[x.latestCharacter]?x.latestCharacter:'',fuelledTurns:finite(x.fuelledTurns)?Math.max(0,Math.floor(x.fuelledTurns)):0,pulseLoops:finite(x.pulseLoops)?Math.max(0,Math.floor(x.pulseLoops)):0,pulseReturns:finite(x.pulseReturns)?Math.max(0,Math.floor(x.pulseReturns)):0})).sort((a,b)=>b.weekKey.localeCompare(a.weekKey)).slice(0,12):[];
  const oldCodex=m.codex&&typeof m.codex==='object'&&!Array.isArray(m.codex)?m.codex:{};
  const known=(values,source)=>Array.isArray(values)?Array.from(new Set(values.filter(id=>typeof id==='string'&&source[id]))):[];
  m.codex={cards:known(oldCodex.cards,E.cards),relics:known(oldCodex.relics,E.relics),events:known(oldCodex.events,Object.fromEntries(E.events.filter(e=>!e.requiresFlag).map(e=>[e.id,true]))),enemies:known(oldCodex.enemies,E.enemies),fuelledRuns:Math.max(0,Math.floor(Number(oldCodex.fuelledRuns)||0)),fuelledTurns:Math.max(0,Math.floor(Number(oldCodex.fuelledTurns)||0)),conversions:Math.max(0,Math.floor(Number(oldCodex.conversions)||0)),pulseTriggers:Math.max(0,Math.floor(Number(oldCodex.pulseTriggers)||0)),pulseLoops:Math.max(0,Math.floor(Number(oldCodex.pulseLoops)||0)),pulseReturns:Math.max(0,Math.floor(Number(oldCodex.pulseReturns)||0)),milestones:Array.isArray(oldCodex.milestones)?Array.from(new Set(oldCodex.milestones.filter(id=>['firstFuelLoop','tenFuelLoops','firstPulseLoop','tenPulseLoops','firstPulseReturn','tenPulseReturns','sixV18Cards','sixV19Cards','allV19Content'].includes(id)))):[]};
  return m;
 };
 // V19 discovery is derived from known IDs, never a separately saved counter.
 const tally=value=>Number.isFinite(Number(value))?Math.max(0,Math.floor(Number(value))):0;
 E.codexProgress=codex=>{
  const c=codex||E.loadMeta().codex||{},result={},known={};
  const sources={cards:E.cards,relics:E.relics,events:Object.fromEntries(E.events.filter(e=>!e.requiresFlag).map(e=>[e.id,e])),enemies:E.enemies};
  for(const [kind,source] of Object.entries(sources)){
   known[kind]=new Set((Array.isArray(c[kind])?c[kind]:[]).filter(id=>typeof id==='string'&&source[id]));
   result[kind]={found:known[kind].size,total:Object.keys(source).length};
  }
  for(const version of [15,16,17,18,19]){
   const ids=Object.values(E.cards).filter(card=>card['v'+version+'Card']).map(card=>card.id);
   result['v'+version]={found:ids.filter(id=>known.cards.has(id)).length,total:ids.length};
  }
  for(const kind of ['relics','events','enemies']){
   const flag={relics:'v19Relic',events:'v19Event',enemies:'v19Enemy'}[kind],ids=Object.values(sources[kind]).filter(item=>item[flag]).map(item=>item.id);
   result.v19[kind]={found:ids.filter(id=>known[kind].has(id)).length,total:ids.length};
  }
  for(const key of ['fuelledTurns','pulseTriggers','pulseLoops','pulseReturns'])result[key]=tally(c[key]);
  return Object.assign(result,{fuelledGoal:10,pulseGoal:10,pulseReturnGoal:10,milestones:Array.isArray(c.milestones)?[...new Set(c.milestones.filter(id=>typeof id==='string'))]:[]});
 };
 E.depthMilestones=Object.freeze([
  {id:'firstFuelLoop',name:'初识回炼',goal:1,type:'fuel'},{id:'tenFuelLoops',name:'十次续火',goal:10,type:'fuel'},
  {id:'firstPulseLoop',name:'脉环初鸣',goal:1,type:'pulse'},{id:'tenPulseLoops',name:'十次回声',goal:10,type:'pulse'},
  {id:'firstPulseReturn',name:'脉回初见',goal:1,type:'pulseReturn'},{id:'tenPulseReturns',name:'十回脉归',goal:10,type:'pulseReturn'},
  {id:'sixV18Cards',name:'回潮六拍',goal:6,type:'cards',version:18},
  {id:'sixV19Cards',name:'脉回余响',goal:6,type:'cards',version:19},
  {id:'allV19Content',name:'续拍全录',goal:12,type:'v19Content'}
 ]);
 E.depthProgress=meta=>{
  const m=meta||E.loadMeta(),codex=E.codexProgress(m.codex),c=m.codex||{},weekKey=E.weekKey(),record=(m.weeklyRecords||[]).find(x=>x.weekKey===weekKey);
  const milestones=E.depthMilestones.map(x=>{
   const current=x.type==='cards'?codex['v'+x.version].found:x.type==='v19Content'?codex.v19.found+['relics','events','enemies'].reduce((n,k)=>n+codex.v19[k].found,0):x.type==='pulse'?codex.pulseLoops:x.type==='pulseReturn'?codex.pulseReturns:codex.fuelledTurns;
   return {id:x.id,name:x.name,goal:x.goal,current:Math.min(x.goal,current),done:codex.milestones.includes(x.id)||current>=x.goal};
  });
  const unseen=(kind,items)=>items.find(item=>!Array.isArray(c[kind])||!c[kind].includes(item.id));
  const card=unseen('cards',Object.values(E.cards).filter(card=>card.v19Card));
  let next=card?{kind:'card',id:card.id,character:card.character,label:'V19 · 以'+E.characters[card.character].name+'发现「'+card.name+'」（'+codex.v19.found+'/'+codex.v19.total+'）'}:null;
  for(const [kind,source,flag,label] of [['relics',E.relics,'v19Relic','遗物'],['events',E.events,'v19Event','奇遇'],['enemies',E.enemies,'v19Enemy','敌人']]){
   if(next)break;const item=unseen(kind,Object.values(source).filter(item=>item[flag]));
   if(item)next={kind,id:item.id,label:'V19 · 收录'+label+'「'+item.name+'」（'+codex.v19[kind].found+'/'+codex.v19[kind].total+'）'};
  }
  if(!next)for(const version of [18,17,16,15]){
   const item=unseen('cards',Object.values(E.cards).filter(card=>card['v'+version+'Card']));
   if(item){next={kind:'card',id:item.id,character:item.character,label:'V'+version+' · 以'+E.characters[item.character].name+'发现「'+item.name+'」'};break;}
  }
  const pending=milestones.find(x=>!x.done),weeklyGoal=(record?.wins||0)<1?'本周目标：赢得1场挑战':(record?.bestFloor||0)<12?'本周目标：再前进到第12层':'本周目标：换一位角色重走固定种子';
  if(!next)next=pending?{kind:'milestone',id:pending.id,label:'完成「'+pending.name+'」（'+pending.current+'/'+pending.goal+'）'}:{kind:'weekly',id:weekKey,label:weeklyGoal};
  return {codex,milestones,nextGoal:next.label,nextTarget:next,v19:{...codex.v19,complete:milestones.find(x=>x.id==='allV19Content').done},weekly:{weekKey,seed:E.weeklySeed(weekKey),attempts:tally(record?.attempts),wins:tally(record?.wins),bestAct:record?.bestAct||1,bestFloor:tally(record?.bestFloor),fuelledTurns:tally(record?.fuelledTurns),pulseLoops:tally(record?.pulseLoops),pulseReturns:tally(record?.pulseReturns),nextGoal:weeklyGoal}};
 };
 // Presentation may place this compact text in every scene without storing progress.
 E.depthGoalText=meta=>'下一目标：'+E.depthProgress(meta).nextGoal;
 E.cardKeywords.depthProgress={name:'藏火进度',get one(){const p=E.depthProgress();return '图鉴已藏'+p.codex.cards.found+'/'+p.codex.cards.total+'张牌；回炼/脉环/脉回 '+p.milestones.filter(x=>x.done).length+'/'+p.milestones.length+'；'+E.depthGoalText();},get detail(){const p=E.depthProgress(),c=p.codex,w=p.weekly;return '结算旅程后收录牌组、遗物、已访奇遇与遇见的敌人：'+c.cards.found+'/'+c.cards.total+'牌，'+c.relics.found+'/'+c.relics.total+'遗物，'+c.events.found+'/'+c.events.total+'奇遇，'+c.enemies.found+'/'+c.enemies.total+'敌人；V19角色牌 '+c.v19.found+'/'+c.v19.total+'、遗物 '+c.v19.relics.found+'/'+c.v19.relics.total+'、奇遇 '+c.v19.events.found+'/'+c.v19.events.total+'、敌人 '+c.v19.enemies.found+'/'+c.v19.enemies.total+'；V18角色牌 '+c.v18.found+'/'+c.v18.total+'、V17角色牌 '+c.v17.found+'/'+c.v17.total+'、V16角色牌 '+c.v16.found+'/'+c.v16.total+'（V15角色牌仍计入总图鉴）。回炼、脉环与脉回进度：'+p.milestones.map(x=>x.name+' '+x.current+'/'+x.goal+(x.done?'（已达成）':'')).join('；')+'。脉回要求同回合先燃牌、实际转化触发脉冲，再成功回收燃牌；仅成功回收时记1次，烈燃/回燃支付不算实际转化。'+w.weekKey+'本周燃痕：'+w.attempts+'次挑战，'+w.wins+'场胜利，最远第'+w.bestAct+'幕'+w.bestFloor+'层，完成'+w.fuelledTurns+'次回炼、'+w.pulseLoops+'次脉环、'+w.pulseReturns+'次脉回。'+E.depthGoalText()+'；'+w.nextGoal+'。进度仅保存在本机。';}};
 E.recordCodex=(r,m)=>{const codex=m.codex=Object.assign(emptyMeta().codex,m.codex||{});for(const k of ['fuelledRuns','fuelledTurns','conversions','pulseTriggers','pulseLoops','pulseReturns'])codex[k]=tally(codex[k]);const before={cards:codex.cards.length,relics:codex.relics.length,events:codex.events.length,enemies:codex.enemies.length};
  const add=(list,values,source)=>{for(const id of values||[])if(typeof id==='string'&&source[id]&&!list.includes(id))list.push(id);};
  add(codex.cards,(r.deck||[]).map(card=>card.id),E.cards);add(codex.relics,r.relics,E.relics);add(codex.events,r.eventsSeen,Object.fromEntries(E.events.filter(e=>!e.requiresFlag).map(e=>[e.id,true])));add(codex.enemies,r.codexSeen&&r.codexSeen.enemies,E.enemies);
  codex.conversions+=Math.max(0,Math.floor(Number(r.stats&&r.stats.conversions)||0));codex.fuelledTurns+=Math.max(0,Math.floor(Number(r.stats&&r.stats.fuelledTurns)||0));codex.pulseTriggers+=Math.max(0,Math.floor(Number(r.stats&&r.stats.pulseTriggers)||0));codex.pulseLoops+=Math.max(0,Math.floor(Number(r.stats&&r.stats.pulseLoops)||0));codex.pulseReturns+=Math.max(0,Math.floor(Number(r.stats&&r.stats.pulseReturns)||0));if((r.stats&&r.stats.fuelledTurns)>0)codex.fuelledRuns++;
  const v19=E.codexProgress(codex).v19;if(v19.found===v19.total&&!codex.milestones.includes('sixV19Cards'))codex.milestones.push('sixV19Cards');if(v19.found+['relics','events','enemies'].reduce((n,k)=>n+v19[k].found,0)===12&&!codex.milestones.includes('allV19Content'))codex.milestones.push('allV19Content');
  if(E.codexProgress(codex).v18.found===6&&!codex.milestones.includes('sixV18Cards'))codex.milestones.push('sixV18Cards');if(codex.fuelledTurns>=1&&!codex.milestones.includes('firstFuelLoop'))codex.milestones.push('firstFuelLoop');if(codex.fuelledTurns>=10&&!codex.milestones.includes('tenFuelLoops'))codex.milestones.push('tenFuelLoops');if(codex.pulseLoops>=1&&!codex.milestones.includes('firstPulseLoop'))codex.milestones.push('firstPulseLoop');if(codex.pulseLoops>=10&&!codex.milestones.includes('tenPulseLoops'))codex.milestones.push('tenPulseLoops');if(codex.pulseReturns>=1&&!codex.milestones.includes('firstPulseReturn'))codex.milestones.push('firstPulseReturn');if(codex.pulseReturns>=10&&!codex.milestones.includes('tenPulseReturns'))codex.milestones.push('tenPulseReturns');
  return {new:{cards:codex.cards.length-before.cards,relics:codex.relics.length-before.relics,events:codex.events.length-before.events,enemies:codex.enemies.length-before.enemies},progress:E.codexProgress(codex)};
 };
 // Recaps are optional additions to schema 2; previous history entries stay readable.
 E.buildRecap=(r,meta)=>{
  const counts={ember:0,poison:0,guard:0,neutral:0},cards={},tags={};
  for(const c of r.deck||[]){const d=E.cards[c.id];if(!d)continue;counts[d.neutral?'neutral':d.arch]=(counts[d.neutral?'neutral':d.arch]||0)+1;const item=cards[c.id]||(cards[c.id]={id:c.id,count:0,upgraded:0,tempered:0});item.count++;if(c.up)item.upgraded++;if(c.temper)item.tempered++;for(const tag of d.tags||[])tags[tag]=(tags[tag]||0)+1;}
  const score=c=>{const d=E.cards[c.id];return ({'传说':6,'稀有':4,'普通':2,'初始':0,'废牌':-5}[d.rarity]||0)+c.upgraded+c.tempered+c.count*.1;};
  const keyCards=Object.values(cards).sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id)).slice(0,4);
  const stats=r.stats||{},boons=(r.boons||[]).slice(),links=E.activeSynergies(r).map(x=>x.id);
  const highlights=boons.map(id=>({name:E.boons[id].title,count:1}));
  const cardTags=Object.keys(tags).sort((a,b)=>tags[b]-tags[a]||a.localeCompare(b)).slice(0,2).map(name=>({name,count:tags[name]}));
  const progress=E.codexProgress(meta&&meta.codex),codexTag={name:'图鉴 '+progress.cards.found+'/'+progress.cards.total+'牌 · '+progress.relics.found+'/'+progress.relics.total+'遗物 · '+progress.events.found+'/'+progress.events.total+'奇遇 · '+progress.enemies.found+'/'+progress.enemies.total+'敌人',count:1},fuelTag={name:'窑火回炼 '+Math.min(progress.fuelledTurns,progress.fuelledGoal)+'/'+progress.fuelledGoal,count:1},pulseReturnTag={name:'脉回收束 '+Math.min(progress.pulseReturns,progress.pulseReturnGoal)+'/'+progress.pulseReturnGoal,count:1};
  return {counts,keyCards,boons,links,relics:(r.relics||[]).filter(id=>E.relics[id]).slice(),tags:[codexTag,fuelTag,pulseReturnTag].concat(cardTags).slice(0,4),codex:progress,burns:stats.burns||0,conversions:stats.conversions||0,fuelledConversions:stats.fuelledConversions||0,fuelledTurns:stats.fuelledTurns||0,pulseReturns:stats.pulseReturns||0,empowers:Math.max(0,(stats.empowers||0)-(stats.rekindles||0)),totalEmpowers:stats.empowers||0,rekindles:stats.rekindles||0,recovered:stats.recovered||0};
 };
 E.settle=(r,m)=>{
  if(r.settled||!['won','lost'].includes(r.phase))return 0;
  const milestonesBefore=new Set(m.codex&&m.codex.milestones||[]),codexDelta=E.recordCodex(r,m),newMilestones=codexDelta.progress.milestones.filter(id=>!milestonesBefore.has(id)),n=6+r.stats.battles*2+(r.phase==='won'?25:0),counts={ember:0,poison:0,guard:0};
  (r.deck||[]).forEach(c=>{const d=E.cards[c.id];if(d&&counts[d.arch]!==undefined)counts[d.arch]++;});
  const best=Math.max(counts.ember,counts.poison,counts.guard),archs=Object.keys(counts).filter(k=>counts[k]===best&&best>0),archNames={ember:'焚忆',poison:'幽毒',guard:'铁誓'};
  const archetype=archs.length===1?archNames[archs[0]]:'混合构筑',durationSec=Math.max(0,Math.floor((Date.now()-(finite(r.started)?r.started:Date.now()))/1000));
  const entry={char:r.char,character:E.characters[r.char].name,archetype,act:r.act,floor:r.floor+1,result:r.phase,time:durationSec,seed:r.seed>>>0,difficulty:r.difficulty||0,when:Date.now(),recap:E.buildRecap(r,m),codexDelta};
  m.shards+=n;m.runs++;m.totalBurns+=r.stats.burns||0;m.totalDamage+=r.stats.damage||0;m.totalKills+=r.stats.kills||0;m.poisonKills+=r.stats.poisonKills||0;m.noDamageBossClears+=r.noDamageBossClears||0;m.maxRelics=Math.max(m.maxRelics,r.relics.length);m.maxTempered=Math.max(m.maxTempered,r.deck.filter(c=>c.temper).length);m.maxAct=Math.max(m.maxAct,r.act);m.seededRuns++;
  if(r.phase==='won'){m.wins++;m.characterClears[r.char]=(m.characterClears[r.char]||0)+1;m.longestWinningTurns=Math.max(m.longestWinningTurns,r.stats.turns||0);m.unlockedAscension=Math.max(m.unlockedAscension,Math.min(5,(r.difficulty||0)+1));if(r.difficulty>0&&!m.ascensionClears.includes(r.difficulty))m.ascensionClears.push(r.difficulty);}
  m.history.unshift(entry);m.history=m.history.slice(0,20);
  if(r.challenge&&r.challenge.type==='weekly'&&typeof r.challenge.weekKey==='string'){let weekly=m.weeklyRecords.find(x=>x.weekKey===r.challenge.weekKey);if(!weekly){weekly={weekKey:r.challenge.weekKey,seed:r.seed>>>0,attempts:0,wins:0,bestAct:1,bestFloor:0,latestResult:'',latestCharacter:'',fuelledTurns:0,pulseLoops:0,pulseReturns:0};m.weeklyRecords.unshift(weekly);}weekly.attempts++;if(r.phase==='won')weekly.wins++;weekly.fuelledTurns=(weekly.fuelledTurns||0)+(r.stats.fuelledTurns||0);weekly.pulseLoops=(weekly.pulseLoops||0)+(r.stats.pulseLoops||0);weekly.pulseReturns=(weekly.pulseReturns||0)+(r.stats.pulseReturns||0);const progress=(r.act-1)*12+Math.max(0,r.floor+1),best=(weekly.bestAct-1)*12+weekly.bestFloor;if(progress>best){weekly.bestAct=r.act;weekly.bestFloor=Math.max(0,r.floor+1);}weekly.latestResult=r.phase;weekly.latestCharacter=r.char;m.weeklyRecords=m.weeklyRecords.sort((a,b)=>b.weekKey.localeCompare(a.weekKey)).slice(0,12);}
  r.settlementGain=n;r.settled=true;E.store.set('meta',m);E.save(r);if(newMilestones.length&&E.UI&&typeof E.UI.toast==='function'){const names=newMilestones.map(id=>E.depthMilestones.find(x=>x.id===id)?.name||id);E.UI.toast('成就达成 · '+names.join('、'));}return n;
 };
 // The art lane can provide [data-depth-goal] in its own layout. Until then,
 // reuse scene captions so the next step stays visible without a new CSS system.
 if(typeof document!=='undefined'&&typeof MutationObserver!=='undefined'){
  const bindDepthGoal=()=>{
   const app=document.getElementById('app'),overlay=document.getElementById('overlay');if(!app||!overlay)return;
   E.refreshDepthGoal=()=>{
    const text=E.depthGoalText(E.UI?.meta),host=app.querySelector('[data-depth-goal],.menu-footer>span,.battle-caption .eyebrow,.map-copy>small.muted,.node-scroll>.eyebrow,.reward-screen>.eyebrow,.result>.eyebrow,.selection>.page-head .eyebrow');
    if(host){host.setAttribute('data-depth-goal','');host.title=text;if(host.textContent!==text)host.textContent=text;}
    const header=overlay.querySelector('.modal>header');
    if(header){let goal=header.querySelector('[data-depth-goal]');if(!goal){goal=document.createElement('small');goal.setAttribute('data-depth-goal','');goal.style.cssText='display:block;font-size:10px;line-height:1.4;letter-spacing:0;font-weight:400';header.querySelector('h2')?.appendChild(goal);}if(goal.textContent!==text)goal.textContent=text;}
   };
   const relevant=node=>node.nodeType===1&&node.matches('.scene,.topbar,.battle-caption,.modal-backdrop,[data-depth-goal]');
   const observer=new MutationObserver(records=>{if(records.some(m=>m.target===app||m.target===overlay||[...m.addedNodes].some(relevant)))E.refreshDepthGoal();});
   observer.observe(app,{childList:true,subtree:true});observer.observe(overlay,{childList:true,subtree:true});E.refreshDepthGoal();
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bindDepthGoal,{once:true});else bindDepthGoal();
 }
})(window.ES);
