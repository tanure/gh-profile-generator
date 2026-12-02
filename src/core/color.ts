import { ROLES, type Palette, type Role } from './types';

export const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

export const isHex = (s: unknown): s is string => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/** h in degrees, s and l in 0..100 */
export function hslToHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360;
  s = clamp(s, 0, 100) / 100;
  l = clamp(l, 0, 100) / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex(f(0) * 255, f(8) * 255, f(4) * 255);
}

export function hexToHsl(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l * 100];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s * 100, l * 100];
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1..21 */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/** Readable ink colour to place on top of `color`. */
export function on(color: string): string {
  return contrast(color, '#0A0A0B') >= contrast(color, '#FFFFFF') ? '#0A0A0B' : '#FFFFFF';
}

export const HARMONIES = ['analogous', 'complementary', 'triadic', 'split', 'monochrome'] as const;
export type Harmony = (typeof HARMONIES)[number];
export type Mode = 'dark' | 'light';

export interface GenerateOptions {
  mode: Mode;
  harmony: Harmony;
  /** Roles to keep as they are. */
  locked?: Partial<Record<Role, boolean>>;
  current?: Palette;
  /** Injectable for tests; defaults to Math.random. */
  random?: () => number;
}

/**
 * Coolors-style generator, but role-aware: instead of five loose swatches it
 * returns a background, surfaces, readable inks and three accents that keep
 * enough contrast to be usable in a README straight away.
 */
export function generatePalette(opts: GenerateOptions): Palette {
  const rnd = opts.random ?? Math.random;
  const dark = opts.mode === 'dark';
  const range = (a: number, b: number) => a + rnd() * (b - a);

  // A locked primary anchors the hue so the rest still harmonises with it.
  const lockedPrimary = opts.locked?.primary && opts.current ? opts.current.primary : undefined;
  const h = lockedPrimary ? hexToHsl(lockedPrimary)[0] : range(0, 360);

  const offsets: Record<Harmony, [number, number]> = {
    analogous: [32, -32],
    complementary: [180, 150],
    triadic: [120, 240],
    split: [150, 210],
    monochrome: [0, 0],
  };
  const [o1, o2] = offsets[opts.harmony];
  const sat = range(78, 98);
  const light = dark ? range(58, 68) : range(40, 48);
  const mono = opts.harmony === 'monochrome';

  const neutralHue = h + range(-12, 12);
  const neutralSat = dark ? range(5, 14) : range(14, 30);
  const base = dark ? range(4, 7) : range(97, 99);

  const fresh: Palette = {
    background: hslToHex(neutralHue, neutralSat, base),
    surface: hslToHex(neutralHue, neutralSat, dark ? base + 3 : base - 3),
    border: hslToHex(neutralHue, neutralSat, dark ? base + 10 : base - 12),
    text: hslToHex(neutralHue, dark ? 8 : 16, dark ? 96 : 9),
    muted: hslToHex(neutralHue, dark ? 6 : 8, dark ? 66 : 38),
    primary: hslToHex(h, sat, light),
    accent1: hslToHex(h + o1, mono ? sat * 0.7 : range(70, 92), mono ? light + (dark ? 14 : -12) : light + range(-4, 4)),
    accent2: hslToHex(h + o2, mono ? sat * 0.45 : range(70, 92), mono ? light - (dark ? 14 : -14) : light + range(-4, 6)),
  };

  const out = { ...fresh };
  if (opts.current && opts.locked) {
    for (const role of ROLES) if (opts.locked[role]) out[role] = opts.current[role];
  }
  return out;
}

/**
 * Accepts a coolors.co palette URL (or any string with dash-separated hex
 * codes) and assigns the colours to roles by lightness and saturation.
 */
export function paletteFromHexList(input: string): Palette | null {
  const match = input.match(/(?:[0-9a-f]{6}[-,\s]+)+[0-9a-f]{6}/i);
  if (!match) return null;
  const hexes = match[0]
    .split(/[-,\s]+/)
    .filter(Boolean)
    .map((h) => '#' + h.toUpperCase());
  if (hexes.length < 2) return null;

  const byLum = [...hexes].sort((a, b) => luminance(a) - luminance(b));
  const dark = luminance(byLum[0]) < 0.08;
  const background = dark ? byLum[0] : byLum[byLum.length - 1];
  const textCandidate = dark ? byLum[byLum.length - 1] : byLum[0];
  const text = contrast(textCandidate, background) >= 7 ? textCandidate : on(background) === '#FFFFFF' ? '#F4F4F5' : '#111114';

  const rest = hexes
    .filter((h) => h !== background && h !== text)
    .sort((a, b) => hexToHsl(b)[1] - hexToHsl(a)[1]);
  const primary = rest[0] ?? (dark ? '#D3FF33' : '#2563EB');
  const [ph, ps, pl] = hexToHsl(primary);
  const accent1 = rest[1] ?? hslToHex(ph + 150, ps, pl);
  const accent2 = rest[2] ?? hslToHex(ph + 210, ps, pl);

  return {
    background,
    surface: mix(background, text, 0.04),
    border: mix(background, text, 0.13),
    text,
    muted: mix(background, text, 0.62),
    primary,
    accent1,
    accent2,
  };
}

export interface ContrastCheck {
  label: string;
  ratio: number;
  min: number;
  ok: boolean;
}

export function checkPalette(p: Palette): ContrastCheck[] {
  const row = (label: string, a: string, b: string, min: number): ContrastCheck => {
    const ratio = contrast(a, b);
    return { label, ratio, min, ok: ratio >= min };
  };
  return [
    row('Text on background', p.text, p.background, 7),
    row('Text on surface', p.text, p.surface, 7),
    row('Muted text on surface', p.muted, p.surface, 4.5),
    row('Primary on background', p.primary, p.background, 3),
    row('Accent 1 on background', p.accent1, p.background, 3),
    row('Accent 2 on background', p.accent2, p.background, 3),
  ];
}

export const PRESETS: { name: string; palette: Palette }[] = [
  {
    name: 'Electric lime',
    palette: { background: '#0A0A0B', surface: '#0F0F10', border: '#1D1D20', text: '#F4F4F5', muted: '#A2A2A9', primary: '#D3FF33', accent1: '#0EA5E9', accent2: '#8B5CF6' },
  },
  {
    name: 'Midnight ocean',
    palette: { background: '#07111F', surface: '#0C1A2E', border: '#1B2E4A', text: '#EAF2FF', muted: '#93A7C4', primary: '#38BDF8', accent1: '#34D399', accent2: '#F472B6' },
  },
  {
    name: 'Sunset',
    palette: { background: '#140B12', surface: '#1D111A', border: '#35202F', text: '#FFF1F3', muted: '#C3A4B0', primary: '#FB7185', accent1: '#FBBF24', accent2: '#A78BFA' },
  },
  {
    name: 'Terminal green',
    palette: { background: '#060A07', surface: '#0B120D', border: '#1A2B1F', text: '#E6F5EA', muted: '#8FA897', primary: '#4ADE80', accent1: '#22D3EE', accent2: '#FACC15' },
  },
  {
    name: 'Paper',
    palette: { background: '#FBFAF7', surface: '#F3F1EA', border: '#DDD9CC', text: '#1A1814', muted: '#6B665B', primary: '#C2410C', accent1: '#0F766E', accent2: '#6D28D9' },
  },
  {
    name: 'Clean blue',
    palette: { background: '#FFFFFF', surface: '#F5F7FB', border: '#D8DFEC', text: '#0F172A', muted: '#55627A', primary: '#2563EB', accent1: '#0891B2', accent2: '#DB2777' },
  },
];
