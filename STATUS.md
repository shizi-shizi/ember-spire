# 《烬塔 EMBER SPIRE》v16 整合验收

状态：FINAL: ready · 16.0.0 · 基线 a10f1be / 15.0.0

[网页版](https://shizi-shizi.github.io/ember-spire/) · [单文件](versions/v16.html) · [更新说明](CHANGELOG.md) · [接口约定](INTERFACES.md)

## 发布内容

- 共155张牌、65件遗物、42个事件（39项图鉴事件、3项条件立约）、40种敌人与3位角色；存档 schema 保持3。v1–v15存档迁移后保留进度并可继续游玩。资产 manifest 为273项。
- 新增六张角色牌、两件遗物、两项事件与两种敌人；加入V16角色牌发现进度、脉回遗物和图鉴目标。更新场景材质、粒子缓存、战斗效果节奏和合成音频UI提示。
- versions/v16.html、dist/ember-spire-single.html 与截图采集用单文件逐字节一致：5,082,010 bytes，SHA-256 225a5688340b17532f89b9f0b287856b2f912c7af74670d3bcbbe49df4e4cd91。构建含252个唯一资源与21个兼容别名；见[构建](reports/v16-integration-build.json)和[包体一致性](reports/v16-integration-package.json)。

## 验证

- Step 3 Node/Python语法、现有测试2/2及资产检查均通过；引擎94/94、卡牌20/20、深度43/43。R4额外调整的7个验证工具Node语法均通过。详见[引擎报告](reports/v16-depth-engine.json)与[工具语法](reports/v16-integration-tool-syntax.json)。
- 固定种子模拟1,200局，444胜，通关率37.00%，超时0，符合25–45%目标；守塔人35.50%、药师43.75%、灯吏31.75%。结果代表脚本策略，见[平衡报告](reports/v16-depth-balance.json)。
- 文件夹版与单文件版均通过离线检查，v1–v15共64个地图/战斗旧档迁移并继续游玩；310种基础/升级牌面形态均解码。8/8 FX组合通过，页面错误、外网请求和失败请求均为0。见[浏览器与旧档](reports/v16-integration-browser.json)、[FX离线](reports/v16-fx-offline.json)和[音频设置/旧档](reports/v16-audio-offline.json)。
- 两种版本音频都以48 kHz双声道通过测量：各11个场景、110组有向转场、42个cue、24个独立cue特征；场景RMS跨度2.078 dB，最大1秒转场步进2.5594 dB。峰值、RMS、频谱、循环和压力断言通过；没有主观试听。[文件夹版](reports/v16-audio-levels.json) · [单文件版](reports/v16-audio-levels-single.json)。
- 50张单文件截图覆盖667×375、844×390、1440×900及390×844竖屏。程序化PNG解码/像素审计、尺寸、哈希与保存的几何检查通过；交互元素越界、命中遮挡、横向溢出均为0，卡名/页脚没有裁切。手牌简略规则保留既有截行，310种卡面均可打开完整、不截行的规则详情。竖屏输入暂停且旋转后恢复。未把截图打开或交给模型；截图路径供监督者复核。见[采集与几何](reports/v16-integration-art-shots.json)、[像素数据](reports/v16-integration-art-pixel-audit.json)和[卡牌/弹窗几何](reports/v16-integration-presentation-single.json)。

## 帧预算

最终单文件在4核共享主机的安静门控后串行测量；13个视口/模式用例全部满足 requestAnimationFrame p95≤17 ms，最大16.8 ms。四尺寸idle及三种横屏尺寸下FX、chain、full-render均通过；包括实时音频和动画。安静门控连续3次记录busy cores <0.6、CPU PSI avg10≤2、归一化1分钟load≤0.35。浏览器运行期间wall-clock p95个别高于17 ms（最高24.1 ms），原始时间、压力、load和wall值均留在[完整性能报告](reports/v16-integration-performance.json)；验收目标是rAF间隔p95。

## 模型记录

R3实际使用 jarvis gpt-6-astra ultra，在Step 3后因Astra日配额耗尽（$20.18/$20.00，EXIT:1）停止。按用户转接规则，R4由 jarvis gpt-6.1-sol max 接手，仅完成剩余集成验证与发布，没有重做已完成内容。
