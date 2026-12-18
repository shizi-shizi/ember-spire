# v15 叙事绘景来源与许可

两张资产均由 Ember Spire 项目原创，源程序为 `tools/v15-art-narrative.py`。仅使用手写 SVG 路径、SVG 原生渐变、固定种子雕刻线；未下载、临摹或嵌入任何第三方作品，不含字体、外部链接或远程依赖。

许可沿用项目 `original-project-art`，可随本项目分发、修改、构建为单文件。

- `assets/scenes/v15/memory-shrine.svg`：屋檐、残柱、河雾与石祭台；已有事件记忆图作为台上物件，背景冷光和蜡烛暖光共用色板。
- `assets/scenes/v15/forgotten-ford.svg`：近处残门、渡船与提灯行者、中景石桥和远处忘川阙楼。供幕间过渡及第二幕地图共享。

参考仅限 `ART-RESEARCH-v6.md` 的色板、明暗、接地和分层原则；构图、线稿均为本次原创。CSS 无常驻动画，不触碰 FX 或音频。

## r6 物件接地修正

`tools/v15-art-objects.py` 从项目既有 v13/v14 原创程序化 SVG 中提取物件路径，移除旧底板与发光圆框，统一暗铜与烛光色。新增 `assets/scenes/v15/{pulseforge,sealedember,pulsechoir,loopledger}-object.svg`。保留原对象轮廓，作为祭台上/屋檐下的透明物件。逐项来源、源文件与成品哈希见 `reports/v15-art-object-sources.json` 和 manifest。许可为 `original-project-art`，无第三方素材。
