#!/usr/bin/env node
'use strict';
// Score every supported blazer, shirt, tie state and physical pair with
// the existing engine. Integer deltas keep the new cache small without a
// lossy transform. No old eligibility flags or scores are copied.
const fs = require('node:fs'), assert = require('node:assert/strict');
const {load,root} = require('../tests/denim-loader.cjs');
const {g,connection:c} = load({index:false});
const d = g.HEWRS_DENIM_TROUSERS_DATA;
const configurations = g.HEWRSDenimTrousers.configurations(c);
const cache = {revision:d.revision,source_lock:d.source_lock,photos:d.records.map(i=>i.source_photo.sha256),
  configurations,rows:0,status:{},jackets:{}};
for (const topwearId of c.blazerConnection.availableIds) {
  const jacket = cache.jackets[topwearId] = {reference:[],profiles:{}};
  for (const {pant_profile_id:pantProfileId} of d.records) {
    const values = [], lookup = new Map();
    let codes = '';
    for (const [i,[shirtId,state]] of configurations.entries()) {
      const r = c.engine.evaluate({topwearId,shirtId,pantProfileId,tieId:state==='NO_TIE'?null:state,
        context:{occasion:'work',requiredFormality:'any'},versionPolicy:'strict'});
      const val = r.score==null?-1:Math.round(r.score*1e6);
      if (val>=0) {
        assert.equal(val/1e6,r.score);
        assert.equal(Number((val/1e6).toFixed(1)),r.display_score);
      } else assert.equal(r.display_score ?? null,null);
      jacket.reference[i] ??= val;
      const cell = [val-jacket.reference[i],r.candidate_eligible?1:0,r.status], key = cell.join('|');
      if (!lookup.has(key)) {
        lookup.set(key,values.length);
        values.push(cell);
      }
      codes += String.fromCharCode(35+lookup.get(key));
      cache.status[r.status] = (cache.status[r.status]||0)+1;
      cache.rows++;
    }
    jacket.profiles[pantProfileId] = {values,codes};
  }
}
const path = root+'/data/denim-trousers-index.js';
const output = 'globalThis.HEWRS_DENIM_INDEX='+JSON.stringify(cache)+';\n';
if (process.argv.includes('--check')) assert.ok(fs.readFileSync(path,'utf8')===output,'Stale jeans cache');
else fs.writeFileSync(path,output);
console.log(JSON.stringify({rows:cache.rows,status:cache.status,bytes:Buffer.byteLength(output)}));
