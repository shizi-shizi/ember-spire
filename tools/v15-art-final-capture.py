"""Capture four viewports serially, keeping resumable per-size reports."""
import hashlib,json,os,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
os.chdir(root)
target='shots/v15-art/ember-spire-single.html'
sha=hashlib.sha256(Path(target).read_bytes()).hexdigest()
parts=[]
for width in [667,844,390,1440]:
 report=Path(f'reports/v15-art-after-{width}.json')
 previous=json.loads(report.read_text())if report.exists()else {}
 if previous.get('sha256')!=sha or previous.get('error')or not previous.get('shots'):
  env=dict(os.environ,ART_WIDTH=str(width),ART_REPORT=str(report))
  subprocess.run(['node','tools/v15-art-shots.cjs','after',target],env=env,check=True)
 data=json.loads(report.read_text());assert not(data['errors']or data['failed']or data['external'])
 parts.append(data)
 print('COMPLETE',width,len(data['shots']),flush=True)
merged=dict(parts[0]);merged['shots']=[s for d in parts for s in d['shots']]
merged.update({k:parts[2][k]for k in ['rotation','portraitBlocked','resume']})
assert len(merged['shots'])==50
Path('reports/v15-art-after.json').write_text(json.dumps(merged,ensure_ascii=False,indent=2)+chr(10))
print('FINAL 50 screenshots',sha,flush=True)
