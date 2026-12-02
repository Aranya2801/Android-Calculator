// Unit definitions.
//
// Each unit says how to get to the category's base unit:  base = x * factor + offset.
// factor/offset are written in calculator syntax so the same exact engine does the
// conversion. That way 1 mi -> km gives exactly 1.609344 and radians -> degrees
// keeps π symbolic until the very end. Where a definition is exact by standard
// (inch, pound, light-year, eV...) the exact value is used.

export interface Unit {
  id: string
  name: string
  symbol: string
  factor: string
  offset?: string
}

export interface UnitCategory {
  id: string
  name: string
  base: string
  units: Unit[]
}

const u = (id: string, name: string, symbol: string, factor: string, offset?: string): Unit => ({
  id,
  name,
  symbol,
  factor,
  offset,
})

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'length',
    name: 'Length',
    base: 'm',
    units: [
      u('km', 'Kilometre', 'km', '1000'),
      u('m', 'Metre', 'm', '1'),
      u('cm', 'Centimetre', 'cm', '0.01'),
      u('mm', 'Millimetre', 'mm', '0.001'),
      u('um', 'Micrometre', 'µm', '1E-6'),
      u('nm', 'Nanometre', 'nm', '1E-9'),
      u('mi', 'Mile', 'mi', '1609.344'),
      u('yd', 'Yard', 'yd', '0.9144'),
      u('ft', 'Foot', 'ft', '0.3048'),
      u('in', 'Inch', 'in', '0.0254'),
      u('nmi', 'Nautical mile', 'nmi', '1852'),
      u('au', 'Astronomical unit', 'AU', '149597870700'),
      u('ly', 'Light-year', 'ly', '9460730472580800'),
    ],
  },
  {
    id: 'mass',
    name: 'Mass',
    base: 'kg',
    units: [
      u('t', 'Tonne', 't', '1000'),
      u('kg', 'Kilogram', 'kg', '1'),
      u('g', 'Gram', 'g', '0.001'),
      u('mg', 'Milligram', 'mg', '1E-6'),
      u('lb', 'Pound', 'lb', '0.45359237'),
      u('oz', 'Ounce', 'oz', '0.45359237÷16'),
      u('st', 'Stone', 'st', '0.45359237×14'),
      u('ton', 'Short ton (US)', 'ton', '0.45359237×2000'),
      u('ct', 'Carat', 'ct', '0.0002'),
      u('tola', 'Tola', 'tola', '0.0116638038'),
    ],
  },
  {
    id: 'temperature',
    name: 'Temperature',
    base: 'K',
    units: [
      u('c', 'Celsius', '°C', '1', '273.15'),
      u('f', 'Fahrenheit', '°F', '5÷9', '459.67×5÷9'),
      u('k', 'Kelvin', 'K', '1'),
      u('r', 'Rankine', '°R', '5÷9'),
    ],
  },
  {
    id: 'area',
    name: 'Area',
    base: 'm²',
    units: [
      u('km2', 'Square kilometre', 'km²', '1E6'),
      u('ha', 'Hectare', 'ha', '1E4'),
      u('m2', 'Square metre', 'm²', '1'),
      u('cm2', 'Square centimetre', 'cm²', '1E-4'),
      u('mi2', 'Square mile', 'mi²', '1609.344²'),
      u('ac', 'Acre', 'ac', '4046.8564224'),
      u('yd2', 'Square yard', 'yd²', '0.9144²'),
      u('ft2', 'Square foot', 'ft²', '0.3048²'),
      u('in2', 'Square inch', 'in²', '0.0254²'),
      u('bigha', 'Bigha (West Bengal)', 'bigha', '14400×0.3048²'),
    ],
  },
  {
    id: 'volume',
    name: 'Volume',
    base: 'L',
    units: [
      u('m3', 'Cubic metre', 'm³', '1000'),
      u('l', 'Litre', 'L', '1'),
      u('ml', 'Millilitre', 'mL', '0.001'),
      u('gal', 'Gallon (US)', 'gal', '3.785411784'),
      u('galuk', 'Gallon (UK)', 'gal UK', '4.54609'),
      u('qt', 'Quart (US)', 'qt', '3.785411784÷4'),
      u('pt', 'Pint (US)', 'pt', '3.785411784÷8'),
      u('cup', 'Cup (US)', 'cup', '3.785411784÷16'),
      u('floz', 'Fluid ounce (US)', 'fl oz', '3.785411784÷128'),
      u('ft3', 'Cubic foot', 'ft³', '0.3048³×1000'),
      u('in3', 'Cubic inch', 'in³', '0.0254³×1000'),
    ],
  },
  {
    id: 'speed',
    name: 'Speed',
    base: 'm/s',
    units: [
      u('ms', 'Metre per second', 'm/s', '1'),
      u('kmh', 'Kilometre per hour', 'km/h', '1000÷3600'),
      u('mph', 'Mile per hour', 'mph', '1609.344÷3600'),
      u('kn', 'Knot', 'kn', '1852÷3600'),
      u('fts', 'Foot per second', 'ft/s', '0.3048'),
      // speed of sound at 15 °C, sea level (ISA)
      u('mach', 'Mach (sea level)', 'Ma', '340.294'),
    ],
  },
  {
    id: 'time',
    name: 'Time',
    base: 's',
    units: [
      u('yr', 'Year (avg.)', 'yr', '365.2425×86400'),
      u('mo', 'Month (avg.)', 'mo', '365.2425×86400÷12'),
      u('wk', 'Week', 'wk', '604800'),
      u('d', 'Day', 'd', '86400'),
      u('h', 'Hour', 'h', '3600'),
      u('min', 'Minute', 'min', '60'),
      u('s', 'Second', 's', '1'),
      u('ms', 'Millisecond', 'ms', '0.001'),
      u('us', 'Microsecond', 'µs', '1E-6'),
      u('ns', 'Nanosecond', 'ns', '1E-9'),
    ],
  },
  {
    id: 'data',
    name: 'Data',
    base: 'B',
    units: [
      u('bit', 'Bit', 'bit', '1÷8'),
      u('B', 'Byte', 'B', '1'),
      u('KB', 'Kilobyte', 'KB', '1E3'),
      u('MB', 'Megabyte', 'MB', '1E6'),
      u('GB', 'Gigabyte', 'GB', '1E9'),
      u('TB', 'Terabyte', 'TB', '1E12'),
      u('PB', 'Petabyte', 'PB', '1E15'),
      u('KiB', 'Kibibyte', 'KiB', '2^10'),
      u('MiB', 'Mebibyte', 'MiB', '2^20'),
      u('GiB', 'Gibibyte', 'GiB', '2^30'),
      u('TiB', 'Tebibyte', 'TiB', '2^40'),
    ],
  },
  {
    id: 'energy',
    name: 'Energy',
    base: 'J',
    units: [
      u('j', 'Joule', 'J', '1'),
      u('kj', 'Kilojoule', 'kJ', '1000'),
      u('cal', 'Calorie (thermochemical)', 'cal', '4.184'),
      u('kcal', 'Kilocalorie', 'kcal', '4184'),
      u('wh', 'Watt-hour', 'Wh', '3600'),
      u('kwh', 'Kilowatt-hour', 'kWh', '3.6E6'),
      u('btu', 'BTU (IT)', 'BTU', '1055.05585262'),
      u('ev', 'Electronvolt', 'eV', '1.602176634E-19'),
    ],
  },
  {
    id: 'power',
    name: 'Power',
    base: 'W',
    units: [
      u('w', 'Watt', 'W', '1'),
      u('kw', 'Kilowatt', 'kW', '1000'),
      u('mw', 'Megawatt', 'MW', '1E6'),
      // mechanical horsepower = 550 ft·lbf/s
      u('hp', 'Horsepower', 'hp', '550×0.3048×0.45359237×9.80665'),
      u('ps', 'Metric horsepower', 'PS', '75×9.80665'),
      u('btuh', 'BTU per hour', 'BTU/h', '1055.05585262÷3600'),
    ],
  },
  {
    id: 'pressure',
    name: 'Pressure',
    base: 'Pa',
    units: [
      u('pa', 'Pascal', 'Pa', '1'),
      u('kpa', 'Kilopascal', 'kPa', '1000'),
      u('bar', 'Bar', 'bar', '1E5'),
      u('atm', 'Atmosphere', 'atm', '101325'),
      u('psi', 'Pound per sq. inch', 'psi', '0.45359237×9.80665÷0.0254²'),
      u('mmhg', 'Millimetre of mercury', 'mmHg', '133.322387415'),
      u('torr', 'Torr', 'Torr', '101325÷760'),
    ],
  },
  {
    id: 'angle',
    name: 'Angle',
    base: '°',
    units: [
      u('deg', 'Degree', '°', '1'),
      u('rad', 'Radian', 'rad', '180÷π'),
      u('grad', 'Gradian', 'grad', '0.9'),
      u('arcmin', 'Arcminute', '′', '1÷60'),
      u('arcsec', 'Arcsecond', '″', '1÷3600'),
      u('rev', 'Revolution', 'rev', '360'),
    ],
  },
]

/** Calculator expression converting `x` (already in source form) from one unit to another. */
export function conversionExpression(x: string, from: Unit, to: Unit): string {
  const toBase = `(${x})×(${from.factor})` + (from.offset ? `+(${from.offset})` : '')
  const shifted = to.offset ? `(${toBase})−(${to.offset})` : toBase
  return `(${shifted})÷(${to.factor})`
}
