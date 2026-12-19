import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { cx, fmt } from '../lib/utils';

/* ------------------------------------------------------------------ layout */
/** Standard experiment layout: a visual `stage` plus a `controls` panel (stacks on mobile). */
export function Lab({ stage, controls, below, wide = false }: { stage: ReactNode; controls: ReactNode; below?: ReactNode; wide?: boolean }) {
  return (
    <div className={cx('lab', wide && 'lab-wide')}>
      <div className="lab-stage">{stage}</div>
      <div className="lab-controls panel" role="group" aria-label="Controls">{controls}</div>
      {below && <div className="lab-below">{below}</div>}
    </div>
  );
}

export function Panel({ title, children, className }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('panel', className)}>
      {title && <h3 className="panel-title">{title}</h3>}
      {children}
    </section>
  );
}

export function Callout({ tone = 'info', title, children }: { tone?: 'info' | 'fact' | 'warn'; title?: string; children: ReactNode }) {
  return (
    <div className={cx('callout', `callout-${tone}`)} role={tone === 'warn' ? 'note' : undefined}>
      <Icon name={tone === 'fact' ? 'sparkles' : tone === 'warn' ? 'warning' : 'info'} size={18} />
      <div>{title && <strong>{title} </strong>}{children}</div>
    </div>
  );
}

/* ---------------------------------------------------------------- controls */
export function Slider({ label, value, min, max, step = 1, onChange, unit = '', format, hint, marks }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void;
  unit?: string; format?: (v: number) => string; hint?: string; marks?: { value: number; label: string }[];
}) {
  const id = useId();
  const pct = ((value - min) / (max - min)) * 100;
  const shown = format ? format(value) : fmt(value, 3);
  return (
    <div className="ctl">
      <div className="ctl-head">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id}>{shown}{unit && <span className="unit"> {unit}</span>}</output>
      </div>
      <input id={id} className="range" type="range" min={min} max={max} step={step} value={value}
        style={{ ['--pct' as string]: `${pct}%` }}
        aria-valuetext={`${shown} ${unit}`.trim()}
        onChange={(e) => onChange(parseFloat(e.target.value))} />
      {marks && (
        <div className="range-marks" aria-hidden="true">
          {marks.map((m) => <button key={m.label} type="button" tabIndex={-1} onClick={() => onChange(m.value)}>{m.label}</button>)}
        </div>
      )}
      {hint && <p className="ctl-hint">{hint}</p>}
    </div>
  );
}

export function Segmented<T extends string | number>({ label, options, value, onChange }: {
  label: string; options: { value: T; label: ReactNode; title?: string }[]; value: T; onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div className="ctl">
      <div className="ctl-head"><span id={id}>{label}</span></div>
      <div className="seg" role="radiogroup" aria-labelledby={id}>
        {options.map((o) => (
          <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} title={o.title}
            className={cx('seg-btn', o.value === value && 'on')} onClick={() => onChange(o.value)}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  const id = useId();
  return (
    <div className="ctl ctl-toggle">
      <label htmlFor={id}>{label}</label>
      <button id={id} type="button" role="switch" aria-checked={checked} className={cx('switch', checked && 'on')} onClick={() => onChange(!checked)}><span /></button>
      {hint && <p className="ctl-hint">{hint}</p>}
    </div>
  );
}

export function Select<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div className="ctl">
      <div className="ctl-head"><label htmlFor={id}>{label}</label></div>
      <select id={id} className="select" value={String(value)}
        onChange={(e) => { const o = options.find((x) => String(x.value) === e.target.value); if (o) onChange(o.value); }}>
        {options.map((o) => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
      </select>
    </div>
  );
}

export function NumberField({ label, value, onChange, min, max, step = 1, unit }: {
  label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; unit?: string;
}) {
  const id = useId();
  return (
    <div className="ctl">
      <div className="ctl-head"><label htmlFor={id}>{label}</label>{unit && <span className="unit">{unit}</span>}</div>
      <input id={id} className="field" type="number" inputMode="decimal" value={Number.isFinite(value) ? value : ''} min={min} max={max} step={step}
        onChange={(e) => { const v = parseFloat(e.target.value); onChange(Number.isFinite(v) ? v : 0); }} />
    </div>
  );
}

export function Btn({ children, icon, variant = 'soft', size = 'md', className, ...rest }: {
  children?: ReactNode; icon?: IconName; variant?: 'primary' | 'soft' | 'ghost' | 'accent'; size?: 'sm' | 'md' | 'lg';
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...rest} className={cx('btn', `btn-${variant}`, `btn-${size}`, className)}>
      {icon && <Icon name={icon} size={size === 'lg' ? 20 : 17} />}{children}
    </button>
  );
}

export function PlayPause({ playing, onToggle, label = 'animation' }: { playing: boolean; onToggle: () => void; label?: string }) {
  return (
    <Btn icon={playing ? 'pause' : 'play'} onClick={onToggle} aria-pressed={playing} aria-label={`${playing ? 'Pause' : 'Play'} ${label}`}>
      {playing ? 'Pause' : 'Play'}
    </Btn>
  );
}

/* ----------------------------------------------------------------- readouts */
export function Stat({ label, value, unit, tone }: { label: string; value: ReactNode; unit?: string; tone?: 'a' | 'b' | 'c' }) {
  return (
    <div className={cx('stat', tone && `stat-${tone}`)}>
      <div className="stat-v">{value}{unit && <span className="unit"> {unit}</span>}</div>
      <div className="stat-l">{label}</div>
    </div>
  );
}
export const StatRow = ({ children }: { children: ReactNode }) => <div className="stat-row">{children}</div>;

/** Count-up number. Jumps instantly when the user prefers reduced motion. */
export function Counter({ to, duration = 900, format = (n: number) => Math.round(n).toLocaleString('en-US') }: { to: number; duration?: number; format?: (n: number) => string }) {
  const [v, setV] = useState(0);
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    if (reduced) { setV(to); return; }
    let raf = 0; const t0 = performance.now(); const from = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / duration);
      setV(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, duration, reduced]);
  return <>{format(v)}</>;
}

/* -------------------------------------------------------------- disclosure */
export function Expandable({ title, children, defaultOpen = false }: { title: ReactNode; children: ReactNode; defaultOpen?: boolean }) {
  return (
    <details className="expand" open={defaultOpen}>
      <summary>{title}<Icon name="chevronRight" size={18} /></summary>
      <div className="expand-body">{children}</div>
    </details>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; label: string }) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const n = (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    onChange(tabs[n].id); refs.current[tabs[n].id]?.focus();
  };
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {tabs.map((t, i) => (
        <button key={t.id} ref={(el) => { refs.current[t.id] = el; }} role="tab" type="button" aria-selected={t.id === value} tabIndex={t.id === value ? 0 : -1}
          className={cx('tab', t.id === value && 'on')} onClick={() => onChange(t.id)} onKeyDown={(e) => onKey(e, i)}>{t.label}</button>
      ))}
    </div>
  );
}

export function EmptyState({ glyph = '🔭', title, children }: { glyph?: string; title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-glyph" aria-hidden="true">{glyph}</div>
      <h3>{title}</h3>
      {children && <div className="empty-body">{children}</div>}
    </div>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return <div className="loading" role="status" aria-live="polite"><span className="spinner" aria-hidden="true" /><span>{label}…</span></div>;
}
