(function(E){
 'use strict';
 E.chooseEvent=r=>{
  const seen=Array.isArray(r.eventsSeen)?r.eventsSeen:[],flags=r.worldFlags||{};
  const available=e=>!e.requiresFlag||!!flags[e.requiresFlag];
  const remaining=E.events.filter(e=>!seen.includes(e.id)&&available(e));
  const fallback=E.events.filter(available),pool=remaining.length?remaining:fallback.length?fallback:E.events;
  const ev=E.pick(r,pool);r.event=ev.id;r.eventsSeen=seen.concat(ev.id);
 };
 E.worldEffects={
  loseHp:(r,e)=>{r.hp=Math.max(1,r.hp-e.n);},
  heal:(r,e)=>{r.hp=Math.min(r.maxHp,r.hp+e.n);},
  gold:(r,e)=>{r.gold+=e.n;},
  maxHp:(r,e)=>{r.maxHp+=e.n;},
  ember:(r,e)=>{r.reserveEmber=Math.min(12,(r.reserveEmber||0)+e.n);},
  curse:(r,e)=>{for(let i=0;i<(e.n||1);i++)r.deck.push(E.card(r,e.id||'debris'));},
  flag:(r,e)=>{if(e.key){r.worldFlags=r.worldFlags||{};r.worldFlags[e.key]=true;}},
  relic:(r,e)=>E.addRelic(r,e.id||E.randomRelic(r,e.rarity)),
  addCard:(r,e)=>{const pool=E.cardPool(r).filter(id=>!e.rarity||E.cards[id].rarity===e.rarity);const id=e.id||(pool.length?E.pick(r,pool):'spark');r.deck.push(E.card(r,id,e.up));},
  upgrade:(r,e)=>{const pool=E.shuffle(r,r.deck.filter(c=>!c.up&&(!e.type||E.cards[c.id].type===e.type)));pool.slice(0,e.n||1).forEach(c=>c.up=true);},
  removeCard:(r,e)=>{const pool=r.deck.filter(c=>(!e.id||c.id===e.id)&&(!e.rarity||E.cards[c.id].rarity===e.rarity));const c=e.random&&pool.length?E.pick(r,pool):pool[0];if(c&&r.deck.length>5)r.deck.splice(r.deck.indexOf(c),1);else if(e.healIfMissing)r.hp=Math.min(r.maxHp,r.hp+e.healIfMissing);}
 };
 E.resolveWorld=(r,effects)=>{for(const e of effects){if(!E.worldEffects[e.kind])throw new Error('Unknown world effect '+e.kind);E.worldEffects[e.kind](r,e);}};
 E.applyEvent=(r,index)=>{
  if(r.phase!=='event')return false;
  const ev=E.events.find(x=>x.id===r.event),c=ev&&ev.choices[index];
  if(!c||ev.requiresFlag&&!(r.worldFlags||{})[ev.requiresFlag]||c.cost&&r.gold<c.cost)return false;
  if(c.cost)r.gold-=c.cost;E.resolveWorld(r,c.effects);if(E.has(r,'teacup'))r.hp=Math.min(r.maxHp,r.hp+3);r.phase='map';return true;
 };
 E.createShop=r=>{
  const discount=E.relicDiscount(r)||0;
  r.shop={cards:E.shuffle(r,E.cardPool(r)).slice(0,3).map(id=>({id,cost:Math.max(0,({普通:45,稀有:68,传说:92}[E.cards[id].rarity])-discount),sold:false})),relics:E.shuffle(r,Object.keys(E.relics).filter(id=>!E.has(r,id))).slice(0,2).map(id=>({id,cost:105,sold:false})),removed:false};
  E.trigger(r,'shop',{shop:r.shop});
 };
 E.removeCost=r=>Math.max(0,65+r.removals*15-(E.relicRemoveDiscount(r)||0));
 E.buy=(r,type,index)=>{if(r.phase!=='shop'||!['cards','relics'].includes(type))return false;const item=r.shop[type]&&r.shop[type][index];if(!item||item.sold||r.gold<item.cost)return false;r.gold-=item.cost;item.sold=true;if(type==='cards')r.deck.push(E.card(r,item.id));else E.addRelic(r,item.id);return true;};
 const visit=E.visit;
 E.visit=(r,id)=>{
  const ok=visit(r,id);if(!ok)return false;
  const node=r.current;
  if(node&&node.type==='rest')E.trigger(r,'rest',{node});
  E.trigger(r,'map',{node});return true;
 };
})(window.ES);
