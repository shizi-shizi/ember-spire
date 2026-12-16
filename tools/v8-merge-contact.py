"""Label and arrange actual browser PNGs for personal review; originals stay intact."""
from pathlib import Path
from PIL import Image,ImageDraw
import hashlib,json,math
OUT=Path('shots/v8-review');OUT.mkdir(parents=True,exist_ok=True)
records=[]
def sheet(name,paths,cols=2,scale=.5):
    paths=[Path(p) for p in paths]
    if not all(p.exists() for p in paths):return
    images=[Image.open(p).convert('RGB') for p in paths]
    sizes=[(round(i.width*scale),round(i.height*scale)) for i in images]
    cellw=max(s[0] for s in sizes);cellh=max(s[1] for s in sizes)+24
    canvas=Image.new('RGB',(cellw*cols,cellh*math.ceil(len(images)/cols)),'#102025');draw=ImageDraw.Draw(canvas)
    for n,(im,p,size) in enumerate(zip(images,paths,sizes)):
        x=n%cols*cellw;y=n//cols*cellh
        draw.text((x+6,y+5),p.stem,fill='#ead3a5')
        canvas.paste(im.resize(size,Image.Resampling.LANCZOS),(x,y+24))
    dest=OUT/(name+'.png');canvas.save(dest)
    records.append({'file':str(dest),'scale':scale,'sources':[{'file':str(p),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in paths]})
for size in ['1440x900','844x390','667x375']:
    sheet('compare-'+size,['shots/v8-merge/'+edition+'-'+size+'-'+scene+'.png' for scene in ['menu','map','battle','shop'] for edition in ['v7','single']],2,.5)
    sheet('new-cards-'+size,['shots/v8-contracts/single-'+size+'-cards-'+str(i)+'.png' for i in [1,2,3]],1,.5 if size=='1440x900' else 1)
    sheet('new-events-'+size,['shots/v8-contracts/single-'+size+'-event-'+e+'.png' for e in ['fuelcontract','ashmarket','cinderchoir','blueashledger','kilnreply']],2,.5)
    sheet('weekly-controls-'+size,['shots/v8-contracts/single-'+size+'-'+k+'.png' for k in ['weekly','fullscreen-button']],1,.5 if size=='1440x900' else 1)
sheet('three-characters-844',['shots/v8-contracts/single-844x390-'+k+'.png' for k in ['cards-1','herbalist','lamplighter']],1,1)
sheet('results-phones',['shots/v8-single-'+kind+'-'+size+'.png' for size in ['844x390','667x375'] for kind in ['defeat']],1,1)
sheet('rotation-fullscreen',['shots/v8-contracts/single-portrait-guide.png','shots/v8-content/single-fullscreen-button-mobile.png'],2,.75)
sheet('fx-phones',['shots/v8-fx/'+edition+'/'+size+'-'+kind+'.png' for size in ['844x390','667x375'] for edition,kind in [('single','hit-01'),('single','burn-chain-03'),('single','kill-01')]],3,.5)
(OUT/'sources.json').write_text(json.dumps({'method':'Actual PNG contact sheets; labels plus declared uniform view scaling; no masking, compositing replacement art or geometry normalization','sheets':records},indent=2)+'\n')
print('\n'.join(r['file'] for r in records))
