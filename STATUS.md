# 《烬塔 EMBER SPIRE》v7 整合验收

FINAL: ready

产品 **7.0.0 / v7**，验收日期 **2026-12-16**。初始独立确认主仓库为干净的 v6 `7aeafec`，随后按所有权整合已完成的 art、depth、perf 三线。没有 commit/push；v1、v2、v2.1、v3、v4、v5、v6 七个历史检查点均与该提交逐字节一致。

交付为 [文件夹入口](index.html)、[离线单文件](dist/ember-spire-single.html) 和 [v7 检查点](versions/v7.html)。后两者逐字节相同，均为 **5,696,120 bytes**，SHA-256：`61938fb6213fe7d40e7415a151d25f6289655b976564787c93e4b840f59a89b5`。最终重建仍产生同一哈希。README、CHANGELOG、INTERFACES 已同步为 v7。

逐文件来源、lane/基线/最终哈希与历史保护见 [合并审计](reports/v7-merge-audit.json)；全部最终门禁见 [验收汇总](reports/v7-validation.json)。

| 所有权 | 合并内容与接线 |
| --- | --- |
| art | assets/**、css/style.css、入口资产引用、美术工具；108 张原创卡图、分幕建筑/节点场景、节点图标和界面样式。215 项素材保留 art lane 原字节。 |
| depth | js/data/**、cards/combat/enemies/events/relics/map/core/storage/ui/ai 与 v7-depth 测试；烈燃/回燃、燃牌/回收联动、三种精英变化、构筑复盘、种子重玩和全屏修复。 |
| perf | js/fx.js、原样 js/audio.js、build.py、性能工具与测试；环境装饰按持续帧率分档，瞬态关键帧与 v6 一致，临时 FX 上限 96，reduced-motion 无常驻环境/质量循环。 |

当前 114 卡、43 遗物、3 角色、25 敌人、24 事件、25 成就、88 项图鉴。产品 VERSION、发布 manifest 与 artRevision 为 7.0.0，存档 schema 保持 2；素材条目和历版文档中的版本保留其来源记录。只同步 lane 所有权文件及作为来源记录的报告，未复制 lane 截图、STATUS、临时环境或其 dist/versions 产物；最终截图均来自本仓库合并版。

`nodeScreen()` 主元素每次重绘均输出 `data-act=String(run.act)`，商店、事件、歇脚、遗珍在两幕及重复渲染后使用正确幕景。`data-card-id` 驱动稳定卡图映射；114 张牌的基础/升级共 **228 种形态**均已解码检查。整合时发现 art 隐藏旧 `<img>` 会使六张 depth 新牌失去背景，已按其声明的旧 SVG 补齐映射，并同步美术生成工具。成就补上 `.is-locked` / `data-locked`，保留菱形锁定标记及可读透明度。

| 验收 | 结果与证据 |
| --- | --- |
| 语法/差异 | 63 个 JS/CJS 逐一 `node --check`，Python 构建/审计语法与 `git diff --check` 通过。[syntax](reports/v7-syntax.json) |
| 引擎/规则/素材 | 39 引擎自检、215 素材哈希、10 组 depth 整合加 14 组继承规则、11 组卡牌、9 组世界、5 组 AI、8 组 FX 预算/不变性检查。[unit](reports/v7-unit-validation.json) |
| 完整浏览器流程 | 文件夹和实际 dist 单文件各在 1440×900、844×390、667×375 验证，各 73 张截图；教程、完整五张手牌、奖励、商店、双幕胜利、Boss 二相、失败重开、音画、设置及原生回退。[folder](reports/v7-folder-acceptance.json) / [single](reports/v7-single-acceptance.json) |
| 新机制 UI | 两版各 19 项检查、11 张截图；分支选择、回燃支出/回收/每回合限次、精英预告与战斗、复盘、历史、重玩入口。[folder](reports/v7-depth-browser.json) / [single](reports/v7-depth-browser-single.json) |
| 合并挂点/前后对照 | 32 张截图；菜单/地图/战斗/商店 v6→v7 同场景对照，两幕四类节点及重绘、228 种卡牌形态、锁定成就通过。[hooks](reports/v7-merge-hooks.json) |
| 真实旧档 | 从不可变 v1–v6 页面实际产生地图/战斗存档；两版共 24 次迁移及继续操作、14 个坏档案例。种子/RNG 保持，旧移除区不补发回收，新燃牌可回收。[legacy](reports/v7-depth-legacy.json) |
| file:// 离线 | 单文件 default/native/reduced 三模式，实际 UI 攻击、燃牌、结束回合、重载恢复；28 张立绘均解码。[smoke](reports/v7-perf-smoke.json) |
| 无损打包 | 源码及 194 个唯一资源精确还原，156 个 stored/fixed/dynamic DEFLATE 夹具通过。[integrity](reports/v7-perf-package-integrity.json) |
| 像素证明 | 同源码 unpacked/packed，在两种手机横屏测菜单、战斗、斩击、燃牌、绝式、死亡，12 组全部逐像素相同，平均/最大通道误差均 0；禁用 DecompressionStream 仍通过。[proof](reports/v7-perf-package-proof.json) |
| 性能采样 | 两尺寸、两版、四场景、每例三次，共 16 例/48 次，前后控制页与全部帧间隔保留，输入哈希不变。[performance](reports/v7-performance.json) |

上述最终浏览器报告均为 **0 页面错误、0 外部请求、0 失败资源**；含 Blob 统计的报告也为 0 中断。运行无需服务端。命令及退出状态见 [browser-validation](reports/v7-browser-validation.json)。

最高优先级的 BUG-fullscreen.md 五项全部满足：[fullscreen](reports/v7-depth-fullscreen.json) 共 **27 + 26 = 53 项**。每次可信触摸/click 在未全屏时重试，拒绝或同步异常后仍可重试，成功后停止；设置开关即时进入/退出；顶栏 ⛶ 可手动切换且标签跟随实际状态；进入后尝试 landscape 锁定，拒绝静默；移动视口覆盖真实 API 和模拟拒绝路径。手动退出的控件手势不会立即反弹。按钮证据：[文件夹](shots/v7-depth/folder-fullscreen-button-mobile.png)、[单文件](shots/v7-depth/single-fullscreen-button-mobile.png)。

竖屏 390×844 显示「请横屏游玩」，app/overlay inert，指针、键盘和结束回合暂停，恢复横屏后可继续。[旋转引导](shots/v7-single-rotate-844x390.png)。

合并版已重跑固定种子贪心模拟 **1,200 局，439 胜，36.58%**，满足整体 25–45% 目标；0 超时，前三层生存率 100%，平均 49.42 回合、11.32 场战斗。普通难度/无局外数值加成，种子 `(i*7919+12345) >>> 0`。[完整记录及交叉分布](reports/v7-balance.json)，[depth 报告](reports/v7-depth-balance.json)。

| 构筑/角色 | 胜局 / 总局 | 通关率 |
| --- | ---: | ---: |
| 焚忆 ember | 124 / 402 | 30.85% |
| 幽毒 poison | 172 / 399 | 43.11% |
| 铁誓 guard | 143 / 399 | 35.84% |
| 沈烬 warden | 115 / 400 | 28.75% |
| 苏蘅 herbalist | 168 / 400 | 42.00% |
| 阿烛 lamplighter | 156 / 400 | 39.00% |

角色×构筑仍有差异：沈烬/焚忆 19.40%、阿烛/幽毒 45.86%。25–45% 门禁针对整体，本次保留 depth 已通过的数值。这是固定贪心策略结果，不能等同于真人胜率；估计 16.4 分钟也不代表真人计时。

构建器无损 DEFLATE/base85 储存源码，215 条资源路径共享 194 个唯一资源与 21 个兼容别名；CSS/resolver 共用 Blob，消除卡图双嵌入。没有重新编码、缩放或重画资源。整合仅额外清理打包 HTML 外壳五个空白字节，处理在填入 payload 前。

| 单文件基线 | bytes |
| --- | ---: |
| 不可变 v6 | 6,302,637 |
| art lane 独立产物 | 7,389,972 |
| perf lane 独立产物 | 5,160,584 |
| 同源码合并版 unpacked | 7,425,176 |
| **最终合并版 packed** | **5,696,120** |

最终比 v6 少 **606,517 bytes（9.62%）**，比 art 独立产物少 1,693,852 bytes。合并版包含新增美术与规则，未沿用 perf 单线的 18.12% 缩减数字。[build](reports/v7-build.json)，[打包像素对照](shots/v7-perf/package/comparison.png)。

性能在同一 4 CPU 共享 VM 的 Chromium headless 软件渲染中顺序测量，两尺寸分批，均为同一 harness、6.5 秒预热、2 秒采样、每例三次。每次游戏采样前后各有控制页，无并发截图或模拟任务。FPS 是三次原始中位数；归一比是每次先用其前后控制页归一，再计算配对 v7/v6 比值的中位数，因此不等于两个 FPS 直接相除。

| 尺寸 | 场景 | v6 FPS | v7 FPS | 配对归一 v7/v6 |
| --- | --- | ---: | ---: | ---: |
| 844×390 | 静置 | 40.167 | 59.509 | 1.044 |
| 844×390 | 受击 | 11.614 | 13.885 | 1.215 |
| 844×390 | 燃牌 | 16.000 | 20.500 | 1.501 |
| 844×390 | Boss | 18.348 | 18.349 | 1.003 |
| 667×375 | 静置 | 30.249 | 32.500 | 1.056 |
| 667×375 | 受击 | 15.484 | 20.000 | 1.310 |
| 667×375 | 燃牌 | 6.667 | 14.877 | 1.338 |
| 667×375 | Boss | 6.942 | 13.500 | 1.863 |

控制页约 30–60 FPS 波动，特效瞬间仍有较慢帧。归一只能帮助观察调度漂移，不能抵消 GPU 负载差异或证明实机提速。性能 PASS 表示测量完整且无运行错误，本交付不声称手机稳定 60 FPS。原始帧间隔、首 800ms 窗口、控制漂移、解码/任务时间及哈希保留在 reports/v7-performance-*.json。

主整合代理已亲自打开检查三种横屏尺寸的全手牌、菜单、地图、商店、新机制、全屏按钮、竖屏引导与打包对照。[视觉复核](reports/v7-visual-review.json) 列出查看记录；[v6→v7 总对照](shots/v7-merge/v6-v7-comparison.png)、[844 对照](shots/v7-compare-844x390.png)、[667 对照](shots/v7-compare-667x375.png)、[桌面 Boss](shots/v7-folder-boss-act2-desktop.png)、[新机制拼图](shots/v7-depth-review.png)、[竖屏/紧凑拼图](shots/v7-compact-review.png) 可复核。v7 矢量采用版刻/剪纸表达，保留 v6 原立绘字节、接地阴影和色调。

失败采样透明保留：首次旋转断言早于 orientation 事件，已改为等待实际引导/inert 状态；第二次在图片解码后读取绝式字幕，错过其 1060ms 生命周期，已改为生成时断言。完整单文件流程随后重跑全部通过。长编排曾收到 SIGTERM（143），已保留中断记录并逐项完成剩余验证。原记录为 v7-single-acceptance-before-wait.json、v7-single-acceptance-before-banner.json 和 v7-merge-hooks-interrupted.json；最终结论使用对应成功报告。

当前无交付阻塞。所有改动留在主工作区供监督者审阅与提交；本轮未 commit/push。
