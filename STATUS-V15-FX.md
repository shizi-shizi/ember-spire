# 《烬塔 EMBER SPIRE》v15 FX lane

状态：FINAL: ready · v15-fx · 基线 v14（commit f52dd4e，14.0.0）

## 最终验收

- 实际模型：jarvis gpt-6.1-sol max。
- 改动：完成阶段转换、濒死与斩杀、暴击/多段命中、格挡破碎、毒/燃烧结算、抽弃洗牌、遗物触发、药水、锻造、地图节点、卡牌拖拽/目标锁定/收势和触摸反馈；FX 自带内联样式，不改 css/style.css、玩法数值或存档 schema。
- 截图：before 在 shots/v15-fx/before/，两尺寸各 26 张；已有图片清点和 PNG 完整性记录为 reports/v15-fx-before-artifact-audit.json。原始 reports/v15-fx-before-shots.json 仍标 pass，但内部引用 shots/v14-fx/ 且哈希不对应现存 before 文件，审计报告已明确记录。after 在 shots/v15-fx/after/，844×390 与 667×375 各 34 张；reports/v15-fx-shots.json pass，68 张图片均通过字节数和 SHA-256 核验。已查看完整 after 联系表及关键演出大图，未发现裁切、遮挡或溢出。
- 性能：reports/v15-fx-performance.json 串行 idle-only 验收通过，844×390 和 667×375 各 313 个 rAF 间隔，p95 均为 16.7 ms（目标 ≤17 ms）。844 窗口归一化 load 0.290–0.315、CPU pressure some avg10 3.12–3.37；667 窗口 load 0.245、pressure 2.39–2.92。两窗口均满足 load≤0.35、pressure≤8 且记录为 host-idle。
- 验证：19 个 JS 文件（含性能脚本）node --check 通过；node --test tests/*.test.cjs 2/2 通过；python3 build.py --report reports/v15-fx-build.json 生成单文件 dist/ember-spire-single.html，4,996,125 B（比 v14 基线多 2,905 B，约 0.058%）；tools/v15-fx-offline.cjs 8/8 通过，0 外网请求、0 失败。源码与单文件在两尺寸的减少动态检查均通过，v1/v2 旧档均迁移至 schema 3 并成功继续。

## 改动清单

- [x] 关键时刻演出：阶段转换、濒死/斩杀线、斩杀收束、格挡破碎、毒/燃烧结算、暴击与多段命中节奏。
- [x] 资源链路：抽牌/弃牌/洗牌回流、遗物触发链、药水接口、锻造落锤、地图节点悬停/选中。
- [x] 卡牌手感：拖拽轨迹与落点确认、目标锁定、打出收势、触摸按下/释放反馈。
- [x] 性能与减少动态：两个尺寸的空闲串行 rAF p95 均 16.7 ms；减少动态设置与旧档迁移已验证。
- [x] 截图与最终验证：before 双尺寸各 26 张、after 双尺寸各 34 张；JS 语法、现有测试、单文件构建、离线和旧档验证通过。

## 合并钩子

- CSS：无需改 css/style.css；新增层使用自包含内联样式。稳定选择器为 [data-fx="phase-seal"]、[data-fx="phase-wave"]、[data-fx="low-health-cue"]、[data-fx="execution-cue"]、[data-fx="block-break-label"]、[data-fx="poison-settle"]、[data-fx="burn-settle"]、[data-fx="shuffle-label"]、[data-fx="potion-use"]、[data-fx="card-settle"]、[data-fx="touch-response"]、[data-fx="touch-release"]。统一材质时可覆盖这些属性，保留现有层级和交互。
- UI：沿用 E.fx.cardPlay(uid,targetUid)、E.fx.burn(uid)、E.fx.discard(uids)、E.fx.afterRender(run) 的调用顺序。药水成功结算后、重绘前可调用 E.fx.potionUse(sourceRect,targetRect,label)；两个 rect 含 left/top/width/height，label 可省略。地图使用 .map-node.reachable / .map-node.done；触摸使用 PointerEvent，不依赖震动 API。
- Audio：阶段转换、斩杀、暴击和格挡破碎沿用 E.audio.hooks.phaseShift、bossAccent、eliteAccent、hit、blockCrack、death。锻造直接调用受保护的 E.audio.sfx('upgrade')（音效配方存在，但不是 hooks 字典键）；potionUse 与 lowHP 暂无音效配方，未知键会安全静默。FX 调用均有异常保护。
- 指标：phaseTransition、lowHealth、execution、critical、blockBreak、poisonSettle、burnSettle、shuffle、potionUse、forgeImpact、cardSettle、dragCommit、touchRelease 可作为合并验收信号。

## 证据文件

- after 截图：reports/v15-fx-shots.json
- before 图片审计：reports/v15-fx-before-artifact-audit.json
- 性能：reports/v15-fx-performance.json
- 构建：reports/v15-fx-build.json
- 离线/减少动态/旧档：reports/v15-fx-offline.json
