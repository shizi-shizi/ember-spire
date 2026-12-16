const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const manifest=JSON.parse(fs.readFileSync('assets/manifest.json','utf8'));
const assert=(value,message)=>{if(!value)throw Error(message);};
assert(manifest.externalAssets===false,'manifest permits external assets');
const listed=new Set(manifest.assets.map(a=>a.path));assert(listed.size===manifest.assets.length,'duplicate assets');
let webp=0,svg=0;
for(const asset of manifest.assets){
 const file=path.resolve(asset.path),bytes=fs.readFileSync(file);
 assert(crypto.createHash('sha256').update(bytes).digest('hex')===asset.sha256,'stale hash '+asset.path);
 if(asset.path.endsWith('.svg')){svg++;const xml=bytes.toString('utf8');assert(xml.startsWith('<svg'),'invalid SVG '+asset.path);for(const m of xml.matchAll(/(?:href|xlink:href)\s*=\s*['"]([^'"]+)/gi)){assert(!/^https?:\/\//i.test(m[1]),'external SVG '+asset.path);if(!/^(data:|#)/.test(m[1]))assert(listed.has(path.relative(process.cwd(),path.resolve(path.dirname(file),m[1]))),'unregistered nested art '+asset.path);}}
 else {webp++;assert(asset.path.endsWith('.webp')&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP','invalid WebP '+asset.path);}
}
const E=require('./harness.cjs')();for(const card of Object.values(E.cards))assert(listed.has('assets/cards/'+(card.art||card.arch)+'.svg'),'missing card art '+card.id);
const portraits=new Set();
for(const [id,actor] of Object.entries({...E.characters,...E.enemies})){
 const portrait=actor.portrait||id;
 assert(listed.has('assets/portraits-ai/'+portrait+'.webp'),'missing AI portrait '+id);
 portraits.add(portrait);
}
assert(portraits.size===28,'expected 28 distinct portraits');
for(const act of [1,2])assert(listed.has('assets/scenes/combat-composite-act'+act+'.webp'),'missing combat scene for act '+act);
assert(webp===35,'expected 28 portraits + 5 scenes + 2 cards');
console.log('PASS '+manifest.assets.length+' manifest hashes: '+svg+' SVG + '+webp+' WebP; nested references local; all 28 portraits and card art registered.');
