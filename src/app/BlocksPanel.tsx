import { useEffect, useState } from 'react';
import { BLOCK_TYPES, ICONS, newBlock, uid, type Block, type BlockType } from '../core';
import type { PanelProps } from './App';

// ---------------------------------------------------------------- field schema

type Field =
  | { k: string; label: string; kind: 'text' | 'area' | 'url' | 'bool' | 'tags'; hint?: string; rows?: number }
  | { k: string; label: string; kind: 'select'; options: (string | number)[]; hint?: string }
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
  cta: 'Closing banner with a button',
  footer: 'Small centred line',
};

type Rec = Record<string, unknown>;

const summary = (b: Block): string => {
  const r = b as unknown as Rec;
  return String(r.title ?? r.name ?? r.heading ?? (typeof r.markdown === 'string' ? r.markdown.slice(0, 40) : '') ?? '');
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
