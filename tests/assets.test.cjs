const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const manifest=JSON.parse(fs.readFileSync('assets/manifest.json','utf8'));
const assert=(value,message)=>{if(!value)throw Error(message);};
assert(manifest.externalAssets===false,'manifest permits external assets');
const listed=new Set();
for(const asset of manifest.assets){
 const file=path.resolve(asset.path);assert(!listed.has(asset.path),'duplicate manifest path '+asset.path);listed.add(asset.path);
 const bytes=fs.readFileSync(file);assert(crypto.createHash('sha256').update(bytes).digest('hex')===asset.sha256,'stale asset hash '+asset.path);
 const xml=bytes.toString('utf8');assert(xml.startsWith('<svg')&&!/(?:href|xlink:href)\s*=\s*['"]https?:\/\//i.test(xml),'invalid or external SVG '+asset.path);
}
const E=require('./harness.cjs')();
for(const card of Object.values(E.cards)){const art=card.art||card.arch;assert(art&&listed.has('assets/cards/'+art+'.svg'),'missing art '+card.id);}
console.log('PASS asset manifest: '+manifest.assets.length+' original offline SVGs; every card has registered art.');
