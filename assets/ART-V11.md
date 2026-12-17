# 《烬塔》v11 美术来源与制作记录

本轮只引入项目原创程序化绘景与 CSS 材质；没有下载、购买或生成任何外部图像，没有新增字体、音频或联网依赖。既有资产的来源、作者和许可继续保留。

| 产物 | 来源与加工 | 作者 / 许可 |
| --- | --- | --- |
| `scenes/combat-composite-act2.webp` | 保留的项目原图 `scenes/act2-art5.webp`；离线重建深青灰调色，远庭/中桥/近阶三层空气透视，暖金桥灯和水面反射，原创透视石阶、破损栏杆和石面颗粒。保持 1600×642 和既有路径。 | Ember Spire project；`original-project-art`，底图原有 AI-assisted original generation 来源不变。 |
| `css/style.css` v11 样式 | CSS 原创油纸、旧铜、朱砂、深青灰材质；沿用 v10 的 64×64 fibre 内嵌纹理。 | Ember Spire project；`original-project-art`。 |

复现：在本 lane 根目录执行 `python3 tools/v11-art-assets.py`，依赖 Pillow、NumPy、SciPy。种子 22192 固定；脚本校验未加工底图 SHA-256 后重建，避免重复有损编码。脚本只写当前 lane 的对应场景、manifest、自己的报告和对照图。

`assets/manifest.json` 记录实际文件 SHA-256、字节数、原图 SHA-256、尺寸、来源和许可；`generatedArt` 同步，`embeddedArt` 未新增条目。第二幕场景烘焙成既有单张 WebP，运行时没有新增 DOM、动画、请求或图片解码数量。未修改 28 张立绘，避免无意义重复编码和包体增长；人物与场景的同源光、脚底遮挡和接触阴影由表现层 CSS 调整。

对照原图：`shots/v11-art/assets/act2-before-after.jpg`。准确包体增量见 `reports/v11-art-assets.json`；整包大小由最终 build 验证记录。
