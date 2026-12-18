"""Run shipped FX/art workloads serially only after three idle host samples."""
import datetime, json, os, subprocess, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
LOG = ROOT / 'reports/v15-art-performance-host.json'
def host():
    cpu = list(map(int, Path('/proc/stat').read_text().splitlines()[0].split()[1:9]))
    pressure = Path('/proc/pressure/cpu').read_text().strip()
    proc = subprocess.run(['ps','-C','chrome-headless,chromium,chrome','-o','stat='], capture_output=True, text=True)
    return dict(utc=datetime.datetime.now(datetime.timezone.utc).isoformat(), load=list(os.getloadavg()),
                logicalCpus=os.cpu_count(), affinityCpus=len(os.sched_getaffinity(0)), pressure=pressure,
                pressure10=float(pressure.split()[1].split('=')[1]),
                browsers=sum(not x.strip().startswith('Z') for x in proc.stdout.splitlines()),
                busyTicks=sum(cpu[i] for i in [0,1,2,5,6,7]))
report={'created':host()['utc'], 'criterion':'3 consecutive 3-second samples: no Chromium, busy cores <0.36, pressure avg10 <=2, normalized load <=0.35', 'runs':[]}
def save(): LOG.write_text(json.dumps(report,indent=2)+'\n')
for case,cmd,target in [
 ('art-base',['node','tools/v15-art-perf.cjs','base'],'reports/v15-art-performance.json'),
 ('art-pulse',['node','tools/v15-art-perf.cjs','pulse'],'reports/v15-art-performance-pulse.json'),
 ('art-boss',['node','tools/v15-art-perf.cjs','boss'],'reports/v15-art-performance-boss.json')]:
    attempt={'case':case,'wait':[]};report['runs'].append(attempt);last=host();previous=time.monotonic()
    for _ in range(200):
        time.sleep(3);now=time.monotonic();sample=host()
        sample['busyCores']=round((sample['busyTicks']-last['busyTicks'])/os.sysconf('SC_CLK_TCK')/(now-previous),3)
        sample['quiet']=not sample['browsers'] and sample['busyCores']<0.36 and sample['pressure10']<=2 and sample['load'][0]/sample['logicalCpus']<=.35
        attempt['wait'].append(sample);save();last=sample;previous=now
        if len(attempt['wait'])>=3 and all(x['quiet'] for x in attempt['wait'][-3:]): break
    else:
        attempt['error']='No uncontested host window in 600 seconds';save();sys.exit(2)
    attempt['start']=host();print(case,'START',attempt['start'],flush=True)
    log=ROOT/'shots/v15-art/performance'/('performance-'+case+'.log');log.parent.mkdir(parents=True,exist_ok=True)
    with log.open('w') as out:run=subprocess.run(cmd,stdout=out,stderr=subprocess.STDOUT)
    attempt['end']=host();attempt['exitCode']=run.returncode
    data=json.loads(Path(target).read_text());attempt['report']=target
    attempt['rafP95Max']=max(row['rafMs']['p95'] for row in data.get('results',[]))
    attempt['wallP95Max']=max(row['wallMs']['p95'] for row in data.get('results',[]))
    attempt['pass']=run.returncode==0 and data.get('pass') and attempt['rafP95Max']<=17
    save();print(case,'RESULT',json.dumps({k:v for k,v in attempt.items() if k!='wait'}),flush=True)
    if not attempt['pass']:
        archived=Path(target).with_stem(Path(target).stem+'-attempt-'+str(int(time.time())))
        archived.write_text(Path(target).read_text());attempt['archive']=str(archived);save();sys.exit(1)
report['completed']=host()['utc']
report['pass']=all(x['pass'] for x in report['runs']);save()
