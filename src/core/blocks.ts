import { mix, on, contrast, isHex } from './color';
import { MONO, type Style } from './style';
import { isEmbeddedImage, isVectorIcon, brandIcon, type Resources } from './resources';
import type {
  BannerBlock,
  CardItem,
  CardsBlock,
  CtaBlock,
  IconId,
  DividerBlock,
  LinkItem,
  ListBlock,
  TableBlock,
  Palette,
  StatsBlock,
  ToolboxBlock,
} from './types';

export interface Ctx {
  p: Palette;
  s: Style;
  /** Downloaded pictures and icons, keyed by the reference used in the profile. */
  res: Resources;
}

export interface Svg {
  svg: string;
  w: number;
  h: number;
}

const W = 1200;

// ------------------------------------------------------------------ helpers

export const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function wrap(s: string, chars: number, maxLines = 6): string[] {
  const words = String(s ?? '').trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if (line && (line + ' ' + word).length > chars) {
      lines.push(line);
      line = word;
    } else {
      line = line ? line + ' ' + word : word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/[.,;:]?$/, '') + '…';
    return kept;
  }
  return lines;
}

interface TextOpts {
  size: number;
  fill: string;
  family: string;
  weight?: number;
  spacing?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
}

/** `raw` is already-escaped markup (used for highlighted spans). */
function textRaw(x: number, y: number, raw: string, o: TextOpts): string {
  return (
    `<text x="${r(x)}" y="${r(y)}" fill="${o.fill}" font-family="${o.family}" font-size="${o.size}"` +
    ` font-weight="${o.weight ?? 400}"` +
    (o.spacing ? ` letter-spacing="${o.spacing}"` : '') +
    (o.anchor && o.anchor !== 'start' ? ` text-anchor="${o.anchor}"` : '') +
    (o.opacity !== undefined ? ` fill-opacity="${o.opacity}"` : '') +
    `>${raw}</text>`
  );
}
const text = (x: number, y: number, s: string, o: TextOpts) => textRaw(x, y, esc(s), o);

const r = (n: number) => Math.round(n * 100) / 100;

/** Estimated rendered width; there is no DOM here, so we work from averages. */
const tw = (s: string, size: number, factor = 0.56, spacing = 0) => s.length * (size * factor + spacing);

const fit = (s: string, max: number, avail: number, factor: number) =>
  Math.max(28, Math.min(max, Math.floor(avail / Math.max(1, s.length * factor))));

const label = (s: string, c: Ctx) => (c.s.upper ? s.toUpperCase() : s);

/** A picture is drawable once it is embedded: either stored that way, or downloaded into the resources. */
const embedded = (v: string | undefined, c: Ctx): string | undefined => (isEmbeddedImage(v) ? v : v && isEmbeddedImage(c.res[v]) ? c.res[v] : undefined);

function picture(href: string, x: number, y: number, w: number, h: number, rx: number, id: string): string {
  return (
    `<clipPath id="${id}"><rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="${r(rx)}"/></clipPath>` +
    `<image href="${href}" x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`
  );
}

const pick = (color: string | undefined, fallback: string) => (isHex(color) ? color : fallback);

const accent = (c: Ctx, i: number) => [c.p.primary, c.p.accent1, c.p.accent2][((i % 3) + 3) % 3];

/** Paint a highlighted phrase inside a line. Returns escaped markup. */
function highlight(line: string, phrase: string | undefined, attrs: string): string {
  if (!phrase) return esc(line);
  const i = line.toLowerCase().indexOf(phrase.toLowerCase());
  if (i < 0) return esc(line);
  return (
    esc(line.slice(0, i)) +
    `<tspan ${attrs}>${esc(line.slice(i, i + phrase.length))}</tspan>` +
    esc(line.slice(i + phrase.length))
  );
}

function doc(w: number, h: number, title: string, body: string, c: Ctx): Svg {
  const { p } = c;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${r(h)}" width="${w}" height="${r(h)}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<defs>
<linearGradient id="tri" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${p.primary}"/><stop offset="0.55" stop-color="${p.accent1}"/><stop offset="1" stop-color="${p.accent2}"/></linearGradient>
<linearGradient id="diag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.primary}"/><stop offset="0.55" stop-color="${p.accent1}"/><stop offset="1" stop-color="${p.accent2}"/></linearGradient>
<linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${p.primary}"/><stop offset="0.5" stop-color="${p.accent1}" stop-opacity="0.6"/><stop offset="1" stop-color="${p.accent2}" stop-opacity="0"/></linearGradient>
</defs>
${body}
</svg>
`;
  return { svg, w, h };
}

// ------------------------------------------------------------------ banner

function network(cx: number, cy: number, scale: number, c: Ctx): string {
  const pts: [number, number][] = [
    [-127, -82],
    [0, -126],
    [119, -46],
    [19, 14],
    [93, 108],
    [-79, 116],
  ];
  const n = pts.map(([x, y], i) => ({ x: r(cx + x * scale), y: r(cy + y * scale), col: accent(c, i) }));
  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 3], [2, 4], [0, 5], [1, 3],
  ];
  return (
    edges
      .map(([a, b]) => `<line x1="${n[a].x}" y1="${n[a].y}" x2="${n[b].x}" y2="${n[b].y}" stroke="url(#tri)" stroke-opacity="0.55" stroke-width="1.6"/>`)
      .join('') +
    n
      .map(
        (d, i) =>
          `<circle class="pulse p${i % 3}" cx="${d.x}" cy="${d.y}" r="9" fill="${d.col}"/>` +
          `<circle cx="${d.x}" cy="${d.y}" r="${i === 3 ? 12 : 8}" fill="${i === 3 ? d.col : c.p.background}" stroke="${d.col}" stroke-width="2.5"/>`,
      )
      .join('')
  );
}

const PULSE_CSS = `<style>
.pulse{animation:pulse 4.5s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
.p1{animation-delay:1.5s}.p2{animation-delay:3s}
.blink{animation:blink 1.1s steps(1) infinite}
@keyframes pulse{0%,100%{opacity:.4;transform:scale(1)}50%{opacity:0;transform:scale(3)}}
@keyframes blink{50%{opacity:0}}
@media (prefers-reduced-motion:reduce){.pulse{animation:none;opacity:0}.blink{animation:none}}
</style>`;

export function banner(b: BannerBlock, c: Ctx): Svg {
  const { p, s } = c;
  const name = b.name || 'Your Name';
  const tags = (b.tags ?? []).filter(Boolean);
  const title = [name, b.headline, b.subtitle, tags.join(', ')].filter(Boolean).join('. ');
  const out: string[] = [PULSE_CSS];
  let y: number;
  let H: number;
  const img = embedded(b.image, c);
  const side = img && b.imagePlacement !== 'background' ? img : undefined;
  const cover = img && b.imagePlacement === 'background' ? img : undefined;
  /** Full-bleed photo with a veil of `fill` on top so the text stays readable. */
  const backdrop = (h: number, fill: string, centered = false) =>
    cover
      ? `<linearGradient id="veil" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${fill}" stop-opacity="${centered ? 0.8 : 0.94}"/><stop offset="0.55" stop-color="${fill}" stop-opacity="${centered ? 0.8 : 0.78}"/><stop offset="1" stop-color="${fill}" stop-opacity="${centered ? 0.8 : 0.3}"/></linearGradient>` +
        `<image href="${cover}" width="${W}" height="${h}" preserveAspectRatio="xMidYMid slice"/><rect width="${W}" height="${h}" fill="url(#veil)"/>`
      : '';

  if (s.banner === 'terminal') {
    const lines = wrap(b.headline ?? '', 62, 2);
    const handle = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'me';
    y = 46 + 56;
    const body: string[] = [];
    body.push(textRaw(56, y, `<tspan fill="${p.primary}">$</tspan> whoami`, { size: 18, fill: p.muted, family: MONO }));
    const ns = fit(name, 70, 1080, 0.61);
    y += ns * 0.95 + 14;
    body.push(text(54, y, name, { size: ns, fill: p.text, family: MONO, weight: 700, spacing: -1 }));
    lines.forEach((line, i) => {
      y += i ? 36 : 54;
      const mark = i ? '  ' : `<tspan fill="${p.primary}">&gt; </tspan>`;
      body.push(textRaw(56, y, mark + highlight(line, b.highlight, `fill="${p.accent1}" font-weight="700"`), { size: 24, fill: p.text, family: MONO }));
    });
    if (b.subtitle) {
      y += 44;
      body.push(text(56, y, '# ' + b.subtitle, { size: 19, fill: p.muted, family: MONO }));
    }
    if (tags.length) {
      y += 42;
      let x = 56;
      tags.slice(0, 6).forEach((tag, i) => {
        const t = `[${tag}]`;
        body.push(text(x, y, t, { size: 16, fill: accent(c, i), family: MONO, weight: 600 }));
        x += tw(t, 16, 0.61) + 18;
      });
    }
    y += 44;
    body.push(text(56, y, '$', { size: 18, fill: p.primary, family: MONO }));
    body.push(`<rect class="blink" x="76" y="${y - 17}" width="11" height="21" fill="${p.primary}"/>`);
    H = y + 40;
    out.push(
      `<clipPath id="f"><rect width="${W}" height="${H}" rx="${s.radius + 4}"/></clipPath><g clip-path="url(#f)">`,
      `<rect width="${W}" height="${H}" fill="${p.surface}"/>`,
      backdrop(H, p.surface),
      side ? (() => { const sz = Math.min(230, H - 46 - 84); const x = W - 56 - sz; const yy = 46 + (H - 46 - sz) / 2; return picture(side, x, yy, sz, sz, 10, 'pic') + `<rect x="${r(x)}" y="${r(yy)}" width="${sz}" height="${sz}" rx="10" fill="none" stroke="${p.primary}" stroke-width="2" stroke-dasharray="6 5"/>`; })() : '',
      `<rect width="${W}" height="46" fill="${mix(p.surface, p.text, 0.07)}"/>`,
      `<circle cx="30" cy="23" r="6.5" fill="${p.accent2}"/><circle cx="52" cy="23" r="6.5" fill="${p.accent1}"/><circle cx="74" cy="23" r="6.5" fill="${p.primary}"/>`,
      text(W / 2, 28, `${handle}@github: ~`, { size: 13, fill: p.muted, family: MONO, anchor: 'middle' }),
      ...body,
      `<rect y="${H - 4}" width="${W}" height="4" fill="url(#tri)"/></g>`,
      `<rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="${s.radius + 4}" fill="none" stroke="${p.border}" stroke-width="1.5"/>`,
    );
  } else if (s.banner === 'gradient') {
    const ink = on(mix(p.primary, p.accent1, 0.5));
    const inv = on(ink);
    const lines = wrap(b.headline ?? '', 52, 2);
    const body: string[] = [];
    y = 64;
    if (b.eyebrow) {
      const e = label(b.eyebrow, c);
      const ew = tw(e, 14, 0.6, 1.2) + 40;
      body.push(`<rect x="72" y="${y}" width="${r(ew)}" height="34" rx="17" fill="${ink}"/>`);
      body.push(text(72 + ew / 2, y + 22.5, e, { size: 14, fill: inv, family: s.body, weight: 700, spacing: 1.2, anchor: 'middle' }));
      y += 34 + 24;
    }
    const ns = fit(name, 96, 900, s.headFactor);
    y += ns * 0.86;
    body.push(text(69, y, name, { size: ns, fill: ink, family: s.head, weight: s.headWeight, spacing: -2.5 }));
    lines.forEach((line, i) => {
      y += i ? 42 : 58;
      body.push(textRaw(72, y, highlight(line, b.highlight, `font-weight="800" text-decoration="underline"`), { size: 32, fill: ink, family: s.body, weight: 600, opacity: 0.94 }));
    });
    if (b.subtitle) {
      y += 46;
      body.push(text(72, y, b.subtitle, { size: 22, fill: ink, family: s.body, weight: 500, opacity: 0.86 }));
    }
    if (tags.length) {
      y += 30;
      let x = 72;
      tags.slice(0, 6).forEach((tag) => {
        const wTag = tw(tag, 14, 0.58) + 30;
        body.push(`<rect x="${r(x)}" y="${y}" width="${r(wTag)}" height="32" rx="16" fill="${ink}" fill-opacity="0.14"/>`);
        body.push(text(x + wTag / 2, y + 21, tag, { size: 14, fill: ink, family: s.body, weight: 700, anchor: 'middle' }));
        x += wTag + 10;
      });
      y += 32;
    }
    H = y + 62;
    out.push(
      `<clipPath id="f"><rect width="${W}" height="${H}" rx="${s.radius + 4}"/></clipPath><g clip-path="url(#f)">`,
      `<rect width="${W}" height="${H}" fill="url(#diag)"/>`,
      cover ? `<image href="${cover}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/><rect width="${W}" height="${H}" fill="url(#diag)" fill-opacity="0.7"/>` : '',
      `<circle cx="1060" cy="40" r="230" fill="#FFFFFF" fill-opacity="0.14"/>`,
      `<circle cx="1190" cy="${H}" r="190" fill="#FFFFFF" fill-opacity="0.12"/>`,
      `<circle cx="880" cy="${H + 50}" r="130" fill="#000000" fill-opacity="0.08"/>`,
      ...body,
      side ? (() => { const sz = Math.min(250, H - 90); const cx = 1000; const cy = H / 2; return `<circle cx="${cx}" cy="${cy}" r="${sz / 2 + 8}" fill="${ink}" fill-opacity="0.9"/>` + picture(side, cx - sz / 2, cy - sz / 2, sz, sz, sz / 2, 'pic'); })() : '',
      `</g>`,
    );
  } else if (s.banner === 'split') {
    const lines = wrap(b.headline ?? '', 40, 3);
    const body: string[] = [];
    const hasTags = tags.length > 0 || !!side;
    const avail = hasTags ? 660 : 1050;
    y = 64;
    if (b.eyebrow) {
      y += 14;
      body.push(text(72, y, label(b.eyebrow, c).toUpperCase(), { size: 14, fill: p.primary, family: s.body, weight: 700, spacing: 3 }));
      y += 22;
    }
    const ns = fit(name, 74, avail, s.headFactor);
    y += ns * 0.86;
    body.push(text(70, y, name, { size: ns, fill: p.text, family: s.head, weight: s.headWeight, spacing: -1.8 }));
    lines.forEach((line, i) => {
      y += i ? 38 : 52;
      body.push(textRaw(72, y, highlight(line, b.highlight, `fill="${p.primary}" font-weight="700"`), { size: 28, fill: p.text, family: s.body, weight: 500 }));
    });
    wrap(b.subtitle ?? '', hasTags ? 62 : 100, 2).forEach((line, i) => {
      y += i ? 28 : 42;
      body.push(text(72, y, line, { size: 20, fill: p.muted, family: s.body }));
    });
    if (side && tags.length) {
      y += 36;
      body.push(text(72, y, tags.join('  ·  '), { size: 15, fill: p.muted, family: s.body, weight: 600 }));
    }
    const shown = side ? [] : tags.slice(0, 5);
    shown.forEach((tag, i) => {
      const ty = 64 + i * 58;
      body.push(`<rect x="800" y="${ty}" width="328" height="46" rx="${Math.min(s.radius, 23)}" fill="${p.surface}" stroke="${p.border}" stroke-width="1.5"/>`);
      body.push(`<circle cx="826" cy="${ty + 23}" r="6" fill="${accent(c, i)}"/>`);
      body.push(text(846, ty + 29, tag.slice(0, 28), { size: 17, fill: p.text, family: s.body, weight: 600 }));
    });
    H = Math.max(y + 60, 64 + shown.length * 58 + 52, side ? 300 : 0);
    if (side) body.push(picture(side, 800, 56, 328, H - 112, s.radius, 'pic') + `<rect x="800" y="56" width="328" height="${H - 112}" rx="${s.radius}" fill="none" stroke="${p.border}" stroke-width="1.5"/>`);
    out.push(
      `<clipPath id="f"><rect width="${W}" height="${H}" rx="${s.radius + 4}"/></clipPath><g clip-path="url(#f)">`,
      `<rect width="${W}" height="${H}" fill="${p.background}"/>`,
      backdrop(H, p.background),
      `<rect width="8" height="${H}" fill="${p.primary}"/>`,
      ...body,
      `</g>`,
      `<rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="${s.radius + 4}" fill="none" stroke="${p.border}" stroke-width="1.5"/>`,
    );
  } else if (s.banner === 'plain') {
    const lines = wrap(b.headline ?? '', 60, 2);
    const body: string[] = [];
    const cx = W / 2;
    y = 62;
    if (side) {
      body.push(picture(side, cx - 64, 48, 128, 128, 64, 'pic') + `<circle cx="${cx}" cy="112" r="64" fill="none" stroke="${p.border}" stroke-width="1.5"/>`);
      y = 194;
    }
    if (b.eyebrow) {
      y += 14;
      body.push(text(cx, y, b.eyebrow.toUpperCase(), { size: 13, fill: p.muted, family: s.body, weight: 600, spacing: 5, anchor: 'middle' }));
      y += 18;
    }
    const ns = fit(name, 84, 1040, s.headFactor);
    y += ns * 0.9;
    body.push(text(cx, y, name, { size: ns, fill: p.text, family: s.head, weight: s.headWeight, spacing: -1, anchor: 'middle' }));
    y += 34;
    body.push(`<rect x="${cx - 32}" y="${y}" width="64" height="3" rx="1.5" fill="${p.primary}"/>`);
    lines.forEach((line, i) => {
      y += i ? 38 : 50;
      body.push(textRaw(cx, y, highlight(line, b.highlight, `fill="${p.primary}"`), { size: 28, fill: p.text, family: s.head, weight: 400, anchor: 'middle' }));
    });
    if (b.subtitle) {
      y += 40;
      body.push(text(cx, y, b.subtitle, { size: 19, fill: p.muted, family: s.body, anchor: 'middle' }));
    }
    if (tags.length) {
      y += 36;
      body.push(text(cx, y, tags.join('   ·   ').toUpperCase(), { size: 13, fill: p.muted, family: s.body, weight: 600, spacing: 2.6, anchor: 'middle' }));
    }
    H = y + 58;
    out.push(
      `<clipPath id="f"><rect width="${W}" height="${H}" rx="${s.radius + 4}"/></clipPath>`,
      `<rect width="${W}" height="${H}" rx="${s.radius + 4}" fill="${p.background}"/>`,
      cover ? `<g clip-path="url(#f)">${backdrop(H, p.background, true)}</g>` : '',
      `<rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="${s.radius + 4}" fill="none" stroke="${p.border}" stroke-width="1.5"/>`,
      ...body,
    );
  } else {
    // glow
    const lines = wrap(b.headline ?? '', 54, 2);
    const body: string[] = [];
    y = 68;
    if (b.eyebrow) {
      const e = label(b.eyebrow, c);
      const ew = tw(e, 13, 0.62, 2.6) + 58;
      body.push(`<rect x="72" y="${y}" width="${r(ew)}" height="34" rx="17" fill="${p.primary}" fill-opacity="0.08" stroke="${p.primary}" stroke-opacity="0.5"/>`);
      body.push(`<circle cx="92" cy="${y + 17}" r="4" fill="${p.primary}"/>`);
      body.push(text(106, y + 22.5, e, { size: 13, fill: p.primary, family: s.body, weight: 700, spacing: 2.6 }));
      y += 34 + 26;
    }
    const ns = fit(name, 86, 740, s.headFactor);
    y += ns * 0.86;
    body.push(text(68, y, name, { size: ns, fill: p.text, family: s.head, weight: s.headWeight, spacing: -2.5 }));
    lines.forEach((line, i) => {
      y += i ? 42 : 58;
      body.push(textRaw(72, y, highlight(line, b.highlight, `fill="${p.primary}" font-weight="800"`), { size: 31, fill: p.text, family: s.body, weight: 600, spacing: -0.3 }));
    });
    y += 34;
    body.push(`<rect x="72" y="${y}" width="120" height="4" rx="2" fill="url(#tri)"/>`);
    if (b.subtitle) {
      y += 50;
      body.push(text(72, y, b.subtitle, { size: 22, fill: p.text, family: s.body, weight: 500 }));
    }
    if (tags.length) {
      y += 36;
      body.push(text(72, y, label(tags.join('   ·   '), c), { size: 14, fill: p.muted, family: s.body, weight: 600, spacing: c.s.upper ? 2.4 : 0.6 }));
    }
    H = y + 64;
    out.push(
      `<defs>`,
      `<radialGradient id="g1" cx="0.82" cy="0.3" r="0.45"><stop offset="0" stop-color="${p.primary}" stop-opacity="0.20"/><stop offset="1" stop-color="${p.primary}" stop-opacity="0"/></radialGradient>`,
      `<radialGradient id="g2" cx="0.95" cy="0.95" r="0.5"><stop offset="0" stop-color="${p.accent2}" stop-opacity="0.34"/><stop offset="1" stop-color="${p.accent2}" stop-opacity="0"/></radialGradient>`,
      `<radialGradient id="g3" cx="0.55" cy="1.1" r="0.5"><stop offset="0" stop-color="${p.accent1}" stop-opacity="0.22"/><stop offset="1" stop-color="${p.accent1}" stop-opacity="0"/></radialGradient>`,
      `<pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="${p.text}" stroke-opacity="0.05"/></pattern>`,
      `<clipPath id="f"><rect width="${W}" height="${H}" rx="${s.radius + 6}"/></clipPath>`,
      `</defs>`,
      `<g clip-path="url(#f)">`,
      `<rect width="${W}" height="${H}" fill="${p.background}"/>`,
      backdrop(H, p.background),
      `<rect width="${W}" height="${H}" fill="url(#grid)"/><rect width="${W}" height="${H}" fill="url(#g2)"/><rect width="${W}" height="${H}" fill="url(#g3)"/><rect width="${W}" height="${H}" fill="url(#g1)"/>`,
      side
        ? (() => { const sz = Math.min(270, H - 100); const x = 985 - sz / 2; const yy = H / 2 - 6 - sz / 2; return `<rect x="${r(x - 5)}" y="${r(yy - 5)}" width="${sz + 10}" height="${sz + 10}" rx="${s.radius + 13}" fill="url(#diag)"/>` + picture(side, x, yy, sz, sz, s.radius + 8, 'pic'); })()
        : cover
          ? ''
          : network(985, H / 2 - 8, Math.min(1, (H - 90) / 300), c),
      ...body,
      `<rect y="${H - 6}" width="${W}" height="6" fill="url(#tri)"/>`,
      `</g>`,
    );
  }
  return doc(W, H, title, out.join('\n'), c);
}

// ------------------------------------------------------------------ buttons

export function button(item: LinkItem, c: Ctx): Svg {
  const { p, s } = c;
  const mono = s.head === MONO;
  const lab = mono ? (item.primary ? `> ${item.label}` : item.label) : label(item.label, c);
  const spacing = s.upper ? 2 : 0.4;
  const size = s.upper ? 13 : 15;
  const fill = item.primary ? p.primary : p.background;
  const ink = item.primary ? on(p.primary) : p.text;
  const glyph = drawIcon(item.icon, 16, 11, 18, item.primary ? ink : p.primary, c);
  const off = glyph ? 26 : 0;
  const w = Math.max(70, Math.round(tw(lab, size, mono ? 0.61 : 0.6, spacing) + 44 + off));
  const rx = Math.min(s.radius, 20);
  const body =
    `<rect x="0.75" y="0.75" width="${w - 1.5}" height="38.5" rx="${Math.max(0, rx - 0.75)}" fill="${fill}" stroke="${p.primary}" stroke-width="1.5"/>` +
    glyph +
    text((w + off) / 2, 25.5, lab, { size, fill: ink, family: mono ? MONO : s.body, weight: 700, spacing, anchor: 'middle' });
  return doc(w, 40, item.label, body, c);
}

// ------------------------------------------------------------------ section header

export function header(title: string, index: number, c: Ctx): Svg {
  const { p, s } = c;
  const h = 64;
  const rx = Math.min(s.radius, 12);
  const out: string[] = [];
  if (s.header === 'comment') {
    const t = title.toLowerCase();
    const lx = 36 + tw('// ' + t, 22, 0.61) + 24;
    out.push(
      `<rect width="${W}" height="${h}" rx="${rx}" fill="${p.surface}"/>`,
      `<rect x="0.75" y="0.75" width="${W - 1.5}" height="${h - 1.5}" rx="${rx}" fill="none" stroke="${p.border}" stroke-width="1.5"/>`,
      textRaw(28, 40, `<tspan fill="${p.muted}">// </tspan>${esc(t)}`, { size: 22, fill: p.primary, family: MONO, weight: 700 }),
      `<line x1="${r(lx)}" y1="33" x2="${W - 28}" y2="33" stroke="${p.border}" stroke-width="2" stroke-dasharray="3 7"/>`,
    );
  } else if (s.header === 'pill') {
    const pw = tw(title, 18, 0.6, 0.4) + 56;
    out.push(
      `<rect width="${W}" height="${h}" rx="32" fill="${p.background}"/>`,
      `<rect x="0.75" y="0.75" width="${W - 1.5}" height="${h - 1.5}" rx="32" fill="none" stroke="${p.border}" stroke-width="1.5"/>`,
      `<rect x="10" y="10" width="${r(pw)}" height="44" rx="22" fill="url(#tri)"/>`,
      text(10 + pw / 2, 38.5, title, { size: 18, fill: on(mix(p.primary, p.accent1, 0.5)), family: s.head, weight: 800, spacing: 0.4, anchor: 'middle' }),
      `<rect x="${r(pw + 34)}" y="31" width="${r(W - pw - 70)}" height="2" rx="1" fill="url(#fade)"/>`,
    );
  } else if (s.header === 'underline') {
    out.push(
      `<rect width="${W}" height="${h}" rx="${rx}" fill="${p.background}"/>`,
      text(24, 38, title, { size: 26, fill: p.text, family: s.head, weight: s.headWeight, spacing: -0.4 }),
      `<rect x="24" y="54" width="${W - 48}" height="1.5" fill="${p.border}"/>`,
      `<rect x="24" y="52" width="72" height="4" rx="2" fill="${p.primary}"/>`,
    );
  } else if (s.header === 'plain') {
    const t = title.toUpperCase();
    const half = tw(t, 14, 0.62, 6) / 2 + 28;
    out.push(
      `<rect width="${W}" height="${h}" rx="${rx}" fill="${p.background}"/>`,
      text(W / 2, 37, t, { size: 14, fill: p.muted, family: s.body, weight: 600, spacing: 6, anchor: 'middle' }),
      `<rect x="32" y="32" width="${r(W / 2 - half - 32)}" height="1" fill="${p.border}"/>`,
      `<rect x="${r(W / 2 + half)}" y="32" width="${r(W / 2 - half - 32)}" height="1" fill="${p.border}"/>`,
    );
  } else {
    const t = title.toUpperCase();
    const num = String(index).padStart(2, '0');
    const lx = 96 + tw(t, 20, 0.62, 5) + 28;
    out.push(
      `<rect width="${W}" height="${h}" rx="${rx}" fill="${p.background}"/>`,
      `<rect x="0.75" y="0.75" width="${W - 1.5}" height="${h - 1.5}" rx="${rx}" fill="none" stroke="${p.border}" stroke-width="1.5"/>`,
      `<rect x="0" y="14" width="5" height="36" rx="2.5" fill="${p.primary}"/>`,
      text(28, 40, num, { size: 20, fill: p.primary, family: MONO, weight: 700, spacing: 1 }),
      text(72, 40, '/', { size: 20, fill: mix(p.border, p.text, 0.2), family: s.body }),
      text(96, 40, t, { size: 20, fill: p.text, family: s.head, weight: 800, spacing: 5 }),
      `<rect x="${r(Math.min(lx, W - 60))}" y="31" width="${r(Math.max(0, W - lx - 28))}" height="2" rx="1" fill="url(#fade)"/>`,
    );
  }
  return doc(W, h, title, out.join('\n'), c);
}

// ------------------------------------------------------------------ card shell

function shell(w: number, h: number, col: string, c: Ctx): string {
  const { p, s } = c;
  const rx = s.radius;
  const frame = (fill: string, stroke: string, extra = '') =>
    `<rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="1.5" ${extra}/>`;
  const clip = `<clipPath id="c"><rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" rx="${rx}"/></clipPath>`;
  switch (s.card) {
    case 'leftbar':
      return frame(p.surface, p.border, 'stroke-dasharray="6 5"') + clip + `<g clip-path="url(#c)"><rect width="5" height="${h}" fill="${col}"/></g>`;
    case 'gradient':
      return (
        `<defs><linearGradient id="cg" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${col}" stop-opacity="0.26"/><stop offset="0.7" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>` +
        frame(p.surface, 'none') +
        `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${rx}" fill="url(#cg)" stroke="${col}" stroke-opacity="0.65" stroke-width="2"/>`
      );
    case 'outline':
      return frame(p.background, col, 'stroke-opacity="0.55"');
    case 'flat':
      return (
        `<rect width="${w}" height="${h}" rx="${rx}" fill="${p.background}"/>` +
        `<rect x="28" y="0" width="40" height="3" fill="${col}"/>` +
        `<rect x="0" y="${h - 1.5}" width="${w}" height="1.5" fill="${p.border}"/>`
      );
    default:
      return (
        frame(p.surface, p.border) +
        clip +
        `<g clip-path="url(#c)"><rect width="${w}" height="5" fill="${col}"/><circle cx="${w - 20}" cy="-10" r="130" fill="${col}" fill-opacity="0.09"/></g>`
      );
  }
}

// ------------------------------------------------------------------ stats

export function stat(item: { value: string; label: string; color?: string }, i: number, c: Ctx): Svg {
  const { p, s } = c;
  const w = 290;
  const h = 160;
  const col = pick(item.color, i % 4 === 3 ? p.text : accent(c, i));
  const size = fit(item.value, 54, 236, s.headFactor + 0.04);
  const body =
    shell(w, h, col, c) +
    text(w / 2, 78 + size * 0.28, item.value, { size, fill: col, family: s.head, weight: s.headWeight, spacing: -1.2, anchor: 'middle' }) +
    text(w / 2, 128, label(item.label, c).slice(0, 30), { size: s.upper ? 13 : 15, fill: p.muted, family: s.body, weight: 600, spacing: s.upper ? 2.2 : 0.2, anchor: 'middle' });
  return doc(w, h, `${item.value} ${item.label}`, body, c);
}

// ------------------------------------------------------------------ icons

const ICON_PATHS: Record<Exclude<IconId, 'none'>, string> = {
  spark: 'M24 6l4.5 13.5L42 24l-13.5 4.5L24 42l-4.5-13.5L6 24l13.5-4.5z',
  cloud: 'M14 36h20a9 9 0 0 0 1.5-17.9A12 12 0 0 0 12.4 21 7.6 7.6 0 0 0 14 36z',
  chart: 'M8 38V10M8 38h32M14 30l8-9 7 5 10-13',
  book: 'M8 10h12a5 5 0 0 1 5 5v24a4 4 0 0 0-4-4H8zM42 10H30a5 5 0 0 0-5 5v24a4 4 0 0 1 4-4h13z',
  code: 'M17 14L7 24l10 10M31 14l10 10-10 10M27 9l-6 30',
  rocket: 'M24 5c8 5 11 13 9 24H15C13 18 16 10 24 5zM15 29l-6 7 8-1M33 29l6 7-8-1M21 35l3 8 3-8M24 14a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  video: 'M6 12h26a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H6zM35 20l8-5v18l-8-5M17 18l8 6-8 6z',
  heart: 'M24 40S7 30 7 18a9 9 0 0 1 17-4 9 9 0 0 1 17 4c0 12-17 22-17 22z',
  star: 'M24 5l5.6 12.2L43 18.8l-9.8 9.2 2.5 13.2L24 34.8 12.3 41.2l2.5-13.2L5 18.8l13.4-1.6z',
  users: 'M18 22a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM5 40c0-8 6-12 13-12s13 4 13 12M32 9a7 7 0 0 1 0 13M36 28c5 1.500 8 5.500 8 12',
  terminal: 'M6 9h36v30H6zM13 19l7 6-7 6M24 31h10',
  pen: 'M8 40l3-11L32 8l8 8-21 21zM27 13l8 8M8 40l11-3',
};

/**
 * Draw an icon in a size x size box. `spec` is a built-in name, or a reference
 * ("si:…", "ms:…", https URL) that has been downloaded into the resources.
 * Returns '' when there is nothing to draw, so callers can fall back.
 */
export function drawIcon(spec: string | undefined, x: number, y: number, size: number, col: string, c: Ctx): string {
  if (!spec || spec === 'none') return '';
  if (spec in ICON_PATHS) {
    return `<g transform="translate(${r(x)} ${r(y)}) scale(${r(size / 48)})"><path d="${ICON_PATHS[spec as Exclude<IconId, 'none'>]}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  }
  const v = c.res[spec];
  if (isVectorIcon(v)) {
    const [viewBox, ...paths] = v.slice(5).split('|');
    return `<svg x="${r(x)}" y="${r(y)}" width="${size}" height="${size}" viewBox="${viewBox}" fill="${col}">${paths.map((d) => `<path d="${d}"/>`).join('')}</svg>`;
  }
  if (isEmbeddedImage(v)) return `<image href="${v}" x="${r(x)}" y="${r(y)}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid meet"/>`;
  return '';
}

// ------------------------------------------------------------------ cards

function tagRow(x: number, y: number, tags: string[], col: string, c: Ctx, maxW: number): string {
  const out: string[] = [];
  let cx = x;
  for (const raw of tags) {
    const t = label(raw, c);
    const size = c.s.upper ? 11 : 12.5;
    const w = tw(t, size, 0.62, c.s.upper ? 1.2 : 0.2) + 20;
    if (cx + w > x + maxW) break;
    out.push(`<rect x="${r(cx)}" y="${y}" width="${r(w)}" height="24" rx="${Math.min(c.s.radius, 12) / (c.s.card === 'gradient' ? 1 : 3)}" fill="${col}" fill-opacity="0.10" stroke="${col}" stroke-opacity="0.35"/>`);
    out.push(text(cx + w / 2, y + 16.5, t, { size, fill: col, family: c.s.body, weight: 700, spacing: c.s.upper ? 1.2 : 0.2, anchor: 'middle' }));
    cx += w + 8;
  }
  return out.join('');
}

export function cards(b: CardsBlock, c: Ctx): Svg[] {
  const { p, s } = c;
  const cols = b.columns === 2 ? 2 : 3;
  const w = cols === 2 ? 592 : 392;
  const pad = 28;
  const titleChars = Math.floor((w - pad * 2) / (23 * s.headFactor));
  const bodyChars = cols === 2 ? 70 : 45;
  const hasImg = b.items.some((it) => embedded(it.image, c));
  const imgH = cols === 2 ? 220 : 170;
  const hasEyebrow = b.items.some((it) => it.eyebrow);
  const hasTop = !hasImg && b.items.some((it) => (it.icon && it.icon !== 'none') || it.eyebrow);
  const top = hasImg ? imgH + (hasEyebrow ? 46 : 20) : hasTop ? 96 : 34;
  const hasTags = b.items.some((it) => it.tags?.length);
  const hasCta = b.items.some((it) => it.cta);

  const measure = (it: CardItem) => {
    const t = wrap(it.title, titleChars, 2);
    const body = wrap(it.body ?? '', bodyChars, 6);
    return { t, body, h: top + t.length * 30 + (body.length ? 10 + body.length * 24 : 0) };
  };
  const m = b.items.map(measure);
  const footer = (hasTags ? 46 : 0) + (hasCta ? 38 : 0);
  const h = Math.max(...m.map((x) => x.h), 0) + footer + 34;

  return b.items.map((it, i) => {
    const col = pick(it.color, accent(c, i));
    const out: string[] = [shell(w, h, col, c)];
    if (hasImg) {
      const rx = s.radius;
      out.push(`<clipPath id="ci"><path d="M0 ${imgH}V${rx}a${rx} ${rx} 0 0 1 ${rx}-${rx}H${w - rx}a${rx} ${rx} 0 0 1 ${rx} ${rx}V${imgH}z"/></clipPath><g clip-path="url(#ci)">`);
      const cover = embedded(it.image, c);
      if (cover) {
        out.push(`<image href="${cover}" width="${w}" height="${imgH}" preserveAspectRatio="xMidYMid slice"/>`);
      } else {
        out.push(`<rect width="${w}" height="${imgH}" fill="${col}" fill-opacity="0.14"/>` + (drawIcon(it.icon, w / 2 - 24, imgH / 2 - 24, 48, col, c) || drawIcon('spark', w / 2 - 24, imgH / 2 - 24, 48, col, c)));
      }
      out.push(`<rect y="${imgH - 4}" width="${w}" height="4" fill="${col}"/></g>`);
      if (it.eyebrow) out.push(text(pad, imgH + 32, label(it.eyebrow, c), { size: 12, fill: col, family: s.body, weight: 700, spacing: s.upper ? 2 : 0.6 }));
    }
    if (hasTop) {
      const hasIcon = it.icon && it.icon !== 'none';
      out.push(drawIcon(it.icon, pad, 30, 48, col, c));
      if (it.eyebrow) {
        out.push(
          text(hasIcon ? w - pad : pad, 62, label(it.eyebrow, c), {
            size: 12, fill: col, family: s.body, weight: 700, spacing: s.upper ? 2 : 0.6, anchor: hasIcon ? 'end' : 'start',
          }),
        );
      }
    }
    let y = top;
    m[i].t.forEach((line) => {
      y += 30;
      out.push(text(pad, y - 4, line, { size: 23, fill: p.text, family: s.head, weight: s.headWeight, spacing: s.head === MONO ? -0.6 : -0.3 }));
    });
    y += 10;
    m[i].body.forEach((line) => {
      y += 24;
      out.push(text(pad, y - 4, line, { size: 15.5, fill: p.muted, family: s.body }));
    });
    const ctaY = h - 28;
    if (hasTags && it.tags?.length) out.push(tagRow(pad, h - (hasCta ? 88 : 52), it.tags, col, c, w - pad * 2));
    if (it.cta) out.push(text(pad, ctaY, label(it.cta, c) + '  →', { size: s.upper ? 12.5 : 14, fill: col, family: s.body, weight: 700, spacing: s.upper ? 2 : 0.3 }));
    return doc(w, h, [it.title, it.body].filter(Boolean).join(': '), out.join(''), c);
  });
}

// ------------------------------------------------------------------ list

type Marker = NonNullable<ListBlock['marker']>;

function marker(kind: Marker, i: number, x: number, y: number, col: string, _c: Ctx, size = 34): string {
  if (kind === 'check') {
    return `<circle cx="${x + size / 2}" cy="${y - size * 0.36}" r="${size / 2}" fill="${col}" fill-opacity="0.14" stroke="${col}" stroke-width="2"/><path d="M${x + size * 0.28} ${y - size * 0.36}l${size * 0.15} ${size * 0.16} ${size * 0.3}-${size * 0.32}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  if (kind === 'dot') return `<circle cx="${x + size / 2}" cy="${y - size * 0.36}" r="${size * 0.26}" fill="${col}"/><circle cx="${x + size / 2}" cy="${y - size * 0.36}" r="${size * 0.48}" fill="none" stroke="${col}" stroke-opacity="0.35" stroke-width="2"/>`;
  if (kind === 'arrow') return `<path d="M${x + 2} ${y - size * 0.36}h${size - 8}m-${size * 0.3}-${size * 0.26}l${size * 0.3} ${size * 0.26}-${size * 0.3} ${size * 0.26}" fill="none" stroke="${col}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  return text(x, y, String(i + 1).padStart(2, '0'), { size, fill: col, family: MONO, weight: 800 });
}

/** Returns one SVG per item for the tiles layout, or a single SVG for rows and timeline. */
export function list(b: ListBlock, c: Ctx): { svgs: Svg[]; single: boolean } {
  const { p, s } = c;
  const kind: Marker = b.marker ?? 'number';
  const layout = b.layout ?? 'tiles';
  const tight = s.head === MONO ? -0.6 : -0.2;
  const alt = b.items.map((it) => [it.title, it.body].filter(Boolean).join(': ')).join('. ');

  if (layout === 'rows') {
    const out: string[] = [];
    let y = 0;
    b.items.forEach((it, i) => {
      const col = pick(it.color, accent(c, i));
      const body = wrap(it.body ?? '', 118, 2);
      const h = 66 + body.length * 24 + (body.length ? 10 : 0);
      if (i) out.push(`<rect x="32" y="${y}" width="${W - 64}" height="1" fill="${p.border}"/>`);
      out.push(marker(kind, i, 34, y + 50, col, c, 30));
      out.push(text(104, y + 44, wrap(it.title, 70, 1)[0] ?? '', { size: 21, fill: p.text, family: s.head, weight: s.headWeight, spacing: tight }));
      body.forEach((line, k) => out.push(text(104, y + 72 + k * 24, line, { size: 15.5, fill: p.muted, family: s.body })));
      y += h;
    });
    const fill = s.card === 'outline' || s.card === 'flat' ? p.background : p.surface;
    const frame = `<rect x="0.75" y="0.75" width="${W - 1.5}" height="${y - 1.5}" rx="${s.radius}" fill="${fill}" stroke="${p.border}" stroke-width="1.5"${s.card === 'leftbar' ? ' stroke-dasharray="6 5"' : ''}/>`;
    return { svgs: [doc(W, y, alt, frame + out.join(''), c)], single: true };
  }

  if (layout === 'timeline') {
    const out: string[] = [];
    const nodes: [number, string][] = [];
    let y = 20;
    b.items.forEach((it, i) => {
      const col = pick(it.color, accent(c, i));
      const body = wrap(it.body ?? '', 112, 3);
      nodes.push([y + 26, col]);
      out.push(text(104, y + 34, wrap(it.title, 70, 1)[0] ?? '', { size: 22, fill: p.text, family: s.head, weight: s.headWeight, spacing: tight }));
      body.forEach((line, k) => out.push(text(104, y + 64 + k * 24, line, { size: 15.5, fill: p.muted, family: s.body })));
      y += 62 + body.length * 24 + 26;
    });
    const h = y;
    const line = nodes.length > 1 ? `<rect x="50" y="${nodes[0][0]}" width="3" height="${nodes[nodes.length - 1][0] - nodes[0][0]}" fill="url(#tl)"/>` : '';
    const dots = nodes
      .map(([ny, col], i) => {
        const inner =
          kind === 'number'
            ? text(51.5, ny + 5.5, String(i + 1), { size: 15, fill: on(col), family: MONO, weight: 800, anchor: 'middle' })
            : kind === 'check'
              ? `<path d="M44 ${ny}l5 5.5 10-11" fill="none" stroke="${on(col)}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
              : kind === 'arrow'
                ? `<path d="M44 ${ny}h14m-5-5l5 5-5 5" fill="none" stroke="${on(col)}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
                : `<circle cx="51.5" cy="${ny}" r="5" fill="${on(col)}"/>`;
        return `<circle cx="51.5" cy="${ny}" r="20" fill="${p.background}"/><circle cx="51.5" cy="${ny}" r="16" fill="${col}"/>${inner}`;
      })
      .join('');
    const defs = `<defs><linearGradient id="tl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.primary}"/><stop offset="0.5" stop-color="${p.accent1}"/><stop offset="1" stop-color="${p.accent2}"/></linearGradient></defs>`;
    const bg = `<rect width="${W}" height="${h}" rx="${s.radius}" fill="${p.background}"/><rect x="0.75" y="0.75" width="${W - 1.5}" height="${h - 1.5}" rx="${s.radius}" fill="none" stroke="${p.border}" stroke-width="1.5"/>`;
    return { svgs: [doc(W, h, alt, defs + bg + line + dots + out.join(''), c)], single: true };
  }

  const w = 592;
  const m = b.items.map((it) => wrap(it.body ?? '', 56, 3));
  const h = Math.max(110, 78 + Math.max(...m.map((l) => l.length), 0) * 24 + 26);
  const svgs = b.items.map((it, i) => {
    const col = pick(it.color, accent(c, i));
    const out = [shell(w, h, col, c), marker(kind, i, 28, 66, col, c)];
    out.push(text(96, 58, wrap(it.title, Math.floor(460 / (22 * s.headFactor)), 1)[0] ?? '', { size: 22, fill: p.text, family: s.head, weight: s.headWeight, spacing: tight }));
    m[i].forEach((line, k) => out.push(text(96, 88 + k * 24, line, { size: 15.5, fill: p.muted, family: s.body })));
    return doc(w, h, [it.title, it.body].filter(Boolean).join(': '), out.join(''), c);
  });
  return { svgs, single: false };
}

// ------------------------------------------------------------------ toolbox

const TECH: Record<string, string> = {
  'c#': '#A179DC', '.net': '#7C5CFF', typescript: '#3178C6', javascript: '#F7DF1E', python: '#FFD43B', go: '#00ADD8',
  rust: '#DEA584', java: '#E76F00', kotlin: '#A97BFF', swift: '#F05138', ruby: '#CC342D', php: '#8892BF', 'c++': '#659AD2',
  azure: '#0078D4', aws: '#FF9900', gcp: '#4285F4', kubernetes: '#5B8DEF', docker: '#2496ED', linux: '#FCC624', git: '#F05032',
  terraform: '#844FBA', 'node.js': '#5FA04E', deno: '#70FFAF', bun: '#FBF0DF', react: '#61DAFB', vue: '#42B883', svelte: '#FF3E00',
  angular: '#DD0031', 'next.js': '#C8C8C8', fastapi: '#00B8A3', django: '#44B78B', graphql: '#E10098', postgresql: '#6C8CFF',
  mysql: '#4479A1', mongodb: '#47A248', redis: '#FF4438', sqlite: '#7FB5E5', kafka: '#C8C8C8', figma: '#F24E1E',
  tailwind: '#38BDF8', 'github actions': '#2088FF', pytorch: '#EE4C2C', tensorflow: '#FF6F00',
};

export function toolbox(b: ToolboxBlock, c: Ctx): Svg {
  const { p, s } = c;
  const left = 250;
  const right = W - 32;
  const family = s.head === MONO ? MONO : s.body;
  const out: string[] = [];
  let y = 30;
  let n = 0;
  b.rows.forEach((row, ri) => {
    if (ri) out.push(`<rect x="32" y="${y - 10}" width="${W - 64}" height="1" fill="${p.border}"/>`);
    out.push(text(32, y + 27, label(row.label, c).slice(0, 22), { size: s.upper ? 13 : 15, fill: p.muted, family, weight: 700, spacing: s.upper ? 2.4 : 0.2 }));
    let x = left;
    row.items.forEach((item) => {
      const col = pick(item.color, TECH[item.name.toLowerCase()] ?? accent(c, n));
      const spec = item.icon === 'none' ? undefined : item.icon || (b.icons === 'auto' ? brandIcon(item.name) : undefined);
      const glyph = drawIcon(spec, x + 14, y + 11, 20, col, c);
      const pw = tw(item.name, 16, 0.6) + (glyph ? 62 : 54);
      if (x + pw > right && x > left) {
        x = left;
        y += 52;
      }
      out.push(`<rect x="${r(x)}" y="${y}" width="${r(pw)}" height="42" rx="${Math.min(s.radius + 6, 21)}" fill="${col}" fill-opacity="0.10" stroke="${col}" stroke-opacity="0.55" stroke-width="1.5"/>`);
      // Recompute at the final position: the pill may have wrapped to a new line.
      out.push(glyph ? drawIcon(spec, x + 14, y + 11, 20, col, c) : `<circle cx="${r(x + 22)}" cy="${y + 21}" r="6" fill="${col}"/>`);
      out.push(text(x + (glyph ? 44 : 38), y + 27, item.name, { size: 16, fill: p.text, family, weight: 600 }));
      x += pw + 14;
      n++;
    });
    y += 62;
  });
  const h = y + 8;
  const fill = s.card === 'outline' || s.card === 'flat' ? p.background : p.surface;
  const frame = `<rect x="0.75" y="0.75" width="${W - 1.5}" height="${h - 1.5}" rx="${s.radius}" fill="${fill}" stroke="${p.border}" stroke-width="1.5"${s.card === 'leftbar' ? ' stroke-dasharray="6 5"' : ''}/>`;
  const alt = b.rows.map((row) => `${row.label}: ${row.items.map((it) => it.name).join(', ')}`).join('. ');
  return doc(W, h, alt, frame + out.join(''), c);
}

// ------------------------------------------------------------------ table

export function table(b: TableBlock, c: Ctx): Svg {
  const { p, s } = c;
  const n = Math.max(1, b.columns.length);
  const colW = W / n;
  const chars = Math.max(6, Math.floor((colW - 48) / (16 * 0.56)));
  const family = s.head === MONO ? MONO : s.body;
  const out: string[] = [];
  const headH = 56;
  b.columns.forEach((col, i) => {
    out.push(text(24 + i * colW, 35, label(col, c).slice(0, chars + 4), { size: s.upper ? 13 : 15, fill: p.primary, family, weight: 800, spacing: s.upper ? 2.2 : 0.3 }));
  });
  let y = headH;
  b.rows.forEach((row, ri) => {
    const cells = b.columns.map((_, i) => wrap(row[i] ?? '', chars, 3));
    const h = 28 + Math.max(1, ...cells.map((l) => l.length)) * 24;
    if (ri % 2 === 1) out.push(`<rect x="0" y="${y}" width="${W}" height="${h}" fill="${p.text}" fill-opacity="0.03"/>`);
    out.push(`<rect x="0" y="${y}" width="${W}" height="1" fill="${p.border}"/>`);
    cells.forEach((lines, i) =>
      lines.forEach((line, k) =>
        out.push(text(24 + i * colW, y + 34 + k * 24, line, { size: 16, fill: i === 0 ? p.text : p.muted, family: s.body, weight: i === 0 ? 600 : 400 })),
      ),
    );
    y += h;
  });
  const h = y + 4;
  const fill = s.card === 'outline' || s.card === 'flat' ? p.background : p.surface;
  const frame =
    `<clipPath id="t"><rect x="0.75" y="0.75" width="${W - 1.5}" height="${h - 1.5}" rx="${s.radius}"/></clipPath>` +
    `<rect x="0.75" y="0.75" width="${W - 1.5}" height="${h - 1.5}" rx="${s.radius}" fill="${fill}"/>` +
    `<g clip-path="url(#t)"><rect width="${W}" height="${headH}" fill="${p.primary}" fill-opacity="0.10"/>${out.join('')}</g>` +
    `<rect x="0.75" y="0.75" width="${W - 1.5}" height="${h - 1.5}" rx="${s.radius}" fill="none" stroke="${p.border}" stroke-width="1.5"${s.card === 'leftbar' ? ' stroke-dasharray="6 5"' : ''}/>`;
  const alt = `Table. ${b.columns.join(', ')}. ` + b.rows.map((row) => row.join(', ')).join('. ');
  return doc(W, h, alt.slice(0, 600), frame, c);
}

// ------------------------------------------------------------------ divider

export function divider(b: DividerBlock, c: Ctx): Svg {
  const { p } = c;
  const style = b.style ?? 'gradient';
  const body =
    style === 'line'
      ? `<rect x="0" y="13" width="${W}" height="2" rx="1" fill="${p.muted}" fill-opacity="0.45"/>`
      : style === 'dots'
        ? [p.primary, p.accent1, p.accent2].map((col, i) => `<circle cx="${W / 2 - 28 + i * 28}" cy="14" r="5" fill="${col}"/>`).join('')
        : `<rect x="0" y="12" width="${W}" height="4" rx="2" fill="url(#tri)"/>`;
  return doc(W, 28, 'Divider', body, c);
}

// ------------------------------------------------------------------ call to action

export function cta(b: CtaBlock, c: Ctx): Svg {
  const { p, s } = c;
  const style = s.cta;
  const centered = style === 'plain';
  const filled = style === 'filled' || style === 'gradient';
  const ink = style === 'filled' ? on(p.primary) : style === 'gradient' ? on(mix(p.primary, p.accent1, 0.5)) : p.text;
  const soft = filled ? ink : p.muted;
  const x = centered ? W / 2 : 72;
  const anchor = centered ? 'middle' : 'start';
  const out: string[] = [];
  let y = 60;
  if (b.eyebrow) {
    y += 18;
    out.push(text(x, y, b.eyebrow.toUpperCase(), { size: 14, fill: filled ? ink : p.primary, family: s.body, weight: 800, spacing: 3, anchor }));
    y += 8;
  }
  const hs = Math.min(50, fit(b.heading, 50, centered ? 1040 : 980, s.headFactor) < 40 ? 40 : 50);
  wrap(b.heading, Math.floor((centered ? 1040 : 980) / (hs * s.headFactor)), 3).forEach((line) => {
    y += hs * 1.14;
    out.push(text(x - (centered ? 0 : 2), y, line, { size: hs, fill: ink, family: s.head, weight: s.headWeight, spacing: s.head === MONO ? -2 : -1.5, anchor }));
  });
  wrap(b.body ?? '', 90, 2).forEach((line, i) => {
    y += i ? 30 : 42;
    out.push(text(x, y, line, { size: 21, fill: soft, family: s.body, weight: 500, opacity: filled ? 0.86 : 1, anchor }));
  });
  if (b.button) {
    const lab = label(b.button, c) + '  →';
    const bw = tw(lab, 14, 0.62, s.upper ? 2 : 0.4) + 64;
    y += 30;
    const bx = centered ? W / 2 - bw / 2 : 72;
    const bFill = filled ? ink : p.primary;
    const bInk = filled ? (contrast(p.primary, ink) >= 3 ? p.primary : on(ink)) : on(p.primary);
    out.push(`<rect x="${r(bx)}" y="${y}" width="${r(bw)}" height="52" rx="${Math.min(s.radius, 26)}" fill="${bFill}"/>`);
    out.push(text(bx + bw / 2, y + 32.5, lab, { size: 14, fill: bInk, family: s.body, weight: 700, spacing: s.upper ? 2 : 0.4, anchor: 'middle' }));
    if (b.note) {
      if (centered) {
        out.push(text(W / 2, y + 86, b.note, { size: 15.5, fill: soft, family: s.body, anchor: 'middle' }));
        y += 34;
      } else {
        out.push(text(bx + bw + 24, y + 32, b.note, { size: 15.5, fill: soft, family: s.body, weight: 600, opacity: filled ? 0.86 : 1 }));
      }
    }
    y += 52;
  } else if (b.note) {
    y += 36;
    out.push(text(x, y, b.note, { size: 15.5, fill: soft, family: s.body, anchor }));
  }
  const h = y + 56;
  const rx = s.radius + 6;
  let bg: string;
  if (style === 'filled') {
    bg =
      `<defs><pattern id="dots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="${ink}" fill-opacity="0.16"/></pattern></defs>` +
      `<clipPath id="f"><rect width="${W}" height="${h}" rx="${rx}"/></clipPath><g clip-path="url(#f)">` +
      `<rect width="${W}" height="${h}" fill="${p.primary}"/><rect width="${W}" height="${h}" fill="url(#dots)"/>` +
      `<circle cx="1120" cy="20" r="210" fill="${p.accent1}" fill-opacity="0.35"/><circle cx="1210" cy="${h - 10}" r="170" fill="${p.accent2}" fill-opacity="0.45"/></g>`;
  } else if (style === 'gradient') {
    bg =
      `<clipPath id="f"><rect width="${W}" height="${h}" rx="${rx}"/></clipPath><g clip-path="url(#f)">` +
      `<rect width="${W}" height="${h}" fill="url(#diag)"/>` +
      `<circle cx="1100" cy="10" r="200" fill="#FFFFFF" fill-opacity="0.14"/><circle cx="1200" cy="${h}" r="160" fill="#FFFFFF" fill-opacity="0.12"/></g>`;
  } else if (style === 'outlined') {
    bg =
      `<clipPath id="f"><rect width="${W}" height="${h}" rx="${rx}"/></clipPath>` +
      `<rect x="1" y="1" width="${W - 2}" height="${h - 2}" rx="${rx}" fill="${p.surface}" stroke="${p.primary}" stroke-width="2"${s.card === 'leftbar' ? ' stroke-dasharray="8 6"' : ''}/>` +
      `<g clip-path="url(#f)"><circle cx="1140" cy="${h / 2}" r="150" fill="${p.primary}" fill-opacity="0.08"/><circle cx="1140" cy="${h / 2}" r="90" fill="${p.accent1}" fill-opacity="0.10"/></g>`;
  } else {
    bg =
      `<rect width="${W}" height="${h}" rx="${rx}" fill="${p.background}"/>` +
      `<rect x="0.75" y="0.75" width="${W - 1.5}" height="${h - 1.5}" rx="${rx}" fill="none" stroke="${p.border}" stroke-width="1.5"/>` +
      `<rect x="${W / 2 - 32}" y="34" width="64" height="3" rx="1.5" fill="${p.primary}"/>`;
  }
  return doc(W, h, [b.heading, b.body, b.button].filter(Boolean).join('. '), bg + out.join(''), c);
}

export type { StatsBlock };
