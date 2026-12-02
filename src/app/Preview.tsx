import { useMemo, useState } from 'react';
import { mdToHtml, luminance, type Profile, type RenderResult } from '../core';

const dataUri = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

type View = 'preview' | 'readme' | 'json';

export function Preview({ profile, result, notify }: { profile: Profile; result: RenderResult; notify: (m: string) => void }) {
  const [theme, setTheme] = useState<'auto' | 'dark' | 'light'>('auto');
  const [view, setView] = useState<View>('preview');

  const uris = useMemo(() => Object.fromEntries(Object.entries(result.assets).map(([k, v]) => [k, dataUri(v)])), [result]);
  const resolved = theme === 'auto' ? (luminance(profile.palette.background) < 0.4 ? 'dark' : 'light') : theme;
  const json = useMemo(() => JSON.stringify(profile, null, 2), [profile]);

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${what} copied`);
    } catch {
      notify('Copy failed. Select the text and copy it manually.');
    }
  };

  return (
    <main className="preview">
      <div className="preview-bar">
        <div className="seg" role="tablist" aria-label="View">
          {(['preview', 'readme', 'json'] as View[]).map((v) => (
            <button key={v} className={view === v ? 'active' : ''} onClick={() => setView(v)}>
              {v === 'preview' ? 'Preview' : v === 'readme' ? 'README.md' : 'profile.json'}
            </button>
          ))}
        </div>
        {view === 'preview' ? (
          <div className="seg" aria-label="GitHub theme">
            {(['auto', 'dark', 'light'] as const).map((t) => (
              <button key={t} className={theme === t ? 'active' : ''} onClick={() => setTheme(t)}>
                {t === 'auto' ? 'Auto' : t === 'dark' ? 'GitHub dark' : 'GitHub light'}
              </button>
            ))}
          </div>
        ) : (
          <button className="btn small" onClick={() => copy(view === 'readme' ? result.readme : json, view === 'readme' ? 'README' : 'JSON')}>
            Copy
          </button>
        )}
      </div>

      <div className="preview-scroll">
        {view === 'preview' && (
          <div className={`gh gh-${resolved}`}>
            <div className="gh-head">
              <span className="gh-repo">you / you</span>
              <span className="gh-file">README.md</span>
            </div>
            <article className="gh-body">
              {result.rows.length === 0 && (
                <div className="empty-state">
                  <strong>Nothing here yet</strong>
                  <span>Open the Blocks tab and add your first block, or load a template's sample content.</span>
                </div>
              )}
              {result.rows.map((row, i) => {
                if (row.kind === 'spacer') return <br key={i} />;
                if (row.kind === 'markdown') {
                  const html = mdToHtml(row.text);
                  return (
                    <div
                      key={i}
                      className={`md${row.center ? ' center' : ''}${row.small ? ' small' : ''}`}
                      dangerouslySetInnerHTML={{ __html: html }}
                    />
                  );
                }
                return (
                  <p key={i} className="imgs">
                    {row.items.map((it) => {
                      const img = <img src={it.src ?? uris[it.file]} alt={it.alt} style={{ width: it.width, height: it.height }} />;
                      return it.href ? (
                        <a key={it.file || it.src} href={it.href} target="_blank" rel="noreferrer" title={it.href}>
                          {img}
                        </a>
                      ) : (
                        <span key={it.file || it.src}>{img}</span>
                      );
                    })}
                  </p>
                );
              })}
            </article>
          </div>
        )}
        {view === 'readme' && <pre className="code">{result.readme}</pre>}
        {view === 'json' && <pre className="code">{json}</pre>}
      </div>
    </main>
  );
}
