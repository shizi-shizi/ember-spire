(function (E) {
  'use strict';
  E.cards = {};
  const add = (id,name,cost,type,arch,rarity,effects,meta) => E.cards[id] = Object.assign({id,name,cost,type,arch,rarity,effects},meta||{});
  const f = (kind,n,up,extra) => Object.assign({kind,n,up},extra || {});
  add('cut','余烬斩',1,'攻击','ember','初始',[f('damage',6,3)]);
  add('guard','守夜',1,'技能','guard','初始',[f('block',6,3)]);
  add('spark','火种',0,'技能','ember','普通',[f('ember',1,1)]);
  add('kindle','借火',1,'攻击','ember','普通',[f('damage',5,3),f('burn',3,2)]);
  add('cleave','断灯',2,'攻击','ember','普通',[f('damage',11,4,{all:true})]);
  add('ashwall','烬墙',1,'技能','guard','普通',[f('block',8,3),f('ember',1,0)]);
  add('needle','青毒针',1,'攻击','poison','普通',[f('damage',3,2),f('poison',3,2)]);
  add('mist','雾隐',1,'技能','poison','普通',[f('block',5,3),f('weak',2,1)]);
  add('inferno','焚城',2,'攻击','ember','稀有',[f('damage',18,5),f('burn',4,2)]);
  add('cinder','烬雨',1,'攻击','ember','普通',[f('damage',4,2,{all:true}),f('burn',2,1,{all:true})]);
  add('bell','铜铃',0,'技能','guard','普通',[f('block',3,2),f('draw',1,0)]);
  add('sunder','碎碑',1,'攻击','guard','普通',[f('damage',7,3),f('vulnerable',2,1)]);
  add('thorns','棘甲',1,'能力','guard','稀有',[f('thorns',3,1)]);
  add('venom','养蛊',1,'能力','poison','稀有',[f('venom',1,1)]);
  add('focus','燃心',1,'能力','ember','稀有',[f('strength',2,1)]);
  add('bastion','沉城',2,'技能','guard','普通',[f('block',16,5)]);
  add('moss','苔息',1,'技能','poison','普通',[f('regen',3,1)]);
  add('echo','回声',0,'技能','ember','普通',[f('draw',2,1)]);
  add('toxic','蚀骨',2,'技能','poison','稀有',[f('poison',7,3)]);
  add('lantern','悬灯',1,'技能','ember','普通',[f('energy',1,0),f('draw',2,1)]);
 add('twinflame','双生焰',1,'攻击','ember','普通',[f('damage',4,2,{hits:2})]);
 add('firestep','踏火',1,'技能','ember','普通',[f('block',4,3),f('burn',3,2)]);
 add('redletter','血字家书',0,'技能','ember','稀有',[f('selfhurt',3,-1),f('energy',2,0)]);
 add('oath','灯前誓',1,'技能','ember','普通',[f('ember',2,1),f('weak',1,0,{all:true})]);
 add('meteor','陨灯',3,'攻击','ember','传说',[f('damage',14,4,{all:true}),f('burn',3,2,{all:true})]);
 add('scorch','焦痕',1,'攻击','ember','普通',[f('damage',10,3),f('weak',1,1)]);
 add('salvage','拾烬',1,'技能','ember','普通',[f('draw',2,1),f('ember',1,0)]);
 add('pyre','不熄炉',2,'能力','ember','稀有',[f('emberturn',1,1)]);
 add('phoenix','归巢火',1,'技能','ember','稀有',[f('heal',5,2),f('burn',4,2)]);
 add('sunwheel','赤轮',2,'攻击','ember','稀有',[f('damage',7,2,{hits:3})]);
 add('burnthread','烬线',1,'能力','ember','稀有',[f('burnstrike',2,1)]);
 add('warmth','余温成书',1,'能力','ember','稀有',[f('afterglow',1,1)]);
 add('fireheart','燧心',2,'能力','ember','传说',[f('ritual',1,1)]);
 add('blazeblade','薪火刃',1,'攻击','ember','稀有',[f('damageEmber',6,3,{factor:2})]);
 add('ashstorm','焚雪',2,'技能','ember','稀有',[f('burn',6,2,{all:true})]);
 add('sacredfire','一炬天明',3,'攻击','ember','传说',[f('damage',26,7),f('ember',2,1)]);
 add('fang','蛇吻',0,'攻击','poison','普通',[f('damage',3,2),f('poison',2,1)]);
  add('spore','孢雨',1,'技能','poison','普通',[f('poison',2,2,{all:true})]);
 add('dew','草露',1,'技能','poison','普通',[f('block',7,3),f('regen',2,1)]);
  add('rot','腐叶',1,'技能','poison','普通',[f('weak',1,1),f('poison',4,2)]);
 add('coil','蚀心刺',1,'攻击','poison','普通',[f('damagePoison',6,3)]);
 add('bloom','百蛊盛放',2,'技能','poison','传说',[f('poisonDouble',2,0),f('poison',2,2)]);
  add('dusk','薄暮',1,'技能','poison','普通',[f('poison',5,2),f('block',5,2)]);
 add('slow','迟暮',1,'技能','poison','普通',[f('weak',2,1,{all:true})]);
 add('herb','采药',1,'技能','poison','普通',[f('heal',4,2),f('draw',1,0)]);
  add('hive','蛊巢',2,'能力','poison','稀有',[f('venom',1,1),f('poison',2,1,{all:true})]);
 add('silk','缠丝',2,'技能','poison','普通',[f('block',10,4),f('poison',2,2,{all:true})]);
 add('ghostwalk','夜渡',1,'技能','poison','普通',[f('block',9,3),f('draw',1,0)]);
  add('toxinblade','青刃',1,'攻击','poison','普通',[f('damage',5,2),f('poison',4,2)]);
 add('nightdew','夜露',1,'技能','poison','普通',[f('poison',2,1),f('draw',2,1)]);
 add('mire','泥沼',1,'技能','poison','普通',[f('vulnerable',2,1),f('poison',3,2)]);
 add('incense','毒香',1,'能力','poison','稀有',[f('toxicstrike',1,1)]);
  add('decay','万物归尘',2,'技能','poison','传说',[f('poison',8,3,{all:true})]);
 add('lotus','寒莲',2,'技能','poison','稀有',[f('regen',4,1),f('block',8,3)]);
 add('counter','铜壁回锋',1,'攻击','guard','稀有',[f('damageBlock',1,.5)]);
 add('ironwind','铁风',1,'攻击','guard','普通',[f('block',6,3),f('damage',6,3)]);
 add('tower','孤塔',3,'技能','guard','稀有',[f('block',22,7)]);
 add('rivet','铆骨',1,'能力','guard','稀有',[f('dex',2,1)]);
 add('vow','三叩誓',1,'能力','guard','普通',[f('comboshield',5,3)]);
 add('mirror','照夜铜',1,'能力','guard','稀有',[f('retaliate',4,2)]);
 add('unbroken','不动城',2,'能力','guard','传说',[f('retain',6,3)]);
 add('parry','带棘的拥抱',1,'技能','guard','普通',[f('block',4,3),f('thorns',2,1)]);
 add('chain','锁江',1,'攻击','guard','普通',[f('damage',4,1,{hits:3})]);
 add('earthquake','裂地钟',2,'攻击','guard','稀有',[f('damage',8,3,{all:true}),f('block',6,3)]);
 add('fortify','积灰成垒',1,'技能','guard','普通',[f('blockPerBurn',3,1)]);
 add('greenwall','苔城',1,'技能','guard','普通',[f('blockPerPoison',1,.5)]);
 add('resolve','洗尘',1,'技能','guard','普通',[f('cleanse',2,2),f('block',5,3)]);
 add('stillwater','止水',1,'技能','guard','普通',[f('draw',2,1),f('block',3,2)]);
 add('discipline','百炼',1,'技能','guard','普通',[f('strength',1,1),f('block',7,2)]);
 add('watchlight','夜读',2,'能力','guard','传说',[f('drawturn',1,1)]);
 ['meteor','fireheart','bloom','decay','unbroken','watchlight'].forEach((id,i)=>E.cards[id].unlock=['firepack','firepack','poisonpack','poisonpack','guardpack','guardpack'][i]);

 // v5：37 张新牌。旧 id 与旧牌数据保持原样；所有新牌均有可见的数值升级。
 E.cardKeywords={
  innate:{name:'先天',one:'战斗开始时保证进入起手手牌。',detail:'先天牌会优先替换普通起手牌；它仍按正常费用打出，也可被燃掉。'},
  retainCard:{name:'留手',one:'回合结束时若仍在手牌，保留到下回合。',detail:'留手牌会优先加入下回合的五张起手抽牌，不额外增加手牌上限；打出或燃掉后不再保留。'},
  burnHand:{name:'焚尽',one:'本牌结算后燃掉其余手牌，逐张触发燃牌收益。',detail:'先结算本牌，再逐张燃掉其余手牌。燃牌会获得余烬，并触发角色天赋、遗物及燃牌能力；燃牌可通过回燃或回收效果救回，能力牌正常打出后的移除不属于燃牌。'},
  recoverBurn:{name:'回收',one:'将最近燃掉的牌放回弃牌堆。',detail:'从最近燃掉的牌开始，将指定数量放回弃牌堆；之后可正常洗回抽牌堆。仅限本场真正燃掉的牌，不能回收正常打出后移除的能力牌。回收数量不会被烈燃加倍。'},
  burnChain:{name:'连燃',one:'本回合燃掉至少2张牌后，触发额外收益。',detail:'每回合重新计数。燃掉第二张牌前，应权衡将来还能否抽到关键牌；回收不会减少本回合燃牌计数。连燃的余烬收益不会被烈燃加倍。'},
  empowerDraw:{name:'烬读',one:'以烈燃或回燃打出时，额外抽牌。',detail:'只有花费2余烬烬化本牌时才触发；烈燃与回燃都可以触发。抽牌数量不会被烈燃加倍，回燃本身的抽1张牌仍单独结算。'},
  colorless:{name:'无色牌',one:'不属于焚忆、幽毒或铁誓专属构筑。',detail:'无色牌可以进入任一牌组，仍能从流派牌面与既有机制中受益。'}
 };
 const v5=(id,name,cost,type,arch,rarity,effects,meta)=>add(id,name,cost,type,arch,rarity,effects,Object.assign({v5Card:true,rewardWeight:1.3},meta||{}));
 // 焚忆：余烬蓄势、灼烧爆发、燃牌回馈与多段攻击。
 v5('emberledger','焚灯谱',1,'能力','ember','稀有',[f('emberturn',1,1)],{tags:['余烬','蓄势']});
 v5('ashledger','灰烬账册',2,'能力','ember','稀有',[f('burnstrike',1,1),f('afterglow',1,1)],{tags:['燃牌','余烬','抽牌'],rewardWeight:1.35});
 v5('flamewheel','回焰七转',1,'攻击','ember','普通',[f('damage',3,1,{hits:3})],{tags:['多段','攻击']});
 v5('cinderline','余烬穿心',1,'攻击','ember','普通',[f('damageEmber',4,3,{factor:1.5})],{tags:['余烬','攻击']});
 v5('fieldburn','千灯同焚',2,'技能','ember','稀有',[f('burn',3,2,{all:true}),f('ember',1,1)],{tags:['灼烧','余烬'],rewardWeight:1.35});
 v5('kindlingdraw','拾薪读火',0,'技能','ember','普通',[f('draw',1,1),f('ember',1,1)],{tags:['抽牌','余烬']});
 v5('ashguard','灰甲续明',1,'技能','ember','普通',[f('blockPerBurn',2,1),f('block',3,2)],{tags:['燃牌','格挡']});
 v5('firstspark','灯芯先声',1,'攻击','ember','普通',[f('damage',7,3)],{innate:true,tags:['先天','攻击']});
 v5('burnfolio','焚卷成灰',1,'技能','ember','稀有',[f('ember',1,1),f('block',3,2)],{burnHand:true,tags:['焚尽','燃牌','余烬'],rewardWeight:1.35});
 // 幽毒：持续叠层、毒击触发、护毒并行与衰减管理。
 v5('venomheart','千蛊同脉',2,'能力','poison','稀有',[f('venom',1,1)],{tags:['中毒','每回合'] ,rewardWeight:1.35});
 v5('stingloop','毒锋回环',1,'能力','poison','稀有',[f('toxicstrike',1,1)],{tags:['中毒','攻击触发'],rewardWeight:1.35});
 v5('acidrain','青幕腐雨',2,'技能','poison','传说',[f('poison',3,2,{all:true})],{tags:['中毒','全体'],rewardWeight:1.4});
 v5('molt','蜕影刺',1,'攻击','poison','普通',[f('damage',3,2),f('poison',4,2)],{tags:['中毒','攻击']});
 v5('tailsting','尾蛊藏锋',0,'攻击','poison','普通',[f('damage',2,1),f('poison',2,1)],{tags:['中毒','低费']});
 v5('silkroot','毒丝生甲',1,'技能','poison','普通',[f('block',6,3),f('poison',2,1,{all:true})],{tags:['中毒','格挡']});
 v5('eclipsestrike','蚀月追魂',1,'攻击','poison','普通',[f('damagePoison',5,3)],{tags:['中毒','攻击']});
 v5('bloomguard','腐花结盾',1,'技能','poison','稀有',[f('poison',2,1),f('blockPerPoison',0.5,0.5)],{tags:['中毒','格挡'],rewardWeight:1.35});
 v5('poisonpage','留青秘页',1,'技能','poison','普通',[f('poison',4,2)],{retainCard:true,tags:['中毒','留手']});
 // 铁誓：留存格挡、攻击节奏、燃牌铸盾与反击引擎。
 v5('ironclock','不坠城规',2,'能力','guard','稀有',[f('retain',3,2),f('retaliate',3,2)],{tags:['保留格挡','反伤'],rewardWeight:1.35});
 v5('triplewall','三叠拒锋',1,'攻击','guard','普通',[f('block',4,2),f('damage',4,1,{hits:3})],{tags:['多段','格挡']});
 v5('ironchain','铁索回声',1,'攻击','guard','普通',[f('damage',4,1,{hits:3})],{tags:['多段','攻击']});
 v5('bulwarkmemory','守城遗策',1,'技能','guard','普通',[f('block',8,3)],{retainCard:true,tags:['格挡','留手']});
 v5('alloyguard','百炼余甲',1,'技能','guard','普通',[f('blockPerBurn',2,1),f('blockPerPoison',0.5,0.5)],{tags:['燃牌','中毒','格挡']});
 v5('needlewall','针城',2,'能力','guard','稀有',[f('thorns',2,1),f('dex',1,1)],{tags:['反伤','敏捷'],rewardWeight:1.35});
 v5('oathengine','铁誓连环',2,'能力','guard','稀有',[f('comboshield',4,2),f('dex',1,1)],{tags:['连续攻击','格挡'],rewardWeight:1.35});
 v5('temperblow','炉边淬击',1,'攻击','guard','普通',[f('damage',6,3),f('ember',1,1)],{tags:['余烬','攻击']});
 v5('ironstart','立身如铁',1,'技能','guard','普通',[f('block',7,3)],{innate:true,tags:['先天','格挡']});
 // 无色牌用 guard 作为现有 UI 的视觉兼容流派；neutral/colorless 标签决定其数据归属。
 const neutral=(id,name,cost,type,rarity,effects,meta)=>v5(id,name,cost,type,'guard',rarity,effects,Object.assign({neutral:true,faction:'colorless',archetypeTag:'无色',displayArch:'colorless',tags:['无色']},meta||{}));
 neutral('quietferry','泊舟',0,'技能','普通',[f('block',4,2)],{innate:true,tags:['无色','先天','格挡']});
 neutral('oldscroll','无字旧卷',1,'能力','稀有',[f('drawturn',1,1)],{tags:['无色','抽牌','持续'],rewardWeight:1.35});
 neutral('windbell','借风听钟',1,'技能','普通',[f('draw',1,1),f('block',3,2)],{retainCard:true,tags:['无色','抽牌','留手']});
 neutral('redthread','红线因果',1,'攻击','普通',[f('damage',8,3),f('vulnerable',1,1)],{tags:['无色','易伤','攻击']});
 neutral('onebreath','一息尚存',1,'技能','普通',[f('heal',4,2),f('cleanse',1,1)],{tags:['无色','净化','回复']});
 neutral('borrowedember','掌中借火',0,'技能','普通',[f('ember',1,1),f('energy',1,1)],{tags:['无色','余烬','能量']});
 neutral('needlerain','千针过隙',1,'攻击','普通',[f('damage',2,1,{hits:4})],{tags:['无色','多段','攻击']});
 neutral('cloudstep','拨云',1,'技能','普通',[f('cleanse',1,1),f('block',5,2)],{tags:['无色','净化','格挡']});
 neutral('nightnotes','守夜笔记',1,'技能','普通',[f('draw',1,1),f('block',2,2)],{retainCard:true,tags:['无色','抽牌','留手']});
 neutral('lastembers','万火皆烬',1,'技能','稀有',[f('ember',1,1),f('block',3,2)],{burnHand:true,tags:['无色','焚尽','燃牌','余烬'],rewardWeight:1.35});

 // v7 深度：用回收与连燃补齐燃牌后的续航抉择，不提高角色基础数值。
 const v7=(id,name,cost,type,arch,rarity,effects,meta)=>add(id,name,cost,type,arch,rarity,effects,Object.assign({v7Card:true,rewardWeight:1.4},meta||{}));
 v7('cinderrelay','连薪斩',1,'攻击','ember','普通',[f('damagePerBurn',3,1),f('burn',2,1)],{tags:['燃牌','连燃','灼烧'],art:'ember-lantern'});
 v7('emberstitch','缝火刃',1,'攻击','ember','普通',[f('damage',5,3),f('recoverBurn',1,0)],{tags:['回收','燃牌','攻击'],art:'ember-seal'});
 v7('oathsalvage','拾誓成甲',1,'技能','guard','普通',[f('block',5,3),f('recoverBurn',1,0)],{tags:['回收','燃牌','格挡'],art:'guard-knot'});
 v7('ashcadence','灰垒鸣节',1,'技能','guard','稀有',[f('blockPerBurn',1,.5),f('chainEmber',1,1)],{tags:['燃牌','连燃','余烬','格挡'],art:'guard-mirror'});
 v7('smokeseed','烟中留种',1,'技能','poison','普通',[f('poison',3,2),f('chainEmber',1,1)],{tags:['中毒','连燃','余烬'],art:'poison-lotus'});
 v7('charredmap','焦痕路引',1,'技能','guard','普通',[f('block',3,2),f('empowerDraw',1,1)],{neutral:true,faction:'colorless',archetypeTag:'无色',displayArch:'colorless',tags:['无色','烬读','抽牌'],art:'guard-knot'});

 // v8 燃后续行：把燃牌换来的余烬、回收的旧牌与下一轮节奏接成循环。
 const v8=(id,name,cost,type,arch,rarity,effects,meta)=>add(id,name,cost,type,arch,rarity,effects,Object.assign({v8Card:true,rewardWeight:1.35},meta||{}));
 v8('coalstep','踏灰成阵',1,'攻击','ember','普通',[f('damagePerBurn',2,1),f('burn',2,1)],{tags:['燃牌','灼烧','攻击']});
 v8('ashletter','灰烬回信',0,'技能','ember','普通',[f('block',2,2),f('recoverBurn',1,0)],{tags:['回收','格挡','低费']});
 v8('lamplight','灯下留白',1,'技能','ember','普通',[f('ember',1,1),f('empowerDraw',1,1)],{tags:['余烬','烬读','抽牌']});
 v8('returnkiln','归炉诀',2,'技能','ember','稀有',[f('recoverBurn',2,1),f('blockPerBurn',1,1)],{tags:['回收','燃牌','格挡']});
 v8('embertide','余烬潮生',2,'攻击','ember','稀有',[f('damageEmber',5,3,{factor:1.5}),f('burn',2,1)],{tags:['余烬','灼烧','攻击']});
 v8('smokepulse','青烟续焰',1,'技能','poison','普通',[f('poison',2,1,{all:true}),f('chainEmber',1,1)],{tags:['中毒','连燃','余烬']});
 v8('venomember','蛊灯回脉',1,'技能','poison','普通',[f('heal',3,2),f('ember',1,1)],{tags:['回复','余烬']});
 v8('ashvenom','灰毒留痕',1,'攻击','poison','稀有',[f('damagePoison',5,2),f('recoverBurn',1,0)],{tags:['中毒','回收','攻击']});
 v8('emberguard','焚痕成垒',1,'技能','guard','普通',[f('blockPerBurn',2,1),f('recoverBurn',1,0)],{tags:['燃牌','回收','格挡']});
 v8('fuelcounter','余烬回锋',1,'攻击','guard','普通',[f('damage',4,2),f('blockPerBurn',2,1)],{tags:['燃牌','格挡','攻击']});
 v8('ashpledge','灰誓拾薪',1,'技能','guard','稀有',[f('block',5,3),f('recoverBurn',1,0),f('ember',1,1)],{tags:['回收','余烬','格挡']});
 v8('lastwick','末页灯芯',1,'技能','guard','稀有',[f('block',3,2),f('empowerDraw',1,1)],{neutral:true,faction:'colorless',archetypeTag:'无色',displayArch:'colorless',tags:['无色','烬读','抽牌','格挡']});
 // v10 adds an explicit ember conversion choice: spend stored fuel for immediate attack or defense.
 const v10=(id,name,cost,type,arch,rarity,effects,meta)=>add(id,name,cost,type,arch,rarity,effects,Object.assign({v10Card:true,rewardWeight:1.3},meta||{}));
 v10('emberstrike','烬潮穿炉',1,'攻击','ember','普通',[f('emberStrike',4,2,{cap:3,factor:3})],{tags:['余烬','燃牌','转化','攻击'],art:'ember-lantern'});
 v10('cinderward','余烬折甲',1,'技能','ember','普通',[f('emberBlock',4,2,{cap:3,factor:3})],{tags:['余烬','燃牌','转化','格挡'],art:'ember-seal'});
 E.cardKeywords.emberConversion={name:'余烬转化',one:'转化牌可消耗至多3余烬，将每点余烬换成攻击伤害或格挡。',detail:'烬潮穿炉将基础伤害加上每点所耗余烬的额外伤害；余烬折甲将基础格挡加上每点所耗余烬的额外格挡。实际消耗量不超过当前余烬与牌面上限。烈燃会加倍最终伤害或格挡，但不会加倍消耗上限；回燃仍先支付2余烬并回收燃牌。'};
 // v11：把本回合的燃牌、转化与再次添薪连成可主动执行的短循环。
 const v11=(id,name,cost,type,arch,rarity,effects,meta)=>add(id,name,cost,type,arch,rarity,effects,Object.assign({v11Card:true,rewardWeight:1.15},meta||{}));
 v11('kilnscript','窑心铭',1,'能力','ember','稀有',[f('afterglow',1,1)],{kilnEcho:true,tags:['燃牌','余烬','转化','回炼'],art:'ember-seal'});
 v11('ashrake','拾薪断',1,'攻击','ember','普通',[f('damagePerBurn',2,1),f('emberStrike',4,2,{cap:2,factor:2})],{tags:['燃牌','余烬','转化','攻击'],art:'ember-lantern'});
 v11('kilnveil','回炉成垒',1,'技能','guard','稀有',[f('recoverBurn',1,0),f('emberBlock',4,2,{cap:2,factor:2})],{tags:['回收','燃牌','余烬','转化','格挡'],art:'guard-knot'});
 E.cardKeywords.kilnLoop={name:'窑火回炼',one:'本回合先燃牌，再用余烬转化；之后再次燃牌可触发回炼收益。',detail:'窑心铭在本场每回合首次满足“本回合已燃牌，且转化牌至少消耗1余烬”时，额外获得3格挡并抽1张牌。拾薪断会按本回合已燃牌数造成伤害，再消耗至多2余烬攻击。回炉成垒先回收最近燃牌，再将至多2余烬转为格挡。持有回薪扣时，完成一次燃牌后的转化后，再燃牌会额外返还1余烬；每回合限一次。烈燃、回燃、精英词缀与幕间立约仍按原规则结算。'};
 // v12：把一次转化拆成“输出 / 续航”的主动节拍；脉冲只在本牌实际消耗余烬时触发。
 const v12=(id,name,cost,type,arch,rarity,effects,meta)=>add(id,name,cost,type,arch,rarity,effects,Object.assign({v12Card:true,rewardWeight:1.08},meta||{}));
 v12('emberpulse','烬脉回声',1,'攻击','ember','普通',[f('emberStrike',3,2,{cap:2,factor:2}),f('emberPulse',1,1)],{tags:['余烬','转化','回环','抽牌'],art:'ember-lantern'});
 v12('cinderloom','灰烬织盾',1,'技能','guard','普通',[f('emberBlock',3,2,{cap:2,factor:2}),f('emberPulse',1,1)],{tags:['余烬','转化','回环','格挡'],art:'guard-knot'});
 v12('ashweave','余温织谱',1,'能力','ember','稀有',[f('afterglow',1,1),f('emberturn',1,1)],{tags:['燃牌','余烬','回环','持续'],art:'ember-seal'});
 v12('returnflame','回焰拾薪',0,'技能','ember','稀有',[f('recoverBurn',1,0),f('chainEmber',1,1)],{tags:['回收','连燃','余烬','回环'],art:'ember-seal'});
 v12('cinderkey','窑门钥牌',1,'技能','guard','普通',[f('block',4,2),f('recoverBurn',1,0),f('ember',1,1)],{tags:['回收','燃牌','余烬','格挡'],art:'guard-knot'});
 v12('emberrake','烬痕反刃',1,'攻击','ember','普通',[f('damagePerBurn',3,1),f('emberStrike',2,1,{cap:1,factor:4})],{tags:['燃牌','余烬','转化','攻击'],art:'ember-lantern'});
 E.cardKeywords.emberPulse={name:'余烬脉冲',one:'以普通或烈燃打出，本牌实际转化至少1余烬后，获得1能量并按牌面抽牌。',detail:'烬脉回声与灰烬织盾实际转化余烬后，获得1能量并抽1张牌，升级后抽2张。烈燃支付的2余烬不算转化消耗；以回燃打出时，脉冲不触发，回燃自身的回收与抽1张照常。能量返还始终为1，脉冲抽牌也不受烈燃加倍。'};
 E.cardKeywords.v12Loop={name:'回环节拍',one:'燃牌换取转化资源，再在脉冲、回收与留烬之间安排下一步。',detail:'烬脉回声与灰烬织盾以普通或烈燃打出并实际转化余烬后，返还1能量并抽牌。余温织谱连接首燃抽牌与下回合添薪；回焰拾薪把最近燃牌送回弃牌，连燃后再添余烬。拾灰秤奖励先回收再转化；封火匣奖励完成回炼后留住至少1余烬过回合。全部转化仍受牌面上限限制。'};
 // v13：让“先燃 → 脉冲转化 → 再燃”成为可主动安排的第二拍。
 const v13=(id,name,cost,type,arch,rarity,effects,meta)=>add(id,name,cost,type,arch,rarity,effects,Object.assign({v13Card:true,rewardWeight:1.02},meta||{}));
 v13('pulsebraid','脉火编绳',1,'能力','ember','稀有',[f('pulseEcho',1,1),f('afterglow',1,1)],{tags:['余烬','脉冲','回环'],art:'ember-seal'});
 v13('loopflare','环焰回声',1,'攻击','ember','普通',[f('damage',3,2),f('emberStrike',2,1,{cap:1,factor:3}),f('emberPulse',1,1),f('pulseEcho',1,0),f('burn',1,1)],{tags:['余烬','转化','脉冲','回环'],art:'ember-lantern'});
 v13('cinderorbit','灰烬回轨',1,'技能','guard','普通',[f('recoverBurn',1,0),f('emberBlock',2,2,{cap:1,factor:2}),f('emberPulse',1,1),f('pulseEcho',1,0)],{tags:['回收','转化','脉冲','回环','格挡'],art:'guard-knot'});
 v13('ashloop','灰环借页',1,'技能','guard','普通',[f('draw',1,1),f('recoverBurn',1,0),f('pulseEcho',1,1)],{neutral:true,faction:'colorless',archetypeTag:'无色',displayArch:'colorless',tags:['无色','回收','脉冲','回环'],art:'guard-knot'});
 E.cardKeywords.pulseLoop={name:'脉冲回环',one:'本回合先燃牌，再以余烬脉冲转化；下一次燃牌可得到回环回馈。',detail:'脉火编绳与带有“脉冲回环”的牌会记住本场的回环准备。先燃牌，再让转化牌实际消耗至少1余烬并触发余烬脉冲，下一次燃牌额外获得1余烬并抽1张牌；每回合只触发一次。若没有先燃牌，脉冲仍按牌面正常返能量与抽牌，但不会启动回环回馈。烈燃支付的2余烬、回燃支付与正常能力牌移除都不算实际转化。'};
 // v14：让脉冲后的回收与回收后的脉冲成为两种可选择的收束顺序。
 const v14=(id,name,cost,type,arch,rarity,effects,meta)=>add(id,name,cost,type,arch,rarity,effects,Object.assign({v14Card:true,rewardWeight:.88},meta||{}));
 v14('pulseledger','回脉账笺',1,'技能','guard','稀有',[f('emberBlock',2,1,{cap:1,factor:2}),f('emberPulse',1,0),f('recoverAfterPulse',1,0)],{tags:['燃牌','回收','余烬','转化','脉冲','回环'],art:'guard-knot'});
 v14('ashreturn','灰序回函',1,'攻击','ember','普通',[f('recoverBurn',1,0),f('emberStrike',3,2,{cap:1,factor:3}),f('emberPulse',1,0)],{tags:['燃牌','回收','余烬','转化','脉冲'],art:'ember-lantern',rewardWeight:.92});
 E.cardKeywords.pulseReturn={name:'脉回收束',one:'本回合先燃牌，再实际转化余烬触发脉冲，之后首次成功回收燃牌额外获得2格挡。',detail:'“先燃 → 实际转化并触发余烬脉冲 → 成功回收燃牌”完成后，本回合首次回收额外获得2格挡，并记作一次脉回。只统计实际回收的燃牌；烈燃或回燃的支付本身不算转化，能力牌正常移除也不算回收。回脉账笺按“转化、脉冲、回收”排列；灰序回函按“回收、转化、脉冲”排列，可配合燃痕签选择先后顺序。'};
 // v15：让三位角色各自拥有一条可追求的“燃 → 转化 → 脉冲/回收”分支。
 // 角色字段只影响新奖励池；旧存档与旧解锁仍按原规则读取。
 const v15=(id,name,cost,type,arch,rarity,effects,meta)=>add(id,name,cost,type,arch,rarity,effects,Object.assign({v15Card:true,rewardWeight:.86},meta||{}));
 v15('emberhinge','灰脉铰链',1,'技能','guard','稀有',[f('blockPerBurn',2,1),f('emberBlock',2,1,{cap:1,factor:2}),f('pulseEcho',1,1)],{character:'warden',tags:['燃牌','余烬','转化','脉冲','格挡'],art:'guard-knot'});
 v15('cinderhandoff','交薪回斩',1,'攻击','ember','普通',[f('damagePerBurn',2,1),f('recoverBurn',1,0),f('emberStrike',2,1,{cap:1,factor:3})],{character:'warden',tags:['燃牌','回收','余烬','转化','攻击'],art:'ember-lantern'});
 v15('greenstitch','青脉缝甲',1,'技能','poison','普通',[f('poison',3,2),f('emberBlock',2,1,{cap:1,factor:2}),f('emberPulse',1,1)],{character:'herbalist',tags:['中毒','余烬','转化','脉冲','格挡'],art:'poison-lotus'});
 v15('venomreturn','毒灰回针',1,'攻击','poison','稀有',[f('damagePoison',4,2),f('recoverBurn',1,0),f('chainEmber',1,1)],{character:'herbalist',tags:['中毒','回收','连燃','余烬','攻击'],art:'poison-moth'});
 v15('wickchorus','添芯合拍',1,'能力','ember','稀有',[f('afterglow',1,1),f('pulseEcho',1,1),f('burnstrike',1,1)],{character:'lamplighter',tags:['燃牌','脉冲','回环','抽牌','攻击'],art:'ember-seal'});
 v15('lampcoda','灯尾回响',1,'攻击','ember','普通',[f('burn',1,1),f('emberStrike',3,2,{cap:1,factor:2}),f('emberPulse',1,1)],{character:'lamplighter',tags:['灼烧','余烬','转化','脉冲','攻击'],art:'ember-lantern'});
 E.cardKeywords.v15Route={name:'三途回火',one:'按角色把燃牌、余烬转化与脉冲/回收接成主动路线。',detail:'沈烬用“灰脉铰链”把本场燃牌数转成格挡，并用余烬转化准备下一次燃牌；“交薪回斩”先取回最近燃牌，再把余烬换成攻击。苏蘅用“青脉缝甲”在施毒的同时转化余烬并触发脉冲；“毒灰回针”把回收与连燃留给下一拍。阿烛用“添芯合拍”把首燃抽牌、脉冲回环和燃牌伤害叠在一起；“灯尾回响”则把灼烧压在转化脉冲之前。角色专属牌只在对应角色的奖励池出现，旧存档不需要新增字段。'};
 // v16：把三条角色路线各自再分出“脉冲后回收、毒脉转化、连燃添芯”的追逐点。
 const v16=(id,name,cost,type,arch,rarity,effects,meta)=>add(id,name,cost,type,arch,rarity,effects,Object.assign({v16Card:true,rewardWeight:.82},meta||{}));
 v16('cinderbrace','灰脉扣环',1,'技能','guard','稀有',[f('emberBlock',3,1,{cap:1,factor:2}),f('recoverAfterPulse',1,0),f('blockPerBurn',1,1)],{character:'warden',tags:['燃牌','回收','余烬','转化','脉回','格挡'],art:'guard-knot'});
 v16('emberrelay','余烬接薪',1,'攻击','ember','普通',[f('damagePerBurn',2,1),f('emberStrike',2,1,{cap:2,factor:2}),f('recoverAfterPulse',1,0)],{character:'warden',tags:['燃牌','回收','余烬','转化','脉回','攻击'],art:'ember-lantern'});
 v16('verdigrisloom','青锈织脉',1,'技能','poison','普通',[f('poison',2,1),f('emberBlock',2,1,{cap:1,factor:2}),f('emberPulse',1,1)],{character:'herbalist',tags:['中毒','余烬','转化','脉冲','格挡'],art:'poison-lotus'});
 v16('venomsplice','毒脉裁线',1,'攻击','poison','稀有',[f('damagePoison',3,2),f('recoverAfterPulse',1,0),f('chainEmber',1,1)],{character:'herbalist',tags:['中毒','回收','脉回','连燃','余烬','攻击'],art:'poison-moth'});
 v16('wickturn','续芯转环',1,'能力','ember','稀有',[f('afterglow',1,1),f('emberturn',1,1),f('pulseEcho',1,1)],{character:'lamplighter',tags:['燃牌','余烬','脉冲','回环','持续'],art:'ember-seal'});
 v16('cinderchorus','烬声合拍',1,'攻击','ember','普通',[f('burn',2,1),f('emberStrike',2,1,{cap:1,factor:3}),f('emberPulse',1,1),f('burnstrike',1,1)],{character:'lamplighter',tags:['灼烧','燃牌','余烬','转化','脉冲','攻击'],art:'ember-lantern'});
 E.cardKeywords.v16Route={name:'六拍续火',one:'三位角色各有一张牌把脉冲后的回收、毒脉转化或连燃添芯变成下一拍的主动选择。',detail:'沈烬的“灰脉扣环”“余烬接薪”都要求先实际触发脉冲，再回收燃牌，适合把格挡或攻击留到脉冲之后；苏蘅的“青锈织脉”把中毒与余烬格挡绑在一次转化上，“毒脉裁线”在脉回后连燃添薪；阿烛的“续芯转环”把首燃抽牌、回合添烬和脉冲回环叠成持续引擎，“烬声合拍”则在灼烧与转化之间安排燃牌顺序。六张牌只进入对应角色奖励池。'};
 // v17：补齐脉冲起手、回收前后两种顺序，以及持续添芯的奖励缺口。
 const v17=(id,name,cost,type,arch,rarity,effects,meta)=>add(id,name,cost,type,arch,rarity,effects,Object.assign({v17Card:true,rewardWeight:.8},meta||{}));
 v17('ashmantle','灰潮壁',1,'技能','guard','普通',[f('blockPerBurn',1,1),f('emberBlock',3,1,{cap:1,factor:2}),f('emberPulse',1,1)],{character:'warden',tags:['燃牌','余烬','转化','脉冲','格挡'],art:'guard-knot'});
 v17('pulsecleaver','脉回断锋',1,'攻击','ember','稀有',[f('damagePerBurn',2,1),f('emberStrike',3,1,{cap:2,factor:3}),f('recoverAfterPulse',1,0)],{character:'warden',tags:['燃牌','回收','余烬','转化','脉回','攻击'],art:'ember-lantern'});
 v17('venomspindle','青毒回纺',1,'技能','poison','普通',[f('poison',3,1),f('emberBlock',2,1,{cap:1,factor:2}),f('emberPulse',1,0),f('recoverAfterPulse',1,0)],{character:'herbalist',tags:['中毒','回收','余烬','转化','脉冲','脉回','格挡'],art:'poison-lotus'});
 v17('pulsevenom','先脉毒页',1,'攻击','poison','稀有',[f('damagePoison',3,2),f('recoverBurn',1,0),f('emberStrike',2,1,{cap:1,factor:3}),f('emberPulse',1,0)],{character:'herbalist',tags:['中毒','回收','余烬','转化','脉冲','攻击'],art:'poison-moth'});
 v17('wickwitness','添芯听脉',1,'能力','ember','稀有',[f('emberturn',1,1),f('burnstrike',1,1),f('pulseEcho',1,1)],{character:'lamplighter',tags:['燃牌','余烬','脉冲','回环','持续'],art:'ember-seal'});
 v17('cinderreprise','灰烬复奏',1,'攻击','ember','普通',[f('burn',2,1),f('emberStrike',2,1,{cap:1,factor:3}),f('emberPulse',1,1),f('recoverAfterPulse',1,0)],{character:'lamplighter',tags:['灼烧','回收','燃牌','余烬','转化','脉冲','脉回'],art:'ember-lantern'});
 E.cardKeywords.v17Route={name:'七拍续脉',one:'三位角色分别补上脉冲起手、回收前后排序与持续添芯。',detail:'沈烬用“灰潮壁”把燃牌数换成格挡并主动转化，“脉回断锋”则在既有脉冲后把余烬压成攻击并回收；苏蘅用“青毒回纺”把施毒、格挡、脉冲与脉回放在同一拍，“先脉毒页”先回收再转化，供燃痕签接续；阿烛用“添芯听脉”把回合添烬、燃牌伤害和脉冲回环接成长线，“灰烬复奏”可在燃牌、转化脉冲后立即回收。六张牌只进入对应角色奖励池。'};
 const v18=(id,name,cost,type,arch,rarity,effects,meta)=>add(id,name,cost,type,arch,rarity,effects,Object.assign({v18Card:true,rewardWeight:.72},meta||{}));
 v18('kilnreturn','回炉拾页',1,'技能','guard','普通',[f('recoverBurn',1,0),f('emberBlock',3,1,{cap:1,factor:2}),f('emberPulse',1,1)],{character:'warden',tags:['回收','余烬','转化','脉冲','格挡'],art:'guard-knot'});
 v18('pulsecoda','脉回尾斩',1,'攻击','ember','稀有',[f('damagePerBurn',2,1),f('emberStrike',3,1,{cap:2,factor:2}),f('emberPulse',1,1),f('recoverAfterPulse',1,0)],{character:'warden',tags:['燃牌','余烬','转化','脉冲','脉回','攻击'],art:'ember-lantern'});
 v18('venomlatch','青毒扣脉',1,'技能','poison','普通',[f('poison',3,2),f('recoverBurn',1,0),f('emberBlock',2,1,{cap:1,factor:2}),f('emberPulse',1,0)],{character:'herbalist',tags:['中毒','回收','余烬','转化','脉冲','格挡'],art:'poison-lotus'});
 v18('greenrefrain','青叶回针',1,'攻击','poison','稀有',[f('damagePoison',4,2),f('emberStrike',2,1,{cap:1,factor:3}),f('recoverAfterPulse',1,0)],{character:'herbalist',tags:['中毒','余烬','转化','脉回','攻击'],art:'poison-moth'});
 v18('wickcircuit','续芯回路',1,'能力','ember','稀有',[f('burnstrike',1,1),f('pulseEcho',1,1),f('afterglow',1,1)],{character:'lamplighter',tags:['燃牌','脉冲','回环','抽牌','攻击'],art:'ember-seal'});
 v18('cinderbeat','灰火合拍',1,'攻击','ember','普通',[f('damagePerBurn',2,1),f('burn',1,1),f('emberStrike',2,1,{cap:1,factor:2}),f('emberPulse',1,1)],{character:'lamplighter',tags:['灼烧','燃牌','余烬','转化','脉冲','攻击'],art:'ember-lantern'});
 E.cardKeywords.v18Route={name:'回潮六拍',one:'三位角色把脉冲回路拆成回收前转化、复合尾拍与中毒/添芯分支。',detail:'沈烬可先回收再转化，或用“脉回尾斩”把本次转化脉冲收在燃牌之后；苏蘅以“青毒扣脉”先回页再护身，或用青叶回针等待队友/牌组中的脉冲来完成脉回；阿烛用续芯回路把燃牌、脉冲回声与持续添薪接在一起，灰火合拍则提供可主动启动的燃牌脉冲。六张牌只进入对应角色奖励池。'};
 E.cardKeywords.pulseReturn.detail+=' V18继续补上回收前转化与跨牌接续：不必每次都由同一张牌完成燃牌、脉冲和脉回。';
 E.cardKeywords.pulseReturn.detail+=' V15角色牌会把同一顺序拆成三种路线：沈烬偏向格挡与回收，苏蘅偏向施毒后转化，阿烛偏向连续燃牌与灼烧；每条路线都要为下一次脉冲保留余烬。V17进一步补上脉冲起手、先回后转与先转后回的角色牌，让脉回既能作为结尾，也能为下一次转化铺路。';
 const v19=(id,name,cost,type,arch,rarity,effects,meta)=>add(id,name,cost,type,arch,rarity,effects,Object.assign({v19Card:true,rewardWeight:.68},meta||{}));
 v19('stokedguard','燃序壁页',1,'技能','guard','普通',[f('blockPerBurn',1,1),f('emberBlock',3,1,{cap:1,factor:2}),f('retain',2,1)],{character:'warden',retainCard:true,tags:['燃牌','余烬','转化','留手','格挡'],art:'guard-knot'});
 v19('returncleaver','回页断火',2,'攻击','ember','稀有',[f('damagePerBurn',2,1),f('emberStrike',3,1,{cap:2,factor:2}),f('emberPulse',1,1),f('recoverAfterPulse',1,0)],{character:'warden',tags:['燃牌','回收','余烬','转化','脉冲','脉回','攻击'],art:'ember-lantern'});
 v19('venomsuture','青毒缝脉',1,'技能','poison','普通',[f('poison',2,1),f('recoverBurn',1,0),f('emberBlock',2,1,{cap:1,factor:2}),f('emberPulse',1,0),f('cleanse',1,0)],{character:'herbalist',tags:['中毒','回收','余烬','转化','脉冲','净化','格挡'],art:'poison-lotus'});
 v19('greenundertow','青叶潜潮',2,'攻击','poison','稀有',[f('damagePoison',3,2),f('emberStrike',2,1,{cap:1,factor:3}),f('emberPulse',1,1),f('recoverAfterPulse',1,0)],{character:'herbalist',retainCard:true,tags:['中毒','余烬','转化','脉冲','脉回','留手','攻击'],art:'poison-moth'});
 v19('wickferrule','续芯扣环',1,'能力','ember','稀有',[f('emberturn',1,0),f('draw',1,1),f('pulseEcho',1,0)],{character:'lamplighter',innate:true,tags:['先天','燃牌','余烬','脉冲','回环','持续'],art:'ember-seal'});
 v19('lanternrefrain','长明回声',1,'技能','ember','普通',[f('pulseEcho',1,1),f('recoverBurn',1,0),f('emberBlock',2,1,{cap:1,factor:2}),f('emberPulse',1,1)],{character:'lamplighter',tags:['回收','余烬','转化','脉冲','脉回','再燃','格挡'],art:'ember-lantern'});
 E.cardKeywords.v19Route={name:'脉回余响',one:'三位角色分别补上燃痕护壁、毒脉先回再转，以及让下一次燃牌接续脉冲。',detail:'沈烬用燃序壁页把燃痕转成格挡并留住手牌；回页断火则以转化脉冲收束燃痕并完成回收。苏蘅用青毒缝脉先回收再转化并净化自身，青叶潜潮可留手等待余烬。阿烛以先天的续芯扣环搭起添烬与回环，长明回声先回页再转化护身。六张牌只进入对应角色奖励池。'};
 const effectTags={ember:'余烬',damageEmber:'余烬',emberturn:'余烬',emberPulse:'回环',pulseEcho:'回环',burn:'灼烧',burnstrike:'燃牌',afterglow:'燃牌',blockPerBurn:'燃牌',poison:'中毒',poisonDouble:'中毒',venom:'中毒',toxicstrike:'中毒',damagePoison:'中毒',blockPerPoison:'中毒',block:'格挡',retain:'保留格挡',retaliate:'反伤',thorns:'反伤',dex:'敏捷',draw:'抽牌',drawturn:'抽牌',vulnerable:'易伤'};
 Object.values(E.cards).forEach(c=>{
  c.archetypeTag=c.archetypeTag||(c.arch==='ember'?'焚忆':c.arch==='poison'?'幽毒':'铁誓');
  if(!c.tags)c.tags=[...new Set(c.effects.map(e=>effectTags[e.kind]).filter(Boolean))];
  c.tags=[...new Set(c.tags)];
 });
 add('debris','残忆',0,'技能','ember','废牌',[f('selfhurt',2,-1)]);
 const artSets={ 'ember-seal':['cut','spark','kindle','inferno','scorch','sacredfire','pyre','focus','oath','echo','lantern','debris'], 'ember-lantern':['cleave','cinder','twinflame','firestep','redletter','meteor','salvage','phoenix','sunwheel','burnthread','warmth','fireheart','blazeblade','ashstorm'], 'poison-lotus':['needle','fang','spore','dew','rot','bloom','dusk','herb','hive','silk','nightdew','mire','decay','lotus'], 'poison-moth':['mist','venom','coil','ghostwalk','toxinblade','incense','moss','toxic','slow'], 'guard-mirror':['guard','sunder','thorns','bastion','ashwall','bell','counter','ironwind','tower','mirror','parry','chain','earthquake','resolve','discipline'], 'guard-knot':['rivet','vow','unbroken','fortify','greenwall','stillwater','watchlight'] };
 for(const [key,ids] of Object.entries(artSets))ids.forEach(id=>{if(E.cards[id])E.cards[id].art=key;});

})(window.ES);
