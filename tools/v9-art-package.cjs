'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),rt=require('./v7-perf-package-runtime.js');
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const read=p=>fs.readFileSync(p);
const json=p=>JSON.parse(read(p));
function load(path){
 const html=read(path),pkg=JSON.parse(html.toString().split('id="ember-package">')[1].split('</script>')[0]);
 return {path,sha256:hash(html),bytes:html.length,pkg};
}
const orig=load('tools/v9-baseline.html'),build=json('reports/v9-art-build.json'),now=load(build.output);
assert.equal(orig.sha256,'7d2e9198d456d0e6cdccc53ed8b5ad18c3126ca6b195ac39ce10d23d82f88cdd');
assert.equal(now.sha256,build.sha256);
const b=orig.pkg,n=now.pkg;
assert.deepEqual(b.js,n.js);
assert.deepEqual(b.aliases,n.aliases);
const entry=read('index.html').toString();
const js=[...entry.matchAll(/<script src="([^"]+)">/g)].map(m=>read(m[1]).toString().replace(/^\/\/# sourceMappingURL=.*$/gm,'')).join(';\n');
const css=read('css/style.css').toString().replace(/url\((["']?)\.\.\/(assets\/[^"')]+)\1\)/g,(_,quote,key)=>'var(--ember-art-'+hash(key).slice(0,12)+')');
for(const [kind,expected] of Object.entries({js,css})){
 const rec=n[kind];
 assert.equal(hash(rt.inflate(rt.unpack(rec.data),rec.size)),hash(expected));
}
const paths=json('assets/manifest.json').assets,changes=[],sizes={};
assert.equal(paths.length,Object.keys(n.assets).length+Object.keys(n.aliases).length);
for(const item of paths){
 const name=item.path,source=read(name);
 assert.equal(item.sha256,hash(source));
 if(n.aliases[name])continue;
 const asset=n.assets[name],prev=b.assets[name];
 assert.equal(hash(rt.unpack(asset.data)),item.sha256);
 if(prev&&prev.data[1]===asset.data[1])continue;
 assert.equal(item.version,'9.0.0');
 const group=name.split('/')[1],delta=asset.data[1].length-(prev?.data[1].length||0);
 sizes[group]=(sizes[group]||0)+delta;
 if(group==='cards'){
  const old=Buffer.from(rt.unpack(prev.data)).toString(),style=' fill="none" stroke="#b7ba99" stroke-width="0.6"';
  const expected=old.replace(/<g opacity="\.32">(.*?)<\/g>/,(_,body)=>'<g opacity=".32"'+style+'>'+body.replaceAll(style,'')+'</g>');
  assert.equal(hash(expected),item.sha256);
 }
 changes.push({name,added:!prev,sha256:item.sha256,delta});
}
for(const key of Object.values(n.backgrounds))assert(n.assets[key],key);
const diff=now.bytes-orig.bytes;
const cssDelta=JSON.stringify(n.css).length-JSON.stringify(b.css).length;
const shots=json('reports/v9-art-shots.json');
assert.equal(Object.keys(shots).length,56);
for(const [path,sha] of Object.entries(shots))assert.equal(hash(read(path)),sha);
for(const k of ['after','single','check-folder','check-single']){
 const r=json('reports/v9-art-'+k+'.json');
 assert(r.pass&&r.errors.length===0&&!(r.network||r.requests).length);
 assert.equal(r.cssSHA||r.css,hash(read('css/style.css')));
 if(k.endsWith('single'))assert.equal(r.entrySHA||r.sha256,now.sha256);
}
const metrics={pass:true,baselineBytes:orig.bytes,baselineSha256:orig.sha256,bytes:now.bytes,sha256:now.sha256,delta:diff,percent:100*diff/orig.bytes,encodedArtDelta:sizes,packedCssDelta:cssDelta,otherDelta:diff-cssDelta-Object.values(sizes).reduce((x,y)=>x+y,0),manifestHashes:paths.length,exactUniqueAssets:Object.keys(n.assets).length,aliasesUnchanged:Object.keys(n.aliases).length,imagesCompared:56,identicalV8Scripts:true,cssMatchesSource:true,changes};
fs.writeFileSync('reports/v9-art-package.json',JSON.stringify(metrics,null,2)+'\n');
console.log({...metrics,changes:changes.length,added:changes.filter(x=>x.added).length});
