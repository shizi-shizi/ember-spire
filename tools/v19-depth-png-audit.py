#!/usr/bin/env python3
import json, struct, sys, zlib
from pathlib import Path

def decode(path):
 data=Path(path).read_bytes(); assert data[:8]==b'\x89PNG\r\n\x1a\n', path
 pos=8; chunks=[]; width=height=depth=color=None
 while pos<len(data):
  n=struct.unpack('>I',data[pos:pos+4])[0]; kind=data[pos+4:pos+8]; payload=data[pos+8:pos+8+n]; pos+=12+n
  if kind==b'IHDR': width,height,depth,color,_,_,interlace=struct.unpack('>IIBBBBB',payload); assert interlace==0
  elif kind==b'IDAT': chunks.append(payload)
  elif kind==b'IEND': break
 assert depth==8 and color in (2,6), (depth,color)
 bpp=4 if color==6 else 3; raw=zlib.decompress(b''.join(chunks)); stride=width*bpp
 prev=bytearray(stride); idx=0; total=total2=samples=nonzero=0
 for _ in range(height):
  filt=raw[idx]; idx+=1; cur=bytearray(raw[idx:idx+stride]); idx+=stride
  for x in range(stride):
   a=cur[x-bpp] if x>=bpp else 0; b=prev[x]; c=prev[x-bpp] if x>=bpp else 0
   if filt==1: cur[x]=(cur[x]+a)&255
   elif filt==2: cur[x]=(cur[x]+b)&255
   elif filt==3: cur[x]=(cur[x]+((a+b)//2))&255
   elif filt==4:
    p=a+b-c; pa=abs(p-a); pb=abs(p-b); pc=abs(p-c); cur[x]=(cur[x]+(a if pa<=pb and pa<=pc else b if pb<=pc else c))&255
   else: assert filt==0
  for x in range(0,stride,bpp*8):
   lum=(cur[x]*299+cur[x+1]*587+cur[x+2]*114)//1000; total+=lum; total2+=lum*lum; samples+=1; nonzero+=lum>0
  prev=cur
 mean=total/samples; variance=max(0,total2/samples-mean*mean)
 return {'width':width,'height':height,'bytes':len(data),'meanLuma':round(mean,3),'lumaVariance':round(variance,3),'nonzeroSamples':nonzero,'sampleCount':samples}

source=Path(sys.argv[1]); report=json.loads(source.read_text()); items=[]
assert report.get('pass'), 'capture did not pass: '+str(report.get('error','unknown'))
assert report.get('rotationRecovery',{}).get('restored') is True
for shot in report.get('screenshots',[]):
 metrics=decode(shot['path']); assert (metrics['width'],metrics['height'])==(shot['width'],shot['height'])
 assert metrics['lumaVariance']>100 and metrics['nonzeroSamples']>100, shot['path']
 g=shot['geometry']; vw,vh=g['viewport']; assert [vw,vh]==[shot['width'],shot['height']]
 if shot['label'].startswith('portrait-block'):
  assert g['rotationOverlay'] and not g['rotationOverlay']['hidden'] and g['app']['inert']
  assert g['rotationOverlay']['x']>=-1 and g['rotationOverlay']['y']>=-1
  assert g['rotationOverlay']['x']+g['rotationOverlay']['width']<=vw+1 and g['rotationOverlay']['y']+g['rotationOverlay']['height']<=vh+1
 elif shot['label'].startswith('rotation-recovered') or shot['label'].startswith('landscape-'):
  assert g['document'][0]<=vw+1 and g['rotationOverlay']['hidden'] and not g['app']['inert']
  assert g['app']['x']>=-1 and g['app']['x']+g['app']['width']<=vw+1
 items.append({'path':shot['path'],**metrics})
assert len(items)==5 and {(x['width'],x['height']) for x in items}=={(667,375),(844,390),(1440,900),(390,844)}
result={'pass':True,'captureReport':str(source),'screenshots':items,'rotationRecovery':report['rotationRecovery']}
output=Path(sys.argv[2]); output.write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({'pass':True,'captures':len(items),'output':str(output),'minVariance':min(x['lumaVariance'] for x in items),'rotationRecovery':result['rotationRecovery']}))
