(function(E){
 'use strict';
 const randomTypes=['fight','fight','event','rest','shop','chest'];
 E.seedValue=(value,fallback)=>{
  if(value===null||value===undefined||String(value).trim()==='')return (Number(fallback)||0)>>>0;
  const text=String(value).trim();if(/^\d+$/.test(text))return Number(text)>>>0;
  let hash=2166136261;for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,16777619);}return hash>>>0;
 };
 // Variant selection uses a separate seed hash so v1-v6 RNG streams remain intact.
 E.eliteVariantForNode=(r,node)=>{
  const ids=Object.keys(E.eliteModifiers||{});if(!ids.length)return null;
  const key=(r.seed>>>0)+':'+(r.act||1)+':'+(node&&node.id||'elite');
  let hash=2166136261;for(let i=0;i<key.length;i++){hash^=key.charCodeAt(i);hash=Math.imul(hash,16777619);}
  return ids[(hash>>>0)%ids.length];
 };
 const legacyMakeEnemy=E.makeEnemy;
 E.makeEnemy=(r,id,index)=>{
  const level=Math.max(0,Math.min(5,Number(r.difficulty)||0));r.difficulty=0;
  let enemy;try{enemy=legacyMakeEnemy(r,id,index);}finally{r.difficulty=level;}
  if(level>=1){enemy.maxHp=Math.ceil(enemy.maxHp*1.1);enemy.hp=enemy.maxHp;}enemy.ascension=level;if(E.enemies[id].elite&&r.current&&r.current.type==='elite'){enemy.variant=E.eliteModifiers[r.current.variant]?r.current.variant:E.eliteVariantForNode(r,r.current);enemy.variantHeat=0;enemy.variantBurns=0;enemy.variantAttacks=0;enemy.variantMirrorUsed=false;}return enemy;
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
   const node={id:r.act+'-'+y+'-'+x,row:y,lane:x,type,done:false};if(type==='elite')node.variant=E.eliteVariantForNode(r,node);row.push(node);
  }rows.push(row);}return rows;
 };
 E.canVisit=(r,n)=>n.row===r.floor+1&&(r.floor<0||n.type==='boss'||Math.abs(n.lane-r.lane)<=1);
 E.newRun=(char,seed,unlocks,difficulty,challenge)=>{
  const c=E.characters[char];if(!c)throw new Error('Unknown character: '+char);
  const level=Math.max(0,Math.min(5,Math.floor(Number(difficulty)||0))),runSeed=E.seedValue(seed,Date.now());
  const weekly=challenge&&challenge.type==='weekly'&&typeof challenge.weekKey==='string'?{type:'weekly',weekKey:challenge.weekKey,seed:runSeed}:null;
  const r={version:E.SAVE_VERSION,saveVersion:E.SAVE_VERSION,char,seed:runSeed,rng:runSeed,serial:0,hp:c.hp,maxHp:c.hp,gold:90,deck:[],relics:[char==='herbalist'?'jadejar':'emberpin'],act:1,floor:-1,lane:1,phase:'map',battle:null,map:[],unlocks:(unlocks||[]).slice(),difficulty:level,challenge:weekly,stats:{damage:0,burns:0,turns:0,battles:0,kills:0,poisonKills:0},reward:null,eventsSeen:[],removals:0,deathCause:'',started:Date.now(),noDamageBossClears:0,bossDamageTaken:false};
  r.deck=c.deck.map(id=>E.card(r,id));if(level>=5)r.deck.push(E.card(r,'debris'));
  if(r.unlocks.includes('heirloom')&&!E.has(r,'bloodwax'))r.relics.push('bloodwax');if(r.unlocks.includes('provisions'))r.gold+=25;r.map=E.generateMap(r);return r;
 };
 E.cardPool=r=>Object.keys(E.cards).filter(id=>!['初始','废牌'].includes(E.cards[id].rarity)&&(!E.cards[id].unlock||r.unlocks.includes(E.cards[id].unlock)));
 E.visit=(r,id)=>{const n=r.map.flat().find(v=>v.id===id);if(!n||!E.canVisit(r,n)||r.phase!=='map')return false;r.floor=n.row;r.lane=n.lane;n.done=true;r.current=n;r.phase=n.type;r.shop=null;r.event=null;r.chest=null;
  if(['fight','elite','boss'].includes(n.type)){if(n.type==='boss'){r.bossDamageTaken=false;r.bossClearRecorded=false;}const pool=Object.values(E.enemies).filter(e=>e.act===r.act&&!e.boss&&(n.type==='elite'?e.elite:!e.elite)&&e.id!=='wisp').map(e=>e.id);const ids=[n.type==='boss'?(r.act===1?'kiln':'empress'):E.pick(r,pool)];if(n.type==='fight'&&r.floor>=4&&E.rand(r)<.25)ids.push(E.pick(r,pool));E.startBattle(r,ids);if(ids.length>1)r.battle.enemies.forEach(e=>{e.hp=e.maxHp=Math.ceil(e.maxHp*.7);});}
  else if(n.type==='shop')E.createShop(r);else if(n.type==='event')E.chooseEvent(r);else if(n.type==='chest')r.chest=E.randomRelic(r);else if(n.type==='rest'&&E.has(r,'nightseed'))r.hp=Math.min(r.maxHp,r.hp+3);return true;
 };
 E.rewards=r=>{r.phase='reward';const gold=r.current.type==='boss'?75:r.current.type==='elite'?40:22;r.gold+=gold;const pool=E.cardPool(r);r.reward={cards:E.shuffle(r,pool).slice(0,3),relic:['elite','boss'].includes(r.current.type)?E.randomRelic(r):null,gold};if(r.reward.relic)E.addRelic(r,r.reward.relic);E.trigger(r,'victory');};
 E.takeReward=(r,id)=>{if(r.phase!=='reward')return false;if(id&&r.reward.cards.includes(id))r.deck.push(E.card(r,id));r.reward=null;if(r.current.type==='boss'){if(r.act===2)r.phase='won';else{r.act=2;r.floor=-1;r.lane=1;r.hp=Math.min(r.maxHp,r.hp+12);r.map=E.generateMap(r);r.phase='interlude';}}else r.phase='map';return true;};
})(window.ES);
