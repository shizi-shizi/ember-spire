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
  const targeted=effects.filter(e=>['damage','damageEmber','damagePoison','damageBlock','poison','burn','weak','vulnerable'].includes(e.kind));
  const all=targeted.some(e=>e.all);
  switch(c.temper){
   case'ember_edge':{const hit=effects.find(e=>['damage','damageEmber','damagePoison','damageBlock'].includes(e.kind));if(hit)hit.n+=2;else effects.push({kind:'ember',n:1});break;}
   case'ember_flare':effects.push({kind:'burn',n:1,all:targeted.length?all:true});break;
   case'poison_deep':effects.push(targeted.length?{kind:'poison',n:1,all}:{kind:'block',n:1});break;
   case'poison_mend':effects.push({kind:'regen',n:1});break;
   case'guard_wall':effects.push({kind:'block',n:3});break;
   case'guard_thorn':effects.push({kind:'thorns',n:1});break;
  }
  return Object.assign({},d,{up:!!c.up,uid:c.uid,temper:c.temper||null,temperName:(E.temperOptions[d.arch]||[]).find(x=>x.id===c.temper)?.name||null,effects});
 };
 E.effectText=e=>{const n=e.n,p=e.all?'所有敌人':'目标';return ({
  damage:'对'+p+'造成'+n+'伤害'+(e.hits?'，连续'+e.hits+'次':''),block:'获得'+n+'格挡',poison:'使'+p+'获得'+n+'中毒（行动前按层数伤害并减1层，无视格挡）',burn:'使'+p+'获得'+n+'灼烧（行动后每层造成2点，先削格挡再清空）',draw:'抽'+n+'张牌',energy:'获得'+n+'能量',ember:'获得'+n+'余烬',strength:'获得'+n+'力量',thorns:'获得'+n+'反伤',weak:'使'+p+'获得'+n+'虚弱',vulnerable:'使'+p+'获得'+n+'易伤',regen:'获得'+n+'再生',heal:'回复'+n+'生命',venom:'每回合开始时，使所有敌人获得'+n+'中毒',dex:'获得'+n+'敏捷（每次获得格挡时额外增加对应数值）',selfhurt:'失去'+n+'生命（无视格挡）',damageEmber:'造成'+n+'＋当前余烬×'+e.factor+'的攻击伤害',damagePoison:'造成'+n+'＋目标中毒层数的攻击伤害',damageBlock:'造成当前格挡×'+n+'的攻击伤害',poisonDouble:'使目标现有中毒层数变为'+n+'倍（不受烬化加倍）',blockPerBurn:'获得本场燃牌数×'+n+'格挡',blockPerPoison:'获得所有存活敌人中毒总层数×'+n+'格挡（向下取整）',cleanse:'依次清除最多'+n+'种负面状态（虚弱、易伤、中毒、灼烧）',emberturn:'每回合开始时获得'+n+'余烬',burnstrike:'每次燃牌，对随机存活敌人造成'+n+'伤害（不加力量）',afterglow:'每回合第一次燃牌，抽'+n+'张牌',ritual:'每回合开始时获得'+n+'力量',toxicstrike:'每次攻击命中时，施加'+n+'中毒',comboshield:'每打出3张攻击牌，获得'+n+'格挡',retaliate:'回合结束时若有格挡，对所有敌人造成'+n+'伤害（不加力量）',retain:'下回合开始时最多保留'+n+'格挡',drawturn:'每回合开始时额外抽'+n+'张牌'
 })[e.kind]||('未知效果 '+e.kind);};
 E.cardText=c=>E.getCard(c).effects.map(E.effectText).join('；')+'。'+(E.getCard(c).temperName?'已淬炼：'+E.getCard(c).temperName+'。':'')+(E.cards[c.id].type==='能力'?'打出后本场移除。':'');
 E.needsTarget=c=>E.getCard(c).effects.some(e=>['damage','damageEmber','damagePoison','damageBlock','poison','poisonDouble','burn','weak','vulnerable'].includes(e.kind)&&!e.all);
})(window.ES);
