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

export interface LinkItem {
  label: string;
  url: string;
  primary?: boolean;
}

export interface StatItem {
  value: string;
  label: string;
}

export interface CardItem {
  icon?: IconId;
  eyebrow?: string;
  title: string;
  body?: string;
  tags?: string[];
  cta?: string;
  url?: string;
}

export interface ListItem {
  title: string;
  body?: string;
}

export interface ToolboxRow {
  label: string;
  items: string[];
}

interface Base {
  id: string;
  /** Optional section heading rendered above the block. */
  title?: string;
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
  items: ListItem[];
}
export interface ToolboxBlock extends Base {
  type: 'toolbox';
  rows: ToolboxRow[];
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

export type Block =
  | BannerBlock
  | ButtonsBlock
  | TextBlock
  | StatsBlock
  | CardsBlock
  | ListBlock
  | ToolboxBlock
  | CtaBlock
  | FooterBlock;

export type BlockType = Block['type'];
export const BLOCK_TYPES: BlockType[] = ['banner', 'buttons', 'text', 'stats', 'cards', 'list', 'toolbox', 'cta', 'footer'];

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
      items: { file: string; alt: string; href?: string; width?: string; height?: number }[];
    }
  | { kind: 'markdown'; text: string; small?: boolean; center?: boolean }
  | { kind: 'spacer' };

export interface RenderResult {
  readme: string;
  /** file name (inside assets/) -> SVG source */
  assets: Record<string, string>;
  rows: Row[];
}
