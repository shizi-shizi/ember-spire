'use strict';
// R12 reads the existing evidence. It never builds the game or drives a run.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {inflateRawSync} = require('node:zlib');
const {unpack} = require('./v7-perf-package-runtime.js');
const E = require('../tests/harness.cjs')();
process.chdir(path.resolve(__dirname, '..'));
const baseline = process.argv[2] || (fs.existsSync('versions/v8.html') ? '.' : '../../../../files/roguelike');
const read = file => fs.readFileSync(file, 'utf8');
const json = file => JSON.parse(read(file));
const hash = data => createHash('sha256').update(data).digest('hex');
const digest = file => hash(fs.readFileSync(file));
const report = name => 'reports/v9-depth-' + name + '.json';
const build = json(report('build'));
const sourceHashes = {};
function source(file) {
  const text = read(file);
  sourceHashes[file] = hash(text);
  return text;
}

function checkPackage() {
  assert.equal(build.output, 'shots/v9-depth/ember-spire-single.html');
  const html = read(build.output);
  assert.equal(hash(html), build.sha256);
  assert.equal(Buffer.byteLength(html), build.bytes);
  assert.equal(build.portraitWidth, null);
  const tag = id => '<script type="application/json" id="' + id + '">';
  const data = id => JSON.parse(html.split(tag(id))[1].split('</script>')[0]);
  const pack = data('ember-package');
  const runtime = source('tools/v7-perf-package-runtime.js');
  assert.equal(Buffer.byteLength(runtime), build.runtimeBytes);
  const notices = data('runtime-notices');
  for (const name of ['LICENSES.md','TSPARTICLES-LICENSE','TONE-LICENSE.md','TONE-BUNDLE-NOTICES.txt'])
    assert.equal(notices[name], source('vendor/' + name));

  const scripts = [], styles = [], backgrounds = {};
  const shell = source('index.html')
    .replace(/<script src="([^"]+)"><\/script>/g, (_, file) => {
      scripts.push(source(file).replace(/^\/\/# sourceMappingURL=.*$/gm, ''));
      return '';
    })
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) => {
      styles.push(source(file).replace(/url\((["']?)\.\.\/(assets\/[^"')]+)\1\)/g, (_, quote, key) => {
        const name = '--ember-art-' + hash(key).slice(0,12);
        backgrounds[name] = key;
        assert(pack.assets[key] || pack.aliases[key], key);
        return 'var(' + name + ')';
      }));
      return '';
    })
    .replace(/^[ \t]+$/gm, '')
    .replace('href="assets/icon.svg"', () => 'href="data:image/svg+xml;base64,' + fs.readFileSync('assets/icon.svg').toString('base64') + '"');
  const actualShell = html.replace(/<script type="application\/json" id="(?:runtime-notices|ember-package)">[\s\S]*?<\/script>/g, '')
    .replace('<script>\n' + runtime.replaceAll('</script','<\\/script') + '\n</script>', '');
  assert.equal(hash(actualShell), hash(shell), 'HTML shell, icon and runtime');
  assert.deepEqual(pack.backgrounds, backgrounds);
  function checkText(key, files, separator, bytes, packedBytes) {
    const record = pack[key], decoded = inflateRawSync(unpack(record.data));
    assert.equal(Buffer.byteLength(JSON.stringify(record)), packedBytes);
    // build.py reports source file totals before inserting separators.
    assert.equal(files.reduce((n,file)=>n+Buffer.byteLength(file),0),bytes);
    const expected = files.join(separator);
    assert.equal(decoded.length, record.size);
    assert.equal(hash(decoded), hash(expected), key);
    return {sourceBytes:bytes,decodedBytes:decoded.length,sha256:hash(decoded)};
  }
  const js = checkText('js', scripts, ';\n', build.sourceJsBytes, build.sourceJsPackedBytes);
  const css = checkText('css', styles, '\n', build.sourceCssBytes, build.sourceCssPackedBytes);

  const manifest = JSON.parse(source('assets/manifest.json')).assets;
  assert.deepEqual([...Object.keys(pack.assets), ...Object.keys(pack.aliases)].sort(), manifest.map(a => a.path).sort());
  let bytes = 0, encoded = 0;
  const unique = new Set();
  for (const {path:file, sha256} of manifest) {
    assert.equal(digest(file), sha256, file);
    if (Object.hasOwn(pack.aliases, file)) {
      const target = pack.aliases[file];
      assert.equal(target, file.replace('portraits/', 'portraits-ai/').replace(/\.svg$/, '.webp'));
      assert(pack.assets[target]);
      continue;
    }
    const {mime, data} = pack.assets[file];
    assert.equal(mime, file.endsWith('.svg') ? 'image/svg+xml' : 'image/webp');
    const raw = unpack(data);
    assert.equal(hash(raw), sha256, file);
    unique.add(sha256);
    bytes += raw.length;
    encoded += data[1].length;
  }
  const aliases = Object.keys(pack.aliases).length;
  assert.deepEqual([unique.size,aliases,bytes,encoded], [build.uniqueAssets,build.aliases,build.assetBytes,build.encodedAssetBytes]);
  assert.deepEqual([unique.size,aliases,manifest.length], [208,21,229]);
  return {file:build.output,bytes:build.bytes,sha256:build.sha256,js,css,scripts:scripts.length,styles:styles.length,
    runtimeBytes:build.runtimeBytes,backgrounds:Object.keys(backgrounds).length,assets:unique.size,aliases,manifest:manifest.length};
}

function checkOffline() {
  const o = json(report('offline'));
  assert(o.pass && !o.error, o.error || 'Offline suite did not pass');
  assert.deepEqual([o.errors,o.failed,o.external], [[],[],[]]);
  const versions = ['v1','v2','v2.1','v3','v4','v5','v6','v7','v8'];
  assert.deepEqual(o.sources.map(s=>s.source), versions);
  for (const {source,sha256} of o.sources)
    assert.equal(digest(path.join(baseline, 'versions', source + '.html')), sha256, source);
  const screenshots = {};
  assert.equal(o.targets.length, 38);
  assert.deepEqual(o.browser.map(b=>b.format), ['folder','single']);
  for (const {format,steps,selftest,won} of o.browser) {
    assert(won && selftest.every(c=>c.pass));
    assert.equal(selftest.length, 61);
    assert.equal(new Set(selftest.map(c=>c.name)).size, 61);
    assert.deepEqual(selftest, o.browser[0].selftest);
    assert.deepEqual(steps,['boss','choice1','choice2','finale']);
    for (const step of steps) {
      const file = 'shots/v9-depth/' + format + '-' + step + '.png', png = fs.readFileSync(file);
      assert.equal(png.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)], ['boss','choice1'].includes(step) ? [844,390] : [667,375]);
      screenshots[file] = hash(png);
    }
    for (const source of versions) for (const fixture of source==='v8' ? ['map','battle','weekly'] : ['map','battle']) {
      const t = o.targets.find(t=>t.format===format && t.source===source && t.fixture===fixture);
      assert(t && t.valid && t.continued && t.seedPreserved && t.rngPreserved && t.weeklyPreserved);
      assert.equal(t.schema,E.SAVE_VERSION);
      assert.equal(t.phase, fixture==='map' ? 'map' : 'battle');
      if (fixture==='battle') {
        assert(t.keptFuel);
        assert.equal(t.recoverable, ['v7','v8'].includes(source));
      }
      if (fixture==='weekly') assert(t.sameBoss);
    }
  }
  return {chromium:o.chromium,checkpointHashes:versions.length,migrations:o.targets.length,
    selftests:o.browser.map(b=>({format:b.format,passed:b.selftest.length})),screenshots};
}

function checkBalance() {
  const {summary:s, records} = json(report('balance'));
  const v8 = json(path.join(baseline, 'reports/v8-balance.json'));
  const audit = json(path.join(baseline, 'reports/v8-merge-audit.json'));
  assert(audit.pass);
  for (const row of audit.protected.filter(row=>!row.path.startsWith('versions/'))) {
    assert.equal(digest(row.path),row.finalSha256,row.path);
    sourceHashes[row.path] = row.finalSha256;
  }
  assert.equal(s.version,E.VERSION);
  assert.equal(records.length,1200);
  const percent = (n,d) => +(100*n/d).toFixed(2);
  const mean = (a,key) => +(a.reduce((sum,r)=>sum+r[key],0)/a.length).toFixed(2);
  function outcome(a) {
    const wins=a.filter(r=>r.win).length;
    return {runs:a.length,wins,clearRate:percent(wins,a.length)};
  }
  assert.deepEqual(s.baseline,{version:v8.summary.version,...outcome(v8.records)});
  const chars=['warden','herbalist','lamplighter'], arches=['ember','poison','guard'];
  for (const [i,r] of records.entries()) {
    const keys=x=>[x.seed,x.char,x.arch];
    assert.deepEqual(keys(r),[(i*7919+12345)>>>0,chars[i%3],arches[Math.floor(i/3)%3]]);
    assert.deepEqual(keys(r),keys(v8.records[i]));
    assert.equal(r.firstThree,r.act===2 || r.floor>=4);
    assert.equal(r.win,r.cause==='胜利');
    assert(r.steps<=4000 && r.cause!=='超时' && (!r.win || r.finale));
    // Only the seed, act and node ID affect the previews. No combat or route playback.
    const previews=[];
    for (let act=1;act<=r.act;act++) {
      const map=E.generateMap({seed:r.seed,act,difficulty:0,rng:0});
      for (const n of map.flat()) if (n.variant) previews.push([n.type,n.variant]);
    }
    assert.deepEqual(r.shown,previews);
    const bosses=previews.filter(([type])=>type==='boss').map(([,id])=>id);
    assert.equal(new Set(bosses).size,r.act);
    assert.deepEqual(r.met.filter(([type])=>type==='boss').map(([,id])=>id),bosses.slice(0,r.act-1+Number(r.floor===12)));
    let cursor=0;
    for (const [type,id] of r.met) {
      const pos=previews.findIndex(([t,v],idx)=>idx>=cursor && t===type && v===id);
      assert(pos>=0,'encounter missing from previews for seed '+r.seed);
      cursor=pos+1;
    }
    const vows=Array.from(E.boonEvents).slice(0,r.act-1+Number(r.finale));
    assert.deepEqual(r.offers,vows.flatMap(ev=>ev.choices.map(c=>c.id)));
    assert.deepEqual(r.boons,vows.map(ev=>ev.choices.find(c=>c.arch===r.arch).id));
    const available=new Set(E.activeSynergies(r).map(link=>link.id));
    assert(r.links.every(id=>available.has(id)) && r.relics.every(id=>Object.hasOwn(E.relics,id)));
  }
  const total=outcome(records);
  assert.deepEqual(total,{runs:s.runs,wins:s.wins,clearRate:s.clearRate});
  assert(total.clearRate>=25 && total.clearRate<=45 && s.timeouts===0 && Object.values(s.checks).every(Boolean));
  assert.equal(s.firstThreeSurvival,percent(records.filter(r=>r.firstThree).length,records.length));
  assert.deepEqual(s.finale,outcome(records.filter(r=>r.finale)));
  for (const char of chars) {
    const rows=records.filter(r=>r.char===char);
    assert.deepEqual(s.characters[char],outcome(rows));
    for (const arch of arches) assert.deepEqual(s.crossBreakdown[char][arch],outcome(rows.filter(r=>r.arch===arch)));
  }
  const rates=Object.values(s.characters).map(v=>v.clearRate);
  assert.equal(s.heroSpreadPP,+(Math.max(...rates)-Math.min(...rates)).toFixed(2));
  for (const arch of arches) assert.deepEqual(s.archetypes[arch],outcome(records.filter(r=>r.arch===arch)));
  for (const key of ['Turns','Battles','Burns','Empowers','Rekindles','Recovered'])
    assert.equal(s['mean'+key], mean(records,key.toLowerCase()));
  for (const type of ['elite','boss']) {
    const ids=field=>records.flatMap(r=>r[field]).filter(([t])=>t===type).map(([,id])=>id);
    const shown=ids('shown'), met=ids('met'), a=s.affixes[type];
    assert.deepEqual([a.nodes,a.encounters],[shown.length,met.length]);
    for (const v of Object.values(E.eliteModifiers).filter(v=>type==='elite'||v.boss)) {
      const encountered=met.filter(id=>id===v.id).length;
      assert(encountered>0);
      assert.deepEqual(a.counts[v.id],{shown:shown.filter(id=>id===v.id).length,encountered,encounterPercent:percent(encountered,met.length)});
    }
  }
  for (const id of Object.keys(E.boons)) {
    const offered=records.filter(r=>r.offers.includes(id)).length, rows=records.filter(r=>r.boons.includes(id));
    assert(rows.length>0);
    assert.deepEqual(s.boons[id],{offered,picked:rows.length,pickPercent:percent(rows.length,offered),...outcome(rows),
      meanBurns:mean(rows,'burns'),meanRecovered:mean(rows,'recovered')});
  }
  const triggers=name=>records.reduce((sum,r)=>sum+(r.activations[name]||0),0);
  for (const {id,name} of E.relicSynergies)
    assert.deepEqual(s.links[id],{name,runsActive:records.filter(r=>r.links.includes(id)).length,triggers:triggers(name)});
  for (const id of ['phoenixquill','venompress','ironloom'])
    assert.deepEqual(s.rares[id],{runsOwned:records.filter(r=>r.relics.includes(id)).length,triggers:triggers(E.relics[id].name)});
  const deaths={};
  for (const r of records) if (!r.win) deaths[r.cause]=(deaths[r.cause]||0)+1;
  assert.deepEqual(s.deaths,deaths);
  return {...total,baseline:s.baseline,previews:records.reduce((n,r)=>n+r.shown.length,0),finale:s.finale,timeouts:s.timeouts};
}

const result = {
  version:E.VERSION, schema:E.SAVE_VERSION,
  method:'Read-only package decoding, checkpoint and offline evidence checks, record aggregation and seed-based preview comparison. No run playback.',
  package:checkPackage(), offline:checkOffline(), balance:checkBalance(), sourceHashes,
  inputHashes:Object.fromEntries(['balance','build','offline'].map(report).concat(
    ['tools/v9-depth-simulate.cjs','tools/v9-depth-offline.cjs','tools/v9-depth-verify.cjs']).map(file=>[file,digest(file)])),
  pass:true
};
fs.writeFileSync(report('verification'),JSON.stringify(result,null,2)+'\n');
console.log('PASS',result.package,result.offline.selftests,result.balance);
