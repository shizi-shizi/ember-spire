# 《烬塔 EMBER SPIRE》v17 整合验收

状态：FINAL: ready · 17.0.0 · v16基线 af62eed / 16.0.0

[网页版](https://shizi-shizi.github.io/ember-spire/) · [单文件](versions/v17.html) · [更新说明](CHANGELOG.md) · [接口约定](INTERFACES.md)

## 发布内容

- 共161张牌、67件遗物、44个事件（含条件立约）、42种敌人与3位角色；存档 schema 保持3，兼容 v1–v16 旧档。资产 manifest 为274项，externalAssets=false。
- v17 新增内容、脉冲/回环战斗字段、场景材质、粒子反馈、音频场景与 cue 已整合；README、CHANGELOG、INTERFACES 已更新为 v17.0.0。
- `dist/ember-spire-single.html` 与 `versions/v17.html` 逐字节一致：5,110,031 bytes，SHA-256 `31854d52b6ccbe201a70cf19faa2da80b8b4d774a294dfd427c661dbe9a7949c`；构建含253个唯一资源与21个兼容别名，见[构建报告](reports/v17-integration-build.json)。

## 验证

- 236个 JS 文件语法检查、Python工具语法、现有测试、自检 98/98、卡牌 20/20、深度 47/47、manifest 274项全部通过，见[静态报告](reports/v17-integration-static.json)与[frozen regression](reports/v17-integration-depth-regression.json)。
- 固定种子平衡模拟 1,200 局：482 胜，40.17%，超时0；沿用已完成的[平衡报告](reports/v17-depth-balance.json)。
- folder 与 single 均通过离线浏览器/旧档迁移验收：v1、v2、v2.1、v3–v16共68项，无页面错误、外网请求或失败请求，见[浏览器/旧档报告](reports/v17-integration-browser-legacy.json)。
- folder 与 single 音频均为48 kHz双声道，11个场景、110组有向转场、42个 cue；场景 RMS 跨度1.5805 dB，最大1秒转场步进2.1816 dB，见[folder](reports/v17-integration-audio-folder.json)与[single](reports/v17-integration-audio-single.json)。
- 最终单文件截图共11张，覆盖667×375、844×390、1440×900及390×844竖屏，写入 `shots/v17-integration/integration/`。程序化 PNG 尺寸/字节/哈希/方差/熵及几何 outside、遮挡命中、横向溢出均通过；竖屏输入阻断与旋转恢复通过，未打开或附加截图，见[截图报告](reports/v17-integration-screenshot-audit.json)。

## 帧预算

最终单文件按 idle、effects、chain、full-render 串行采样；稳定样本的 rAF p95 为16.7–16.8 ms。完整13用例尝试中出现与 CPU PSI/load 竞争同步的66.6 ms与33.4 ms尖峰，测量期间 pressure10 达17.94/31.25及11.17；667×375复测四模式为16.7–16.8 ms但 pressure10仍4.12–5.23。因此按规则标记为 contested，不把竞争数据当作超标或通过结论，也未做无依据的效果削减优化。原始结果见[帧预算报告](reports/v17-integration-frame-budget.json)、[contested门控](reports/v17-integration-frame-budget-contested.json)、[复测](reports/v17-integration-frame-667-recheck.json)。

## 模型记录

整合 r1、r2、r3 实际均使用 `jarvis gpt-6.1-sol max`；12zx token 401 已过期，jarvis Astra 日配额已耗尽，按用户接力规则完成本次整合与发布。
