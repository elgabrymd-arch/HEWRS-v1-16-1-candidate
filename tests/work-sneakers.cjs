'use strict';
// Run the V3 matching paths with the real shoe registry and disposable feedback.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {load,config} = require('./denim-loader.cjs');
const {g,connection:c,run,storage} = load();
g.HEWRSApp = {connection:c};
for (const name of ['data/blazer-picker-images.js','data/suit-picker-images.js',
  'data/issue22-picker-images.js','src/blazer-weather.js','src/winter-matching.js',
  'src/winter-renderer.js']) run(name);
const policy = g.HEWRSOptionSetPolicy;
const match = g.HEWRSWinterMatching;
const sneakers = new Set(c.catalogue.shoes.filter(x=>x.subcategory==='Sneakers').map(x=>x.id));
const count = rows => rows.filter(row => sneakers.has(
  row._hewrsConnected?.canonical_selection.shoeId ?? row.shoeId)).length;
const item = id => ({mode:'item',id});
const shoe = 'shoe-29';
const jeans = {bottoms:item('PJ004')};
const selection = row => row._hewrsConnected.canonical_selection;
const request = (style,prefs={},occasion='work',formality='any') =>
  c.makeRequest(vm.runInContext('('+JSON.stringify({...config(style,prefs,occasion),formality})+')',g));

function generate(q,expected) {
  const report = c.controller.generate(q,c.catalogue,[]);
  assert.equal(report.options.length,expected,report.reason);
  assert.ok(c.controller.verifyOptionSet(report.options,q));
  if (q.context.occasion==='work' && ['AUTO','HYBRID'].includes(q.executiveStyle)) {
    assert.ok(count(report.options)<=4);
    assert.equal(report.option_policy.sneaker_options,count(report.options));
  }
  return report.options;
}

async function main() {
  for (const style of ['AUTO','HYBRID']) {
    const q = request(style);
    // Count actual shoes, including dressy sneakers, even when a single
    // physical pair has been locked and used in several different looks.
    const budget = policy.sneakerBudget('work',style,[shoe,shoe,shoe,shoe]);
    for (const x of c.catalogue.shoes) assert.equal(budget.canUse(x.id),!sneakers.has(x.id),x.id);
    const winter = match.generate({style});
    assert.equal(winter.length,20);
    assert.ok(count(winter)>0 && count(winter)<=4);
    for (const filter of [{shoeType:'Sneakers'},{shoeId:shoe}]) {
      const rows = match.generate({style,...filter});
      assert.equal(rows.length,4);
      assert.equal(count(rows),4);
      if (filter.shoeId) assert.ok(rows.every(s=>s.shoeId===shoe));
    }
    for (const below50 of [false,true]) {
      for (const n of [0,2,3,4]) {
        const usedIds = [shoe,shoe,'shoe-41','shoe-41'].slice(0,n);
        const input = {style,below50,usedIds};
        const mixed = match.generateForHome(input);
        assert.equal(mixed.length,below50?6:4);
        assert.ok(count(mixed)+n<=4);
        const only = match.generateForHome({...input,shoeType:'Sneakers'});
        assert.equal(only.length,4-n);
        assert.equal(count(only),only.length);
      }
    }
    const reserved = policy.create(q,[[shoe],['shoe-41'],[shoe],['shoe-41']]);
    assert.ok(!reserved.canUse('shoe-50') && reserved.canUse('shoe-8'));
    assert.throws(()=>policy.create(q,Array.from({length:5},()=>[shoe])),/retained sneaker/);
  }
  // A sneaker-heavy unrestricted list must find alternative shoes and
  // clothing, preserving the full 20 and all item and style checks.
  const defaultHybrid = request('HYBRID');
  const hybrid = generate(defaultHybrid,20);
  const hybridPolicy = policy.inspect(hybrid,defaultHybrid);
  assert.equal(hybridPolicy.no_tie_default_max,null);
  assert.equal(hybridPolicy.no_tie_limit_basis,'work_hybrid_open_collar_fallback');
  assert.ok(hybridPolicy.no_tie_options>2 && hybridPolicy.no_tie_options<20);
  assert.equal(policy.create(request('AUTO')).snapshot().no_tie_default_max,2);
  assert.equal(policy.create(request('HYBRID',{},'dinner')).snapshot().no_tie_default_max,2);
  assert.equal(count(hybrid),4);
  assert.ok(hybrid.every(row=>row._hewrsConnected.compatibility.style.classification==='HYBRID'));
  const required = request('HYBRID',{},'work','tie_required');
  const tied = c.controller.generate(required,c.catalogue,[]);
  assert.ok(tied.options.length>0 && tied.options.every(row=>row.items.tie));
  assert.equal(tied.options.length,tied.diagnostics.source_capacity_bounds.footwear);
  assert.equal(tied.diagnostics.source_expansion_batches,0);
  assert.equal(tied.option_policy.no_tie_default_max,2);
  assert.equal(count(tied.options),4);
  assert.ok(c.controller.verifyOptionSet(tied.options,required));
  const auto = generate(request('AUTO',jeans),20);
  const locked = request('AUTO',{...jeans,shoes:item(shoe)});
  const four = generate(locked,4);
  assert.ok(four.every(row=>selection(row).shoeId===shoe));
  assert.equal(policy.create(locked,[[shoe]]).lockedSlots,3);
  const lockedHybrid = request('HYBRID',{topwear:item(c.aliases.get('S06')),shoes:item(shoe)});
  assert.equal(count(generate(lockedHybrid,4)),4);
  // Keep non-Work and Modern lists unrestricted.
  for (const [occasion,style] of [['dinner','AUTO'],['weekend','HYBRID'],['work','MODERN']]) {
    const rows = match.generate({occasion,style,shoeType:'Sneakers'});
    assert.equal(count(rows),20);
  }
  assert.equal(count(generate(request('AUTO',{...jeans,shoes:item(shoe)},'dinner'),20)),20);
  // Replace a rejected conventional outfit while retaining a sweater using
  // the same locked sneakers. Neither the sweater nor the rejection may be lost.
  const feedback = g.HEWRSOutfitFeedback.create({storage});
  feedback.refresh();
  c.ownerFeedback.set(feedback);
  const rejected = selection(four[0]);
  const key = row => g.HEWRSOutfitFeedback.key(row,'clothing');
  feedback.hide(rejected,{scope:'clothing',context:'all'});
  const kept = four.slice(1,3);
  const refilled = await c.controller.generateAsync(locked,c.catalogue,[],{
    retainedOptions:kept,reservedKnits:[[shoe,'pants-PJ004']]
  });
  assert.equal(refilled.options.length,3,refilled.reason);
  assert.equal(count(refilled.options)+1,4);
  assert.ok(refilled.options.every(row=>key(selection(row))!==key(rejected)));
  assert.equal(JSON.stringify(refilled.options.slice(0,2)),JSON.stringify(kept));
  assert.ok(c.controller.verifyOptionSet(refilled.options,locked));
  console.log(JSON.stringify({passed:true,hybrid:count(hybrid),autoJeans:count(auto),
    retainedSneakers:1,refilledSneakers:count(refilled.options)}));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
