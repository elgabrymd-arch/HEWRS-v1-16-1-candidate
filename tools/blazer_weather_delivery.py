"""Install the blazer threshold in V3 without changing the historical weather engine."""
from pathlib import Path
from ivory_trousers_delivery import after, read

ROOT = Path(__file__).resolve().parents[1]
MODULE = 'src/blazer-weather.js'


def install(code):
    code = after(code, 'src/weather-context.js',
                 '/* V3 BLAZER SOURCE: ' + MODULE + ' */\n' + read(ROOT, MODULE).decode() + '\n;\n')
    changes = (
        ("temp.input.value=draft?.temperatureBand||''", "temp.input.value=root.HEWRSWeather.temperatureChoice(draft)"),
        ("root.HEWRSWeather.BANDS.map(value=>({value,label:root.HEWRSWeather.LABELS[value]}))],draft?.temperatureBand||''",
         "root.HEWRSWeather.temperatureRows(draft)],root.HEWRSWeather.temperatureChoice(draft)"),
        ('temperatureBand:temp.input.value', '...root.HEWRSWeather.manualTemperature(temp.input.value)'),
        ('root.HEWRSWeather.LABELS[value.temperatureBand]', 'root.HEWRSWeather.temperatureLabel(value)'),
        # A reading of 49.9°F must not be displayed as 50°F when the rule is active.
        ('Math.round(w.feelsF)', 'w.feelsF'),
        ('Math.round(value.feelsF)', 'value.feelsF'),
    )
    for old, new in changes:
        if code.count(old) != 1:
            raise ValueError('Expected one blazer weather installation point for ' + old)
        code = code.replace(old, new)
    return code
