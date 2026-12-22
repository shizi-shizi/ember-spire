# 《烬塔 EMBER SPIRE》v19 内容深度线

状态：FINAL: ready · v19.0.0 / SAVE_VERSION=3 · lane 隔离工作目录

## 目标与基线

- 目标总量：173 张牌、71 件遗物、48 个事件、46 种敌人、3 位角色。新增6张角色牌（每角色2张）、2件遗物、2个事件、2种敌人。
- v18基线：167牌、69遗物、46事件、44敌人、3角色；固定种子1,200局通关463局（38.58%），超时0。
- SAVE_VERSION保持3；旧档兼容。图鉴发现、里程碑和下一目标继续从旧字段迁移，下一目标始终可见。
- 本线仅改深度所有权文件、本状态、`tools/`自有v19脚本、`shots/v19-depth/`和`reports/v19-depth*.json`；不改CSS、assets、音频或`js/fx.js`，不操作其他lane或主项目，不执行git操作。

## 检查点

- [x] 读取本lane `STATUS.md`、`INTERFACES.md` 定向范围和 `../../PROMPT-v19-depth-r2.txt`；按断点继续，未重做基线截图或已完成内容。
- [x] 内容、机制、进度字段和schema 3缺省迁移已落盘；规则自检 `108 + 20 + 57` 项通过。
- [x] 内容计数核对：173牌 / 71遗物 / 48事件（45项可发现）/ 46敌人 / 3角色；见 `reports/v19-depth-counts.json`。
- [x] 平衡：r2已落盘最小调数 `E.balance.bossAttack 1.28 → 1.30`。复测固定种子1,200局为523胜、43.58%、超时0，四项检查全真；见 `reports/v19-depth-balance-r2.json`。旧报告551胜、45.92%保留为调数前证据。
- [x] JS语法、既有测试、回归和单文件构建：55个JS族文件语法通过；`tests/engine.test.cjs` 与 `tests/assets.test.cjs` 2/2通过；v19深度回归11+9+5+14+10组通过；单文件 `shots/v19-depth/v19-single.html` 5,122,421 bytes，253 assets + 21 aliases；见 `reports/v19-depth-code-tests.json`、`reports/v19-depth-regression.json`、`reports/v19-depth-build.json`。
- [x] 离线浏览器与旧档：folder与single各迁移v1–v17、v18共38例并继续战斗，390×844竖屏阻断、同页旋转和刷新续玩通过；0页面错误、0外网、0失败请求；见 `reports/v19-depth-compatibility-all.json`。单文件离线自检和v1/v2.1/v18档继续操作通过；见 `reports/v19-depth-offline.json`。
- [x] 四尺寸/旋转截图审计：667×375、844×390、1440×900、390×844竖屏及同页旋转恢复共5张 after PNG，尺寸、字节、哈希、像素方差和几何检查通过；见 `reports/v19-depth-after-capture.json`、`reports/v19-depth-after-pixels.json`，路径 `shots/v19-depth/after/`。
- [x] 串行 rAF 帧预算已记录13例并保留原始时间戳；目标p95≤17ms。隔离竖屏 idle 为16.8ms；部分FX/render样本在主机压力升高时出现33.3–83.3ms，均标记 contested，未冒充通过；见 `reports/v19-depth-frame-budget.json`、`reports/v19-depth-frame-budget-contested.json`。
- [x] 所有权核对：断点快照保护的1458个非本lane文件无改动、无新增；见 `reports/v19-depth-ownership.json`。

## 改动清单

已落盘六张v19角色牌（`stokedguard`、`returncleaver`、`venomsuture`、`greenundertow`、`wickferrule`、`lanternrefrain`）、两遗物（`ashcompass`、`wickratchet`）、两事件（`v19sequencekiln`、`v19wickbench`）、两敌人（`returnhusk`、`pulsechancellor`）和战斗钩子。新增牌按角色隔离奖励池；返灰甲/脉序监印只响应完整燃牌→脉冲→回收顺序；燃序壁页使用本线规则原语，不借用不会触发的跨牌回收效果。

## 合并钩子

- **给美术线的资产清单与建议命名：** 可按 `assets/cards/v19/{stokedguard,returncleaver,venomsuture,greenundertow,wickferrule,lanternrefrain}.svg`、`assets/relics/v19/{ashcompass,wickratchet}.svg`、`assets/scenes/v19/{sequence-kiln,wick-bench}.webp`、`assets/portraits/v19/{returnhusk,pulsechancellor}.webp` 登记新增内容。当前深度代码保留既有本地 art fallback（不新增运行时请求），美术替换时同步 `assets/manifest.json` 的 key 与卡牌/遗物/事件/敌人数据中的 `art`/`portrait`。
- **对特效线：** 不新增 FX 类型或DOM选择器；继续使用 `burn`、`ember`、`block`、`status` 队列字段，并由 `E.fx.afterRender(run)` 在重绘后消费。若为新遗物/敌人加专属浮字或波纹，只需在既有 `relicProcBeat`/status label 映射中登记“灰序罗针”“续芯棘轮”“返灰脉回”“监印卸脉”，保持 reduced-motion、队列上限和调用顺序。
- **对音频线：** 不新增音频文件或API；沿用 `E.audio.sfx` / `E.audio.hooks`，建议 `emberPulse` 对应新增脉冲牌，`relicTrigger`/`relicLoop` 对应两件遗物，`contentReveal` 对应v19图鉴收录，精英/塔主继续使用 `eliteAccent`/`bossAccent`。FX消费顺序仍是先规则结算、重绘后 `E.fx.afterRender(run)`，音频按既有去重消费。

## 截图路径

基线：`shots/v19-depth/before-complete/`；完成后：`shots/v19-depth/after/`。仅做程序化检查，没有查看或附加截图。

## 验证结果

- 计数：`reports/v19-depth-counts.json`
- 平衡复测：`reports/v19-depth-balance-r2.json`
- 语法/既有测试/回归：`reports/v19-depth-code-tests.json`、`reports/v19-depth-regression.json`
- 单文件构建：`reports/v19-depth-build.json`
- 离线与旧档：`reports/v19-depth-offline.json`、`reports/v19-depth-compatibility-all.json`
- 截图与像素：`reports/v19-depth-after-capture.json`、`reports/v19-depth-after-pixels.json`
- rAF：`reports/v19-depth-frame-budget.json`（忙态样本如实标记 contested）

## 最终状态

FINAL: ready
