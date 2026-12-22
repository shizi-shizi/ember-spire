# EMBER-SPIRE-V19-ART-R2

状态：FINAL: ready · v18 基线 18.0.0 · 61556c0 · 2026-12-22

## 范围与所有权

只在 v19-art lane 完成。本轮产品源改动限 `css/style.css`；验证工具在 `tools/v19-art*`，证据只写入 `reports/v19-art*.json` 与 `shots/v19-art/**`。未改玩法数值/平衡、存档 schema、音频、`js/fx.js`、主项目或其他 lane；未做 git 操作。新增资产为 0，沿用 manifest 中自制资产及其许可登记。

## Checkpoint

- [x] v18 before 基线保留 59 张：667×375（19）、844×390（20）、1440×900（19）、390×844 竖屏及旋转恢复（1）。PNG 尺寸/方差/熵和 DOM 几何审计通过；截图未打开或附加。见 `reports/v19-art-before-audit.json`。
- [x] 固定并逐项处理 9 个优先候选。手牌插画高度最低由 2 px 提升至 106 px（667）/214 px（1440），卡图满幅且保留规则文字；三敌 portrait 由约96×130 px 提至110×142 px，意图保持至少11 px并强化底色、字重和攻击/防御色差；地图路线区宽480.3→506.9 px（667）、936→964.8 px（1440）；商店卡宽143.5→158.5 px；结算主立绘框246.8×292.5→273.5×322.5 px；图鉴导航移入全宽两行标题栏并使目录跨栏，三个横屏无列表溢出。事件插画与叙事区保持并列大主体，1440×900 选项卡高76→84 px、字级16→17 px、说明12 px。战斗旧有10项 blur/screen 成本替换为静态 source-over 灯光与接触阴影，after 计数为0。9/9 修复通过，逐项差异在 `reports/v19-art-research-v6.json`。
- [x] 地图、事件、商店、奖励/胜败结算和图鉴在三种横屏布局通过边界、遮挡和溢出检查；Boss 第一幕与第二幕各有独立暖/冷拱形光场和地面环光，6种尺寸/幕次截图覆盖且无昂贵滤镜。
- [x] 卡面插画满幅、普通/稀有/传说金属色一致；人物与敌人使用统一暖侧光、低饱和后景、接触阴影及远/中/近层次。全屏颗粒/暗角沿用本地纹理。`ART-RESEARCH-v6` 对标清单 8/8 通过。
- [x] 低成本绘制检查通过：本轮战斗截面未发现活动的 blur/backdrop blur/screen blend；最终真实帧采样不降至低效果模式，仍满足 p95≤17 ms。
- [x] 最终语法、既有测试、引擎自检、构建、离线、旧档与旋转验证通过。242 个 JS 文件通过语法；既有测试通过；engine 102/102、cards 20/20、depth 51/51；folder/single 各解码334种卡面形态；v1–v18 地图及战斗旧档共76例迁移并继续操作，seed/RNG/map/phase/schema 保持，旋转锁定与恢复通过。错误、外网请求和失败请求均为0。完整记录 `reports/v19-art-validation-all.json`。

## 合并钩子

- 合并本线 `css/style.css` 的最终 art 规则；它继续使用现有 UI/表现层选择器，没有新增 JavaScript 接口、玩法依赖或存档字段。保留已有 `.scene-layer.far/.middle/.near`、`.combat-ambient`、`.battlefield`、`.card-art`、`.folio-nav` 等 DOM 钩子。
- 本轮 manifest 未改（274项：239 SVG、35 WebP，均有作者/许可及哈希）；没有外部资源依赖。bundle `shots/v19-art/ember-spire-single.html` 仅为 lane 验收产物，整合主线时从当前合并后的源重新构建。
- 其他 lane 无须为本轮修改接口；整合后复用本线截面截图、离线/旧档结果，并在最终合并 bundle 上复跑集成与帧预算门禁。

## 截图与验证证据

- Before：`shots/v19-art/before/`；最终 after：`shots/v19-art/after/`。after 59张、三横屏全覆盖、竖屏及恢复各1张；程序化像素/几何报告 `reports/v19-art-after-audit.json`。
- 最终单文件：`shots/v19-art/ember-spire-single.html`，5,119,426 bytes（低于5,300,000）；SHA-256 `8219283e24b8775089c5bde42744ae38afa3ae681e7ecdcc18a2dc48217e0db1`，构建见 `reports/v19-art-build.json`。
- 最终 13 例真实 rAF 串行采样含四种 idle 视口及三种横屏下 FX/chain/full-render；先通过空闲主机门控，全部 p95 为16.7–16.8 ms。结果 `reports/v19-art-performance.json`，与最终构建 SHA 对齐。
- 修复及研究核对：`reports/v19-art-research-v6.json`（9/9、8/8）；静态复验 `reports/v19-art-validation-static.json`；folder/single 集成、离线、存档和旋转 `reports/v19-art-validation-all.json`。截图仅供 supervisor 外部人工查看，本线没有打开/附加图片。

## 模型记录

实际模型：`jarvis gpt-6.1-sol max`；12zx token 401 过期、jarvis Astra 日配额耗尽，按用户指定降级链完成。
