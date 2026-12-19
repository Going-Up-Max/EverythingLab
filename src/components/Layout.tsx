import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from '../lib/router';
import { Icon } from './Icon';
import { applyTheme, themeStore, useStore, type ThemePref } from '../lib/storage';
import { categories } from '../data/categories';
import { categoryUrl, randomDiscoveryUrl } from '../lib/registry';
import { navigate } from '../lib/router';

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="EverythingLab home">
      <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true">
        <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#22d3ee" /><stop offset="1" stopColor="#8b5cf6" /></linearGradient></defs>
        <path d="M15 4h10M17 4v11L7.5 31A3 3 0 0 0 10 36h20a3 3 0 0 0 2.5-5L23 15V4" fill="none" stroke="url(#lg)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="16" cy="29" r="2.4" fill="#ffb02e" /><circle cx="24" cy="26" r="1.8" fill="#22d3ee" /><circle cx="21" cy="31" r="1.4" fill="#a78bfa" />
      </svg>
      <span>Everything<b>Lab</b></span>
    </Link>
  );
}

const links: [string, string][] = [['Explore', '/explore'], ['Experiments', '/experiments'], ['Discoveries', '/discoveries'], ['Brain Games', '/brain-games'], ['About', '/about']];

export function Header() {
  const { path } = useLocation();
  const [open, setOpen] = useState(false);
  const pref = useStore(themeStore);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    applyTheme(pref);
    if (pref !== 'system') return;
    const m = window.matchMedia('(prefers-color-scheme: dark)');
    const f = () => applyTheme('system');
    m.addEventListener('change', f); return () => m.removeEventListener('change', f);
  }, [pref]);
  const isDark = document.documentElement.dataset.theme !== 'light';
  const next: ThemePref = isDark ? 'light' : 'dark';
  return (
    <header className="site-header">
      <div className="container nav">
        <Logo />
        <nav className={`nav-links ${open ? 'open' : ''}`} id="site-nav" aria-label="Main">
          {links.map(([label, href]) => (
            <Link key={href} href={href} aria-current={path === href || (href !== '/' && path.startsWith(href + '/')) ? 'page' : undefined}>{label}</Link>
          ))}
        </nav>
        <div className="nav-actions">
          <Link href="/search" className="icon-btn" aria-label="Search"><Icon name="search" /></Link>
          <button type="button" className="icon-btn" aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`} onClick={() => themeStore.set(next)}>
            <Icon name={isDark ? 'sun' : 'moon'} />
          </button>
          <button type="button" className="icon-btn menu-btn" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo />
            <p className="muted" style={{ marginTop: '.8rem', maxWidth: '36ch' }}>Curiosity Has No Limits. Explore. Experiment. Discover.</p>
            <button type="button" className="btn btn-accent btn-sm" onClick={() => navigate(randomDiscoveryUrl())}><Icon name="shuffle" size={16} />Surprise me</button>
          </div>
          <div><h4>Explore</h4><ul>{categories.slice(0, 5).map((c) => <li key={c.id}><Link href={categoryUrl(c.id)}>{c.short}</Link></li>)}</ul></div>
          <div><h4>More</h4><ul>{categories.slice(5).map((c) => <li key={c.id}><Link href={categoryUrl(c.id)}>{c.short}</Link></li>)}</ul></div>
          <div><h4>EverythingLab</h4><ul>
            <li><Link href="/discoveries">Amazing facts</Link></li><li><Link href="/brain-games">Brain games</Link></li>
            <li><Link href="/favorites">My favorites</Link></li><li><Link href="/about">About &amp; sources</Link></li>
          </ul></div>
        </div>
        <small>No accounts, no tracking, no ads. Your favorites and scores live only in this browser. Simplified models are for learning - not precise predictions. Nothing here is medical advice.</small>
      </div>
    </footer>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="backdrop" aria-hidden="true" />
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1}>{children}</main>
      <Footer />
    </>
  );
}
