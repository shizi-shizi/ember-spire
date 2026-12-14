(function(E){'use strict';
  E.characters = { warden: {id:'warden',name:'沈烬',title:'守烬人',tag:'以失去之物，守未明之夜。',hp:78,passive:'余温 · 每回合第一次燃牌，获得3格挡。',ultimate:'万灯归烬',ultText:'消耗6余烬，对所有敌人造成24伤害，获得12格挡。',deck:['cut','cut','cut','guard','guard','guard','spark','kindle','cleave','ashwall']} };
 E.characters.herbalist={id:'herbalist',name:'苏蘅',title:'渡毒师',tag:'让腐朽之处，再生一枝青。',hp:78,passive:'幽息 · 每回合第一次施加中毒，抽1张牌并获得2格挡。',ultimate:'百草归墟',ultText:'消耗6余烬，使所有敌人获得8中毒、2虚弱，获得16格挡。',deck:['cut','cut','guard','guard','guard','needle','needle','mist','moss','spore']};
 E.unlocks=[{id:'herbalist',name:'苏蘅 · 渡毒师',cost:18,desc:'解锁第二位守夜人，以中毒与再生穿过长夜。'},{id:'firepack',name:'失落的焚忆',cost:12,desc:'陨灯、燧心加入奖励与商店。'},{id:'poisonpack',name:'青灯古方',cost:12,desc:'百蛊盛放、万物归尘加入奖励与商店。'},{id:'guardpack',name:'铁誓残章',cost:12,desc:'不动城、夜读加入奖励与商店。'},{id:'hardmode',name:'长夜加深',cost:25,desc:'可选进阶难度：敌人生命+15%，攻击+12%。'},{id:'heirloom',name:'灯下传承',cost:20,desc:'新旅程额外携带遗物「血蜡」。'},{id:'provisions',name:'渡口行囊',cost:15,desc:'新旅程额外获得25金铢。'}];

})(window.ES);
