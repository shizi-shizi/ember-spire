# EMBER SPIRE v12 音频线

FINAL: ready

基于本 lane 的 v11 基线继续；改动限于 `js/audio.js`、音频测量/离线/截图工具、`reports/v12-audio*.json`、`shots/v12-audio/` 与本状态文件。未改主项目、其他 lane、CSS、assets、FX/UI、玩法数据或存档 schema。全部音乐与音效由 Web Audio 程序化合成，无外部音频文件。

## 改动清单

- 将音乐扩展为 10 个混音场景：`menu`、`map`、`shop`、`event`、`battle`、`elite`、`boss`、`lowHP`、`victory`、`settlement`。三角色 `warden`、`herbalist`、`lamplighter` 各有独立动机；精英与 Boss 使用不同专属层。地图风铃、商店金属/炉火、事件风声、胜利炉火和结算钟声增加场景辨识元素。
- 合成炉火、风、钟、金属等氛围层，并深化格挡破碎、连击、余烬转化、回环、遗物触发、Boss 二相等 SFX。触发音使用独立音色并做轻微随机音高；命中保持四级音色。
- 输出链加入高通、压缩和软限幅；默认音量为 `0.72`。首次触摸/按键解锁；静音、音量和减少动态范围写入既有 `settings` 存储并在重载后恢复。音频不可用时保留静音后端，不阻塞游戏。
- 遗物回合提示按 `battle` 对象身份去重；新战斗即便复用相同 `turn` 也能再次发声。音频模块可读取既有 `run.battle.fx[]`、`embersieveTurn`、`fuelReturnTurn` 信号，自行触发回环/遗物提示，不要求改玩法层。

## 合并钩子

- UI 场景入口继续调用 `E.audio.scene(name)`。支持 `menu|map|shop|event|battle|elite|boss|lowHP|victory|settlement`；别名 `combat→battle`、`store→shop`、`settle/result→settlement`、`low-hp/low-HP→lowHP`。未知场景安全回落到 `battle`。结合 `E.UI.run.phase`，粗粒度 `map` 会在 `shop`、`event`、`chest`、`rest` 解析为专属场景；`menu/victory` 在幕间、奖励或胜利阶段解析为 `settlement`。所有场景通过共享节拍与 0.88 秒 stem 淡变切换。
- 现有 `E.fx.afterRender(run)` 场景选择可直接沿用：`won/reward/interlude→victory`、`lost→menu`、非战斗→`map`、生命低于最大值 25%→`lowHP`，战斗按 `run.current.type` 选择 `elite/boss/battle`。`E.audio.scene()` 再结合 live phase 细化商店、事件与结算。
- SFX 调用为 `E.audio.sfx(kind, {pitch, gain, tier})`；未知 kind 安全忽略，`pitch/gain/tier` 均可省略。FX 可通过 `E.audio.hooks` 取 kind：`blockCrack`、`combo`、`transmute`、`rekindle`、`relicTrigger`、`phaseShift`；旧 UI/FX kind 与 `card/draw/click` 等别名保留。`rekindle` 表示循环/回收，`relicTrigger` 表示新遗物触发，二者配方分离。`elite`、`boss` hook 分别映射 `upgrade`、`ultimate`。
- 解锁入口由首次 `pointerdown` 或 `keydown` 调用 `E.audio.start()`；监听方可订阅 `E.audio.onUnlock(fn)`，或监听 `ember-audio-unlocked` / `ember-audio-ready`，事件 detail 为 `{ok, backend, muted, volume}`。设置继续使用 `E.audio.setVolume(0..1)`、`E.audio.toggle()`、`E.audio.setReducedDynamics(bool)` 及对应可读属性；持久化沿用 `E.store` 的 `settings` 对象，不新增存档字段。
- 所有音色均内置于 `js/audio.js`。如其他线确需自定义纯合成音色，可调用 `registerSfx(name, recipe)` / `unregisterSfx(name)`；配方最多 12 个 tone 与 6 个 noise，频率、时长、增益由音频模块限幅。`_renderOffline({scene|sfx, events, duration, volume, reducedDynamics})` 是仅供验证的 48 kHz 双声道渲染入口。

## 验收与测量

- `node --check`：`js/audio.js` 及 v12 audio 测量、离线、截图脚本均通过。
- `node tools/v12-audio-measure.cjs`：通过。10 场景、24 类 SFX、4 级命中、90 组有向转场；场景 RMS 跨度 **1.565 dB**，最大相邻 1 秒转场变化 **1.9386 dB**。场景 RMS 范围 **−20.521 至 −18.956 dBFS**。默认音量 **0.72**；同时声部、快速触发及自定义音色压力样本的最坏峰值 **−1.1009 dBFS**、峰值样本 **0.881**，未削波；快速压力窗口 RMS 为 **−13.1123 dBFS**。10 个场景循环边界最大样本差 **0.0023**，边界附近最大样本差 **0.0288**。减少动态范围的 crest factor 降低 **2.206 dB**。3 个角色动机频谱质心不同；6 个重点触发音音色质心互异，所有峰值留在 −1 dBFS 以下。探针确认同战斗同回合只播一次，新战斗同回合号会重新触发。报告：[`reports/v12-audio-levels.json`](reports/v12-audio-levels.json)。
- `node tools/v12-audio-offline.cjs`：通过。文件夹版和 `build.py` 生成的单文件版均零外网请求、零失败/页面错误；音量、静音、减少动态范围在重载后保持；v1 与 v2 旧档均有效迁移至 schema 3。Python 构建单文件 **4,715,937 B**，208 个唯一资产、21 个别名；临时单文件已清理。报告：[`reports/v12-audio-offline.json`](reports/v12-audio-offline.json)、[`reports/v12-audio-build.json`](reports/v12-audio-build.json)。
- `node tools/v12-audio-shots.cjs`：通过；844×390 设置页显示默认 **72%** 音量及既有音频控件，零外网请求/失败/页面错误。截图：[`shots/v12-audio/settings-844x390.png`](shots/v12-audio/settings-844x390.png)，记录：[`reports/v12-audio-shots.json`](reports/v12-audio-shots.json)。
- 以上结论来自离线渲染、数值测量和无头浏览器验证；无人试听，也未做实体手机扬声器的声学测试，因此不对主观音质或实机可闻性作结论。
