(function(E){
 'use strict';
 E.temperOptions={
  ember:[{id:'ember_edge',name:'锋焰',hint:'伤害效果 +2；没有伤害时改为获得1余烬。'},{id:'ember_flare',name:'余烬',hint:'目标额外获得1灼烧；无指定目标时灼烧全体敌人。'}],
  poison:[{id:'poison_deep',name:'沉毒',hint:'目标额外获得1中毒；没有目标时额外获得1格挡。'},{id:'poison_mend',name:'回春',hint:'额外获得1再生。'}],
  guard:[{id:'guard_wall',name:'固守',hint:'额外获得3格挡。'},{id:'guard_thorn',name:'反震',hint:'额外获得1反伤。'}]
 };
 E.getCard=c=>{
  const d=E.cards[c.id];if(!d)throw new Error('Unknown card '+c.id);
  const effects=d.effects.map(e=>Object.assign({},e,{n:e.n+(c.up?e.up||0:0)}));
  const targeted=effects.filter(e=>['damage','damageEmber','damagePoison','damageBlock','damagePerBurn','poison','burn','weak','vulnerable'].includes(e.kind));
  const all=targeted.some(e=>e.all);
  switch(c.temper){
   case'ember_edge':{const hit=effects.find(e=>['damage','damageEmber','damagePoison','damageBlock','damagePerBurn'].includes(e.kind));if(hit)hit.n+=2;else effects.push({kind:'ember',n:1});break;}
   case'ember_flare':effects.push({kind:'burn',n:1,all:targeted.length?all:true});break;
   case'poison_deep':effects.push(targeted.length?{kind:'poison',n:1,all}:{kind:'block',n:1});break;
   case'poison_mend':effects.push({kind:'regen',n:1});break;
   case'guard_wall':effects.push({kind:'block',n:3});break;
   case'guard_thorn':effects.push({kind:'thorns',n:1});break;
  }
  return Object.assign({},d,{up:!!c.up,uid:c.uid,temper:c.temper||null,temperName:(E.temperOptions[d.arch]||[]).find(x=>x.id===c.temper)?.name||null,effects});
 };
 E.effectText=e=>{const n=e.n,p=e.all?'所有敌人':'目标';return ({
  recoverBurn:'回收最近燃掉的'+n+'张牌至弃牌堆（不受烈燃加倍）',damagePerBurn:'对'+p+'造成本回合燃牌数×'+n+'的攻击伤害',chainEmber:'连燃：本回合燃牌至少2张时，获得'+n+'余烬（不受烈燃加倍）',empowerDraw:'烬读：以烈燃或回燃打出时，抽'+n+'张牌（不受烈燃加倍）',damage:'对'+p+'造成'+n+'伤害'+(e.hits?'，连续'+e.hits+'次':''),block:'获得'+n+'格挡',poison:'使'+p+'获得'+n+'中毒（行动前按层数伤害并减1层，无视格挡）',burn:'使'+p+'获得'+n+'灼烧（行动后每层造成2点，先削格挡再清空）',draw:'抽'+n+'张牌',energy:'获得'+n+'能量',ember:'获得'+n+'余烬',strength:'获得'+n+'力量',thorns:'获得'+n+'反伤',weak:'使'+p+'获得'+n+'虚弱',vulnerable:'使'+p+'获得'+n+'易伤',regen:'获得'+n+'再生',heal:'回复'+n+'生命',venom:'每回合开始时，使所有敌人获得'+n+'中毒',dex:'获得'+n+'敏捷（每次获得格挡时额外增加对应数值）',selfhurt:'失去'+n+'生命（无视格挡）',damageEmber:'造成'+n+'＋当前余烬×'+e.factor+'的攻击伤害',damagePoison:'造成'+n+'＋目标中毒层数的攻击伤害',damageBlock:'造成当前格挡×'+n+'的攻击伤害',poisonDouble:'使目标现有中毒层数变为'+n+'倍（不受烬化加倍）',blockPerBurn:'获得本场燃牌数×'+n+'格挡',blockPerPoison:'获得所有存活敌人中毒总层数×'+n+'格挡（向下取整）',cleanse:'依次清除最多'+n+'种负面状态（虚弱、易伤、中毒、灼烧）',emberturn:'每回合开始时获得'+n+'余烬',burnstrike:'每次燃牌，对随机存活敌人造成'+n+'伤害（不加力量）',afterglow:'每回合第一次燃牌，抽'+n+'张牌',ritual:'每回合开始时获得'+n+'力量',toxicstrike:'每次攻击命中时，施加'+n+'中毒',comboshield:'每打出3张攻击牌，获得'+n+'格挡',retaliate:'回合结束时若有格挡，对所有敌人造成'+n+'伤害（不加力量）',retain:'下回合开始时最多保留'+n+'格挡',drawturn:'每回合开始时额外抽'+n+'张牌'
 })[e.kind]||('未知效果 '+e.kind);};
 E.cardText=c=>{const d=E.getCard(c);let text=d.effects.map(E.effectText).join('；')+'。';if(d.temperName)text+='已淬炼：'+d.temperName+'。';if(d.type==='能力')text+='打出后本场移除。';if(d.innate)text+='先天：战斗开始时保证进入起手手牌。';if(d.retainCard)text+='留手：回合结束时若仍在手牌，保留到下回合。';if(d.burnHand)text+='焚尽：打出时燃掉其余手牌，并逐张触发燃牌收益。';if(d.neutral)text+='无色牌：可进入任一构筑。';if((d.v5Card||d.v7Card||d.v8Card)&&d.tags&&d.tags.length)text+='协同标签：'+d.tags.join('、')+'。';return text;};
 E.needsTarget=c=>E.getCard(c).effects.some(e=>['damage','damageEmber','damagePoison','damageBlock','damagePerBurn','poison','poisonDouble','burn','weak','vulnerable'].includes(e.kind)&&!e.all);

 // Card-only hooks let this lane add draw/burn behavior without changing combat.js.
 const hookAssignment=(name,wrap)=>{
  const descriptor=Object.getOwnPropertyDescriptor(E,name);
  if(descriptor&&typeof descriptor.value==='function'){E[name]=wrap(descriptor.value);return;}
  let value=descriptor&&descriptor.value;
  Object.defineProperty(E,name,{configurable:true,enumerable:descriptor?descriptor.enumerable:true,get:()=>value,set:next=>{
   if(typeof next==='function')Object.defineProperty(E,name,{configurable:true,enumerable:true,writable:true,value:wrap(next)});
   else value=next;
  }});
 };
 E.rewardPoolWeights=ids=>Object.fromEntries(ids.map(id=>[id,Math.max(.1,Number(E.cards[id].rewardWeight)||1)]));
 E.weightedCardSample=(r,ids,count)=>{
  const remaining=ids.slice(),picked=[];
  while(picked.length<count&&remaining.length){const weights=remaining.map(id=>Math.max(.1,Number(E.cards[id].rewardWeight)||1)),total=weights.reduce((a,b)=>a+b,0);let roll=E.rand(r)*total,index=weights.length-1;for(let i=0;i<weights.length;i++){roll-=weights[i];if(roll<0){index=i;break;}}picked.push(remaining.splice(index,1)[0]);}
  return picked;
 };
 hookAssignment('rewards',original=>function(r){
  original(r);
  if(r.reward){const pool=E.cardPool(r);r.reward.cards=E.weightedCardSample(r,pool,Math.min(3,pool.length));}
 });
 hookAssignment('startBattle',original=>function(r,ids){
  const result=original(r,ids),b=r.battle;if(!b||b.turn!==1)return result;
  const innate=[...b.hand,...b.draw,...b.discard].filter(c=>E.cards[c.id]&&E.cards[c.id].innate);
  for(const card of innate){if(b.hand.some(c=>c.uid===card.uid))continue;const drawIndex=b.draw.findIndex(c=>c.uid===card.uid);if(drawIndex<0)continue;const normalIndex=b.hand.findIndex(c=>!(E.cards[c.id]&&E.cards[c.id].innate));if(normalIndex>=0){const displaced=b.hand.splice(normalIndex,1)[0];b.draw.splice(drawIndex,1);b.draw.push(displaced);}else b.draw.splice(drawIndex,1);b.hand.push(card);}
  return result;
 });
 hookAssignment('endTurn',original=>function(r){
  const b=r.battle;if(r.phase==='battle'&&b){const kept=b.hand.filter(c=>E.cards[c.id]&&E.cards[c.id].retainCard);if(kept.length){b.hand=b.hand.filter(c=>!(E.cards[c.id]&&E.cards[c.id].retainCard));b.draw.push(...kept.slice().reverse());}}
  return original(r);
 });
 hookAssignment('playCard',original=>function(r,uid,target){
  const b=r.battle,card=b&&b.hand.find(c=>c.uid===uid),data=card&&E.cards[card.id];
  if(!data||!data.burnHand||r.phase!=='battle')return original(r,uid,target);
  const enemy=b.enemies.find(e=>e.uid===target&&e.hp>0);
  if(data.cost>b.energy||E.needsTarget(card)&&!enemy)return original(r,uid,target);
  const others=b.hand.filter(c=>c.uid!==uid).map(c=>c.uid);
  const played=original(r,uid,target);if(!played)return false;
  // Resolve the card first so a lethal burn trigger cannot interrupt its own play.
  for(const other of others){if(r.phase!=='battle')break;E.burnCard(r,other);}
  return true;
 });
 E.cardEngineSelftest=()=>{
  const checks=[],ok=(name,value,detail)=>checks.push({name,pass:!!value,...(detail?{detail}:{})});
  try{
   const count=Object.keys(E.cards).length,v5=Object.values(E.cards).filter(c=>c.v5Card),byArch={ember:v5.filter(c=>c.arch==='ember').length,poison:v5.filter(c=>c.arch==='poison').length,guard:v5.filter(c=>c.arch==='guard'&&!c.neutral).length,neutral:v5.filter(c=>c.neutral).length};
   ok('v5牌池数量与流派分布',count>=105&&byArch.ember>=9&&byArch.poison>=9&&byArch.guard>=9&&byArch.neutral>=7,byArch);
   const weakUpgrades=v5.filter(c=>JSON.stringify(E.getCard({id:c.id,up:false}).effects)===JSON.stringify(E.getCard({id:c.id,up:true}).effects)).map(c=>c.id);
   ok('每张v5牌升级改变效果数值',weakUpgrades.length===0,weakUpgrades);
   ok('新牌含先天、留手与燃牌词条数据',!!E.cardKeywords.innate&&!!E.cardKeywords.retainCard&&!!E.cardKeywords.burnHand&&v5.some(c=>c.innate)&&v5.some(c=>c.retainCard)&&v5.some(c=>c.burnHand));
   const rewardRun=E.newRun('warden',73001,[]);rewardRun.current={type:'fight'};E.rewards(rewardRun);ok('加权奖励无重复且新牌权重生效',rewardRun.reward.cards.length===3&&new Set(rewardRun.reward.cards).size===3&&v5.every(c=>E.rewardPoolWeights([c.id])[c.id]>1));
   const innateRun=E.newRun('warden',73002,[]);innateRun.deck=['firstspark','cut','guard','cut','guard','cut'].map(id=>E.card(innateRun,id));E.startBattle(innateRun,['sentry']);ok('先天牌进入战斗起手',innateRun.battle.hand.some(c=>c.id==='firstspark'));
   const retainRun=E.newRun('warden',73003,[]);retainRun.deck=['bulwarkmemory','cut','guard','cut','guard','cut'].map(id=>E.card(retainRun,id));E.startBattle(retainRun,['sentry']);const retained=E.card(retainRun,'bulwarkmemory');retainRun.battle.hand=[retained,...['cut','guard','cut','guard'].map(id=>E.card(retainRun,id))];E.endTurn(retainRun);ok('留手牌保留至下一回合',retainRun.phase==='battle'&&retainRun.battle.hand.some(c=>c.uid===retained.uid));
   const burnRun=E.newRun('warden',73004,[]);burnRun.deck=['cut','guard','cut','guard','cut','guard'].map(id=>E.card(burnRun,id));E.startBattle(burnRun,['sentry']);const burnCard=E.card(burnRun,'burnfolio');burnRun.battle.hand=[burnCard,...['cut','guard','cut','guard'].map(id=>E.card(burnRun,id))];burnRun.battle.energy=3;const enemy=burnRun.battle.enemies[0];enemy.hp=Math.max(enemy.hp,80);enemy.maxHp=Math.max(enemy.maxHp,80);const played=E.playCard(burnRun,burnCard.uid);ok('焚尽牌逐张触发燃牌并打出本牌',played&&burnRun.battle.burnsThisTurn===4&&burnRun.battle.exhaust.length===4&&burnRun.battle.discard.some(c=>c.uid===burnCard.uid),{burns:burnRun.battle.burnsThisTurn,exhaust:burnRun.battle.exhaust.length});
   const lethalBurnRun=E.newRun('warden',73005,[]);lethalBurnRun.deck=['cut','guard','cut','guard','cut','guard'].map(id=>E.card(lethalBurnRun,id));lethalBurnRun.current={type:'fight'};E.startBattle(lethalBurnRun,['sentry']);const lethalBurnCard=E.card(lethalBurnRun,'burnfolio');lethalBurnRun.battle.hand=[lethalBurnCard,...['cut','guard','cut','guard'].map(id=>E.card(lethalBurnRun,id))];lethalBurnRun.battle.energy=3;lethalBurnRun.battle.powers.burnstrike=100;const lethalEnemy=lethalBurnRun.battle.enemies[0];lethalEnemy.hp=10;lethalEnemy.maxHp=10;const lethalPlayed=E.playCard(lethalBurnRun,lethalBurnCard.uid);ok('焚牌触发致死被动时先完成焚尽牌结算',lethalPlayed&&lethalBurnRun.phase==='reward'&&lethalBurnRun.battle.discard.some(c=>c.uid===lethalBurnCard.uid));
  }catch(error){ok('v5卡牌钩子自检无异常',false,String(error));}
  return {pass:checks.every(c=>c.pass),checks};
 };
 hookAssignment('selftest',original=>function(){
  const result=original(),extra=E.cardEngineSelftest();if(result&&Array.isArray(result.checks)){
   // The inherited checker predates v7. Validate against the combat engine's
   // explicit registry so new primitives work and unknown effects still fail.
   const coverage=result.checks.find(c=>c.name==='卡牌效果均由规则原语覆盖');
   if(coverage&&Array.isArray(E.combatEffectKinds)){
    const actual=[...new Set(Object.values(E.cards).flatMap(c=>c.effects.map(e=>e.kind)))];
    coverage.detail=actual.filter(kind=>!E.combatEffectKinds.includes(kind));coverage.pass=coverage.detail.length===0;
   }
   result.checks.push(...extra.checks);result.pass=result.checks.every(c=>c.pass);return result;
  }return {pass:extra.pass,checks:extra.checks};
 });
})(window.ES);
