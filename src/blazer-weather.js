// Split the one ambiguous manual band for blazer recommendations while
// keeping the six established weather bands used by all other matchers.
(function(root) {
  'use strict';
  const weather = root.HEWRSWeather;
  const labels = Object.freeze({...weather.LABELS,
    cold50Plus:'Cold (50–54°F)', coldBelow50:'Cold (40–49°F)'});

  // Weather.request and the generation engine check the outfit date and
  // freshness. Live readings and the forecast high retain decimal precision.
  function below50(env) {
    if (!env || !['live','forecast','manual'].includes(env.source)) return false;
    if (Number.isFinite(env.feelsF)) return env.feelsF < 50;
    return env.source === 'manual' && (env.temperatureBand === 'veryCold' ||
      (env.temperatureBand === 'cold' && env.below50 === true));
  }

  function manualTemperature(choice) {
    if (choice === 'cold50Plus' || choice === 'coldBelow50')
      return {temperatureBand:'cold', below50:choice === 'coldBelow50'};
    return {temperatureBand:choice};
  }

  function temperatureChoice(env) {
    const band = env?.temperatureBand || '';
    if (band !== 'cold') return band;
    if (Number.isFinite(env.feelsF) || (env.source === 'manual' && typeof env.below50 === 'boolean'))
      return below50(env) ? 'coldBelow50' : 'cold50Plus';
    // Keep a previously saved 40–54°F choice intact without guessing a side.
    return 'cold';
  }

  function temperatureRows(env) {
    const legacy = temperatureChoice(env) === 'cold';
    return weather.BANDS.flatMap(band => band === 'cold'
      ? ['cold50Plus','coldBelow50',...(legacy ? ['cold'] : [])] : [band])
      .map(value => ({value, label:labels[value], disabled:value === 'cold'}));
  }

  root.HEWRSWeather = Object.freeze({...weather, below50, temperatureRows,
    manualTemperature, temperatureChoice, temperatureLabel:env => labels[temperatureChoice(env)]});
})(globalThis);
