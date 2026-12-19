import { useState, type CSSProperties } from 'react';
import { Link } from '../lib/router';
import { Icon } from './Icon';
import { favoritesStore, toggleFavorite, useStore } from '../lib/storage';
import { experienceUrl, factUrl } from '../lib/registry';
import { categoryById } from '../data/categories';
import type { Difficulty, ExperienceMeta, Fact } from '../lib/types';

const diffN: Record<Difficulty, number> = { easy: 1, medium: 2, advanced: 3 };
export const DifficultyDots = ({ d }: { d: Difficulty }) => (
  <span className="diff" role="img" aria-label={`Difficulty: ${d}`} title={`Difficulty: ${d}`}>
    {[1, 2, 3].map((i) => <i key={i} className={i <= diffN[d] ? 'on' : ''} />)}
  </span>
);

export function Thumb({ hue, glyph, className = '' }: { hue: number; glyph: string; className?: string }) {
  return <div className={`thumb ${className}`} style={{ ['--h' as string]: hue } as CSSProperties} aria-hidden="true"><span className="glyph">{glyph}</span></div>;
}

export function FavoriteButton({ id, label }: { id: string; label: string }) {
  const favs = useStore(favoritesStore);
  const on = favs.includes(id);
  return (
    <button type="button" className="fav-btn" aria-pressed={on} aria-label={on ? `Remove ${label} from favorites` : `Save ${label} to favorites`}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleFavorite(id); }}>
      <Icon name="star" size={18} filled={on} />
    </button>
  );
}

export function ExperienceCard({ e }: { e: ExperienceMeta }) {
  const cat = categoryById[e.category];
  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <Link href={experienceUrl(e.id)} className="card" style={{ ['--h' as string]: e.hue } as CSSProperties}>
        <Thumb hue={e.hue} glyph={e.glyph} />
        <div className="card-body">
          <h3>{e.title}</h3>
          <p className="q">{e.question}</p>
          <div className="meta">
            <span>{cat?.short}</span><span className="dot" />
            <span>{e.minutes} min</span><span className="dot" />
            <DifficultyDots d={e.difficulty} />
          </div>
        </div>
      </Link>
      <div className="fav-corner"><FavoriteButton id={e.id} label={e.title} /></div>
    </div>
  );
}

const factGlyph = { fact: '💡', myth: '🕵️', strange: '🤯', explain60: '⏱️' } as const;
export const factLabel = { fact: 'Fact', myth: 'Myth vs Reality', strange: 'Strange but True', explain60: 'Explained in 60 seconds' } as const;
export function FactCard({ f }: { f: Fact }) {
  const hue = { science: 190, space: 235, nature: 130, body: 350, math: 160, history: 25, technology: 260, animals: 90, everyday: 45 }[f.topic] ?? 200;
  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <Link href={factUrl(f.id)} className="card" style={{ ['--h' as string]: hue } as CSSProperties}>
        <div className="card-body" style={{ paddingTop: '.4rem' }}>
          <div className="meta" style={{ marginTop: 0 }}><span aria-hidden="true">{factGlyph[f.kind]}</span><span>{factLabel[f.kind]}</span><span className="dot" /><span style={{ textTransform: 'capitalize' }}>{f.topic}</span></div>
          <h3>{f.title}</h3>
          <p className="q">{f.kind === 'myth' ? `Myth: ${f.myth}` : f.text.length > 150 ? f.text.slice(0, 148) + '…' : f.text}</p>
        </div>
      </Link>
      <div className="fav-corner"><FavoriteButton id={`fact:${f.id}`} label={f.title} /></div>
    </div>
  );
}

/** Short-lived confirmation message (copy link, saved…). */
export function useToast(): [string, (m: string) => void] {
  const [msg, setMsg] = useState('');
  const show = (m: string) => { setMsg(m); window.setTimeout(() => setMsg(''), 2200); };
  return [msg, show];
}
