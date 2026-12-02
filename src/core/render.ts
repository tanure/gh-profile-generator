import { banner, button, cards, cta, divider, esc, header, list, stat, table, toolbox, type Ctx, type Svg } from './blocks';
import type { Resources } from './resources';
import { inlineMd } from './markdown';
import { STYLES } from './style';
import type { Profile, RenderResult, Row } from './types';

export const SITE_URL = 'https://tanure.github.io/gh-profile-generator/';

/** Only links that are safe to put in an href survive. */
export function safeUrl(url: string | undefined): string | undefined {
  const u = (url ?? '').trim();
  return /^(https?:\/\/|mailto:)/i.test(u) ? u : undefined;
}

const chunk = <T,>(arr: T[], n: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
};

const titleOf = (svg: string) => (svg.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');

/**
 * Turn a profile into a README plus the SVG files it references.
 * Pure function: no DOM, no network, so it runs in the browser, in Node and in CI.
 */
export function renderProfile(profile: Profile, resources: Resources = {}): RenderResult {
  const style = STYLES[profile.template] ?? STYLES.executive;
  const base: Ctx = { p: profile.palette, s: style, res: resources };
  const assets: Record<string, string> = {};
  const rows: Row[] = [];
  let section = 0;

  const save = (name: string, svg: Svg) => {
    assets[name] = svg.svg;
    return { file: name, alt: titleOf(svg.svg) };
  };
  const spacer = () => {
    if (rows.length && rows[rows.length - 1].kind !== 'spacer') rows.push({ kind: 'spacer' });
  };

  profile.blocks.forEach((b, bi) => {
    // A block may repaint some palette roles for itself.
    const c: Ctx = b.colors && Object.keys(b.colors).length ? { p: { ...profile.palette, ...b.colors }, s: style, res: resources } : base;
    const prefix = `${String(bi + 1).padStart(2, '0')}-${b.type}`;

    if (b.title && !['banner', 'buttons', 'footer', 'cta', 'heading', 'divider'].includes(b.type)) {
      section++;
      spacer();
      rows.push({ kind: 'images', items: [{ ...save(`${prefix}-title.svg`, header(b.title, section, c)), width: '100%' }] });
    }

    switch (b.type) {
      case 'banner':
        rows.push({ kind: 'images', items: [{ ...save(`${prefix}.svg`, banner(b, c)), width: '100%', href: safeUrl(b.url) }] });
        break;
      case 'buttons': {
        const items = b.items.filter((it) => it.label);
        if (!items.length) break;
        rows.push({
          kind: 'images',
          items: items.map((it, i) => ({ ...save(`${prefix}-${i + 1}.svg`, button(it, c)), height: 34, href: safeUrl(it.url) })),
        });
        spacer();
        break;
      }
      case 'text':
        if (b.markdown.trim()) rows.push({ kind: 'markdown', text: b.markdown.trim() });
        break;
      case 'footer':
        if (b.markdown.trim()) rows.push({ kind: 'markdown', text: b.markdown.trim(), small: true, center: true });
        break;
      case 'stats': {
        const items = b.items.filter((it) => it.value).slice(0, 6);
        if (!items.length) break;
        const width = ({ 1: '32.5%', 2: '32.5%', 3: '32.5%', 4: '24%', 5: '19%', 6: '16%' } as Record<number, string>)[items.length];
        if (!b.title) spacer();
        rows.push({ kind: 'images', items: items.map((it, i) => ({ ...save(`${prefix}-${i + 1}.svg`, stat(it, i, c)), width })) });
        break;
      }
      case 'cards': {
        const items = b.items.filter((it) => it.title);
        if (!items.length) break;
        const svgs = cards({ ...b, items }, c);
        const cols = b.columns === 2 ? 2 : 3;
        const all = svgs.map((svg, i) => ({ ...save(`${prefix}-${i + 1}.svg`, svg), width: cols === 2 ? '49%' : '32.5%', href: safeUrl(items[i].url) }));
        chunk(all, cols).forEach((group) => rows.push({ kind: 'images', items: group }));
        break;
      }
      case 'list': {
        const items = b.items.filter((it) => it.title);
        if (!items.length) break;
        const drawn = list({ ...b, items }, c);
        if (drawn.single) {
          rows.push({ kind: 'images', items: [{ ...save(`${prefix}.svg`, drawn.svgs[0]), width: '100%' }] });
        } else {
          const all = drawn.svgs.map((svg, i) => ({ ...save(`${prefix}-${i + 1}.svg`, svg), width: '49%' }));
          chunk(all, 2).forEach((group) => rows.push({ kind: 'images', items: group }));
        }
        break;
      }
      case 'table': {
        const columns = b.columns.slice(0, 6);
        const body = b.rows.filter((row) => row.some((cell) => cell.trim()));
        if (!columns.length) break;
        if (b.style === 'markdown') {
          const cell = (v: string | undefined) => (v ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ') || ' ';
          const lines = [`| ${columns.map(cell).join(' | ')} |`, `| ${columns.map(() => '---').join(' | ')} |`, ...body.map((row) => `| ${columns.map((_, i) => cell(row[i])).join(' | ')} |`)];
          rows.push({ kind: 'markdown', text: lines.join('\n') });
        } else {
          rows.push({ kind: 'images', items: [{ ...save(`${prefix}.svg`, table({ ...b, columns, rows: body }, c)), width: '100%' }] });
        }
        break;
      }
      case 'heading':
        if (!b.text.trim()) break;
        section++;
        spacer();
        rows.push({ kind: 'images', items: [{ ...save(`${prefix}.svg`, header(b.text, section, c)), width: '100%' }] });
        break;
      case 'divider':
        if (b.style === 'space') rows.push({ kind: 'spacer' });
        else rows.push({ kind: 'images', items: [{ ...save(`${prefix}.svg`, divider(b, c)), width: '100%' }] });
        break;
      case 'toolbox': {
        const rowsIn = b.rows.map((row) => ({ ...row, items: row.items.filter((it) => it.name) })).filter((row) => row.items.length);
        if (!rowsIn.length) break;
        rows.push({ kind: 'images', items: [{ ...save(`${prefix}.svg`, toolbox({ ...b, rows: rowsIn }, c)), width: '100%' }] });
        break;
      }
      case 'image': {
        const src = safeUrl(b.url);
        if (!src || src.startsWith('mailto:')) break;
        rows.push({ kind: 'images', items: [{ file: '', src, alt: b.alt ?? '', width: `${b.width ?? 100}%`, href: safeUrl(b.link) }] });
        break;
      }
      case 'cta':
        if (!b.heading) break;
        spacer();
        rows.push({ kind: 'images', items: [{ ...save(`${prefix}.svg`, cta(b, c)), width: '100%', href: safeUrl(b.url) }] });
        break;
    }
  });

  return { readme: toMarkdown(rows), assets, rows };
}

function toMarkdown(rows: Row[]): string {
  const out: string[] = [`<!-- Generated with gh-profile-generator · ${SITE_URL} -->`];
  for (const row of rows) {
    if (row.kind === 'spacer') {
      out.push('<br />');
    } else if (row.kind === 'markdown') {
      out.push(row.center ? `<p align="center">\n  ${row.small ? '<sub>' : ''}${inlineMd(row.text.replace(/\s*\n\s*/g, ' '))}${row.small ? '</sub>' : ''}\n</p>` : row.text);
    } else {
      const imgs = row.items.map((it) => {
        const size = (it.width ? ` width="${it.width}"` : '') + (it.height ? ` height="${it.height}"` : '');
        const img = `<img src="${it.src ? esc(it.src) : `./assets/${it.file}`}"${size} alt="${esc(it.alt)}" />`;
        return '  ' + (it.href ? `<a href="${esc(it.href)}">${img}</a>` : img);
      });
      out.push(`<p align="center">\n${imgs.join('\n')}\n</p>`);
    }
  }
  return out.join('\n\n') + '\n';
}
