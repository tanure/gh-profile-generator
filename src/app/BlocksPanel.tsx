import { useEffect, useRef, useState } from 'react';
import { BLOCK_TYPES, ICONS, ROLES, isEmbeddedImage, isHex, newBlock, uid, type Block, type BlockType, type Palette, type Role } from '../core';
import { blobToDataUri, kb, urlToDataUri } from './images';
import type { PanelProps } from './App';

// ---------------------------------------------------------------- field schema

type Field =
  | { k: string; label: string; kind: 'text' | 'area' | 'url' | 'bool' | 'tags'; hint?: string; rows?: number }
  | { k: string; label: string; kind: 'select'; options: (string | number)[]; hint?: string }
  | { k: string; label: string; kind: 'image'; max: number; hint?: string }
  | { k: string; label: string; kind: 'color'; hint?: string }
  | { k: string; label: string; kind: 'items'; fields: Field[]; make: () => Record<string, unknown>; nameKey: string; hint?: string };

const TITLE: Field = { k: 'title', label: 'Section heading', kind: 'text', hint: 'Leave empty for no heading' };

const FIELDS: Record<BlockType, Field[]> = {
  banner: [
    { k: 'eyebrow', label: 'Eyebrow', kind: 'text' },
    { k: 'name', label: 'Name', kind: 'text' },
    { k: 'headline', label: 'Headline', kind: 'text' },
    { k: 'highlight', label: 'Highlighted phrase', kind: 'text', hint: 'Must appear inside the headline' },
    { k: 'subtitle', label: 'Subtitle', kind: 'text' },
    { k: 'tags', label: 'Tags', kind: 'tags', hint: 'Comma separated, up to 5' },
    { k: 'url', label: 'Link when clicked', kind: 'url' },
    { k: 'image', label: 'Image', kind: 'image', max: 1400, hint: 'A photo, logo or illustration. Without one, the template draws its own decoration. Your GitHub avatar: https://avatars.githubusercontent.com/<username>' },
    { k: 'imagePlacement', label: 'Image placement', kind: 'select', options: ['side', 'background'] },
  ],
  buttons: [
    {
      k: 'items', label: 'Buttons', kind: 'items', nameKey: 'label',
      make: () => ({ label: 'Link', url: 'https://', primary: false }),
      fields: [
        { k: 'label', label: 'Label', kind: 'text' },
        { k: 'url', label: 'URL', kind: 'url' },
        { k: 'primary', label: 'Primary (filled)', kind: 'bool' },
      ],
    },
  ],
  text: [TITLE, { k: 'markdown', label: 'Text', kind: 'area', rows: 6, hint: 'Markdown: **bold**, *italic*, [link](https://…), lists' }],
  stats: [
    TITLE,
    {
      k: 'items', label: 'Numbers', kind: 'items', nameKey: 'value', hint: '3 or 4 work best',
      make: () => ({ value: '10+', label: 'Label' }),
      fields: [
        { k: 'value', label: 'Value', kind: 'text' },
        { k: 'label', label: 'Label', kind: 'text' },
        { k: 'color', label: 'Colour', kind: 'color' },
      ],
    },
  ],
  cards: [
    TITLE,
    { k: 'columns', label: 'Columns', kind: 'select', options: [3, 2] },
    {
      k: 'items', label: 'Cards', kind: 'items', nameKey: 'title',
      make: () => ({ icon: 'spark', title: 'New card', body: 'One or two sentences.', tags: [], cta: 'Learn more', url: 'https://' }),
      fields: [
        { k: 'icon', label: 'Icon', kind: 'select', options: [...ICONS] },
        { k: 'eyebrow', label: 'Eyebrow', kind: 'text' },
        { k: 'title', label: 'Title', kind: 'text' },
        { k: 'body', label: 'Body', kind: 'area', rows: 3 },
        { k: 'tags', label: 'Tags', kind: 'tags', hint: 'Comma separated, up to 3' },
        { k: 'cta', label: 'Link label', kind: 'text' },
        { k: 'url', label: 'URL', kind: 'url' },
        { k: 'image', label: 'Cover image', kind: 'image', max: 900, hint: 'Shown at the top of the card, in place of the icon.' },
        { k: 'color', label: 'Accent colour', kind: 'color' },
      ],
    },
  ],
  list: [
    TITLE,
    {
      k: 'items', label: 'Items', kind: 'items', nameKey: 'title',
      make: () => ({ title: 'New item', body: 'A sentence about it.' }),
      fields: [
        { k: 'title', label: 'Title', kind: 'text' },
        { k: 'body', label: 'Body', kind: 'area', rows: 2 },
        { k: 'color', label: 'Colour', kind: 'color' },
      ],
    },
  ],
  toolbox: [
    TITLE,
    {
      k: 'rows', label: 'Rows', kind: 'items', nameKey: 'label',
      make: () => ({ label: 'Group', items: ['Tool'] }),
      fields: [
        { k: 'label', label: 'Group label', kind: 'text' },
        { k: 'items', label: 'Technologies', kind: 'tags', hint: 'Comma separated. Known names get their brand colour.' },
      ],
    },
  ],
  image: [
    TITLE,
    { k: 'url', label: 'Image URL', kind: 'url', hint: 'Any public https image or GIF. It is linked, not copied, so it must stay online.' },
    { k: 'alt', label: 'Description (alt text)', kind: 'text' },
    { k: 'width', label: 'Width (%)', kind: 'select', options: [100, 75, 50, 25] },
    { k: 'link', label: 'Link when clicked', kind: 'url' },
  ],
  cta: [
    { k: 'eyebrow', label: 'Eyebrow', kind: 'text' },
    { k: 'heading', label: 'Heading', kind: 'text' },
    { k: 'body', label: 'Body', kind: 'text' },
    { k: 'button', label: 'Button label', kind: 'text' },
    { k: 'note', label: 'Note beside the button', kind: 'text' },
    { k: 'url', label: 'URL', kind: 'url' },
  ],
  footer: [{ k: 'markdown', label: 'Footer line', kind: 'area', rows: 2, hint: 'One line. Links allowed.' }],
};

const TYPE_LABEL: Record<BlockType, string> = {
  banner: 'Banner',
  buttons: 'Buttons',
  text: 'Text',
  stats: 'Numbers',
  cards: 'Cards',
  list: 'Numbered list',
  toolbox: 'Toolbox',
  image: 'Image',
  cta: 'Call to action',
  footer: 'Footer',
};

const TYPE_HELP: Record<BlockType, string> = {
  banner: 'Name, headline and tags',
  buttons: 'Row of link buttons',
  text: 'Real, selectable markdown text',
  stats: 'Big numbers with labels',
  cards: 'Services, projects, books, posts',
  list: 'Numbered tiles in two columns',
  toolbox: 'Technologies grouped in rows',
  image: 'A picture or GIF from a URL',
  cta: 'Closing banner with a button',
  footer: 'Small centred line',
};

type Rec = Record<string, unknown>;

const summary = (b: Block): string => {
  const r = b as unknown as Rec;
  return String(r.title ?? r.name ?? r.heading ?? r.alt ?? (typeof r.markdown === 'string' ? r.markdown.slice(0, 40) : '') ?? '');
};

// ---------------------------------------------------------------- panel

export function BlocksPanel({ profile, setProfile }: PanelProps) {
  const [open, setOpen] = useState<string | null>(profile.blocks[0]?.id ?? null);
  const [adding, setAdding] = useState(false);

  const setBlocks = (fn: (blocks: Block[]) => Block[]) => setProfile((p) => ({ ...p, blocks: fn(p.blocks) }));
  const update = (id: string, patch: Rec) => setBlocks((bs) => bs.map((b) => (b.id === id ? ({ ...b, ...patch } as Block) : b)));
  const move = (i: number, d: number) =>
    setBlocks((bs) => {
      const j = i + d;
      if (j < 0 || j >= bs.length) return bs;
      const next = [...bs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <div className="stack">
      <p className="hint">Blocks render top to bottom. Open one to edit it; use the arrows to reorder.</p>
      <ol className="blocks">
        {profile.blocks.map((b, i) => {
          const isOpen = open === b.id;
          return (
            <li key={b.id} className={`block${isOpen ? ' open' : ''}`}>
              <div className="block-head">
                <button className="block-title" onClick={() => setOpen(isOpen ? null : b.id)} aria-expanded={isOpen}>
                  <span className="type">{TYPE_LABEL[b.type]}</span>
                  <span className="sum">{summary(b)}</span>
                </button>
                <div className="block-tools">
                  <button onClick={() => move(i, -1)} disabled={i === 0} title="Move up" aria-label="Move up">↑</button>
                  <button onClick={() => move(i, 1)} disabled={i === profile.blocks.length - 1} title="Move down" aria-label="Move down">↓</button>
                  <button
                    onClick={() =>
                      setBlocks((bs) => {
                        const copy = { ...(JSON.parse(JSON.stringify(b)) as Block), id: uid() };
                        return [...bs.slice(0, i + 1), copy, ...bs.slice(i + 1)];
                      })
                    }
                    title="Duplicate"
                    aria-label="Duplicate"
                  >
                    ⧉
                  </button>
                  <button onClick={() => setBlocks((bs) => bs.filter((x) => x.id !== b.id))} title="Delete" aria-label="Delete" className="danger">
                    ×
                  </button>
                </div>
              </div>
              {isOpen && (
                <div className="block-body">
                  <Fields fields={FIELDS[b.type]} value={b as unknown as Rec} onChange={(patch) => update(b.id, patch)} scope={b.id} />
                  {b.type !== 'text' && b.type !== 'footer' && b.type !== 'image' && (
                    <ColorOverrides palette={profile.palette} value={b.colors} onChange={(colors) => update(b.id, { colors })} />
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div className="add">
        <button className="btn wide" onClick={() => setAdding((a) => !a)} aria-expanded={adding}>
          {adding ? 'Close' : '+ Add block'}
        </button>
        {adding && (
          <div className="add-grid">
            {BLOCK_TYPES.map((t) => (
              <button
                key={t}
                onClick={() => {
                  const nb = newBlock(t);
                  setBlocks((bs) => {
                    // keep a footer last
                    const last = bs[bs.length - 1];
                    return last?.type === 'footer' && t !== 'footer' ? [...bs.slice(0, -1), nb, last] : [...bs, nb];
                  });
                  setOpen(nb.id);
                  setAdding(false);
                }}
              >
                <strong>{TYPE_LABEL[t]}</strong>
                <span>{TYPE_HELP[t]}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- generic form

function Fields({ fields, value, onChange, scope }: { fields: Field[]; value: Rec; onChange: (patch: Rec) => void; scope: string }) {
  return (
    <>
      {fields.map((f) => {
        const v = value[f.k];
        const id = `${scope}-${f.k}`;
        if (f.kind === 'items') {
          return <Items key={f.k} field={f} value={Array.isArray(v) ? (v as Rec[]) : []} onChange={(items) => onChange({ [f.k]: items })} scope={id} />;
        }
        if (f.kind === 'image') {
          return <ImageField key={f.k} field={f} value={v as string | undefined} onChange={(image) => onChange({ [f.k]: image })} />;
        }
        if (f.kind === 'color') {
          return (
            <div key={f.k} className="field">
              <span>{f.label}</span>
              <ColorPick value={isHex(v) ? v : undefined} fallback="#888888" autoLabel="Automatic" onChange={(color) => onChange({ [f.k]: color })} label={f.label} />
            </div>
          );
        }
        if (f.kind === 'bool') {
          return (
            <label key={f.k} className="check">
              <input type="checkbox" checked={v === true} onChange={(e) => onChange({ [f.k]: e.target.checked })} />
              {f.label}
            </label>
          );
        }
        return (
          <label key={f.k} className="field" htmlFor={id}>
            <span>{f.label}</span>
            {f.kind === 'area' ? (
              <textarea id={id} rows={f.rows ?? 3} value={(v as string) ?? ''} onChange={(e) => onChange({ [f.k]: e.target.value })} />
            ) : f.kind === 'select' ? (
              <select
                id={id}
                value={String(v ?? f.options[0])}
                onChange={(e) => onChange({ [f.k]: typeof f.options[0] === 'number' ? Number(e.target.value) : e.target.value })}
              >
                {f.options.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            ) : f.kind === 'tags' ? (
              <TagsInput id={id} value={Array.isArray(v) ? (v as string[]) : []} onChange={(tags) => onChange({ [f.k]: tags })} />
            ) : (
              <input id={id} type={f.kind === 'url' ? 'url' : 'text'} value={(v as string) ?? ''} onChange={(e) => onChange({ [f.k]: e.target.value })} placeholder={f.kind === 'url' ? 'https://' : undefined} />
            )}
            {f.hint && <small>{f.hint}</small>}
          </label>
        );
      })}
    </>
  );
}

function TagsInput({ id, value, onChange }: { id: string; value: string[]; onChange: (v: string[]) => void }) {
  const joined = value.join(', ');
  const [draft, setDraft] = useState(joined);
  // Re-sync only when the list changes from outside (import, undo), not while typing a comma.
  useEffect(() => {
    setDraft((d) => (parse(d).join(', ') === joined ? d : joined));
  }, [joined]);
  return (
    <input
      id={id}
      value={draft}
      onChange={(e) => {
        setDraft(e.target.value);
        onChange(parse(e.target.value));
      }}
    />
  );
}
const parse = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

function Items({ field, value, onChange, scope }: { field: Extract<Field, { kind: 'items' }>; value: Rec[]; onChange: (v: Rec[]) => void; scope: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
    setOpen(j);
  };
  return (
    <fieldset className="items">
      <legend>
        {field.label}
        {field.hint && <small> · {field.hint}</small>}
      </legend>
      {value.map((item, i) => (
        <div key={i} className={`item${open === i ? ' open' : ''}`}>
          <div className="item-head">
            <button className="item-title" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
              <span className="n">{i + 1}</span>
              {String(item[field.nameKey] ?? '') || 'Untitled'}
            </button>
            <div className="block-tools">
              <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
              <button onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Move down">↓</button>
              <button className="danger" onClick={() => { onChange(value.filter((_, k) => k !== i)); setOpen(null); }} aria-label="Delete">×</button>
            </div>
          </div>
          {open === i && (
            <div className="item-body">
              <Fields fields={field.fields} value={item} onChange={(patch) => onChange(value.map((it, k) => (k === i ? { ...it, ...patch } : it)))} scope={`${scope}-${i}`} />
            </div>
          )}
        </div>
      ))}
      <button
        className="btn small ghost"
        onClick={() => {
          onChange([...value, field.make()]);
          setOpen(value.length);
        }}
      >
        + Add
      </button>
    </fieldset>
  );
}

// ---------------------------------------------------------------- images and colours

function ImageField({ field, value, onChange }: { field: Extract<Field, { kind: 'image' }>; value: string | undefined; onChange: (v: string | undefined) => void }) {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const has = isEmbeddedImage(value);

  const run = async (job: () => Promise<string>) => {
    setBusy(true);
    setError('');
    try {
      onChange(await job());
      setUrl('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load that image.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field image-field">
      <span>{field.label}</span>
      {has && (
        <div className="thumb">
          <img src={value} alt="" />
          <div>
            <small>Embedded · {kb(value!)} kB</small>
            <button className="btn small ghost" onClick={() => onChange(undefined)}>
              Remove
            </button>
          </div>
        </div>
      )}
      {!has && value && <small className="warn">This link is not embedded yet. Press Use link to load it.</small>}
      <div className="row">
        <input
          className="grow"
          type="url"
          placeholder="https://… image link"
          value={url || (!has && value ? value : '')}
          onChange={(e) => setUrl(e.target.value)}
          aria-label={`${field.label} URL`}
        />
        <button className="btn small" disabled={busy || !(url || (!has && value))} onClick={() => run(() => urlToDataUri(url || value || '', field.max))}>
          {busy ? 'Loading…' : 'Use link'}
        </button>
        <button className="btn small ghost" disabled={busy} onClick={() => fileRef.current?.click()}>
          Upload
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) run(() => blobToDataUri(file, field.max));
            e.target.value = '';
          }}
        />
      </div>
      {error && <p className="error">{error}</p>}
      {field.hint && <small>{field.hint}</small>}
    </div>
  );
}

function ColorPick({ value, fallback, autoLabel, onChange, label }: { value: string | undefined; fallback: string; autoLabel: string; onChange: (v: string | undefined) => void; label: string }) {
  return (
    <div className="colorpick">
      <label className="chip" style={{ background: value ?? fallback }} title="Pick a colour">
        <input type="color" value={value ?? fallback} onChange={(e) => onChange(e.target.value.toUpperCase())} aria-label={label} />
      </label>
      <code>{value ?? autoLabel}</code>
      {value && (
        <button className="btn small ghost" onClick={() => onChange(undefined)}>
          Reset
        </button>
      )}
    </div>
  );
}

const ROLE_LABEL: Record<Role, string> = {
  background: 'Background',
  surface: 'Surface',
  border: 'Border',
  text: 'Text',
  muted: 'Muted text',
  primary: 'Primary',
  accent1: 'Accent 1',
  accent2: 'Accent 2',
};

function ColorOverrides({ palette, value, onChange }: { palette: Palette; value: Partial<Palette> | undefined; onChange: (v: Partial<Palette> | undefined) => void }) {
  const count = Object.keys(value ?? {}).length;
  return (
    <details className="overrides" open={count > 0}>
      <summary>
        Colours for this block {count > 0 && <span className="pill">{count} custom</span>}
      </summary>
      <p className="hint">Each colour follows your palette until you change it here.</p>
      {ROLES.map((role) => (
        <div key={role} className="override-row">
          <span>{ROLE_LABEL[role]}</span>
          <ColorPick
            value={value?.[role]}
            fallback={palette[role]}
            autoLabel="Palette"
            label={`${ROLE_LABEL[role]} for this block`}
            onChange={(color) => {
              const next = { ...(value ?? {}) };
              if (color) next[role] = color;
              else delete next[role];
              onChange(Object.keys(next).length ? next : undefined);
            }}
          />
        </div>
      ))}
    </details>
  );
}
