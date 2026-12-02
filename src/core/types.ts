/**
 * The profile document. Everything the generator needs lives in this one
 * JSON-serialisable object, so people, scripts and AI agents can all write it.
 * Keep it in sync with public/profile.schema.json.
 */

export const ROLES = ['background', 'surface', 'border', 'text', 'muted', 'primary', 'accent1', 'accent2'] as const;
export type Role = (typeof ROLES)[number];
export type Palette = Record<Role, string>;

export const TEMPLATE_IDS = ['executive', 'developer', 'creator', 'maintainer', 'minimal'] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export const ICONS = ['none', 'spark', 'cloud', 'chart', 'book', 'code', 'rocket', 'video', 'heart', 'star', 'users', 'terminal', 'pen'] as const;
export type IconId = (typeof ICONS)[number];

/**
 * An icon reference:
 *  - "si:docker"     a brand icon from Simple Icons
 *  - "ms:database"   a Google Material Symbols icon
 *  - "https://…"     any image or SVG file
 * Cards also accept the built-in names in ICONS.
 */
export type IconSpec = string;

export interface LinkItem {
  label: string;
  url: string;
  primary?: boolean;
  icon?: IconSpec;
}

export interface StatItem {
  value: string;
  label: string;
  /** Optional colour for this number; defaults to the palette accents in turn. */
  color?: string;
}

export interface CardItem {
  icon?: IconId | IconSpec;
  eyebrow?: string;
  title: string;
  body?: string;
  tags?: string[];
  cta?: string;
  url?: string;
  /** Cover image: an embedded data:image URI, or an https URL (resolved by the CLI). */
  image?: string;
  /** Optional accent colour for this card. */
  color?: string;
}

export interface ListItem {
  title: string;
  body?: string;
  color?: string;
}

export interface ToolItem {
  name: string;
  /** Overrides the automatic icon; "none" hides it. */
  icon?: IconSpec;
  color?: string;
}

export interface ToolboxRow {
  label: string;
  items: ToolItem[];
}

interface Base {
  id: string;
  /** Optional section heading rendered above the block. */
  title?: string;
  /** Palette roles overridden for this block only. */
  colors?: Partial<Palette>;
}

export interface BannerBlock extends Base {
  type: 'banner';
  eyebrow?: string;
  name: string;
  headline?: string;
  /** A word or phrase inside `headline` to paint in the primary colour. */
  highlight?: string;
  subtitle?: string;
  tags?: string[];
  url?: string;
  /** Photo, logo or illustration: an embedded data:image URI, or an https URL (resolved by the CLI). */
  image?: string;
  /** side: replaces the decoration. background: fills the banner behind the text. */
  imagePlacement?: 'side' | 'background';
}
export interface ButtonsBlock extends Base {
  type: 'buttons';
  items: LinkItem[];
}
export interface TextBlock extends Base {
  type: 'text';
  markdown: string;
}
export interface StatsBlock extends Base {
  type: 'stats';
  items: StatItem[];
}
export interface CardsBlock extends Base {
  type: 'cards';
  columns: 2 | 3;
  items: CardItem[];
}
export interface ListBlock extends Base {
  type: 'list';
  /** tiles: two columns of cards. rows: one compact panel. timeline: a vertical line with steps. */
  layout?: 'tiles' | 'rows' | 'timeline';
  marker?: 'number' | 'check' | 'dot' | 'arrow';
  items: ListItem[];
}
export interface ToolboxBlock extends Base {
  type: 'toolbox';
  /** auto: look up a brand icon for each item by its name. */
  icons?: 'none' | 'auto';
  rows: ToolboxRow[];
}
export interface TableBlock extends Base {
  type: 'table';
  columns: string[];
  rows: string[][];
  /** image: drawn in your palette. markdown: a native GitHub table with selectable text. */
  style?: 'image' | 'markdown';
}
/** A standalone section heading, drawn in the template's heading style. */
export interface HeadingBlock extends Base {
  type: 'heading';
  text: string;
}
export interface DividerBlock extends Base {
  type: 'divider';
  style?: 'line' | 'gradient' | 'dots' | 'space';
}
export interface CtaBlock extends Base {
  type: 'cta';
  eyebrow?: string;
  heading: string;
  body?: string;
  button?: string;
  note?: string;
  url?: string;
}
export interface FooterBlock extends Base {
  type: 'footer';
  markdown: string;
}
/** A plain README image loaded from a URL (photo, GIF, badge, chart). */
export interface ImageBlock extends Base {
  type: 'image';
  url: string;
  alt?: string;
  width?: 25 | 50 | 75 | 100;
  link?: string;
}

export type Block =
  | BannerBlock
  | ButtonsBlock
  | TextBlock
  | StatsBlock
  | CardsBlock
  | ListBlock
  | ToolboxBlock
  | TableBlock
  | HeadingBlock
  | DividerBlock
  | CtaBlock
  | ImageBlock
  | FooterBlock;

export type BlockType = Block['type'];
export const BLOCK_TYPES: BlockType[] = ['banner', 'buttons', 'text', 'stats', 'cards', 'list', 'toolbox', 'table', 'image', 'heading', 'divider', 'cta', 'footer'];

export interface Profile {
  version: 1;
  template: TemplateId;
  palette: Palette;
  blocks: Block[];
}

/** One row of the generated README, shared by the markdown writer and the live preview. */
export type Row =
  | {
      kind: 'images';
      /** `src` is set for external images; otherwise `file` names an entry in assets. */
      items: { file: string; src?: string; alt: string; href?: string; width?: string; height?: number }[];
    }
  | { kind: 'markdown'; text: string; small?: boolean; center?: boolean }
  | { kind: 'spacer' };

export interface RenderResult {
  readme: string;
  /** file name (inside assets/) -> SVG source */
  assets: Record<string, string>;
  rows: Row[];
}
