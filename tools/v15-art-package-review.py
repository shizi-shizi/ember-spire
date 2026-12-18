"""Audit final screenshot evidence and create an entirely local comparison viewer."""
import hashlib,json
from pathlib import Path
from PIL import Image
root=Path('shots/v15-art')
sets={edition:json.loads(Path(f'reports/v15-art-{edition}.json').read_text()) for edition in ['before','after']}
report={'baseline':'v14 f52dd4e / 14.0.0','paired':[],'auditedControls':0,'errors':[],'pass':False}
for edition,data in sets.items():
    assert hashlib.sha256(Path(data['input']).read_bytes()).hexdigest()==data['sha256']
    assert data['rotation'] and data['portraitBlocked'] and data['resume']
    assert not (data['errors'] or data['external'] or data['failed'])
    for shot in data['shots']:
        assert hashlib.sha256(Path(shot['file']).read_bytes()).hexdigest()==shot['sha256']
        assert Image.open(shot['file']).size==(shot['viewport']['width'],shot['viewport']['height'])
        if edition=='after':
            layout=shot['layout'];assert not (layout['outside'] or layout['hits'] or layout['overflow']),shot
            report['auditedControls']+=layout['checked']
for before in sets['before']['shots']:
    after=next(s for s in sets['after']['shots'] if s['name']==before['name'] and s['viewport']==before['viewport'])
    report['paired'].append({'scene':before['name'],'viewport':before['viewport'],'before':before['file'],'after':after['file'],'changed':before['sha256']!=after['sha256']})
assert len(report['paired'])==50
report['pass']=True
Path('reports/v15-art-screenshot-audit.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
pairs=[dict(x,before=str(Path(x['before']).relative_to(root)),after=str(Path(x['after']).relative_to(root))) for x in report['paired']]
html='''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>烬塔 v14 / v15 美术对照</title><style>
*{box-sizing:border-box}body{margin:0;background:#09171e;color:#f3d9ad;font:15px system-ui}header{padding:16px 24px;background:#152830;border-bottom:1px solid #a38860;display:flex;gap:20px;align-items:center;flex-wrap:wrap}h1{font:600 20px Georgia;margin:0}select{padding:8px;background:#102129;color:#f3d9ad;border:1px solid #a38860}main{padding:20px}#stage{position:relative;margin:0 auto;max-width:1440px;background:#061017;line-height:0;overflow:hidden}img{display:block;width:100%;height:auto}#over{position:absolute;inset:0;clip-path:inset(0 0 0 50%)}#divider{position:absolute;top:0;bottom:0;left:50%;width:2px;background:#f8d38b;pointer-events:none}label{display:flex;gap:10px;align-items:center}#labels{display:flex;justify-content:space-between;margin:10px auto;max-width:1440px;color:#bfcbbf}input{width:220px}p{color:#a8bcb9;margin:8px 0}
</style><header><h1>烬塔 · 美术对照</h1><label>尺寸 <select id="size"></select></label><label>画面 <select id="scene"></select></label><label>对照位置 <input id="slider" type="range" min="0" max="100" value="50"></label></header><main><p>相同种子与界面状态；拖动分割线查看变化。所有图片均来自本地离线构建。</p><div id="labels"><span>← v14 基线</span><span>v15 美术 →</span></div><div id="stage"><img id="before" alt="v14基线"><div id="over"><img id="after" alt="v15美术"></div><i id="divider"></i></div></main><script>
const pairs=PAIRS;const $=s=>document.getElementById(s),sizes=[667,844,1440,390];$('size').innerHTML=sizes.map(w=>`<option value="${w}">${w} px</option>`).join('');function refresh(){const old=$('scene').value;const rows=pairs.filter(x=>x.viewport.width==$('size').value);$('scene').innerHTML=rows.map(x=>`<option>${x.scene}</option>`).join('');if(rows.some(x=>x.scene===old))$('scene').value=old;show()}function show(){const p=pairs.find(x=>x.viewport.width==$('size').value&&x.scene==$('scene').value);$('before').src=p.before;$('after').src=p.after;$('stage').style.maxWidth=p.viewport.width+'px'}$('size').onchange=refresh;$('scene').onchange=show;$('slider').oninput=e=>{$('over').style.clipPath=`inset(0 0 0 ${e.target.value}%)`;$('divider').style.left=e.target.value+'%'};refresh();
</script></html>'''.replace('PAIRS',json.dumps(pairs,ensure_ascii=False))
(root/'compare.html').write_text(html)
print(json.dumps({'pairs':len(pairs),'controls':report['auditedControls'],'pass':report['pass']}))
