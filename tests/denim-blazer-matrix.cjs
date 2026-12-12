'use strict';
// Run the whole suite or independent subsets, e.g.
// node tests/denim-blazer-matrix.cjs B03 B06 styles locks rejection
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {load,config} = require('./denim-loader.cjs');
const {g,connection:c,storage} = load();
const model = g.HEWRSFaceliftModel.create(c);
const jeans = g.HEWRSDenimTrousers;
const inApp = value => vm.runInContext('('+JSON.stringify(value)+')',g);
const item = id => ({mode:'item',id});
const blazerIds = Array.from({length:15},(_,i)=>'B'+String(i+1).padStart(2,'0'));
const groups = [...blazerIds,'styles','locks','rejection'];
const args = process.argv.slice(2);
for (const name of args) assert.ok(groups.includes(name),'Unknown group '+name);
const requested = new Set(args.length ? args : groups);
const failures = [];
let checks = 0;

function generate(blazerId,{occasion='work',style='AUTO',bottoms,blocked=false}={}) {
  const label = [blazerId,occasion,style,bottoms||'any'].join('/');
  const row = model.rows.topwear.find(x=>x.kind==='blazer' && x.available && x.sourceId===blazerId);
  assert.ok(row,label+' missing from Home');
  const prefs = {topwear:item(row.id)};
  if (bottoms) prefs.bottoms = item(bottoms);
  const q = c.makeRequest(inApp(config(style,prefs,occasion)));
  const {options,reason} = c.controller.generate(q,c.catalogue,[]);
  checks++;
  if (blocked) {
    assert.equal(options.length,0,label+' must remain excluded');
    console.log(label,'excluded');
    return;
  }
  assert.ok(options.length,label+' '+reason);
  assert.ok(c.controller.verifyOptionSet(options,q),label+' invalid set or repetition limit');
  const selected = options.map(o=>o._hewrsConnected.canonical_selection);
  for (const s of selected) {
    assert.equal(s.blazerId,blazerId,label);
    assert.ok(c.trouserProfiles.boundIds.includes(s.pantId),label+' unbound physical trousers');
    assert.ok(g.HEWRSOutfitFeedback.ownerRuleCheck(s,{context:q.context}).allowed,label);
    assert.ok(!(s.blazerId==='B04' && s.pantId==='PJ006'),label+' incompatible pairing');
    if (bottoms) assert.equal(s.pantId,bottoms,label+' changed exact trousers');
  }
  const count = selected.filter(s=>jeans.has(s.pantId)).length;
  console.log(label,JSON.stringify({jeans:count,other:selected.length-count}));
  if (!bottoms) {
    assert.ok(count>0,label+' omitted all nine pairs');
    assert.ok(count<selected.length,label+' omitted regular trousers');
  }
  return selected;
}

function check(name,test) {
  if (!requested.has(name)) return;
  try { test(); } catch (error) { failures.push(error); }
}
for (const id of blazerIds) check(id,()=>generate(id,{blocked:id==='B01'}));
check('styles',()=>generate('B03',{style:'CLASSIC'}));
check('styles',()=>generate('B08',{style:'HYBRID',occasion:'dinner'}));
check('styles',()=>generate('B15',{style:'MODERN',occasion:'weekend'}));
check('locks',()=>generate('B03',{bottoms:'PW003'}));
check('locks',()=>generate('B03',{bottoms:'PJ004'}));
check('locks',()=>generate('B04',{bottoms:'PJ006',blocked:true}));
// A disposable in-memory rejection, applied only after the clean-profile runs.
check('rejection',()=>{
  const feedback = g.HEWRSOutfitFeedback.create({storage});
  feedback.refresh();
  c.ownerFeedback.set(feedback);
  const rejected = generate('B03').find(s=>jeans.has(s.pantId));
  const key = s=>g.HEWRSOutfitFeedback.key(s,'clothing');
  feedback.hide(rejected,{scope:'clothing',context:'all'});
  assert.ok(generate('B03').every(s=>key(s)!==key(rejected)),'Rejected jeans look returned');
});
if (failures.length) throw new AggregateError(failures,failures.map(e=>e.message).join('\n'));
console.log(JSON.stringify({passed:true,checks,groups:[...requested]}));
