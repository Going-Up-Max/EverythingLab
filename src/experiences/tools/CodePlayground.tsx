import { useEffect, useMemo, useRef, useState } from 'react';
import { Btn, Callout, Tabs } from '../../components/controls';
import type { ExperienceProps } from '../../lib/types';

type Tab = 'html' | 'css' | 'js';
const KEY = 'el:codeplay';
const PRESETS: Record<string, { label: string; html: string; css: string; js: string }> = {
  hello: { label: 'Hello, world', html: '<h1 id="t">Hello, EverythingLab!</h1>\n<button id="b">Click me</button>\n<p id="n">0 clicks</p>', css: 'body{font-family:system-ui;text-align:center;padding:2rem;background:#0f172a;color:#e2e8f0}\nbutton{font-size:1.1rem;padding:.5rem 1rem;border-radius:8px;border:0;background:#38bdf8;cursor:pointer}', js: 'let c=0;\ndocument.getElementById("b").onclick=()=>{c++;document.getElementById("n").textContent=c+" clicks"};' },
  bounce: { label: 'Bouncing ball', html: '<canvas id="c" width="360" height="240"></canvas>', css: 'body{margin:0;background:#111;display:grid;place-items:center;height:100vh}canvas{background:#1e293b;border-radius:8px}', js: 'const c=document.getElementById("c"),x=c.getContext("2d");\nlet p=60,q=40,vx=3,vy=2;\nfunction f(){x.clearRect(0,0,360,240);p+=vx;q+=vy;\nif(p<12||p>348)vx*=-1;if(q<12||q>228)vy*=-1;\nx.fillStyle="#f472b6";x.beginPath();x.arc(p,q,12,0,7);x.fill();requestAnimationFrame(f)}f();' },
  fib: { label: 'Fibonacci', html: '<pre id="o"></pre>', css: 'body{font-family:ui-monospace,monospace;padding:1rem;background:#fff;color:#111}', js: 'const a=[0,1];for(let i=2;i<20;i++)a.push(a[i-1]+a[i-2]);\ndocument.getElementById("o").textContent=a.join(", ");' },
};

export default function CodePlayground(_: ExperienceProps) {
  const init = (() => { try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch { /* ignore */ } return PRESETS.hello; })();
  const [html, setHtml] = useState<string>(init.html);
  const [css, setCss] = useState<string>(init.css);
  const [js, setJs] = useState<string>(init.js);
  const [tab, setTab] = useState<Tab>('html');
  const [run, setRun] = useState({ html: init.html, css: init.css, js: init.js });
  const [auto, setAuto] = useState(true);
  const t = useRef<number>();

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify({ html, css, js })); } catch { /* ignore */ } }, [html, css, js]);
  useEffect(() => { if (!auto) return; window.clearTimeout(t.current); t.current = window.setTimeout(() => setRun({ html, css, js }), 500); return () => window.clearTimeout(t.current); }, [html, css, js, auto]);

  const doc = useMemo(() => `<!doctype html><html><head><meta charset="utf-8"><style>${run.css}</style></head><body>${run.html}<script>try{${run.js.replace(/<\/script/gi, '<\\/script')}}catch(e){document.body.insertAdjacentHTML("beforeend","<pre style='color:#f87171;white-space:pre-wrap'>"+e+"</pre>")}<\/script></body></html>`, [run]);
  const val = tab === 'html' ? html : tab === 'css' ? css : js;
  const set = tab === 'html' ? setHtml : tab === 'css' ? setCss : setJs;
  const load = (id: string) => { const p = PRESETS[id]; setHtml(p.html); setCss(p.css); setJs(p.js); setRun({ html: p.html, css: p.css, js: p.js }); };
  const download = () => { const b = new Blob([doc], { type: 'text/html' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-page.html'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };

  return (
    <div className="x-tools-code">
      <div className="x-tools-code-bar">
        <Tabs label="Editor" tabs={[{ id: 'html', label: 'HTML' }, { id: 'css', label: 'CSS' }, { id: 'js', label: 'JavaScript' }]} value={tab} onChange={setTab} />
        <div className="x-tools-code-btns">
          <select className="field" aria-label="Load an example" defaultValue="" onChange={(e) => { if (e.target.value) load(e.target.value); e.target.value = ''; }}>
            <option value="" disabled>Examples…</option>
            {Object.entries(PRESETS).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
          </select>
          <label className="x-tools-chk"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> Live</label>
          <Btn onClick={() => setRun({ html, css, js })}>▶ Run</Btn>
          <Btn onClick={download}>⬇ Save .html</Btn>
        </div>
      </div>
      <div className="x-tools-code-grid">
        <textarea className="field x-tools-editor" spellCheck={false} aria-label={`${tab.toUpperCase()} code`} value={val} onChange={(e) => set(e.target.value)} />
        <iframe title="Preview" className="x-tools-preview" sandbox="allow-scripts" srcDoc={doc} />
      </div>
      <Callout title="Safe by design">Your code runs inside a sandboxed frame with no access to this site, and is stored only in your browser.</Callout>
    </div>
  );
}
