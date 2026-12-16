(function(E){
 'use strict';
 E.randomRelic=(r,rarity)=>{
  const a=Object.values(E.relics).filter(x=>!E.has(r,x.id)&&(!rarity||x.rarity===rarity));
  if(!a.length)return null;
  const weight=x=>x.rarity==='普通'?5:x.rarity==='稀有'?3:1,total=a.reduce((sum,x)=>sum+weight(x),0);
  let roll=E.rand(r)*total;for(const relic of a){roll-=weight(relic);if(roll<0)return relic.id;}return a[a.length-1].id;
 };
 E.addRelic=(r,id)=>{if(id&&E.relics[id]&&!E.has(r,id))r.relics.push(id);else r.gold+=25;};
 E.relicDiscount=r=>r.relics.reduce((n,id)=>n+(E.relics[id]?.shopDiscount||0),0);
 E.relicRemoveDiscount=r=>r.relics.reduce((n,id)=>n+(E.relics[id]?.removeDiscount||0),0);
 E.trigger=(r,event,context)=>{
  const b=r.battle,active=!!b&&r.phase==='battle';context=context||{};
  if(!active&&!['rest','map','shop','victory'].includes(event))return;
  const card=context.card,cardType=card&&(E.cards[card.id]?.type||card.type);
  const isPoisonCard=!!(card&&card.effects&&card.effects.some(e=>['poison','poisonDouble','venom','toxicstrike'].includes(e.kind)));
  if(active&&event==='burn'&&cardType==='攻击')b.attackFuelTurn=b.turn;
  const recovered=Array.isArray(context.cards)?context.cards:[];
  const conditions={
   firstTurn:()=>active&&b.turn===1,
   firstRecovery:()=>active&&event==='recover'&&recovered.length>0&&b.returnclaspTurn!==b.turn,
   attackFuelToEmber:()=>active&&event==='play'&&card&&card.arch==='ember'&&b.attackFuelTurn===b.turn&&b.emberloomTurn!==b.turn,
   firstPoisonRecovery:()=>active&&event==='recover'&&recovered.some(c=>E.cards[c.id]&&E.cards[c.id].arch==='poison')&&b.mouldwickTurn!==b.turn,
   firstBurn:()=>active&&b.burnsThisTurn===1,
   secondBurn:()=>active&&b.burnsThisTurn===2,
   thirdCard:()=>active&&b.played%3===0,
   boss:()=>r.current&&r.current.type==='boss',
   elite:()=>r.current&&r.current.type==='elite',
   previousBurn:()=>active&&b.previousBurns>0,
   firstSkill:()=>active&&card&&card.type==='技能'&&!b.firstSkill,
   burnedAttack:()=>active&&event==='burn'&&cardType==='攻击',
   burnedSkill:()=>active&&event==='burn'&&cardType==='技能',
   playsPoison:()=>active&&event==='play'&&isPoisonCard&&b.enemies.some(e=>e.hp>0&&e.status.poison>0),
   poisonedEnemy:()=>active&&b.enemies.some(e=>e.hp>0&&e.status.poison>0),
   temperedCard:()=>active&&event==='play'&&!!(card&&card.temper),
   firstTemperedBattle:()=>active&&event==='play'&&!!(card&&card.temper)&&!b.hundredfoldUsed,
   empoweredPlay:()=>active&&event==='play'&&!!context.mode&&b.empoweredPlayTurn!==b.turn,
   emberLow:()=>active&&b.ember<2,
   eventNode:()=>context.node&&context.node.type==='event',
   eliteNode:()=>context.node&&context.node.type==='elite'
  };
  const eligible=Object.fromEntries(Object.entries(conditions).map(([name,test])=>[name,!!test()])),consumed=new Set();
  for(const id of r.relics){
   const relic=E.relics[id];if(!relic)continue;
   for(const hook of relic.hooks){
    if(hook.event!==event||hook.when&&!eligible[hook.when])continue;
    if(hook.when)consumed.add(hook.when);
    for(const eff of hook.effects){
     if(eff.kind==='poisonExisting'){if(active)b.enemies.filter(e=>e.hp>0&&e.status.poison>0).forEach(e=>E.applyStatus(r,e,'poison',eff.n));}
     else if(eff.kind==='draw'){if(active)E.draw(r,eff.n);}
     else if(eff.kind==='block'){if(active)E.block(r,eff.n);}
     else if(eff.kind==='energy'){if(active)b.energy+=eff.n;}
     else if(eff.kind==='ember'){if(active)b.ember=Math.min(12,b.ember+eff.n);else r.reserveEmber=Math.min(12,(r.reserveEmber||0)+eff.n);}
     else if(eff.kind==='heal')r.hp=Math.min(r.maxHp,r.hp+eff.n);
     else if(eff.kind==='gold')r.gold+=eff.n;
     else if(active)b.status[eff.kind]=(b.status[eff.kind]||0)+eff.n;
    }
   }
  }
  if(active){if(consumed.has('firstTemperedBattle'))b.hundredfoldUsed=true;if(consumed.has('firstRecovery'))b.returnclaspTurn=b.turn;if(consumed.has('attackFuelToEmber'))b.emberloomTurn=b.turn;if(consumed.has('firstPoisonRecovery'))b.mouldwickTurn=b.turn;if(consumed.has('empoweredPlay'))b.empoweredPlayTurn=b.turn;}
  if(event==='play'&&active&&card&&card.type==='技能')b.firstSkill=true;
  if(event==='start'&&active&&r.reserveEmber){b.ember=Math.min(12,b.ember+r.reserveEmber);r.reserveEmber=0;}
 };
})(window.ES);
