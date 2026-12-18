"""Isolate project-authored event objects from their old medallion plates.
Transparent original SVG geometry; deterministic warm-brass grading."""
from pathlib import Path
from copy import deepcopy
import hashlib,json,xml.etree.ElementTree as ET
ET.register_namespace('', 'http://www.w3.org/2000/svg')
ns='{http://www.w3.org/2000/svg}'
root=Path(__file__).resolve().parents[1]
assets=[]
colours={'#fff2bd':'#d8c492','#ffc570':'#b99b69','#cc7838':'#926a43','#f08b36':'#c09459','#8c331c':'#553b32','#8e3720':'#674333','#fc5e21':'#bb7444','#f9bc62':'#c9ac78','#fff3b9':'#e0c895','#d07b30':'#977044','#ffde83':'#d6bf8c','#f96a28':'#ba7946'}
for event,version in [('pulseforge','v13'),('sealedember','v13'),('pulsechoir','v14'),('loopledger','v14')]:
 source=Path('assets/scenes')/version/(event+'.svg')
 original=ET.parse(root/source).getroot();children=list(original)
 selected={'pulseforge':range(12,26),'sealedember':range(16,26),'pulsechoir':range(8,15),'loopledger':range(8,24)}[event]
 svg=ET.Element(ns+'svg',{'width':'480','height':'480','viewBox':'0 0 480 480'})
 ET.SubElement(svg,ns+'title').text=event+' — original object on the memory altar'
 defs=ET.SubElement(svg,ns+'defs')
 for e in children:
  if e.tag in [ns+'linearGradient',ns+'radialGradient',ns+'defs']:defs.append(deepcopy(e))
 group=ET.SubElement(svg,ns+'g')
 for index in selected:group.append(deepcopy(children[index]))
 assert len(group)>2,event
 text=ET.tostring(svg,encoding='unicode')
 for a,b in colours.items():text=text.replace(a,b)
 path=Path('assets/scenes/v15')/(event+'-object.svg');(root/path).write_text(text)
 assets.append({'id':'scenes.v15.'+event+'-object','path':str(path),'purpose':'Transparent '+event+' object, with scene-matched brass and no medallion or inset backdrop','version':'15.0.0-art','author':'Ember Spire project — original procedural geometry','license':'original-project-art','source':'tools/v15-art-objects.py; isolates and grades project-original '+str(source)+'; original sourceSHA256 '+hashlib.sha256((root/source).read_bytes()).hexdigest(),'sha256':hashlib.sha256(text.encode()).hexdigest(),'bytes':len(text.encode())})
report={'source':'tools/v15-art-objects.py','externalAssets':False,'assets':assets,'totalBytes':sum(a['bytes']for a in assets),'reason':'Final screenshot review found inset plate rectangles and luminous medallions floating above the altar. Retain the original subject geometry as transparent, subdued objects.'}
(root/'reports/v15-art-object-sources.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+chr(10))
print(json.dumps({'assets':len(assets),'bytes':report['totalBytes']}))
