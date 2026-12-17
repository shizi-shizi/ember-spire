# 《烬塔 EMBER SPIRE》v11 整合验收

FINAL: ready · 11.0.0 · 存档 schema 3 · v10 基线 `528c273`

[网页版](https://shizi-shizi.github.io/ember-spire/) · [单文件](versions/v11.html) · [更新说明](CHANGELOG.md) · [接口约定](INTERFACES.md)

本次整合合并 v11-art、v11-fx、v11-depth、v11-audio 四条 lane。整合过程与进度记录见 [`STATUS-V11-INTEGRATE.md`](../hidden_files/work/STATUS-V11-INTEGRATE.md)。验收报告见 [`reports/v11-depth-engine.json`](reports/v11-depth-engine.json)、[`reports/v11-depth-balance.json`](reports/v11-depth-balance.json)、[`reports/v11-depth-offline.json`](reports/v11-depth-offline.json)、[`reports/v11-integration-build.json`](reports/v11-integration-build.json) 与 [`reports/v11-integration-visual-review.json`](reports/v11-integration-visual-review.json)。

## 发布包与内容

- `versions/v11.html` 与 `dist/ember-spire-single.html` 逐字节一致：4,713,697 bytes，SHA-256 `f6a560fafa589f7fcfbe8788713a0854a296075e9d83870c1a883492c23afe74`。构建含208个唯一资源和21个兼容别名；图片字节保持原样。详见 [`reports/v11-integration-build.json`](reports/v11-integration-build.json)。
- 内容为131张牌、54件遗物、33个事件、31种敌人与3位角色，存档 schema 仍为3。新增三张回炼牌、回薪扣、未冷的炉印事件和搬灰窑卒；窑心铭把本回合燃牌、余烬转化和再次添薪串成可主动执行的循环。
- 美术更新第二幕战斗绘景和界面材质；特效与合成音频为格挡破碎、余烬转化、连击和Boss二相切换增加声音钩子。

## 验证、平衡与兼容

| 检查 | 结果 |
| --- | --- |
| 语法与测试 | `js/`、`tools/`、`tests/` 共122个 JS/CJS 文件通过 `node --check`；16个 Python 文件通过 `python3` 编译检查。`node --test tests/*.test.cjs` 的2项测试通过。 |
| 引擎、内容与资源 | 引擎自检70/70、卡牌11/11、深度规则28/28通过。内容计数为131/54/33/31/3，schema 3。资源测试验证229项哈希（194 SVG、35 WebP）、本地引用及28张立绘。详见 [`reports/v11-depth-engine.json`](reports/v11-depth-engine.json)。 |
| 固定种子模拟 | 1,200局获胜339局，通关率28.25%，超时0；落在25–45%目标内，角色胜率差11.5个百分点。所有仿真报告检查通过，无需调数值。结果代表报告中的贪心策略。详见 [`reports/v11-depth-balance.json`](reports/v11-depth-balance.json)。 |
| 离线与旧档 | v1、v2、v2.1、v3–v10共11种来源，在文件夹版和单文件版完成50个旧档迁移与继续游玩用例。深度、FX和音频离线验证均无页面错误、外网请求或失败请求。详见 [`reports/v11-integration-offline-legacy.json`](reports/v11-integration-offline-legacy.json)、[`reports/v11-depth-offline.json`](reports/v11-depth-offline.json)、[`reports/v11-fx-offline.json`](reports/v11-fx-offline.json) 与 [`reports/v11-audio-offline.json`](reports/v11-audio-offline.json)。 |
| 竖屏与横屏恢复 | 文件夹版在390×844显示旋转提示并暂停输入；恢复至844×390后提示消失、交互恢复。截图复核报告记录两种版本的状态。 |
| FX性能 | 合并版在headless Chromium串行测量的8种尺寸/状态下，`requestAnimationFrame` p95为16.7–16.8 ms，满足17 ms目标。早期 art lane 汇总报告仍标记总体验收失败，因为该轮的空白页对照p95为66.7 ms、字节一致的v10基线六项均未达17 ms；其报告判定该主机无法据此判断性能。功能检查通过，最终整合测量见 [`reports/v11-fx-performance.json`](reports/v11-fx-performance.json)，早期结果与原因见 [`reports/v11-art-verify-final.json`](reports/v11-art-verify-final.json)。 |

## 画面与音频

- v10 与 v11 对照截图覆盖667×375、844×390、1440×900、390×844及竖屏转回横屏后的844×390，共10张（每版四种视口加一张横屏恢复图）。已逐张查看；四种视口没有发现遮挡、溢出或裁切缺陷。截图位于忽略目录 `shots/v11-integrate/`，状态和哈希记录见 [`reports/v11-integration-visual-review.json`](reports/v11-integration-visual-review.json)。
- **音频仅做自动测量，无人试听。** 48 kHz双声道报告覆盖7个音乐场景、22个音效、4级命中和42组转场；音乐场景RMS跨度1.1849 dB，最大相邻转场变化1.812 dB。测量报告见 [`reports/v11-audio-levels.json`](reports/v11-audio-levels.json)，文件夹版/单文件版离线状态见 [`reports/v11-audio-offline.json`](reports/v11-audio-offline.json)。
