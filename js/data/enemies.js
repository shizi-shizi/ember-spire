(function(E){'use strict';
  const a = (n,hits) => ({kind:'attack',n,hits:hits||1});
  const g = n => ({kind:'guard',n});
  // Bosses draw from the shared subset. Missing boss variant denotes a pre-v9 node.
  E.eliteModifiers = {
    briar:{id:'briar',boss:true,name:'荆衣',summary:'每回合重披反伤，先燃牌再攻击可拆除。',detail:'回合开始额外获得2反伤，燃一张牌即可剥离这层荆衣，天生反伤保留。中毒和灼烧爆发不触发反伤。进阶III起额外反伤增至3，进阶V须燃攻击牌。'},
    hourglass:{id:'hourglass',boss:true,name:'催漏',summary:'每隔3回合获得力量，回收燃牌可重置倒计时。',detail:'从第4回合开始，每隔3回合获得2力量。成功回收任意燃牌后，从下回合重新计满3回合。已获得的力量保留。进阶III起每次获得3力量，进阶V间隔缩短至2回合。'},
    levy:{id:'levy',boss:true,name:'纸税',summary:'第3张牌前先燃技能，否则弃牌堆添残忆。',detail:'每回合打出第3张牌前，若尚未燃掉技能牌，敌人获得3格挡并向弃牌堆塞入1张残忆。每回合只收一次。进阶III起格挡增至6，进阶V改在第2张牌前收税。'},
    fireveil:{id:'fireveil',boss:true,name:'隔火',summary:'奇数回合免疫新灼烧，先燃牌可破。',detail:'奇数回合不受新的灼烧，燃一张牌可破除当回合的隔火。攻击、虚弱、中毒和燃牌收益照常。进阶III起每3回合的前2回合隔火，进阶V须在同回合燃两张牌。'},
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
    wisp:{id:'wisp',name:'失忆灯灵',hp:16,act:2,pattern:[a(5),{kind:'debuff',n:1,status:'weak'},a(7)]},
    ashcarrier:{id:'ashcarrier',name:'负薪行者',hp:36,act:1,portrait:'sentry',family:'焚契',summary:'先塞残忆与架盾，再为重击蓄力。',detail:'负薪行者按「塞入1张残忆 → 获得8格挡 → 蓄力4 → 攻击12 → 连击5×2」循环。残忆会在抽到后造成2点生命代价；蓄力会加到下一次攻击。先处理蓄力，或趁它塞牌前尽快压低生命。',pattern:[{kind:'junk',n:1},g(8),{kind:'charge',n:4},a(12),a(5,2)]},
    emberdebtor:{id:'emberdebtor',name:'借火账吏',hp:49,act:2,portrait:'scribe',family:'焚契',summary:'用灼烧逼迫你停手，随后以蓄力重击追债。',detail:'借火账吏按「施加2灼烧 → 蓄力5 → 攻击16 → 塞入2张残忆 → 获得14格挡 → 连击8×2」循环。灼烧会在你的回合结束时先削格挡、再伤生命；蓄力只强化下一次攻击。',pattern:[{kind:'debuff',n:2,status:'burn'},{kind:'charge',n:5},a(16),{kind:'junk',n:2},g(14),a(8,2)]},
    cinderwrit:{id:'cinderwrit',name:'封炉契官',hp:84,act:1,elite:true,portrait:'archivist',family:'焚契精英',summary:'以残忆拖慢牌序，再蓄力施展重击。',detail:'封炉契官按「获得14格挡 → 塞入1张残忆 → 蓄力7 → 攻击20 → 施加2灼烧 → 连击7×2」循环。它的蓄力不会因玩家燃牌而增加；灼烧会在你的回合结束时结算。精英奖励与遗物仍按普通路线规则发放。',pattern:[g(14),{kind:'junk',n:1},{kind:'charge',n:7},a(20),{kind:'debuff',n:2,status:'burn'},a(7,2)]},
    ashnotary:{id:'ashnotary',name:'灰约书吏',hp:116,act:2,elite:true,portrait:'executioner',family:'焚契精英',summary:'先以中毒和残忆扰乱循环，再蓄力压下三段追债。',detail:'灰约书吏按「施加3中毒 → 蓄力8 → 攻击25 → 获得18格挡 → 塞入2张残忆 → 连击9×3」循环。中毒在你的回合开始时无视格挡结算并衰减；蓄力会强化下一次攻击。可先用净化减轻中毒，再用格挡准备三段攻击。',pattern:[{kind:'debuff',n:3,status:'poison'},{kind:'charge',n:8},a(25),g(18),{kind:'junk',n:2},a(9,3)]},
    cinderwinder:{id:'cinderwinder',name:'搬灰窑卒',hp:44,act:2,portrait:'kiln',family:'炉契游兵',summary:'先塞入残忆，再以灼烧和蓄力逼你调整燃牌时机。',detail:'搬灰窑卒按「塞入1张残忆 → 获得12格挡 → 施加2灼烧 → 连击6×2 → 蓄力5 → 攻击16」循环。残忆会占用抽牌位置并带来生命代价；玩家灼烧在回合结束时先削格挡再扣生命。若要燃牌换余烬，可考虑先处理蓄力，或把转化留到格挡与攻击都能兼顾的回合。',pattern:[{kind:'junk',n:1},g(12),{kind:'debuff',n:2,status:'burn'},a(6,2),{kind:'charge',n:5},a(16)]},
    kilnmarshal:{id:'kilnmarshal',name:'守炉监',hp:82,act:1,elite:true,portrait:'archivist',family:'炉契精英',summary:'先施灼烧，再蓄力重击；其间以格挡和残忆拖慢出牌。',detail:'守炉监按「施加2灼烧 → 蓄力7 → 攻击18 → 获得16格挡 → 塞入1张残忆 → 连击7×2」循环。灼烧会在你的回合结束时先削格挡再伤生命；蓄力强化下一次攻击。可趁它蓄力时用余烬转化争取击杀，也可先格挡并为重击留资源。',pattern:[{kind:'debuff',n:2,status:'burn'},{kind:'charge',n:7},a(18),g(16),{kind:'junk',n:1},a(7,2)]}
  };
  Object.assign(E.enemies,{
    kilnlistener:{id:'kilnlistener',v12Enemy:true,name:'听炉童',hp:34,act:1,portrait:'candle',family:'炉契游兵',summary:'先听火蓄力；实际转化余烬可卸去它的炉压。',detail:'听炉童按「蓄力6 → 攻击10 → 获得9格挡 → 塞入1张残忆」循环。它已有蓄力时，每回合首次以转化牌实际消耗余烬，可清除至多6点蓄力；烈燃支付本身无效。可把转化留到重击前一回合，或趁它听炉时先争取击杀。',pattern:[{kind:'charge',n:6},a(10),g(9),{kind:'junk',n:1}]},
    ashlock:{id:'ashlock',v12Enemy:true,name:'锁灰司库',hp:106,act:2,elite:true,portrait:'archivist',family:'炉契精英',summary:'先架盾再连击；成功回收燃牌可拆去一部分护盾。',detail:'锁灰司库按「获得18格挡 → 连击7×3 → 施加2灼烧 → 蓄力6 → 攻击22 → 塞入1张残忆」循环。它有格挡时，每回合首次成功回收燃牌可拆去至多8格挡；回收的牌不受影响。可先留下一张可回收的燃牌，在它架盾后用回燃或回收牌开路，再决定转化余烬还是为重击留火。',pattern:[g(18),a(7,3),{kind:'debuff',n:2,status:'burn'},{kind:'charge',n:6},a(22),{kind:'junk',n:1}]},
    pulsewisp:{id:'pulsewisp',v13Enemy:true,name:'脉灯妖',hp:31,act:1,portrait:'candle',family:'回环游魂',summary:'听见余烬脉冲便蓄力；先燃牌再脉冲，可把压力压低。',detail:'脉灯妖按「蓄力5 → 攻击9 → 获得7格挡 → 施加1灼烧」循环。每回合首次触发余烬脉冲时，它会把额外蓄力压到4点；若本回合此前已燃过牌，则只增加2点。可以先燃牌再脉冲，或留火避开它的下一次重击。',pattern:[{kind:'charge',n:5},a(9),g(7),{kind:'debuff',n:1,status:'burn'}]},
    loopwarden:{id:'loopwarden',v13Enemy:true,name:'回环守门人',hp:96,act:2,elite:true,portrait:'archivist',family:'回环精英',summary:'脉冲会改变它的护门姿态；先燃牌再转化才能拆盾。',detail:'回环守门人按「获得14格挡 → 蓄力6 → 攻击20 → 塞入1张残忆 → 连击7×2」循环。每回合首次触发余烬脉冲时，若你已燃牌，它会失去至多6格挡；若尚未燃牌，则反而获得4格挡。脉冲是拆盾窗口，燃牌顺序会直接改变本回合的风险。',pattern:[g(14),{kind:'charge',n:6},a(20),{kind:'junk',n:1},a(7,2)]},
    loopauditor:{id:'loopauditor',v14Enemy:true,name:'回账灯吏',hp:52,act:2,portrait:'scribe',family:'回环游魂',summary:'脉冲会记作额外蓄力；先燃、再脉冲、随后回收可卸去本次蓄力。',detail:'回账灯吏按「蓄力3 → 攻击12 → 获得8格挡 → 连击6×2」循环。每次实际余烬脉冲都会额外增加4点蓄力；若本回合先燃牌、再以转化触发脉冲，随后成功回收燃牌，则卸去本回合脉冲新增的蓄力。烈燃和回燃的支付不会触发脉冲。',pattern:[{kind:'charge',n:3},a(12),g(8),a(6,2)]}
    ,pulseherald:{id:'pulseherald',v15Enemy:true,name:'听脉使',hp:38,act:1,portrait:'candle',family:'回环游魂',summary:'脉冲前未燃牌会蓄力；先燃再脉冲可拆掉它的护盾。',detail:'听脉使按「蓄力5 → 攻击10 → 获得7格挡 → 施加1灼烧」循环。每回合首次余烬脉冲时，若你尚未燃牌，它额外蓄力3；若你已燃牌，则拆去至多5格挡。燃牌顺序会改变下一次攻击的压力。',pattern:[{kind:'charge',n:5},a(10),g(7),{kind:'debuff',n:1,status:'burn'}]},
    cinderregistrar:{id:'cinderregistrar',v15Enemy:true,name:'回收簿官',hp:112,act:2,elite:true,portrait:'archivist',family:'回环精英',summary:'脉冲后回收可拆盾；只触发实际转化后的回收。',detail:'回收簿官按「获得16格挡 → 蓄力7 → 攻击19 → 塞入1张残忆 → 连击7×2」循环。若本回合先燃牌、再实际转化触发脉冲，随后成功回收燃牌，它会失去至多7格挡；烈燃与回燃支付不算转化。',pattern:[g(16),{kind:'charge',n:7},a(19),{kind:'junk',n:1},a(7,2)]},
    cinderarchivist:{id:'cinderarchivist',v16Enemy:true,name:'余脉档案官',hp:42,act:1,portrait:'scribe',family:'回环游魂',summary:'未燃先脉冲会蓄力；先燃再脉冲可卸去护盾。',detail:'余脉档案官按「获得8格挡 → 蓄力4 → 攻击11 → 塞入1张残忆」循环。每回合首次余烬脉冲时，若你本回合已燃牌，它失去至多4格挡；若尚未燃牌，则追加3点蓄力。',pattern:[g(8),{kind:'charge',n:4},a(11),{kind:'junk',n:1}]},
    returnscribe:{id:'returnscribe',v16Enemy:true,name:'归页抄手',hp:118,act:2,elite:true,portrait:'archivist',family:'回环精英',summary:'回收时按脉冲先后改写蓄力；脉冲后回收可拆盾。',detail:'归页抄手按「蓄力6 → 获得15格挡 → 攻击21 → 塞入1张残忆 → 连击8×2」循环。先燃牌、再实际转化触发脉冲、随后回收燃牌时，它失去至多8格挡并清除3点本回合新增蓄力。',pattern:[{kind:'charge',n:6},g(15),a(21),{kind:'junk',n:1},a(8,2)]}
    ,ashroamer:{id:'ashroamer',v17Enemy:true,name:'灰线游灯',hp:36,act:1,portrait:'candle',family:'回环游魂',summary:'先燃再脉冲可拆盾；先回收再脉冲会重新架盾。',detail:'灰线游灯按「蓄力4 → 攻击9 → 获得8格挡 → 施加1灼烧」循环。未燃牌时触发脉冲会追加3点蓄力；先燃后脉冲可拆去至多5格挡；若在脉冲前已回收燃牌，它会改为获得4格挡。',pattern:[{kind:'charge',n:4},a(9),g(8),{kind:'debuff',n:1,status:'burn'}]},
    returnwarden:{id:'returnwarden',v17Enemy:true,name:'回页征收官',hp:120,act:2,elite:true,portrait:'archivist',family:'回环精英',summary:'先燃再脉冲会记下4点蓄力；脉冲后回收可卸压，但它会架盾。',detail:'回页征收官按「获得17格挡 → 蓄力5 → 攻击20 → 塞入1张残忆 → 连击8×2」循环。先燃牌再触发实际余烬脉冲会追加4点蓄力；随后成功回收燃牌可清除这4点蓄力，但它会获得4格挡。',pattern:[g(17),{kind:'charge',n:5},a(20),{kind:'junk',n:1},a(8,2)]},
    emberleecher:{id:'emberleecher',v18Enemy:true,name:'噬脉蛾',hp:39,act:1,portrait:'moth',family:'回环游魂',summary:'脉冲后窃取余烬；先回收燃牌可挡住窃取。',detail:'噬脉蛾按「蓄力3 → 攻击9 → 获得7格挡 → 施加1灼烧」循环。每回合首次触发余烬脉冲时，若本回合尚未回收燃牌，它会窃取至多1点剩余余烬并获得3格挡；若已先回收燃牌，则不窃取余烬，改为获得5格挡。',pattern:[{kind:'charge',n:3},a(9),g(7),{kind:'debuff',n:1,status:'burn'}]},
    embermarshal:{id:'embermarshal',v18Enemy:true,name:'烬脉巡官',hp:114,act:2,elite:true,portrait:'archivist',family:'回环精英',summary:'每次脉冲都会加固护盾；完整脉回可拆掉本次加固。',detail:'烬脉巡官按「获得15格挡 → 蓄力6 → 攻击21 → 塞入1张残忆 → 连击8×2」循环。每回合首次脉冲时按实际转化余烬获得至多6格挡；若本回合先燃牌、转化触发脉冲、再成功回收燃牌，可拆去本次脉冲加上的格挡。',pattern:[g(15),{kind:'charge',n:6},a(21),{kind:'junk',n:1},a(8,2)]}
    ,returnhusk:{id:'returnhusk',v19Enemy:true,name:'返灰甲',hp:37,act:1,portrait:'candle',family:'回环游魂',summary:'先回收再脉冲可拆盾；先脉冲再回收可使其虚弱。',detail:'返灰甲按「获得7格挡 → 蓄力3 → 攻击9 → 施加1灼烧」循环。每回合首次脉冲，若本回合已成功回收燃牌，拆去至多4格挡；否则获得4格挡。本回合完成脉回时拆去这次新加的至多4格挡，并获得1虚弱，每回合一次。',pattern:[g(7),{kind:'charge',n:3},a(9),{kind:'debuff',n:1,status:'burn'}]},
    pulsechancellor:{id:'pulsechancellor',v19Enemy:true,name:'脉序监印',hp:116,act:2,elite:true,portrait:'archivist',family:'回环精英',summary:'先回收能减轻加固；先脉后回可卸去脉冲新增蓄力。',detail:'脉序监印按「攻击16 → 获得14格挡 → 蓄力5 → 连击9×2 → 塞入1张残忆」循环。每回合首次脉冲，若本回合已回收燃牌，仅获得2格挡；否则获得5格挡并追加3蓄力。本回合完成脉回时卸去这次脉冲的至多3蓄力，并获得1虚弱，每回合一次；既有蓄力与格挡保留。',pattern:[a(16),g(14),{kind:'charge',n:5},a(9,2),{kind:'junk',n:1}]}
  });
})(window.ES);
