# 《烬塔 EMBER SPIRE》v9 整合验收

FINAL: ready · 9.0.0 · 存档 schema 3 · 基线 `606a106` · 2026-12-16

[网页版](https://shizi-shizi.github.io/ember-spire/) · [单文件](versions/v9.html) · [更新说明](CHANGELOG.md) · [接口约定](INTERFACES.md)

## 发布包与玩法

- 两幕塔主奖励后各可立一约。三项选择各有收益和代价，第二次立约决定最终守门人。接通六项遗物联动、战斗徽记、图鉴及战绩复盘。已有存档键保持不变。
- [正式构建](reports/v9-build.json) 为 5,875,132 字节。核对了 `dist/ember-spire-single.html`、`versions/v9.html` 和离线迁移测试独立构建的单文件，三者逐字节一致。SHA-256 为 `4aba06cb036a498e9e68f1a0c7cb1cc9c319cb93410f7b1e40d6f6f7beb53139`。
- JavaScript 语法、引擎及资源测试通过。清单共 229 项，含 194 个 SVG 和 35 个 WebP，打包后为 208 个唯一资源及 21 个别名。保留 v1 至 v8 快照、原入口和构建脚本。

## 规则、平衡与存档

| 检查 | 结果 |
| --- | --- |
| [深度规则](reports/v9-depth-engine.json) | 29/29 通过。复核报告输入哈希，沿用原结果。 |
| [固定种子模拟](reports/v9-depth-balance.json) | 1,200 局，403 胜，33.58%，0 超时。达到 25–45% 目标。仅反映脚本策略。 |
| [包与输入校验](reports/v9-depth-verification.json) | 源文件与输入哈希吻合。界面修正未改动模拟或规则测试输入，保留两份原报告。 |
| [离线兼容](reports/v9-depth-offline.json) | 文件夹、单文件各 61/61 自检通过。从 v1、v2、v2.1、v3 至 v8 共 9 个版本迁移 38/38 通过，含 v8 周挑战。两幕立约存档均能重载。 |
| [实际控件](reports/v9-controls.json) | 在 v8 通过触控开局、设置音量、静音和自动全屏，进入战斗。两种 v9 版本各自续玩第 2 回合，修改音量与静音，进入第 3 回合。重载后战斗和设置均保留。 |

两组离线测试均记录 0 外部请求、0 请求失败、0 页面异常。控件测试只通过界面操作，不写入测试存档。

## 画面与性能

- 已逐张检查 [7 张整合截图](reports/v9-integration-shots.json)。对照 v8 与 v9 的 667×375、844×390 横屏和 390×844 竖屏，并检查 v9 的 1440×900 桌面画面。战斗意图、血条、手牌和结束回合按钮可见，竖屏显示旋转提示。长牌文保留省略及详情查看。截图过程无外部请求、失败或页面异常。
- 另查出 667×375 立约第三项描述被页脚遮挡。已拓宽三选一事件栏、压缩留白并复查两幕截图。[文件夹](reports/v9-art-check-folder.json) 和 [单文件](reports/v9-art-check-single.json) 三个尺寸均通过，覆盖 31 个事件、69 个选项、114 项图鉴和 252 种基础及升级牌面。测试同时检查整张立约按钮的可见范围。
- 两幕战斗各用一张预合成背景保留远景与绘景，减少全屏图层重复合成。下表为 [最终整合测量](reports/v9-integrated-performance.json)，使用无头 Chromium 160、前台触控、DPR 1、声音开启。六项 rAF 帧间隔 p95 均达到 ≤17 ms。结果仅代表该测试环境，未在实体手机上测量。

| 视口 | 空闲 | 特效 | 全量重绘 |
| --- | ---: | ---: | ---: |
| 844×390 | 16.8 ms | 16.8 ms | 16.8 ms |
| 667×375 | 16.8 ms | 16.8 ms | 16.8 ms |

[战斗截图](docs/screenshots/v9-battle-844x390.webp) · [立约截图](docs/screenshots/v9-vow-667x375.webp) · 七张原图在本地 `shots/v9-integration/`，可通过 `node tools/v9-integration-shots.cjs` 重新生成。

## 音频

**仅做自动测量，无人试听。** [文件夹](reports/v9-audio-levels.json) 和 [正式单文件](reports/v9-audio-levels-single.json) 的 48 kHz 双声道测量覆盖 7 个场景、18 个音效和 42 次切换。场景 RMS 跨度 1.3214 dB，切换相邻窗口最大变化 1.6041 dB。[文件夹状态](reports/v9-audio-states.json) 与 [单文件状态](reports/v9-audio-states-single.json) 检查通过。未评价主观听感。

美术和音频分支的独立构建、早期帧率及图层对照报告保留供追溯。发布包大小、哈希及帧间隔以上述正式构建与最终整合报告为准。
