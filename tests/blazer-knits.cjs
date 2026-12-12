'use strict';
// Exercise Home blazer matching with a synthetic wardrobe session. Use the
// same connected inventory, material gates and renderer support as production.
const assert = require('node:assert/strict');
const {load} = require('./denim-loader.cjs');
const {g,connection,run,storage} = load({index:false});
g.HEWRSApp = {connection};
for (const file of ['data/blazer-picker-images.js','data/suit-picker-images.js',
  'data/issue22-picker-images.js','src/blazer-weather.js','src/winter-matching.js',
  'src/winter-renderer.js']) run(file);
const match = g.HEWRSWinterMatching;
const jeans = id => g.HEWRSDenimTrousers.has(id);
const excluded = new Set(['B01','B06','B08','B10']);
const date = '2026-12-11';
const snapshot = () => Array.from({length:storage.length},(_,i) => {
  const key = storage.key(i);
  return [key,storage.getItem(key)];
});
const original = snapshot();
function reading(feelsF) {
  return {source:'live',date,place:{label:'Test',latitude:41,longitude:-71},
    observedAt:date+'T10:00',fetchedAt:1,airF:52,feelsF,
    temperatureBand:g.HEWRSWeather.band(feelsF),precipitation:'dry',season:'Winter'};
}
let checks = 0, total = 0, exclusions = 0;
const shoesB11 = new Set(g.HEWRSOutfitFeedback.ownerBatch().B11.allowed_shoe_ids);
assert.equal(connection.blazerConnection.availableIds.length,15);
for (const blazerId of connection.blazerConnection.availableIds) {
  for (const occasion of ['work','dinner','weekend']) {
    for (const style of ['AUTO','CLASSIC','HYBRID','MODERN']) {
      for (const feelsF of [50,49.9]) {
        const environment = reading(feelsF), below50 = g.HEWRSWeather.below50(environment);
        const q = {blazerId,occasion,style,below50,localDate:date,environment};
        const rows = match.generateForBlazer(q), label = [blazerId,occasion,style,feelsF].join(' ');
        checks++;
        if (excluded.has(blazerId)) {
          assert.equal(rows.length,0,label);
          exclusions++;
          continue;
        }
        total += rows.length;
        const groups = rows.map(s => jeans(s.pantId) ? 'J' : 'T').join('');
        assert.equal(groups,feelsF < 50 ? 'JTJTJT' : 'JJJJ',label);
        const clothing = new Set(), used = new Map();
        for (const s of rows) {
          assert.equal(s.blazerId,blazerId,label);
          assert.equal(s.style,style);
          assert.equal(s.occasion,occasion);
          assert.equal(s.state,'NO_TIE');
          assert.ok(!s.suitId && !s.watchId && !s.tieId && s.reason);
          assert.ok(g.HEWRSWinterRenderer.supports(s.sweaterId,blazerId,s.shirtId),s.key);
          assert.ok(match.isValid(s),s.key);
          if (blazerId === 'B11') assert.ok(shoesB11.has(s.shoeId));
          const key = [s.sweaterId,connection.blazerConnection.knownPant(s.pantId).colorway,s.shirtId].join('|');
          assert.ok(!clothing.has(key),key);
          clothing.add(key);
          for (const id of [s.sweaterId,s.pantId,s.shirtId,s.shoeId].filter(Boolean)) {
            used.set(id,(used.get(id)||0)+1);
            assert.ok(used.get(id) <= g.HEWRSOptionSetPolicy.itemLimit(id),id);
          }
        }
      }
    }
  }
}
assert.equal(exclusions,96);
let unlockedChecks=0, unlockedLooks=0;
for (const occasion of ['work','dinner','weekend']) {
  for (const style of ['AUTO','CLASSIC','HYBRID','MODERN']) {
    for (const feelsF of [50,49.9]) {
      const environment=reading(feelsF), below50=g.HEWRSWeather.below50(environment);
      const q={occasion,style,environment,below50,localDate:date};
      const rows=match.generateForHome(q), tag=[occasion,style,feelsF].join('/');
      assert.equal(rows.map(s=>jeans(s.pantId)?'J':'T').join(''),below50?'JTJTJT':'JJJJ',tag);
      assert.equal(new Set(rows.map(s=>s.sweaterId)).size,rows.length,tag);
      for (const denim of below50?[true,false]:[true]) {
        const layers=rows.filter(s=>jeans(s.pantId)===denim).map(s=>!!s.blazerId);
        assert.equal(new Set(layers).size,2,tag);
      }
      for (const s of rows) {
        assert.ok(!s.suitId && !excluded.has(s.blazerId) && match.isValid(s),tag);
        assert.ok(!s.tieId && !s.watchId && s.state==='NO_TIE',tag);
        assert.equal(s.occasion,occasion);
        assert.equal(s.style,style);
      }
      unlockedChecks++;
      unlockedLooks+=rows.length;
    }
  }
}
const unlocked = details=>match.generateForHome({localDate:date,...details});
for (const bad of [{requiredFormality:'tie_required'},{requiredFormality:'suit_required'},
    {suitId:'S05'},{shirtId:'DS002'},{tieId:'T022'},{watchId:'watch-AP06'},
    {blazerId:'B08'},{pantId:'PW003'},{allow:()=>false}]) {
  assert.equal(unlocked(bad).length,0,JSON.stringify(bad));
}
const layered=unlocked({}).find(s=>s.blazerId);
const full=[layered.blazerId,layered.shoeId,layered.pantId];
const alternatives=unlocked({usedIds:[...full,...full]});
assert.equal(alternatives.length,4);
assert.ok(alternatives.every(s=>!full.some(id=>[s.blazerId,s.shoeId,s.pantId].includes(id))));
for (const sweaterId of ['SW007','SW008']) {
  const solo=unlocked({sweaterId});
  assert.ok(solo.length && solo.every(s=>s.sweaterId===sweaterId && !s.blazerId));
}
const home = (details = {}) => match.generateForBlazer({blazerId:'B03',localDate:date,...details});
const cold = details => home({below50:true,...details});
for (const bad of [{blazerId:undefined},{blazerId:'ANY'},{blazerId:'S01'},{blazerId:'B99'},
  {blazerId:'B04',pantId:'PJ006'},{shirtId:'DS002'},{shirtFamily:'blue'},{suitId:'S13'},
  {watchId:'watch-AP06'},{tieId:'T022'},{requiredFormality:'tie_required'},
  {requiredFormality:'suit_required'},{allow:()=>false},{limit:0}]) {
  assert.equal(cold(bad).length,0,JSON.stringify(bad));
}
assert.equal(home({pantId:'PW003'}).length,0);
assert.equal(home({pantType:'trousers'}).length,0);
assert.equal(home({below50:'false',pantId:'PW003'}).length,0);
assert.equal(home({limit:2}).length,2);
assert.equal(home({environment:reading(76)}).length,4);
assert.equal(home({environment:{source:'not_assessed',date}}).length,4);
for (const [query,isDenim] of [[{pantType:'jeans'},true],[{pantType:'trousers'},false],
  [{pantId:'PW003'},false],[{pantId:'PJ002'},true]]) {
  const rows = cold(query);
  assert.ok(rows.length);
  assert.ok(rows.every(s => jeans(s.pantId) === isDenim && (!query.pantId || s.pantId === query.pantId)));
}
// Family requests retain item caps. Exact locks exempt only their own IDs.
const family = {shirtId:'DS001',shirtFamily:'white'};
assert.equal(cold({...family,usedIds:['DS001']}).length,1);
assert.equal(cold({...family,usedIds:['DS001','DS001']}).length,0);
const exact = {shirtId:'DS001',shoeId:'shoe-11',pantId:'PJ002'};
const locked = cold({...exact,usedIds:[...Object.values(exact),...Object.values(exact)]});
assert.ok(locked.length > 2 && locked.every(s => Object.entries(exact).every(([k,v]) => s[k] === v)));
const [first] = home();
const usedIds = [first.shoeId,first.shoeId,first.pantId,first.pantId];
const replacements = home({usedIds});
assert.ok(replacements.length && replacements.every(s => s.shoeId !== first.shoeId && s.pantId !== first.pantId));
const visible = home({allow:s => s.key !== first.key});
assert.ok(visible.length && visible.every(s => s.key !== first.key));
// Shared conventional and sweater wear still suppress a second recent item.
const yesterday = {confirmed:true,localDate:'2026-12-10'};
const topwear = {id:connection.blazerConnection.knownBlazer(first.blazerId).historyId};
const pants = {id:connection.blazerConnection.knownPant(first.pantId).historyId};
for (const wear of [{selection:first},{items:{topwear,pants}}]) {
  assert.equal(home({pantId:first.pantId,history:[{...yesterday,...wear}]}).length,0);
  assert.ok(home({pantId:first.pantId,history:[{...yesterday,...wear,confirmed:false}]}).length);
}
const snow = {...reading(30),precipitation:'snowIce'};
assert.ok(cold({shoeId:'shoe-1'}).length);
assert.equal(cold({shoeId:'shoe-1',environment:snow}).length,0);
// The Home exclusions do not invalidate saved outfits or explicit knit requests.
assert.ok(match.generate({blazerId:'B08',pantId:'PJ002'}).length);
assert.ok(match.generate({blazerId:'B03',pantId:'PW003'}).length);
assert.equal(match.generate({pantId:'PJ002'}).length,20);
assert.deepEqual(snapshot(),original);
console.log(JSON.stringify({passed:true,checks,exclusions,total,unlockedChecks,unlockedLooks,storageUnchanged:true}));
