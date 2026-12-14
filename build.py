#!/usr/bin/env python3
"""Bundle local scripts, CSS, and original SVGs into an offline portable twin."""
import argparse,base64,json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parent

def uri(path):
 p=ROOT/path
 if not p.is_file(): raise FileNotFoundError(path)
 mime='image/svg+xml' if p.suffix=='.svg' else 'application/octet-stream'
 return 'data:'+mime+';base64,'+base64.b64encode(p.read_bytes()).decode()

def build(entry='index.html',output='dist/ember-spire-single.html'):
 html=(ROOT/entry).read_text()
 assets={p.relative_to(ROOT).as_posix():uri(p.relative_to(ROOT)) for p in sorted((ROOT/'assets').rglob('*.svg'))}
 def css(m):
  s=(ROOT/m[1]).read_text()
  return '<style>\n'+s+'\n</style>'
 html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',css,html)
 def script(m):
  s=(ROOT/m[1]).read_text();s=re.sub(r'(?m)^//# sourceMappingURL=.*$','',s)
  return '<script>\n'+s.replace('</script','<\\/script')+'\n</script>'
 html=re.sub(r'<script src="([^"]+)"></script>',script,html)
 html=re.sub(r'href="(assets/[^"]+\.svg)"',lambda m:'href="'+assets[m[1]]+'"',html)
 resolver='<script>window.__ASSETS__='+json.dumps(assets,ensure_ascii=False,separators=(',',':'))+';</script>'
 notices={name:(ROOT/'vendor'/name).read_text() for name in ['LICENSES.md','TSPARTICLES-LICENSE','TONE-LICENSE.md','TONE-BUNDLE-NOTICES.txt']}
 notice_json=json.dumps(notices,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
 license_block='<script type="application/json" id="runtime-notices">'+notice_json+'</script>'
 html=html.replace('<body>','<body>'+license_block+resolver)
 out=ROOT/output;out.parent.mkdir(exist_ok=True);out.write_text(html)
 print(str(out.relative_to(ROOT))+' · '+str(len(html.encode()))+' bytes · '+str(len(assets))+' SVGs embedded')
 return out
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--entry',default='index.html');parser.add_argument('--output',default='dist/ember-spire-single.html');args=parser.parse_args();build(args.entry,args.output)
