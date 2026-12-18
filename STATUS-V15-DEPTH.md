# 《烬塔 EMBER SPIRE》v15 深度线

状态：FINAL: ready · 15.0.0 · 基线 f52dd4e / 14.0.0

## 改动清单

- [x] 三角色构筑拼图与新卡
- [x] 新遗物、事件、敌人及图鉴登记
- [x] 燃牌/余烬/转化/脉回协同与留存反馈
- [x] 兼容迁移与确定性自检
- [x] 平衡、构建、离线、旧档与 844×390 截图验证

内容计数已由 `reports/v15-depth-engine.json` 固化：149 张牌、63 件遗物、40 个事件、38 种敌人、3 位角色，存档 schema 3。图鉴事件计数为37；V15 角色牌进度目标为6张。

## 合并钩子

- UI：V15 卡牌、遗物、事件和敌人继续通过 `data-glossary`、`.glossary-entry`、现有卡牌检查器和图鉴弹窗消费；`E.depthProgress(meta)` 提供里程碑进度，`E.UI.toast` 提供成就提示，周挑战/周记/结算/复盘沿用既有进度通道。
- FX：V15 规则只发出现有 `status`、`ember`、`block` 队列事件，由 `E.fx.afterRender(run)` 消费；没有新增 FX 队列类型、DOM 选择器或动画 API。
- 音频：场景仍由 `E.audio.scene` 在重绘后选择；图鉴增量、周挑战和里程碑复用 `contentReveal`、`weeklyChallenge`、`pulseMilestone`、`rekindleMilestone`，V15 遗物沿用既有 `relicTrigger` 回退或已有脉冲遗物提示；未知 hook 安全返回。
- 美术：不改 CSS、assets、`js/fx.js`、`js/ui.js` 或 `js/audio.js` 的所有权；卡牌、遗物、敌人、事件和 modal 复用既有渲染、立绘、图标与事件牌面回退。
- 钩子复核：`reports/v15-depth-hooks.json`，UI/存档/FX/音频/数据与无外网钩子检查全部通过。

## 平衡

- 固定种子贪心模拟 1,200 局：418 胜，通关率 **34.83%**，超时 0，落在 25–45% 目标内。
- 角色通关率：守塔人 35.50%（142/400）、药师 41.25%（165/400）、灯吏 27.75%（111/400）；最大角色差 **13.5pp**。
- 新内容均有出现、选择和实际触发记录；完整明细见 `reports/v15-depth-balance.json`。

## 验证记录

- 引擎与规则：`reports/v15-depth-engine.json` 为 pass；引擎 90/90、卡牌 20/20、深度 39/39，V1–V14 共15个来源迁移检查通过，种子确定性、周种子、周结算幂等和缺省字段检查通过。
- 构建：复跑 `python3 build.py --output shots/v15-depth/ember-spire-single.html --report reports/v15-depth-build.json` 通过；单文件 `shots/v15-depth/ember-spire-single.html` 为 4,996,845 bytes，SHA-256 `464b908bf54e28e3086c4c2b0060bfcebe1a6776584e4279791137219c05f6ab`，包含244个唯一资源和21个兼容别名，格式为 lossless-deflate-base85。
- 离线与旧档：`reports/v15-depth-offline.json` 为 pass；v1–v14 15个来源、folder/single 各37个迁移目标均有效，外网请求、页面错误和失败请求均为0。
- 截图：用 `.tools/node_modules` 的无头 Chromium 在 844×390 离线复跑 28 张图（folder 14、single 14），全部尺寸正确且无空白、主体裁切、文字/按钮溢出或遮挡；人工复核 contact sheet 与代表性原图通过。总览：`shots/v15-depth/v15-depth-contact.png`；原图位于 `shots/v15-depth/folder-*.png` 与 `shots/v15-depth/single-*.png`。正式复核记录：`reports/v15-depth-visual-review.json`。
- 实际模型：`jarvis gpt-6.1-sol max`。

## 风险与说明

- 新字段继续按可选字段迁移，缺失值使用默认值；周记录按 `weekKey` 幂等。
- 本轮无未解决阻塞项；正式报告均写入 `reports/`。
