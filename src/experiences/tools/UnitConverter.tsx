import { useMemo, useState } from 'react';
import { Btn, Callout, NumberField, Select, Segmented } from '../../components/controls';
import { useUrlState } from '../../hooks/useUrlState';
import type { ExperienceProps } from '../../lib/types';

/** factor = how many base units in one of this unit. Values are exact definitions or standard rounded constants. */
interface Unit { id: string; label: string; f: number }
const T: Record<string, { label: string; base: string; units: Unit[] }> = {
  length: { label: 'Length', base: 'metre', units: [
    { id: 'mm', label: 'millimetre (mm)', f: 1e-3 }, { id: 'cm', label: 'centimetre (cm)', f: 1e-2 }, { id: 'm', label: 'metre (m)', f: 1 }, { id: 'km', label: 'kilometre (km)', f: 1e3 },
    { id: 'in', label: 'inch (in)', f: 0.0254 }, { id: 'ft', label: 'foot (ft)', f: 0.3048 }, { id: 'yd', label: 'yard (yd)', f: 0.9144 }, { id: 'mi', label: 'mile (mi)', f: 1609.344 }, { id: 'nmi', label: 'nautical mile', f: 1852 },
    { id: 'au', label: 'astronomical unit (AU)', f: 149597870700 }, { id: 'ly', label: 'light-year', f: 9460730472580800 } ] },
  mass: { label: 'Mass', base: 'kilogram', units: [
    { id: 'mg', label: 'milligram (mg)', f: 1e-6 }, { id: 'g', label: 'gram (g)', f: 1e-3 }, { id: 'kg', label: 'kilogram (kg)', f: 1 }, { id: 't', label: 'tonne (t)', f: 1000 },
    { id: 'oz', label: 'ounce (oz)', f: 0.028349523125 }, { id: 'lb', label: 'pound (lb)', f: 0.45359237 }, { id: 'st', label: 'stone (st)', f: 6.35029318 } ] },
  time: { label: 'Time', base: 'second', units: [
    { id: 'ms', label: 'millisecond', f: 1e-3 }, { id: 's', label: 'second', f: 1 }, { id: 'min', label: 'minute', f: 60 }, { id: 'h', label: 'hour', f: 3600 },
    { id: 'd', label: 'day', f: 86400 }, { id: 'wk', label: 'week', f: 604800 }, { id: 'yr', label: 'year (365.25 days)', f: 31557600 } ] },
  speed: { label: 'Speed', base: 'm/s', units: [
    { id: 'ms', label: 'metres/second (m/s)', f: 1 }, { id: 'kmh', label: 'kilometres/hour (km/h)', f: 1 / 3.6 }, { id: 'mph', label: 'miles/hour (mph)', f: 0.44704 }, { id: 'kn', label: 'knot', f: 1852 / 3600 }, { id: 'c', label: 'speed of light (c)', f: 299792458 } ] },
  area: { label: 'Area', base: 'm²', units: [
    { id: 'cm2', label: 'cm²', f: 1e-4 }, { id: 'm2', label: 'm²', f: 1 }, { id: 'ha', label: 'hectare', f: 1e4 }, { id: 'km2', label: 'km²', f: 1e6 },
    { id: 'in2', label: 'in²', f: 0.00064516 }, { id: 'ft2', label: 'ft²', f: 0.09290304 }, { id: 'ac', label: 'acre', f: 4046.8564224 }, { id: 'mi2', label: 'mi²', f: 2589988.110336 } ] },
  volume: { label: 'Volume', base: 'litre', units: [
    { id: 'ml', label: 'millilitre (mL)', f: 1e-3 }, { id: 'l', label: 'litre (L)', f: 1 }, { id: 'm3', label: 'm³', f: 1000 },
    { id: 'tsp', label: 'US teaspoon', f: 0.00492892159375 }, { id: 'tbsp', label: 'US tablespoon', f: 0.01478676478125 }, { id: 'cup', label: 'US cup', f: 0.2365882365 }, { id: 'galus', label: 'US gallon', f: 3.785411784 }, { id: 'galuk', label: 'UK gallon', f: 4.54609 } ] },
  energy: { label: 'Energy', base: 'joule', units: [
    { id: 'j', label: 'joule (J)', f: 1 }, { id: 'kj', label: 'kilojoule (kJ)', f: 1e3 }, { id: 'cal', label: 'calorie (thermochemical)', f: 4.184 }, { id: 'kcal', label: 'kilocalorie (food Calorie)', f: 4184 },
    { id: 'wh', label: 'watt-hour', f: 3600 }, { id: 'kwh', label: 'kilowatt-hour', f: 3.6e6 }, { id: 'ev', label: 'electronvolt', f: 1.602176634e-19 } ] },
  pressure: { label: 'Pressure', base: 'pascal', units: [
    { id: 'pa', label: 'pascal (Pa)', f: 1 }, { id: 'kpa', label: 'kilopascal', f: 1e3 }, { id: 'bar', label: 'bar', f: 1e5 }, { id: 'atm', label: 'atmosphere (atm)', f: 101325 },
    { id: 'psi', label: 'psi', f: 6894.757293168 }, { id: 'mmhg', label: 'mmHg (torr ≈)', f: 133.322387415 } ] },
  data: { label: 'Data size', base: 'byte', units: [
    { id: 'b', label: 'byte (B)', f: 1 }, { id: 'kb', label: 'kilobyte (kB = 1,000 B)', f: 1e3 }, { id: 'mb', label: 'megabyte (MB = 10⁶ B)', f: 1e6 }, { id: 'gb', label: 'gigabyte (GB = 10⁹ B)', f: 1e9 }, { id: 'tb', label: 'terabyte (TB = 10¹² B)', f: 1e12 },
    { id: 'kib', label: 'kibibyte (KiB = 1,024 B)', f: 1024 }, { id: 'mib', label: 'mebibyte (MiB = 1,024² B)', f: 1048576 }, { id: 'gib', label: 'gibibyte (GiB = 1,024³ B)', f: 1073741824 }, { id: 'bit', label: 'bit', f: 0.125 } ] },
  angle: { label: 'Angle', base: 'degree', units: [
    { id: 'deg', label: 'degree (°)', f: 1 }, { id: 'rad', label: 'radian', f: 180 / Math.PI }, { id: 'grad', label: 'gradian', f: 0.9 }, { id: 'turn', label: 'full turn', f: 360 }, { id: 'arcmin', label: 'arcminute', f: 1 / 60 }, { id: 'arcsec', label: 'arcsecond', f: 1 / 3600 } ] },
  temp: { label: 'Temperature', base: 'kelvin', units: [ { id: 'c', label: 'Celsius (°C)', f: 1 }, { id: 'f', label: 'Fahrenheit (°F)', f: 1 }, { id: 'k', label: 'Kelvin (K)', f: 1 } ] },
};

const toKelvin = (u: string, v: number) => (u === 'c' ? v + 273.15 : u === 'f' ? ((v - 32) * 5) / 9 + 273.15 : v);
const fromKelvin = (u: string, k: number) => (u === 'c' ? k - 273.15 : u === 'f' ? ((k - 273.15) * 9) / 5 + 32 : k);

function pretty(v: number): string {
  if (!isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e12 || a < 1e-6) return v.toExponential(6).replace(/\.?0+e/, 'e');
  return Number(v.toPrecision(10)).toLocaleString('en-US', { maximumFractionDigits: 10 });
}

export default function UnitConverter(_: ExperienceProps) {
  const [cat, setCat] = useUrlState('cat', 'length');
  const group = T[cat] ?? T.length;
  const [from, setFrom] = useUrlState('from', '');
  const [to, setTo] = useUrlState('to', '');
  const [val, setVal] = useUrlState('v', 1);
  const [copied, setCopied] = useState(false);
  const fu = group.units.find((u) => u.id === from) ?? group.units[Math.min(2, group.units.length - 1)];
  const tu = group.units.find((u) => u.id === to) ?? group.units[Math.min(3, group.units.length - 1)];

  const out = useMemo(() => cat === 'temp' ? fromKelvin(tu.id, toKelvin(fu.id, val)) : (val * fu.f) / tu.f, [cat, fu, tu, val]);
  const table = useMemo(() => group.units.map((u) => ({ u, v: cat === 'temp' ? fromKelvin(u.id, toKelvin(fu.id, val)) : (val * fu.f) / u.f })), [group, cat, fu, val]);
  const opts = group.units.map((u) => ({ value: u.id, label: u.label }));

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div className="panel">
        <div style={{ marginBottom: '1rem' }}>
          <Segmented label="What are you measuring?" value={cat} onChange={(c) => { setCat(c); setFrom(''); setTo(''); }}
            options={Object.entries(T).map(([k, v]) => ({ value: k, label: v.label }))} />
        </div>
        <div className="x-tools-conv">
          <div style={{ display: 'grid', gap: '.6rem' }}>
            <NumberField label="Value" value={val} onChange={setVal} step={cat === 'temp' ? 1 : 'any' as unknown as number} />
            <Select label="From" value={fu.id} options={opts} onChange={setFrom} />
          </div>
          <Btn icon="shuffle" aria-label="Swap units" onClick={() => { const a = fu.id, b = tu.id; setFrom(b); setTo(a); }} />
          <div style={{ display: 'grid', gap: '.6rem' }}>
            <div className="stat stat-a" aria-live="polite"><div className="stat-v" style={{ wordBreak: 'break-all' }}>{pretty(out)}</div><div className="stat-l">{tu.label}</div></div>
            <Select label="To" value={tu.id} options={opts} onChange={setTo} />
          </div>
        </div>
        <Btn icon="copy" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(String(out)); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* blocked */ } }}>{copied ? 'Copied!' : 'Copy result'}</Btn>
      </div>
      <div className="panel">
        <h3 className="panel-title">{val} {fu.label} in every {group.label.toLowerCase()} unit</h3>
        <div className="table-wrap"><table className="data"><tbody>{table.map(({ u, v }) => <tr key={u.id}><td>{u.label}</td><td style={{ textAlign: 'right', fontFamily: 'var(--mono)' }}>{pretty(v)}</td></tr>)}</tbody></table></div>
      </div>
      {cat === 'data' && <Callout tone="info">Storage makers use decimal units (1 GB = 1,000,000,000 bytes) while many operating systems show binary units (1 GiB = 1,073,741,824 bytes) - that is why a "500 GB" drive looks smaller on a computer.</Callout>}
      {cat === 'temp' && <Callout tone="info">Temperature units are not just multiples of each other - Celsius and Fahrenheit also have different zero points, so the converter goes through Kelvin.</Callout>}
    </div>
  );
}
