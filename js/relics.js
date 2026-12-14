(function(E){
 'use strict';
 E.randomRelic=r=>{const a=Object.keys(E.relics).filter(id=>!E.has(r,id));return a.length?E.pick(r,a):null;};
 E.addRelic=(r,id)=>{if(id&&E.relics[id]&&!E.has(r,id))r.relics.push(id);else r.gold+=25;};
 E.trigger=(r,event,context)=>{const b=r.battle;if(!b)return;context=context||{};
  const conditions={firstTurn:()=>b.turn===1,firstBurn:()=>b.burnsThisTurn===1,secondBurn:()=>b.burnsThisTurn===2,thirdCard:()=>b.played%3===0,boss:()=>r.current.type==='boss',elite:()=>r.current.type==='elite',previousBurn:()=>b.previousBurns>0,firstSkill:()=>context.card&&context.card.type==='技能'&&!b.firstSkill};
  for(const id of r.relics){const relic=E.relics[id];if(!relic)continue;for(const hook of relic.hooks){if(hook.event!==event||hook.when&&(!conditions[hook.when]||!conditions[hook.when]()))continue;for(const eff of hook.effects){if(eff.kind==='draw')E.draw(r,eff.n);else if(eff.kind==='block')E.block(r,eff.n);else if(eff.kind==='energy')b.energy+=eff.n;else if(eff.kind==='ember')b.ember=Math.min(12,b.ember+eff.n);else if(eff.kind==='heal')r.hp=Math.min(r.maxHp,r.hp+eff.n);else if(eff.kind==='gold')r.gold+=eff.n;else b.status[eff.kind]=(b.status[eff.kind]||0)+eff.n;}}}
  if(event==='play'&&context.card&&context.card.type==='技能')b.firstSkill=true;
 };
})(window.ES);
