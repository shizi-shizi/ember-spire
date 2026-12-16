'use strict';
// Checkpoints survive process/VM interruption without replacing a valid report
// with half-written JSON. Input hashes tie every accepted result to its build.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
function fingerprint(file) {
  const absolute = path.resolve(root, file), bytes = fs.readFileSync(absolute);
  return {file:path.relative(root, absolute), bytes:bytes.length, sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
}
function inputs(files) { return [...new Set(files)].map(fingerprint); }
function writeReport(file, report) {
  const absolute = path.resolve(root, file);
  fs.mkdirSync(path.dirname(absolute), {recursive:true});
  const temporary = absolute + '.writing';
  fs.writeFileSync(temporary, JSON.stringify(report, null, 2) + '\n');
  fs.renameSync(temporary, absolute);
}
module.exports = {fingerprint, inputs, writeReport};
