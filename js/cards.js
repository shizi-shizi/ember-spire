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
  const targeted=effects.filter(e=>['damage','damageEmber','damagePoison','damageBlock','damagePerBurn','emberStrike','poison','burn','weak','vulnerable'].includes(e.kind));
  const all=targeted.some(e=>e.all);
  switch(c.temper){
   case'ember_edge':{const hit=effects.find(e=>['damage','damageEmber','damagePoison','damageBlock','damagePerBurn','emberStrike'].includes(e.kind));if(hit)hit.n+=2;else effects.push({kind:'ember',n:1});break;}
   case'ember_flare':effects.push({kind:'burn',n:1,all:targeted.length?all:true});break;
   case'poison_deep':effects.push(targeted.length?{kind:'poison',n:1,all}:{kind:'block',n:1});break;
   case'poison_mend':effects.push({kind:'regen',n:1});break;
   case'guard_wall':effects.push({kind:'block',n:3});break;
   case'guard_thorn':effects.push({kind:'thorns',n:1});break;
  }
  return Object.assign({},d,{up:!!c.up,uid:c.uid,temper:c.temper||null,temperName:(E.temperOptions[d.arch]||[]).find(x=>x.id===c.temper)?.name||null,effects});
 };
 E.effectText=e=>{const n=e.n,p=e.all?'所有敌人':'目标';return ({
  recoverBurn:'回收最近燃掉的'+n+'张牌至弃牌堆（不受烈燃加倍）',recoverAfterPulse:'本牌结算脉冲后，再回收最近燃掉的'+n+'张牌至弃牌堆（不受烈燃加倍）',damagePerBurn:'对'+p+'造成本回合燃牌数×'+n+'的攻击伤害',chainEmber:'连燃：本回合燃牌至少2张时，获得'+n+'余烬（不受烈燃加倍）',empowerDraw:'烬读：以烈燃或回燃打出时，抽'+n+'张牌（不受烈燃加倍）',emberPulse:'余烬脉冲：本牌实际转化至少1余烬时，获得1能量并抽'+n+'张牌；烈燃支付与回燃不触发',pulseEcho:'脉冲回环：本回合先燃牌并触发余烬脉冲后，下一次燃牌额外获得1余烬并抽1张牌；每回合一次',damage:'对'+p+'造成'+n+'伤害'+(e.hits?'，连续'+e.hits+'次':''),block:'获得'+n+'格挡',poison:'使'+p+'获得'+n+'中毒（行动前按层数伤害并减1层，无视格挡）',burn:'使'+p+'获得'+n+'灼烧（行动后每层造成2点，先削格挡再清空）',draw:'抽'+n+'张牌',energy:'获得'+n+'能量',ember:'获得'+n+'余烬',strength:'获得'+n+'力量',thorns:'获得'+n+'反伤',weak:'使'+p+'获得'+n+'虚弱',vulnerable:'使'+p+'获得'+n+'易伤',regen:'获得'+n+'再生',heal:'回复'+n+'生命',venom:'每回合开始时，使所有敌人获得'+n+'中毒',dex:'获得'+n+'敏捷（每次获得格挡时额外增加对应数值）',selfhurt:'失去'+n+'生命（无视格挡）',damageEmber:'造成'+n+'＋当前余烬×'+e.factor+'的攻击伤害',emberStrike:'对'+p+'造成'+n+'点基础攻击伤害；消耗至多'+e.cap+'余烬，每点再造成'+e.factor+'点攻击伤害。烈燃加倍总伤害，消耗上限不变',emberBlock:'获得'+n+'点基础格挡；消耗至多'+e.cap+'余烬，每点再获得'+e.factor+'点格挡。烈燃加倍总格挡，消耗上限不变',damagePoison:'造成'+n+'＋目标中毒层数的攻击伤害',damageBlock:'造成当前格挡×'+n+'的攻击伤害',poisonDouble:'使目标现有中毒层数变为'+n+'倍（不受烬化加倍）',blockPerBurn:'获得本场燃牌数×'+n+'格挡',blockPerPoison:'获得所有存活敌人中毒总层数×'+n+'格挡（向下取整）',cleanse:'依次清除最多'+n+'种负面状态（虚弱、易伤、中毒、灼烧）',emberturn:'每回合开始时获得'+n+'余烬',burnstrike:'每次燃牌，对随机存活敌人造成'+n+'伤害（不加力量）',afterglow:'每回合第一次燃牌，抽'+n+'张牌',ritual:'每回合开始时获得'+n+'力量',toxicstrike:'每次攻击命中时，施加'+n+'中毒',comboshield:'每打出3张攻击牌，获得'+n+'格挡',retaliate:'回合结束时若有格挡，对所有敌人造成'+n+'伤害（不加力量）',retain:'下回合开始时最多保留'+n+'格挡',drawturn:'每回合开始时额外抽'+n+'张牌'
 })[e.kind]||('未知效果 '+e.kind);};
 E.cardText=c=>{const d=E.getCard(c);let text=d.effects.map(E.effectText).join('；')+'。';if(d.temperName)text+='已淬炼：'+d.temperName+'。';if(d.type==='能力')text+='打出后本场移除。';if(d.innate)text+='先天：战斗开始时保证进入起手手牌。';if(d.retainCard)text+='留手：回合结束时若仍在手牌，保留到下回合。';if(d.burnHand)text+='焚尽：打出时燃掉其余手牌，并逐张触发燃牌收益。';if(d.kilnEcho)text+='窑火回炼：本回合燃过牌后，首次余烬转化消耗至少1点时，额外获得3格挡并抽1张牌。';if(d.character)text+='角色专属：'+(E.characters?.[d.character]?.name||d.character)+'奖励池。';if(d.neutral)text+='无色牌：可进入任一构筑。';if((d.v5Card||d.v7Card||d.v8Card||d.v10Card||d.v11Card||d.v12Card||d.v13Card||d.v14Card||d.v15Card||d.v16Card||d.v17Card||d.v18Card||d.v19Card)&&d.tags&&d.tags.length)text+='协同标签：'+d.tags.join('、')+'。';return text;};
 E.needsTarget=c=>E.getCard(c).effects.some(e=>['damage','damageEmber','damagePoison','damageBlock','damagePerBurn','emberStrike','poison','poisonDouble','burn','weak','vulnerable'].includes(e.kind)&&!e.all);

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
 hookAssignment('applyStatus',original=>function(r,entity,key,n){
  // Prevent the application itself, including its first-burn relic proc.
  if(key==='burn'&&entity?.variant==='fireveil'&&entity.veil>0&&n>0){
   E.log(r,'隔火 · 挡下'+n+'灼烧');
   r.battle.fx.push({type:'status',target:entity.uid,n:'隔火'});
   return 0;
  }
  return original(r,entity,key,n);
 });
 hookAssignment('applyEvent',original=>function(r,index){
  if(!E.boonEvent(r))return original(r,index);
  const choice=Number.isInteger(index)&&E.boonEvent(r).choices[index];
  return !!choice&&E.chooseBoon(r,choice.id);
 });
 hookAssignment('startBattle',original=>function(r,ids){
  const result=original(r,ids),b=r.battle;if(!b||b.turn!==1)return result;
  const innate=[...b.hand,...b.draw,...b.discard].filter(c=>E.cards[c.id]&&E.cards[c.id].innate);
  for(const card of innate){if(b.hand.some(c=>c.uid===card.uid))continue;const drawIndex=b.draw.findIndex(c=>c.uid===card.uid);if(drawIndex<0)continue;const normalIndex=b.hand.findIndex(c=>!(E.cards[c.id]&&E.cards[c.id].innate));if(normalIndex>=0){const displaced=b.hand.splice(normalIndex,1)[0];b.draw.splice(drawIndex,1);b.draw.push(displaced);}else b.draw.splice(drawIndex,1);b.hand.push(card);}
  return result;
 });
 hookAssignment('endTurn',original=>function(r){
  if(r.phase==='battle'&&r.boons?.includes('torch'))r.battle.ember=0;
  const b=r.battle;if(r.phase==='battle'&&b){const kept=b.hand.filter(c=>E.cards[c.id]&&E.cards[c.id].retainCard);if(kept.length){b.hand=b.hand.filter(c=>!(E.cards[c.id]&&E.cards[c.id].retainCard));b.draw.push(...kept.slice().reverse());}}
  return original(r);
 });
 hookAssignment('playCard',original=>function(r,uid,target){
  const b=r.battle,card=b&&b.hand.find(c=>c.uid===uid),data=card&&E.cards[card.id];
  const armEcho=played=>{if(played&&data&&data.kilnEcho&&r.battle)r.battle.powers.kilnEcho=1;return played;};
  if(!data||!data.burnHand||r.phase!=='battle')return armEcho(original(r,uid,target));
  const enemy=b.enemies.find(e=>e.uid===target&&e.hp>0);
  if(data.cost>b.energy||E.needsTarget(card)&&!enemy)return original(r,uid,target);
  const others=b.hand.filter(c=>c.uid!==uid).map(c=>c.uid);
  const played=original(r,uid,target);if(!played)return false;
  // Resolve the card first so a lethal burn trigger cannot interrupt its own play.
  for(const other of others){if(r.phase!=='battle')break;E.burnCard(r,other);}
  return armEcho(true);
 });
 // v11's ability uses an existing effect for its base draw-on-burn rule and
 // installs one optional battle power after the card resolves.
 // The combat engine reports the actual converted amount after mode payment
 // and any recovery effects, so Warden's refund and 烈燃/回燃 stay exact.
 hookAssignment('trigger',original=>function(r,event,context){
  const result=original(r,event,context);
  if(event!=='play'||!r.battle||r.phase!=='battle'||!(Number(context&&context.spentEmber)>0))return result;
  const b=r.battle,turn=b.turn;r.stats.conversions=(r.stats.conversions||0)+Number(context.spentEmber);b.conversionSpentTurn=turn;
  if(b.burnsThisTurn>0){
   r.stats.fuelledConversions=(r.stats.fuelledConversions||0)+1;
   if(b.fuelledConversionTurn!==turn){b.fuelledConversionTurn=turn;r.stats.fuelledTurns=(r.stats.fuelledTurns||0)+1;}
   if(b.powers.kilnEcho&&b.kilnEchoTurn!==turn){b.kilnEchoTurn=turn;E.block(r,3);E.draw(r,1);E.log(r,'窑心铭 · 窑火回炼');b.fx.push({type:'status',target:'hero',n:'窑火回炼'});}
  }
  return result;
 });
 E.cardEngineSelftest=()=>{
  const checks=[],ok=(name,value,detail)=>checks.push({name,pass:!!value,...(detail?{detail}:{})});
  try{
   const count=Object.keys(E.cards).length,v5=Object.values(E.cards).filter(c=>c.v5Card),v10=Object.values(E.cards).filter(c=>c.v10Card),byArch={ember:v5.filter(c=>c.arch==='ember').length,poison:v5.filter(c=>c.arch==='poison').length,guard:v5.filter(c=>c.arch==='guard'&&!c.neutral).length,neutral:v5.filter(c=>c.neutral).length};
   ok('v5牌池数量与流派分布',count>=105&&byArch.ember>=9&&byArch.poison>=9&&byArch.guard>=9&&byArch.neutral>=7,byArch);
   const weakUpgrades=v5.filter(c=>JSON.stringify(E.getCard({id:c.id,up:false}).effects)===JSON.stringify(E.getCard({id:c.id,up:true}).effects)).map(c=>c.id);
   ok('每张v5牌升级改变效果数值',weakUpgrades.length===0,weakUpgrades);
   ok('新牌含先天、留手与燃牌词条数据',!!E.cardKeywords.innate&&!!E.cardKeywords.retainCard&&!!E.cardKeywords.burnHand&&v5.some(c=>c.innate)&&v5.some(c=>c.retainCard)&&v5.some(c=>c.burnHand));
   ok('v10余烬转化牌与升级登记',v10.length===2&&!!E.cardKeywords.emberConversion&&v10.every(c=>E.getCard({id:c.id,up:false}).effects.some(e=>e.kind==='emberStrike'||e.kind==='emberBlock')&&JSON.stringify(E.getCard({id:c.id,up:false}).effects)!==JSON.stringify(E.getCard({id:c.id,up:true}).effects)));
   const v11=Object.values(E.cards).filter(c=>c.v11Card);
   ok('v11回炼牌登记且升级改变牌面',v11.length===3&&!!E.cardKeywords.kilnLoop&&v11.every(c=>JSON.stringify(E.getCard({id:c.id,up:false}).effects)!==JSON.stringify(E.getCard({id:c.id,up:true}).effects)));
   const loopRun=E.newRun('warden',73311,[]);loopRun.current={type:'fight'};loopRun.relics=['emberpin','retortseal'];E.startBattle(loopRun,['sentry']);const loopBattle=loopRun.battle,loopEnemy=loopBattle.enemies[0];loopEnemy.hp=loopEnemy.maxHp=500;loopBattle.hand=[E.card(loopRun,'kilnscript')];loopBattle.energy=3;const scriptPlayed=E.playCard(loopRun,loopBattle.hand[0].uid);loopBattle.hand=[E.card(loopRun,'guard')];loopBattle.draw=[E.card(loopRun,'cut'),E.card(loopRun,'guard')];const fueled=E.burnCard(loopRun,loopBattle.hand[0].uid);loopBattle.hand.push(E.card(loopRun,'emberstrike'));loopBattle.energy=3;const blockBeforeLoop=loopBattle.block,conversionPlayed=E.playCard(loopRun,loopBattle.hand.find(c=>c.id==='emberstrike').uid,loopEnemy.uid),echoWorked=loopBattle.block===blockBeforeLoop+3&&loopBattle.kilnEchoTurn===loopBattle.turn&&loopRun.stats.fuelledTurns===1;loopBattle.hand=[E.card(loopRun,'cut')];const emberBeforeRetort=loopBattle.ember;E.burnCard(loopRun,loopBattle.hand[0].uid);ok('燃牌后余烬转化触发窑心铭与回薪扣',scriptPlayed&&fueled&&conversionPlayed&&echoWorked&&loopBattle.ember===emberBeforeRetort+2,{ember:loopBattle.ember,block:loopBattle.block,fuelledTurns:loopRun.stats.fuelledTurns});
   const v12=Object.values(E.cards).filter(c=>c.v12Card);ok('v12六张新牌、脉冲和回环图鉴登记',v12.length===6&&!!E.cardKeywords.emberPulse&&!!E.cardKeywords.v12Loop&&v12.every(c=>E.cardText({id:c.id}).length>0&&JSON.stringify(E.getCard({id:c.id,up:false}).effects)!==JSON.stringify(E.getCard({id:c.id,up:true}).effects)));
   const v13=Object.values(E.cards).filter(c=>c.v13Card);ok('v13四张闭环牌与归回关键词登记',v13.length===4&&!!E.cardKeywords.pulseLoop&&v13.every(c=>E.cardText({id:c.id}).length>0&&JSON.stringify(E.getCard({id:c.id,up:false}).effects)!==JSON.stringify(E.getCard({id:c.id,up:true}).effects)));
   const v14=Object.values(E.cards).filter(c=>c.v14Card);ok('v14双向脉回牌与关键词登记',v14.length===2&&!!E.cardKeywords.pulseReturn&&v14.every(c=>E.cardText({id:c.id}).includes('协同标签')&&JSON.stringify(E.getCard({id:c.id,up:false}).effects)!==JSON.stringify(E.getCard({id:c.id,up:true}).effects)));
   const v15=Object.values(E.cards).filter(c=>c.v15Card),roles=['warden','herbalist','lamplighter'];
   const rolePools=Object.fromEntries(roles.map(char=>[char,E.cardPool(E.newRun(char,73329+roles.indexOf(char),[],0)).filter(id=>E.cards[id].v15Card)]));
   ok('v15三角色专属牌与三途回火关键词登记',v15.length===6&&!!E.cardKeywords.v15Route&&v15.every(c=>c.character&&E.characters[c.character]&&E.cardText({id:c.id}).includes('角色专属')&&E.cardText({id:c.id}).includes('协同标签')&&JSON.stringify(E.getCard({id:c.id,up:false}).effects)!==JSON.stringify(E.getCard({id:c.id,up:true}).effects))&&rolePools.warden.includes('emberhinge')&&rolePools.herbalist.includes('greenstitch')&&rolePools.lamplighter.includes('wickchorus'),{v15:v15.map(c=>c.id),rolePools});
   const loopFixture=E.newRun('warden',73330,[]);loopFixture.current={type:'fight'};loopFixture.relics=['pulsebell','loopcinder'];E.startBattle(loopFixture,['sentry']);const lb=loopFixture.battle,le=lb.enemies[0];le.hp=le.maxHp=500;lb.hand=[E.card(loopFixture,'pulsebraid')];lb.energy=3;const setup=E.playCard(loopFixture,lb.hand[0].uid,le.uid);lb.hand=[E.card(loopFixture,'cut')];const firstBurn=E.burnCard(loopFixture,lb.hand[0].uid);lb.ember=1;lb.hand=[E.card(loopFixture,'loopflare')];lb.draw=[E.card(loopFixture,'guard'),E.card(loopFixture,'guard')];const loopPulse=E.playCard(loopFixture,lb.hand[0].uid,le.uid);lb.hand=[E.card(loopFixture,'guard')];const echoBurn=E.burnCard(loopFixture,lb.hand[0].uid);ok('脉冲闭环按先燃、转化、再燃顺序只记一次',setup&&firstBurn&&loopPulse&&echoBurn&&loopFixture.stats.pulseTriggers===1&&loopFixture.stats.pulseLoops===1&&lb.loopcinderTurn===lb.turn&&lb.pulseEchoBurnTurn===lb.turn,{pulseTriggers:loopFixture.stats.pulseTriggers,pulseLoops:loopFixture.stats.pulseLoops,ember:lb.ember,block:lb.block});
   const pulseFixture=seed=>{const r=E.newRun('warden',seed,[]);r.current={type:'fight'};r.relics=[];E.startBattle(r,['sentry']);const b=r.battle,e=b.enemies[0];e.hp=e.maxHp=500;b.hand=[];b.draw=Array.from({length:4},()=>E.card(r,'guard'));b.energy=3;return {r,b,e};};
   const afterReturn=pulseFixture(73331);afterReturn.b.hand=[E.card(afterReturn.r,'cut')];const routeFuel=E.burnCard(afterReturn.r,afterReturn.b.hand[0].uid),routeBlock=afterReturn.b.block;afterReturn.b.hand=[E.card(afterReturn.r,'pulseledger')];afterReturn.b.energy=3;const routePulse=E.playCard(afterReturn.r,afterReturn.b.hand[0].uid);
   const beforeReturn=pulseFixture(73332);beforeReturn.r.relics=['cinderstamp'];beforeReturn.b.hand=[E.card(beforeReturn.r,'cut')];const beforeFuel=E.burnCard(beforeReturn.r,beforeReturn.b.hand[0].uid);beforeReturn.b.hand=[E.card(beforeReturn.r,'ashreturn')];beforeReturn.b.energy=3;const routeStamp=E.playCard(beforeReturn.r,beforeReturn.b.hand[0].uid,beforeReturn.e.uid);
   ok('脉回顺序：脉冲后回收得2格挡，回收后脉冲触发燃痕签',routeFuel&&routePulse&&afterReturn.r.stats.pulseReturns===1&&afterReturn.b.block===routeBlock+6&&beforeFuel&&routeStamp&&beforeReturn.r.stats.pulseReturns===0&&beforeReturn.b.cinderstampTurn===beforeReturn.b.turn&&beforeReturn.b.block>=3,{after:{pulseReturns:afterReturn.r.stats.pulseReturns,block:afterReturn.b.block-routeBlock},before:{pulseReturns:beforeReturn.r.stats.pulseReturns,cinderstampTurn:beforeReturn.b.cinderstampTurn}});
   const normal=pulseFixture(73312);normal.b.ember=1;let pulse=E.card(normal.r,'emberpulse');normal.b.hand=[pulse];const normalPulse=E.playCard(normal.r,pulse.uid,normal.e.uid)&&normal.b.energy===3&&normal.b.draw.length===3&&normal.b.fx.some(x=>x.n==='余烬脉冲');
   const empty=pulseFixture(73313);pulse=E.card(empty.r,'emberpulse');empty.b.hand=[pulse];const noEmberPulse=E.playCard(empty.r,pulse.uid,empty.e.uid)&&empty.b.energy===2&&empty.b.draw.length===4&&!empty.b.fx.some(x=>x.n==='余烬脉冲');
   const paidOnly=pulseFixture(73314);paidOnly.b.ember=2;paidOnly.b.empower='flare';pulse=E.card(paidOnly.r,'emberpulse');paidOnly.b.hand=[pulse];const flarePaymentExcluded=E.playCard(paidOnly.r,pulse.uid,paidOnly.e.uid)&&paidOnly.b.ember===0&&paidOnly.b.energy===2&&paidOnly.b.draw.length===4&&!paidOnly.b.fx.some(x=>x.n==='余烬脉冲');
   const flareConvert=pulseFixture(73315);flareConvert.b.ember=3;flareConvert.b.empower='flare';pulse=E.card(flareConvert.r,'emberpulse');flareConvert.b.hand=[pulse];const flareConversionCounts=E.playCard(flareConvert.r,pulse.uid,flareConvert.e.uid)&&flareConvert.b.energy===3&&flareConvert.b.draw.length===3&&flareConvert.b.fx.some(x=>x.n==='余烬脉冲');
   const rekindle=pulseFixture(73316);rekindle.b.hand=[E.card(rekindle.r,'cut')];E.burnCard(rekindle.r,rekindle.b.hand[0].uid);rekindle.b.ember=3;pulse=E.card(rekindle.r,'emberpulse');rekindle.b.hand=[pulse];rekindle.b.empower='rekindle';const rekindleExcludesPulse=E.playCard(rekindle.r,pulse.uid,rekindle.e.uid)&&rekindle.b.energy===2&&rekindle.b.draw.length===3&&rekindle.b.hand.length===1&&!rekindle.b.fx.some(x=>x.n==='余烬脉冲');
   ok('余烬脉冲按实际转化触发；烈燃支付与回燃不计',normalPulse&&noEmberPulse&&flarePaymentExcluded&&flareConversionCounts&&rekindleExcludesPulse,{normalPulse,noEmberPulse,flarePaymentExcluded,flareConversionCounts,rekindleExcludesPulse});
   const scale=E.newRun('warden',73317,[]);scale.current={type:'fight'};scale.relics=['salvagescale'];E.startBattle(scale,['sentry']);const sb=scale.battle,se=sb.enemies[0];se.hp=se.maxHp=500;sb.hand=[E.card(scale,'cut')];E.burnCard(scale,sb.hand[0].uid);sb.hand=[E.card(scale,'returnflame')];sb.energy=3;E.playCard(scale,sb.hand[0].uid);sb.ember=3;sb.draw=Array.from({length:5},()=>E.card(scale,'guard'));sb.hand=[E.card(scale,'emberpulse')];const scaleBlock=sb.block,scaleDraw=sb.draw.length,scaleFirst=E.playCard(scale,sb.hand[0].uid,se.uid),scaleOnce=sb.block===scaleBlock+2&&sb.draw.length===scaleDraw-2;sb.ember=1;sb.hand=[E.card(scale,'emberpulse')];const afterScale=sb.block,scaleSecond=E.playCard(scale,sb.hand[0].uid,se.uid);ok('拾灰秤须先回收再转化且每回合限一次',scaleFirst&&scaleOnce&&scaleSecond&&sb.block===afterScale&&sb.draw.length===scaleDraw-3);
   const casketRun=(mode,seed)=>{const r=E.newRun('warden',seed,[]);r.current={type:'fight'};r.relics=['embercasket'];E.startBattle(r,['sentry']);const b=r.battle,e=b.enemies[0];e.hp=e.maxHp=500;e.intent={kind:'guard',n:0};b.hand=[E.card(r,'cut'),E.card(r,'guard')];E.burnCard(r,b.hand[0].uid);E.burnCard(r,b.hand[0].uid);if(mode==='convert'){b.hand=[E.card(r,'emberrake')];E.playCard(r,b.hand[0].uid,e.uid);b.ember=1;}else b.ember=1;if(mode==='empty')b.ember=0;if(mode==='carry')b.fuelledConversionTurn=0;b.hand=[];b.draw=Array.from({length:6},()=>E.card(r,'guard'));E.endTurn(r);return {r,b};};
   const carry=casketRun('convert',73318),emptyCarry=casketRun('empty',73319),noConversion=casketRun('carry',73320);ok('封火匣只奖励上回合回炼后带入的余烬',carry.b.turn===2&&carry.b.block===4&&carry.b.hand.length===6&&emptyCarry.b.block===0&&emptyCarry.b.hand.length===5&&noConversion.b.block===0&&noConversion.b.hand.length===5);
   const rewardRun=E.newRun('warden',73001,[]);rewardRun.current={type:'fight'};E.rewards(rewardRun);ok('加权奖励无重复且新牌权重生效',rewardRun.reward.cards.length===3&&new Set(rewardRun.reward.cards).size===3&&v5.every(c=>E.rewardPoolWeights([c.id])[c.id]>1));
   const innateRun=E.newRun('warden',73002,[]);innateRun.deck=['firstspark','cut','guard','cut','guard','cut'].map(id=>E.card(innateRun,id));E.startBattle(innateRun,['sentry']);ok('先天牌进入战斗起手',innateRun.battle.hand.some(c=>c.id==='firstspark'));
   const retainRun=E.newRun('warden',73003,[]);retainRun.deck=['bulwarkmemory','cut','guard','cut','guard','cut'].map(id=>E.card(retainRun,id));E.startBattle(retainRun,['sentry']);const retained=E.card(retainRun,'bulwarkmemory');retainRun.battle.hand=[retained,...['cut','guard','cut','guard'].map(id=>E.card(retainRun,id))];E.endTurn(retainRun);ok('留手牌保留至下一回合',retainRun.phase==='battle'&&retainRun.battle.hand.some(c=>c.uid===retained.uid));
   const burnRun=E.newRun('warden',73004,[]);burnRun.deck=['cut','guard','cut','guard','cut','guard'].map(id=>E.card(burnRun,id));E.startBattle(burnRun,['sentry']);const burnCard=E.card(burnRun,'burnfolio');burnRun.battle.hand=[burnCard,...['cut','guard','cut','guard'].map(id=>E.card(burnRun,id))];burnRun.battle.energy=3;const enemy=burnRun.battle.enemies[0];enemy.hp=Math.max(enemy.hp,80);enemy.maxHp=Math.max(enemy.maxHp,80);const played=E.playCard(burnRun,burnCard.uid);ok('焚尽牌逐张触发燃牌并打出本牌',played&&burnRun.battle.burnsThisTurn===4&&burnRun.battle.exhaust.length===4&&burnRun.battle.discard.some(c=>c.uid===burnCard.uid),{burns:burnRun.battle.burnsThisTurn,exhaust:burnRun.battle.exhaust.length});
   const lethalBurnRun=E.newRun('warden',73005,[]);lethalBurnRun.deck=['cut','guard','cut','guard','cut','guard'].map(id=>E.card(lethalBurnRun,id));lethalBurnRun.current={type:'fight'};E.startBattle(lethalBurnRun,['sentry']);const lethalBurnCard=E.card(lethalBurnRun,'burnfolio');lethalBurnRun.battle.hand=[lethalBurnCard,...['cut','guard','cut','guard'].map(id=>E.card(lethalBurnRun,id))];lethalBurnRun.battle.energy=3;lethalBurnRun.battle.powers.burnstrike=100;const lethalEnemy=lethalBurnRun.battle.enemies[0];lethalEnemy.hp=10;lethalEnemy.maxHp=10;const lethalPlayed=E.playCard(lethalBurnRun,lethalBurnCard.uid);ok('焚牌触发致死被动时先完成焚尽牌结算',lethalPlayed&&lethalBurnRun.phase==='reward'&&lethalBurnRun.battle.discard.some(c=>c.uid===lethalBurnCard.uid));
  }catch(error){ok('v5卡牌钩子自检无异常',false,String(error));}
  return {pass:checks.every(c=>c.pass),checks};
 };
 // Runs both in the offline package (?autotest) and in the DOM-free harness.
 E.depthSelftest=()=>{
  const checks=[];
  const test=(name,fn)=>{
   try{checks.push({name,pass:!!fn()});}
   catch(error){checks.push({name,pass:false,detail:String(error)});}
  };
  const fight=(variant,relics=[],boons=[],difficulty=0)=>{
   const r=E.newRun('herbalist',9401,[],difficulty);
   r.relics=relics;r.boons=boons;
   r.current={type:'boss',variant};
   E.startBattle(r,['kiln']);
   r.battle.hand=[];
   return r;
  };
  const use=(r,id,mode)=>{
   const c=E.card(r,id),b=r.battle;
   b.hand.push(c);
   if(mode==='fuel')return E.burnCard(r,c.uid);
   b.empower=mode||false;
   return E.playCard(r,c.uid,b.enemies[0].uid);
  };
  const burn=(r,id='cut')=>use(r,id,'fuel');
  const enemy=r=>r.battle.enemies[0];
  test('荆衣 · 燃牌解除，次回合重披',()=>{
   const r=fight('briar'),e=enemy(r);
   if(e.status.thorns!==2||!burn(r)||e.status.thorns)return false;
   E.endTurn(r);return e.status.thorns===2;
  });
  test('催漏 · 回收推迟暴怒',()=>{
   const r=fight('hourglass'),e=enemy(r);
   burn(r);E.recoverBurn(r,1);
   return e.rageAt===5&&E.eliteModifierHint(r,e).includes('5');
  });
  test('纸税 · 第三张添残忆，燃技能免税',()=>{
   const a=fight('levy'),b=fight('levy');
   burn(b,'guard');
   for(const r of [a,b])for(let i=0;i<4;i++)use(r,'spark');
   return enemy(a).block===3&&enemy(b).block===0&&a.battle.discard.filter(c=>c.id==='debris').length===1;
  });
  test('隔火 · 先燃牌再施加灼烧',()=>{
   const r=fight('fireveil'),e=enemy(r);
   return !E.applyStatus(r,e,'burn',4)&&burn(r)&&E.applyStatus(r,e,'burn',4)===4;
  });
  test('精英与塔主词缀固定种子预告且不消耗路线随机数',()=>{
   const a=E.newRun('warden',9402,[]),b=E.newRun('warden',9402,[]);
   const rows=r=>r.map.flat().filter(n=>n.type==='elite'||n.type==='boss').map(n=>[n.id,n.type,n.variant]);
   const shown=rows(a),same=JSON.stringify(shown)===JSON.stringify(rows(b));
   const boss=a.map.flat().find(n=>n.type==='boss'),elite=a.map.flat().find(n=>n.type==='elite');
   a.current=boss;const bossEnemy=E.makeEnemy(a,'kiln',0);a.current=elite;const eliteEnemy=E.makeEnemy(a,'bellkeeper',1);
   return same&&a.rng===b.rng&&shown.length>0&&shown.every(n=>E.eliteModifiers[n[2]]&&(n[1]!=='boss'||E.eliteModifiers[n[2]].boss))&&bossEnemy.variant===boss.variant&&eliteEnemy.variant===elite.variant;
  });
  test('荆衣 · 进阶III加厚，进阶V须燃攻击拆除',()=>{
   const a=fight('briar'),b=fight('briar',[],[],5),ea=enemy(a),eb=enemy(b);
   if(ea.briar!==2||eb.briar!==3||!burn(b,'guard')||eb.briar!==3)return false;
   return burn(b,'cut')&&eb.briar===0&&eb.status.thorns===0;
  });
  test('催漏 · 进阶III增力，进阶V缩短倒计时',()=>{
   const a=fight('hourglass'),b=fight('hourglass',[],[],3),c=fight('hourglass',[],[],5),ea=enemy(a),eb=enemy(b),ec=enemy(c);
   if(ea.rageAt!==4||eb.rageAt!==4||ec.rageAt!==3)return false;
   a.battle.turn=4;b.battle.turn=4;c.battle.turn=3;
   E.onVariantTurn(a);E.onVariantTurn(b);E.onVariantTurn(c);
   return ea.status.strength===2&&eb.status.strength===3&&ec.status.strength===3&&ec.rageAt===5;
  });
  test('纸税 · 进阶III加盾，进阶V提前收税',()=>{
   const a=fight('levy'),b=fight('levy',[],[],3),c=fight('levy',[],[],5);
   for(let i=0;i<3;i++){use(a,'spark');use(b,'spark');}
   use(c,'spark');use(c,'spark');
   return enemy(a).block===3&&enemy(a).block>0&&enemy(b).block===6&&enemy(c).block===6&&c.battle.played===2&&c.battle.discard.some(card=>card.id==='debris');
  });
  test('隔火 · 进阶III延长封火，进阶V需要连燃两张',()=>{
   const a=fight('fireveil'),b=fight('fireveil',[],[],3),c=fight('fireveil',[],[],5),ea=enemy(a),eb=enemy(b),ec=enemy(c);
   if(ea.veil!==1||eb.veil!==1||ec.veil!==2)return false;
   if(!burn(c)||ec.veil!==1||E.applyStatus(c,ec,'burn',4)!==0)return false;
   return burn(c)&&ec.veil===0&&E.applyStatus(c,ec,'burn',4)===4;
  });
  test('还魂笔 · 第二燃自动回收并返能量',()=>{
   const r=fight(null,['phoenixquill']);
   burn(r);burn(r,'guard');
   return r.stats.recovered===1&&r.battle.energy===4&&r.battle.discard[0].id==='guard';
  });
  test('百毒瓮 · 已中毒目标加五层，每回合一次',()=>{
   const r=fight(null,['venompress']);enemy(r).status.poison=1;
   burn(r,'needle');burn(r,'needle');return enemy(r).status.poison===6;
  });
  test('铸誓机 · 格挡一半转伤',()=>{
   const r=fight(null,['ironloom']),e=enemy(r);r.battle.block=5;
   burn(r,'guard');return e.hp===e.maxHp-5&&r.battle.block===11;
  });
  test('添薪 · 燃后烈燃仅抽一次',()=>{
   const r=fight(null,['emberpin','emberloom']);r.battle.ember=6;
   burn(r);use(r,'spark','flare');use(r,'spark','flare');return r.battle.hand.length===1;
  });
  test('养孢 · 首次回收幽毒牌',()=>{
   const r=fight(null,['venombead','sporecharm']);enemy(r).status.poison=1;
   burn(r,'needle');E.recoverBurn(r,1);return enemy(r).status.poison===3;
  });
  test('叠甲 · 第二燃格挡',()=>{
   const r=fight(null,['thornring','wardknot']);burn(r);burn(r);return r.battle.block===5;
  });
  test('毒烟 · 第二燃点燃中毒目标',()=>{
   const r=fight(null,['emberpin','jadejar']);enemy(r).status.poison=2;
   burn(r);burn(r);return enemy(r).status.burn===1;
  });
  test('热铸 · 每回合仅首次回收得格挡',()=>{
   const r=fight(null,['emberpin','wardknot']);
   burn(r);burn(r);E.recoverBurn(r,1);E.recoverBurn(r,1);return r.battle.block===3;
  });
  test('药盾 · 首燃技能且有毒敌可消灼烧',()=>{
   const r=fight(null,['jadejar','wardknot']);enemy(r).status.poison=1;r.battle.status.burn=2;
   burn(r,'guard');burn(r,'guard');return r.battle.status.burn===1;
  });
  test('野火 · 连燃抽牌返能量，回收叠灼烧',()=>{
   const r=fight(null,[],['wildfire']);burn(r);burn(r);E.recoverBurn(r,2);
   return r.battle.hand.length===1&&r.battle.energy===4&&r.battle.status.burn===4;
  });
  test('嫁毒 · 首燃施毒，烈燃反噬',()=>{
   const r=fight(null,[],['graft']);burn(r);burn(r);use(r,'spark','flare');
   return enemy(r).status.poison===1&&r.battle.status.poison===3;
  });
  test('归垒 · 首回合扣能量，首次回收攻守兼备',()=>{
   const r=fight(null,[],['rampart']),e=enemy(r);burn(r);E.recoverBurn(r,1);
   return r.battle.energy===2&&r.battle.block===8&&e.hp===e.maxHp-5;
  });
  test('飞烬 · 燃牌伤敌，余烬不跨回合',()=>{
   const r=fight(null,[],['torch']),e=enemy(r);burn(r);E.endTurn(r);
   return e.hp===e.maxHp-5&&r.battle.ember===0;
  });
  test('酿魂 · 回燃施毒，烈燃灼身',()=>{
   const r=fight(null,[],['distill']);r.battle.ember=5;burn(r);
   use(r,'spark','rekindle');use(r,'spark','flare');
   return enemy(r).status.poison===12&&r.battle.status.burn===3;
  });
  test('披甲 · 降能量，首燃技能提供格挡和反伤',()=>{
   const r=fight(null,[],['ironveil']);burn(r,'guard');burn(r,'guard');
   return r.battle.energy===2&&r.battle.block===8&&r.battle.status.thorns===2;
  });
  test('余烬转化 · 烈燃加倍输出，消耗上限不变',()=>{
   const r=fight(null),b=r.battle,e=enemy(r),card=E.card(r,'emberstrike');e.hp=e.maxHp=500;b.ember=5;b.hand=[card];b.empower='flare';
   return E.playCard(r,card.uid,e.uid)&&e.hp===474&&b.ember===0&&b.energy===2;
  });
  test('余烬回环 · 首次转化返烬且每回合重置',()=>{
   const r=fight(null,['embersieve']),b=r.battle,e=enemy(r);e.hp=e.maxHp=500;b.ember=4;let card=E.card(r,'cinderward');b.hand=[card];
   if(!E.playCard(r,card.uid,e.uid)||b.ember!==2||b.embersieveTurn!==1||b.block!==13)return false;
   b.ember=4;card=E.card(r,'emberstrike');b.hand=[card];if(!E.playCard(r,card.uid,e.uid)||b.ember!==1)return false;
   E.endTurn(r);if(r.phase!=='battle'||b.turn!==2)return false;b.ember=4;card=E.card(r,'cinderward');b.hand=[card];
   return E.playCard(r,card.uid,e.uid)&&b.ember===2&&b.embersieveTurn===2;
  });
  test('窑心账页 · 卡牌与遗物锻造选项均可结算',()=>{
   const cardRun=E.newRun('warden',9402,[]);cardRun.phase='event';cardRun.event='kilnledger';
   const relicRun=E.newRun('warden',9404,[]);relicRun.phase='event';relicRun.event='kilnledger';relicRun.gold=30;
   return E.applyEvent(cardRun,0)&&cardRun.deck.some(c=>c.id==='emberstrike')&&cardRun.phase==='map'&&E.applyEvent(relicRun,1)&&E.has(relicRun,'embersieve')&&relicRun.gold===0;
  });
  test('守炉监 · 灼烧后蓄力的精英轮转可结算',()=>{
   const r=E.newRun('warden',9403,[]);r.current={type:'elite'};E.startBattle(r,['kilnmarshal']);r.battle.hand=[];const e=enemy(r);
   if(E.intent(e).kind!=='debuff'||!E.intent(e).n)return false;E.endTurn(r);
   return r.phase==='battle'&&r.battle.status.burn===2&&E.intent(e).kind==='charge'&&E.intent(e).n===7;
  });
  test('听炉童 · 实际余烬转化卸去至多6蓄力',()=>{
   const r=E.newRun('warden',9412,[]);r.current={type:'fight'};r.relics=[];E.startBattle(r,['kilnlistener']);const b=r.battle,e=enemy(r);e.hp=e.maxHp=500;e.status.chargedDamage=10;b.ember=2;const card=E.card(r,'emberpulse');b.hand=[card];
   return E.playCard(r,card.uid,e.uid)&&e.status.chargedDamage===4&&e.depthVentedTurn===b.turn;
  });
  test('锁灰司库 · 每回合首次回收燃牌拆去至多8格挡',()=>{
   const r=E.newRun('warden',9413,[]);r.current={type:'elite'};E.startBattle(r,['ashlock']);const e=enemy(r);r.battle.hand=[E.card(r,'cut'),E.card(r,'guard')];E.burnCard(r,r.battle.hand[0].uid);E.burnCard(r,r.battle.hand[0].uid);e.block=12;E.recoverBurn(r,1);const first=e.block;e.block=12;E.recoverBurn(r,1);return first===4&&e.block===12&&e.recoveryCrackTurn===r.battle.turn;
  });
  test('沈烬 · 每回合首次燃牌获得6格挡',()=>{
   const r=E.newRun('warden',9416,[]);r.current={type:'fight'};E.startBattle(r,['sentry']);r.battle.block=0;r.battle.hand=[E.card(r,'cut')];
   return E.burnCard(r,r.battle.hand[0].uid)&&r.battle.block===6;
  });
  test('两拍之间与寄到明夜的火 · 新事件选项可结算',()=>{
   const card=E.newRun('warden',9414,[]);card.phase='event';card.event='pulseforge';const relic=E.newRun('warden',9415,[]);relic.phase='event';relic.event='sealedember';
   return E.applyEvent(card,0)&&card.deck.some(c=>c.id==='emberpulse')&&E.applyEvent(relic,0)&&E.has(relic,'salvagescale')&&card.phase==='map'&&relic.phase==='map';
  });
  test('v13脉灯妖与回环守门人响应脉冲时机',()=>{
   const a=E.newRun('warden',9417,[]);a.current={type:'fight'};E.startBattle(a,['pulsewisp']);const ae=enemy(a),ab=a.battle;ae.hp=ae.maxHp=500;ab.ember=1;ab.hand=[E.card(a,'loopflare')];E.playCard(a,ab.hand[0].uid,ae.uid);const chargedWithoutBurn=ae.status.chargedDamage;
   const b=E.newRun('warden',9418,[]);b.current={type:'elite'};E.startBattle(b,['loopwarden']);const be=enemy(b),bb=b.battle;be.hp=be.maxHp=500;be.block=10;bb.ember=1;bb.hand=[E.card(b,'cut')];E.burnCard(b,bb.hand[0].uid);bb.hand=[E.card(b,'loopflare')];E.playCard(b,bb.hand[0].uid,be.uid);
   return chargedWithoutBurn===4&&be.block===0&&bb.fx.some(x=>x.n==='脉冲拆盾 −2');
  });
  test('v13脉环谣与回环账页事件可结算',()=>{
   const card=E.newRun('warden',9419,[]);card.phase='event';card.event='pulsechoir';const relic=E.newRun('warden',9420,[]);relic.phase='event';relic.event='loopledger';relic.gold=40;
   return E.applyEvent(card,0)&&card.deck.some(c=>c.id==='pulsebraid')&&E.applyEvent(relic,1)&&E.has(relic,'loopcinder')&&card.phase==='map'&&relic.phase==='map';
  });
  test('v15角色牌池与三途回火顺序可用',()=>{
   const w=E.newRun('warden',9421,[]),h=E.newRun('herbalist',9422,[]),l=E.newRun('lamplighter',9423,[]);
   return E.cardPool(w).includes('emberhinge')&&!E.cardPool(w).includes('greenstitch')&&E.cardPool(h).includes('greenstitch')&&!E.cardPool(h).includes('wickchorus')&&E.cardPool(l).includes('wickchorus')&&!E.cardPool(l).includes('greenstitch')&&E.cardKeywords.v15Route;
  });
  test('v15脉火熔丝在实际脉冲后续毒',()=>{
   const r=E.newRun('herbalist',9424,[]);r.current={type:'fight'};r.relics=['pulsefuse'];E.startBattle(r,['sentry']);const b=r.battle,e=enemy(r);e.hp=e.maxHp=500;e.status.poison=2;b.ember=1;const card=E.card(r,'greenstitch');b.hand=[card];
   return E.playCard(r,card.uid,e.uid)&&e.status.poison===6&&b.pulseReadyTurn===b.turn;
  });
  test('v15回收计数扣与续芯接线只在顺序完成后触发',()=>{
   const r=E.newRun('warden',9425,[]);r.current={type:'fight'};r.relics=['returncounter','wickrelay'];E.startBattle(r,['sentry']);const b=r.battle,e=enemy(r);e.hp=e.maxHp=500;b.hand=[E.card(r,'cut')];E.burnCard(r,b.hand[0].uid);b.ember=1;b.hand=[E.card(r,'pulseledger')];const drawBefore=b.draw.length,energyBefore=b.energy;E.playCard(r,b.hand[0].uid,e.uid);b.hand=[E.card(r,'guard')];const drawMid=b.draw.length;E.burnCard(r,b.hand[0].uid);return b.energy===energyBefore+1&&b.draw.length===drawMid-1&&drawBefore>=0&&b.recoveryCounterTurn===b.turn;
  });
  test('v15听脉使与回收簿官响应脉冲回收顺序',()=>{
   const a=E.newRun('warden',9426,[]);a.current={type:'fight'};E.startBattle(a,['pulseherald']);const ae=enemy(a),ab=a.battle;ae.hp=ae.maxHp=500;ab.ember=1;ab.hand=[E.card(a,'emberpulse')];E.playCard(a,ab.hand[0].uid,ae.uid);const charged=ae.status.chargedDamage;
   const b=E.newRun('warden',9427,[]);b.current={type:'elite'};E.startBattle(b,['cinderregistrar']);const be=enemy(b),bb=b.battle;be.hp=be.maxHp=500;be.block=12;bb.hand=[E.card(b,'cut')];E.burnCard(b,bb.hand[0].uid);bb.ember=1;bb.hand=[E.card(b,'pulseledger')];E.playCard(b,bb.hand[0].uid,be.uid);
   return charged===3&&be.block===5&&bb.fx.some(x=>String(x.n).startsWith('回账拆盾'));
  });
  test('v15三拍织炉与灰桥回身事件可结算',()=>{
   const a=E.newRun('warden',9428,[]);a.phase='event';a.event='pulseweave';const b=E.newRun('herbalist',9429,[]);b.phase='event';b.event='ashcrossing';b.gold=30;
   return E.applyEvent(a,0)&&a.deck.some(c=>c.id==='emberhinge')&&E.applyEvent(b,1)&&E.has(b,'returncounter')&&a.phase==='map'&&b.phase==='map';
  });
  test('v16三角色新牌池与牌面登记',()=>{
   const w=E.newRun('warden',9430,[]),h=E.newRun('herbalist',9431,[]),l=E.newRun('lamplighter',9432,[]);
   return E.cardPool(w).includes('cinderbrace')&&E.cardPool(w).includes('emberrelay')&&!E.cardPool(w).includes('verdigrisloom')&&E.cardPool(h).includes('verdigrisloom')&&E.cardPool(h).includes('venomsplice')&&E.cardPool(l).includes('wickturn')&&E.cardPool(l).includes('cinderchorus')&&E.cardText({id:'cinderbrace'}).includes('脉回')&&E.cardKeywords.v16Route;
  });
  test('v16新遗物响应脉回与余烬消耗',()=>{
   const r=E.newRun('warden',9433,[]);r.current={type:'fight'};r.relics=['pulseanchor','ashledger'];E.startBattle(r,['sentry']);const b=r.battle,e=enemy(r);e.hp=e.maxHp=500;b.hand=[E.card(r,'cut')];E.burnCard(r,b.hand[0].uid);b.ember=1;b.hand=[E.card(r,'pulseledger')];const block=b.block;E.playCard(r,b.hand[0].uid,e.uid);
   return r.stats.pulseReturns===1&&b.ember===3&&b.block>=block+7;
  });
  test('v16游魂与精英响应脉冲回收次序',()=>{
   const a=E.newRun('warden',9434,[]);a.current={type:'fight'};E.startBattle(a,['cinderarchivist']);const ae=enemy(a),ab=a.battle;ae.hp=ae.maxHp=500;ab.ember=1;ab.hand=[E.card(a,'emberpulse')];E.playCard(a,ab.hand[0].uid,ae.uid);
   const b=E.newRun('warden',9435,[]);b.current={type:'elite'};E.startBattle(b,['returnscribe']);const be=enemy(b),bb=b.battle;be.hp=be.maxHp=500;be.block=12;bb.hand=[E.card(b,'cut')];E.burnCard(b,bb.hand[0].uid);bb.ember=1;bb.hand=[E.card(b,'pulseledger')];E.playCard(b,bb.hand[0].uid,be.uid);
   return ae.status.chargedDamage===3&&be.block===4&&bb.fx.some(x=>String(x.n).startsWith('归页拆盾'));
  });
  test('v16灰脉档案与青芯借火选择可结算',()=>{
   const a=E.newRun('warden',9436,[]);a.phase='event';a.event='v16cinderarchive';const b=E.newRun('herbalist',9437,[]);b.phase='event';b.event='v16greenwick';b.gold=30;
   return E.applyEvent(a,0)&&a.deck.some(c=>c.id==='cinderbrace')&&E.applyEvent(b,1)&&E.has(b,'ashledger')&&a.phase==='map'&&b.phase==='map';
  });
  test('v17三角色六张新牌登记并隔离奖励池',()=>{
   const w=E.newRun('warden',9438,[]),h=E.newRun('herbalist',9439,[]),l=E.newRun('lamplighter',9440,[]);
   return E.cardPool(w).includes('ashmantle')&&E.cardPool(w).includes('pulsecleaver')&&!E.cardPool(w).includes('venomspindle')&&E.cardPool(h).includes('venomspindle')&&E.cardPool(h).includes('pulsevenom')&&E.cardPool(l).includes('wickwitness')&&E.cardPool(l).includes('cinderreprise')&&E.cardText({id:'cinderreprise'}).includes('脉回')&&E.cardKeywords.v17Route;
  });
  test('v17燃脉护符与回页羽签只奖励完整脉回',()=>{
   const r=E.newRun('warden',9441,[]);r.current={type:'fight'};r.relics=['pulseward','returnquill'];E.startBattle(r,['sentry']);const b=r.battle,e=enemy(r);e.hp=e.maxHp=500;b.draw=[E.card(r,'guard'),E.card(r,'guard')];b.hand=[E.card(r,'cut')];E.burnCard(r,b.hand[0].uid);b.hand=[E.card(r,'venomspindle')];const block=b.block;E.playCard(r,b.hand[0].uid,e.uid);
   return r.stats.pulseReturns===1&&b.block>=block+9&&b.hand.length===2&&b.v17PulsewardTurn===b.turn;
  });
  test('v17灰线游灯和回页征收官按燃脉回序反应',()=>{
   const a=E.newRun('warden',9442,[]);a.current={type:'fight'};E.startBattle(a,['ashroamer']);const ae=enemy(a),ab=a.battle;ae.hp=ae.maxHp=500;ae.block=10;ab.hand=[E.card(a,'cut')];E.burnCard(a,ab.hand[0].uid);ab.ember=1;ab.hand=[E.card(a,'pulseledger')];E.playCard(a,ab.hand[0].uid,ae.uid);
   const b=E.newRun('warden',9443,[]);b.current={type:'elite'};E.startBattle(b,['returnwarden']);const be=enemy(b),bb=b.battle;be.hp=be.maxHp=500;be.block=10;bb.hand=[E.card(b,'cut'),E.card(b,'guard')];E.burnCard(b,bb.hand[0].uid);E.burnCard(b,bb.hand[0].uid);bb.hand=[E.card(b,'pulseledger')];E.playCard(b,bb.hand[0].uid,be.uid);
   return ae.block===5&&be.block===19&&be.status.chargedDamage===0&&bb.fx.some(x=>String(x.n).startsWith('卸税'));
  });
  test('v17图鉴进度和下一目标兼容旧字段',()=>{
   const codex={cards:[],relics:[],events:[],enemies:[],milestones:[]},p=E.codexProgress(codex),goal=E.depthProgress({codex,weeklyRecords:[]});
   return E.SAVE_VERSION===3&&p.v17.found===0&&p.v17.total===6&&p.v18.found===0&&p.v18.total===6&&goal.nextGoal.includes('V19');
  });
  test('v18六张角色牌登记并隔离奖励池',()=>{
   const w=E.newRun('warden',9444,[]),h=E.newRun('herbalist',9445,[]),l=E.newRun('lamplighter',9446,[]);
   return E.cardPool(w).includes('kilnreturn')&&E.cardPool(w).includes('pulsecoda')&&!E.cardPool(w).includes('venomlatch')&&E.cardPool(h).includes('venomlatch')&&E.cardPool(h).includes('greenrefrain')&&E.cardPool(l).includes('wickcircuit')&&E.cardPool(l).includes('cinderbeat')&&E.cardText({id:'greenrefrain'}).includes('脉回')&&E.cardKeywords.v18Route;
  });
  test('v18两遗物奖励完整燃脉回收序',()=>{
   const r=E.newRun('herbalist',9447,[]);r.current={type:'fight'};r.relics=['fuelgasket','ashpendulum'];E.startBattle(r,['sentry']);const b=r.battle,e=enemy(r);e.hp=e.maxHp=500;b.hand=[E.card(r,'guard')];E.burnCard(r,b.hand[0].uid);b.ember=2;b.hand=[E.card(r,'pulsecoda')];b.draw=[E.card(r,'guard')];E.playCard(r,b.hand[0].uid,e.uid);
   return r.stats.pulseReturns===1&&b.block>=2&&b.ember===1;
  });
  test('v18噬脉蛾与烬脉巡官读取燃牌脉冲回收顺序',()=>{
   const a=E.newRun('herbalist',9448,[]);a.current={type:'fight'};a.relics=[];E.startBattle(a,['emberleecher']);const ae=enemy(a),ab=a.battle;ae.hp=ae.maxHp=500;ab.hand=[E.card(a,'guard')];E.burnCard(a,ab.hand[0].uid);E.recoverBurn(a,1);ab.ember=2;ab.hand=[E.card(a,'kilnreturn')];E.playCard(a,ab.hand[0].uid,ae.uid);
   const b=E.newRun('herbalist',9449,[]);b.current={type:'elite'};b.relics=[];E.startBattle(b,['embermarshal']);const be=enemy(b),bb=b.battle;be.hp=be.maxHp=500;bb.hand=[E.card(b,'guard')];E.burnCard(b,bb.hand[0].uid);bb.ember=2;bb.hand=[E.card(b,'pulsecoda')];E.playCard(b,bb.hand[0].uid,be.uid);
   return ae.block===5&&ab.ember===1&&be.block===0&&be.pulseWard===0&&b.stats.pulseReturns===1;
  });
  test('v18事件、图鉴发现与里程碑延续',()=>{
   const ids=Object.values(E.cards).filter(c=>c.v18Card).map(c=>c.id),codex={cards:[],relics:[],events:[],enemies:[],fuelledRuns:0,fuelledTurns:0,conversions:0,pulseTriggers:0,pulseLoops:0,pulseReturns:0,milestones:[]};
   const r=E.newRun('warden',9450,[]);r.deck=ids.map(id=>E.card(r,id));const meta={codex,weeklyRecords:[]};E.recordCodex(r,meta);const p=E.codexProgress(meta.codex),progress=E.depthProgress(meta);
   return E.events.length===48&&p.events.total===45&&E.events.some(e=>e.id==='v18pulsearchive')&&E.events.some(e=>e.id==='v18returnloom')&&p.cards.total===173&&p.relics.total===71&&p.enemies.total===46&&p.v18.found===6&&meta.codex.milestones.includes('sixV18Cards')&&progress.milestones.some(x=>x.id==='sixV18Cards'&&x.done);
  });
  test('v19六张专属牌、先天留手与升级登记',()=>{
   const cards=Object.values(E.cards).filter(c=>c.v19Card);
   return E.VERSION==='19.0.0'&&cards.length===6&&['warden','herbalist','lamplighter'].every(char=>cards.filter(c=>c.character===char).length===2)&&cards.every(c=>E.cardPool(E.newRun(c.character,19501,[])).includes(c.id)&&E.cardText({id:c.id}).includes('协同标签')&&JSON.stringify(E.getCard({id:c.id}).effects)!==JSON.stringify(E.getCard({id:c.id,up:true}).effects))&&E.cards.stokedguard.retainCard&&E.cards.greenundertow.retainCard&&E.cards.wickferrule.innate;
  });
  test('v19燃序壁页按燃痕转化并留住手牌',()=>{
   const r=E.newRun('herbalist',19502,[]);r.current={type:'fight'};r.relics=[];E.startBattle(r,['sentry']);enemy(r).hp=enemy(r).maxHp=500;burn(r,'guard');r.battle.ember=1;use(r,'stokedguard');
   return r.stats.pulseReturns===0&&r.battle.block===6&&r.battle.status.retain===2&&r.battle.exhaust.some(c=>c.id==='guard');
  });
  test('v19灰序罗针只奖励先回后脉',()=>{
   const r=E.newRun('herbalist',19503,[]);r.current={type:'fight'};r.relics=['ashcompass'];E.startBattle(r,['sentry']);enemy(r).hp=enemy(r).maxHp=500;burn(r,'guard');r.battle.ember=2;use(r,'venomsuture');
   return enemy(r).status.poison===3&&r.battle.fx.some(x=>x.n==='灰序罗针')&&r.stats.pulseReturns===0;
  });
  test('v19续芯棘轮要求完整脉回，之后再燃仅一次',()=>{
   const r=E.newRun('herbalist',19504,[]);r.current={type:'fight'};r.relics=['wickratchet'];E.startBattle(r,['sentry']);enemy(r).hp=enemy(r).maxHp=500;burn(r,'guard');r.battle.ember=2;use(r,'returncleaver');const block=r.battle.block,ember=r.battle.ember;burn(r,'guard');const first=r.battle.block===block+3&&r.battle.ember===ember+2;burn(r,'guard');
   return first&&r.battle.block===block+3&&r.battle.ember===ember+3&&r.battle.v19RatchetTurn===r.battle.turn;
  });
  test('v19返灰甲与脉序监印在完整脉回后卸压',()=>{
   const rows=['returnhusk','pulsechancellor'].map((id,i)=>{const r=E.newRun('herbalist',19505+i,[]);r.current={type:'elite'};r.relics=[];E.startBattle(r,[id]);const e=enemy(r);e.hp=e.maxHp=500;e.status.chargedDamage=5;burn(r,'guard');r.battle.ember=2;use(r,'greenundertow');return r.stats.pulseReturns===1&&e.status.weak===1&&e.status.chargedDamage===5&&(id!=='returnhusk'||e.block===0);});
   return rows.every(Boolean);
  });
  test('v19发现、里程碑与具名下一目标延续',()=>{
   const r=E.newRun('warden',19507,[]),m={codex:{},weeklyRecords:[]};r.deck=Object.values(E.cards).filter(c=>c.v19Card).map(c=>E.card(r,c.id));r.relics=['ashcompass','wickratchet'];r.eventsSeen=['v19sequencekiln','v19wickbench'];r.codexSeen={enemies:['returnhusk','pulsechancellor']};E.recordCodex(r,m);const p=E.depthProgress(m);
   return p.v19.complete&&p.codex.v19.found===6&&m.codex.milestones.includes('sixV19Cards')&&m.codex.milestones.includes('allV19Content')&&p.nextGoal.length>0&&E.codexProgress({}).v18.total===6;
  });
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
   result.checks.push(...extra.checks,...E.depthSelftest().checks);result.pass=result.checks.every(c=>c.pass);return result;
  }return {pass:extra.pass,checks:extra.checks};
 });
})(window.ES);
