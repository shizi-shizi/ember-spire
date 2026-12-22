"""Compare the v18 screenshots and v19 implementation to ART-RESEARCH-v6."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
reports=ROOT/'reports'
before=json.loads((reports/'v19-art-before.json').read_text())
after=json.loads((reports/'v19-art-after.json').read_text())
before_px=json.loads((reports/'v19-art-before-audit.json').read_text())
after_px=json.loads((reports/'v19-art-after-audit.json').read_text())
css=(ROOT/'css/style.css').read_text()
manifest=json.loads((ROOT/'assets/manifest.json').read_text())
def shot(doc,name,width): return next((x for x in doc.get('shots',[]) if x.get('name')==name and x.get('viewport',{}).get('width')==width),None)
def rows(doc,name,width,selector): return [x for x in (shot(doc,name,width) or {}).get('layout',{}).get('actors',[]) if x.get('selector')==selector]
def size(doc,name,width,selector,index): return round(min((x['rect'][index] for x in rows(doc,name,width,selector)),default=0),2)
fixes=[]
def fix(key,title,evidence,result,passed): fixes.append({'id':key,'finding':title,'beforeEvidence':evidence,'afterEvidence':result,'passed':bool(passed)})
bcard=[size(before,'hand',w,'.hand .card-art',3) for w in (667,1440)]
acard=[size(after,'hand',w,'.hand .card-art',3) for w in (667,1440)]
fix('card-face','手牌卡图容器压扁成条带，失去完整稀有度卡面',{'minHeight667_1440':bcard},{'minHeight667_1440':acard},all(v>=34 for v in acard))
bwidth=size(before,'trio',667,'.enemy .portrait',2);awidth=size(after,'trio',667,'.enemy .portrait',2);bh=size(before,'trio',667,'.enemy .portrait',3);ah=size(after,'trio',667,'.enemy .portrait',3)
bf=[x.get('font') for x in rows(before,'trio',667,'.intent')];af=[x.get('font') for x in rows(after,'trio',667,'.intent')]
fix('combat-readability','三敌剪影偏小，意图信息层级细弱',{'enemyMin':[bwidth,bh],'intentFontPx':bf},{'enemyMin':[awidth,ah],'intentFontPx':af},awidth>bwidth and ah>bh and len(af)==3 and all(float(x[:-2])>=11 for x in af))
for w in (667,1440):
 bw=size(before,'map',w,'.map-scroll',2);aw=size(after,'map',w,'.map-scroll',2)
 fix('map-main-'+str(w),'路线中心区受侧栏挤压',{'scrollWidth':bw},{'scrollWidth':aw},aw>bw)
bs=size(before,'shop',667,'.shop-items article',2);ass=rows(after,'shop',667,'.shop-items article');aw=min((x['rect'][2] for x in ass),default=0)
fix('shop-main','商品卡面较小，货架主区偏窄',{'itemWidth':bs},{'itemWidth':round(aw,2)},aw>bs)
bi=rows(before,'event',1440,'.node-illustration');ai=rows(after,'event',1440,'.node-illustration');bt=rows(before,'event',1440,'.node-screen>section');at=rows(after,'event',1440,'.node-screen>section');bcards=rows(before,'event',1440,'.node-options>.choice');acards=rows(after,'event',1440,'.node-options>.choice')
before_story={'illustrationWidth':bi[0]['rect'][2] if bi else 0,'storyWidth':bt[0]['rect'][2] if bt else 0,'choiceHeightMin':min((x['rect'][3] for x in bcards),default=0),'choiceFontMin':min((float(x['font'][:-2]) for x in bcards),default=0)}
after_story={'illustrationWidth':ai[0]['rect'][2] if ai else 0,'storyWidth':at[0]['rect'][2] if at else 0,'choiceHeightMin':min((x['rect'][3] for x in acards),default=0),'choiceFontMin':min((float(x['font'][:-2]) for x in acards),default=0)}
fix('story-main','事件插画与叙事维持并列主体，放大选项面积与文字层级',before_story,after_story,bool(ai and at and bt and before_story['illustrationWidth'] and before_story['storyWidth']) and after_story['illustrationWidth']>=before_story['illustrationWidth']*.98 and after_story['storyWidth']>=before_story['storyWidth']*.98 and len(acards)>=3 and after_story['choiceHeightMin']>=84 and after_story['choiceFontMin']>=17)
bj=rows(before,'victory',667,'.journey-hero');aj=rows(after,'victory',667,'.journey-hero')
fix('settlement-focus','胜利结算的主体立绘占比偏弱',{'heroBox':bj[0]['rect'][2:4] if bj else None},{'heroBox':aj[0]['rect'][2:4] if aj else None},bool(bj and aj) and aj[0]['rect'][2]>bj[0]['rect'][2])
bn=rows(before,'codex',667,'.folio-nav');an=rows(after,'codex',667,'.folio-nav')
fix('codex-hierarchy','图鉴分类层级不够突出',{'nav':bool(bn)},{'navRect':an[0]['rect'] if an else None,'inHeader':(shot(after,'codex',667) or {}).get('interaction',{}).get('navInsideHeader')},bool(an) and bool((shot(after,'codex',667) or {}).get('interaction',{}).get('navInsideHeader')) and len(an)==1)
bc=[x for name in ('combat','boss','trio') for x in ((shot(before,name,667) or {}).get('layout',{}).get('costly',[]))]
ac=[x for name in ('combat','boss','trio') for x in ((shot(after,name,667) or {}).get('layout',{}).get('costly',[]))]
fix('compositor-cost','战斗状态光晕有模糊和 screen 混合成本',{'activeScreenBlendInstances':len(bc),'examples':bc[:6]},{'activeScreenBlendInstances':len(ac),'examples':ac[:6]},len(ac)==0)
coverage={n:bool(shot(after,n,667) and shot(after,n,844) and shot(after,n,1440)) for n in ('menu','combat','map','event','shop','reward','victory','defeat','codex','bestiary')}
bossCoverage={n:all(shot(after,n,w) and not shot(after,n,w).get('layout',{}).get('costly') for w in (667,844,1440)) for n in ('boss','boss2')}
clean=after_px.get('pass') is True and all(not x['layout'].get('outside') and not x['layout'].get('hits') and not x['layout'].get('overflow') for x in after.get('shots',[]))
asset_ok=manifest.get('externalAssets') is False and all(x.get('author') and x.get('license') for x in manifest.get('assets',[]))
validation=json.loads((reports/'v19-art-validation-all.json').read_text()) if (reports/'v19-art-validation-all.json').exists() else {}
budget=json.loads((reports/'v19-art-performance.json').read_text()) if (reports/'v19-art-performance.json').exists() else {}
build=json.loads((reports/'v19-art-build.json').read_text()) if (reports/'v19-art-build.json').exists() else {}
gates={'beforePixelGeometry':before_px.get('pass') is True,'afterPixelGeometry':after_px.get('pass') is True,'allRequiredScenesAtAllLandscapeSizes':all(coverage.values()),'afterOfflineAndNoPageOrRequestErrors':not after.get('errors') and not after.get('external') and not after.get('failed'),'afterGeometryClear':clean,'allManifestAssetsHaveSourceLicense':asset_ok,'singleFileBelow5300000Bytes':0<int(build.get('bytes',0))<=5300000,'existingTestsAndLegacyPass':validation.get('pass') is True,'rAFFrameBudget':budget.get('pass') is True and (budget.get('frameBudget') or {}).get('idle',{}).get('allWithinP95') is True and (budget.get('frameBudget') or {}).get('stress',{}).get('allWithinP95') is True}
checks=[
 {'item':1,'criterion':'全线统一深青灰场景、暖金烛光和朱砂点缀','passed':all(t in css.lower() for t in ('--bg:#101715','--ember:#e99755','--red:#d36548')) and asset_ok},
 {'item':2,'criterion':'冷暗背景退后，人物保持清晰并有同源暖光','passed':all(t in css for t in ('.combat.scene .combat-ambient:before','.combat.scene .combatant .portrait>img','.combat.scene .combatant .portrait{'))},
 {'item':3,'criterion':'角色与敌人有接触阴影及前中后层次','passed':all(t in css for t in ('.combat.scene .combatant .portrait:before','.scene-layer.far','.scene-layer.middle','.scene-layer.near'))},
 {'item':4,'criterion':'全屏颗粒、暗角和色调覆盖菜单/战斗/地图/商店','passed':all(t in css for t in ('.scene:after','v17-ember-grain.svg','radial-gradient(ellipse 78% 70%')) and all(coverage[n] for n in ('menu','combat','map','shop'))},
 {'item':5,'criterion':'卡面插画满幅，普通/稀有/传说金属颜色一致','passed':fixes[0]['passed'] and all(t in css for t in ('.card.common{--rarity-metal:','.card.rare{--rarity-metal:','.card.legendary{--rarity-metal:'))},
 {'item':6,'criterion':'滤镜/混合/阴影成本受控并通过真实帧预算','passed':fixes[-1]['passed'] and gates['rAFFrameBudget']},
 {'item':7,'criterion':'小图中角色、敌人剪影、意图、手牌有几何可读尺度','passed':clean and len(rows(after,'trio',667,'.enemy .portrait'))==3 and len(rows(after,'trio',667,'.intent'))==3 and len(rows(after,'hand',667,'.hand .card-art'))>=3},
 {'item':8,'criterion':'一二幕Boss战各尺寸有专属构图与分幕光色，且不依赖昂贵混合/模糊','passed':all(bossCoverage.values()) and all(t in css for t in ('.combat.scene.boss-battle .combat-ambient:before','.combat.scene.boss-battle.act2 .combat-ambient:before','.combat.scene.boss-battle .battlefield:after'))}]
report={'created':after.get('created'),'source':'ART-RESEARCH-v6.md','method':'Pillow screenshot geometry/pixel signals, computed styles, captured layout, asset manifest, offline capture, and external verification JSON; screenshot pixels were never viewed or attached.','beforeCoverage':before_px.get('coverage'),'afterCoverage':after_px.get('coverage'),'sceneCoverage':coverage,'bossCoverage':bossCoverage,'priorityFixes':fixes,'researchChecklist':checks,'gates':gates,'pass':all(x['passed'] for x in fixes+checks) and all(gates.values()),'visualReviewLimit':'Numerical tests cannot certify subjective composition. Supervisor can inspect the listed local shot paths.'}
out=reports/'v19-art-research-v6.json';out.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'report':out.relative_to(ROOT).as_posix(),'fixes':len(fixes),'fixesPassed':sum(x['passed'] for x in fixes),'researchChecks':len(checks),'researchPassed':sum(x['passed'] for x in checks),'gates':gates,'pass':report['pass']}))
