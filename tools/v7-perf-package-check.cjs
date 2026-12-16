'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const runtime = require('./v7-perf-package-runtime.js');
assert.equal(new Set(runtime.alphabet).size, 85, 'base85 alphabet has 85 unique digits');
assert(!/[<>&"'\\]/.test(runtime.alphabet), 'base85 digits cannot terminate script/JSON text');
const root = path.resolve(__dirname, '..');
const file = path.resolve(process.argv[2] || path.join(root, 'dist/ember-spire-single.html'));
const html = fs.readFileSync(file, 'utf8');
const payload = JSON.parse(html.match(/<script type="application\/json" id="ember-package">([\s\S]*?)<\/script>/)[1]);
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const unpack = record => Buffer.from(runtime.unpack(record));
const decode = record => Buffer.from(runtime.inflate(unpack(record.data), record.size));
const rows = [];
for (const [name, record] of Object.entries(payload.assets)) {
  const expected = fs.readFileSync(path.join(root, name)), actual = unpack(record.data);
  assert.equal(sha(actual), sha(expected), name + ' embedded bytes');
  rows.push({path: name, bytes: actual.length, sha256: sha(actual), exact: true});
}
const entry = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const js = [...entry.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => fs.readFileSync(path.join(root, m[1]), 'utf8').replace(/^\/\/# sourceMappingURL=.*$/gm, '')).join(';\n');
assert.equal(sha(decode(payload.js)), sha(Buffer.from(js)), 'decoded JS must match readable sources byte for byte; rebuild after editing source');
const styles = [...entry.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m => fs.readFileSync(path.join(root, m[1]), 'utf8').replace(/url\((["']?)\.\.\/(assets\/[^"')]+)\1\)/g, (_, quote, key) => 'var(--ember-art-' + sha(Buffer.from(key)).slice(0, 12) + ')')).join('\n');
assert.equal(sha(decode(payload.css)), sha(Buffer.from(styles)), 'decoded CSS must match only documented URL substitution');
// Exercise all block modes, backreferences, UTF-8 bytes, empty and large buffers.
const fixtures = [];
for (const length of [0,1,2,3,4,5,31,257,1024,32767,65535,65536,131073]) {
  // Deterministic varied entropy, short-period backreferences, long overlap runs.
  let seed = 123456789;
  fixtures.push(Buffer.from(Array.from({length}, () => {seed ^= seed << 13;seed ^= seed >>> 17;seed ^= seed << 5;return seed & 255;})));
  fixtures.push(Buffer.from('ABCDE12345'.repeat(Math.ceil(length/10)).slice(0,length)), Buffer.alloc(length,65));
}
let streams = 0;
for (const source of fixtures) for (const options of [{level:0}, {level:1}, {level:9}, {strategy:zlib.constants.Z_FIXED}]) {
  const compressed = zlib.deflateRawSync(source, options);
  assert.deepEqual(Buffer.from(runtime.inflate(compressed, source.length)), source, 'DEFLATE boundary/mode/entropy fixture');
  streams++;
}
const baseline = fs.readFileSync(path.join(root, 'versions/v6.html'));
const report = {method:'Exact decoded binary/source comparisons; independent Node zlib fixtures exercise stored/fixed/dynamic DEFLATE. No image transforms.', baseline:{file:'versions/v6.html',bytes:baseline.length,sha256:sha(baseline)},after:{file:path.relative(root,file),bytes:Buffer.byteLength(html),sha256:sha(Buffer.from(html))},savedBytes:baseline.length-Buffer.byteLength(html),savedPercent:+((1-Buffer.byteLength(html)/baseline.length)*100).toFixed(2),assets:rows,aliases:payload.aliases,js:{bytes:Buffer.byteLength(js),sha256:sha(Buffer.from(js)),exact:true},css:{bytes:Buffer.byteLength(styles),sha256:sha(Buffer.from(styles)),exact:true},deflateFixtures:streams,pass:true};
fs.writeFileSync(path.join(root,'reports/v7-perf-package-integrity.json'), JSON.stringify(report,null,2)+'\n');
console.log('PASS exact package integrity:', rows.length, 'assets;',streams,'DEFLATE streams;',report.savedBytes,'bytes saved ('+report.savedPercent+'%)');
