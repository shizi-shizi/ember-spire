(function(E){'use strict';
 E.characters={
  warden:{id:'warden',name:'沈烬',title:'守烬人',tag:'以失去之物，守未明之夜。',hp:88,passive:'余温 · 每回合第一次燃牌，获得6格挡；每回合首次回收燃牌，返还2余烬。',ultimate:'万灯归烬',ultText:'消耗6余烬，对所有敌人造成24伤害，获得12格挡。',deck:['cut','emberstitch','firstspark','guard','guard','oathsalvage','spark','kindle','cleave','ashwall']},
  herbalist:{id:'herbalist',name:'苏蘅',title:'渡毒师',tag:'让腐朽之处，再生一枝青。',hp:78,passive:'幽息 · 每回合第一次施加中毒，抽1张牌并获得2格挡。',ultimate:'百草归墟',ultText:'消耗6余烬，使所有敌人获得8中毒、2虚弱，获得16格挡。',deck:['cut','cut','guard','guard','guard','needle','needle','mist','moss','spore']},
  lamplighter:{id:'lamplighter',name:'灯匠·阿烛',title:'守灯匠',tag:'添一寸灯芯，照见未走完的路。',hp:76,passive:'余烬添芯 · 每回合第一次燃牌，额外获得1余烬。',ultimate:'长明引',ultText:'消耗6余烬，使所有敌人获得4灼烧、1虚弱，并获得15格挡。',deck:['cut','cut','guard','guard','guard','spark','kindle','ashguard','tailsting','mist']}
 };
 E.unlocks=[
  {id:'herbalist',name:'苏蘅 · 渡毒师',cost:18,desc:'解锁第二位守夜人，以中毒与再生穿过长夜。'},
  {id:'lamplighter',name:'灯匠·阿烛',cost:30,desc:'以30灰晶解锁第三位守夜人；阿烛擅长燃牌续灯与灼烧控场。'},
  {id:'firepack',name:'失落的焚忆',cost:12,desc:'陨灯、燧心加入奖励与商店。'},
  {id:'poisonpack',name:'青灯古方',cost:12,desc:'百蛊盛放、万物归尘加入奖励与商店。'},
  {id:'guardpack',name:'铁誓残章',cost:12,desc:'不动城、夜读加入奖励与商店。'},
  {id:'heirloom',name:'灯下传承',cost:20,desc:'新旅程额外携带遗物「血蜡」。'},
  {id:'provisions',name:'渡口行囊',cost:15,desc:'新旅程额外获得25金铢。'}
 ];
})(window.ES);
