(function(E){
 'use strict';
 const data=[
 ['emberpin','不熄针','✣','每场战斗开始时获得1余烬。'],['cinderseal','烬印','♨','每回合第一次燃牌，额外获得1余烬。'],['glassmask','琉璃面','◒','攻击满生命敌人时，该次攻击伤害+5（在虚弱与易伤之前）。'],['bronzeleaf','三叶铜','❧','每打出3张牌，抽1张牌。'],['thornring','荆指环','✹','战斗开始时获得2反伤。'],['ashvial','温灰瓶','♙','每场战斗胜利后回复3生命。'],['starmap','旧星图','✧','第一回合额外抽2张牌。'],['sootboots','踏灰履','⌁','第一回合额外获得1能量。'],['jadejar','青玉蛊','◈','每场战斗第一次施加中毒，额外施加1层。'],['twinbell','双响铃','♧','每回合第二次燃牌时，抽1张牌。'],['coppercoin','无主钱','◎','战斗胜利后额外获得8金铢。'],['lastpage','最后一页','▧','每局一次，受到致命伤时改为保留1生命，并获得12格挡。'],['nightseed','夜种','♧','进入歇脚点时，回复3生命（不影响歇息或升级选择）。'],['wardknot','守城结','⬡','回合开始时，最多保留4格挡，可与牌的保留效果相加。'],['sunshard','日轮碎片','☀','塔主战斗每回合额外获得1能量。'],['bloodwax','血蜡','◉','每回合第一次燃牌时，回复1生命。'],['mothwing','灰蛾翅','⋈','上回合燃过牌时，本回合额外抽1张牌。'],['irontooth','铁齿','✦','每次释放绝式后，获得3力量。'],['teacup','空茶盏','◡','每次完成奇遇后，回复3生命。'],['mirrorplate','碎铜镜','◇','每回合第一次受到攻击时，在格挡前减少2伤害。'],['charmscroll','纸上灵','▤','每回合第一次打出技能牌，抽1张牌。'],['threadring','红线结','⌘','每次燃牌额外获得1格挡。'],['hollowflute','空心笛','♬','回合结束时若手牌为空，获得6格挡。'],['obsidian','乌曜石','◆','每回合第一次施加灼烧时，同时对该目标施加1虚弱。'],['silverhook','银秤钩','⚖','商店卡牌便宜12金铢，删牌便宜20金铢。'],['moonpearl','月光珠','☽','每场战斗第一回合获得12格挡。'],['rustcompass','锈罗盘','✥','每场精英战开始时，获得2力量、1余烬。'],['soulwick','引魂芯','♧','每击败一个敌人，获得1余烬。']
 ];
 E.relics=Object.fromEntries(data.map(([id,name,icon,desc])=>[id,{id,name,icon,desc}]));


 // Hooks compose existing battle primitives. Special rules declare a named mechanic.
 const hooks={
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
  soulwick:[{event:'kill',effects:[{kind:'ember',n:1}]}]
 };
 const mechanics={glassmask:'fullHealthAttack',jadejar:'firstPoison',lastpage:'fatalRescue',nightseed:'restHeal',wardknot:'retainBlock',teacup:'eventHeal',mirrorplate:'firstHitReduction',hollowflute:'emptyHandBlock',obsidian:'firstBurnWeak',silverhook:'shopDiscount'};
 for(const [id,r] of Object.entries(E.relics)){r.hooks=hooks[id]||[];r.mechanic=mechanics[id]||null;}
})(window.ES);
