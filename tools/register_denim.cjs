#!/usr/bin/env node
'use strict';
// Reproduce with sharp 0.35.6. The optional source directory holds three
// generated sheets and the approved apricot PJ002 front, identified by digest.
//   node tools/register_denim.cjs <directory> --write > registrations.json
//   node tools/register_denim.cjs <directory> --check
// Without a directory, --check verifies the installed assets and their geometry.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const ROOT = path.resolve(__dirname, '..');
const sha = b => createHash('sha256').update(b).digest('hex');
const read = p => fs.readFileSync(path.join(ROOT, p));
const template = 'assets/ivory-trousers/PW003-render-622b2fdb6a44ce71.png';
const alphaHash = '4f8e3871f9d8f9a14cf1abaccd4723055bf4234f421180d0e22930ea43cd7d55';
const dims = { width: 996, height: 2748, channels: 4 };
const apricot = 'cfc02d76ebfc0748ebc6c602e38fb2f06a158d58f9d868239f038c79aa0bcc9b';
const sheets = [
  // First and last continuous rows of cloth, keeping the hem stitching.
  ['c8923c892555f1712016a896aee6e67a4daff40ec406e2471cf8a07dfb901064', 31, 997],
  ['78ef5ae08f8acb57ed3ad55a80467bb699f7e827d8caf03da342c9ea2d659a3f', 37, 991],
  ['64b1e026513a0b0ed7949601f1dde98b8a4cb2604e603ee9abbed80fddeb26a8', 34, 991],
];

async function decode(bytes) {
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject: true});
  return { data, width: info.width, height: info.height };
}

// A continuous torso followed by a left and a right leg. Never interpolate
// across the crotch or borrow color from the transparent background.
function contours(im, top, bottom, threshold) {
  const rows = [];
  let split;
  for (let y = top; y <= bottom; ++y) {
    const segments = [];
    let start = null;
    for (let x = 0; x <= im.width; ++x) {
      const active = x < im.width && im.data[4 * (im.width * y + x) + 3] >= threshold;
      if (active && start === null) start = x;
      if (!active && start !== null) {
        if (x - start >= 16) segments.push([start, x - 1]);
        start = null;
      }
    }
    if (segments.length === 2 && split === undefined) split = y;
    assert.equal(segments.length, split === undefined ? 1 : 2, 'Incomplete cloth at row ' + y);
    rows[y] = segments;
  }
  assert(split > top && split < bottom);
  return { rows, top, bottom, split };
}

function register(ref, target, source, from) {
  const out = Buffer.alloc(ref.data.length);
  for (let y = target.top; y <= target.bottom; ++y) {
    const lower = y >= target.split;
    const sy = lower
      ? from.split + (y - target.split) * (from.bottom - from.split) / (target.bottom - target.split)
      : from.top + (y - target.top) * (from.split - 1 - from.top) / (target.split - 1 - target.top);
    const y0 = Math.floor(sy), y1 = Math.ceil(sy);
    for (const [leg, [left, right]] of target.rows[y].entries()) {
      for (let x = left; x <= right; ++x) {
        const p = (y * ref.width + x) * 4;
        const u = (x - left) / (right - left);
        // Interpolate between two normalized row samples. Inset the source
        // a pixel to discard the sheet's partially transparent outer edge.
        const sample = (row, channel) => {
          const [lo, hi] = from.rows[row][leg];
          const sx = lo + 1 + u * (hi - lo - 2), a = Math.floor(sx);
          const pos = 4 * (row * source.width + a) + channel;
          return source.data[pos] + (sx - a) * (source.data[pos + 4] - source.data[pos]);
        };
        for (let c = 0; c < 3; ++c) {
          const a = sample(y0, c);
          out[p + c] = Math.round(a + (sy - y0) * (sample(y1, c) - a));
        }
        out[p + 3] = ref.data[p + 3];
      }
    }
  }
  return sharp(out, {raw: dims}).png({ compressionLevel: 9 }).toBuffer();
}

async function thumbnail(source) {
  // Show the entire undeformed front with original proportions on a clear canvas.
  const buffer = Buffer.from(source.data);
  for (let i = 3; i < buffer.length; i += 4) {
    buffer[i] = buffer[i] < 12 ? 0 : Math.min(255, Math.round(buffer[i] * 255 / 252));
  }
  const width = source.width===1024 ? 150 : 112;
  const margin = (192-width)/2;
  return sharp(buffer, {raw: {width: source.width, height: source.height, channels: 4}})
    .resize(width, 224).extend({left: margin, right: margin, top: 0, bottom: 0, background: '#00000000'})
    .png({compressionLevel: 9}).toBuffer();
}

function metadata(id, layer, thumb) {
  const h = sha(layer), t = sha(thumb);
  return {
    layer: {url: 'assets/denim/' + id + '-render-' + h.slice(0,16) + '.png',
      sha256: h, rect: [0,0,996,2748], role: id + '_PHOTO_REFERENCED_REGISTERED_TROUSER_LAYER'},
    thumbnail: {src: 'ui/option-cards/' + t + '.png',
      sha256: t, width: 192, height: 224, source_key: 'pants/' + id + '/generated_front',
      source_kind: 'photo_referenced_generated_trouser'}
  };
}

async function verify(id, layer, thumb) {
  const image = sharp(layer);
  const a = await image.metadata(), b = await sharp(thumb).metadata();
  assert.deepEqual([a.width, a.height, a.channels], [996,2748,4], id);
  assert.deepEqual([b.width, b.height, b.channels], [192,224,4], id);
  assert.equal(sha(await image.extractChannel('alpha').raw().toBuffer()), alphaHash, id);
}

async function main() {
  const args = process.argv.slice(2);
  const dir = args.find(a => !a.startsWith('--'));
  const write = args.includes('--write');
  assert(!write || (dir && !args.includes('--check')), 'Writing requires the external generated sheets');
  const result = {};
  if (!dir) {
    const records = JSON.parse(read('data/denim-trousers.json')).records;
    assert.equal(records.length, 9);
    for (const { physical_id: id, binding: { layer }, thumbnail: t } of records) {
      const l = read(layer.url), b = read(t.src);
      await verify(id, l, b);
      result[id] = metadata(id, l, b);
      assert.deepEqual(result[id], {layer, thumbnail: t});
    }
  } else {
    const lookup = new Map();
    for (const filename of fs.readdirSync(dir).filter(n => n.endsWith('.png'))) {
      const p = path.join(dir, filename);
      lookup.set(sha(fs.readFileSync(p)), p);
    }
    assert(lookup.has(apricot),'Missing approved PJ002 apricot front');
    const approved = await decode(fs.readFileSync(lookup.get(apricot)));
    assert.deepEqual([approved.width, approved.height], [1024,1536]);
    const ref = await decode(read(template)), target = contours(ref, 1210, 2514, 1);
    assert.equal(target.split, 1397);
    if (write) fs.mkdirSync(path.join(ROOT,'assets/denim'), {recursive:true});
    for (const [row, [digest,top,bottom]] of sheets.entries()) {
      assert(lookup.has(digest), 'Missing generated sheet ' + digest);
      const sheet = sharp(lookup.get(digest));
      const { width, height, hasAlpha } = await sheet.metadata();
      assert.deepEqual([width,height,hasAlpha], [1536,1024,true]);
      for (let col = 0; col < 3; ++col) {
        const id = 'PJ00' + (row * 3 + col + 1);
        const cell = sheet.clone().extract({left: col * 512, top: 0, width: 512, height: 1024});
        const source = id === 'PJ002' ? approved : {data: await cell.raw().toBuffer(), width: 512, height: 1024};
        const from = id === 'PJ002' ? contours(source,42,1522,220) : contours(source, top, bottom, 220);
        const [layer, thumb] = await Promise.all([register(ref, target, source, from), thumbnail(source)]);
        await verify(id, layer, thumb);
        const m = result[id] = metadata(id, layer, thumb);
        for (const [file, bytes] of [[m.layer.url,layer],[m.thumbnail.src,thumb]]) {
          if (write) fs.writeFileSync(path.join(ROOT,file), bytes);
          else assert(read(file).equals(bytes), 'Non-reproducible asset ' + file);
        }
      }
    }
  }
  assert.equal(new Set(Object.values(result).map(v => v.layer.sha256)).size, 9);
  assert.equal(new Set(Object.values(result).map(v => v.thumbnail.sha256)).size, 9);
  console.log(JSON.stringify(result,null,2));
}
main().catch(e => {console.error(e); process.exitCode = 1;});
