# EMBER-SPIRE-V15-ART-r27

状态：FINAL: ready · v14 f52dd4e / 14.0.0 基线

## 范围
只改当前 v15-art lane。所有权：assets/、css/、必要的 UI 表现钩子、独立 tools/v15-art*、reports/v15-art*、shots/v15-art/**。规则、数值、存档 schema、音频与 js/fx.js 不改。

## Checkpoint
- [x] 已读取 `STATUS-V15-ART.md`、`../../PROMPT-v15-art-r1.txt` 与 `../../ART-RESEARCH-v6.md`，沿用基线 `reports/v15-art-baseline.json`。
- [x] 四尺寸 before/after 已落盘并逐张复核：50 组，667x375=16、844x390=17、390x844=1、1440x900=16；`reports/v15-art-r7-visual-review.json` `pass=true`。
- [x] 15 张叙事截图逐张复核通过；114 个事件状态、702 个控件审计通过，最大水平溢出为 0。
- [x] r7 发现的 667x375 `hand`/`trio` 意图标签碰撞已修复为窄横屏 `left:65%`，after 无 clipping、occlusion、overflow 或 sticker-like mismatch。
- [x] JS 语法、现有测试、folder/single 自检、离线 0 外网、旧档可读、竖屏阻断与旋转恢复均引用正式报告通过。
- [x] `build.py` 单文件已生成并核对 hash；包体相对 v14 基线仅增加 73,785B（约 1.478%）。
- [x] 新资产 manifest、hash、来源与许可登记齐全，273 项资产、无外部资产。
- [!] 空闲窗口串行 rAF p95：已按正式脚本等待 600 秒；宿主始终被其他 lane 的 `node tools/sim.js` 占用，未获得合格空闲窗口，确切错误已记录，未把竞争数据宣称为通过。

## 改动
1. 战斗纵深与角色接地：石岸/拱龛 SVG、桌面主体放大、两敌阵列占地调整、接触影与同源雾层。
2. Boss 氛围：两幕祭坛拱龛、炉光/冷月静态焦点与外缘暗角。
3. 手牌/HUD：桌面手牌 219px、高对比等宽数字、能量金属盘、HP 深底描边、普通/稀有/传奇三种金属边框。
4. 地图、幕间、事件：原创渡口远塔、祭台/仪式场景、纸页式选项编号与统一色板。
5. 收尾修正：窄横屏普通敌人意图标签定位，避免右侧相邻敌人命中框遮挡。

## 合并钩子
- 沿用现有 DOM、`data-act`、`data-entity`、`data-card-id` 与 FX 接口。
- 表现层改动集中在 `css/style.css`、`js/ui.js` 与 `assets/manifest.json`；不改规则数值、存档 schema、音频逻辑、`js/fx.js`。
- 新增资产均为程序化原创 SVG/WebP；来源/hash 见 `assets/manifest.json`、`reports/v15-art-source-check.json`、`reports/v15-art-object-sources.json`。
- 主版本号与最终版本检查点由整合线生成；本 lane 不覆写 `versions/v14.html`。

## 资产、包体与截图
- manifest：273 项，`externalAssets=false`，新增资产 54,809B，所有 `registeredHashMatches=true`，`objectsReproducible=true`。
- 单文件：`shots/v15-art/ember-spire-single.html`，5,067,005B，SHA-256 `0ec4a59c6811aa2aab239be95879fa3808e13c0c5a227b873b3db03025ef4ae7`；v14 基线 4,993,220B，增加 73,785B（1.478%）。
- before/after：`shots/v15-art/before/`、`shots/v15-art/after/`；四尺寸总览：`shots/v15-art/after-667.jpg`、`after-844.jpg`、`after-390.jpg`、`after-1440.jpg`。
- 叙事截图：`shots/v15-art/narrative-final/`。

## 验证结论
- 正式汇总：`reports/v15-art-r27-closeout.json`。
- 视觉：`reports/v15-art-r7-visual-review.json`，50/50 pair pass、15/15 narrative pass。
- 语法/测试/离线/旧档：`reports/v15-art-validation-all.json`，189 个 JS/工具文件语法通过；现有 `tests/assets.test.cjs` 与 `tests/engine.test.cjs` 通过；engine 84/84、cards 19/19、depth 34/34；folder 与 single 自检通过；60 个 legacy case 全部 valid；external=0、failed=0。
- 竖屏旋转：`reports/v15-art-after-390.json`，`portraitBlocked=true`、`rotation=true`、`resume=true`。
- 性能：`reports/v15-art-performance-host.json` 已正式记录 200 次采样和 `No uncontested host window in 600 seconds`；`reports/v15-art-performance-background.json` 已标记旧后台尝试 terminated。rAF base/pulse/boss 报告因无空闲窗口未生成。

## 模型记录
- r27 实际调度模型：`jarvis gpt-6-astra ultra`。
- 继承的 r7 视觉报告生成模型：`jarvis gpt-6.1-sol max`；12zx 403、jarvis gpt-6.3astra 暂停供应，按降级链继续。
