import type { TemplateId } from './types';

export const SANS = "Geist, Inter, 'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif";
export const MONO = "'Geist Mono', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
export const SERIF = "Georgia, 'Iowan Old Style', 'Palatino Linotype', 'Times New Roman', serif";

/**
 * A template is a visual language: the same blocks and the same palette,
 * drawn with different typography, frames and section headers.
 */
export interface Style {
  head: string;
  headWeight: number;
  /** average glyph width / font size for `head`, used to fit text without a DOM */
  headFactor: number;
  body: string;
  radius: number;
  /** uppercase, letter-spaced labels */
  upper: boolean;
  header: 'numbered' | 'comment' | 'pill' | 'underline' | 'plain';
  card: 'topbar' | 'leftbar' | 'gradient' | 'outline' | 'flat';
  banner: 'glow' | 'terminal' | 'gradient' | 'split' | 'plain';
  cta: 'filled' | 'gradient' | 'outlined' | 'plain';
}

export const STYLES: Record<TemplateId, Style> = {
  executive: { head: SANS, headWeight: 800, headFactor: 0.56, body: SANS, radius: 14, upper: true, header: 'numbered', card: 'topbar', banner: 'glow', cta: 'filled' },
  developer: { head: MONO, headWeight: 700, headFactor: 0.61, body: SANS, radius: 8, upper: false, header: 'comment', card: 'leftbar', banner: 'terminal', cta: 'outlined' },
  creator: { head: SANS, headWeight: 800, headFactor: 0.56, body: SANS, radius: 24, upper: false, header: 'pill', card: 'gradient', banner: 'gradient', cta: 'gradient' },
  maintainer: { head: SANS, headWeight: 700, headFactor: 0.55, body: SANS, radius: 10, upper: false, header: 'underline', card: 'outline', banner: 'split', cta: 'outlined' },
  minimal: { head: SERIF, headWeight: 600, headFactor: 0.5, body: SANS, radius: 4, upper: true, header: 'plain', card: 'flat', banner: 'plain', cta: 'plain' },
};
