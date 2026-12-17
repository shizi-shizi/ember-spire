# 《烬塔 EMBER SPIRE》v13 整合验收

状态：FINAL: ready · 13.0.0 · 基线 d7e715b / v12.0.0

[网页版](https://shizi-shizi.github.io/ember-spire/) · [单文件](versions/v13.html) · [更新说明](CHANGELOG.md) · [接口约定](INTERFACES.md)

## 发布内容

- 内容总量为141张牌、59件遗物、37个事件、35种敌人与3位角色。存档 schema 保持3。资产 manifest 为254项，artRevision 为 `13.0.0-art-r2`。12件新增美术资产均保留源文件字节与哈希。
- 余烬脉冲与回环路线新增4张牌、3件遗物、2个事件、2种敌人，并把脉环闭环和回炼进度接入图鉴、成就及周挑战记录。
- 单文件 `versions/v13.html` 与 `dist/ember-spire-single.html` 逐字节一致，为4,912,759 bytes，SHA-256 `f8d26906b369db217c858b3111a14826cab966eae9b0d35d6b9f6d2dc183f213`。构建含233个唯一资源与21个兼容别名，图片资源无损。报告见 [构建](reports/v13-integration-build.json)。

## 验证

- 162个 JS/CJS/MJS 文件语法通过，24个 Python AST 检查通过。引擎82/82、卡牌17/17、深度34/34通过。`node --test tests/*.test.cjs` 为2/2通过，254项资产哈希与本地引用通过。报告见 [引擎](reports/v13-depth-engine.json)、[静态检查](reports/v13-art-static.json)。
- 固定种子贪心模拟1,200局，374胜，通关率31.17%，超时0。三角色通关率为29.50%、32.75%、31.25%，最大差3.25个百分点。结果只代表该策略。详见[平衡报告](reports/v13-depth-balance.json)。
- v1、v2、v2.1、v3–v12共13个来源，在文件夹版与单文件版完成62个地图、战斗和周挑战迁移与继续用例。页面错误、失败请求、外网请求均为0。详见[迁移及离线报告](reports/v13-depth-offline.json)、[FX离线报告](reports/v13-fx-offline.json)与[音频离线报告](reports/v13-audio-offline.json)。
- v12/v13配对检查59组，另有6个新增展示页。人工逐张查看667×375、844×390、1440×900与390×844截图。竖屏显示横屏引导，游戏容器 inert，按空格不推进；旋转后恢复同一战斗。最终自动检查307个控件，越界、命中遮挡和容器横向溢出均为0。v12基线烬市在667×375有1个按钮越界，v13相同场景已修复。报告见[视觉审查](reports/v13-art-audit.json)，对照截图位于忽略目录 `shots/v13-art/`。

## 帧预算

下表为 Headless Chromium requestAnimationFrame p95，单位 ms。FX普通战斗及美术普通战斗和脉冲内容均在低负载窗口串行复测。各组 rAF 与墙钟 p95 均不超过17 ms。

| 测试 | 尺寸 | Idle | FX | 连击 | 重绘 |
| --- | --- | ---: | ---: | ---: | ---: |
| FX | 844×390 | 16.7 | 16.8 | 16.7 | 16.7 |
| FX | 667×375 | 16.7 | 16.7 | 16.7 | 16.7 |
| 美术普通战斗 | 844×390 | 16.7 | 16.7 | 16.7 | 16.7 |
| 美术普通战斗 | 667×375 | 16.8 | 16.8 | 16.7 | 16.7 |
| 美术脉冲内容 | 844×390 | 16.7 | 16.8 | 16.7 | 16.7 |
| 美术脉冲内容 | 667×375 | 16.7 | 16.7 | 16.8 | 16.7 |

FX复测的 host load average 起始为0.09/0.50/0.59，结束为0.46/0.54/0.60，CPU pressure some.avg10 为0.00和0.28。美术普通战斗与脉冲内容由 runner 等待3个连续空闲样本后启动，无其他 Chromium 进程，启动时 busy core 分别为0.24与0.14，pressure avg10 分别为0.00与0.29。复测前后 load 与 pressure 见[FX帧报告](reports/v13-fx-performance.json)、[美术帧报告](reports/v13-art-performance.json)、[脉冲内容帧报告](reports/v13-art-performance-pulse.json)及[空闲窗口记录](reports/v13-art-performance-host.json)。早先竞争时段数据保存在 `reports/v13-art-performance-*.json`，不作为达标结论。

## 音频与发布

音频为本地 Web Audio 合成，无音频网络请求。自动测量覆盖48 kHz双声道、10个场景、90组转场和新增 cues，未进行主观试听。详见[音频报告](reports/v13-audio-levels.json)。

Release commit `a98d711be9890cee911390186e1ef5a9e9aafec4`（`Release EMBER SPIRE 13.0.0`）已推送至 `origin/main`。Pages 根地址与 v13 单文件地址均于2026-12-17T22:55:47Z返回 HTTP 200。
