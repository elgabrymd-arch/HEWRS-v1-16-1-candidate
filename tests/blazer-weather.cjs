'use strict';
const assert = require('node:assert/strict');
require('../src/weather-context.js');
const base = globalThis.HEWRSWeather;
require('../src/blazer-weather.js');
const w = globalThis.HEWRSWeather;
const date = '2026-12-11', tomorrow = '2026-12-12', now = Date.parse(date+'T13:00:00Z');
const manual = {date, source:'manual', season:'Winter', precipitation:'dry'};
const place = {label:'Test', latitude:42, longitude:-71};

assert.equal(w.below50(null),false);
assert.equal(w.below50({source:'not_assessed', date, feelsF:32}),false);
assert.equal(w.below50({...manual, temperatureBand:'cold', below50:'false'}),false);
assert.equal(w.below50({...manual, temperatureBand:'cool', below50:true}),false);
const rows = w.temperatureRows(null);
assert.deepEqual(rows.map(r=>r.value), ['veryHot','hot','mildWarm','cool','cold50Plus','coldBelow50','veryCold']);
for (const {value,label} of rows) {
  const state = {...manual, ...w.manualTemperature(value)};
  const backend = new Map();
  const storage = {getItem:key=>backend.get(key)??null, setItem:(key,v)=>backend.set(key,v)};
  w.create({backend:storage}).apply(state);
  const restored = w.create({backend:storage}).request(date);
  assert.deepEqual(restored,state);
  assert.equal(w.temperatureChoice(restored),value);
  assert.equal(w.temperatureLabel(restored),label);
  assert.equal(w.below50(restored), ['coldBelow50','veryCold'].includes(value));
  assert.ok(base.BANDS.includes(restored.temperatureBand));
  assert.deepEqual(base.validate(restored),restored);
}
const legacy = {...manual,temperatureBand:'cold'};
assert.deepEqual(w.validate(legacy), legacy);
assert.equal(w.temperatureChoice(legacy),'cold');
assert.ok(w.temperatureRows(legacy).some(row=>row.value==='cold' && row.disabled));
assert.equal(w.below50(legacy),false);
for (const feelsF of [39.9,40,49.9,50,50.1,54.9,55]) {
  const opposite = feelsF < 50 ? 55 : 42;
  const fixture = {
    current_units:{temperature_2m:'°F',apparent_temperature:'°F',precipitation:'mm'},
    current:{time:date+'T08:00',temperature_2m:opposite,apparent_temperature:feelsF,weather_code:0,precipitation:0},
    daily_units:{temperature_2m_max:'°F',apparent_temperature_max:'°F',precipitation_sum:'mm'},
    daily:{time:[tomorrow],temperature_2m_max:[opposite],apparent_temperature_max:[feelsF],weather_code:[0],precipitation_sum:[0]}
  };
  for (const day of [date,tomorrow]) {
    const env = w.parseForecast(fixture,place,day,now);
    assert.equal(env.source,day===date?'live':'forecast');
    assert.equal(w.below50(env),feelsF<50);
    const selection = {...manual, ...w.manualTemperature(w.temperatureChoice(env))};
    assert.equal(w.below50(selection),feelsF<50);
    assert.equal(selection.temperatureBand,env.temperatureBand);
    const store = w.create({now:()=>now+91*60000});
    store.apply(env);
    assert.throws(()=>store.request(day), /stale/);
  }
}
console.log('PASS blazer threshold for 14 provider readings, 7 manual settings, legacy and unassessed weather');
