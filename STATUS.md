# 《烬塔 EMBER SPIRE》v14 整合验收

状态：FINAL: ready · 14.0.0 · 基线 9ba3ec8 / 13.0.0

[网页版](https://shizi-shizi.github.io/ember-spire/) · [单文件](versions/v14.html) · [更新说明](CHANGELOG.md) · [接口约定](INTERFACES.md)

## 发布内容

- 内容总量为143张牌、60件遗物、38个事件、36种敌人与3位角色；存档 schema 保持3。资产 manifest 有265项。新增脉回里程碑和记录覆盖图鉴、当前及历史周记、结算与复盘；v1–v13存档可迁移并继续游玩。
- 增加两张燃烧/脉冲/回收顺序牌、燃痕签、回声缝页与回账灯吏；新增11张独立回环插画，完善地图路线、角色、牌面、商店、成就和结算表现。音频加入角色对位、精英/Boss层、环境声与进度/遗物提示。
- 单文件 `versions/v14.html` 与 `dist/ember-spire-single.html` 逐字节一致，为4,993,220 bytes，SHA-256 `9d24ab7b0eece0a41d8502dd6c87aae96e968196b42f225dadf99a3dadc4678b`。构建含244个唯一资源与21个兼容别名，图片嵌入保留原始字节。报告见[构建](reports/v14-integration-build.json)。

## 验证

- 184个 JS/CJS/MJS 语法检查与27个 Python AST 检查通过；`node --test tests/*.test.cjs` 为2/2通过；265项资产哈希、本地引用和注册检查通过。引擎84/84、卡牌19/19、深度34/34通过。详见[静态检查](reports/v14-integration-static.json)、[引擎](reports/v14-depth-engine.json)。
- 固定种子贪心模拟1,200局，407胜，通关率33.92%，超时0；三角色为32.75%、38.50%、30.50%，最大差8个百分点。结果只代表该策略。详见[平衡报告](reports/v14-depth-balance.json)。
- v1、v2旧档在文件夹版与单文件版迁移至schema 3并可继续；页面错误、失败请求、外网请求均为0。FX离线8场景通过。详见[音频离线报告](reports/v14-audio-offline.json)与[FX离线报告](reports/v14-fx-offline.json)。
- folder与single完整音频自动测量均通过：48 kHz、10场景、38 cue、90组转场；响度跨度1.5667 dB，最大1秒转场步进1.6133 dB，峰值/RMS/频谱/循环/压力断言通过，外网、失败请求和页面错误均为0。未做主观试听。详见[folder](reports/v14-audio-levels.json)与[single](reports/v14-audio-levels-single.json)。
- v13/v14配对检查65组，新增展示页12张。已人工逐张查看667×375、844×390、1440×900与390×844画面、before/after配对和竖屏恢复横屏图；未见控件遮挡、主体裁切或溢出。自动审计478个控件，外网、失败请求和浏览器错误均为0；竖屏操作 inert 与恢复同一战斗通过。详见[视觉审查](reports/v14-integration-art-audit.json)，截图位于忽略目录 `shots/`。

## 帧预算

目标为 Headless Chromium requestAnimationFrame 间隔 p95≤17 ms；墙钟 p95单独记录为诊断值。2026-12-18T03:48:53–03:52:19Z 的同一串行空闲窗口中，FX、art-base、art-pulse 均 exit 0 且 pass=true，三组 rAF p95 最大值均为16.8 ms；对应 wall p95 最大值分别为17.2、16.9、16.9 ms。各组启动/结束 host load1 分别为 FX 0.386→0.466、art-base 0.589→0.353、art-pulse 0.298→0.592；CPU pressure some.avg10 分别为1.63→1.24、0.98→0.83、0.37→0.48，均在空闲门控下采样。完整记录见[整合性能记录](reports/v14-integration-performance-host.json)、[FX帧报告](reports/v14-fx-performance.json)、[美术普通帧报告](reports/v14-art-performance.json)和[美术脉冲帧报告](reports/v14-art-performance-pulse.json)。

## 发布

内容、离线、视觉、音频、构建和三组空闲帧预算均已验收通过，发布状态已达到 `FINAL: ready · 14.0.0`。
