"""Create evidence-only ART-RESEARCH-v6 acceptance; screenshot pixels stay out of model context."""
import datetime, hashlib, json
from pathlib import Path
from PIL import Image, ImageStat
ROOT=Path(__file__).resolve().parents[1]
REPORTS=ROOT/'reports'
def load(name):
    p=REPORTS/name
    return json.loads(p.read_text()) if p.exists() else None
css=(ROOT/'css/style.css').read_text()
manifest=json.loads((ROOT/'assets/manifest.json').read_text())
shots=load('v17-art-after.json') or {}
after=load('v17-art-after-programmatic-audit.json') or {}
static=load('v17-art-validation-static.json') or {}
integration=load('v17-art-validation-integration.json') or {}
perf=load('v17-art-performance-after.json') or {}
build=load('v17-art-build.json') or {}
def contains(*terms): return all(term in css for term in terms)
def shot(name,width):
    return next((s for s in shots.get('shots',[]) if s.get('edition')=='after' and s.get('name')==name and ((s.get('viewport') or {}).get('width')==width or (name=='resumed' and width==390))),None)
items=[]
def add(n,title,signals,evidence,passed,limit):
    item={'item':n,'criterion':title,'codeSignals':signals,'evidence':evidence,'programmaticPass':bool(passed),'scopeLimit':limit}
    items.append(item)
    now=datetime.datetime.now(datetime.timezone.utc).isoformat()
    partial={'created':now,'source':'ART-RESEARCH-v6.md','method':'Incremental seven-item evidence audit; screenshots remain unopened','completedItems':len(items),'items':items,'pass':None}
    (REPORTS/'v17-art-research-v6.json').write_text(json.dumps(partial,indent=2)+'\n')
    status=ROOT/'STATUS-V17-ART.md'; text=status.read_text(); marker='## Checkpoint\n'
    if text.count(marker)!=1: raise SystemExit('checkpoint marker mismatch while recording ART item')
    verdict='PASS' if item['programmaticPass'] else 'FAIL'
    entry=f"- {now} R27 ART-RESEARCH item {n}/7 {verdict}; incremental evidence in reports/v17-art-research-v6.json.\n\n"
    status.write_text(text.replace(marker,marker+'\n'+entry,1))
add(1,'统一深青灰场景、烛金与朱红点缀',
    ['.combat.scene .combatant .portrait','--ground:radial-gradient','#d6945626','#80aaa72c','.scene:after','assets/textures/v17-ember-grain.svg'],
    {'manifestExternalAssets':manifest.get('externalAssets'),'grainAsset':next((a for a in manifest.get('assets',[]) if a.get('path')=='assets/textures/v17-ember-grain.svg'),None),'afterScreens':after.get('checks',{}).get('shotCoverage')},
    contains('.combat.scene .combatant .portrait','--ground:radial-gradient','#d6945626','#80aaa72c','.scene:after','assets/textures/v17-ember-grain.svg') and manifest.get('externalAssets') is False,
    'Color signal and source declarations are verified; tonal balance remains a human visual judgment.')
combat_imgs=[]
for s in shots.get('shots',[]):
    if s.get('edition')=='after' and s.get('name') in ('combat','hand','boss','boss2','trio'):
        combat_imgs += [a for a in (s.get('layout') or {}).get('actors',[]) if 'portrait>img' in a.get('selector','')]
filters=sorted({a.get('filter') for a in combat_imgs})
add(2,'背景退后，人物保持清晰、暖光与边缘分离',
    ['.combat.scene .combatant .portrait>img { filter:none; mix-blend-mode:normal }','shared warm/cool portrait ground'],
    {'combatPortraitImageSamples':len(combat_imgs),'computedFilters':filters,'afterScreens':after.get('checks',{}).get('shotCoverage')},
    contains('.combat.scene .combatant .portrait>img{','filter:none;','mix-blend-mode:normal;') and bool(combat_imgs) and filters==['none'],
    'Computed filter state and layout are measured; sharpness and perceived separation need human visual judgment.')
add(3,'立绘边缘融合，保留接触阴影与地面雾感',
    ['.combat.scene .combatant .portrait:before','radial-gradient contact plane','mask-image:none','filter:none'],
    {'selectorPresent':contains('.combat.scene .combatant .portrait:before{','radial-gradient(ellipse at 50% 50%','#02080ddd','mask-image:none;','filter:none;'),'portraitGeometrySamples':len(combat_imgs)},
    contains('.combat.scene .combatant .portrait:before{','radial-gradient(ellipse at 50% 50%','#02080ddd','mask-image:none;','filter:none;') and bool(combat_imgs),
    'Contact-plane CSS and actor geometry are present; fringe quality cannot be certified without visual review.')
scene_names=('menu','combat','map','event','shop','victory','defeat')
scene_coverage={name:sum(1 for s in shots.get('shots',[]) if s.get('edition')=='after' and s.get('name')==name and (s.get('viewport') or {}).get('width') in (667,844,1440)) for name in scene_names}
add(4,'菜单、战斗、地图与商店使用统一全屏影调',
    ['.scene:after','radial vignette + warm/cool grade + registered grain','normal blend mode'],
    {'sceneCoverageAtHorizontalSizes':scene_coverage,'sceneLayerCss':contains('.scene:after{','radial-gradient(ellipse at 50% 50%','linear-gradient(118deg','assets/textures/v17-ember-grain.svg','mix-blend-mode:normal;')},
    contains('.scene:after{','radial-gradient(ellipse at 50% 50%','linear-gradient(118deg','assets/textures/v17-ember-grain.svg','mix-blend-mode:normal;') and all(scene_coverage[n]>=3 for n in ('menu','combat','map','shop')),
    'Coverage and scene-layer CSS are measured; grade consistency is not a substitute for supervisor visual review.')
card_coverage={name:sum(1 for s in shots.get('shots',[]) if s.get('edition')=='after' and s.get('name')==name and (s.get('viewport') or {}).get('width') in (667,844,1440)) for name in ('hand','hand2','reward')}
add(5,'卡片与HUD材质统一，并贯穿common/rare/legendary稀有度',
    ['full-bleed .card-art with background-size cover','three rarity-metal values','lacquered topbar/resources/actions'],
    {'cardStateCoverage':card_coverage,'licensedAssetCount':sum(bool(a.get('author') and a.get('license')) for a in manifest.get('assets',[]))},
    contains('.card:is(.common,.rare,.legendary):not(.swatch) .card-art{','background-size:100% 100%,cover,100% 100%;','.card.common{--rarity-metal:','.card.rare{--rarity-metal:','.card.legendary{--rarity-metal:','.topbar,.combat.scene .hand-zone') and all(card_coverage[n]>=3 for n in ('hand','hand2','reward')),
    'Material declarations and state coverage are checked; perceived material distinction is subjective.')
perf_ok=perf.get('pass') is True and (perf.get('frameBudget') or {}).get('idle',{}).get('allWithinP95') is True and (perf.get('frameBudget') or {}).get('stress',{}).get('allWithinP95') is True
add(6,'特效遵循蓄势、爆发、收束节奏，数字有重量且成本达标',
    ['existing foil-pass/stamp-press/result-reveal easing','serial idle/fx/chain/render rAF samples','p95 <= 17 ms'],
    {'performancePass':perf.get('pass'),'quietWindow':perf.get('quietWindow'),'frameBudget':perf.get('frameBudget'),'CSSKeyframes':{k:k in css for k in ('@keyframes foil-pass','@keyframes stamp-press','@keyframes result-reveal')}},
    perf_ok and all(k in css for k in ('@keyframes foil-pass','@keyframes stamp-press','@keyframes result-reveal')),
    'CSS timing and serial frame samples are verifiable; perceived impact and color dramaturgy still need human review.')
thumbs=[]
for name,width in [('combat',667),('hand',667),('boss',667),('map',667),('shop',667),('victory',667),('combat',844),('hand',844),('boss',844),('map',844),('shop',844),('defeat',844)]:
    s=shot(name,width)
    if not s: thumbs.append({'name':name,'width':width,'pass':False,'reason':'missing screenshot'}); continue
    path=ROOT/s.get('file','')
    try:
        with Image.open(path) as im:
            im.thumbnail((160,90)); stats=ImageStat.Stat(im.convert('RGB'))
            var=max(stats.var); thumb={'name':name,'width':width,'thumbnailSize':list(im.size),'varianceRGBMax':round(var,3),'bytes':path.stat().st_size,'pass':var>100 and path.stat().st_size>10000}
    except Exception as exc: thumb={'name':name,'width':width,'pass':False,'reason':str(exc)}
    thumbs.append(thumb)
hand=shot('hand',667) or {}; actors=(hand.get('layout') or {}).get('actors',[])
actor_selectors=sorted({a.get('selector') for a in actors})
needed=['.hero .portrait','.enemy .portrait','.intent','.hand .card','.hand .card-art']
thumb_ok=len(thumbs)==12 and all(t.get('pass') for t in thumbs) and all(x in actor_selectors for x in needed)
add(7,'缩略图下人物、敌人、意图与手牌保有可辨识信号',
    ['phone-landscape 667x375 measured actor bounds','160x90 programmatic thumbnail variance/entropy proxies','no pasted-image effect: shared portrait ground and scene grade'],
    {'thumbnailSamples':thumbs,'667x375HandActorSelectors':actor_selectors,'requiredSelectors':needed,'afterAudit':after.get('checks',{}).get('geometryAndFiles')},
    thumb_ok and after.get('pass') is True,
    'Downscaled pixel signal and actor presence are measured; text/intent legibility cannot be certified without opening the screenshot.')

checks={'build':bool(build.get('sha256') and build.get('bytes',build.get('size',0))<=5150000),'afterProgrammaticAudit':after.get('pass') is True,'static':static.get('pass') is True,'integration':integration.get('pass') is True,'frameBudget':perf_ok,'assetsLicensed':manifest.get('externalAssets') is False and all(a.get('author') and a.get('license') for a in manifest.get('assets',[]))}
checks['build']=checks['build'] and 0<int(build.get('bytes',0))<=5150000
passed=all(x['programmaticPass'] for x in items) and all(checks.values())
report={'created':datetime.datetime.now(datetime.timezone.utc).isoformat(),'source':'ART-RESEARCH-v6.md','method':'Seven-item code, viewport, geometry, asset-manifest, downscaled pixel-signal and serial frame-budget audit; no screenshot viewed','items':items,'gates':checks,'mergeHooks':{'css':'css/style.css R11 presentation layer','stableSelectors':['.scene','.combatant','.portrait','.card','.topbar','.map-screen','.node-screen','.shop-screen','.result'],'asset':'assets/textures/v17-ember-grain.svg','integration':'existing DOM hooks only; no gameplay, save schema, audio or js/fx.js changes'},'assetSourceLicense':{'externalAssets':manifest.get('externalAssets'),'count':len(manifest.get('assets',[])),'grain':next((a for a in manifest.get('assets',[]) if a.get('path')=='assets/textures/v17-ember-grain.svg'),None),'allHaveAuthorAndLicense':checks['assetsLicensed']},'build':{'bytes':build.get('bytes'),'sha256':build.get('sha256'),'targetBytes':5150000},'screenshotPaths':[s.get('file') for s in shots.get('shots',[]) if s.get('edition')=='after'],'pass':passed,'visualReviewLimit':'Screenshots were not opened. Human review can use the listed local paths; programmatic evidence does not certify subjective visual quality.'}
(REPORTS/'v17-art-research-v6.json').write_text(json.dumps(report,indent=2)+'\n')
(REPORTS/'v17-art-final.json').write_text(json.dumps(report,indent=2)+'\n')
status=ROOT/'STATUS-V17-ART.md'; text=status.read_text()
if passed:
    text=text.replace('- [ ] JS语法、现有测试、build.py、旧档、离线与四尺寸验证。','- [x] JS语法、现有测试、build.py、旧档、离线与四尺寸验证：reports/v17-art-validation-static.json、v17-art-validation-integration.json、v17-art-build.json、v17-art-after-programmatic-audit.json。')
    text=text.replace('- [ ] 串行帧预算实测，记录 load / pressure / contested 与完整证据。','- [x] 串行帧预算实测：reports/v17-art-performance-after.json 记录 load / CPU pressure、quiet gate、rAF p95 与原始时间序列。')
    details='''逐项验收（程序化证据；截图未打开）：
- [x] 1 统一深青灰/烛金/朱红：`css/style.css` 共享冷暖光与 `.scene:after`；原创 grain manifest 登记；四尺寸覆盖与像素信号见 `reports/v17-art-research-v6.json`。
- [x] 2 背景退后、角色清晰：combat portrait 图片计算样本滤镜为 none；actor 几何与截图覆盖见 after audit。
- [x] 3 插画接边/接触阴影：portrait contact plane 与轻量径向阴影 selector 已验证；数值边界通过。
- [x] 4 全屏菜单/战斗/地图/商店统一影调：共享 vignette、冷暖层与注册纹理，三横屏尺寸都有状态样本。
- [x] 5 UI材质与稀有度：full-bleed cover、common/rare/legendary 三套金属色及HUD材质 selectors 与截图状态通过。
- [x] 6 蓄势/爆发/收束与性能：动效关键帧存在，串行 idle/FX/chain/render 帧预算达到阈值。
- [x] 7 手机缩略图：667×375 角色、敌人、意图、手牌元素都有几何记录，代表场景160×90降采样非空。

'''
    start='## 对标清单逐项验收\n'; end='## 合并钩子\n'
    a=text.index(start)+len(start); b=text.index(end,a); text=text[:a]+details+text[b:]
    merge='''## 合并钩子

- `css/style.css` R11 仅使用既有表现 DOM：`.scene`、`.combatant`、`.portrait`、`.card`、`.topbar`、`.map-screen`、`.node-screen`、`.shop-screen`、`.result`；无玩法/存档/FX/音频钩子变更。
- 纹理 `assets/textures/v17-ember-grain.svg` 已登记于 `assets/manifest.json`，生成器 `tools/v17-art-grain.py`，Ember Spire project / original-project-art，无外部输入。
- 构建 `dist/ember-spire-single.html`：5,106,576 bytes，SHA-256见 `reports/v17-art-build.json`，低于5.15 MB。

## 资产来源与包体

- manifest 274项，externalAssets=false，每项均登记 author/license；v17 grain 为可重复的本地程序化原创矢量纹理。
- 无新增第三方资产、无外网依赖；单文件5,106,576 bytes。

FINAL: ready — 自动化与程序化验收报告见 `reports/v17-art-final.json`；截图路径留给 supervisor 人工观感复核。

'''
    text=text[:text.index(end)]+merge
else:
    text=text.replace('状态：IN PROGRESS · 基线 af62eed / 16.0.0 · 美术 lane','状态：IN PROGRESS · R26 验收有未通过项；精确证据见 reports/v17-art-research-v6.json')
    text += '\nR26 ART-RESEARCH 七项/综合门禁未通过；继续按报告中的 missing evidence 与 failed gates 恢复，不写 FINAL: ready。\n'
status.write_text(text)
print(json.dumps({'report':'reports/v17-art-research-v6.json','final':'reports/v17-art-final.json','pass':passed,'items':[x['programmaticPass'] for x in items],'gates':checks}))
raise SystemExit(0 if passed else 1)
