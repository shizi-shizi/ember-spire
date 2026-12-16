(function(E){'use strict';
  const a = (n,hits) => ({kind:'attack',n,hits:hits||1});
  const g = n => ({kind:'guard',n});
  // v7 modifiers share existing portraits and intent/status FX. Missing variant means legacy rules.
  E.eliteModifiers = {
    cinderseal:{id:'cinderseal',name:'封薪',summary:'首次燃牌使下次攻击蓄力；烬化可熄灭。',detail:'每回合首次燃牌，使此精英下次攻击蓄力4。任意烬化牌在结算前清除这项蓄力，原有蓄力保留。进阶V：每回合前两次燃牌均触发，封薪蓄力最多8。'},
    mirror:{id:'mirror',name:'照影',summary:'先普通攻击破镜，再烬化可避开护盾。',detail:'每回合首次烬化牌结算前，此精英获得6格挡。先打出1张未烬化的攻击牌，可使照影本回合失效。进阶V：需要先打出2张未烬化攻击牌。照影每回合最多护盾一次。'},
    tithe:{id:'tithe',name:'索忆',summary:'首次燃掉的牌退回弃牌，精英获得格挡。',detail:'每回合首次燃牌后，那张牌从燃尽区退回弃牌堆，燃牌收益照常触发；此精英获得5格挡。因此可燃掉重要牌保留构筑，但须处理护盾。进阶V：每回合前两次燃牌均触发；已退回的牌不能成为回燃回收目标。'}
  };
  E.enemies = {
    moth:{id:'moth',name:'食烬蛾',hp:24,act:1,pattern:[a(6),a(4,2),g(5)]},
    sentry:{id:'sentry',name:'空甲卫',hp:32,act:1,pattern:[g(9),a(11),{kind:'buff',n:2},a(5,2)]},
    scribe:{id:'scribe',name:'抄魂吏',hp:29,act:1,pattern:[{kind:'debuff',n:2,status:'weak'},a(8),a(10)]},
    wolf:{id:'wolf',name:'裂瓷犬',hp:28,act:1,pattern:[a(4,2),a(10),g(7)]},
    bellkeeper:{id:'bellkeeper',name:'悬钟者',hp:68,act:1,elite:true,pattern:[a(7,2),g(16),{kind:'debuff',n:2,status:'burn'},{kind:'buff',n:3},a(20)]},
    kiln:{id:'kiln',name:'无面炉主',hp:145,act:1,boss:true,pattern:[a(13),{kind:'debuff',n:2,status:'burn'},a(8,2),g(18)],phaseText:'二相：攻击增强，灼烧加深；每次行动都已预告。'},
    candle:{id:'candle',name:'窃灯童',hp:26,act:1,pattern:[{kind:'junk',n:1},a(9),a(4,2)]},
    bandit:{id:'bandit',name:'白骨伞客',hp:34,act:1,pattern:[a(7),{kind:'debuff',n:2,status:'vulnerable'},a(12)]},
    archivist:{id:'archivist',name:'焚书判官',hp:74,act:1,elite:true,pattern:[{kind:'junk',n:2},{kind:'debuff',n:1,status:'burn'},a(15),{kind:'buff',n:3},a(6,3)]},
    bat:{id:'bat',name:'噬忆蝠',hp:27,act:1,pattern:[a(4,2),{kind:'junk',n:1},{kind:'debuff',n:2,status:'weak'},a(5,2)]},
    rust:{id:'rust',name:'锈甲傀',hp:43,act:1,thorns:3,pattern:[g(15),a(8),{kind:'debuff',n:1,status:'weak'},a(5,2)]},
    bride:{id:'bride',name:'哭嫁女',hp:86,act:1,elite:true,pattern:[{kind:'debuff',n:2,status:'weak'},{kind:'summon',n:1,id:'wisp'},a(7,2),{kind:'debuff',n:1,status:'vulnerable'},g(13)]},
    widow:{id:'widow',name:'织灰娘',hp:43,act:2,pattern:[{kind:'debuff',n:4,status:'poison'},a(5,3),g(12)]},
    assassin:{id:'assassin',name:'折影客',hp:40,act:2,pattern:[a(6,3),{kind:'debuff',n:2,status:'weak'},a(19)]},
    censer:{id:'censer',name:'沉香兽',hp:52,act:2,thorns:2,pattern:[g(15),a(15),{kind:'buff',n:2},a(8,2)]},
    porcelain:{id:'porcelain',name:'百裂瓷偶',hp:45,act:2,pattern:[a(13),{kind:'junk',n:2},a(5,3)]},
    ferryman:{id:'ferryman',name:'无舟渡叟',hp:46,act:2,pattern:[{kind:'summon',n:1,id:'wisp'},a(14),g(10)]},
    puppet:{id:'puppet',name:'红线傀',hp:41,act:2,pattern:[{kind:'buff',n:3},a(5,3),a(16)]},
    captain:{id:'captain',name:'沉船翁',hp:67,act:2,enrageAt:0.35,pattern:[a(12),g(14),a(7,2),{kind:'debuff',n:1,status:'weak'}]},
    paper:{id:'paper',name:'纸人军',hp:46,act:2,pattern:[a(4,2),{kind:'summon',n:1,id:'paper'},a(6,2),g(9)]},
    executioner:{id:'executioner',name:'斩灯将',hp:108,act:2,elite:true,pattern:[{kind:'charge',n:8},a(28),a(8,3),g(18)]},
    thornqueen:{id:'thornqueen',name:'荆冠女史',hp:100,act:2,elite:true,thorns:3,pattern:[{kind:'debuff',n:5,status:'poison'},g(18),a(7,3)]},
    serpent:{id:'serpent',name:'灯芯蛇',hp:105,act:2,elite:true,pattern:[{kind:'debuff',n:2,status:'burn'},{kind:'debuff',n:3,status:'poison'},a(7,3),g(16),a(17)]},
    empress:{id:'empress',name:'忘川织母',hp:235,act:2,boss:true,pattern:[{kind:'summon',n:1,id:'wisp'},a(8,3),{kind:'debuff',n:2,status:'vulnerable'},{kind:'debuff',n:2,status:'burn'},a(23),g(24)],phaseText:'二相：攻击增强、灼烧加深；召唤预告改为蓄力8。'},
    wisp:{id:'wisp',name:'失忆灯灵',hp:16,act:2,pattern:[a(5),{kind:'debuff',n:1,status:'weak'},a(7)]}
  };
})(window.ES);
