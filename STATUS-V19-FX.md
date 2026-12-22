# EMBER SPIRE v19 FX lane

状态：FINAL: ready · 基线 v18.0.0（release `61556c0`，本目录非 Git 仓库）

## 范围与所有权

- 本线只改 `js/fx.js`、`tools/v19-fx-*`、`STATUS-V19-FX.md`、`shots/v19-fx/**`、`reports/v19-fx*.json`。不改玩法数值、平衡、存档 schema、音频或 CSS。
- 目标：精修出牌/燃牌/脉冲/脉回/受击/格挡/中毒/灼烧/Boss 阶段反馈；让连锁/多段攻击的顺序、来源、累计伤害清楚；完整遵守 reduced-motion；复用粒子对象并保持串行 rAF p95 ≤17 ms。

## Checkpoints

- [x] 建立 v19 状态记录；基线为 v18.0.0。
- [x] 未改基线 before：667×375、844×390、1440×900、390×844，另含同页竖屏转回横屏。五张 PNG 均有效、尺寸/队列/外网/页面错误检查通过；几何审计发现 667×375 的第三段连击浮字遮住敌方意图牌 1,362 px²，已作为本轮定位修复目标记录。`reports/v19-fx-before-shots.json`、`reports/v19-fx-before-audit.json`；截图在 `shots/v19-fx/before/`。
- [x] FX 实现与静态/现有测试：浮字避让关键 HUD/意图/手牌并为上浮轨迹留边；短横屏控制放大幅度；reduced-motion 支持运行时切换与恢复、清理活动动画/粒子，静态连击保留 1.3 秒；短提示节点加入 24 项回收池。JS 语法、自检和 Node 测试 2/2 通过。after 证据确认 667×375 遮挡由 1,362 px² 降至 0，Boss 二相触发 1 次，连击累计 `8→16→45`，池命中 1 次。
- [x] after 七图程序化审计通过：667×375、844×390、1440×900、390×844、同页转回844×390、Boss阶段、reduced-motion。PNG尺寸/字节/hash/方差/熵、几何遮挡、溢出与队列检查均通过；零页面错误、外网请求与失败请求。`reports/v19-fx-after-shots.json`、`reports/v19-fx-after-audit.json`；路径在 `shots/v19-fx/after/`。
- [x] 单文件构建、离线请求/页面错误与旧档：bundle 5,119,866 B，253资源+21别名；folder/single/single reduced 离线三例零外网、零失败请求、零页面错误；v1、v2.1、v17、v18 地图/战斗档在 folder 与 single 完成16例迁移与续玩。证据：`reports/v19-fx-build.json`、`reports/v19-fx-offline.json`、`reports/v19-fx-compat.json`。
- [x] 空闲窗口串行帧预算测量已完成：串行覆盖 667×375、844×390、390×844、1440×900，13 个 idle/FX/chain/full-render 样本写入 `reports/v19-fx-frame-budget.json`；quiet gate 未通过且主机持续 contested（4 逻辑 CPU，测量期间 pressure10 约 20.07–84.55，最高 load1 6.86），如实保留每例 load/pressure 与原始 rAF；报告 `contested: true`、`pass: false`，帧 p95 仅作争用环境诊断，未宣称 ≤17 ms 通过。

## 合并钩子

- 保留 `E.fx.afterRender(run)` 的现有消费顺序及其与 UI 渲染帧的边界；渲染层继续负责调用时机。浮字保留 sequence/source/cumulative 元数据与 pointer-inert 行为。
- 特效节奏、层级、reduced-motion 降级与粒子复用均收敛在 `js/fx.js`；不要求 art/audio/depth lane 修改 CSS、声音或玩法数据。合并时以最终 UI/战斗 DOM 锚点复核特效安全区。
- 帧预算合并钩子：以 `reports/v19-fx-frame-budget.json` 的原始串行样本与 `contested` 判定为依据；本轮 quiet gate 未通过，`pass:false` 仅表示未取得可接受的空闲窗口，不得把争用主机 p95 当作性能回归结论。

## 证据

- before：`shots/v19-fx/before/`（667×375 上有意保留修复前 1,362 px² 遮挡证据）。
- after：`shots/v19-fx/after/`（七张通过审计）。
- 报告：`reports/v19-fx-before-shots.json`、`reports/v19-fx-before-audit.json`、`reports/v19-fx-after-shots.json`、`reports/v19-fx-after-audit.json`、`reports/v19-fx-build.json`、`reports/v19-fx-offline.json`、`reports/v19-fx-compat.json`、`reports/v19-fx-frame-budget.json`。
