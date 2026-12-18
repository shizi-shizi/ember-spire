/* Deterministic greedy policy shared by the offline simulator and browser tests. */
(function(E){
 'use strict';
 const alive=r=>r.battle.enemies.filter(e=>e.hp>0);
 E.AI={
  incoming(r){return alive(r).reduce((sum,e)=>{const x=e.intent;if(!x||x.kind!=='attack')return sum;return sum+E.damageNumber(E.enemyAttack(r,e,x.n+(e.status.chargedDamage||0)),e.status,r.battle.status)*(x.hits||1);},0);},
  cardValue(id,arch,up,temper){const c=E.getCard({id,up,temper}),weights={damage:1,block:.85,poison:2.5,burn:2.5,weak:3,vulnerable:3,draw:4,energy:5,ember:3,heal:2.3,strength:6,dex:6,thorns:5,regen:4,ritual:8,venom:8,emberturn:7,drawturn:8,burnstrike:5,afterglow:6,toxicstrike:7,comboshield:3,retaliate:5,retain:2,recoverBurn:4,recoverAfterPulse:4,damagePerBurn:3,chainEmber:2,empowerDraw:3,emberPulse:6,pulseEcho:4,damageEmber:1.6,emberStrike:2.1,emberBlock:3,damagePoison:1.6,damageBlock:14,poisonDouble:4,blockPerBurn:2,blockPerPoison:3,cleanse:2,selfhurt:-1};let v=c.effects.reduce((s,e)=>s+(weights[e.kind]||1)*e.n*(e.hits||1)*(e.all?1.25:1),0)/(Math.max(.6,c.cost)+.5);if(c.kilnEcho)v+=8;if(c.v13Card&&c.effects.some(e=>e.kind==='pulseEcho'))v+=2;if(c.arch===arch)v*=1.3;if(c.type==='能力')v*=.88;return v;},
  action(r){if(r.phase!=='battle')return null;const b=r.battle,enemies=alive(r);if(!enemies.length)return {type:'end'};if(b.played>=20)return {type:'end'};const incoming=this.incoming(r),deficit=Math.max(0,incoming-b.block),nearest=enemies.slice().sort((a,b)=>a.hp-b.hp)[0],listenerPressure=enemies.some(e=>e.id==='kilnlistener'&&(e.status.chargedDamage||0)>=4),listenerConverter=b.hand.some(card=>card.cost<=b.energy&&E.getCard(card).effects.some(e=>['emberStrike','emberBlock'].includes(e.kind)));
   if(b.ember>=6&&(incoming>0||enemies.some(e=>e.hp>15))&&!(listenerPressure&&listenerConverter&&b.ember<8))return {type:'ultimate'};
   // Set up visible recovery/chain payoffs before spending all energy on plays.
   const cycleSize=b.hand.length+b.draw.length+b.discard.length;
   const hasReadyConverter=b.hand.some(card=>card.cost<=b.energy&&E.getCard(card).effects.some(e=>['emberStrike','emberBlock'].includes(e.kind))),hasReadyPulse=b.hand.some(card=>card.cost<=b.energy&&E.getCard(card).effects.some(e=>e.kind==='emberPulse')&&E.getCard(card).effects.some(e=>['emberStrike','emberBlock'].includes(e.kind)));
   const fuelCandidates=()=>b.hand.filter(card=>!E.getCard(card).effects.some(e=>['emberStrike','emberBlock'].includes(e.kind))).map(c=>({c,v:this.cardValue(c.id,E.cards[c.id].arch,c.up,c.temper),offense:E.getCard(c).effects.some(e=>['damage','damageEmber','damagePoison','damageBlock','damagePerBurn','emberStrike','poison','burn'].includes(e.kind))})).sort((a,b)=>a.v-b.v);
   if(b.ember<6&&cycleSize>5&&enemies.reduce((s,e)=>s+e.hp,0)>18&&((b.powers.kilnEcho&&b.burnsThisTurn===0&&hasReadyConverter)||(E.has(r,'retortseal')&&b.fuelledConversionTurn===b.turn&&b.fuelReturnTurn!==b.turn)||(hasReadyPulse&&b.ember<2&&b.burnsThisTurn===0)||(listenerPressure&&hasReadyConverter&&b.ember===0&&b.burnsThisTurn===0))){
    const offenseCount=[...b.hand,...b.draw,...b.discard].filter(card=>E.getCard(card).effects.some(e=>['damage','damageEmber','damagePoison','damageBlock','damagePerBurn','emberStrike','poison','burn'].includes(e.kind))).length;
    const fuel=fuelCandidates().find(x=>!x.offense||offenseCount>1);if(fuel)return {type:'burn',uid:fuel.c.uid};
   }
   if(b.burnsThisTurn<2&&b.ember<6&&cycleSize>6&&enemies.reduce((s,e)=>s+e.hp,0)>18){
    const recoverable=(b.burnedUids||[]).some(uid=>b.exhaust.some(c=>c.uid===uid));
    const setups=b.hand.filter(card=>{const c=E.getCard(card);return c.cost<=b.energy&&c.effects.some(e=>e.kind==='recoverBurn'&&!recoverable&&b.burnsThisTurn===0||cycleSize>8&&['damagePerBurn','chainEmber'].includes(e.kind));});
    if(setups.length){
     const offense=card=>E.getCard(card).effects.some(e=>['damage','damageEmber','damagePoison','damageBlock','damagePerBurn','poison','burn'].includes(e.kind)),attacks=[...b.hand,...b.draw,...b.discard].filter(offense).length;
     const fuel=b.hand.filter(card=>!setups.some(s=>s.uid===card.uid)&&(!offense(card)||attacks>1)).map(c=>({c,v:this.cardValue(c.id,E.cards[c.id].arch,c.up,c.temper)})).sort((a,b)=>a.v-b.v)[0];
     if(fuel)return {type:'burn',uid:fuel.c.uid};
    }
   }
   let best=null,bestScore=-Infinity;
   for(const card of b.hand){const c=E.getCard(card);if(c.cost>b.energy)continue;for(const enemy of (E.needsTarget(card)?enemies:[nearest])){let score=0;for(const e of c.effects){const n=e.n,ts=e.all?enemies:[enemy],multi=e.hits||1;switch(e.kind){
    case'damage':score+=ts.reduce((s,t)=>s+Math.min(t.hp,Math.max(0,E.damageNumber(n,b.status,t.status)*multi-t.block))*(t.hp<=E.damageNumber(n,b.status,t.status)*multi?1.5:1),0);break;
    case'damagePerBurn':score+=ts.reduce((s,t)=>s+Math.min(t.hp,Math.max(0,E.damageNumber(n*b.burnsThisTurn,b.status,t.status)-t.block)),0);break;
    case'damageEmber':score+=Math.min(enemy.hp,E.damageNumber(n+b.ember*(e.factor||1),b.status,enemy.status));break;
    case'emberStrike':{const spent=Math.min(e.cap||0,b.ember);score+=Math.min(enemy.hp,E.damageNumber(n+spent*(e.factor||0),b.status,enemy.status));if(listenerPressure&&spent>0)score+=8;break;}
    case'damagePoison':score+=Math.min(enemy.hp,E.damageNumber(n+(enemy.status.poison||0),b.status,enemy.status));break;
    case'damageBlock':score+=Math.min(enemy.hp,b.block*n);break;
    case'block':score+=Math.min(deficit,n+(b.status.dex||0))*1.4+Math.max(0,n-deficit)*.05;break;
    case'emberBlock':{const spent=Math.min(e.cap||0,b.ember),amount=n+spent*(e.factor||0);score+=Math.min(deficit,amount+(b.status.dex||0))*1.4+Math.max(0,amount-deficit)*.05;if(listenerPressure&&spent>0)score+=8;break;}
    case'blockPerBurn':score+=Math.min(deficit,b.burnsTotal*n)*1.3;break;
    case'blockPerPoison':score+=Math.min(deficit,enemies.reduce((s,t)=>s+(t.status.poison||0),0)*n)*1.3;break;
    case'poison':score+=ts.reduce((s,t)=>s+Math.min(t.hp,n*2.5),0);break;case'burn':score+=ts.reduce((s,t)=>s+Math.min(t.hp,n*2),0);break;case'venom':score+=alive(r).reduce((s,t)=>s+Math.min(t.hp,n*10),0);break;
    case'weak':score+=ts.reduce((s,t)=>s+(t.intent.kind==='attack'?Math.min(10,t.intent.n*(t.intent.hits||1)*.25*n):2),0);break;
    case'vulnerable':score+=n*2.5;break;case'poisonDouble':score+=(enemy.status.poison||0)*(n-1)*2.6;break;
    case'recoverBurn':{const available=(b.burnedUids||[]).filter(uid=>b.exhaust.some(c=>c.uid===uid)).length;score+=Math.min(n,available)*(b.hand.length+b.draw.length+b.discard.length<7?6:2);break;}
    case'chainEmber':if(b.burnsThisTurn>=2)score+=n*(b.ember>=4?7:3);break;
    case'empowerDraw':if(b.ember>=2)score+=n*(b.hand.length<4?3:1);break;
    case'emberPulse':if(b.ember>0)score+=3+(b.hand.length<5?3:1)+(listenerPressure?5:0);break;
    case'draw':score+=n*(b.hand.length<4?3:b.hand.length<7?1.5:.4);break;
    case'energy':score+=Math.min(n,Math.max(0,3-(b.energy-c.cost)))*2.5;break;
    case'ember':score+=n*(b.ember>=4?7:3);break;
    case'heal':score+=Math.min(r.maxHp-r.hp,n)*2;break;case'selfhurt':score-=n*2;break;case'cleanse':score+=['poison','burn','weak','vulnerable'].reduce((s,k)=>s+(b.status[k]||0)*2,0);break;
    default:score+=this.cardValue(card.id,c.arch,card.up)*(b.turn<4?1:.6)/c.effects.length;
   }}score=score/(Math.max(.6,c.cost)+.5);if(score>bestScore){bestScore=score;best={type:'play',uid:card.uid,target:enemy.uid,empower:false};const value=c.effects.reduce((s,e)=>s+(['damage','emberStrike','block','emberBlock','poison','burn'].includes(e.kind)?e.n*(e.hits||1):0),0);best.empower=b.ember>=2&&b.ember<5&&value>=10;}}
   }
   if(best&&bestScore>.1){
    const c=E.getCard(b.hand.find(x=>x.uid===best.uid)),cycling=b.hand.length+b.draw.length+b.discard.length;
    // Preserve a useful burned card when a thin deck must survive another cycle.
    if(b.ember>=2&&b.ember<5&&E.canRekindle&&E.canRekindle(r)&&cycling<=8&&!c.effects.some(e=>e.kind==='recoverBurn')&&enemies.reduce((s,e)=>s+e.hp,0)>25){
     const uid=(b.burnedUids||[]).slice().reverse().find(uid=>b.exhaust.some(c=>c.uid===uid)),fuel=b.exhaust.find(c=>c.uid===uid);
     if(fuel&&fuel.id!=='debris'&&this.cardValue(fuel.id,E.cards[fuel.id].arch,fuel.up)>5)best.empower='rekindle';
    }
    const mirrored=enemies.filter(e=>e.variant==='mirror'&&!e.variantMirrorUsed&&(e.variantAttacks||0)<((e.ascension||0)>=5?2:1));
    if(best.empower&&c.type==='攻击'&&mirrored.length&&bestScore<12)best.empower=false;
    return best;
   }
   const cycling=b.hand.length+b.draw.length+b.discard.length;
   const offense=c=>E.getCard(c).effects.some(e=>['damage','damageEmber','damagePoison','damageBlock','damagePerBurn','poison','burn'].includes(e.kind));
   const activeOffense=[...b.hand,...b.draw,...b.discard].filter(offense).length;
   if(b.hand.length&&b.ember<6&&(cycling>4||activeOffense===0)){const candidates=b.hand.filter(c=>!offense(c)||activeOffense>1).map(c=>({c,v:this.cardValue(c.id,E.cards[c.id].arch,c.up)})).sort((a,b)=>a.v-b.v);const candidate=candidates[0];if(candidate&&(b.burnsThisTurn===0||b.ember>=4||candidate.c.id==='debris'))return {type:'burn',uid:candidate.c.uid};}
   return {type:'end'};
  },
  step(r){const a=this.action(r);if(!a)return false;if(a.type==='ultimate')return E.ultimate(r);if(a.type==='play'){r.battle.empower=a.empower||false;return E.playCard(r,a.uid,a.target);}if(a.type==='burn')return E.burnCard(r,a.uid);E.endTurn(r);return true;},
  node(r){const available=r.map.flat().filter(n=>E.canVisit(r,n));let best=available[0],value=-Infinity;for(const n of available){const health=r.hp/r.maxHp,eliteWeight=n.type==='elite'&&r.act===2&&health>.99?11:(n.type==='elite'&&health>.85&&r.relics.length<(r.act===1?4:7)?5:-3),weights={rest:health<.7?10:5,chest:10,event:6,shop:r.gold>=80?7:1,fight:3,elite:eliteWeight,boss:1};const v=weights[n.type]+(n.lane===1?.3:0);if(v>value){value=v;best=n;}}return best;},
  reward(r,arch){let id=null,value=0;for(const cid of r.reward.cards){const v=this.cardValue(cid,arch,false);if(v>value){id=cid;value=v;}}return r.deck.length<14||value>(r.deck.length<18?8:12)?id:null;},
  nodeAction(r,arch){if(r.phase==='rest'){const upgrades=r.deck.filter(c=>!c.up).map(c=>({c,gain:this.cardValue(c.id,arch,true,c.temper)-this.cardValue(c.id,arch,false,c.temper)})).sort((a,b)=>b.gain-a.gain),upgrade=upgrades[0];let temper=null;for(const c of r.deck.filter(c=>!c.temper)){const base=this.cardValue(c.id,arch,c.up);for(const option of E.temperOptions[E.cards[c.id].arch]){const gain=this.cardValue(c.id,arch,c.up,option.id)-base;if(!temper||gain>temper.gain)temper={c,option,gain};}}if(r.hp<r.maxHp*.67||(!upgrade&&!temper))r.hp=Math.min(r.maxHp,r.hp+Math.ceil(r.maxHp*.3));else if(temper&&temper.gain>(upgrade?upgrade.gain:0)){temper.c.temper=temper.option.id;}else if(upgrade)upgrade.c.up=true;else if(temper)temper.c.temper=temper.option.id;r.phase='map';}
   else if(r.phase==='chest'){E.addRelic(r,r.chest);r.gold+=25;r.phase='map';}
   else if(r.phase==='event'){const ev=E.events.find(e=>e.id===r.event);if(ev.id==='kilnledger'){const hasConverter=r.deck.some(c=>['emberstrike','cinderward'].includes(c.id)),choice=!hasConverter&&r.hp>Math.max(12,r.maxHp*.45)?0:r.gold>=30&&!E.has(r,'embersieve')?1:2;E.applyEvent(r,choice);}else if(ev.id==='pulseforge'){const pick=arch==='guard'&&r.gold>=25?1:arch==='ember'&&r.hp>4?0:2;E.applyEvent(r,pick);}else if(ev.id==='sealedember'){const pick=r.hp<r.maxHp*.55?2:r.gold>=34&&!E.has(r,'embercasket')?1:!E.has(r,'salvagescale')&&r.hp>7?0:2;E.applyEvent(r,pick);}else if(ev.id==='pulsechoir'){const pick=arch==='ember'&&r.hp>4?0:r.gold>=30&&!E.has(r,'pulsebell')?1:2;E.applyEvent(r,pick);}else if(ev.id==='loopledger'){const pick=arch==='ember'&&r.hp>5?0:r.gold>=32&&!E.has(r,'loopcinder')?1:2;E.applyEvent(r,pick);}else if(ev.id==='turningstitch'){const hasPulseCard=r.deck.some(c=>['pulseledger','ashreturn'].includes(c.id)),pick=r.hp>5&&!hasPulseCard?0:r.gold>=30&&!E.has(r,'cinderstamp')?1:2;E.applyEvent(r,pick);}else if(ev.id==='pulseweave'){const pick=arch==='guard'&&r.hp>7?0:r.gold>=30&&!E.has(r,'pulsefuse')?1:2;E.applyEvent(r,pick);}else if(ev.id==='ashcrossing'){const pick=arch==='poison'&&r.hp>7?0:r.gold>=28&&!E.has(r,'returncounter')?1:2;E.applyEvent(r,pick);}else{const choices=ev.choices.map((c,i)=>({c,i})).filter(x=>!x.c.cost||r.gold>=x.c.cost);let pick=choices.find(x=>x.c.effects.some(e=>e.kind==='heal'&&r.hp<r.maxHp*.7));if(!pick)pick=choices.find(x=>x.c.effects.some(e=>e.kind==='relic'));if(!pick)pick=choices[choices.length-1];if(pick)E.applyEvent(r,pick.i);else r.phase='map';}}
   else if(r.phase==='shop'){const relic=r.shop.relics.findIndex(x=>!x.sold&&r.gold>=x.cost);if(relic>=0)E.buy(r,'relics',relic);const pool=r.shop.cards.map((x,i)=>({x,i,v:this.cardValue(x.id,arch,false)})).sort((a,b)=>b.v-a.v);if(pool[0]&&r.gold>=pool[0].x.cost&&r.deck.length<18)E.buy(r,'cards',pool[0].i);const i=r.deck.findIndex(c=>c.id==='cut'&&!c.up);if(i>=0&&r.deck.length>8&&r.gold>=E.removeCost(r)){r.gold-=E.removeCost(r);r.deck.splice(i,1);r.removals++;}r.phase='map';}
   else if(r.phase==='interlude')r.phase='map';
  }
 };
})(window.ES);
