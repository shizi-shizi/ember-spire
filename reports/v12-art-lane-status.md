# 《烬塔》v12 美术深化线

FINAL: ready

[单文件验证包](shots/v12-art/ember-spire-single.html) · [v11 与 v12 对照](shots/v12-art/compare/highlights.jpg) · [验收汇总](reports/v12-art-final.json)

## 范围与基线
- 基线：v11 / c5b0ffe / 11.0.0；131 牌、54 遗物、33 事件、31 敌人、3 角色；schema 3。
- 单文件基线 4,713,697 B；平衡基线 28.25%。只改当前 lane 的美术资产、CSS、表现层及专用工具/报告。
- 已阅读 STATUS.md、INTERFACES.md、ART-RESEARCH-v6.md。

## 验收进度
- [x] 建立工作记录与范围约束
- [x] 四尺寸 v11 截图逐张自查，记录 5–8 个最明显问题
- [x] 新内容、满幅卡面与材质
- [x] 地图、奖励、宝箱、商店
- [x] 图鉴、成就与结算
- [x] 同源光、接触阴影与前景遮挡
- [x] r2 四尺寸 after 47 幅逐张检查。r3 修正了桌面奖励空白与截字、窑卒笠沿和符纸材质，补充遗物印、敌人详情。
- [x] r3 最终包复核、截图与逐项对标
- [x] r3 语法、现有测试、构建、离线、旧档、旋转。沿用内容未变的引擎和固定种子报告，重验涉及表现层和单文件的项目。
- [x] 性能。r2 的 844×390 render p95 为 33.3 ms（reports/v12-art-performance-r2.json）。r3 沿用相同脚本，重绘降至 16.8 ms，8 组均达标。
- [x] 三种横屏各核验 6 个战斗状态，切换目标、燃牌、攻击、格挡及转屏后结束回合，显示与引擎一致。竖屏空格不结算。

## 截图自查与修改
r2 复用 r1 的 v11 离线原图 shots/v12-art/before/、reports/v12-art-before.json、哈希与引擎检查。逐张查看 667×375、844×390、1440×900 各 13 幅及 390×844 旋转引导共 40 幅。菜单与竖屏引导基线完整。修正清单如下。

1. 窑心铭、拾薪断、回炉成垒在奖励和手牌只有底色，既有卡图被截在上半截，小屏描述挤到脚注。
2. 余烬回环、回薪扣都显示同一钩形符号，搬灰窑卒与旧立绘难辨。
3. 二幕人物脚下缺少贴地暗部和前景雾，暖光与背景水岸分离。
4. 地图大面积交叉等距虚线，当前路线与未走路线相混，节点像平面按钮。
5. 奖励光环与标题相穿，宝箱仅有剪影，商店价格和遗物题签层级弱。
6. 图鉴缺分区导视，成就页大量低对比等宽文本，解锁进度仅数字。
7. 结算成就通知覆盖击破、燃牌，小屏全屏键单独换行，桌面战绩缺少主次。

## 资产来源与许可
tools/v12-art.py 自制 5 张回炼与转化卡图、5 枚遗物印、灯匣与前景芦石 SVG。搬灰窑卒基于项目 kiln.webp 以 Pillow 调色、编织斗笠与绳符、压暗笠下投影后合成 176×352 WebP 嵌入独立 SVG。登记于 assets/manifest.json，许可随来源。CSS 沿用 --fibre 纸纹。

## 改动与对标验收

基线哈希清单中的变更为 css/style.css、js/ui.js 和 assets/manifest.json。新增资源在 assets/{cards,icons,scenes,actors}/v12/。工具为 tools/v12-art.py 与 tools/v12-art-*。运行文件逐项哈希与报告索引见 [汇总](reports/v12-art-final.json)。

| ART-RESEARCH-v6 对齐项 | 最终画面与验证 |
| --- | --- |
| 1 统一色板 | 冷青灰水岸、烛金印记、朱砂可达节点。未冷的炉印与窑心铭复用火纹，回薪扣为双菱印，余烬回环为回旋火印。 |
| 2 背景后退 | 保留双幕冷雾远山，灯笼与炉口作局部暖光，人物和意图保留明锐边缘。 |
| 3 接地与遮挡 | 鞋前芦石、渐隐水雾、椭圆暗部与暖反光同层。搬灰窑卒的斗笠投影、炉绳与朱符随甲片一起采样。 |
| 4 全屏调色 | 菜单、战斗、地图和烬市上保持颗粒与暗角。地图用曲线、铜边节点、青色足迹及暖金可选路径分层。 |
| 5 UI 材质 | 满幅卡图保留纸纹。普通、稀有、传说分别用浅金属、青玉、双金框，升级留朱边。灯匣有透视、铜箍、火印和投影，奖励压低题头背光，烬市突出价格。 |
| 6 动作节奏 | 保留原出牌、击中与收势钩子。选牌与奖励扫光用 520 ms 的渐入、峰值与淡出，尊重减少动态设置。只给下一步路径流光。实测含 FX、连击及重绘。 |
| 7 手机辨识 | 667 与 844 缩图可辨敌我、意图、手牌与路线。三张回炼奖励完整显示规则。紧凑手牌长文仍会省略，再点或长按可看详情、升级对比与协同标签。图鉴有状态、敌人、遗物三章。成就采用明暗奖章与进度条，结算分列战绩，成就通知移至左下。 |

## 截图与包体

- 已逐张对照 [before](shots/v12-art/before/) 40 幅与 [after](shots/v12-art/after/) 47 幅。667×375、844×390、1440×900 各 15 幅成图，另有 390×844 旋转引导与恢复图。resumed-390.png 以初始宽度命名，实图 844×390。三横屏另看 [敌人和遗物详情](shots/v12-art/details/) 6 幅。
- [对照图](shots/v12-art/compare/) 左 v11，右本线。各宽度 1–4 为同场景，5 为新增事件与图鉴视图。原图尺寸和 SHA-256 由 tools/v12-art-review.py 核验。桌面奖励初次截图背景尚未就绪，已等待 CSS 图片解码与动效稳定后补拍，见 [补拍记录](reports/v12-art-reward-check.json)。早期 inspect 为中断的过程记录，最终以 [after](reports/v12-art-after.json) 和 [交互报告](reports/v12-art-interaction.json) 为准。
- python3 build.py --output shots/v12-art/ember-spire-single.html --report reports/v12-art-build.json 生成 4,791,389 B，较基线增加 77,692 B（1.65%）。13 个新 SVG 原始共 54,731 B，含窑卒内嵌 WebP。另有 Base85 编码及压缩后的 CSS 和 UI 增量。221 个唯一资源、21 个别名，见 [构建报告](reports/v12-art-build.json)。
- SHA-256 为 `5fc7783bc29379634848cb38a17db6cb6da2813643655d2001f565e4e82b6708`。仅生成本线验证包。

## 验证结果

| 检查 | 结果 |
| --- | --- |
| [静态与现有测试](reports/v12-art-validation-static.json) | 129 个 JS/CJS 语法、20 个 Python AST、2/2 现有测试、242 项资源哈希（207 SVG、35 WebP）、49 个受保护文件通过。 |
| [引擎](reports/v12-art-validation-engine.json) 与 [平衡](reports/v12-art-balance.json) | 70/70 引擎、11/11 卡牌、28/28 深度规则。核对输入哈希后沿用原模拟。固定种子 1,200 局 339 胜，28.25%，超时 0，角色差 11.5 个百分点，与 v11 一致。 |
| [离线旧档](reports/v12-art-legacy.json) | 无头 Chromium 160.0.8195.19 以 file 协议验证文件夹版、单文件版。v1–v11 含 v2.1 共 12 种来源，56 个迁移与继续游玩用例。页面错误、外网请求、失败请求均为 0。 |
| [交互](reports/v12-art-interaction.json) | 单文件三横屏共 18 次状态核对，敌人意图、生命、格挡、能量及手牌与引擎一致。竖屏提示和输入暂停、转回横屏继续、三章跳转通过。131 张牌共 262 种形态，119 个不同卡图地址全部解码。 |
| [性能](reports/v12-art-performance.json) | 沿用 v11 两个手机横屏、四种状态，串行测量。DPR 1，声音开启，每项 5.2 秒。按待机 / FX / 连击 / 重绘顺序，667×375 的 rAF p95 为 16.8 / 16.7 / 16.7 / 16.8 ms，844×390 为 16.7 / 16.8 / 16.8 / 16.8 ms。此项基于帧时间戳，非真机数据。桌面验画面及操作，竖屏验暂停。 |

## 合并钩子
- 保留玩法、存档、音频和 js/fx.js；不改版本号。
- UI 表现层 portraitOf、routeLine、data-route、data-plate、data-stock 与 .spoils。保留 .map-connections path / .map-node / .portrait img，FX 只需沿用原挂点。
- js/ui.js 按函数合并。battle() 将顶栏、回合标题、遗物、战场、提示和手牌交给 paintBattle，WeakMap 按场景比较源标记。换战斗、场景、紧凑布局或教程时整体重建。FX 生成的气氛层与未变区域可跨 render 保留，仍按原顺序调用 E.fx.afterRender。合并其他线时避免同一节点重复挂载。若深度线扩展战斗显示，把动态字段放进对应区域并复测。
- 卡牌按 data-card-id 查 --card-illustration，卡面将协同标签留给详情，完整文本和 aria-label 仍由 E.cardText 提供。合并新增 ID 时补图并运行 tools/v12-art-interaction.cjs 检查解码。地图 data-route 取 next、taken、branch，沿用 E.canVisit。灯匣和未冷的炉印由 data-plate 选择绘景。
- 图鉴增加 .folio-nav 章节跳转与敌人名录，成就 .honours、data-medal 与 progress，结算 .journey-line。均只读取既有字段。
- 四线统一整合时由整合者更新产品版本和正式发布 checkpoint。
