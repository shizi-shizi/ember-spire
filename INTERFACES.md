# 《烬塔》整合接口契约

## v19 整合补充（2026-12-22）

- 产品 E.VERSION=19.0.0；SAVE_VERSION=3，存储键沿用 emberspire.*。内容为173牌、71遗物、48事件（45项图鉴事件、3项条件立约）、46敌人、3角色。v1–v18（含v2.1）地图/战斗档迁移后保留种子与RNG并可继续操作。
- 新增角色牌 stokedguard / returncleaver / venomsuture / greenundertow / wickferrule / lanternrefrain；遗物 ashcompass / wickratchet；事件 v19sequencekiln / v19wickbench；敌人 returnhusk / pulsechancellor。新卡只进入对应角色奖励池。
- E.codexProgress() 新增 v19:{found,total}，并保留 cards/relics/events/enemies 分类的发现计数与早期版本数据。E.depthProgress(meta).nextGoal 持续提示V19发现目标；六张V19牌触发 sixV19Cards 里程碑，十二项V19内容全收录触发 allV19Content。旧档缺少新进度时按零值迁移到 schema 3。
- 灰序罗针仅在同回合先成功回收燃牌、再实际转化触发脉冲时生效；续芯棘轮要求完成燃牌→脉冲→回收，之后再燃牌每回合最多一次。返灰甲与脉序监印按相同顺序调节新加格挡/蓄力。战斗存档字段 v19RatchetTurn 在新回合清零。
- FX 沿用 E.fx.afterRender(run)、现有队列字段和顺序，不新增FX类型或选择器。音频继续沿用 E.audio.scene/sfx/hooks；新增内容映射到既有 emberPulse、relicTrigger、relicLoop、contentReveal、eliteAccent 与 bossAccent。
- Art 仅更新 css/style.css，保留已有表现层DOM钩子并移除战斗截面昂贵的 screen blend 滤镜；没有新增资产或外部请求。版本检查点 versions/v19.html 与 dist/ember-spire-single.html 必须逐字节一致。当前 SHA-256、逐条合并钩子和整合验收证据见 STATUS.md 与 reports/v19-integration-*.json。

## v18 整合补充（2026-12-22）

- 产品 `E.VERSION=18.0.0`；`SAVE_VERSION=3`，存储键沿用 `emberspire.*`。内容167牌、69遗物、46事件（43项图鉴事件、3项条件立约）、44敌人、3角色。v1–v17（含v2.1）真实地图/战斗档在folder与single中完成72例迁移和继续操作。
- 六张角色牌 `kilnreturn` / `pulsecoda` / `venomlatch` / `greenrefrain` / `wickcircuit` / `cinderbeat` 使用 `v18Card` 标记，仍按角色隔离奖励池；关键词 `v18Route` 解释回潮六拍。新增遗物 `fuelgasket` / `ashpendulum`，事件 `v18pulsearchive` / `v18returnloom`，敌人 `emberleecher` / `embermarshal`，沿用既有触发器与内容接口。
- `E.codexProgress()` 新增 `v18:{found,total}` 并保留早期发现计数；`E.depthProgress(meta).nextGoal` 优先提示V18牌。发现六张V18角色牌后记录里程碑 `sixV18Cards`。旧档缺失计数字段以 `Number(value)||0`、向下取整并限制为非负数，已有周挑战与幂等结算约定继续适用。
- FX 保留既有队列与 `E.fx.afterRender(run)` 消费顺序；浮字携带序列/来源/累计元数据并保持 pointer-inert。音频沿用 `E.audio`、`_renderOffline`、场景/cue和设置键；高优先级提示音接管时将被替代 cue 的 gain 淡出12 ms并在18 ms后停止。
- 短横屏保持40 px HUD与20 px caption预留；v18.9将意图牌锚点下移，修复裁切和HUD遮挡。竖屏阻断和同页旋转恢复保持原行为。
- manifest共274项；`dist/ember-spire-single.html` 与 `versions/v18.html` 逐字节一致。最终大小、SHA-256与验收证据见 [STATUS.md](STATUS.md) 及 `reports/v18-integration-*.json`。以下版本章节保留历史接口，当前数字与行为以本节为准。

## v17 整合补充（2026-12-21）

- 产品 E.VERSION=17.0.0；SAVE_VERSION=3，存储键继续使用 emberspire.*。内容为161牌、67遗物、44事件（41项图鉴事件、3项条件立约）、42敌人、3角色。v1–v16存档保留种子、RNG、地图与挑战，并迁入schema 3后继续游玩。
- 新增六张角色牌 ashmantle / pulsecleaver / venomspindle / pulsevenom / wickwitness / cinderreprise（定义ID见 js/data/cards.js，所有卡均标记 v17Card）；两件遗物 pulseward 与 returnquill；事件 v17ashweave 与 v17returnloom；敌人 ashroamer 与 returnwarden。事件、遗物和敌人分别使用 v17Event、现有 relic 触发器与 v17Enemy 标记。
- E.codexProgress() 新增 v17:{found,total}，保留 v15/v16 与已有发现计数；E.depthProgress(meta).nextGoal 优先提示V17牌发现。v17PulsewardTurn 标记本回合已触发燃脉护符，并在新战斗/新回合清零；旧档缺少该字段时迁移默认0。SAVE_VERSION不变。
- FX 沿用既有队列类型、DOM选择器、质量档与 reduced-motion 合约；出牌/燃牌/弃牌仍先排入队列，再重绘，最后由 E.fx.afterRender(run) 消费。音频继续沿用 E.audio.scene()/sfx()/hooks、既有解锁与设置键，FX消费过程中的场景更新保持幂等。
- assets/manifest.json 共274项并登记原创颗粒纹理；版本与分发单文件逐字节一致，5,110,031 bytes，SHA-256 31854d52b6ccbe201a70cf19faa2da80b8b4d774a294dfd427c661dbe9a7949c。发布验收与本机截图证据见 STATUS.md 和 reports/v17-integration-*.json。

## v16 整合补充（2026-12-20）

- 产品 `E.VERSION=16.0.0`，`SAVE_VERSION=3`，存储键继续使用 `emberspire.*`。内容155牌、65遗物、42事件（39项图鉴事件、3项条件立约）、40敌人、3角色。v1–v15（含v2.1）地图/战斗档迁移后保留种子、RNG、地图和挑战，并可继续操作。
- 新牌 `cinderbrace`、`emberrelay`、`verdigrisloom`、`venomsplice`、`wickturn`、`cinderchorus` 每角色两张，使用 `v16Card` / `v16Route` 登记，沿用现有规则原语。新增遗物 `pulseanchor`、`ashledger`，事件 `v16cinderarchive`、`v16greenwick`，敌人 `cinderarchivist`、`returnscribe`，沿用既有遗物、事件、敌人与图鉴钩子。
- `E.codexProgress()` 增加 `v16: {found,total}`，仍保留 `v15`；`E.depthProgress(meta).nextGoal` 优先提示V16角色牌发现数。已有燃牌/脉冲/脉回字段缺省值与六项里程碑、周种子和幂等结算规则继续适用。
- FX 继续使用已有队列字段、DOM选择器与质量档；卡牌/燃牌/弃牌在重绘前调用，`E.fx.afterRender(run)` 在重绘后消费队列。音频场景及cue处理在FX队列清空前运行。缓存粒子贴图和对象不改变玩法信号或 reduced-motion 行为。
- Web Audio 保持本地合成及既有设置；`uiError` 使用独立去重域，避免被相邻 `uiCancel` 吞掉。旧 `uiClick` 继续与语义UI提示音合并，不增加外部资源或存储字段。
- `versions/v16.html` 与 `dist/ember-spire-single.html` 必须逐字节一致。历史检查点保持原样；最终验证与发布记录见 `STATUS.md` 和 `reports/v16-integration-*.json`。

以下保留v15及更早版本接口；当前数字与行为以v16节为准。

## v15 整合补充（2026-12-18）

- 产品 `E.VERSION=15.0.0`，存档 schema 仍为3，继续使用 `emberspire.*`。内容149牌、63遗物、40事件（37项图鉴事件、3项条件立约）、38敌人、3角色；v1–v14存档迁移后保持原种子并可继续游玩。
- `E.depthProgress(meta)` 汇总图鉴、V15角色牌发现数、六项燃牌/脉冲/脉回里程碑，以及当前周挑战进度和下一目标。旧档缺少 `codex.pulseReturns`、`milestones`、周计数字段时按0或空数组读取并迁移为schema 3。
- 六张新牌为 `emberhinge`、`cinderhandoff`、`greenstitch`、`venomreturn`、`wickchorus`、`lampcoda`；新增遗物 `pulsefuse`、`returncounter`、`wickrelay`，事件 `pulseweave`、`ashcrossing`，敌人 `pulseherald`、`cinderregistrar`。新内容沿用既有卡牌效果、遗物钩子、事件 choices/cost/effects、敌人 pattern 与图鉴接口。
- `E.audio.scene('codex')` 表示图鉴音乐；`archive`、`collection`、`glossary` 兼容规范为 `codex`，关闭图鉴恢复先前场景。`E.audio.hooks` / `E.audio.sfx` 新增 `uiHover`、`uiSelect`、`uiCancel`、`uiError`；沿用 Web Audio 合成、首次可信输入解锁、静音/音量/减少动态设置和既有存储键。
- `E.fx.potionUse(source,target,label)` 是药水视觉/音频扩展钩子，源与目标接受 DOM 元素或矩形，标签可省略。当前无药水玩法调用方；它不新增战斗队列类型，也不改变 `E.fx.afterRender(run)` 消费顺序。常规卡牌/燃牌/弃牌与深度进度继续通过现有 FX 队列和 `E.UI.toast`。
- 发布单文件 `versions/v15.html` 与 `dist/ember-spire-single.html` 逐字节一致；历史检查点不可覆写。逐文件所有权、合并钩子与验收证据见 `reports/v15-integration-merge.json`、`reports/v15-integration-summary.json` 与 `STATUS.md`。

以下保留v14及更早版本接口；当前数字与行为以本节为准。

## v14 整合补充（2026-12-18）

- 产品 `E.VERSION=14.0.0`，存档仍为 `SAVE_VERSION=3`，沿用 `emberspire.*`；内容143牌、60遗物、38事件（35可收集、3条件立约）、36敌人、3角色。v1–v13（含v2.1）旧档迁移不改变种子、RNG、地图或战斗。
- depth 所有权为规则与数据；art 为 assets、CSS、UI表现；FX 为 `js/fx.js`；audio 为 `js/audio.js`。来源和最终文件哈希见 `reports/v14-integration-*-merge.json` 及 `v14-integration-depth.json`，跨线修复见 `v14-integration-fixes.json`。
- `pulseledger` 使用 `recoverAfterPulse`，顺序为先燃牌→实际转化脉冲→回收；`ashreturn` 使用已有 `recoverBurn`，支持先燃牌→先回收→转化脉冲。烈燃/回燃支付、普通移除均不算实际转化或燃牌回收。`cinderstamp` 奖励先回收再脉冲，每回合一次；`loopauditor` 复用 `onDepthPulse` / `onDepthRecover`；事件 `turningstitch` 沿用 choices/cost/effects。
- 可选字段 `run.stats.pulseReturns`、`meta.codex.pulseReturns`、`weeklyRecords[].pulseReturns` 缺省为0，周结算以 weekKey 幂等累计。UI仍读 `E.depthProgress(meta)` / `E.cardKeywords.depthProgress`，当前周与历史 `.weekly-trace .week-tally`、结算和复盘展示脉回。六个进度里程碑包含 `firstPulseReturn` / `tenPulseReturns`（脉回初见/十回脉归）。
- 四张回环牌、三枚遗物、两事件、两敌人使用11件独立v14 SVG；新内容卡牌 `pulseledger` / `ashreturn` 显式复用 guard-knot / ember-lantern，`loopauditor` 复用scribe。所有143张牌的基础/升级286形态均需解码，图鉴计数动态取数据总量。
- FX继续使用原队列类型和字段，出牌/燃牌/弃牌在旧DOM上调用，重绘后消费队列。地图离开/抵达、奖励领取、升级/淬炼使用现有action；toast六项机制里程碑进入专属印记。临时FX上限96，full/balanced/economy调整环境粒子，减少动态关闭常驻及非必要动画，保留规则和状态文字。
- **音频消费顺序：** 每次 `E.fx.afterRender(run)` 在 `battle.fx.splice(0)` 之前调用幂等 `E.audio.scene(music)`，即使音乐场景未改变也处理状态/图鉴增量。音频自行按战斗对象、回合和已见里程碑去重。新增 hooks 为 `pulseMilestone`、`rekindleMilestone`、`contentReveal`、`pulseBell`、`loopCinder`、`ashDial`；`cinderstamp` 沿用 `relicTrigger`。两项脉回里程碑和结算 `pulseReturns` 映射到 pulseMilestone。
- 三角色对位动机、精英/Boss独立层、炉火/风/钟环境层均本地Web Audio合成。scene接受menu/map/shop/event/battle/combat/elite/boss/lowHP/victory/settlement/result；未解锁、静音、未知cue和后端不可用均安全返回。volume/muted/reducedDynamics沿用设置键和可信手势解锁。
- 竖屏390×844显示引导并对app/overlay设置inert、阻止结算；横屏恢复同一战斗。`versions/v14.html` 与dist单文件逐字节一致；v1–v13历史版本不可覆写。离线、迁移、图像及性能证据索引见STATUS。

以下保留v13及更早版本接口；版本数字与行为以本节为准。

## v13 整合补充（2026-12-17）

- 产品使用 `E.VERSION=13.0.0` 与 `SAVE_VERSION=3`，存储 key 继续使用 `emberspire.*`。内容为141卡、59遗物、37事件、35敌人和3角色。旧档 v1–v12 迁移后保持地图、战斗或周挑战阶段并可继续操作，schema 不变。
- 新卡 `pulsebraid`、`loopflare`、`cinderorbit`、`ashloop` 与既有余烬脉冲组合。只有同回合先燃牌、实际转化触发脉冲、再燃牌时才记一次 `pulseLoops`。支付烈燃或回燃不算实际转化。每回合最多触发一次闭环。
- 新遗物为 `pulsebell`、`loopcinder`、`ashdial`，事件为 `pulsechoir`、`loopledger`，敌人为 `pulsewisp`、`loopwarden`。规则仍使用既有卡牌效果、遗物 hook、事件 choice、敌人 pattern 与 `onDepthPulse` 钩子。
- `E.codexProgress(meta.codex)` 与 `E.depthProgress(meta)` 是图鉴、里程碑和周进度的数据源。`meta.codex` 可选包含 `pulseTriggers`、`pulseLoops`、`milestones`。`weeklyRecords[]` 可选包含 `pulseLoops`。缺字段迁移为0或空数组，周记录继续以 `weekKey` 幂等累计。
- FX 不增加类型。规则沿用 `burn`、`ember`、`draw`、`discard` 和 `status` 队列。可见文案包括“余烬脉冲”“脉冲回环”“脉鸣铃”“回环炭芯”“灰脉刻盘”“脉听 +n”“脉冲拆盾 −n”。卡牌、敌人与事件继续使用现有 `data-card-id`、`data-glossary` 与 `.node-options` 钩子。
- 音频继续通过 `E.audio.sfx`、`E.audio.hooks`、`E.audio.scene` 复用现有 Web Audio 合成接口。新 hook 为 `emberPulse`、`relicLoop`、`relicTrigger`、`weeklyChallenge`、`ambientHearth`、`ambientWind`、`ambientBell`、`eliteAccent`、`bossAccent`。首次可信输入解锁、设置存储与旧 hook 兼容。
- 美术加入12件本地原创资产并逐项登记 manifest。深度线新增四张牌沿用最接近的 v13 原创牌图，不增加资源请求。`versions/v13.html` 与 `dist/ember-spire-single.html` 必须逐字节相同。

以下保留 v12 及更早版本的接口约定。

## v12 整合补充（2026-12-17）

- 产品为 `E.VERSION=12.0.0`、`SAVE_VERSION=3`，存储 key 继续使用 `emberspire.*`。内容为137卡、56遗物、35事件、33敌人和3角色。v1–v11（含v2.1）旧档迁移后保持地图/战斗阶段并可继续操作；周挑战档保留原周种子与Boss词缀。
- 新增卡牌 `emberpulse`、`cinderloom`、`ashweave`、`returnflame`、`cinderkey`、`emberrake`；遗物 `salvagescale`、`embercasket`；事件 `pulseforge`、`sealedember`；敌人 `kilnlistener`、`ashlock`。新内容沿用现有规则原语、存档字段默认值及图鉴入口。
- 周挑战通过 `E.weekKey()` / `E.weeklySeed(weekKey)` 固定每周种子；燃牌图鉴进度和里程碑保存在既有 meta 中，缺失字段迁移时提供默认值。里程碑提示仍使用 `E.UI.toast`，并保持幂等。
- FX 保持既有事件队列、DOM 钩子和 reduced-motion 契约；卡牌/燃牌/弃牌调用顺序不变。音频继续使用本地合成 Web Audio，不新增外部请求。发布包 `versions/v12.html` 与 `dist/ember-spire-single.html` 逐字节一致。

以下保留历版接口约定。

## v11 整合补充（2026-12-17）

- 产品为 `E.VERSION=11.0.0`、`SAVE_VERSION=3`，继续使用 `emberspire.*`。内容为131卡、54遗物、33事件、31敌人和3角色；schema 3 与既有存储键保持兼容。
- 三张新牌 `kilnscript`、`ashrake`、`kilnveil` 使用 `v11Card` 与 `kilnLoop` 关键词。`kilnscript` 打出后，本回合首次燃牌后再以余烬转化牌消耗余烬时，额外获得3格挡并抽1张牌；`retortseal` 通过 `afterFuelConversion` 遗物钩子处理再次燃牌。事件 `afterfire` 与敌人 `cinderwinder` 沿用既有 `choices/cost/effects`、`pattern` 和图鉴接口。
- FX 保持既有事件队列、DOM 钩子与调用顺序。`E.audio.hooks` 增加 `blockCrack`、`transmute`、`combo`、`phaseShift` 合成音效；FX 调用先检查音频和 hook 可用性并保护异常。没有新增运行时音频文件或外部依赖。
- 美术更新 `css/style.css` 与现有路径 `assets/scenes/combat-composite-act2.webp`；沿用 manifest、DOM 结构和资源解析接口，不新增运行时资源请求。
- 构建产物为 `versions/v11.html` 与 `dist/ember-spire-single.html`，必须逐字节一致。v1–v10（含v2.1）旧档在两种版本中迁移至 schema 3 并能继续游玩。

## v10 整合补充（2026-12-17）

- 产品为 `E.VERSION=10.0.0`、`SAVE_VERSION=3`，继续使用 `emberspire.*`。内容为 128 卡、53 遗物、32 事件、30 敌人和 3 角色。v10 不修改旧存档 schema。
- **美术所有权：** 合并 `css/style.css`、`assets/manifest.json`、`assets/ART-V10.md`、`tools/v10-art.py`、28 个 `assets/portraits-ai/*.webp`、108 个 `assets/cards/v7/*.svg` 和两张 `assets/scenes/combat-composite-act{1,2}.webp`。CSS 内嵌纹理必须与 manifest 的 `embeddedArt` 同步。保留既有 DOM 选择器，无新增资源请求或玩法 API。
- **内容所有权：** 合并 `js/data/**` 与该 lane 更新的 `js/core.js`、`js/cards.js`、`js/relics.js`、`js/combat.js`、`js/ai.js` 和 `js/autotest.js`。余烬转化牌使用 `effects` 中的 `emberStrike` / `emberBlock` 规则原语和 `cardKeywords.emberConversion`；余烬回环使用 `firstEmberSpend` 遗物钩子及每回合重置的 `embersieveTurn`。事件沿用 `choices/cost/effects`，敌人沿用 `pattern` 与既有意图、图鉴显示。
- **FX 所有权：** `js/fx.js` 保留现有 FX 类型、事件字段、DOM 选择器和调用顺序。成功 `E.playCard(run, uid, target)` 后、重绘前调用 `E.fx.cardPlay(uid, target)`；成功 `E.burnCard` 后、重绘前调用 `E.fx.burn(uid)`；结束回合先调用 `E.fx.discard(battle.hand.map(c => c.uid))`，再结束回合并重绘；每次重绘后调用 `E.fx.afterRender(run)` 消费 `battle.fx[]`。点击、按钮和拖放路径都遵守此顺序。
- **音频所有权：** `js/audio.js` 保持 Web Audio 合成，无外部音频文件。菜单场景为 `menu`，地图为 `map`，常规战斗为 `battle`，精英和 Boss 分别为 `elite`、`boss`。FX 重绘后按胜利/奖励/幕间、失败、非战斗、低生命、遭遇类型的顺序选择 `victory`、`menu`、`map`、`lowHP`、`elite` / `boss` / `battle`。命中在 FX `strike` 时刻播放并将 `hitSize` 的 0–3 档传给 `E.audio.sfx`；保留 slash 的四分之一 `strike` 时点及 `E.audio.duck`。
- 设置 UI 的音量继续使用 `data-audio-volume` 和 `E.audio.setVolume`。减少动态范围复选框使用 `data-audio-reduced-dynamics`，由 `E.audio.reducedDynamics` 初始化、`syncAudioControls()` 同步，并委托调用 `E.audio.setReducedDynamics(checked)`；该设置持久化在既有 `emberspire.settings` 中。新机制若需要独立音色，使用 `registerSfx` / `unregisterSfx` 和合成音色配方。本次余烬机制沿用现有音效与 FX，不新增音色或音频文件。
- `index.html`、`build.py` 和 `tests/` 未有 lane 侧内容改动，保留主项目版本；由整合后的 `build.py` 生成 `dist/ember-spire-single.html` 与 `versions/v10.html`，两者须逐字节一致。

以下保留 v9 及更早版本的接口约定。

## v9 整合补充（2026-12-16）

- 当前产品 `E.VERSION=9.0.0`，`SAVE_VERSION=3`，沿用 `emberspire.*`。126 卡、52 遗物、31 事件（含两次立约）、29 敌人、3 角色、114 项图鉴。下方保留历史版本约定。
- `E.boonEvent(run)` 识别塔主奖励后的立约。三个 `event` 按钮按顺序选择对应的约，“继续旅程”采用第三项。读档时 `E.bindBoonEvent` 恢复默认选项行为。
- `E.activeSynergies(run)` 按家族计算联动，战斗显示对应徽记。复盘保留 `boons`、`links` 和 `relics`。沿用 v8 出牌、燃牌和弃牌的调用顺序，重绘后由 `E.fx.afterRender` 同步场景和特效。
- 两幕战斗使用 `assets/scenes/combat-composite-act{1,2}.webp`。重绘预算及单文件信息见 [STATUS.md](STATUS.md)。

## v8 整合补充（2026-12-16）

- v8 产品 `E.VERSION=8.0.0`，`SAVE_VERSION=3`，存储 key 继续使用 `emberspire.*`。126 卡、49 遗物、29 事件、29 敌人、3 角色、25 成就、95 项图鉴。
- 所有权：art 仅 css/style.css、三张主角 WebP、assets/scenes/v8/ 七张 SVG、assets/manifest.json、tools/v8-art-source/；content 仅 core、data/cards/relics/events/enemies、cards/relics/enemies/map/storage/ui 及声明的工具/报告；fx 仅 js/fx.js、js/audio.js 与验证工具。index.html、build.py、combat/events/ai/characters 与 v1–v7 检查点保持原字节。逐文件基线/lane/最终哈希见 reports/v8-merge-audit.json。
- 十二张新卡通过 `.card[data-card-id]` 的 `--card-illustration` 显式复用既有流派 SVG，不能只依赖已隐藏的 `.card-art img`。所有 126 张牌的基础/升级共 252 种形态必须解码；映射见 reports/v8-card-art-mapping.json。四名新敌人的 `portrait` 分别指向 sentry/scribe/archivist/executioner，不请求不存在的新文件。
- 结算页模板每次输出 `result scene result-victory` 或 `result scene result-defeat`，保证手动重绘仍保留黎明/余火主题。既有 `data-act`、稀有度/升级/选中、实体/意图/HP、选人 action 与成就锁定钩子保留。
- **精确 FX 顺序：** 成功 `E.playCard(run,uid,target)` 后，先在旧手牌 DOM 上调用 `E.fx.cardPlay(uid,target)`，再重绘；成功 `E.burnCard` 后同样先 `E.fx.burn(uid)` 再重绘；结束回合先 `E.fx.discard(battle.hand.map(c=>c.uid))`，再 `E.endTurn` 和重绘。点击、出牌按钮与拖放路径均遵守此顺序。重绘完成后 `E.fx.afterRender(run)` 消费并清空 `battle.fx[]`。
- 保留 `.hand .card[data-card]`、`.ember-count`、`.resources .pile-btn`、`[data-entity] .portrait img`、`.battlefield` 和 reward/shop 选择器。保留 effectTier、burnedUids、burnsThisTurn 与可选 stats.rekindles；攻击事件保留 attack/source/tier，状态事件保留 apply/status。FX 类型仍为 damage/block/poison/burn/heal/ember/status/death/ultimate/draw/discard，不新增类型。FX 不修改规则、RNG 或存档。
- `audio.sfx(kind)` 向后兼容；可选 `audio.sfx(kind,{pitch,gain})` 和 `audio.duck(level,duration)` 支持连燃升调与临时降低 BGM 后恢复。未知音效静默，静音不发声。可信输入 audio.start、解锁事件、音量/静音持久化不变。`_renderOffline({scene,sfx,events,duration,volume,pitch,gain})` 仅用于离线验证。
- 临时特效上限仍为 96；环境 full/balanced/economy 分档保留。reduced-motion 关闭常驻循环、瞬态飞牌/震动/慢放，保留规则、状态文字与声音。v8 新瞬态节奏按 FX lane 实现；旧 transient guard 保留，不宣称 v8 与 v6 像素一致。
- 本周挑战：`E.weekKey(date?)` 使用 UTC 周一日期；`E.weeklySeed(weekKey)` 为固定种子；`E.newRun(char,seed,unlocks,0,{type:'weekly',weekKey})` 写入 `run.challenge={type,weekKey,seed}`。`weekly` / `weeklyStart:<character>` action 提供入口。本机 meta.weeklyRecords 按周降序保留 12 条，包含 attempts/wins/bestAct/bestFloor/latestResult/latestCharacter；幂等 settle 写入旅程原周，重载或换周不改旧旅程种子。
- schema 1/2 迁移为 3；旧档 challenge 默认 null，v7 燃牌来源记录继续保留，v1–v6 旧移除牌不补发可回收标记。真实检查点地图/战斗档在文件夹和 dist 两版加载并继续操作。
- 保留全屏五项修复与竖屏 inert 暂停。单文件为原 build.py 的无损 DEFLATE/base85：222 路径、201 个唯一资产、21 个兼容别名。版本检查点 versions/v8.html 与 dist 字节一致，v1–v7 不可覆写。本轮不 commit/push。

以下保留历版接口记录。

## v7 整合补充（2026-12-16）

- 产品 `E.VERSION=7.0.0`，`SAVE_VERSION=2` 与存储 key 保持兼容。114 卡、3 角色、25 敌人、43 遗物、24 事件、25 成就；图鉴 88 项。
- 文件所有权：art=assets/**、css/style.css、入口资产引用与美术工具；depth=js/data/**、cards/combat/enemies/events/relics/map/core/storage/ui/ai；perf=js/fx.js、js/audio.js、build.py 与性能工具。逐文件来源和历史检查点哈希见 reports/v7-merge-audit.json。
- `nodeScreen()` 主 `.node-screen` 每次重绘输出 `data-act=String(run.act)`；商店、事件、歇脚、遗珍均使用对应幕景。`.card[data-card-id]` 是定义 ID；108 张原创卡图按此映射，六张新牌沿用声明的旧 SVG。成就 `.relic-entry.is-locked[data-locked="true"]` 保留菱形标记与 0.74 可读透明度。
- 烬化选择 `empowerMode:flare|rekindle|cancel`，下一次有效出牌支付 2 余烬。回燃每回合一次，只回收有实际来源记录的燃牌 UID。旧 `empower=true` 仍是烈燃，旧移除区不追溯补发回收。
- 精英变化 `cinderseal|mirror|tithe` 由独立哈希确定，不消耗路线 RNG；`data-glossary="variant:<id>"` 用于说明。复盘/重玩为 `recap:run|<historyIndex>` / `replay:run|<historyIndex>`；旧 history 缺少 recap 仍可使用。
- 每个可信 pointerdown/click 在未全屏时重试；设置开关即时进入/退出，`fullscreenToggle` 的 ⛶ 按钮跟随实际状态，控件自身手势不会退出后反弹。进入后尝试 landscape 锁定，失败静默；竖屏沿用 inert 引导暂停结算。
- 不增加 FX 类型；回收/返烬/精英变化复用 status、draw、ember、chargedDamage、block。临时 FX 上限 96；full/balanced/economy 只调整环境装饰，reduced-motion 不启动常驻质量/环境循环；瞬态关键帧与 v6 一致。
- 单文件用无损 DEFLATE/base85 储存源码，215 条资源路径共享 194 个唯一 Blob 与 21 个立绘别名。艺术资源字节与 art lane 完全一致；CSS 变量共享资源，消除卡图在 CSS 与 resolver 的重复内嵌。证明见 reports/v7-perf-package-*.json。
- versions/v7.html 与 dist/ember-spire-single.html 字节一致；v1–v6（含 v2.1）不可改写。本轮不 commit/push。最终验收见 STATUS.md 与 reports/v7-*.json。

以下保留历版接口记录，当前数量与行为以上述 v7 补充为准。

## v6 整合补充（2026-12-15）

- Product `E.VERSION=6.0.0`; `SAVE_VERSION=2` and all gameplay interfaces remain compatible. Gameplay code is unchanged apart from the product version in `js/core.js`; the merge adds the 28 portrait WebPs, `css/style.css`, `js/fx.js`, the asset manifest, and local art proof tools.
- Art selectors and FX inline/WAAPI layers share the existing DOM hooks: death moves the portrait into a fixed dissolve layer, FX nodes stay above the scene grade, and the portrait contact shadow remains beneath the image. No new DOM hooks or external requests are introduced.
- Temporary FX nodes remain capped at 96; mobile ember and spark budgets remain bounded; reduced-motion keeps rule settlement and status text while disabling continuous decoration.
- The v6 checkpoint is `versions/v6.html`; v1–v5 checkpoints are immutable. Merge and acceptance evidence are recorded in `STATUS.md` and `reports/v6-*.json`.

## v5 合并补充（2026-12-15）

- v5 所有权：cards=js/data/cards.js、js/cards.js；world=js/data/enemies/events/relics.js、js/enemies/events/relics.js；systems=js/ui.js、js/storage.js、js/map.js、js/core.js、js/data/characters.js；fx=js/fx.js、css/** 与 index.html 引用。下文 v4 规则继续有效，本文补充优先。
- 产品 E.VERSION=5.0.0，SAVE_VERSION=2 不变；108 卡、25 敌人、24 事件、40 遗物、3 角色。进阶 0–5，25 成就、最近 20 局战绩、数字/文本种子。
- cards.js 包装 startBattle/endTurn/playCard/rewards；所有新卡沿用 combat 效果原语。UI 在建立关键词索引前 Object.assign(glossary,E.cardKeywords)；neutral 牌显示无色，保留 arch=guard 的旧规则兼容。
- 新角色 lamplighter 的首燃/绝式与战斗成就统计由 ui.js 包装；起始牌含 ashguard、tailsting。世界线 optional reserveEmber/worldFlags/hundredfoldUsed 缺失按默认值处理；events.js 为 E.visit 接 rest/map 钩子，shop 接折扣。victory 遗物在 reward 阶段仍须执行。
- v5 不增加 FX API 或事件类型，保留第 4 节契约。afterRender 必须在渲染后消费队列；震屏只移动 battlefield。临时 FX DOM 上限 96，常驻粒子手机 18/桌面 40，Canvas DPR≤1.5；reduced-motion 保留规则结算与状态显示。
- 资源清单 75 项（42 SVG + 33 WebP），28 张角色/敌人立绘，UI 按 ID 映射至 portraits-ai；build 内嵌 54 项唯一资源并保留 21 兼容别名。v5 检查点 versions/v5.html；v4 及更早检查点不可覆写。
- 合并与验证证据见 STATUS.md、reports/v5-merge-audit.json、reports/v5-validation.json；没有 commit/push。

以下为继承的 v4 接口与约束，旧版数字由上面的 v5 补充替代。

三条 lane 并行开发，靠这份文档对齐。规则：
- 接口以本文为准；任何线想改接口，先在自己 STATUS-*.md 提出并更新本文对应条目，
  监督者合并时按本文验收。不要靠猜对方的实现。
- 文件所有权不变：art5=assets/css/js/fx.js/index.html引用/build.py；audio=js/audio.js；
  guide=js/ui.js/combat/cards/data/enemies/events/relics/ai/autotest。
- 最终合并采用 art5；art/art2/art4 已淘汰。逐文件来源见 reports/v4-merge.json，
  合并后的钩子与哈希复核见 reports/v4-ownership-check.json。

## 1. 音频 API（audio 线实现，guide/art 调用）
- `E.audio.start()` 首次触摸/按键后调用，幂等；启动成功后 `E.audio.started===true`，
  并派发 `window` 事件 `ember-audio-ready`（guide 可据此显示"声音已开启"）。
- 同时保留 audio lane 的 `ember-audio-unlocked` 与 `E.audio.onUnlock(fn)`；两个
  解锁事件的 detail 均为 `{ok,backend,muted,volume}`，每次页面启动只通知一次。
  audio 通过 `E.UI.toast` 显示反馈；`ember-audio-change` 的
  `{muted,volume,scene}` 用于同步设置和顶栏控件。
- `E.audio.scene(name)`：name ∈ menu|combat|elite|boss，切换淡入淡出，幂等。
- `E.audio.sfx(kind)`：kind 至少含 card, draw, slash, hit, block, burn, poison,
  fire, heal, click, reward, upgrade, turn, ultimate, victory, defeat。
  未知 kind 必须安全忽略（不抛错）。新增 kind 在本文登记。
- 实际音色名为 `cardPlay`、`cardDraw`、`uiClick`，分别兼容别名
  `card`、`draw`、`click`/`ui`；其余沿用上面的名字。未知 kind 不发声。
- `E.audio.toggle()` 返回 muted 布尔；`E.audio.muted` 可读；
  `E.audio.setVolume(0..1)` / `E.audio.volume` 音量持久化。
- 音频失败绝不阻塞游戏：所有方法 try/catch 兜底。
- v4 用原生 Web Audio 编曲和合成，四场景约 1.15 秒淡变；Tone.js 保留本地
  兼容文件，不承担 v4 音频。`_renderOffline({scene|sfx,duration,volume})`
  仅供 tests/audio-measure.cjs 做实际编曲的 48 kHz 双声道离线验证。

## 2. DOM 钩子（guide 线产出结构，art 线负责样式与动画）
- 实体：`[data-entity="<uid>"]`，内含 `.portrait`（立绘容器）、`.hp-bar`、
  `.status-row`；状态图标 `.status-icon[data-status="<id>"]`（可点击，guide 绑定说明弹窗）。
- 敌人意图：`.intent[data-intent="<kind>"]`（可点击看说明）。
- 手牌：`.hand .card[data-card="<uid>"]`，选中态 `.card.selected`，
  关键词 `<button class="keyword" data-keyword="<id>">`（guide 绑定定义弹窗）。
- 引导层：`.tutorial-overlay` 内 `.tutorial-bubble`、高亮目标加 `.tutorial-highlight`；
  art 线给高亮做脉冲描边，guide 线负责步骤逻辑。
- 图鉴/说明弹窗复用现有 modal 结构，内容区 `.glossary-body`，条目 `.glossary-entry`。
- 新 class 命名：小写连字符；guide 新增结构类必须登记到本文，art 线补样式；
  art 线不得依赖未登记的类名，guide 线不得内联写死颜色/尺寸（结构除外）。
- v4 新结构：`.tutorial-card`、`.tutorial-hint`、`.glossary-list`、`.keyword-link`、
  `.battle-relics`、`.battle-relic`、`.reward-synergy`、`.archetype-tag`、
  `.temper-branches`、`.temper-card`、`.tempered`、`.volume-control`、`.settings-actions`。
  设置滑杆 `[data-audio-volume]` 绑定 volume/setVolume，
  `[data-audio-value]` 显示百分比与静音状态。
- `.tutorial-highlight` 只提供高亮；`.intent.tutorial-highlight` 保持 absolute，
  不得改变意图锚点。844×390 / 667×375 初始五张手牌与操作按钮须完整可点。

## 3. 状态与关键词 ID（guide 线定义，art 线做图标/视觉，audio 线做对应音效）
- 状态 id：poison 中毒 / burn 灼烧 / weak 虚弱 / vulnerable 易伤 / strength 力量 /
  dex 敏捷 / thorns 反伤 / regen 再生 / block 格挡。
- 扩展状态 id：chargedDamage 蓄力 / retain 保留格挡 / ritual 仪式；
  图鉴另含 fuel 燃牌、temper 分支淬炼、phase 塔主二相和各 intent-* 类型。
- 机制 id：ember 余烬 / empower 烬化 / ultimate 绝式 / intent 意图。
- 每个 id 必须有：中文名、一句话说明、详细说明（guide 图鉴）、图标（art）、
  施加时音效 kind（audio，默认映射 poison→poison、burn→fire、其余→hit，可在本文改）。

## 4. 特效 API（art 线在 js/fx.js 实现，guide 线调用）
- 保留现有：`E.fx.enter(scene)`、`E.fx.cardPlay(uid,targetUid)`、`E.fx.burn(uid)`、
  `E.fx.encounter(run)`、`E.fx.afterRender(run)`。
- 战斗事件队列 `run.battle.fx[]`：元素 `{type, target, n}`，
  type ∈ damage|block|poison|burn|heal|ember|status|death|ultimate；
  guide 线结算时 push，art 线 afterRender 消费并演出（含数字、粒子、震屏分级）。
  新增 type 在本文登记，未知 type 安全忽略。
- 新 type：`draw`（`card` 是抽到的 uid）、`discard`（`cards` 是弃牌 uid 数组）；
  可选字段 `attack/source/tier` 区分挥砍来源及 small/ember/ultimate，
  `status/apply` 区分状态施加与伤害。`E.fx.discard(uids)` 在结束回合前克隆手牌
  做飞行动画；其余事件在 afterRender 中消费。`E.fx.metrics` 供验收确认演出已触发。
- 特效不得阻塞结算：纯视觉，reduced-motion 时降级。

## 5. 数据与存档
- 卡牌/敌人/遗物/事件数据结构变更必须向后兼容旧存档，或提供迁移并在
  STATUS-GUIDE.md 说明；存档 key 与 version 由 guide 线管理。
- 平衡模拟入口与报告格式保持现有约定（reports/*.json）。
- 产品 `E.VERSION=4.0.0`，存档 schema 继续用 `SAVE_VERSION=2`；
  `run.tutorial` 和 `card.temper` 为可选字段。旧档缺失时使用默认流程。
- 灼烧在敌人预告行动后爆发（玩家则在自己回合结束），每层 2 点，先削格挡再伤生命，
  随后清空；中毒在行动前无视格挡扣层数生命，再衰减 1 层。
- 美术由 manifest 管理 42 SVG + 26 WebP；UI 将 portraits/* 映射至 art5 WebP，
  build.py 内嵌 47 个唯一素材并为 21 个旧 SVG 立绘路径建立别名。
  焚忆攻击牌使用 ember-attack-ai，幽毒施毒牌使用 poison-ai，其余保留原流派插图。

## 6. 合并验收（监督者）
- 按文件所有权同步三线 → 对照本文逐项核对接口 → 完整验证（语法/自检/平衡/
  截图/音频 RMS/单文件/无外网）→ 监督者验收后推送 GitHub。本轮不 push。

## 7. 横屏强制（2026-12-15 玩家反馈：竖屏游玩体验差）
- 游戏为横屏设计。竖屏（portrait 且宽度<高度）时显示全屏旋转引导层
  `.rotate-overlay`（手机旋转动画+文字"请横屏游玩"），盖住游戏并暂停交互；
  转到横屏自动消失。guide 线产出结构与显隐逻辑，art 线负责样式动画。
- 隐藏使用 hidden 属性；竖屏为 #app/#overlay 设置 inert，同时阻止 UI action、
  键盘和指针结算。resize/orientationchange 后恢复横屏交互。
- 首次触摸后尝试 `document.documentElement.requestFullscreen()` +
  `screen.orientation.lock('landscape')`（Android Chrome 支持；失败静默降级到引导层，
  不得报错阻塞）。提供设置开关可关闭自动全屏。
- 竖屏下不得出现横向滚动、按钮遮挡手牌等破版面——要么引导层盖住，要么完整可用。
