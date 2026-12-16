# 《烬塔 EMBER SPIRE》v8 整合验收

FINAL: ready

目标版本 8.0.0，schema 3。基线 98d299f，初始工作区干净；已按所有权合并 art/content/fx，未 commit/push，历史版本未改。

R4 收尾确认：2026-12-16。沿用 r3 最终通过结果，未重跑已通过的验证，未回滚。七类报告的 111 条命令结果均 exitCode 0，111 份日志的 SHA-256 均与报告一致。验收索引：[reports/v8-validation.json](reports/v8-validation.json)。

## 门禁结果

| 门禁 | 最终结果与数字 | 证据 |
| --- | --- | --- |
| 语法 | PASS，78/78 命令 | [syntax](reports/v8-syntax-validation.json) |
| 引擎、素材与继承规则 | PASS，9/9 命令；39/39 引擎自检；222 项 manifest 哈希，189 SVG + 33 WebP、28 张立绘 | [unit](reports/v8-unit-validation.json) |
| 内容与存档版本 | PASS，126 卡 / 49 遗物 / 29 事件 / 29 敌人；产品 8.0.0、schema 3；12 张新增牌稳定 ID 卡图映射 | [contracts](reports/v8-merge-contracts.json)、[engine](reports/v8-depth-engine.json) |
| 平衡 | PASS，固定种子 1,200 局、416 胜、34.67%（门限 25–45%）；前三层存活 100%，0 超时 | [balance](reports/v8-balance-validation.json)、[明细](reports/v8-balance.json) |
| 浏览器 | PASS，11/11 命令；文件夹/单文件两版，1440×900、844×390、667×375；完整双幕胜利、败北/重开、六步教程、离线/原生回退、FX、全屏、周挑战均通过 | [browser](reports/v8-browser-validation.json) |
| 真实旧档 | PASS，v1/v2/v2.1/v3/v4/v5/v6/v7 各地图和战斗，共 16 档/版、32 档；继续游玩且 seed/RNG 保留 | [folder](reports/v8-legacy-folder.json)、[single](reports/v8-legacy-single.json) |
| 视觉契约与钩子 | PASS，4/4 命令；105/105 契约检查；before/after、卡图、幕间背景同步、胜败页 class 与 pre/post-render FX 钩子通过 | [visual](reports/v8-visual-validation.json)、[hooks](reports/v8-merge-hooks.json) |
| 音频与鲁棒性 | PASS，6/6 命令；两版音频测量/持久设置、快速触摸、存档异常、旋转/resize 通过 | [aux](reports/v8-aux-validation.json) |
| 构建与无损包 | PASS，2/2 命令；5,695,883 bytes，201 项唯一资源 + 21 aliases；原图不重编码 | [build](reports/v8-build-validation.json)、[产物](reports/v8-build.json)、[无损包](reports/v8-perf-package-integrity.json) |
| 最终截图目视 | PASS，3 张 README WebP、两版验收各 73 张共 146 张截图总览、三尺寸 v7/v8 before/after、竖屏与新内容/FX 专项复核 | 下述截图范围 |
| 文档 | PASS，README.md 与 CHANGELOG.md 已含 v8 内容、总量、周挑战、胜率、构建体积与版本交付信息；补齐其已引用的验收索引 | [README](README.md)、[CHANGELOG](CHANGELOG.md) |
| 最终产物一致性 | PASS，dist 与 versions/v8.html 字节一致且均匹配最终 build 报告；包内 JS/CSS/runtime、201 项资源与当前工作区一致，无需重建 | 下述 SHA-256 |
| 历史保护 | PASS，index.html、build.py 与 8 个 v1–v7 历史 checkpoint 共 10 文件逐一核对，与基线 98d299f 一致；未 commit/push | [合并来源审计](reports/v8-merge-audit.json) |

## 截图复核

- 原尺寸查看 `docs/screenshots/v8-menu-844x390.webp`、`v8-battle-667x375.webp`、`v8-weekly-844x390.webp`：标题/角色、五张手牌与行动按钮、周挑战角色入口完整，无明显遮挡或缺图。
- 两版验收各 73 张原始截图均存在；按 [folder 报告](reports/v8-folder-acceptance.json) 与 [single 报告](reports/v8-single-acceptance.json) 的完整清单生成临时等比总览后逐页目视，覆盖三尺寸菜单、选人、教程、战斗、设置、图鉴、奖励、事件、商店、淬炼、敌人/Boss、FX、旋转、胜败页。未重拍、未改动原始截图或验收报告。
- 查看 `shots/v8-review/compare-{1440x900,844x390,667x375}.png`：同场景 v7/v8 菜单、地图、战斗、商店对比；立绘、战场、血条/意图和手牌层次无明显退化。
- 查看 `shots/v8-review/rotation-fullscreen.png`、`weekly-controls-667x375.png`、`results-phones.png`、`three-characters-844.png`、`new-cards-667x375.png`、`new-events-667x375.png`、`fx-phones.png`，并查看单文件胜利原图：竖屏“请横屏游玩”居中，横屏恢复画面正常，胜败页美术/按钮可见，新增牌/事件有图。长牌文沿用省略与详情查看设计。
- 已核对 [总览来源](shots/v8-review/sources.json) 中的全部原图 SHA-256，无不一致。竖屏输入暂停/键盘拦截与横屏恢复依据两版自动验收结果，截图本身不证明交互。

## 最终构建

`dist/ember-spire-single.html` 与 `versions/v8.html` 均为 **5,695,883 bytes**，共同 SHA-256：

```text
7d2e9198d456d0e6cdccc53ed8b5ad18c3126ca6b195ac39ce10d23d82f88cdd
```

比 v7 的 5,696,120 bytes 少 237 bytes（0.0042%）。R4 仅做只读解包比对与文档收尾，最终构建及既有 PASS 报告保持原样。

胜率分布：余烬 28.36%、幽毒 42.61%、铁誓 33.08%；沈烬 29.00%、苏蘅 39.75%、阿烛 35.25%。该结果为固定脚本策略的普通难度模拟，不代表真人胜率；共享 VM 的性能数据不代表实体手机 FPS。截图复核未发现阻塞交付的问题。
