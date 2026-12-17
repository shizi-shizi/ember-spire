# 《烬塔 EMBER SPIRE》v10 整合验收

FINAL: ready · 10.0.0 · 存档 schema 3 · v9 基线 `269ace4`

[网页版](https://shizi-shizi.github.io/ember-spire/) · [单文件](versions/v10.html) · [更新说明](CHANGELOG.md) · [接口约定](INTERFACES.md)

本次整合按文件所有权合并四条 v10 lane。整合过程与冲突决定记录在 [`STATUS-V10-INTEGRATE.md`](../hidden_files/work/STATUS-V10-INTEGRATE.md)。完整汇总证据见 [`reports/v10-integration-verification.json`](reports/v10-integration-verification.json)。

## 发布包与内容

- 最终单文件为 4,719,022 bytes，SHA-256 为 `39730bedae3855c46b3324841c0f62f506c27a36224986fe7d4716503b5093b3`。`versions/v10.html` 与 `dist/ember-spire-single.html` 逐字节一致。打包含 208 个唯一资源与 21 个兼容别名，图片字节不变。构建记录见 [`reports/v10-integration-build.json`](reports/v10-integration-build.json)。
- 内容包括 128 张牌、53 件遗物、32 个事件、30 种敌人与 3 位角色。新增余烬转化牌、余烬回环、窑心账页和守炉监使用既有存档 schema 与图鉴通道。
- 美术合并包含 28 张角色与敌人 WebP、108 张卡牌 SVG、双幕战斗绘景、CSS 与内嵌美术清单。特效保留原事件接口和 DOM 钩子。音频通过 Web Audio 合成，加入音乐场景、四级命中和减少动态范围设置。

## 规则、平衡与兼容

| 检查 | 结果 |
| --- | --- |
| JavaScript 与 Python 语法 | `js/` 和 `tools/` 中 83 个 JS/CJS 文件、`tests/` 中 29 个 JS/CJS 文件及构建与美术 Python 工具通过。汇总见 [`reports/v10-integration-verification.json`](reports/v10-integration-verification.json)。 |
| 引擎与美术资源 | 引擎自检 68/68 通过。资源测试校验 229 项哈希、194 个 SVG、35 个 WebP 和本地引用。见 [`reports/v10-integration-engine-test.json`](reports/v10-integration-engine-test.json)、[`reports/v10-integration-assets-test.json`](reports/v10-integration-assets-test.json)。 |
| 深度规则 | 68/68 通过。复核余烬转化、每回合返烬、窑心账页和守炉监循环，数量为 128/53/32/30。见 [`reports/v10-depth-engine.json`](reports/v10-depth-engine.json)。 |
| 固定种子模拟 | 1,200 局中获胜 373 局，通关率 31.08%，零超时。见 [`reports/v10-depth-balance.json`](reports/v10-depth-balance.json)。结果代表报告内的贪心策略。 |
| 旧档与离线 | v1 至 v9 共 10 种来源，包含 v2.1。文件夹版与单文件版共 44 个迁移用例通过，外部请求、失败请求与页面错误均为零。存档可继续游玩。见 [`reports/v10-depth-offline.json`](reports/v10-depth-offline.json)。 |
| 设置、场景与旋转 | 文件夹版和 v10 单文件均验证场景切换、命中档位、减少动态范围持久化，以及竖屏提示和横屏恢复。见 [`reports/v10-integration-browser.json`](reports/v10-integration-browser.json)。 |

## 画面与性能

- 以种子 909090 对照 v9 与整合 v10，分别生成 34 张截图。覆盖 667×375、844×390、390×844 和 1440×900。已查看四个尺寸的前后战斗画面和减少动态范围设置页，没有发现待修视觉缺陷。截图、复核记录和报告位于 [`shots/v10-art/`](shots/v10-art/) 与 [`reports/v10-integration-visual-review.json`](reports/v10-integration-visual-review.json)。竖屏提示和横屏恢复均通过。
- 最终整合帧间隔的 `requestAnimationFrame` p95 在 667×375 与 844×390 的空闲、特效和全量重绘下均为 16.7–16.8 ms，达到 ≤17 ms 目标。该结果来自 Chromium 测试环境，并非实体手机测量。详见 [`reports/v10-fx-performance.json`](reports/v10-fx-performance.json)。
- FX 浏览器流程覆盖桌面、横屏手机、紧凑横屏、双幕通关、读档续玩与本地回退。FX 与音频离线报告均未记录外部请求。详见 [`reports/v10-fx-browser.json`](reports/v10-fx-browser.json)、[`reports/v10-fx-offline.json`](reports/v10-fx-offline.json) 和 [`reports/v10-audio-offline.json`](reports/v10-audio-offline.json)。

## 音频

**仅做自动测量，无人试听。** 48 kHz 双声道报告覆盖 7 个音乐场景、18 个音效、4 级命中与 42 组转场。场景 RMS 跨度为 1.3214 dB，转场最大相邻 1 秒窗变化为 1.6041 dB。文件夹版与 v10 单文件的状态、持久化和离线检查通过。数据来自 [`reports/v10-audio-levels.json`](reports/v10-audio-levels.json)、[`reports/v10-audio-states.json`](reports/v10-audio-states.json)、[`reports/v10-audio-levels-single.json`](reports/v10-audio-levels-single.json) 与 [`reports/v10-audio-states-single.json`](reports/v10-audio-states-single.json)。

## 整合记录

- `INTERFACES.md` 保留 art lane 的 v10 追加内容，并补全 FX、depth、audio 的合并接口。`index.html`、`build.py` 与 `tests/` 在四条 lane 中均与主项目字节一致，因此保持原样。
- FX 浏览器脚本初次使用了 v9 平衡报告中的胜利种子，该局在 v10 内容下会失败。整合时改为从 v10 平衡报告选择胜利种子，完整双幕流程随后通过。脚本和最终报告均已更新。
- 音频音色未为新玩法额外注册。新机制沿用现有状态、燃牌和余烬音效，符合 depth lane 的接口说明。
