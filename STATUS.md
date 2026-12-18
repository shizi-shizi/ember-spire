# 《烬塔 EMBER SPIRE》v15 整合验收

状态：FINAL: ready · 15.0.0 · 基线 `f52dd4e` / 14.0.0

[网页版](https://shizi-shizi.github.io/ember-spire/) · [单文件](versions/v15.html) · [更新说明](CHANGELOG.md) · [接口约定](INTERFACES.md)

## 发布内容

- 共149张牌、63件遗物、40个事件（37项图鉴事件、3项条件立约）、38种敌人与3位角色；存档 schema 保持3。v1–v14存档迁移后保留种子并可继续游玩。资产 manifest 共273项。
- 新增六张牌、三件遗物、两件事件与两种敌人；加入V15角色牌发现进度及燃牌、脉冲、脉回里程碑。更新场景美术、FX、合成音乐与图鉴/UI提示。
- `versions/v15.html` 与 `dist/ember-spire-single.html` 逐字节一致：5,075,685 bytes，SHA-256 `f90f5544f2c42a5b620cfa1d5145017d9e2f139141fbd848e5fea53159cc7ec6`。构建包含252个唯一资源与21个兼容别名；报告见[构建](reports/v15-integration-build.json)与[包体一致性](reports/v15-integration-package.json)。
- 四线按所有权逐文件核对并合并461个文件，合计221,901,512 bytes；跨线钩子逐条复核，无文件所有权冲突。记录见[合并清单](reports/v15-integration-merge.json)。

## 验证

- 203个 JavaScript 与37个 Python 语法检查通过；现有测试2/2通过；273项资产检查通过。引擎90/90、卡牌20/20、深度39/39自检通过。详见[语法](reports/v15-integration-syntax.json)、[深度自检](reports/v15-depth-engine.json)。
- 固定种子模拟1,200局，418胜，通关率34.83%，超时0，符合25–45%目标。守塔人35.50%、药师41.25%、灯吏27.75%；结果代表脚本策略，见[平衡模拟](reports/v15-depth-balance.json)。
- v1–v14旧档在文件夹版和单文件版共74个迁移/继续游玩目标通过；页面错误、外网请求、失败请求均为0。FX离线检查8/8通过；音频离线解锁、设置持久化与旧档检查通过。见[深度离线](reports/v15-depth-offline.json)、[FX离线](reports/v15-fx-offline.json)、[音频离线](reports/v15-audio-offline.json)。
- 文件夹版和单文件版音频均以48 kHz双声道测量：11个场景、110组有向转场、42个SFX、24个独立cue特征通过；场景RMS跨度2.078 dB，最大1秒转场步进2.5594 dB，峰值/RMS/频谱/循环/压力断言通过。未做主观试听。见[文件夹版](reports/v15-audio-levels.json)与[单文件版](reports/v15-audio-levels-single.json)。
- 对照v14基线人工查看50组成对画面，覆盖667×375、844×390、1440×900、390×844竖屏及旋转恢复；没有看到裁切、遮挡或溢出。自动布局问题、页面错误、外网与失败请求均为0。见[整合视觉审查](reports/v15-integration-art-review.json)，截图报告为[基线](reports/v15-art-before.json)和[最终单文件](reports/v15-integration-art-shots-after.json)。实际截图保存在忽略目录 `shots/`。

## 帧预算

目标为最终整合单文件 requestAnimationFrame p95≤17 ms；本次结果未达标（报告 `pass:false`）。各尺寸取四种场景中的最大 p95：667×375 raf 16.8 ms、wall 18.8 ms；844×390 raf 16.7 ms、wall 16.9 ms；1440×900 raf 66.7 ms、wall 69.8 ms。1440×900 的 FX、chain、render 分别明显超出目标。测量运行在共享4核主机上，负载/pressure有波动：门控采样 load 1分钟值约0.48–0.56、pressure some avg10 0.12–0.27，busy cores 0.186–0.360；测量前后 load averages 从0.48/0.86/1.21升至0.94/0.92/1.20，pressure some avg10 从0.10升至10.12。主机负载是结果的环境因素，但不改变未达标结论。详见[帧预算报告](reports/v15-art-performance.json)与[主机记录](reports/v15-art-performance-host.json)。
## 模型记录

请求的 `12zx gpt-6.3-astra xhigh` 调度返回 paused，按降级链执行。整合/合并运行实际为 `jarvis gpt-6-astra ultra`；美术 r27 为 `jarvis gpt-6-astra ultra`，其 r7 视觉审阅继承 `jarvis gpt-6.1-sol max`；FX与深度为 `jarvis gpt-6.1-sol max`。音频线未记录实际模型；协调运行环境未公开更具体的 serving ID。 r10 实际使用 `jarvis gpt-6-astra ultra`（jarvis sol 配额零点后仍返回 403，ttapi 余额不足）；r3–r5/r7 的 `jarvis gpt-6-astra ultra` 运行中断，r6 的 sol 配额 403 未启动，`12zx gpt-6.3-astra` 调度 paused。
