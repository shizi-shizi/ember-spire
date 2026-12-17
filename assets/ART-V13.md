# 烬塔 · v13 美术来源与许可

12 件新增文件均为项目自制，作者 Ember Spire project，许可 `original-project-art`。文件路径、字节数、来源、原图哈希、成品 SHA-256、尺寸与许可见 [manifest.json](manifest.json) 的 `13.0.0-art` 条目。制作工具为 [v13-art-assets.py](../tools/v13-art-assets.py)。没有新增下载、第三方图库、模型生成、联网字体或音频。

| 目录 | 文件名（均为 SVG） | 画稿和生成方式 |
| --- | --- | --- |
| cards/v13 | emberpulse、cinderloom、ashweave、returnflame、cinderkey、emberrake | 原创 320 × 168 路径画。分别以双拍火线、交织铜盾、火卷、回火双箭、窑钥和逆刃为主体。远山、轮刻、火星用固定种子生成。 |
| icons/v13 | salvagescale、embercasket | 原创 64 × 64 铜秤、朱扣木匣。留出小尺寸负形，图鉴、商店、战斗和掉落共用。 |
| scenes/v13 | pulseforge、sealedember | 原创 480 × 480 炉砖、木架、砧锤、柜面、余火和投影，秤沿用遗物轮廓。 |
| actors/v13 | kilnlistener、ashlock | 在项目原有 `portraits-ai/candle.webp` 和 `portraits-ai/archivist.webp` 上程序化加绘。保留原图此前的 AI 辅助生成来源与许可。前者加铜耳、风巾、背鼓和绑腿，后者加收纳火种的铁锁、链条、玄面和冠饰。Pillow 离线绘制、双向边光、透明边缘羽化，等比缩小到 168 像素宽，嵌入单张透明 WebP，运行时不叠加第二张人物图。 |

图鉴、地图、结算和周挑战复用项目现有图标、场景、角色和纸纹。材质、遮罩、明暗及动画来自本轮原创 CSS。对标仅参考视觉原则，没有使用其他游戏画面、角色、图标或代码。

在本 lane 根目录运行 `python3 tools/v13-art-assets.py` 可用 Pillow 重建 12 件资产并更新清单，`node --test tests/assets.test.cjs` 检查哈希及引用。脚本不修改原始 WebP，打包不启用立绘缩放。不同版本 libwebp 的编码结果可能不同。
