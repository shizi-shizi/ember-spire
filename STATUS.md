# 《烬塔 EMBER SPIRE》v19 整合验收

状态：**FINAL: blocked** · 19.0.0 · 发布包、玩法、离线、旧档、视觉和音频验收已通过；最终单文件帧预算采样受主机争用，不能标记 ready。

[网页版](https://shizi-shizi.github.io/ember-spire/) · [单文件](versions/v19.html) · [更新说明](CHANGELOG.md) · [接口约定](INTERFACES.md)

## 发布内容

- `E.VERSION=19.0.0`、save schema 3；173张牌、71件遗物、48个事件（45项图鉴事件、3项条件立约）、46种敌人、3位角色。固定种子平衡模拟1,200局，523胜（43.58%），超时0；见[平衡报告](reports/v19-depth-balance.json)。
- 四条 lane 已并入主线：美术、特效、内容、音频。接口和顺序钩子见下文及[接口契约](INTERFACES.md)。
- `dist/ember-spire-single.html` 与 `versions/v19.html` 逐字节一致：5,126,616 bytes，SHA-256 `5cf484bf47dba7d5d18872b35bdae28cbb6ea993ccafe5755070ce899b6d676e`。见[构建](reports/v19-integration-build.json)和[bundle 比对](reports/v19-integration-bundle.json)。

## 验收证据

- 源语法：261个 JS、55个 Python 文件通过；engine 108/108、cards 20/20、depth 57/57。见[语法](reports/v19-integration-syntax.json)与[自检](reports/v19-integration-selfchecks.json)。
- folder `index.html` 和 single `dist/ember-spire-single.html` 均在667×375、844×390、1440×900离线通过真实交互：选牌攻击、燃牌、结束回合、设置保存、刷新后续玩。6个目标/视口组合共24张交互截图；无页面错误、外网请求或失败请求。见[最终交互报告](reports/v19-integration-final.json)。
- 截图审计36张：旧版 v18 before、v19 after、folder/single最终交互和两种包各自的竖屏/旋转截图；核对 PNG 尺寸、文件字节与哈希、像素方差/熵、DOM边界、控件命中、祖先裁切、意图文字、溢出和路径配对，0问题。见[截图审计](reports/v19-integration-screenshot-audit.json)。路径：`shots/v19-integration/before/`、`after/`、`final/folder/`、`final/single/`、`orientation/`。
- v1、v2、v2.1、v3–v18共19个历史版本，各以地图档和战斗档在folder与single迁移后续玩，共76例，schema 3、seed/RNG 保留。旧迁移报告的 single 目标是 `versions/v19.html`；其文件哈希与发布的 `dist/ember-spire-single.html` 完全一致。见[迁移证据索引](reports/v19-integration-migration.json)及[原始迁移报告](reports/v19-depth-compatibility-integration.json)。
- 390×844竖屏时旋转阻断层覆盖视口、应用不可交互；同页转为844×390后解锁并继续操作，刷新续玩通过。folder/single各有独立截图和状态记录；见[旋转恢复](reports/v19-integration-orientation.json)。
- folder与single音频均离线测得11场景、110组有向转场、42个cue；RMS跨度0.3913 dB，最大转场步进1.7602 dB，无外网、失败请求或页面错误。见[folder](reports/v19-integration-audio-folder.json)和[single](reports/v19-integration-audio-single.json)。
- 最终集成包帧预算：13项串行样本已采集；起始 quiet gate 通过后主机 CPU PSI avg10 升至11.85–20.79，部分 p95 达33.3–50 ms。报告明确 `contested:true`、`pass:false`；不把争用结果判成性能通过或确定回归。当前无法达到“全部验收通过”，故状态保持 **blocked**。见[帧预算摘要](reports/v19-integration-frame-budget.json)和[原始样本](reports/v19-integration-frame-budget-attempt1.json)。

整合验证脚本与lane证据索引：`tools/v19-integration-*.cjs`、`tools/v19-integration-screenshot-audit.py`、[`STATUS-V19-ART.md`](STATUS-V19-ART.md)、[`STATUS-V19-FX.md`](STATUS-V19-FX.md)、[`STATUS-V19-DEPTH.md`](STATUS-V19-DEPTH.md)、[`STATUS-V19-AUDIO.md`](STATUS-V19-AUDIO.md)。本次整合/钩子应用/发布检查点另见工作区父目录 `../STATUS-V19-INTEGRATE.md`。

## 跨线钩子

- 内容线沿用 `E.codexProgress()`、`E.depthProgress(meta)` 与 schema 3 缺省迁移；新牌、遗物、事件、敌人只通过既有内容注册表与战斗接口接入。
- 特效继续由 `E.fx.afterRender(run)` 在规则结算及 UI 重绘后消费既有 `run.battle.fx` 队列；无新增 FX 类型或 DOM 选择器。
- 音频继续使用 `E.audio.scene/sfx/hooks`，复用既有设置键和可信手势解锁；无外部音频依赖。`afterRender` 中先设置场景再消费FX声音信号，保持既有顺序和去重。
- 美术线只合并现有界面的 CSS 表现规则，保留 `.scene-layer`、`.combat-ambient`、`.battlefield`、`.card-art`、`.folio-nav` 等 DOM 钩子，无新增运行时接口或资产。
- 从合并后源文件重新构建发布 single，并校验版本文件逐字节相等。逐项合并记录见 `../STATUS-V19-INTEGRATE.md`。

## 模型记录

实际模型记录：`jarvis gpt-6.1-sol max`。12zx token 已401过期，jarvis Astra 日配额耗尽；按用户接力规则继续。

## 发布记录

- 发布 commit：`7d6e18645ababa287ccc64575721b547247feb04`，已推送至 `origin/main`。
- GitHub Pages 于2026-12-22 13:34:12 UTC核验：首页与 `js/core.js` 均HTTP 200；首页SHA与本地index一致，线上core SHA与发布提交源码一致。前两次core响应仍为v18哈希，第3次传播完成；见[Pages核验](reports/v19-integration-pages-verification.json)。
