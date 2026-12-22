(function(E){
 'use strict';
 E.events=[
 {id:'ferry',name:'借火的摆渡人',text:'无舟的老人递来一盏灯。「用一点血，买一程不必回头的路。」',choices:[{name:'借这盏灯',desc:'失去7生命，获得随机遗物',effects:[{"kind":"loseHp","n":7},{"kind":"relic"}]},{name:'替他续火',desc:'支付35金铢，回复16生命',effects:[{"kind":"heal","n":16}],cost:35},{name:'谢过，继续前行',desc:'无事发生',effects:[]}]},
 {id:'well',name:'记忆井',text:'井底传来你年少时的笑声。投下去的东西，总会以另一种形式归来。',choices:[{name:'沉下一段记忆',desc:'移除一张初始攻击牌，获得12金铢',effects:[{"kind":"removeCard","id":"cut"},{"kind":"gold","n":12}]},{name:'俯身饮水',desc:'回复10生命，获得1张残忆',effects:[{"kind":"heal","n":10},{"kind":"addCard","id":"debris"}]}]},
 {id:'mural',name:'未完的壁画',text:'有人画了整座塔，却没画出口。你手里的火，可以把这一笔补完。',choices:[{name:'描上最后一笔',desc:'升级随机一张未升级牌',effects:[{"kind":"upgrade","n":1}]},{name:'取走画中金箔',desc:'获得35金铢',effects:[{"kind":"gold","n":35}]}]},
 {id:'merchant',name:'不卖东西的商人',text:'「故事不收钱，听完请留一点真心。」他揭开布帘，里面是你曾遗失的物件。',choices:[{name:'买回旧物',desc:'支付45金铢，获得随机遗物',effects:[{"kind":"relic"}],cost:45},{name:'给他讲一个故事',desc:'失去4生命，最大生命+5',effects:[{"kind":"loseHp","n":4},{"kind":"maxHp","n":5}]}]},
 {id:'garden',name:'灰中花园',text:'被烧过的土里，开着从未见过的青花。它们听见脚步，齐齐转过头来。',choices:[{name:'摘取药花',desc:'获得「寒莲」，失去5生命',effects:[{"kind":"loseHp","n":5},{"kind":"addCard","id":"lotus"}]},{name:'灌溉花根',desc:'回复20生命',effects:[{"kind":"heal","n":12}]}]},
 {id:'mirror',name:'镜中来客',text:'镜中人没有举灯，却同你一样疲惫。「若是重新来过，你会记得谁？」',choices:[{name:'换一段记忆',desc:'移除随机初始牌，获得随机稀有牌',effects:[{"kind":"removeCard","rarity":"初始","random":true},{"kind":"addCard","rarity":"稀有"}]},{name:'砸碎镜子',desc:'失去6生命，获得45金铢',effects:[{"kind":"loseHp","n":6},{"kind":"gold","n":45}]}]},
 {id:'bell',name:'第三声钟响',text:'钟响两遍，塔影便短了两寸。守钟人将木槌递给你。',choices:[{name:'敲下第三声',desc:'失去8生命，获得遗物「双响铃」',effects:[{"kind":"loseHp","n":8},{"kind":"relic","id":"twinbell"}]},{name:'在钟下默坐',desc:'回复8生命，获得15金铢',effects:[{"kind":"heal","n":8},{"kind":"gold","n":15}]}]},
 {id:'letter',name:'没有收信人的家书',text:'纸上只有一行字：「你若还在路上，就替我看看黎明。」',choices:[{name:'收好家书',desc:'获得「血字家书」并升级它',effects:[{"kind":"addCard","id":"redletter","up":true}]},{name:'将它交给火',desc:'最大生命+4，回复4生命',effects:[{"kind":"maxHp","n":4},{"kind":"heal","n":4}]}]},
 {id:'sword',name:'断桥锻匠',text:'锻匠将剑折成两截，又将它们接回。「破过的地方，会记住火。」',choices:[{name:'请他淬炼',desc:'支付25金铢，随机升级2张牌',effects:[{"kind":"upgrade","n":2}],cost:25},{name:'带走边角料',desc:'获得「积灰成垒」',effects:[{"kind":"addCard","id":"fortify"}]}]},
 {id:'moths',name:'蛾群的盛宴',text:'数百只蛾围住无字的书，翅粉落下，竟拼成了你的名字。',choices:[{name:'分它们一点余温',desc:'失去5生命，获得遗物「灰蛾翅」',effects:[{"kind":"loseHp","n":5},{"kind":"relic","id":"mothwing"}]},{name:'读完无字之书',desc:'获得「回声」并升级',effects:[{"kind":"addCard","id":"echo","up":true}]}]},
 {id:'coin',name:'青铜雨',text:'雨落在掌心，竟是一枚枚温热的铜钱。街角的影子等着收取代价。',choices:[{name:'接住这场雨',desc:'获得65金铢，获得1张残忆',effects:[{"kind":"gold","n":65},{"kind":"addCard","id":"debris"}]},{name:'撑开旧伞',desc:'升级随机一张技能牌',effects:[{"kind":"upgrade","n":1,"type":"技能"}]}]},
 {id:'tea',name:'夜半茶摊',text:'茶客都没有脸，老板却准确叫出了你的名字。「不问来处，只喝一杯。」',choices:[{name:'一杯苦茶',desc:'支付20金铢，移除1张残忆；若没有则回复15生命',effects:[{"kind":"removeCard","id":"debris","healIfMissing":15}],cost:20},{name:'一杯清水',desc:'回复6生命',effects:[{"kind":"heal","n":6}]}]}
 ,{id:'nameweaver',name:'织名婆',text:'她把散落的名字缝进一卷旧帛。每落一针，掌心的火就亮一点。',choices:[{name:'剪去一个旧字',desc:'移除一张初始牌，获得18金铢',effects:[{"kind":"removeCard","rarity":"初始","random":true},{"kind":"gold","n":18}]},{name:'把名字写进灯芯',desc:'失去5生命，获得一张随机稀有牌',effects:[{"kind":"loseHp","n":5},{"kind":"addCard","rarity":"稀有"}]},{name:'请她缝补衣襟',desc:'升级一张技能牌',effects:[{"kind":"upgrade","n":1,"type":"技能"}]}]},
 {id:'kilnheart',name:'炉心回响',text:'空炉里传出熟悉的呼吸声。那不是来处的回音，而是某个尚未走到的自己。',choices:[{name:'替回音留一道门',desc:'失去6生命，获得随机遗物',effects:[{"kind":"loseHp","n":6},{"kind":"relic"}]},{name:'取回完整的记忆',desc:'获得一张稀有牌并升级一张牌',effects:[{"kind":"addCard","rarity":"稀有"},{"kind":"upgrade","n":1}]},{name:'封住炉口',desc:'最大生命+6，回复6生命',effects:[{"kind":"maxHp","n":6},{"kind":"heal","n":6}]}]}
 ,{id:'ashledger',name:'欠名账册',text:'纸页自己翻到空白处，墨迹却从你的影子里渗出来。「签下名字，火便先借给你。」',choices:[{name:'押下一段旧名',desc:'失去4生命，下一战获得2余烬；留下账印',effects:[{"kind":"loseHp","n":4},{"kind":"ember","n":2},{"kind":"flag","key":"ledgerMark"}]},{name:'用金铢结清',desc:'支付35金铢，升级2张牌',cost:35,effects:[{"kind":"upgrade","n":2}]},{name:'撕账喂炉',desc:'获得30金铢，带走1张残忆诅咒',effects:[{"kind":"gold","n":30},{"kind":"curse","n":1}]}]},
 {id:'debtcollector',name:'收名人',requiresFlag:'ledgerMark',text:'签过的名字在火光里浮起。收账人没有脚步声，只把一枚旧铜钱放在你掌心。',choices:[{name:'以残忆抵账',desc:'移除1张残忆；若没有残忆，回复4生命',effects:[{"kind":"removeCard","id":"debris","healIfMissing":4}]},{name:'以血抵账',desc:'失去7生命，获得1张随机稀有牌',effects:[{"kind":"loseHp","n":7},{"kind":"addCard","rarity":"稀有"}]},{name:'再次撕票',desc:'获得20金铢，再添1张残忆诅咒',effects:[{"kind":"gold","n":20},{"kind":"curse","n":1}]}]},
 {id:'wispbasket',name:'灯灵竹篓',text:'竹篓里蜷着一只小灯灵。它把你的名字念得很轻，像怕惊醒什么。',choices:[{name:'带它同行',desc:'失去5生命，获得随机遗物',effects:[{"kind":"loseHp","n":5},{"kind":"relic"}]},{name:'放它归火',desc:'回复10生命，获得1张残忆诅咒',effects:[{"kind":"heal","n":10},{"kind":"curse","n":1}]}]},
 {id:'paperwake',name:'纸扎送行',text:'一队纸人抬着空轿，沿灰路走向塔心。轿帘里传来你自己的声音。',choices:[{name:'剪去一张旧面孔',desc:'移除1张初始牌，下一战获得2余烬',effects:[{"kind":"removeCard","rarity":"初始","random":true},{"kind":"ember","n":2}]},{name:'把纸钱撒向路边',desc:'获得28金铢，收下1张残忆诅咒',effects:[{"kind":"gold","n":28},{"kind":"curse","n":1}]}]},
 {id:'bridalveil',name:'红纱灯影',text:'红纱后的人影向你行礼。她问：「若不记得誓言，还算不算背叛？」',choices:[{name:'接过她的灯',desc:'失去6生命，获得1张随机稀有牌',effects:[{"kind":"loseHp","n":6},{"kind":"addCard","rarity":"稀有"}]},{name:'替她摘下红纱',desc:'最大生命+5并回复5生命，记忆里多一道裂痕',effects:[{"kind":"maxHp","n":5},{"kind":"heal","n":5},{"kind":"curse","n":1}]}]},
 {id:'wreckbell',name:'沉船铜钟',text:'水下的钟没有声音，钟舌上却缠着一串未寄出的家书。',choices:[{name:'打捞沉钟',desc:'支付30金铢，获得遗物「旧道签」',cost:30,effects:[{"kind":"relic","id":"roadtoken"}]},{name:'拆下铜舌',desc:'获得35金铢，失去5生命',effects:[{"kind":"gold","n":35},{"kind":"loseHp","n":5}]}]},
 {id:'snakemedicine',name:'灯芯蛇药摊',text:'摊主把一滴蛇毒滴进药碗。「毒与药只差一口气，客人自己选。」',choices:[{name:'饮下青色药汤',desc:'回复20生命，获得1张残忆诅咒',effects:[{"kind":"heal","n":12},{"kind":"curse","n":1}]},{name:'换一剂苦药',desc:'失去5生命，获得1张随机稀有牌',effects:[{"kind":"loseHp","n":5},{"kind":"addCard","rarity":"稀有"}]}]},
 {id:'blankbell',name:'无字钟谱',text:'钟谱上每一道划痕都像一张脸。你数到最后，发现少了一页。',choices:[{name:'把空白页烧成火种',desc:'失去3生命，下一战获得2余烬',effects:[{"kind":"loseHp","n":3},{"kind":"ember","n":2}]},{name:'记下每一道划痕',desc:'升级2张牌，加入1张残忆诅咒',effects:[{"kind":"upgrade","n":2},{"kind":"curse","n":1}]}]},
 {id:'mapfold',name:'折叠的旧地图',text:'地图折痕指向一条不存在的路。展开时，纸背写着：「走过歇脚处，再回来。」',choices:[{name:'沿灰线寻路',desc:'支付25金铢，获得遗物「断路石」',cost:25,effects:[{"kind":"relic","id":"waystone"}]},{name:'照图修补行装',desc:'升级1张牌并回复8生命',effects:[{"kind":"upgrade","n":1},{"kind":"heal","n":8}]}]},
 {id:'emberarchive',name:'余烬藏书室',text:'书架上每本书都写着一场未发生的战斗。最深处那盏灯仍替你留着位置。',choices:[{name:'取走未燃的一页',desc:'获得随机遗物，下一战获得1余烬',effects:[{"kind":"relic"},{"kind":"ember","n":1}]},{name:'读完自己的结局',desc:'回复10生命并升级1张牌，付出一张记忆',effects:[{"kind":"heal","n":10},{"kind":"upgrade","n":1},{"kind":"curse","n":1}]}]},
 {id:'fuelcontract',name:'焚契旧牍',text:'墨迹沿着纸纤维爬回你的指尖。每一笔都记着一张被燃掉的牌，却没有写下归期。',choices:[{name:'以血赎回一页',desc:'失去5生命，获得「灰烬回信」并为下一战储存1余烬',effects:[{"kind":"loseHp","n":5},{"kind":"addCard","id":"ashletter"},{"kind":"ember","n":1}]},{name:'把旧名交给炉火',desc:'移除1张初始牌，升级1张技能牌',effects:[{"kind":"removeCard","rarity":"初始","random":true},{"kind":"upgrade","n":1,"type":"技能"}]}]},
 {id:'ashmarket',name:'灰市换灯',text:'摊上摆着一盏没有灯芯的旧灯。摊主说，火并未熄灭，只是记不得该照亮谁。',choices:[{name:'买下空灯',desc:'支付30金铢，获得遗物「照薪琉璃」',cost:30,effects:[{"kind":"relic","id":"emberglass"}]},{name:'卖掉未寄的信',desc:'获得35金铢，牌组添入1张残忆',effects:[{"kind":"gold","n":35},{"kind":"curse","n":1}]}]},
 {id:'cinderchoir',name:'余灰合唱',text:'灰烬深处传出许多人的名字。它们没有催你留下，只问你愿不愿意带走一段回声。',choices:[{name:'循声取回旧牌',desc:'失去6生命，获得并升级「归炉诀」',effects:[{"kind":"loseHp","n":6},{"kind":"addCard","id":"returnkiln","up":true}]},{name:'坐到最后一声',desc:'回复9生命，升级1张牌，并添入1张残忆',effects:[{"kind":"heal","n":9},{"kind":"upgrade","n":1},{"kind":"curse","n":1}]}]},
 {id:'blueashledger',name:'青灰账页',text:'账页背面沾着一层青色粉末。翻页时，它在你的掌纹里留下一个尚未结清的名字。',choices:[{name:'把毒写成路标',desc:'获得「灰毒留痕」，升级1张攻击牌',effects:[{"kind":"addCard","id":"ashvenom"},{"kind":"upgrade","n":1,"type":"攻击"}]},{name:'洗去账上的名字',desc:'失去4生命，回复20生命并移除1张残忆',effects:[{"kind":"loseHp","n":4},{"kind":"heal","n":12},{"kind":"removeCard","id":"debris","healIfMissing":3}]}]},
 {id:'kilnreply',name:'炉门回帖',text:'炉门内侧钉着一张新纸，字迹与你多年以前相同：「留下的火，记得回来。」',choices:[{name:'取下铜扣',desc:'支付28金铢，获得遗物「回页铜扣」',cost:28,effects:[{"kind":"relic","id":"returnloop"}]},{name:'把回信写进牌组',desc:'失去4生命，获得「青烟续焰」与1点下战余烬',effects:[{"kind":"loseHp","n":4},{"kind":"addCard","id":"smokepulse"},{"kind":"ember","n":1}]}]},
 {id:'afterfire',name:'未冷的炉印',text:'炉门内侧刻着三道相扣的火痕。先舍一张牌，再借余烬回击，最后添入新薪，旧炉才会回应。',choices:[{name:'把火痕刻进牌里',desc:'失去4生命，获得「窑心铭」',effects:[{"kind":"loseHp","n":4},{"kind":"addCard","id":"kilnscript"}]},{name:'取走回薪铜扣',desc:'支付32金铢，获得遗物「回薪扣」',cost:32,effects:[{"kind":"relic","id":"retortseal"}]},{name:'熄火保存炉印',desc:'回复12生命，随机升级1张未升级牌；若无可升级牌则仅回复',effects:[{"kind":"heal","n":12},{"kind":"upgrade","n":1}]}]},
 {id:'kilnledger',name:'窑心账页',text:'炉膛里压着一页尚未冷却的账纸。每一道墨痕都指向被你留下的余烬。',choices:[{name:'铸一柄烬潮短刃',desc:'失去5生命，加入「烬潮穿炉」',effects:[{"kind":"loseHp","n":5},{"kind":"addCard","id":"emberstrike"}]},{name:'买下余烬回环',desc:'支付30金铢，获得遗物「余烬回环」',cost:30,effects:[{"kind":"relic","id":"embersieve"}]},{name:'把账页封进炉壁',desc:'回复10生命，放弃本页的锻造机会',effects:[{"kind":"heal","n":10}]}]}
 ];
 E.events.push(
  {id:'v17ashweave',v17Event:true,name:'灰潮织脉',text:'旧炉房的墙缝里藏着一束灰线。先把火送进线轴，再把空出来的手留给下一次回收。',choices:[{name:'压成护脉',desc:'失去4生命，获得「灰潮壁」',effects:[{kind:'loseHp',n:4},{kind:'addCard',id:'ashmantle'}]},{name:'留下燃脉护符',desc:'支付30金铢，获得遗物「燃脉护符」',cost:30,effects:[{kind:'relic',id:'pulseward'}]},{name:'收起松灰',desc:'回复10生命',effects:[{kind:'heal',n:10}]}]},
  {id:'v17returnloom',v17Event:true,name:'回页织机',text:'织机只认两种顺序：先把燃过的页取回，再让余烬响起；或者等脉声落下，才把旧页接回手中。',choices:[{name:'先回后转',desc:'失去5生命，获得并升级「先脉毒页」',effects:[{kind:'loseHp',n:5},{kind:'addCard',id:'pulsevenom',up:true}]},{name:'收下回页羽签',desc:'支付28金铢，获得遗物「回页羽签」',cost:28,effects:[{kind:'relic',id:'returnquill'}]},{name:'拆下织轴',desc:'回复12生命',effects:[{kind:'heal',n:12}]}]},
  {id:'v19sequencekiln',v19Event:true,name:'续拍试炉',text:'试炉先留一格空拍，再让你决定把旧页接在脉声之前还是之后。',choices:[{name:'留下护序壁页',desc:'失去4生命，获得「燃序壁页」',effects:[{kind:'loseHp',n:4},{kind:'addCard',id:'stokedguard'}]},{name:'校准灰序罗针',desc:'支付28金铢，获得遗物「灰序罗针」',cost:28,effects:[{kind:'relic',id:'ashcompass'}]},{name:'借炉暖手',desc:'回复10生命',effects:[{kind:'heal',n:10}]}]},
  {id:'v19wickbench',v19Event:true,name:'回芯工作台',text:'棘轮只在完整的一次燃、脉、回之后转动。台面还有一张尚未合上的灰页。',choices:[{name:'接好长明回声',desc:'失去4生命，获得并升级「长明回声」',effects:[{kind:'loseHp',n:4},{kind:'addCard',id:'lanternrefrain',up:true}]},{name:'带走续芯棘轮',desc:'支付30金铢，获得遗物「续芯棘轮」',cost:30,effects:[{kind:'relic',id:'wickratchet'}]},{name:'熄火歇息',desc:'回复11生命',effects:[{kind:'heal',n:11}]}]},
  {id:'v18pulsearchive',v18Event:true,name:'脉火刻本',text:'刻本把每次燃牌、转化与回收拆成相邻的三行。只有按顺序读过，余火才会留在下一页。',choices:[{name:'把页序刻进护腕',desc:'失去4生命，获得「回炉拾页」',effects:[{kind:'loseHp',n:4},{kind:'addCard',id:'kilnreturn'}]},{name:'取下燃脉扣',desc:'支付28金铢，获得遗物「燃脉扣」',cost:28,effects:[{kind:'relic',id:'fuelgasket'}]},{name:'封存刻本',desc:'回复10生命',effects:[{kind:'heal',n:10}]}]},
  {id:'v18returnloom',v18Event:true,name:'青灰回潮',text:'青叶把旧页送回炉边，脉声响过之后，纸灰里还剩一粒没有熄灭的余烬。',choices:[{name:'让青叶接上脉声',desc:'获得「青毒扣脉」并升级',effects:[{kind:'addCard',id:'venomlatch',up:true}]},{name:'带走回火摆',desc:'支付30金铢，获得遗物「回火摆」',cost:30,effects:[{kind:'relic',id:'ashpendulum'}]},{name:'收拢青灰',desc:'回复11生命',effects:[{kind:'heal',n:11}]}]},
  {id:'v16cinderarchive',v16Event:true,name:'灰脉档案',text:'档案员把燃过的牌按脉声排成一列。「脉冲响起之后，空出来的手才知道该接住什么。」',choices:[
   {name:'照着次序练一遍',desc:'失去4生命，获得「灰脉扣环」',effects:[{kind:'loseHp',n:4},{kind:'addCard',id:'cinderbrace'}]},
   {name:'买下脉回锚',desc:'支付30金铢，获得遗物「脉回锚」',cost:30,effects:[{kind:'relic',id:'pulseanchor'}]},
   {name:'封存档案',desc:'回复10生命',effects:[{kind:'heal',n:10}]}
  ]},
  {id:'v16greenwick',v16Event:true,name:'青芯借火',text:'青蛊医师把一片青叶放在余烬上。叶脉亮起时，毒与火都没有消失，只换了去处。',choices:[
   {name:'以青叶引脉',desc:'获得并升级「青锈织脉」',effects:[{kind:'addCard',id:'verdigrisloom',up:true}]},
   {name:'留下续芯图',desc:'失去5生命，获得遗物「灰烬账页」',effects:[{kind:'loseHp',n:5},{kind:'relic',id:'ashledger'}]},
   {name:'取一剂解药',desc:'回复12生命',effects:[{kind:'heal',n:12}]}
  ]},
  {id:'pulseforge',v12Event:true,name:'两拍之间',text:'锻匠没有抬头，只让你听炉中的两声轻响。「一声把火送出去，一声把手空出来。缺了哪声，都走不远。」',choices:[
   {name:'学第一拍：借火回击',desc:'失去4生命，获得「烬脉回声」',effects:[{kind:'loseHp',n:4},{kind:'addCard',id:'emberpulse'}]},
   {name:'学第二拍：留手护身',desc:'支付25金铢，获得并升级「灰烬织盾」',cost:25,effects:[{kind:'addCard',id:'cinderloom',up:true}]},
   {name:'带走未敲的铜坯',desc:'获得18金铢，为下一战储存1余烬',effects:[{kind:'gold',n:18},{kind:'ember',n:1}]}
  ]},
  {id:'sealedember',v12Event:true,name:'寄到明夜的火',text:'木匣里躺着一粒未熄的炭，旁边压着称灰的小秤。「取回来的旧物有重量。留下来的火，也有。」',choices:[
   {name:'用旧灰换秤',desc:'失去5生命，获得遗物「拾灰秤」',effects:[{kind:'loseHp',n:5},{kind:'relic',id:'salvagescale'}]},
   {name:'买下封火木匣',desc:'支付34金铢，获得遗物「封火匣」',cost:34,effects:[{kind:'relic',id:'embercasket'}]},
   {name:'把火送回炉中',desc:'回复8生命，获得「回焰拾薪」',effects:[{kind:'heal',n:8},{kind:'addCard',id:'returnflame'}]}
  ]},
  {id:'pulsechoir',v13Event:true,name:'脉环谣',text:'炉灰里传出两种节拍：一声像牌被燃掉，一声像余烬回到掌心。有人在暗处问：「你要把哪一拍留给下一回合？」',choices:[
   {name:'把脉声写进牌组',desc:'失去4生命，获得「脉火编绳」',effects:[{kind:'loseHp',n:4},{kind:'addCard',id:'pulsebraid'}]},
   {name:'以余烬换脉鸣铃',desc:'支付30金铢，获得遗物「脉鸣铃」',cost:30,effects:[{kind:'relic',id:'pulsebell'}]},
   {name:'把回声留在炉边',desc:'回复8生命，并为下一战储存1余烬',effects:[{kind:'heal',n:8},{kind:'ember',n:1}]}
  ]},
  {id:'loopledger',v13Event:true,name:'回环账页',text:'账页上的墨迹不是直线，而是一圈圈回到同一个缺口。你看见自己先舍弃、再取回、再把火送出去。',choices:[
   {name:'沿账页刻一记回声',desc:'失去5生命，获得「环焰回声」',effects:[{kind:'loseHp',n:5},{kind:'addCard',id:'loopflare'}]},
   {name:'把炭芯嵌进刻盘',desc:'支付32金铢，获得遗物「回环炭芯」',cost:32,effects:[{kind:'relic',id:'loopcinder'}]},
   {name:'合上账页养火',desc:'回复10生命，升级1张牌',effects:[{kind:'heal',n:10},{kind:'upgrade',n:1}]}
  ]},
  {id:'turningstitch',v14Event:true,name:'回声缝页',text:'一张灰页被缝回账簿，针脚绕过先后两道火痕。「先取回，再送火；或先送火，再取回。顺序要由你决定。」',choices:[
   {name:'按脉冲后收束',desc:'失去4生命，获得「回脉账笺」',effects:[{kind:'loseHp',n:4},{kind:'addCard',id:'pulseledger'}]},
   {name:'以旧痕换新签',desc:'支付30金铢，获得遗物「燃痕签」',cost:30,effects:[{kind:'relic',id:'cinderstamp'}]},
   {name:'把灰页留作坐垫',desc:'回复10生命，升级1张牌',effects:[{kind:'heal',n:10},{kind:'upgrade',n:1}]}
  ]}
 );

 E.events.push(
  {id:'pulseweave',v15Event:true,name:'三拍织炉',text:'炉匠把三根线分别系在你的手腕、牌堆和炉门上：「先舍，才有余；先送，才有回；最后那一下，决定火会不会回来。」',choices:[
   {name:'把线缝进护甲',desc:'失去4生命，获得「灰脉铰链」',effects:[{kind:'loseHp',n:4},{kind:'addCard',id:'emberhinge'}]},
   {name:'接上脉火熔丝',desc:'支付30金铢，获得遗物「脉火熔丝」',cost:30,effects:[{kind:'relic',id:'pulsefuse'}]},
   {name:'先收一寸炉温',desc:'回复9生命，并为下一战储存1余烬',effects:[{kind:'heal',n:9},{kind:'ember',n:1}]}
  ]},
  {id:'ashcrossing',v15Event:true,name:'灰桥回身',text:'桥面只剩一条窄缝，燃过的牌在桥下打着旋。守桥人说：「要带它回来，就得先让它离手；要让脉声响，就得留一枚余烬。」',choices:[
   {name:'把毒针抛过桥',desc:'失去4生命，获得「青脉缝甲」',effects:[{kind:'loseHp',n:4},{kind:'addCard',id:'greenstitch'}]},
   {name:'挂上回收计数扣',desc:'支付28金铢，获得遗物「回收计数扣」',cost:28,effects:[{kind:'relic',id:'returncounter'}]},
   {name:'拆桥取灰',desc:'移除1张「残忆」；若没有残忆则回复6生命',effects:[{kind:'removeCard',id:'debris',healIfMissing:6}]}
  ]}
 );

 // Reserved events use the normal three-button screen. They are never
 // eligible at a random node and do not count as visits or consume RNG.
 E.boonEvents=[
  {id:'kilnVow',act:1,name:'渡口立约',text:'选一约，效力延续到终战。点「继续旅程」默认立铁誓。',choices:[
   {id:'wildfire',arch:'ember',name:'焚忆 · 野火',gift:'每回合第二燃抽1张并得1能量',price:'每回收一张牌，自身加2灼烧'},
   {id:'graft',arch:'poison',name:'幽毒 · 嫁毒',gift:'每回合首燃使全敌加1中毒',price:'每次烈燃后自身加3中毒'},
   {id:'rampart',arch:'guard',name:'铁誓 · 归垒',gift:'每回合首次回收得8格挡并对全敌造成5伤害',price:'每战首回合少1能量'}
  ]},
  {id:'loomVow',act:2,name:'织母的最后一线',text:'再立一约，回复20生命，与所选的守门人决战。胜则出塔，败则灯灭。点「继续旅程」默认立铁誓。',choices:[
   {id:'torch',arch:'ember',enemy:'thornqueen',variant:'mirror',name:'焚忆 · 飞烬',gift:'每次燃牌对全敌造成5伤害',price:'结束回合时余烬清零'},
   {id:'distill',arch:'poison',enemy:'ashnotary',variant:'levy',name:'幽毒 · 酿魂',gift:'每次回燃使全敌加12中毒',price:'每次烈燃后自身加3灼烧'},
   {id:'ironveil',arch:'guard',enemy:'executioner',variant:'briar',name:'铁誓 · 披甲',gift:'每回合首次燃技能得8格挡和2反伤',price:'每回合少1能量'}
  ]}
 ];
 E.boons={};
 for(const event of E.boonEvents){
  event.requiresFlag='bossChoiceOnly';
  for(const c of event.choices){
   c.title=c.name.split(' · ')[1];
   if(c.enemy)c.name+=' · 战'+E.enemies[c.enemy].name+'（'+E.eliteModifiers[c.variant].name+'）';
   c.desc=c.gift+'。代价为'+c.price+'。';
   c.effects=[]; // Handled atomically by chooseBoon, outside world effects.
   E.boons[c.id]=c;
   const key='boon-'+c.id;
   E.statusNames[key]=c.title;E.statusIcons[key]='契';E.statusHelp[key]=c.desc;
   E.cardKeywords[key]={name:c.name,one:c.desc,detail:event.act===1?'从第二幕开始生效，持续到守门人决战结束。':'仅在守门人决战生效，可与渡口立约叠加。'};
  }
  E.events.push(event);
 }
})(window.ES);
