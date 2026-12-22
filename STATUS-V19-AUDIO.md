# EMBER SPIRE v19 音频线

状态：FINAL: ready · 基线 v18（61556c0 / 18.0.0）

## 目标与边界

- 完成场景主题动机、平滑转场、分层战斗强度、Boss专属层、UI cue语义去重与响度精修。
- folder 与 single 离线全量测量均覆盖11场景、110组有向转场、42个cue、峰值、循环和频谱断言；RMS跨度与最大转场步进均低于v18门槛1.448 dB / 2.1179 dB。
- 未做主观试听，结果仅依据程序化测量。
- 文件所有权为 js/audio.js、tools/v19-audio-*、本状态文件、shots/v19-audio/**、reports/v19-audio*.json。不修改玩法数值/平衡/存档schema/CSS/js/fx.js；未做git操作。

## 检查点

- [x] 阅读本目录 STATUS.md 与 INTERFACES.md 音频约定，检查v18实现和folder/single基线。
- [x] 完成音频精修与专属测量、兼容性、截图和帧预算工具；共同场景轮廓、1.36秒交叉淡化、UI cue语义优先级和去重均通过测量断言。
- [x] folder全量测量：11场景/110转场/42 cue，RMS跨度0.3913 dB，最大转场步进1.7602 dB；峰值、循环、频谱、语义优先级通过，外网/失败请求/页面错误为0。恢复记录见 reports/v19-audio-folder-recovered.json。
- [x] single全量测量：11场景/110转场/42 cue，RMS跨度0.3913 dB，最大转场步进1.7602 dB；所有断言通过，外网/失败请求/页面错误为0。见 reports/v19-audio-measure-single-r2.json。
- [x] 通用线验收：247项JS语法、既有Node测试、5,117,951字节single构建与来源核验、离线浏览器、76个旧档迁移续玩、四尺寸截图、旋转恢复和13例帧预算全部通过。
- [x] 写正式报告、26张截图索引和跨线合并钩子；正式摘要见 reports/v19-audio-final.json，截图索引见 reports/v19-audio-evidence-index.json。

## r2续跑记录

- r1在single测量中被云电脑重启杀死。single以同一v19构建、源码和原阈值从头完整完成；独立报告避免复用旧进程的输出路径。
- folder已在r1通过，未重跑。r1日志5627、5648–5655行记录完整PASS、11/110/42及0.3913/1.7602结果；之后启动的旧中断进程覆盖了同名JSON。reports/v19-audio-folder-recovered.json保留来源行和指标，并如实标明原始成功JSON不可恢复；当前reports/v19-audio-measure-folder.json是后续失败记录，不作为folder成功证据。
- 报告来源核验确认v19单文件精确包含当前源码，且相对v18只有audio.js变化；CSS、素材、别名及其他JS字节不变。602个预先记录的非所有权项目文件没有变化或缺失，见reports/v19-audio-provenance.json与reports/v19-audio-r2-boundary.json。

## 跨线合并钩子

- 保持E.audio.scene(name)、E.audio.sfx(kind, options)、E.audio.hooks、现有emberspire.settings存储键和首次可信手势解锁行为；失败路径安全静默。
- 保持E.fx.afterRender(run)先调用E.audio.scene(music)，再消费run.battle.fx队列的既有顺序。音频在既有调用中幂等消费里程碑/遗物信号。其他线无需改接口或调用位置。
- 接口和构建证据见reports/v19-audio-provenance.json；离线解锁、cue兼容证据见reports/v19-audio-offline.json。

## 验证与证据

- folder：11/110/42，RMS跨度0.3913 dB、最大转场步进1.7602 dB；数值低于v18门槛且全量断言通过。single：同样11/110/42和0.3913/1.7602，详见reports/v19-audio-measure-single-r2.json。
- JS/CJS语法247项通过，Python语法49项通过；现有engine与assets Node测试2/2通过。单文件SHA-256为bcee9d6c639adb768884361faf5580db9dca30aa96142a97fec2d2e3322f6082。见reports/v19-audio-syntax.json、reports/v19-audio-existing-tests.json、reports/v19-audio-build.json和reports/v19-audio-provenance.json。
- folder和single离线浏览器均验证native Web Audio、首次可信输入、一次性解锁通知、旧cue兼容和设置重载；各有v1/v2档读取样例。无外网、失败请求或页面错误。
- v1、v2、v2.1、v3–v18档在folder与single共76例迁移并继续操作通过；两端竖屏交互阻断、同页旋转恢复和续玩通过。见reports/v19-audio-compatibility-all.json。
- before和v19 after各10张四尺寸/旋转截图通过尺寸、字节、hash、像素方差/熵和几何审计；旧档旋转证据另6张。共26张路径列于reports/v19-audio-evidence-index.json。未打开或附加图片。
- single帧预算在连续低争用门控后串行采样13例；idle、FX、chain、full-render和竖屏idle的真实rAF p95均为16.7–16.8 ms，目标≤17 ms。见reports/v19-audio-frame-budget.json。
- 所有证据汇总见reports/v19-audio-final.json；未做主观试听。
