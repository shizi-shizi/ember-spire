/* Offline package loader. Build inputs stay readable; decoded scripts/styles are exact UTF-8.
 * No eval, network, fetch, DecompressionStream, or external runtime dependency is required.
 */
(function () {
  'use strict';
  const alphabet = '!#$%()*+,-.0123456789:;=@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_abcdefghijklmnopqrstuvwxyz{|}~';
  const digits = new Int16Array(128).fill(-1);
  for (let i = 0; i < alphabet.length; i++) digits[alphabet.charCodeAt(i)] = i;
  function unpack(pair) {
    const [length, text] = pair, out = new Uint8Array(length);
    for (let i = 0, p = 0; i < text.length; i += 5) {
      let value = 0;
      for (let j = 0; j < 5; j++) value = value * 85 + digits[text.charCodeAt(i + j)];
      for (let shift = 24; shift >= 0 && p < length; shift -= 8) out[p++] = value >>> shift & 255;
    }
    return out;
  }
  // RFC 1951 raw DEFLATE, supporting stored, fixed, and dynamic blocks.
  // Each Huffman table entry contains the symbol and the number of consumed bits.
  function inflate(input, size) {
    const output = new Uint8Array(size);
    let at = 0, buffer = 0, available = 0, written = 0;
    function need(n) { while (available < n) { buffer |= (input[at++] || 0) << available; available += 8; } }
    function bits(n) { need(n); const value = buffer & (1 << n) - 1; buffer >>>= n; available -= n; return value; }
    function tree(lengths) {
      const counts = new Uint16Array(16), next = new Uint16Array(16);
      let width = 1, code = 0;
      for (const length of lengths) { counts[length]++; if (length > width) width = length; }
      counts[0] = 0;
      for (let n = 1; n <= 15; n++) { code = (code + counts[n - 1]) << 1; next[n] = code; }
      const table = new Uint32Array(1 << width);
      lengths.forEach((length, symbol) => {
        if (!length) return;
        let value = next[length]++, reverse = 0;
        for (let bit = 0; bit < length; bit++) { reverse = reverse << 1 | value & 1; value >>>= 1; }
        for (let index = reverse; index < table.length; index += 1 << length) table[index] = length << 16 | symbol;
      });
      return { table, width, mask: (1 << width) - 1 };
    }
    function symbol(huffman) {
      need(huffman.width);
      const entry = huffman.table[buffer & huffman.mask], length = entry >>> 16;
      if (!length) throw new Error('Invalid package Huffman code');
      buffer >>>= length; available -= length; return entry & 65535;
    }
    const order = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
    const lengthBase = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
    const lengthExtra = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
    const distanceBase = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
    const distanceExtra = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
    let final = false;
    while (!final) {
      final = !!bits(1);
      const kind = bits(2);
      if (kind === 0) {
        const discard = available & 7; buffer >>>= discard; available -= discard;
        const length = bits(16), inverse = bits(16);
        if ((length ^ inverse) !== 65535) throw new Error('Invalid package stored block');
        for (let i = 0; i < length; i++) output[written++] = bits(8);
        continue;
      }
      let literals, distances;
      if (kind === 1) {
        literals = tree(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8));
        distances = tree(Array(32).fill(5));
      } else if (kind === 2) {
        const literalCount = bits(5) + 257, distanceCount = bits(5) + 1, codeCount = bits(4) + 4;
        const codeLengths = Array(19).fill(0);
        for (let i = 0; i < codeCount; i++) codeLengths[order[i]] = bits(3);
        const codes = tree(codeLengths), lengths = [];
        while (lengths.length < literalCount + distanceCount) {
          const value = symbol(codes);
          if (value < 16) lengths.push(value);
          else {
            const count = value === 16 ? bits(2) + 3 : value === 17 ? bits(3) + 3 : bits(7) + 11;
            const repeated = value === 16 ? lengths[lengths.length - 1] : 0;
            for (let i = 0; i < count; i++) lengths.push(repeated);
          }
        }
        literals = tree(lengths.slice(0, literalCount)); distances = tree(lengths.slice(literalCount));
      } else throw new Error('Invalid package block type');
      for (;;) {
        const value = symbol(literals);
        if (value < 256) output[written++] = value;
        else if (value === 256) break;
        else {
          const index = value - 257, length = lengthBase[index] + bits(lengthExtra[index]);
          const distanceCode = symbol(distances), distance = distanceBase[distanceCode] + bits(distanceExtra[distanceCode]);
          if (distance > written || written + length > size) throw new Error('Invalid package distance');
          for (let i = 0; i < length; i++) { output[written] = output[written - distance]; written++; }
        }
      }
    }
    if (written !== size) throw new Error('Incomplete package');
    return output;
  }
  // Exposed only to the repeatable package integrity check, never enabled by the game.
  if (typeof module !== 'undefined' && module.exports) { module.exports = { unpack, inflate, alphabet }; return; }
  const started = performance.now(), element = document.getElementById('ember-package');
  const packed = JSON.parse(element.textContent), assets = window.__ASSETS__ = {};
  let imageBytes = 0;
  for (const [path, record] of Object.entries(packed.assets)) {
    const bytes = unpack(record.data); imageBytes += bytes.length;
    assets[path] = URL.createObjectURL(new Blob([bytes], { type: record.mime }));
  }
  for (const [alias, path] of Object.entries(packed.aliases)) assets[alias] = assets[path];
  for (const [name, path] of Object.entries(packed.backgrounds)) document.documentElement.style.setProperty(name, 'url("' + assets[path] + '")');
  const imagesReady = performance.now();
  const decode = record => new TextDecoder().decode(inflate(unpack(record.data), record.size));
  const cssSource = decode(packed.css), jsSource = decode(packed.js), sourceReady = performance.now();
  const style = document.createElement('style'); style.textContent = cssSource; document.head.append(style);
  // Synchronous script insertion preserves the v6 load order and fallback library checks.
  const script = document.createElement('script'); script.textContent = jsSource; document.body.append(script);
  element.remove();
  window.__PACKAGE_METRICS__ = { format: 'lossless-deflate-base85', unpackMs: performance.now() - started, imagesMs: imagesReady - started, sourcesMs: sourceReady - imagesReady, executeMs: performance.now() - sourceReady, imageBytes, imageCount: Object.keys(packed.assets).length };
})();
