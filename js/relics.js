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
 E.activeSynergies=r=>{
  const counts={};
  for(const id of new Set(r.relics)){
   const family=E.relics[id]?.family;
   if(family)counts[family]=(counts[family]||0)+1;
  }
  return E.relicSynergies.filter(link=>Object.entries(link.needs).every(([id,n])=>counts[id]>=n));
 };
 const live=b=>b.enemies.filter(e=>e.hp>0);
 const splash=(r,n)=>live(r.battle).forEach(e=>E.hitEnemy(r,e,n,false));
 const poisoned=b=>live(b).filter(e=>e.status.poison>0);
 const proc=(r,name)=>{
  E.log(r,'触发 · '+name);
  r.battle.fx.push({type:'status',target:'hero',n:name});
 };
 // Process family effects after individual relics. A nested recovery from
 // the quill is a normal recovery and cannot fire a second burn.
 function depthTrigger(r,event,context,cardType){
  const b=r.battle;
  if(event==='start'){
   b.links=E.activeSynergies(r).map(x=>x.id);
   for(const id of r.boons||[]){
    b.status['boon-'+id]=1;
    E.log(r,E.boons[id].name+' · '+E.boons[id].desc);
   }
   return;
  }
  const has=id=>r.boons?.includes(id);
  if(event==='turn'){
   if(has('rampart')&&b.turn===1)b.energy--;
   if(has('ironveil'))b.energy--;
   return;
  }
  if(!['recover','burn','play'].includes(event))return;
  if(!b.links)b.links=E.activeSynergies(r).map(x=>x.id);
  const link=id=>b.links.includes(id);
  if(event==='recover'&&context.cards?.length){
   E.onVariantRecover(r);
   if(has('wildfire'))E.applyStatus(r,b,'burn',2*context.cards.length);
   if(b.firstReturn===b.turn)return;
   b.firstReturn=b.turn;
   if(link('temper')){E.block(r,3);proc(r,'热铸');}
   if(link('culture')&&context.cards.some(c=>E.cards[c.id].arch==='poison')&&poisoned(b).length){
    poisoned(b).forEach(e=>E.applyStatus(r,e,'poison',2));
    proc(r,'养孢');
   }
   if(has('rampart')){E.block(r,8);splash(r,5);proc(r,'归垒');}
  }
  if(event==='burn'){
   if(has('graft')&&b.burnsThisTurn===1){
    live(b).forEach(e=>E.applyStatus(r,e,'poison',1));proc(r,'嫁毒');
   }
   if(cardType==='技能'&&b.skillFuelTurn!==b.turn){
    b.skillFuelTurn=b.turn;
    if(link('antidote')&&poisoned(b).length&&b.status.burn>0){
     b.status.burn--;
     proc(r,'药盾');
    }
    if(has('ironveil')){E.block(r,8);E.applyStatus(r,b,'thorns',2);proc(r,'披甲');}
   }
   if(b.burnsThisTurn===2){
    if(link('forge')){E.block(r,5);proc(r,'叠甲');}
    if(link('fume')&&poisoned(b).length){
     poisoned(b).forEach(e=>E.applyStatus(r,e,'burn',1));proc(r,'毒烟');
    }
    if(has('wildfire')){b.energy++;E.draw(r,1);proc(r,'野火');}
   }
   if(has('torch')){splash(r,5);proc(r,'飞烬');}
  }
  if(event==='play'&&context.mode==='flare'){
   if(link('stoke')&&b.burnsThisTurn&&b.stokeTurn!==b.turn){
    b.stokeTurn=b.turn;E.draw(r,1);proc(r,'添薪');
   }
   if(has('graft'))E.applyStatus(r,b,'poison',3);
   if(has('distill'))E.applyStatus(r,b,'burn',3);
  }
  if(event==='play'&&context.mode==='rekindle'){
   if(has('distill')){live(b).forEach(e=>E.applyStatus(r,e,'poison',12));proc(r,'酿魂');}
  }
 }
 E.trigger=(r,event,context)=>{
  const b=r.battle,active=!!b&&r.phase==='battle';context=context||{};
  if(!active&&!['rest','map','shop','victory'].includes(event))return;
  const card=context.card,cardType=card&&(E.cards[card.id]?.type||card.type);
  const isPoisonCard=!!(card&&card.effects&&card.effects.some(e=>['poison','poisonDouble','venom','toxicstrike'].includes(e.kind)));
  if(active&&event==='burn'&&cardType==='攻击')b.attackFuelTurn=b.turn;
  const recovered=Array.isArray(context.cards)?context.cards:[];
  if(active&&event==='recover'&&recovered.length)b.recoveryTurn=b.turn;
  const conditions={
   firstTurn:()=>active&&b.turn===1,
   firstRecovery:()=>active&&event==='recover'&&recovered.length>0&&b.returnclaspTurn!==b.turn,
   attackFuelToEmber:()=>active&&event==='play'&&card&&card.arch==='ember'&&b.attackFuelTurn===b.turn&&b.emberloomTurn!==b.turn,
   firstPoisonRecovery:()=>active&&event==='recover'&&recovered.some(c=>E.cards[c.id]&&E.cards[c.id].arch==='poison')&&b.mouldwickTurn!==b.turn,
   firstBurn:()=>active&&b.burnsThisTurn===1,
   secondBurn:()=>active&&b.burnsThisTurn===2,
   firstEmberSpend:()=>active&&event==='play'&&Number(context.spentEmber)>0&&b.embersieveTurn!==b.turn,
   afterFuelConversion:()=>active&&event==='burn'&&b.fuelledConversionTurn===b.turn&&b.fuelReturnTurn!==b.turn,
   recoveredConversion:()=>active&&event==='play'&&Number(context.spentEmber)>0&&b.recoveryTurn===b.turn&&b.salvagescaleTurn!==b.turn,
   carriedFuelConversion:()=>active&&event==='turn'&&b.turn>1&&b.fuelledConversionTurn===b.turn-1&&b.carriedEmber>0,
   pulseConversion:()=>active&&event==='play'&&context.pulseTriggered&&b.pulsebellTurn!==b.turn,
   fuelledPulse:()=>active&&event==='play'&&context.pulseTriggered&&b.burnsThisTurn>0&&b.v17PulsewardTurn!==b.turn,
   afterPulseReturn:()=>active&&event==='burn'&&b.pulseReturnTurn===b.turn&&b.v19RatchetTurn!==b.turn,
   afterPulse:()=>active&&event==='burn'&&b.pulseReadyTurn===b.turn&&b.loopcinderTurn!==b.turn,
   recoveredPulse:()=>active&&event==='play'&&context.pulseTriggered&&b.recoveryTurn===b.turn&&b.ashdialTurn!==b.turn,
   recoveredFuelPulse:()=>active&&event==='play'&&context.pulseTriggered&&b.recoveredFuelPulseTurn===b.turn&&b.cinderstampTurn!==b.turn,
   pulseReturn:()=>active&&event==='recover'&&b.pulseReadyTurn===b.turn&&b.fuelledPulseTurn===b.turn&&b.recoveryCounterTurn!==b.turn,
   firstVenomFuel:()=>active&&event==='burn'&&E.cards[card?.id]?.arch==='poison'&&b.pressTurn!==b.turn,
   firstGuardFuel:()=>active&&event==='burn'&&E.cards[card?.id]?.arch==='guard'&&!E.cards[card.id].neutral&&b.loomTurn!==b.turn,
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
     if(eff.kind==='autoRecover'){
      if(E.recoverBurn(r,eff.n).length){b.energy++;proc(r,relic.name);}
     }else if(eff.kind==='pressPoison'){
      b.pressTurn=b.turn;
      live(b).forEach(e=>E.applyStatus(r,e,'poison',eff.n+(e.status.poison>0?2:0)));
      proc(r,relic.name);
     }else if(eff.kind==='castIron'){
      b.loomTurn=b.turn;E.block(r,eff.n);splash(r,Math.floor(b.block/2));proc(r,relic.name);
     }else if(eff.kind==='pulseBell'){if(active){b.pulsebellTurn=b.turn;E.block(r,b.burnsThisTurn>0?2:0);b.energy+=1;E.draw(r,1);proc(r,relic.name);}}
     else if(eff.kind==='poisonExisting'){if(active)b.enemies.filter(e=>e.hp>0&&e.status.poison>0).forEach(e=>E.applyStatus(r,e,'poison',eff.n));}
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
  if(active){if(consumed.has('firstTemperedBattle'))b.hundredfoldUsed=true;if(consumed.has('firstRecovery'))b.returnclaspTurn=b.turn;if(consumed.has('attackFuelToEmber'))b.emberloomTurn=b.turn;if(consumed.has('firstPoisonRecovery'))b.mouldwickTurn=b.turn;if(consumed.has('firstEmberSpend'))b.embersieveTurn=b.turn;if(consumed.has('afterFuelConversion'))b.fuelReturnTurn=b.turn;if(consumed.has('empoweredPlay'))b.empoweredPlayTurn=b.turn;if(consumed.has('recoveredConversion')){b.salvagescaleTurn=b.turn;proc(r,'拾灰秤');}if(consumed.has('carriedFuelConversion'))proc(r,'封火匣');if(consumed.has('afterPulse')){b.loopcinderTurn=b.turn;proc(r,'回环炭芯');}if(consumed.has('recoveredPulse'))b.ashdialTurn=b.turn;if(consumed.has('recoveredFuelPulse')){b.cinderstampTurn=b.turn;proc(r,'燃痕签');}if(consumed.has('pulseReturn'))b.recoveryCounterTurn=b.turn;if(consumed.has('pulseConversion')&&E.has(r,'pulsefuse'))b.pulsefuseTurn=b.turn;if(consumed.has('pulseReturn')&&E.has(r,'returncounter'))b.returnCounterTurn=b.turn;if(consumed.has('afterFuelConversion')&&E.has(r,'wickrelay'))b.wickRelayTurn=b.turn;if(consumed.has('fuelledPulse'))b.v17PulsewardTurn=b.turn;if(consumed.has('afterPulseReturn')){b.v19RatchetTurn=b.turn;proc(r,'续芯棘轮');}if(consumed.has('recoveredFuelPulse')&&E.has(r,'ashcompass'))proc(r,'灰序罗针');}
  if(event==='play'&&active&&card&&card.type==='技能')b.firstSkill=true;
  if(event==='start'&&active&&r.reserveEmber){b.ember=Math.min(12,b.ember+r.reserveEmber);r.reserveEmber=0;}
  if(active)depthTrigger(r,event,context,cardType);
 };
})(window.ES);
