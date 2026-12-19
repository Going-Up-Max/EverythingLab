import { useEffect } from 'react';
import { withBase } from './router';

const SITE = __SITE__;
function setMeta(sel: string, attr: string, val: string, create?: () => HTMLElement) {
  let el = document.head.querySelector<HTMLElement>(sel);
  if (!el && create) { el = create(); document.head.appendChild(el); }
  el?.setAttribute(attr, val);
}
/** Keep <title>, description, canonical and social tags in step with the current page (prerendered HTML has the same for crawlers). */
export function useDocumentMeta(title: string, description: string, path: string) {
  useEffect(() => {
    const full = path === '/' ? 'EverythingLab - Curiosity Has No Limits' : `${title} | EverythingLab`;
    document.title = full;
    const url = SITE + withBase(path === '/' ? '/' : path);
    const mk = (tag: string, k: string, v: string) => () => { const e = document.createElement(tag); e.setAttribute(k, v); return e; };
    setMeta('meta[name="description"]', 'content', description, mk('meta', 'name', 'description'));
    setMeta('link[rel="canonical"]', 'href', url, mk('link', 'rel', 'canonical'));
    setMeta('meta[property="og:title"]', 'content', full, mk('meta', 'property', 'og:title'));
    setMeta('meta[property="og:description"]', 'content', description, mk('meta', 'property', 'og:description'));
    setMeta('meta[property="og:url"]', 'content', url, mk('meta', 'property', 'og:url'));
    setMeta('meta[name="twitter:title"]', 'content', full, mk('meta', 'name', 'twitter:title'));
    setMeta('meta[name="twitter:description"]', 'content', description, mk('meta', 'name', 'twitter:description'));
  }, [title, description, path]);
}
