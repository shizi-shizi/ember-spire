(function(E){
 'use strict';
 E.chooseEvent=r=>{const pool=E.events.filter(e=>!r.eventsSeen.includes(e.id));const ev=E.pick(r,pool.length?pool:E.events);r.event=ev.id;r.eventsSeen.push(ev.id);};
 E.worldEffects={
  loseHp:(r,e)=>{r.hp=Math.max(1,r.hp-e.n);},heal:(r,e)=>{r.hp=Math.min(r.maxHp,r.hp+e.n);},gold:(r,e)=>{r.gold+=e.n;},maxHp:(r,e)=>{r.maxHp+=e.n;},
  relic:(r,e)=>E.addRelic(r,e.id||E.randomRelic(r)),
  addCard:(r,e)=>{const pool=E.cardPool(r).filter(id=>!e.rarity||E.cards[id].rarity===e.rarity);const id=e.id||(pool.length?E.pick(r,pool):'spark');r.deck.push(E.card(r,id,e.up));},
  upgrade:(r,e)=>{const pool=E.shuffle(r,r.deck.filter(c=>!c.up&&(!e.type||E.cards[c.id].type===e.type)));pool.slice(0,e.n||1).forEach(c=>c.up=true);},
  removeCard:(r,e)=>{const pool=r.deck.filter(c=>(!e.id||c.id===e.id)&&(!e.rarity||E.cards[c.id].rarity===e.rarity));const c=e.random&&pool.length?E.pick(r,pool):pool[0];if(c&&r.deck.length>5)r.deck.splice(r.deck.indexOf(c),1);else if(e.healIfMissing)r.hp=Math.min(r.maxHp,r.hp+e.healIfMissing);}
 };
 E.resolveWorld=(r,effects)=>{for(const e of effects){if(!E.worldEffects[e.kind])throw new Error('Unknown world effect '+e.kind);E.worldEffects[e.kind](r,e);}};
 E.applyEvent=(r,index)=>{if(r.phase!=='event')return false;const ev=E.events.find(e=>e.id===r.event),c=ev&&ev.choices[index];if(!c||c.cost&&r.gold<c.cost)return false;if(c.cost)r.gold-=c.cost;E.resolveWorld(r,c.effects);if(E.has(r,'teacup'))r.hp=Math.min(r.maxHp,r.hp+3);r.phase='map';return true;};
 E.createShop=r=>{r.shop={cards:E.shuffle(r,E.cardPool(r)).slice(0,3).map(id=>({id,cost:({普通:45,稀有:68,传说:92}[E.cards[id].rarity])-(E.has(r,'silverhook')?12:0),sold:false})),relics:E.shuffle(r,Object.keys(E.relics).filter(id=>!E.has(r,id))).slice(0,2).map(id=>({id,cost:105,sold:false})),removed:false};};
 E.removeCost=r=>Math.max(0,65+r.removals*15-(E.has(r,'silverhook')?20:0));
 E.buy=(r,type,index)=>{if(r.phase!=='shop'||!['cards','relics'].includes(type))return false;const item=r.shop[type]&&r.shop[type][index];if(!item||item.sold||r.gold<item.cost)return false;r.gold-=item.cost;item.sold=true;if(type==='cards')r.deck.push(E.card(r,item.id));else E.addRelic(r,item.id);return true;};
})(window.ES);
