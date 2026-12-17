# 《烬塔》v10 静态美术来源

本轮由 Ember Spire 项目在既有素材上编写离线生成程序与 CSS。没有引入第三方图片、字体、音视频或远程依赖。完整 SHA-256、作者、来源、许可标识和处理方式见 [manifest.json](manifest.json)。原有许可随原作保留。

| 范围 | 来源与加工 | 许可标识 |
| --- | --- | --- |
| portraits-ai 下 28 个 WebP | v9 已获准的项目立绘。保留原始生成记录与 v9 输入哈希。局部手绘遮罩、边缘颜色回填、羽化、金色主光和青灰反射光，按原尺寸重新编码 | supervisor-approved-ai-generated |
| scenes/combat-composite-act1.webp、act2.webp | 以项目已收录的 act1-art5.webp 与 act2-art5.webp 为源，重采样分层调色，生成河雾、暗角、纸粒，不包含 UI。分别记录源图哈希 | original-project-art |
| cards/v7 下 108 个 SVG | v9 同名矢量画的原有主体。按各自哈希生成山脊、落日和火星，重排图层 | original-project-art |
| css/style.css 的 --fibre | 以种子 101 生成 64×64 透明 WebP，作为内嵌纹理单列于 embeddedArt。金属、漆面、接地暗核、薄雾、联动双环与旋转提示由 CSS 绘制，塔影沿用项目 pagoda.svg | original-project-art |

使用 Pillow、NumPy、SciPy 运行 `python3 tools/v10-art.py <原版v9的assets目录>`。在本副本内可用 `.tools/art-r3/src` 作为输入。脚本只读输入目录，覆盖当前副本的衍生文件和清单。使用未加工的 v9 输入可避免重复有损转码。打包仅需原有的 `python3 build.py`。
