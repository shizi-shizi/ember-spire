# EMBER SPIRE v12 FX lane

## 进度 checkpoint
- [x] 建立状态文件；仅在本 lane 续跑，保留 r1/r2 已有实现。
- [x] 定向读取 STATUS.md / INTERFACES.md；盘点 v11 接口与现存代码。
- [x] 已有回环/回薪扣/窑火回炼、地图移动、节点入场、奖励领取、结算分段显现、拖拽轨迹/锁定、触摸反馈实现；r3 补上成就 toast 观察入口。
- [x] 确认奖励/升级/分支淬炼确认的点击 cue 与成就 toast 观察器接线，区别专属遗物演出，并核对多段命中末击节奏。
- [x] v12 截图工具稳定通过；844×390 与 667×375 各 14 张不同镜头，逐张检查过两尺寸关键镜头，无布局溢出/错误遮挡。
- [x] r6 单 Chromium 串行复测完成，双尺寸 8/8 案 rAF p95 均为 16.7–16.8 ms，满足 ≤17 ms 预算。负载、CPU pressure 与并行进程采样已写入性能报告。
- [x] 最终源码已重建单文件；语法、现有测试、离线/旧档/减少动态验收通过。

## 改动清单
- js/fx.js：保留 v11 API/事件队列，余烬回环、回薪扣、窑火回炼各有独立低噪声轨道与文案；攻击按92ms基准连段、递增击停与独立末击处理；飞牌、拖拽锁定、抽弃牌、地图路径、节点、奖励、升级/分支、成就和胜负结算均有瞬态演出；每次 afterRender 缓存立绘几何，避免同一批命中重复强制布局；触摸反馈不调用震动 API，reduced-motion 降级为短暂描边。
- 性能适配扩展为瞬态粒子档位：full/balanced/economy 的火花缩放为 0.9/0.65/0.45；环境粒子沿用 1/0.45/0.12。只缩减辅助粒子数，冲击预备、数字和连段时序保持一致。质量下降时每次最多移除4个环境粒子，减少逐个清理造成的长尾。
- r3 已修复成就 toast 观察器调用、重复函数声明/监听记录；复核 afterRender 会监听 #toast 的“成就达成 ·”前缀并只对新条目触发一次反馈。
- tools/v12-fx-shots.cjs：增加镜头内真实 WAAPI 关键帧冻结，确保瞬态截图可复现；噪声 toast 清理和中断资源请求过滤仅作用于截图 runner。shots 报告记录两尺寸各14项、hash和可见性证据。
- tools/v12-fx-perf.cjs：按双尺寸×静置/FX/连击/重绘测帧，并记录主机逻辑核心、load average 和 CPU pressure；tools/v12-fx-offline.cjs 覆盖文件夹/单文件 × 双尺寸 × reduced-motion 开关及旧 schema 1/2 存档继续游玩。

## 截图与性能
- reports/v12-fx-shots.json 通过；844×390、667×375 各14张，覆盖三个遗物、三连击、打出/锁定/触摸、地图移动、节点、领取奖励、升级、成就、胜利、失败。
- shots/v12-fx/ 截图已亲自查看，两尺寸下主要提示、飞牌、连击数值与结算均在画面内；截图工具在测试上下文冻结正在播放的特效关键帧，不更改游戏实现或性能 runner。
- 2026-12-17 12:34 UTC，运行原版 `node tools/v12-fx-perf.cjs`，单 Chromium 串行测量，每案 5.2 秒。8 案均开启音频，结束时均为 full 档，中位数均为 16.7 ms。每个非静置场景触发 9 次动作。页面错误、外网请求、失败请求均为零。详见 `reports/v12-fx-performance.json`。

| 尺寸 | idle p95 (ms) | fx p95 (ms) | chain p95 (ms) | render p95 (ms) |
| --- | ---: | ---: | ---: | ---: |
| 844×390 | 16.8 | 16.8 | 16.7 | 16.7 |
| 667×375 | 16.7 | 16.8 | 16.8 | 16.7 |

- 按相邻 rAF 时间戳间隔验收，`frameBudget.optimized.allWithinP95=true`，`pass=true`。仍有个别长帧，844×390 的 fx 最大间隔为 100 ms。
- 主机有 4 个逻辑 CPU。浏览器启动前 1/5/15 分钟 load 为 0.22/0.46/0.59，CPU pressure some avg10 为 0.84%。性能脚本起止 load 为 0.69/0.55/0.62 → 3.78/1.23/0.84，avg10 为 2.37% → 2.40%。约每 3 秒采样一次，共 22 次，avg10 采样峰值为 4.50%。除测试进程树和采样脚本外，最高的 ps %CPU 读数为 codex 3.1%，未观察到外部高 CPU 进程。进程明细见 `hostLoad.processObservation`。
- r5 在 CPU pressure avg10 为 28.17% → 60.13% 时测得 p95 为 50–116.7 ms，当时并行运行的 sim.js 和 makefun.mjs 分别占用约 82% 和 49% CPU。r6 与 r5 性能报告中的 8 个文件 SHA-256 全部一致，本轮没有调整粒子预算或特效实现。

## 验证结果
- node --check js/fx.js 与三个 v12 CJS 工具通过；node --test tests/*.test.cjs 为2/2通过。
- python3 build.py 输出 shots/v12-fx/ember-spire-single.html：4,717,687 bytes，208项唯一资源与21个别名，图像字节未变；报告见 reports/v12-fx-build.json。
- reports/v12-fx-offline.json 通过8案，覆盖文件夹/单文件、844×390/667×375、减少动态开/关；16个 schema 1/2 旧档均迁移至 schema 3 并继续战斗；零页面错误、零外网、零失败请求。
- r6 复测后重新执行 `node --check js/fx.js` 与 `node --test tests/*.test.cjs`，语法通过，测试 2/2 通过。核对离线报告中的 index.html、单文件、js/fx.js 和离线脚本共 4 个 SHA-256，均与当前文件一致。复用已通过的 8 案离线报告，未重跑离线测试。

## 合并钩子
- 必须保留：成功 playCard/burnCard 后、UI 重绘前调用 cardPlay/burn；结束回合前 discard；UI 每次重绘后 afterRender。
- 专属 status 文本：余烬回环 / 回薪扣 / 窑火回炼。保持 type/status/target/n 字段与原调用顺序。
- 精确 cue 信号沿用 run.battle.fx[]：{type:'status', target:'hero', status:'strength', n:'余烬回环'|'回薪扣'|'窑火回炼'}；E.fx.afterRender(run) 在重绘后消费队列。被消费前不得改写 n 文案。
- map 使用 .map-node[data-action="node:<id>"]、.map-node.reachable 与 E.canVisit(run,node)；节点页使用 .node-screen .node-illustration img、.node-options > *；奖励使用 .reward-screen .reward-choice 与 data-action^="reward:"；升级/分支用 #overlay [data-action^="upgrade:"] / [data-action^="temper:"]；这些现有 selector 无需 CSS 新样式。
- 成就观察器挂在现有 #toast（role=status），只识别文案前缀“成就达成 ·”；E.UI.toast(text) 修改 toast 文本后，在 MutationObserver 回调触发一次解锁 cue。保持成就 toast 逐条排队。
- 卡牌仍沿用 .hand .card[data-card]、.resources .pile-btn、.ember-count、[data-entity] .portrait 与 [data-enemy] .intent。FX 创建并自带样式所有轨迹、锚环、触摸反馈、toast环、升级确认、胜负封印 DOM；CSS 无须新增选择器，ui.js 无须修改或新增 action。
- transientScale 只影响 FX 内 burst、sparkStream、rain 的粒子数量；full/balanced/economy 为0.9/0.65/0.45。ambient 粒子档位为1/0.45/0.12。若整合方保留质量档位枚举，应保留这两组独立预算；减少动态模式继续禁用位移与常驻循环。
- 不新增玩法字段/存档字段/FX type；不修改音频、CSS或UI文件。prefers-reduced-motion: reduce 关闭常驻与瞬态位移动画，触摸仅保留短时 outline，不访问振动 API。

## 最终状态
2026-12-17 · r6 续跑完成。帧预算、截图、构建、语法、测试、离线、旧档和减少动态验收均通过。本轮只更新本 lane 性能报告与状态文件。

FINAL: ready
