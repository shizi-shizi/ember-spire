# 《烬塔 EMBER SPIRE》v18 整合验收

状态：FINAL: ready · 18.0.0 · release commit 61556c0ddf01c5a9a0ba293b13b2ba4fc37afa6d · Pages HTTP 200

[网页版](https://shizi-shizi.github.io/ember-spire/) · [单文件](versions/v18.html) · [更新说明](CHANGELOG.md) · [接口约定](INTERFACES.md)

## 发布内容

- `E.VERSION=18.0.0`，save schema 保持3；167张牌、69件遗物、46个事件（43项图鉴事件、3项条件立约）、44种敌人、3位角色。新增六张角色牌、两件遗物、两个事件与两种敌人；V18发现进度加入「回潮六拍」里程碑。
- manifest 274项（239 SVG、35 WebP），`externalAssets=false`；单文件封装253个唯一资源与21个兼容别名。
- `dist/ember-spire-single.html` 与 `versions/v18.html` 逐字节一致：5,117,676 bytes，SHA-256 `ece249a49eff6132b0a9e41cbfbbc30dd3b1bab71244c9f84505bd826c923a3b`；见[构建报告](reports/v18-integration-build.json)与[bundle校验](reports/v18-integration-bundle.json)。

## 验证

- 完整源文件语法检查通过（236个JS族文件、46个Python文件）；既有Node测试2/2通过；engine自检102/102、cards 20/20、depth 51/51通过，见[语法](reports/v18-integration-syntax.json)、[整合harness语法](reports/v18-integration-harness-syntax.json)、[测试](reports/v18-integration-tests.json)、[自检](reports/v18-integration-selfchecks.json)与[资产](reports/v18-integration-assets.json)。
- 固定种子模拟1,200局：463胜（38.58%），超时0；保留与整合数值源文件一致的内容线[完整平衡报告](reports/v18-depth-balance.json)，未重复模拟。
- folder与single均通过667×375、844×390、1440×900固定视口离线交互、结算、保存与续玩；无页面错误、外网请求或失败请求。seed 6474249在两版本各回放两轮，均第二幕获胜、226步，phase/act/floor/steps一致，见[folder](reports/v18-integration-browser-folder-final-browser.json)与[single](reports/v18-integration-browser-single-final-browser.json)。
- v1、v2、v2.1、v3–v17共18个历史版本的真实地图/战斗档，在folder与single完成72例迁移及继续操作；390×844竖屏阻断、同页旋转恢复与刷新后续玩均通过，见[迁移](reports/v18-integration-compatibility-migration.json)与[旋转恢复](reports/v18-integration-compatibility-orientation.json)。
- folder与single音频均离线测得48 kHz双声道、11个场景、42个cue、110组有向转场；RMS跨度1.448 dB，最大转场步进2.1179 dB；无页面错误、外网或失败请求，见[folder](reports/v18-integration-audio-folder.json)与[single](reports/v18-integration-audio-single.json)。single测量对应最终bundle SHA-256。
- 程序化截图审计通过102张：folder/single在三种横屏视口的96张状态捕获，加6张竖屏/旋转截图；PNG尺寸、字节、哈希、方差/熵及裁切、文字裁切、遮挡命中、溢出检查均通过。未打开或附加截图。before路径：`shots/v17-integration/integration/`；修复前路径：`shots/v18-integration/initial/`；after路径：`shots/v18-integration/after/folder/`、`shots/v18-integration/after/single/`及`shots/v18-integration-{folder,single}-{portrait-block,actual-rotation,landscape-resume}.png`。逐图路径见[截图审计](reports/v18-integration-screenshot-audit.json)与[捕获索引](reports/v18-integration-presentation-after.json)。
- 最终验证驱动退出码0，全部功能验收通过，见[最终验证摘要](reports/v18-integration-final-verification.json)。

## 帧预算

最终单文件经连续三段空闲门控后串行采样，覆盖三种横屏的idle、FX、chain、full-render及390×844竖屏引导层idle，共13例。全部真实rAF p95为16.7–16.8 ms，最高16.8 ms，满足≤17 ms。样本期间CPU PSI pressure10为1.65–5.71，load由开始的1.40/2.86/2.82至结束的2.10/2.60/2.72；门控、各样本前后压力和原始时间戳均保留。此结论限于本次门控后串行实测，未削减效果。见[帧预算摘要](reports/v18-integration-frame-budget.json)与[原始采样](reports/v18-integration-frame-budget-attempt1.json)。

## 模型记录

整合实际模型：`jarvis gpt-6.1-sol max`；12zx token 401过期、jarvis Astra日配额耗尽，按用户接力规则完成本轮整合与发布。

## 发布记录

- Release commit：`61556c0ddf01c5a9a0ba293b13b2ba4fc37afa6d`（`Release EMBER SPIRE 18.0.0`），已推送至`origin/main`；部署核验记录随后作为独立文档提交。
- GitHub Pages于2026-12-22 10:04:05 UTC核验：首页与`js/core.js`均HTTP 200；线上`js/core.js` SHA-256与提交内v18源码一致。发布传播第4次检查完成。证据：[Pages发布核验](reports/v18-integration-pages-verification.json)。
