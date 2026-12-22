(function(E){
 'use strict';
 const data=[
  ['emberpin','不熄针','✣','每场战斗开始时获得1余烬。','普通'],['cinderseal','烬印','♨','每回合第一次燃牌，额外获得1余烬。','稀有'],['glassmask','琉璃面','◒','攻击满生命敌人时，该次攻击伤害+5（在虚弱与易伤之前）。','稀有'],['bronzeleaf','三叶铜','❧','每打出3张牌，抽1张牌。','普通'],['thornring','荆指环','✹','战斗开始时获得2反伤。','普通'],['ashvial','温灰瓶','♙','每场战斗胜利后回复3生命。','普通'],['starmap','旧星图','✧','第一回合额外抽2张牌。','传说'],['sootboots','踏灰履','⌁','第一回合额外获得1能量。','稀有'],['jadejar','青玉蛊','◈','每场战斗第一次施加中毒，额外施加1层。','普通'],['twinbell','双响铃','♧','每回合第二次燃牌时，抽1张牌。','稀有'],['coppercoin','无主钱','◎','战斗胜利后额外获得8金铢。','普通'],['lastpage','最后一页','▧','每局一次，受到致命伤时改为保留1生命，并获得12格挡。','传说'],['nightseed','夜种','♧','进入歇脚点时，回复3生命（不影响歇息或升级选择）。','普通'],['wardknot','守城结','⬡','回合开始时，最多保留4格挡，可与牌的保留效果相加。','稀有'],['sunshard','日轮碎片','☀','塔主战斗每回合额外获得1能量。','传说'],['bloodwax','血蜡','◉','每回合第一次燃牌时，回复1生命。','稀有'],['mothwing','灰蛾翅','⋈','上回合燃过牌时，本回合额外抽1张牌。','稀有'],['irontooth','铁齿','✦','每次释放绝式后，获得3力量。','传说'],['teacup','空茶盏','◡','每次完成奇遇后，回复3生命。','普通'],['mirrorplate','碎铜镜','◇','每回合第一次受到攻击时，在格挡前减少2伤害。','稀有'],['charmscroll','纸上灵','▤','每回合第一次打出技能牌，抽1张牌。','普通'],['threadring','红线结','⌘','每次燃牌额外获得1格挡。','普通'],['hollowflute','空心笛','♬','回合结束时若手牌为空，获得6格挡。','普通'],['obsidian','乌曜石','◆','每回合第一次施加灼烧时，同时对该目标施加1虚弱。','传说'],['silverhook','银秤钩','⚖','商店卡牌便宜12金铢，删牌便宜20金铢。','稀有',12,20],['moonpearl','月光珠','☽','每场战斗第一回合获得12格挡。','稀有'],['rustcompass','锈罗盘','✥','每场精英战开始时，获得2力量、1余烬。','传说'],['soulwick','引魂芯','♧','每击败一个敌人，获得1余烬。','传说'],
  ['coalclip','焦箝','⋔','燃掉技能牌时，额外获得1余烬。','普通'],['cindertray','烬盘','▱','燃掉攻击牌时，获得2格挡。','普通'],['venombead','毒脉珠','◉','打出施毒牌时，若场上已有中毒敌人，获得3格挡。','稀有'],['sporecharm','孢铃','❧','回合开始时，若有中毒敌人，获得1余烬。','稀有'],['temperednail','淬火钉','⌁','打出淬炼牌时，获得3格挡。','普通'],['hundredfold','百炼契','✦','每场战斗第一次打出淬炼牌时，获得1余烬。','传说'],['wickreserve','续芯','♨','回合开始时，若余烬少于2，获得1余烬。','稀有'],['aftercinder','余烬回礼','✧','释放绝式后返还1余烬。','稀有'],['ashpillow','灰枕','▤','进入歇脚点时额外回复4生命。','普通'],['tallyhook','掌柜算盘','⚖','商店卡牌和删牌便宜10金铢，可与银秤钩叠加。','稀有',10,10],['roadtoken','旧道签','⌖','经过奇遇节点，为下一场战斗储存1余烬。','稀有'],['waystone','断路石','◆','进入精英节点时获得12金铢。','普通'],
  ['returnclasp','归薪扣','⌘','每回合首次回收燃牌时，获得3格挡。','普通'],['emberloom','余温梭','♨','每回合燃掉攻击牌后，首次打出焚忆牌时，获得1余烬。','稀有'],['mouldwick','霉芯签','❧','每回合首次回收幽毒牌时，使已中毒的存活敌人额外获得1中毒。','稀有'],
  ['emberglass','照薪琉璃','◇','每回合首次以烬化出牌后，获得3格挡。','稀有'],['ashscribe','灰页书记','▤','每回合燃掉第二张牌时，额外获得1余烬。','普通'],['returnloop','回页铜扣','⌘','每回合首次回收燃牌时，抽1张牌。','稀有'],['greenledger','青账灯芯','❧','每回合首次回收幽毒牌时，回复2生命。','普通'],['emberdebt','借火账印','▧','经过奇遇节点时，获得12金铢。','普通'],['coalreader','读灰小签','♧','燃掉攻击牌时，抽1张牌。','稀有']
 ];
 data.push(
  ['phoenixquill','还魂笔','✎','每回合第二燃后，自动回收最近燃掉的1张牌并获得1能量。没有可回收牌时无效。','稀有'],
  ['venompress','百毒瓮','❧','每回合首次燃掉幽毒牌时，使全敌获得3中毒。若已中毒，改为获得5中毒。','稀有'],
  ['ironloom','铸誓机','⬡','每回合首次燃掉铁誓牌时，获得6格挡，再以当前格挡的一半（向下取整）对全敌造成伤害。','稀有'],
  ['embersieve','余烬回环','♧','每回合首次以余烬转化牌消耗余烬后，返还1余烬。','稀有'],
  ['retortseal','回薪扣','♨','本回合先燃牌、再以余烬转化牌消耗余烬后，之后首次燃牌额外获得1余烬；每回合限一次。','稀有'],
  ['salvagescale','拾灰秤','⚖','本回合成功回收燃牌后，首次转化至少1余烬时，获得2格挡并抽1张牌；每回合限一次。','稀有'],
  ['embercasket','封火匣','♨','上回合先燃过牌并实际转化过至少1余烬，且回合结束后仍留有至少1余烬带入本回合，便获得4格挡并抽1张牌；本回合开始时新获得的余烬不计。','稀有'],
  ['pulsebell','脉鸣铃','♪','每回合首次触发余烬脉冲后，获得1能量并抽1张牌；若本回合已燃牌，再获得2格挡。','稀有'],
  ['loopcinder','回环炭芯','♨','触发余烬脉冲后，下一次燃牌额外获得1余烬和3格挡；每回合限一次。','稀有'],
  ['ashdial','灰脉刻盘','◌','每回合首次回收燃牌后，下一次触发余烬脉冲时额外抽1张牌；每回合限一次。','普通'],
  ['cinderstamp','燃痕签','⌑','本回合先燃牌并回收燃牌，再以余烬实际转化触发脉冲时，获得3格挡；每回合限一次。','稀有'],
  ['pulsefuse','脉火熔丝','⟲','每回合首次触发余烬脉冲时，若场上已有中毒敌人，使这些敌人各再中毒1层。','稀有'],
  ['returncounter','回收计数扣','⌘','本回合先燃牌并实际转化，再成功回收燃牌时，获得1能量；每回合限一次。','稀有'],
  ['wickrelay','续芯接线','♨','本回合先燃牌并实际转化后，首次再燃牌时抽1张牌；每回合限一次。','普通'],
  ['pulseanchor','脉回锚','⟲','本回合先燃牌、实际转化触发脉冲并成功回收燃牌后，获得1余烬和3格挡；每回合限一次。','稀有'],
  ['ashledger','灰烬账页','▤','每回合第一次花费余烬时，获得2格挡并抽1张牌。','稀有'],
  ['pulseward','燃脉护符','⬡','本回合先燃牌并实际转化触发余烬脉冲时，获得3格挡；每回合限一次。','稀有'],
  ['returnquill','回页羽签','⌑','本回合完成脉回收束时，抽1张牌；每回合限一次。','稀有'],
  ['fuelgasket','燃脉扣','⬡','本回合先燃牌并实际转化触发余烬脉冲时，获得2格挡；每回合限一次。','普通'],
  ['ashpendulum','回火摆','◌','本回合先燃牌、实际转化触发脉冲并成功回收燃牌后，获得1余烬；每回合限一次。','稀有'],
  ['ashcompass','灰序罗针','⌖','本回合先燃牌、成功回收，再实际转化触发脉冲时，获得2格挡，并使已中毒敌人各再中毒1层；每回合限一次。','普通'],
  ['wickratchet','续芯棘轮','⚙','本回合完成脉回收束后，下一次燃牌额外获得1余烬和3格挡；每回合限一次。','稀有']
 );
 E.relics=Object.fromEntries(data.map(([id,name,icon,desc,rarity,shopDiscount,removeDiscount])=>[id,{id,name,icon,desc,rarity,shopDiscount:shopDiscount||0,removeDiscount:removeDiscount||0}]));

 for(const id of ['ashcompass','wickratchet'])E.relics[id].v19Relic=true;
 E.relicFamilies={
  ember:{name:'炉火',members:['emberpin','cinderseal','twinbell','mothwing','emberloom','ashscribe','coalclip','coalreader','phoenixquill','embersieve','retortseal','embercasket','pulsebell','loopcinder','ashdial','cinderstamp','wickrelay','ashledger','ashpendulum','wickratchet']},
  poison:{name:'青蛊',members:['jadejar','venombead','sporecharm','mouldwick','greenledger','venompress','pulsefuse','ashcompass']},
  guard:{name:'铸铁',members:['thornring','wardknot','mirrorplate','threadring','cindertray','moonpearl','returnclasp','ironloom','salvagescale','returncounter','pulseanchor','fuelgasket']}
 };
 E.relicSynergies=[
  {id:'stoke',name:'添薪',needs:{ember:2},desc:'每回合燃牌后首次烈燃，抽1张。'},
  {id:'culture',name:'养孢',needs:{poison:2},desc:'每回合首次回收时，若其中有幽毒牌，使已中毒的敌人再加2中毒。'},
  {id:'forge',name:'叠甲',needs:{guard:2},desc:'每回合第二燃获得5格挡。'},
  {id:'fume',name:'毒烟',needs:{ember:1,poison:1},desc:'每回合第二燃，使已中毒的敌人获得1灼烧。'},
  {id:'temper',name:'热铸',needs:{ember:1,guard:1},desc:'每回合首次回收时获得3格挡。'},
  {id:'antidote',name:'药盾',needs:{poison:1,guard:1},desc:'每回合首次燃掉技能时，若有敌人中毒，清除自身1层灼烧。'}
 ];
 for(const [id,family] of Object.entries(E.relicFamilies)){
  const links=E.relicSynergies.filter(link=>link.needs[id]);
  for(const member of family.members){
   const relic=E.relics[member];
   relic.family=id;
   relic.desc+='【'+family.name+'】'+links.map(link=>link.name).join('、')+'。';
  }
 }
 for(const link of E.relicSynergies){
  const recipe=Object.entries(link.needs).map(([id,n])=>E.relicFamilies[id].name+'×'+n).join('＋');
  const members=Object.keys(link.needs).map(id=>E.relicFamilies[id].name+'含'+E.relicFamilies[id].members.map(x=>E.relics[x].name).join('、')+'。').join('');
  E.cardKeywords['link-'+link.id]={name:link.name,one:recipe+'。'+link.desc,detail:members+'同一联动只生效一次，不同联动可以叠加。'};
 }

 // Hooks compose existing battle primitives; map, rest, and shop events are
 // dispatched by the world layer when those nodes are visited.
 const hooks={
  phoenixquill:[{event:'burn',when:'secondBurn',effects:[{kind:'autoRecover',n:1}]}],
  venompress:[{event:'burn',when:'firstVenomFuel',effects:[{kind:'pressPoison',n:3}]}],
  ironloom:[{event:'burn',when:'firstGuardFuel',effects:[{kind:'castIron',n:6}]}],
  emberpin:[{event:'start',effects:[{kind:'ember',n:1}]}],
  cinderseal:[{event:'burn',when:'firstBurn',effects:[{kind:'ember',n:1}]}],
  bronzeleaf:[{event:'play',when:'thirdCard',effects:[{kind:'draw',n:1}]}],
  thornring:[{event:'start',effects:[{kind:'thorns',n:2}]}],
  ashvial:[{event:'victory',effects:[{kind:'heal',n:3}]}],
  starmap:[{event:'turn',when:'firstTurn',effects:[{kind:'draw',n:2}]}],
  sootboots:[{event:'turn',when:'firstTurn',effects:[{kind:'energy',n:1}]}],
  twinbell:[{event:'burn',when:'secondBurn',effects:[{kind:'draw',n:1}]}],
  coppercoin:[{event:'victory',effects:[{kind:'gold',n:8}]}],
  sunshard:[{event:'turn',when:'boss',effects:[{kind:'energy',n:1}]}],
  bloodwax:[{event:'burn',when:'firstBurn',effects:[{kind:'heal',n:1}]}],
  mothwing:[{event:'turn',when:'previousBurn',effects:[{kind:'draw',n:1}]}],
  irontooth:[{event:'ultimate',effects:[{kind:'strength',n:3}]}],
  charmscroll:[{event:'play',when:'firstSkill',effects:[{kind:'draw',n:1}]}],
  threadring:[{event:'burn',effects:[{kind:'block',n:1}]}],
  moonpearl:[{event:'turn',when:'firstTurn',effects:[{kind:'block',n:12}]}],
  rustcompass:[{event:'start',when:'elite',effects:[{kind:'strength',n:2},{kind:'ember',n:1}]}],
  soulwick:[{event:'kill',effects:[{kind:'ember',n:1}]}],
  coalclip:[{event:'burn',when:'burnedSkill',effects:[{kind:'ember',n:1}]}],
  cindertray:[{event:'burn',when:'burnedAttack',effects:[{kind:'block',n:2}]}],
  venombead:[{event:'play',when:'playsPoison',effects:[{kind:'block',n:3}]}],
  sporecharm:[{event:'turn',when:'poisonedEnemy',effects:[{kind:'ember',n:1}]}],
  temperednail:[{event:'play',when:'temperedCard',effects:[{kind:'block',n:3}]}],
  hundredfold:[{event:'play',when:'firstTemperedBattle',effects:[{kind:'ember',n:1}]}],
  wickreserve:[{event:'turn',when:'emberLow',effects:[{kind:'ember',n:1}]}],
  aftercinder:[{event:'ultimate',effects:[{kind:'ember',n:1}]}],
  ashpillow:[{event:'rest',effects:[{kind:'heal',n:4}]}],
  roadtoken:[{event:'map',when:'eventNode',effects:[{kind:'ember',n:1}]}],
  waystone:[{event:'map',when:'eliteNode',effects:[{kind:'gold',n:12}]}],
  returnclasp:[{event:'recover',when:'firstRecovery',effects:[{kind:'block',n:3}]}],
  emberloom:[{event:'play',when:'attackFuelToEmber',effects:[{kind:'ember',n:1}]}],
  mouldwick:[{event:'recover',when:'firstPoisonRecovery',effects:[{kind:'poisonExisting',n:1}]}],
  emberglass:[{event:'play',when:'empoweredPlay',effects:[{kind:'block',n:3}]}],
  ashscribe:[{event:'burn',when:'secondBurn',effects:[{kind:'ember',n:1}]}],
  returnloop:[{event:'recover',when:'firstRecovery',effects:[{kind:'draw',n:1}]}],
  greenledger:[{event:'recover',when:'firstPoisonRecovery',effects:[{kind:'heal',n:2}]}],
  emberdebt:[{event:'map',when:'eventNode',effects:[{kind:'gold',n:12}]}],
  coalreader:[{event:'burn',when:'burnedAttack',effects:[{kind:'draw',n:1}]}],
  embersieve:[{event:'play',when:'firstEmberSpend',effects:[{kind:'ember',n:1}]}],
  retortseal:[{event:'burn',when:'afterFuelConversion',effects:[{kind:'ember',n:1}]}],
  salvagescale:[{event:'play',when:'recoveredConversion',effects:[{kind:'block',n:2},{kind:'draw',n:1}]}],
  embercasket:[{event:'turn',when:'carriedFuelConversion',effects:[{kind:'block',n:4},{kind:'draw',n:1}]}],
  pulsebell:[{event:'play',when:'pulseConversion',effects:[{kind:'pulseBell',n:1}]}],
  loopcinder:[{event:'burn',when:'afterPulse',effects:[{kind:'ember',n:1},{kind:'block',n:3}]}],
  ashdial:[{event:'play',when:'recoveredPulse',effects:[{kind:'draw',n:1}]}],
  cinderstamp:[{event:'play',when:'recoveredFuelPulse',effects:[{kind:'block',n:3}]}],
  pulsefuse:[{event:'play',when:'pulseConversion',effects:[{kind:'poisonExisting',n:1}]}],
  returncounter:[{event:'recover',when:'pulseReturn',effects:[{kind:'energy',n:1}]}],
  wickrelay:[{event:'burn',when:'afterFuelConversion',effects:[{kind:'draw',n:1}]}],
  pulseanchor:[{event:'recover',when:'pulseReturn',effects:[{kind:'ember',n:1},{kind:'block',n:3}]}],
  ashledger:[{event:'play',when:'firstEmberSpend',effects:[{kind:'block',n:2},{kind:'draw',n:1}]}],
  pulseward:[{event:'play',when:'fuelledPulse',effects:[{kind:'block',n:3}]}],
  returnquill:[{event:'recover',when:'pulseReturn',effects:[{kind:'draw',n:1}]}],
  fuelgasket:[{event:'play',when:'fuelledPulse',effects:[{kind:'block',n:2}]}],
  ashpendulum:[{event:'recover',when:'pulseReturn',effects:[{kind:'ember',n:1}]}],
  ashcompass:[{event:'play',when:'recoveredFuelPulse',effects:[{kind:'block',n:2},{kind:'poisonExisting',n:1}]}],
  wickratchet:[{event:'burn',when:'afterPulseReturn',effects:[{kind:'ember',n:1},{kind:'block',n:3}]}]
 };
 const mechanics={glassmask:'fullHealthAttack',jadejar:'firstPoison',lastpage:'fatalRescue',nightseed:'restHeal',wardknot:'retainBlock',teacup:'eventHeal',mirrorplate:'firstHitReduction',hollowflute:'emptyHandBlock',obsidian:'firstBurnWeak',silverhook:'shopDiscount',tallyhook:'shopDiscount',pulsebell:'pulseReturn',loopcinder:'afterPulseFuel',ashdial:'recoveredPulse',cinderstamp:'recoveredFuelPulse',pulsefuse:'pulsePoison',returncounter:'recoveredFuelPulse',wickrelay:'afterFuelConversion',pulseanchor:'pulseReturn',ashledger:'firstEmberSpend',pulseward:'fuelledPulse',returnquill:'pulseReturn',fuelgasket:'fuelledPulse',ashpendulum:'pulseReturn',ashcompass:'recoveredFuelPulse',wickratchet:'afterPulseReturn'};
 for(const [id,r] of Object.entries(E.relics)){r.hooks=hooks[id]||[];r.mechanic=mechanics[id]||null;}
})(window.ES);
