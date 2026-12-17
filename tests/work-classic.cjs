'use strict';
// Home's V3 matcher and the real clothing index, with disposable storage.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {load, config} = require('./denim-loader.cjs');
const {g, connection:c, storage} = load();
const owner = g.HEWRSOutfitFeedback;
const item = id => ({mode:'item', id});
const suit = {topwear:item(c.aliases.get('S06'))};
const blazer = id => ({topwear:item(c.blazerConnection.knownBlazer(id).historyId)});
let checks = 0;

function generate(prefs={}, {occasion='work', style='CLASSIC', formality='any',
    stylistMode='research', count=20}={}) {
  const input = {...config(style,{tie:{mode:'none'},...prefs},occasion), formality, stylistMode};
  const original = JSON.stringify(input);
  const home = vm.runInContext('('+original+')',g);
  const q = c.makeRequest(home);
  const {options,reason} = c.controller.generate(q,c.catalogue,[]);
  const label = [style,occasion,formality,stylistMode,JSON.stringify(prefs)].join(' ');
  assert.equal(JSON.stringify(home),original,label+' changed Home preferences');
  if (count === null) assert.ok(options.length > 0,label+' '+reason);
  else assert.equal(options.length,count,label+' '+reason);
  assert.ok(c.controller.verifyOptionSet(options,q),label+' invalid option set');
  checks++;
  return options.map(option => {
    const {selection:s} = c.selectionFromOption(option,q);
    const {compatibility:r} = option._hewrsConnected;
    assert.equal(r.style.classification,style,label);
    assert.ok(owner.ownerRuleCheck(s,{context:q.context}).allowed,label);
    if (prefs.topwear) assert.equal(option.items.topwear.id,prefs.topwear.id,label);
    if (prefs.shoes) assert.equal(s.shoeId,prefs.shoes.id,label);
    if (formality === 'suit_required') assert.ok(s.suitId,label);
    if (q.prefs.tie.mode === 'none') {
      assert.equal(s.state,'NO_TIE',label);
      assert.equal(option.items.tie,null,label);
      if (style === 'CLASSIC') {
        assert.ok(['Dress Shoes','Loafers'].includes(option.items.shoes.subcategory),label);
        assert.ok(r.style.classic_foundation && !r.style.modern_intervention_count,label);
        assert.equal(r.score,c.scoreSelection(s,q.context).score,label+' changed source score');
      }
    } else assert.match(s.state,/^T\d{3}$/,label);
    return s;
  });
}

// The same shirt rows can be visited before and after the owner toggles
// No Tie. A cached result for one choice must never decide the other.
generate({...suit,tie:{mode:'any'}});
const [first] = generate(suit);
generate({...suit,tie:{mode:'any'}});
generate();
generate({}, {formality:'suit_required'});
generate({...blazer('B03'),shoes:item('shoe-13')},{formality:'open_collar_allowed'});
generate({...suit,shoes:item('shoe-1')},{stylistMode:'heuristic'});
generate({}, {stylistMode:'curated',count:null});
generate(suit, {style:'HYBRID'});
for (const occasion of ['dinner','weekend']) generate(suit,{occasion,count:0});
generate(suit,{formality:'tie_required',count:0});
generate({...suit,shoes:item('shoe-29')},{count:0});
generate({...blazer('B03'),shoes:item('shoe-20')},{count:0});
generate(blazer('B11'),{count:0});
assert.equal(storage.length,0,'Generating rewrote saved data');
const feedback = owner.create({storage});
feedback.refresh();
c.ownerFeedback.set(feedback);
feedback.hide(first,{scope:'clothing',context:'all'});
assert.ok(generate(suit).every(s=>owner.key(s,'clothing')!==owner.key(first,'clothing')));
console.log(JSON.stringify({passed:true,checks}));
