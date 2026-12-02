import { useMemo } from 'react';
import { TEMPLATES, renderProfile, sampleProfile, type TemplateId } from '../core';
import type { PanelProps } from './App';

const dataUri = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

export function TemplatesPanel({ profile, setProfile, notify, onStartEmpty }: PanelProps & { onStartEmpty: () => void }) {
  // Thumbnails are drawn with the palette you are using, so you see your colours in every style.
  const thumbs = useMemo(
    () =>
      Object.fromEntries(
        TEMPLATES.map((t) => {
          const sample = sampleProfile(t.id);
          const banner = sample.blocks.filter((b) => b.type === 'banner');
          const { assets } = renderProfile({ ...sample, palette: profile.palette, blocks: banner });
          return [t.id, dataUri(Object.values(assets)[0] ?? '')];
        }),
      ) as Record<TemplateId, string>,
    [profile.palette],
  );

  return (
    <div className="stack">
      <p className="hint">
        A template is a visual style. Switching style keeps your content and your palette. Loading the sample replaces your blocks with the
        template's example.
      </p>
      <section className="tpl empty">
        <div className="tpl-meta">
          <div>
            <strong>Start empty</strong>
            <span className="sub">Build it block by block</span>
          </div>
          <p>Removes every block and keeps the style and palette you have selected. You then add only the blocks you want.</p>
          <div className="row">
            <button
              className="btn small"
              onClick={() => {
                if (profile.blocks.length && !window.confirm('Remove all blocks and start from an empty profile?')) return;
                setProfile((p) => ({ ...p, blocks: [] }));
                onStartEmpty();
              }}
            >
              Start with an empty profile
            </button>
          </div>
        </div>
      </section>
      {TEMPLATES.map((t) => {
        const active = profile.template === t.id;
        return (
          <section key={t.id} className={`tpl${active ? ' active' : ''}`}>
            <button className="tpl-thumb" onClick={() => setProfile((p) => ({ ...p, template: t.id }))} aria-label={`Use the ${t.name} style`}>
              <img src={thumbs[t.id]} alt="" />
            </button>
            <div className="tpl-meta">
              <div>
                <strong>{t.name}</strong>
                {active && <span className="pill">In use</span>}
                <span className="sub">{t.audience}</span>
              </div>
              <p>{t.description}</p>
              <div className="row">
                <button className="btn small" onClick={() => setProfile((p) => ({ ...p, template: t.id }))}>
                  Use style
                </button>
                <button
                  className="btn small ghost"
                  onClick={() => {
                    if (!confirmReplace()) return;
                    setProfile((p) => ({ ...sampleProfile(t.id), palette: p.palette }));
                    notify(`${t.name} sample loaded`);
                  }}
                >
                  Load sample content
                </button>
                <button
                  className="btn small ghost"
                  onClick={() => {
                    setProfile((p) => ({ ...p, palette: { ...t.palette } }));
                    notify(`${t.name} palette applied`);
                  }}
                >
                  Its palette
                </button>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

function confirmReplace() {
  return window.confirm('Replace your current blocks with this template\'s sample content?');
}
