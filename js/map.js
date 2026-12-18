(function(E){
 'use strict';
 const randomTypes=['fight','fight','event','rest','shop','chest'];
 E.seedValue=(value,fallback)=>{
  if(value===null||value===undefined||String(value).trim()==='')return (Number(fallback)||0)>>>0;
  const text=String(value).trim();if(/^\d+$/.test(text))return Number(text)>>>0;
  let hash=2166136261;for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,16777619);}return hash>>>0;
 };
 // Shuffle the two boss draws together, independently of route and combat RNG.
 E.eliteVariantForNode=(r,node)=>{
  if(node&&node.type==='boss'){
   const bosses=Object.keys(E.eliteModifiers).filter(id=>E.eliteModifiers[id].boss);
   const stream={rng:E.seedValue('tower:'+(r.seed>>>0))};
   return E.shuffle(stream,bosses)[r.act-1]||null;
  }
  const ids=Object.keys(E.eliteModifiers||{});if(!ids.length)return null;
  const key=(r.seed>>>0)+':'+(r.act||1)+':'+(node&&node.id||'elite');
  let hash=2166136261;for(let i=0;i<key.length;i++){hash^=key.charCodeAt(i);hash=Math.imul(hash,16777619);}
  return ids[(hash>>>0)%ids.length];
 };
 const legacyMakeEnemy=E.makeEnemy;
 E.makeEnemy=(r,id,index)=>{
  const level=Math.max(0,Math.min(5,Number(r.difficulty)||0));r.difficulty=0;
  let enemy;try{enemy=legacyMakeEnemy(r,id,index);}finally{r.difficulty=level;}
  if(level>=1){enemy.maxHp=Math.ceil(enemy.maxHp*1.1);enemy.hp=enemy.maxHp;}
  enemy.ascension=level;
  const node=r.current,def=E.enemies[id];
  if(def.elite&&node?.type==='elite'){
   enemy.variant=E.eliteModifiers[node.variant]?node.variant:E.eliteVariantForNode(r,node);
   enemy.variantHeat=0;enemy.variantBurns=0;enemy.variantAttacks=0;enemy.variantMirrorUsed=false;
  }else if(def.boss&&node?.type==='boss'&&E.eliteModifiers[node.variant]?.boss){
   enemy.variant=node.variant;
  }
  return enemy;
 };

 // combat.js calls these hooks after turn reset, after removing fuel, and
 // after validating (but before resolving) a card. Keep the three old rules.
 const legacyTurn=E.onVariantTurn,legacyBurn=E.onVariantBurn,legacyPlay=E.onVariantPlay,legacyHint=E.eliteModifierHint;
 const interval=e=>e.ascension>=5?2:3;
 const reinforced=e=>e.ascension>=3;
 const stripBriar=e=>{
  e.status.thorns=Math.max(0,(e.status.thorns||0)-(e.briar||0));
  e.briar=0;
 };
 E.onVariantTurn=r=>{
  legacyTurn(r);
  const b=r.battle;
  for(const e of b.enemies){
   if(e.hp<=0)continue;
   const amount=reinforced(e)?3:2;
   if(e.variant==='briar'){
    stripBriar(e);
    e.briar=E.applyStatus(r,e,'thorns',amount);
   }else if(e.variant==='hourglass'){
    if(!e.rageAt)e.rageAt=b.turn+interval(e);
    if(b.turn>=e.rageAt){
     E.applyStatus(r,e,'strength',amount);
     e.rageAt=b.turn+interval(e);
     E.log(r,'催漏 · 力量+'+amount);
    }
   }else if(e.variant==='levy')e.levyPaid=false;
   else if(e.variant==='fireveil')e.veil=b.turn%(reinforced(e)?3:2)===0?0:(e.ascension>=5?2:1);
  }
 };
 E.onVariantRecover=r=>{
  const b=r.battle;
  for(const e of b.enemies)if(e.hp>0&&e.variant==='hourglass'){
   e.rageAt=b.turn+1+interval(e);
   E.log(r,'催漏 · 回收使倒计时重置');
  }
 };
 E.onVariantBurn=(r,card)=>{
  legacyBurn(r,card);
  const type=E.cards[card.id].type;
  for(const e of r.battle.enemies){
   if(e.hp<=0)continue;
   if(e.briar&&(e.ascension<5||type==='攻击')){
    stripBriar(e);E.log(r,'荆衣 · 额外反伤已解除');
   }else if(e.variant==='levy'&&!e.levyPaid&&type==='技能'){
    e.levyPaid=true;E.log(r,'纸税 · 已以技能抵税');
   }else if(e.veil>0){
    e.veil--;
    if(!e.veil)E.log(r,'隔火 · 本回合可施加灼烧');
   }
  }
 };
 E.onVariantPlay=(r,card,context)=>{
  legacyPlay(r,card,context);
  const b=r.battle;
  for(const e of b.enemies){
   if(e.hp<=0||e.variant!=='levy'||e.levyPaid||b.played!==interval(e))continue;
   const n=reinforced(e)?6:3;
   e.levyPaid=true;e.block+=n;b.fx.push({type:'block',target:e.uid,n});
   b.discard.push(E.card(r,'debris'));
   E.log(r,'纸税 · 弃牌堆添残忆，敌人获得'+n+'格挡');
  }
 };
 E.eliteModifierHint=(r,e)=>{
  if(e?.variant==='briar')return e.briar?'额外反伤'+e.briar+'，先燃'+(e.ascension>=5?'攻击':'一张')+'牌可破':'荆衣已破';
  if(e?.variant==='hourglass')return '第'+e.rageAt+'回合力量+'+(reinforced(e)?3:2)+'，回收可重置';
  if(e?.variant==='levy')return e.levyPaid?'本回合纸税已结清':'再出'+(interval(e)-r.battle.played)+'张添残忆，燃技能可免';
  if(e?.variant==='fireveil')return e.veil?'免疫灼烧，再燃'+e.veil+'张可破':'本回合可施加灼烧';
  return legacyHint(r,e);
 };
 const legacyEnemyAttack=E.enemyAttack;
 E.enemyAttack=(r,e,n)=>{
  const level=Math.max(0,Math.min(5,Number(r.difficulty)||0));r.difficulty=0;
  let damage;try{damage=legacyEnemyAttack(r,e,n);}finally{r.difficulty=level;}
  return level>=2?damage*1.1:damage;
 };
 const legacyIntent=E.intent;
 E.intent=e=>{
  const intent=legacyIntent(e);
  if((e.ascension||0)>=5&&E.enemies[e.id]&&E.enemies[e.id].boss&&e.phase===2){
   if(intent.kind==='attack')intent.n+=2;
   if(intent.kind==='debuff'&&intent.status==='burn')intent.n+=1;
  }
  return intent;
 };
 E.generateMap=r=>{
  const rows=[];for(let y=0;y<E.ACT_ROWS;y++){const row=[],last=y===E.ACT_ROWS-1?1:3;for(let x=0;x<last;x++){let type=E.pick(r,randomTypes);
   if(y===0)type='fight';
   if(y===1)type=['fight','event','chest'][x];
   if(y===2)type=['fight','rest','event'][x];
   if(y===3)type=['fight','elite','fight'][x];
   if(y===4)type='fight';
   if(y===5)type=['event','rest','fight'][x];
   if(y===6)type=r.difficulty>=4&&x===1?'elite':'fight';
   if(y===7)type=['fight','fight','elite'][x];
   if(y===8)type=['event','shop','fight'][x];
   if(y===9)type=['fight','event','fight'][x];
   if(y===10)type=r.difficulty>=3?'fight':'rest';
   if(y===E.ACT_ROWS-1)type='boss';
   const node={id:r.act+'-'+y+'-'+x,row:y,lane:x,type,done:false};if(type==='elite'||type==='boss')node.variant=E.eliteVariantForNode(r,node);row.push(node);
  }rows.push(row);}return rows;
 };
 E.canVisit=(r,n)=>n.row===r.floor+1&&(r.floor<0||n.type==='boss'||Math.abs(n.lane-r.lane)<=1);
 E.newRun=(char,seed,unlocks,difficulty,challenge)=>{
  const c=E.characters[char];if(!c)throw new Error('Unknown character: '+char);
  const level=Math.max(0,Math.min(5,Math.floor(Number(difficulty)||0))),runSeed=E.seedValue(seed,Date.now());
  const weekly=challenge&&challenge.type==='weekly'&&typeof challenge.weekKey==='string'?{type:'weekly',weekKey:challenge.weekKey,seed:runSeed}:null;
  const r={version:E.SAVE_VERSION,saveVersion:E.SAVE_VERSION,char,seed:runSeed,rng:runSeed,serial:0,hp:c.hp,maxHp:c.hp,gold:90,deck:[],relics:[char==='herbalist'?'jadejar':'emberpin'],act:1,floor:-1,lane:1,phase:'map',battle:null,map:[],unlocks:(unlocks||[]).slice(),difficulty:level,challenge:weekly,stats:{damage:0,burns:0,turns:0,battles:0,kills:0,poisonKills:0,conversions:0,fuelledConversions:0,fuelledTurns:0,pulseTriggers:0,pulseLoops:0,pulseReturns:0},reward:null,eventsSeen:[],codexSeen:{enemies:[]},removals:0,deathCause:'',started:Date.now(),noDamageBossClears:0,bossDamageTaken:false};
  r.deck=c.deck.map(id=>E.card(r,id));if(level>=5)r.deck.push(E.card(r,'debris'));
  if(r.unlocks.includes('heirloom')&&!E.has(r,'bloodwax'))r.relics.push('bloodwax');if(r.unlocks.includes('provisions'))r.gold+=25;r.map=E.generateMap(r);return r;
 };
 E.cardPool=r=>Object.keys(E.cards).filter(id=>{const card=E.cards[id];return !['初始','废牌'].includes(card.rarity)&&(!card.character&&(!card.unlock||r.unlocks.includes(card.unlock))||card.character===r.char);});
 E.visit=(r,id)=>{const n=r.map.flat().find(v=>v.id===id);if(!n||!E.canVisit(r,n)||r.phase!=='map')return false;r.floor=n.row;r.lane=n.lane;n.done=true;r.current=n;r.phase=n.type;r.shop=null;r.event=null;r.chest=null;
  if(['fight','elite','boss'].includes(n.type)){if(n.type==='boss'){r.bossDamageTaken=false;r.bossClearRecorded=false;}const pool=Object.values(E.enemies).filter(e=>e.act===r.act&&!e.boss&&(n.type==='elite'?e.elite:!e.elite)&&e.id!=='wisp').map(e=>e.id);const ids=[n.type==='boss'?(r.act===1?'kiln':'empress'):E.pick(r,pool)];if(n.type==='fight'&&r.floor>=4&&E.rand(r)<.25)ids.push(E.pick(r,pool));E.startBattle(r,ids);r.codexSeen=r.codexSeen||{enemies:[]};r.codexSeen.enemies.push(...ids.filter(enemyId=>!r.codexSeen.enemies.includes(enemyId)));if(ids.length>1)r.battle.enemies.forEach(e=>{e.hp=e.maxHp=Math.ceil(e.maxHp*.7);});}
  else if(n.type==='shop')E.createShop(r);else if(n.type==='event')E.chooseEvent(r);else if(n.type==='chest')r.chest=E.randomRelic(r);else if(n.type==='rest'&&E.has(r,'nightseed'))r.hp=Math.min(r.maxHp,r.hp+3);return true;
 };
 E.rewards=r=>{
  if(r.current.finale){
   r.phase='won';E.trigger(r,'victory');return;
  }
  r.phase='reward';
  const gold=r.current.type==='boss'?75:r.current.type==='elite'?40:22;
  r.gold+=gold;
  const pool=E.cardPool(r);
  r.reward={cards:E.shuffle(r,pool).slice(0,3),relic:['elite','boss'].includes(r.current.type)?E.randomRelic(r):null,gold};
  if(r.reward.relic)E.addRelic(r,r.reward.relic);
  E.trigger(r,'victory');
 };
 const nextAct=r=>{
  r.act=2;r.floor=-1;r.lane=1;r.hp=Math.min(r.maxHp,r.hp+12);
  r.map=E.generateMap(r);r.phase='interlude';
 };
 E.boonEvent=r=>r.phase==='event'&&E.boonEvents.find(ev=>ev.id===r.event)||null;
 // The v8 event footer directly assigns phase='map'. While a vow is
 // pending, route that one shortcut through the advertised third option.
 // JSON contains an ordinary phase string. Restore this guard on load.
 E.bindBoonEvent=r=>{
  const ev=E.boonEvent(r);
  if(!ev)return;
  Object.defineProperty(r,'phase',{configurable:true,enumerable:true,
   get:()=>'event',
   set(value){if(value==='map')E.chooseBoon(r,ev.choices[2].id);}
  });
 };
 E.chooseBoon=(r,id)=>{
  const ev=E.boonEvent(r),c=ev?.choices.find(choice=>choice.id===id);
  if(!c||ev.act!==r.act||r.current?.type!=='boss'||r.boons?.some(x=>ev.choices.some(choice=>choice.id===x)))return false;
  Object.defineProperty(r,'phase',{value:'event',writable:true,enumerable:true,configurable:true});
  r.event=null;(r.boons||(r.boons=[])).push(c.id);
  if(ev.act===1)nextAct(r);
  else{
   r.hp=Math.min(r.maxHp,r.hp+20);
   r.current={id:r.current.id,row:r.floor,lane:r.lane,type:'elite',variant:c.variant,finale:true,done:true};
   E.startBattle(r,[c.enemy]);
  }
  return true;
 };
 E.takeReward=(r,id)=>{
  if(r.phase!=='reward'||(id&&!r.reward.cards.includes(id)))return false;
  if(id)r.deck.push(E.card(r,id));
  r.reward=null;
  if(r.current.type!=='boss')r.phase='map';
  else if(r.current.variant){
   r.event=E.boonEvents[r.act-1].id;r.phase='event';E.bindBoonEvent(r);
  }else if(r.act===2)r.phase='won'; // already rolled v1–8 boss
  else nextAct(r);
  return true;
 };
})(window.ES);
