(function(E){
 'use strict';
 E.store={get:(k,fallback)=>{try{const x=JSON.parse(localStorage.getItem('emberspire.'+k));return x===null?fallback:x;}catch(e){return fallback;}},set:(k,v)=>{try{localStorage.setItem('emberspire.'+k,JSON.stringify(v));return true;}catch(e){return false;}}};
 const phases=['map','battle','reward','rest','shop','event','chest','interlude','won','lost'];
 const cardValid=c=>c&&typeof c.uid==='string'&&!!E.cards[c.id]&&typeof c.up==='boolean';
 const finite=v=>typeof v==='number'&&Number.isFinite(v);
 E.migrateSave=r=>{
  if(!r||typeof r!=='object'||![1,2].includes(r.saveVersion||r.version))return null;
  if(r.version===1){if(r.phase==='event'&&!E.events.some(e=>e.id===r.event))r.phase='map';if(r.phase==='shop'&&!r.shop)r.phase='map';r.version=2;r.eventsSeen=[];r.removals=0;r.deathCause='';r.difficulty=0;r.unlocks=Array.isArray(r.unlocks)?r.unlocks:[];}
  r.saveVersion=E.SAVE_VERSION;r.version=E.SAVE_VERSION;
  if(!Array.isArray(r.eventsSeen))r.eventsSeen=[];if(!finite(r.removals))r.removals=0;if(!Array.isArray(r.unlocks))r.unlocks=[];
  if(r.battle){const b=r.battle;b.powers=b.powers||{};b.status=b.status||{};b.discard=b.discard||[];b.exhaust=b.exhaust||[];b.fx=[];b.log=b.log||[];b.burnsTotal=b.burnsTotal||0;b.previousBurns=b.previousBurns||0;b.attacksThisTurn=b.attacksThisTurn||0;b.enemies&&b.enemies.forEach(e=>{e.status=e.status||{};});}
  return r;
 };
 E.validSave=r=>{
  if(!r||!E.characters[r.char]||!phases.includes(r.phase)||![1,2].includes(r.act)||!finite(r.hp)||!finite(r.maxHp)||r.maxHp<1||r.hp<0||r.hp>r.maxHp||!finite(r.gold)||r.gold<0||!finite(r.rng)||!finite(r.serial)||!finite(r.floor)||!finite(r.lane))return false;
  if(!Array.isArray(r.deck)||r.deck.some(c=>!cardValid(c))||!Array.isArray(r.relics)||r.relics.some(id=>!E.relics[id])||!Array.isArray(r.map)||!r.map.length||r.map.some(row=>!Array.isArray(row)||!row.length||row.some(n=>!n||!finite(n.row)||!finite(n.lane)||typeof n.id!=='string'||!['fight','elite','boss','rest','shop','event','chest'].includes(n.type))))return false;
  if(!r.stats||['damage','burns','turns','battles','kills'].some(k=>!finite(r.stats[k])))return false;
  if(r.phase!=='map'&&r.phase!=='interlude'&&!['won','lost'].includes(r.phase)&&(!r.current||!r.current.type))return false;
  if(r.phase==='battle'){const b=r.battle;if(!b||!finite(b.energy)||!finite(b.ember)||!finite(b.block)||!finite(b.turn)||!b.status||!b.powers||!Array.isArray(b.enemies)||!b.enemies.length||b.enemies.some(e=>!e||!E.enemies[e.id]||!finite(e.hp)||!finite(e.maxHp)||!finite(e.block)||!finite(e.step)||typeof e.uid!=='string'||!e.intent||!e.status))return false;for(const p of ['hand','draw','discard','exhaust'])if(!Array.isArray(b[p])||b[p].some(c=>!cardValid(c)))return false;}
  if(r.phase==='reward'&&(!r.reward||!Array.isArray(r.reward.cards)||r.reward.cards.some(id=>!E.cards[id])))return false;
  if(r.phase==='event'&&!E.events.some(e=>e.id===r.event))return false;
  if(r.phase==='shop'&&(!r.shop||!Array.isArray(r.shop.cards)||r.shop.cards.some(c=>!E.cards[c.id]||!finite(c.cost))||!Array.isArray(r.shop.relics)||r.shop.relics.some(x=>!E.relics[x.id]||!finite(x.cost))))return false;
  return true;
 };
 E.loadRun=()=>{try{const r=E.migrateSave(E.store.get('run',null));if(!E.validSave(r)){E.store.set('run',null);return null;}E.save(r);return r;}catch(e){E.store.set('run',null);return null;}};
 E.save=r=>{r.saveVersion=E.SAVE_VERSION;return E.store.set('run',r);};
 E.loadMeta=()=>{const m=E.store.get('meta',null);if(!m||!Array.isArray(m.unlocks)||!finite(m.shards)||m.shards<0)return {shards:25,unlocks:[],runs:0,wins:0};m.unlocks=m.unlocks.filter(id=>E.unlocks.some(u=>u.id===id));m.runs=finite(m.runs)?m.runs:0;m.wins=finite(m.wins)?m.wins:0;return m;};
 E.settle=(r,m)=>{if(r.settled||!['won','lost'].includes(r.phase))return 0;const n=6+r.stats.battles*2+(r.phase==='won'?25:0);m.shards+=n;m.runs++;if(r.phase==='won')m.wins++;r.settlementGain=n;r.settled=true;E.store.set('meta',m);E.save(r);return n;};
})(window.ES);
