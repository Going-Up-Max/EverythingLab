import type { ReactNode } from 'react';
import { Link } from '../lib/router';
import { useDocumentMeta } from '../lib/seo';

export function PageHead({ title, intro, crumbs, children }: { title: ReactNode; intro?: ReactNode; crumbs?: [string, string?][]; children?: ReactNode }) {
  return (
    <div className="page-head container">
      {crumbs && (
        <nav className="crumbs" aria-label="Breadcrumb">
          {crumbs.map(([label, href], i) => (
            <span key={label} style={{ display: 'contents' }}>
              {href ? <Link href={href}>{label}</Link> : <span aria-current="page">{label}</span>}
              {i < crumbs.length - 1 && <span aria-hidden="true">/</span>}
            </span>
          ))}
        </nav>
      )}
      <h1>{title}</h1>
      {intro && <p>{intro}</p>}
      {children}
    </div>
  );
}

export function Meta({ title, description, path }: { title: string; description: string; path: string }) {
  useDocumentMeta(title, description, path);
  return null;
}

export function SectionHead({ title, intro, action }: { title: ReactNode; intro?: ReactNode; action?: ReactNode }) {
  return (
    <div className="section-head">
      <div><h2>{title}</h2>{intro && <p>{intro}</p>}</div>
      {action}
    </div>
  );
}
