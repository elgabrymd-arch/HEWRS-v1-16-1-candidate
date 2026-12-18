'use strict';
// Exercise the actual knit matcher independently of the Home preset controls.
const assert = require('node:assert/strict');
const {load} = require('./denim-loader.cjs');
const {g,connection,run,storage} = load({index:false});
g.HEWRSApp = {connection};
for (const file of ['data/blazer-picker-images.js','data/suit-picker-images.js',
  'data/issue22-picker-images.js','src/blazer-weather.js','src/winter-matching.js',
  'src/winter-renderer.js']) run(file);

const match = g.HEWRSWinterMatching;
const shoes = new Map(match.options.shoes.map(x=>[x.id,x.subcategory]));
let checks = 0;
function check(filters, count) {
  const request = {occasion:'work',workSweaters:true,...filters};
  const rows = match.generate(request);
  if (count != null) assert.equal(rows.length,count,JSON.stringify(request));
  else assert.ok(rows.length,JSON.stringify(request));
  for (const s of rows) {
    assert.equal(s.occasion,'work');
    assert.ok(match.get(s.sweaterId));
    assert.equal(s.state,'NO_TIE');
    assert.equal(s.shirtId,null);
    assert.ok(['Dress Shoes','Loafers'].includes(shoes.get(s.shoeId)));
    assert.ok(match.isValid(s));
    if (filters.sweaterId) assert.equal(s.sweaterId,filters.sweaterId);
    if (filters.shoeId) assert.equal(s.shoeId,filters.shoeId);
    if (filters.blazerId) assert.equal(s.blazerId,filters.blazerId);
    if (filters.requiredFormality==='suit_required') assert.ok(s.suitId);
  }
  checks++;
  return rows;
}

for (const style of ['CLASSIC','HYBRID','AUTO','MODERN']) {
  const first = check({style},20);
  assert.equal(new Set(first.slice(0,20).map(s=>s.sweaterId)).size,20);
  const hidden = new Set(first.map(s=>s.key));
  assert.ok(check({style,allow:s=>!hidden.has(s.key)},20).every(s=>!hidden.has(s.key)));
  check({style,requiredFormality:'suit_required'},20);
  for (const {id:sweaterId} of match.items) check({style,sweaterId});
  check({style,blazerId:'B11',shoeId:'shoe-11'});
  check({style,shoeType:'Sneakers'},0);
}
for (const conflict of [{occasion:'dinner'},{occasion:'weekend'},{shirtId:'DS001'},
  {shirtFamily:'white'},{tieId:'T022'},{requiredFormality:'tie_required'},
  {shoeId:'shoe-41'},{shoeType:'Drivers'}]) check(conflict,0);
assert.ok(match.generate({occasion:'work',style:'MODERN',shirtId:'DS001',shoeId:'shoe-41'}).length);
assert.equal(match.items.length,23);
assert.equal(match.get('SW006').brand,'Theory');
assert.equal(match.get('SW017').color,'Light baby blue');
const below = f => g.HEWRSWeather.below50({source:'live',feelsF:f});
for(const {id:sweaterId} of match.items.slice(11)){
  const home = (f,params={})=>match.generateForHome({sweaterId,below50:below(f),...params});
  const warm = home(50), cold = home(49.9,{pantType:'trousers'});
  assert.ok(warm.length && warm.every(s=>s.pantId.startsWith('PJ')));
  assert.ok(cold.length && cold.every(s=>!s.pantId.startsWith('PJ')));
  for(const blazerId of ['B01','B06','B08','B10']) assert.equal(home(49,{blazerId}).length,0);
}
assert.equal(storage.length,0);
console.log(JSON.stringify({passed:true,checks,weatherSweaters:12}));
