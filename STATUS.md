# 《烬塔 EMBER SPIRE》v12 整合验收

状态：FINAL: ready · 12.0.0 · 基线 c5b0ffe

[网页版](https://shizi-shizi.github.io/ember-spire/) · [单文件](versions/v12.html) · [更新说明](CHANGELOG.md) · [接口约定](INTERFACES.md)

四条 lane 已按文件逐项同步、检查合并钩子并留存来源报告；没有修改 lane 原件。整合 checkpoint：[/home/hatch/workspace/goals/goal/hidden_files/work/STATUS-V12-INTEGRATE.md](/home/hatch/workspace/goals/goal/hidden_files/work/STATUS-V12-INTEGRATE.md)。

## 内容与构建

- v12 有137张牌、56件遗物、35个事件、33种敌人与3位角色；存档 schema 为3。engine 78/78、cards 15/15、depth 32/32 通过。
- `versions/v12.html` 与 `dist/ember-spire-single.html` 逐字节相同：4,802,995 bytes，SHA-256 `6c7be52c066274dddfb62408426c8f5d3a0117a04c55e8a9ae4c8bb1903fb9ed`。构建含221个唯一资源、21个兼容别名，资产字节无损。报告：[build](reports/v12-integration-build.json)、[版本检查点](reports/v12-integration-version-build.json)。
- 固定种子贪心策略模拟1,200局，409胜，通关率34.08%，超时0；角色胜率差7.25个百分点，符合策略目标范围。结果代表报告中的策略，不等同于玩家总体胜率。详见[平衡报告](reports/v12-integration-balance.json)。
- 静态检查通过：144个 JS/CJS/MJS 语法文件、20个 Python AST 文件、`node --test tests/*.test.cjs` 2/2；manifest 242项、缺失0，哈希和嵌套本地引用通过。详见[静态报告](reports/v12-integration-static.json)。

## 离线与旧档

- 文件夹版与单文件版无外网验证通过：零外部请求、零页面错误、零失败请求。FX 在两尺寸、reduced-motion 开关下共8组；音频两版本设置持久化和 v1/v2 示例迁移通过。见[FX离线报告](reports/v12-integration-fx-offline.json)与[音频离线报告](reports/v12-integration-audio-offline.json)。
- v1、v2、v2.1、v3–v11共12种来源，文件夹版与单文件版共56个地图/战斗/周挑战存档迁移并继续用例通过；两个版本均完成76项引擎自检与完整通关。周挑战保留原种子和Boss词缀。详见[迁移报告](reports/v12-integration-legacy.json)。

## 截图与音频

- 对照图覆盖667×375、844×390、1440×900，以及390×844竖屏和转回844×390。已逐张查看 v11/v12 对照与竖屏恢复图：未见牌、敌人、状态、提示或按钮遮挡、裁切、溢出。竖屏引导让游戏 inert，Space 不推进回合；恢复横屏后相同战斗可继续。图像尺寸、哈希和布局范围复核见[视觉审查报告](reports/v12-integration-visual-review.json)，原图在忽略目录 `shots/v12-integrate/`。
- 音频自动测量为48 kHz双声道，覆盖10个场景、24个音效、4档命中和90组转场；没有人试听。详见[音频测量](reports/v12-audio-levels.json)。

## FX 帧预算与发布

- FX 帧预算已通过可归因空闲窗口的单 Chromium 串行复测：844×390 与 667×375 的 idle/fx/chain/render rAF p95 分别为16.8/16.8/16.8/16.8 ms与16.7/16.7/16.7/16.7 ms，全部≤17 ms；无页面错误、外部请求或失败请求。复测前后 load、CPU pressure 与进程竞争证据见[FX性能报告](reports/v12-integration-fx-performance.json)。844×390 的 wall-clock p95 诊断值为16.9、18.8、21.6、17.1 ms，保留用于解释调度抖动。
- Release commit `49625c1`（`Release EMBER SPIRE 12.0.0`）已推送到 `origin/main`。GitHub Pages `https://shizi-shizi.github.io/ember-spire/` 于 2026-12-17T17:59:05Z 返回 HTTP 200。
