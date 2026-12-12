'use strict';
// Reproduce Home's B11 request against the V3 classifier and the actual
// clothing index. All storage and the single rejection are disposable.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {load,config} = require('./denim-loader.cjs');
const {g,connection:c,storage} = load();
const owner = g.HEWRSOutfitFeedback;
const allowed = new Set(owner.ownerBatch().B11.allowed_shoe_ids);
const item = id => ({mode:'item',id});
const topwear = item(c.blazerConnection.knownBlazer('B11').historyId);
const snapshot = () => Array.from({length:storage.length},(_,i) => {
  const key = storage.key(i);
  return [key,storage.getItem(key)];
});
let checks = 0;

function generate({occasion='work',style='HYBRID',formality='any',prefs={},blocked=false}={}) {
  const input = {...config(style,{topwear,...prefs},occasion),formality};
  const original = JSON.stringify(input);
  const home = vm.runInContext('('+original+')',g);
  const before = snapshot();
  const q = c.makeRequest(home);
  const {options,reason} = c.controller.generate(q,c.catalogue,[]);
  const label = [occasion,style,formality,JSON.stringify(prefs)].join(' ');
  assert.equal(JSON.stringify(home),original,label+' changed Home preferences');
  assert.deepEqual(snapshot(),before,label+' rewrote saved data');
  assert.equal(options.length,blocked ? 0 : 20,label+' '+reason);
  checks++;
  if (blocked) return;
  assert.ok(c.controller.verifyOptionSet(options,q),label+' failed option validation');
  return options.map(option => {
    const {canonical_selection:s,compatibility} = option._hewrsConnected;
    assert.equal(compatibility.style.classification,style,label);
    assert.equal(s.blazerId,'B11',label);
    assert.equal(s.state,'NO_TIE',label);
    assert.ok(allowed.has(s.shoeId) && owner.ownerRuleCheck(s,{context:q.context}).allowed,label);
    if (prefs.bottoms) assert.equal(s.pantId,prefs.bottoms.id,label);
    if (prefs.shoes) assert.equal(s.shoeId,prefs.shoes.id,label);
    if (style==='HYBRID') {
      const shirt = c.engine.get(s.shirtId);
      assert.equal(option.items.shoes.subcategory,'Loafers',label);
      assert.ok(shirt.pattern.quiet && shirt.surface!=='lustrous',label+' '+s.shirtId);
    }
    return s;
  });
}

const byOccasion = {};
for (const occasion of ['work','dinner','weekend']) {
  const rows = generate({occasion});
  const jeans = rows.filter(s=>g.HEWRSDenimTrousers.has(s.pantId)).length;
  assert.ok(jeans>0 && jeans<rows.length,occasion+' lost one type of bottom');
  byOccasion[occasion] = {jeans,trousers:rows.length-jeans};
}
const bottoms = item('PJ004');
const [rejected] = generate({prefs:{bottoms}});
generate({prefs:{bottoms:item('PW003')}});
const sneakers = item('shoe-29');
generate({style:'MODERN',prefs:{bottoms,shoes:sneakers}});
for (const lock of [{shoes:sneakers},{shoes:item('shoe-0')},{tie:item('T022')},
  {shirt:item('DS004')},{shirt:item('DS050')}]) {
  generate({prefs:{bottoms,...lock},blocked:true});
}
for (const formality of ['tie_required','suit_required']) {
  generate({formality,prefs:{bottoms},blocked:true});
}

// A different watch or pair of shoes must not revive the same rejected look.
const feedback = owner.create({storage});
feedback.refresh();
c.ownerFeedback.set(feedback);
feedback.hide(rejected,{scope:'clothing',context:'all'});
const key = s => owner.key(s,'clothing');
assert.ok(generate({prefs:{bottoms}}).every(s=>key(s)!==key(rejected)));
console.log(JSON.stringify({passed:true,checks,byOccasion}));
