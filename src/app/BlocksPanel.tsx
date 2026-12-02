import { useEffect, useRef, useState } from 'react';
import {
  BLOCK_TYPES,
  ICONS,
  ROLES,
  brandIcon,
  colorText,
  isEmbeddedImage,
  isHex,
  newBlock,
  uid,
  type Block,
  type BlockType,
  type Palette,
  type Role,
} from '../core';
import type { PanelProps } from './App';
import { blobToDataUri, kb } from './images';
import { describe, useResourceState } from './resources';

// ---------------------------------------------------------------- field schema

type Field =
  | { k: string; label: string; kind: 'text' | 'area' | 'url' | 'bool' | 'tags' | 'markdown' | 'color' | 'table'; hint?: string; rows?: number }
  | { k: string; label: string; kind: 'select'; options: (string | number)[]; labels?: Record<string, string>; hint?: string }
  | { k: string; label: string; kind: 'image'; hint?: string }
  | { k: string; label: string; kind: 'icon'; builtins?: boolean; auto?: boolean; hint?: string }
  | { k: string; label: string; kind: 'items'; fields: Field[]; make: () => Record<string, unknown>; nameKey: string; hint?: string };

const TITLE: Field = { k: 'title', label: 'Section heading', kind: 'text', hint: 'Leave empty for no heading' };
const ICON_HINT = 'si:docker (brand) · ms:rocket_launch (Google Material Symbols) · or an https:// image link';

const FIELDS: Record<BlockType, Field[]> = {
  banner: [
    { k: 'eyebrow', label: 'Eyebrow', kind: 'text' },
    { k: 'name', label: 'Name', kind: 'text' },
    { k: 'headline', label: 'Headline', kind: 'text' },
    { k: 'highlight', label: 'Highlighted phrase', kind: 'text', hint: 'Must appear inside the headline' },
    { k: 'subtitle', label: 'Subtitle', kind: 'text' },
    { k: 'tags', label: 'Tags', kind: 'tags', hint: 'Comma separated, up to 5' },
    { k: 'url', label: 'Link when clicked', kind: 'url' },
    { k: 'image', label: 'Image URL', kind: 'image', hint: 'A photo, logo or illustration. Your GitHub avatar: https://github.com/<username>.png' },
    { k: 'imagePlacement', label: 'Image placement', kind: 'select', options: ['side', 'background'], labels: { side: 'Beside the text', background: 'Behind the text' } },
  ],
  buttons: [
    {
      k: 'items', label: 'Buttons', kind: 'items', nameKey: 'label',
      make: () => ({ label: 'Link', url: 'https://', primary: false }),
      fields: [
        { k: 'label', label: 'Label', kind: 'text' },
        { k: 'url', label: 'URL', kind: 'url' },
        { k: 'icon', label: 'Icon (optional)', kind: 'icon', hint: ICON_HINT },
        { k: 'primary', label: 'Primary (filled)', kind: 'bool' },
      ],
    },
  ],
  text: [TITLE, { k: 'markdown', label: 'Markdown', kind: 'markdown' }],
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
        { k: 'icon', label: 'Icon', kind: 'icon', builtins: true, hint: `A built-in name, ${ICON_HINT}` },
        { k: 'eyebrow', label: 'Eyebrow', kind: 'text' },
        { k: 'title', label: 'Title', kind: 'text' },
        { k: 'body', label: 'Body', kind: 'area', rows: 3 },
        { k: 'tags', label: 'Tags', kind: 'tags', hint: 'Comma separated, up to 3' },
        { k: 'cta', label: 'Link label', kind: 'text' },
        { k: 'url', label: 'URL', kind: 'url' },
        { k: 'image', label: 'Cover image URL', kind: 'image', hint: 'Shown at the top of the card, in place of the icon.' },
        { k: 'color', label: 'Accent colour', kind: 'color' },
      ],
    },
  ],
  list: [
    TITLE,
    { k: 'layout', label: 'Layout', kind: 'select', options: ['tiles', 'rows', 'timeline'], labels: { tiles: 'Tiles, two columns', rows: 'Rows, one panel', timeline: 'Timeline' } },
    { k: 'marker', label: 'Marker', kind: 'select', options: ['number', 'check', 'dot', 'arrow'], labels: { number: 'Numbers', check: 'Check marks', dot: 'Dots', arrow: 'Arrows' } },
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
    { k: 'icons', label: 'Icons', kind: 'select', options: ['none', 'auto'], labels: { none: 'No icons (coloured dots)', auto: 'Brand icons, looked up by name' } },
    {
      k: 'rows', label: 'Groups', kind: 'items', nameKey: 'label',
      make: () => ({ label: 'Group', items: [{ name: 'Tool' }] }),
      fields: [
        { k: 'label', label: 'Group label', kind: 'text' },
        {
          k: 'items', label: 'Technologies', kind: 'items', nameKey: 'name',
          make: () => ({ name: 'New' }),
          fields: [
            { k: 'name', label: 'Name', kind: 'text' },
            { k: 'icon', label: 'Icon (optional)', kind: 'icon', auto: true, hint: `${ICON_HINT} · "none" hides it` },
            { k: 'color', label: 'Colour', kind: 'color' },
          ],
        },
      ],
    },
  ],
  table: [
    TITLE,
    { k: 'style', label: 'Style', kind: 'select', options: ['image', 'markdown'], labels: { image: 'Drawn in your palette', markdown: 'Native GitHub table (selectable text)' } },
    { k: 'columns', label: 'Table', kind: 'table' },
  ],
  image: [
    TITLE,
    { k: 'url', label: 'Image URL', kind: 'url', hint: 'Any public https image or GIF. It is linked, not copied, so it must stay online.' },
    { k: 'alt', label: 'Description (alt text)', kind: 'text' },
    { k: 'width', label: 'Width (%)', kind: 'select', options: [100, 75, 50, 25] },
    { k: 'link', label: 'Link when clicked', kind: 'url' },
  ],
  heading: [{ k: 'text', label: 'Heading', kind: 'text', hint: "Drawn in the template's heading style" }],
  divider: [{ k: 'style', label: 'Style', kind: 'select', options: ['gradient', 'line', 'dots', 'space'], labels: { gradient: 'Gradient bar', line: 'Thin line', dots: 'Three dots', space: 'Empty space' } }],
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
  text: 'Markdown',
  stats: 'Numbers',
  cards: 'Cards',
  list: 'List',
  toolbox: 'Toolbox',
  table: 'Table',
  image: 'Image',
  heading: 'Section heading',
  divider: 'Separator',
  cta: 'Call to action',
  footer: 'Footer',
};

const TYPE_HELP: Record<BlockType, string> = {
  banner: 'Name, headline, tags, image',
  buttons: 'Row of link buttons, with icons',
  text: 'Free text with formatting tools',
  stats: 'Big numbers with labels',
  cards: 'Services, projects, books, posts',
  list: 'Tiles, rows or a timeline',
  toolbox: 'Technologies, with icons',
  table: 'Columns and rows',
  image: 'A picture or GIF from a URL',
  heading: 'A title between blocks',
  divider: 'A line or space between blocks',
  cta: 'Closing banner with a button',
  footer: 'Small centred line',
};

const NO_COLOURS: BlockType[] = ['text', 'footer', 'image'];

type Rec = Record<string, unknown>;

const summary = (b: Block): string => {
  const r = b as unknown as Rec;
  return String(r.title ?? r.name ?? r.heading ?? r.text ?? r.alt ?? (typeof r.markdown === 'string' ? r.markdown.slice(0, 40) : '') ?? '');
};

// ---------------------------------------------------------------- panel

export function BlocksPanel({ profile, setProfile }: PanelProps) {
  const [open, setOpen] = useState<string | null>(profile.blocks[0]?.id ?? null);
  const [adding, setAdding] = useState(profile.blocks.length === 0);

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
      <p className="hint">
        {profile.blocks.length ? 'Blocks render top to bottom. Open one to edit it; use the arrows to reorder.' : 'Your profile is empty. Add a first block; a banner is a good start.'}
      </p>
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
                  <Fields fields={FIELDS[b.type]} value={b as unknown as Rec} onChange={(patch) => update(b.id, patch)} scope={b.id} palette={{ ...profile.palette, ...(b.colors ?? {}) }} />
                  {!NO_COLOURS.includes(b.type) && b.type !== 'divider' && (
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

interface FieldsProps {
  fields: Field[];
  value: Rec;
  onChange: (patch: Rec) => void;
  scope: string;
  palette: Palette;
}

function Fields({ fields, value, onChange, scope, palette }: FieldsProps) {
  return (
    <>
      {fields.map((f) => {
        const v = value[f.k];
        const id = `${scope}-${f.k}`;
        const set = (next: unknown) => onChange({ [f.k]: next });
        if (f.kind === 'items') {
          return <Items key={f.k} field={f} value={Array.isArray(v) ? (v as Rec[]) : []} onChange={set} scope={id} palette={palette} />;
        }
        if (f.kind === 'image') return <ImageField key={f.k} field={f} value={v as string | undefined} onChange={set} />;
        if (f.kind === 'icon') return <IconField key={f.k} field={f} id={id} value={v as string | undefined} onChange={set} autoName={f.auto ? String(value.name ?? '') : undefined} />;
        if (f.kind === 'markdown') return <MarkdownField key={f.k} id={id} label={f.label} value={(v as string) ?? ''} onChange={set} palette={palette} />;
        if (f.kind === 'table') {
          return <TableField key={f.k} columns={(value.columns as string[]) ?? []} rows={(value.rows as string[][]) ?? []} onChange={(columns, rows) => onChange({ columns, rows })} />;
        }
        if (f.kind === 'color') {
          return (
            <div key={f.k} className="field">
              <span>{f.label}</span>
              <ColorPick value={isHex(v) ? v : undefined} fallback="#888888" autoLabel="Automatic" onChange={set} label={f.label} />
            </div>
          );
        }
        if (f.kind === 'bool') {
          return (
            <label key={f.k} className="check">
              <input type="checkbox" checked={v === true} onChange={(e) => set(e.target.checked)} />
              {f.label}
            </label>
          );
        }
        return (
          <label key={f.k} className="field" htmlFor={id}>
            <span>{f.label}</span>
            {f.kind === 'area' ? (
              <textarea id={id} rows={f.rows ?? 3} value={(v as string) ?? ''} onChange={(e) => set(e.target.value)} />
            ) : f.kind === 'select' ? (
              <select id={id} value={String(v ?? f.options[0])} onChange={(e) => set(typeof f.options[0] === 'number' ? Number(e.target.value) : e.target.value)}>
                {f.options.map((o) => (
                  <option key={o} value={o}>
                    {f.labels?.[String(o)] ?? o}
                  </option>
                ))}
              </select>
            ) : f.kind === 'tags' ? (
              <TagsInput id={id} value={Array.isArray(v) ? (v as string[]) : []} onChange={set} />
            ) : (
              <input id={id} type={f.kind === 'url' ? 'url' : 'text'} value={(v as string) ?? ''} onChange={(e) => set(e.target.value)} placeholder={f.kind === 'url' ? 'https://' : undefined} />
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
  // Re-sync only when the list changes from outside (import), not while typing a comma.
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

function Items({ field, value, onChange, scope, palette }: { field: Extract<Field, { kind: 'items' }>; value: Rec[]; onChange: (v: Rec[]) => void; scope: string; palette: Palette }) {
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
              <Fields fields={field.fields} value={item} onChange={(patch) => onChange(value.map((it, k) => (k === i ? { ...it, ...patch } : it)))} scope={`${scope}-${i}`} palette={palette} />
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

// ---------------------------------------------------------------- images

function ImageField({ field, value, onChange }: { field: Extract<Field, { kind: 'image' }>; value: string | undefined; onChange: (v: string | undefined) => void }) {
  const state = useResourceState();
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const uploaded = isEmbeddedImage(value);
  const isLink = !!value && !uploaded;
  const valid = isLink && /^https:\/\/\S+$/.test(value!);
  const info = describe(state, valid ? value : undefined);
  const shown = uploaded ? value : valid && info.status === 'ok' ? state[value!] : undefined;

  return (
    <div className="field image-field">
      <span>{field.label}</span>
      {shown && (
        <div className="thumb">
          <img src={shown} alt="" />
          <div>
            <small>{uploaded ? `Uploaded file · ${kb(value!)} kB` : 'Loaded from the link'}</small>
            <button className="btn small ghost" onClick={() => onChange(undefined)}>
              Remove
            </button>
          </div>
        </div>
      )}
      {!uploaded && (
        <input
          type="url"
          placeholder="https://… link to a PNG, JPEG, WebP or GIF"
          value={value ?? ''}
          onChange={(e) => {
            setError('');
            onChange(e.target.value.trim() || undefined);
          }}
          aria-label={field.label}
        />
      )}
      {isLink && !valid && <small className="warn">The link must start with https://</small>}
      {valid && info.status === 'loading' && <small>Loading the image…</small>}
      {valid && info.status === 'error' && <p className="error">This image could not be loaded ({info.message}). Check that the link opens the picture itself.</p>}
      {error && <p className="error">{error}</p>}
      <small>
        {field.hint}{' '}
        {!uploaded && (
          <button className="linklike" onClick={() => fileRef.current?.click()}>
            No link? Use a file from your computer.
          </button>
        )}
      </small>
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          try {
            onChange(await blobToDataUri(file, 1400));
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not read that file.');
          }
        }}
      />
    </div>
  );
}

const ICON_SUGGESTIONS = ['si:github', 'si:linkedin', 'si:youtube', 'si:x', 'si:instagram', 'si:discord', 'si:docker', 'si:kubernetes', 'ms:mail', 'ms:language', 'ms:calendar_month', 'ms:rocket_launch', 'ms:database', 'ms:cloud', 'ms:terminal', 'ms:code', 'ms:menu_book', 'ms:podcasts'];

function IconField({ field, id, value, onChange, autoName }: { field: Extract<Field, { kind: 'icon' }>; id: string; value: string | undefined; onChange: (v: string | undefined) => void; autoName?: string }) {
  const state = useResourceState();
  const builtin = !!value && (ICONS as readonly string[]).includes(value);
  const ref = value && value !== 'none' && !builtin ? value : undefined;
  const valid = !!ref && /^((si|ms):[a-z0-9_]+|https:\/\/\S+)$/.test(ref);
  const info = describe(state, valid ? ref : undefined);
  const options = [...(field.builtins ? ICONS : []), ...ICON_SUGGESTIONS];
  return (
    <div className="field">
      <label htmlFor={id}>
        <span>{field.label}</span>
      </label>
      <div className="row">
        <input
          id={id}
          className="grow"
          list={`${id}-list`}
          value={value ?? ''}
          placeholder={autoName ? `Automatic: ${brandIcon(autoName)}` : 'si:github'}
          spellCheck={false}
          onChange={(e) => onChange(e.target.value.trim() || undefined)}
        />
        {valid && info.status === 'ok' && <span className="status ok">Found</span>}
        {valid && info.status === 'loading' && <span className="status">…</span>}
        {valid && info.status === 'error' && <span className="status bad">Not found</span>}
        {ref && !valid && <span className="status bad">Invalid</span>}
      </div>
      <datalist id={`${id}-list`}>
        {options.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
      <small>
        {field.hint} · Browse{' '}
        <a href="https://simpleicons.org/" target="_blank" rel="noreferrer">
          brands
        </a>{' '}
        and{' '}
        <a href="https://fonts.google.com/icons" target="_blank" rel="noreferrer">
          Google icons
        </a>
      </small>
    </div>
  );
}

// ---------------------------------------------------------------- markdown

function MarkdownField({ id, label, value, onChange, palette }: { id: string; label: string; value: string; onChange: (v: string) => void; palette: Palette }) {
  const ref = useRef<HTMLTextAreaElement>(null);

  /** Replace the selection (or insert at the caret) and keep the result selected. */
  const edit = (fn: (selected: string) => string, placeholder: string) => {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b } = el;
    const selected = value.slice(a, b) || placeholder;
    const next = fn(selected);
    onChange(value.slice(0, a) + next + value.slice(b));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a, a + next.length);
    });
  };
  const wrap = (before: string, after: string, placeholder: string) => edit((s) => before + s + after, placeholder);
  const lines = (prefix: (i: number) => string, placeholder: string) => edit((s) => s.split('\n').map((l, i) => prefix(i) + l).join('\n'), placeholder);

  const tools: [string, string, () => void][] = [
    ['B', 'Bold', () => wrap('**', '**', 'bold text')],
    ['I', 'Italic', () => wrap('*', '*', 'italic text')],
    ['H2', 'Heading', () => lines(() => '## ', 'Heading')],
    ['H3', 'Small heading', () => lines(() => '### ', 'Heading')],
    ['Link', 'Link', () => edit((s) => `[${s}](https://)`, 'link text')],
    ['• List', 'Bullet list', () => lines(() => '- ', 'item')],
    ['1. List', 'Numbered list', () => lines((i) => `${i + 1}. `, 'item')],
    ['Quote', 'Quote', () => lines(() => '> ', 'quote')],
    ['Code', 'Inline code', () => wrap('`', '`', 'code')],
    ['Center', 'Centre this part', () => wrap('<div align="center">\n\n', '\n\n</div>', 'centred text')],
    ['Image', 'Image from a URL', () => edit((s) => `![${s}](https://)`, 'description')],
    ['Rule', 'Horizontal rule', () => edit(() => '\n\n---\n\n', '')],
  ];

  return (
    <div className="field">
      <label htmlFor={id}>
        <span>{label}</span>
      </label>
      <div className="md-tools" role="toolbar" aria-label="Formatting">
        {tools.map(([text, title, run]) => (
          <button key={text} type="button" title={title} onClick={run}>
            {text}
          </button>
        ))}
      </div>
      <div className="md-tools colours" role="toolbar" aria-label="Text colour from your palette">
        <span>Colour</span>
        {(['primary', 'accent1', 'accent2', 'muted'] as Role[]).map((role) => (
          <button key={role} type="button" className="dot" style={{ background: palette[role] }} title={`Colour the selection with ${role} (${palette[role]})`} aria-label={`Colour with ${role}`} onClick={() => edit((s) => colorText(s, palette[role]), 'coloured text')} />
        ))}
      </div>
      <textarea ref={ref} id={id} rows={9} value={value} onChange={(e) => onChange(e.target.value)} />
      <small>
        This block stays real, selectable text. Coloured text uses GitHub's math rendering, so keep it to short phrases; it copies the palette colour as it is now.
      </small>
    </div>
  );
}

// ---------------------------------------------------------------- table

function TableField({ columns, rows, onChange }: { columns: string[]; rows: string[][]; onChange: (columns: string[], rows: string[][]) => void }) {
  const n = columns.length;
  const fix = (row: string[]) => Array.from({ length: n }, (_, i) => row[i] ?? '');
  return (
    <div className="field">
      <span>Table</span>
      <div className="table-edit" style={{ gridTemplateColumns: `repeat(${Math.max(n, 1)}, minmax(90px, 1fr)) 28px` }}>
        {columns.map((col, i) => (
          <div key={`h${i}`} className="th">
            <input value={col} aria-label={`Column ${i + 1} title`} onChange={(e) => onChange(columns.map((c, k) => (k === i ? e.target.value : c)), rows)} />
            <button className="mini danger" aria-label={`Remove column ${i + 1}`} title="Remove column" disabled={n <= 1} onClick={() => onChange(columns.filter((_, k) => k !== i), rows.map((r) => fix(r).filter((_, k) => k !== i)))}>
              ×
            </button>
          </div>
        ))}
        <button className="mini" aria-label="Add column" title="Add column" disabled={n >= 6} onClick={() => onChange([...columns, `Column ${n + 1}`], rows.map((r) => [...fix(r), '']))}>
          +
        </button>
        {rows.map((row, ri) => (
          <div key={`r${ri}`} style={{ display: 'contents' }}>
            {fix(row).map((cell, ci) => (
              <input key={ci} value={cell} aria-label={`Row ${ri + 1}, ${columns[ci]}`} onChange={(e) => onChange(columns, rows.map((r, k) => (k === ri ? fix(r).map((c, j) => (j === ci ? e.target.value : c)) : r)))} />
            ))}
            <button className="mini danger" aria-label={`Remove row ${ri + 1}`} title="Remove row" onClick={() => onChange(columns, rows.filter((_, k) => k !== ri))}>
              ×
            </button>
          </div>
        ))}
      </div>
      <button className="btn small ghost" onClick={() => onChange(columns, [...rows, columns.map(() => '')])}>
        + Add row
      </button>
    </div>
  );
}

// ---------------------------------------------------------------- colours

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
