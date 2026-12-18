# 《烬塔 EMBER SPIRE》v15 音频线

状态：FINAL: ready · v15 audio · 基线 v14 `f52dd4e` / `14.0.0`。本 lane 仅修改音频实现、音频专属工具、报告与截图。

## 目标与基线

- 基线内容：143牌、60遗物、38事件、36敌人、3角色；v14 单文件包 4,993,220 B；平衡率 33.92%；三组 rAF p95 均 16.8 ms。
- 音乐继续全由 Web Audio 程序化合成，不增加外部音频文件或网络请求。深化三角色主题动机、精英/Boss层和地图/商店/事件/结算/图鉴场景；控制场景切换 RMS 跳变、循环接缝与峰值。
- 增强环境声、战斗与新内容提示的音色区分、轻微音高变化，以及悬停/选中/取消/错误 UI 音效。
- 验证 folder 与 single 的离线 RMS、峰值、场景跳变、循环和 48 kHz 渲染；检查浏览器、旧档、设置持久化、离线请求和 844×390 设置截图。

## 进度

- [x] 建立本状态文件。
- [x] 对未修改基线生成并留存设置页 before 截图；`reports/v15-audio-before-shots.json` 通过，画面为 844×390，外网/失败请求/页面错误均为0。
- [x] 更新 `js/audio.js`：角色动机节奏、菜单/地图/商店/事件/结算/图鉴场景提示、纸页环境层、四类柔和 UI cue；首次默认音量改为 0.64。
- [x] 建立 v15 专属测量、离线与截图工具；所有本轮结果输出到 `reports/v15-audio*.json`。
- [x] folder 与 single 的离线运行、静音/动态范围、设置持久化及 v1/v2 旧档迁移检查通过；报告 `reports/v15-audio-offline.json`，外网/失败请求/页面错误均为0。
- [x] 基线与 after 设置截图均为844×390，报告 `reports/v15-audio-before-shots.json`、`reports/v15-audio-after-shots.json`；after 显示默认音量64%。
- [x] `build.py` 单文件构建通过：4,995,220 B（较 v14 增加2,000 B）；单文件临时产物已清理。
- [x] folder 全量PCM测量通过，正式数据见 `reports/v15-audio-levels.json`；覆盖11场景、110组有向转场、24个显著 cue、角色动机/精英/Boss层、满音量安全和循环接缝。
- [x] single 全量PCM测量通过，正式数据见 `reports/v15-audio-levels-single.json`；最终 JS 语法检查通过。
- [x] 新增精英金属泛音与 Boss 低中频回应后，重跑 folder/single 全量测量；六种角色×精英/Boss频谱签名互异，所有峰值、RMS、转场与接缝断言通过。

## 合并钩子

- 原有 `E.audio.scene/sfx/hooks/start/setVolume/toggle`、v14 cue、存储键和首次可信输入解锁继续兼容；新实现仍只用 Web Audio。
- `E.audio.scene('codex')` 是图鉴场景，`archive`、`collection`、`glossary` 也规范为 `codex`。音频自包含侦测 `#overlay .modal .glossary-list` 与 `.folio-back`，进入时切到 codex，关闭时恢复之前场景；UI 无需额外改动。若 UI 将图鉴迁出这两个选择器，打开/关闭时分别调用 `E.audio.scene('codex')` 和底层原场景名。
- 新 `E.audio.hooks` / `E.audio.sfx` cue：`uiHover`、`uiSelect`、`uiCancel`、`uiError`。音频在非触屏 `pointerover` 上对启用的 `button,[role="button"],[data-action],input[type="button"],input[type="submit"]` 播放轻 hover；点击按 `data-action`（cancel/close/back/dismiss/return）或“取消/关闭/返回”标签归类为 cancel，其余归类为 select。旧 UI `uiClick` 与语义操作音在 52 ms 内合并。原生表单 `invalid` 和 `#toast[role="status"]` 中含“不足/需要选择/无法/失败/错误/无效/不允许/不可”等错误文案会触发 `uiError`；其他自定义错误可调用 `E.audio.sfx(E.audio.hooks.uiError)`。
- 精英、Boss、脉回/回燃里程碑、图鉴增量和遗物仍由既有 `E.fx.afterRender(run)` / 音频队列消费；FX 不需增加事件类型或改调用顺序。scene 保持 `menu/map/shop/event/battle/combat/elite/boss/lowHP/victory/settlement/result` 兼容，并新增 `codex`。

## 验证记录

folder 与 single 均为48 kHz双声道，通过11场景、110组有向转场（660个1秒窗口）、42个 SFX 响度/频谱、24个不同 cue 特征、三角色动机、六组精英/Boss专属层、减少动态、变体音高、压力、静音与循环断言。默认音量0.64时，场景RMS为−21.9705至−19.8925 dBFS，跨度2.078 dB；最大1秒转场步进2.5594 dB。音量拉满时场景峰值最高为folder −3.061 / single −3.0611 dBFS；SFX峰值最高为folder −3.1684 / single −2.659 dBFS，均低于−1 dBFS上限。循环边界最大相邻采样差0.0021，边界附近最大差0.026。四类UI cue RMS约−34.03至−32.06 dBFS；42个 cue 的RMS与峰值断言通过，18个变体 cue 各7次轻微音高采样均无重复。减少动态使crest降低约1.90 dB。

- folder/single 离线浏览器均通过：首次可信输入解锁、音量/静音/减少动态设置重载保持、v1与v2旧档迁移为schema 3且可继续读取，codex场景自动进入并返回；外网请求、失败请求、页面错误均为0。证据：`reports/v15-audio-offline.json`。
- before/after设置图均为844×390；after默认音量显示64%。截图：`shots/v15-audio/before/settings-844x390.png`、`shots/v15-audio/after/settings-844x390.png`；报告：`reports/v15-audio-before-shots.json`、`reports/v15-audio-after-shots.json`。
- `python3 build.py` 单文件构建通过，4,995,220 B、244个唯一资源、21个别名；构建报告 `reports/v15-audio-build.json`。single测量临时文件已清理。`js/audio.js` 与四份 v15工具的 `node --check` 通过。
- 一次较早测量的浏览器页面关闭保留于 `reports/v15-audio-levels-attempt-1.json`；修正测量脚本默认音量取值后，folder 与 single 全量测量均通过。未做主观试听，不据此宣称听感。

## 交付清单

- 实现：`js/audio.js`。
- 专属工具：`tools/v15-audio-lab.cjs`、`tools/v15-audio-measure.cjs`、`tools/v15-audio-offline.cjs`、`tools/v15-audio-shots.cjs`。
- 正式报告：`reports/v15-audio-build.json`、`reports/v15-audio-offline.json`、`reports/v15-audio-levels.json`、`reports/v15-audio-levels-single.json`、before/after截图报告及一次失败尝试报告。
- 画面：`shots/v15-audio/before/settings-844x390.png`、`shots/v15-audio/after/settings-844x390.png`。
