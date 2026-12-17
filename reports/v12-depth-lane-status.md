# 《烬塔 EMBER SPIRE》v12 depth lane

状态：FINAL: ready · 12.0.0 · 存档 schema 3 · 137牌/56遗物/35事件/33敌人/3角色
基线：v11 c5b0ffe · 11.0.0 · 131牌/54遗物/33事件/31敌人/3角色
日期：2026-12-17

## 改动清单

- 内容：新增六张牌——烬脉回声 emberpulse、灰烬织盾 cinderloom、余温织谱 ashweave、回焰拾薪 returnflame、窑门钥牌 cinderkey、烬痕反刃 emberrake；两件遗物——拾灰秤 salvagescale、封火匣 embercasket；两件事件——两拍之间 pulseforge、寄到明夜的火 sealedember；两名敌人——听炉童 kilnlistener、锁灰司库 ashlock。牌面、升级、效果、事件选项、敌人轮转和图鉴说明均已登记。
- 深度：余烬脉冲只在牌实际转化至少1余烬时返还1能量并按牌面抽牌，烈燃支付和回燃不触发；拾灰秤要求同回合先成功回收燃牌再转化余烬，每回合一次；封火匣要求上回合燃牌后实际转化，并把至少1余烬带过回合，才奖励格挡与抽牌。与烈燃、回燃、精英词缀及幕间誓约共用既有结算接口。
- 留存：沿用 schema 3 和既有存档键。可选 codex / weeklyRecords 与燃牌、余烬转化统计缺省为零；旅程结算记录牌、遗物、奇遇、敌人图鉴以及“初识回炼 / 十次续火”进度。周挑战按 UTC 周一固定种子，记录尝试、胜场、最佳层数和回炼数；结算新里程碑时通过现有 E.UI.toast 显示一次提醒。

## 合并钩子

- 图鉴沿用 .glossary-body / .glossary-entry、data-glossary=depthProgress、data-glossary=relic:<id>、data-glossary=enemy:<id>；卡牌沿用 .card[data-card-id]、E.cardText() 和 E.cardKeywords。UI 可自动并入新关键词，无需新 DOM。
- 周挑战复用 data-action=weekly 与 weeklyStart:<character>；局后进度通过既有 history / recap 展示。新里程碑使用 E.UI.toast(message)，不增加 FX 类型或资源。
- 规则 FX / 音频继续使用燃牌、余烬、转化、回收既有事件。未改 js/ui.js、js/fx.js、js/audio.js、css、assets、build.py 或历史版本文件。
- 存档 schema 保持 3；新增 run/meta 字段均可选，migrateSave / loadMeta 为旧档补默认值。

## 平衡数据

正式报告：reports/v12-depth-balance.json。固定贪心策略 1,200 局胜 409 局，通关率 34.08%（v11 基线 339/1,200、28.25%），超时 0；沈烬 33.50%、苏蘅 38.00%、灯匠·阿烛 30.75%，最大角色差 7.25 个百分点。平均每局燃牌 64.78 次、余烬转化 15.28 次、先燃牌再转化的回合 3.32 次。

六张新牌的奖励牌位出现率为 0.65–0.75%，均有选取和出牌记录。拾灰秤在 182 局出现、触发 372 次；封火匣在 304 局出现、触发 417 次。两件新事件访问 179 / 184 次；听炉童遭遇 523 次并触发机制 48 次，锁灰司库遭遇 90 次并触发机制 23 次。回炼、脉冲路线在模拟中共触发 393 / 4,322 次；所有新内容、词缀与立约覆盖检查通过。出现率代表报告中固定的贪心策略。

## 截图与构建

shots/v12-depth/ 有文件夹版和单文件版各 15 张新内容截图，覆盖六张牌、两遗物、两敌人、两事件、周挑战、图鉴进度与里程碑 toast。两组均为 844×390，已逐张人工检查；封火匣图标空框已修复，最终图标正常显示。

单文件：shots/v12-depth/ember-spire-single.html，4,718,973 bytes，SHA-256 f1f3ef8790efbbdafe4b8e788d864a8a100545e2352dfe62097eee8edde2eea2；lossless-deflate-base85，208 个资源及 21 个兼容别名。构建指标见 reports/v12-depth-build.json。

## 验证结果

- 语法：15 个引擎与验收 JS 文件通过 node --check。
- 引擎：reports/v12-depth-engine.json，engine 78/78、cards 15/15、depth 32/32；覆盖新规则、升级、图鉴登记、种子确定性、里程碑提醒幂等、周记录读写及旧档迁移。
- 兼容 / 离线：reports/v12-depth-offline.json；v1–v11（含 v2.1）12 个来源在文件夹版和单文件版完成 56 个旧档迁移与继续游玩场景。两版战斗、幕间立约及胜利闭环通过；页面错误、失败请求和外网请求均为 0。
- 截图：文件夹版、单文件版各 15 张新内容图均通过 844×390 尺寸断言并已人工查看。
- 所有权：reports/v12-depth-ownership.json 所列 287 个受保护文件 SHA-256 全部一致；改动限于本 lane 授权文件。

报告索引：reports/v12-depth-engine.json、reports/v12-depth-balance.json、reports/v12-depth-offline.json、reports/v12-depth-build.json、reports/v12-depth-ownership.json。
