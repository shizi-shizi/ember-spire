(function(E){
 'use strict';
 E.events=[
 {id:'ferry',name:'借火的摆渡人',text:'无舟的老人递来一盏灯。「用一点血，买一程不必回头的路。」',choices:[{name:'借这盏灯',desc:'失去7生命，获得随机遗物',effects:[{"kind":"loseHp","n":7},{"kind":"relic"}]},{name:'替他续火',desc:'支付35金铢，回复16生命',effects:[{"kind":"heal","n":16}],cost:35},{name:'谢过，继续前行',desc:'无事发生',effects:[]}]},
 {id:'well',name:'记忆井',text:'井底传来你年少时的笑声。投下去的东西，总会以另一种形式归来。',choices:[{name:'沉下一段记忆',desc:'移除一张初始攻击牌，获得12金铢',effects:[{"kind":"removeCard","id":"cut"},{"kind":"gold","n":12}]},{name:'俯身饮水',desc:'回复10生命，获得1张残忆',effects:[{"kind":"heal","n":10},{"kind":"addCard","id":"debris"}]}]},
 {id:'mural',name:'未完的壁画',text:'有人画了整座塔，却没画出口。你手里的火，可以把这一笔补完。',choices:[{name:'描上最后一笔',desc:'升级随机一张未升级牌',effects:[{"kind":"upgrade","n":1}]},{name:'取走画中金箔',desc:'获得35金铢',effects:[{"kind":"gold","n":35}]}]},
 {id:'merchant',name:'不卖东西的商人',text:'「故事不收钱，听完请留一点真心。」他揭开布帘，里面是你曾遗失的物件。',choices:[{name:'买回旧物',desc:'支付45金铢，获得随机遗物',effects:[{"kind":"relic"}],cost:45},{name:'给他讲一个故事',desc:'失去4生命，最大生命+5',effects:[{"kind":"loseHp","n":4},{"kind":"maxHp","n":5}]}]},
 {id:'garden',name:'灰中花园',text:'被烧过的土里，开着从未见过的青花。它们听见脚步，齐齐转过头来。',choices:[{name:'摘取药花',desc:'获得「寒莲」，失去5生命',effects:[{"kind":"loseHp","n":5},{"kind":"addCard","id":"lotus"}]},{name:'灌溉花根',desc:'回复12生命',effects:[{"kind":"heal","n":12}]}]},
 {id:'mirror',name:'镜中来客',text:'镜中人没有举灯，却同你一样疲惫。「若是重新来过，你会记得谁？」',choices:[{name:'换一段记忆',desc:'移除随机初始牌，获得随机稀有牌',effects:[{"kind":"removeCard","rarity":"初始","random":true},{"kind":"addCard","rarity":"稀有"}]},{name:'砸碎镜子',desc:'失去6生命，获得45金铢',effects:[{"kind":"loseHp","n":6},{"kind":"gold","n":45}]}]},
 {id:'bell',name:'第三声钟响',text:'钟响两遍，塔影便短了两寸。守钟人将木槌递给你。',choices:[{name:'敲下第三声',desc:'失去8生命，获得遗物「双响铃」',effects:[{"kind":"loseHp","n":8},{"kind":"relic","id":"twinbell"}]},{name:'在钟下默坐',desc:'回复8生命，获得15金铢',effects:[{"kind":"heal","n":8},{"kind":"gold","n":15}]}]},
 {id:'letter',name:'没有收信人的家书',text:'纸上只有一行字：「你若还在路上，就替我看看黎明。」',choices:[{name:'收好家书',desc:'获得「血字家书」并升级它',effects:[{"kind":"addCard","id":"redletter","up":true}]},{name:'将它交给火',desc:'最大生命+4，回复4生命',effects:[{"kind":"maxHp","n":4},{"kind":"heal","n":4}]}]},
 {id:'sword',name:'断桥锻匠',text:'锻匠将剑折成两截，又将它们接回。「破过的地方，会记住火。」',choices:[{name:'请他淬炼',desc:'支付25金铢，随机升级2张牌',effects:[{"kind":"upgrade","n":2}],cost:25},{name:'带走边角料',desc:'获得「积灰成垒」',effects:[{"kind":"addCard","id":"fortify"}]}]},
 {id:'moths',name:'蛾群的盛宴',text:'数百只蛾围住无字的书，翅粉落下，竟拼成了你的名字。',choices:[{name:'分它们一点余温',desc:'失去5生命，获得遗物「灰蛾翅」',effects:[{"kind":"loseHp","n":5},{"kind":"relic","id":"mothwing"}]},{name:'读完无字之书',desc:'获得「回声」并升级',effects:[{"kind":"addCard","id":"echo","up":true}]}]},
 {id:'coin',name:'青铜雨',text:'雨落在掌心，竟是一枚枚温热的铜钱。街角的影子等着收取代价。',choices:[{name:'接住这场雨',desc:'获得65金铢，获得1张残忆',effects:[{"kind":"gold","n":65},{"kind":"addCard","id":"debris"}]},{name:'撑开旧伞',desc:'升级随机一张技能牌',effects:[{"kind":"upgrade","n":1,"type":"技能"}]}]},
 {id:'tea',name:'夜半茶摊',text:'茶客都没有脸，老板却准确叫出了你的名字。「不问来处，只喝一杯。」',choices:[{name:'一杯苦茶',desc:'支付20金铢，移除1张残忆；若没有则回复15生命',effects:[{"kind":"removeCard","id":"debris","healIfMissing":15}],cost:20},{name:'一杯清水',desc:'回复6生命',effects:[{"kind":"heal","n":6}]}]}
 ,{id:'nameweaver',name:'织名婆',text:'她把散落的名字缝进一卷旧帛。每落一针，掌心的火就亮一点。',choices:[{name:'剪去一个旧字',desc:'移除一张初始牌，获得18金铢',effects:[{"kind":"removeCard","rarity":"初始","random":true},{"kind":"gold","n":18}]},{name:'把名字写进灯芯',desc:'失去5生命，获得一张随机稀有牌',effects:[{"kind":"loseHp","n":5},{"kind":"addCard","rarity":"稀有"}]},{name:'请她缝补衣襟',desc:'升级一张技能牌',effects:[{"kind":"upgrade","n":1,"type":"技能"}]}]},
 {id:'kilnheart',name:'炉心回响',text:'空炉里传出熟悉的呼吸声。那不是来处的回音，而是某个尚未走到的自己。',choices:[{name:'替回音留一道门',desc:'失去6生命，获得随机遗物',effects:[{"kind":"loseHp","n":6},{"kind":"relic"}]},{name:'取回完整的记忆',desc:'获得一张稀有牌并升级一张牌',effects:[{"kind":"addCard","rarity":"稀有"},{"kind":"upgrade","n":1}]},{name:'封住炉口',desc:'最大生命+6，回复6生命',effects:[{"kind":"maxHp","n":6},{"kind":"heal","n":6}]}]}
 ];

})(window.ES);
