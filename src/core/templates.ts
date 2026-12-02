import { PRESETS } from './color';
import type { Block, BlockType, Palette, Profile, TemplateId } from './types';

let seq = 0;
export const uid = () => `b${Date.now().toString(36)}${(seq++).toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

const tools = (...names: string[]) => names.map((name) => ({ name }));

const preset = (name: string): Palette => ({ ...PRESETS.find((x) => x.name === name)!.palette });

/** Block content without ids; ids are assigned when a sample is instantiated. */
type Draft = Block extends infer B ? (B extends Block ? Omit<B, 'id'> : never) : never;

export interface Template {
  id: TemplateId;
  name: string;
  audience: string;
  description: string;
  palette: Palette;
  blocks: Draft[];
}

export const TEMPLATES: Template[] = [
  {
    id: 'executive',
    name: 'Executive',
    audience: 'Consultants, architects, engineering leaders',
    description: 'Bold banner, proof in numbers, service pillars and a strong call to action.',
    palette: preset('Electric lime'),
    blocks: [
      {
        type: 'banner',
        eyebrow: 'Cloud & AI advisory',
        name: 'Morgan Reyes',
        headline: 'Engineering scalable platforms for teams that ship.',
        highlight: 'scalable',
        subtitle: 'Principal Cloud Architect · Founder at Northwind Labs',
        tags: ['Speaker', 'Author', 'Mentor'],
        url: 'https://example.com',
      },
      {
        type: 'buttons',
        items: [
          { label: 'Book a call', url: 'https://example.com/call', primary: true },
          { label: 'Website', url: 'https://example.com' },
          { label: 'LinkedIn', url: 'https://www.linkedin.com/' },
          { label: 'YouTube', url: 'https://www.youtube.com/' },
        ],
      },
      {
        type: 'text',
        markdown:
          'I help companies modernize legacy systems, keep cloud costs under control and bring AI into the way their teams deliver software.\n\nBased in Lisbon, working with teams across Europe and the Americas.',
      },
      {
        type: 'stats',
        items: [
          { value: '15+', label: 'Years experience' },
          { value: '40', label: 'Platforms shipped' },
          { value: '6×', label: 'Conference keynotes' },
          { value: '500+', label: 'Engineers mentored' },
        ],
      },
      {
        type: 'cards',
        title: 'What I do',
        columns: 3,
        items: [
          { icon: 'spark', eyebrow: '01', title: 'AI Strategy', body: 'From legacy refactoring with LLMs to GenAI in production workflows, done responsibly.', tags: ['GenAI', 'Agents'], cta: 'Explore', url: 'https://example.com/ai' },
          { icon: 'cloud', eyebrow: '02', title: 'Cloud Native', body: 'High-scale architecture, Kubernetes optimization and FinOps that keeps the bill honest.', tags: ['Kubernetes', 'FinOps'], cta: 'Explore', url: 'https://example.com/cloud' },
          { icon: 'chart', eyebrow: '03', title: 'Executive Advisory', body: 'Architecture reviews and mentorship for engineering leaders before the expensive mistakes.', tags: ['Reviews', 'Mentoring'], cta: 'Explore', url: 'https://example.com/advisory' },
        ],
      },
      {
        type: 'list',
        title: 'Current focus',
        items: [
          { title: 'Spec-driven development', body: 'Making specifications the source of truth for AI-assisted delivery.' },
          { title: 'Platform engineering', body: 'Golden paths that product teams choose to use.' },
          { title: 'Agentic workflows', body: 'Agents as members of a delivery team, with guardrails.' },
          { title: 'Cost-aware architecture', body: 'Designing with the invoice in mind from day one.' },
        ],
      },
      {
        type: 'toolbox',
        title: 'Toolbox',
        rows: [
          { label: 'Languages', items: tools('C#', 'TypeScript', 'Python', 'Go') },
          { label: 'Cloud & platform', items: tools('Azure', 'Kubernetes', 'Docker', 'Terraform') },
          { label: 'Data', items: tools('PostgreSQL', 'Redis', 'Kafka') },
        ],
      },
      {
        type: 'cta',
        eyebrow: "Let's work together",
        heading: 'Ready to modernize your architecture?',
        body: "Let's talk about how to take your systems to the next level.",
        button: 'Schedule a call',
        note: '30-minute session · No commitment',
        url: 'https://example.com/call',
      },
      { type: 'footer', markdown: '© 2026 Morgan Reyes · [example.com](https://example.com)' },
    ],
  },
  {
    id: 'developer',
    name: 'Developer',
    audience: 'Software engineers',
    description: 'Terminal-flavoured: monospace headings, project cards, stack and what you are hacking on.',
    palette: preset('Terminal green'),
    blocks: [
      {
        type: 'banner',
        name: 'Sam Okafor',
        headline: 'Backend engineer building fast, boring, reliable systems.',
        highlight: 'reliable',
        subtitle: 'Staff Engineer at Lumen Pay · Lagos → Berlin',
        tags: ['distributed-systems', 'rust', 'postgres', 'oss'],
      },
      {
        type: 'buttons',
        items: [
          { label: 'blog', url: 'https://example.com/blog', primary: true, icon: 'ms:rss_feed' },
          { label: 'mastodon', url: 'https://example.com', icon: 'si:mastodon' },
          { label: 'linkedin', url: 'https://www.linkedin.com/', icon: 'si:linkedin' },
          { label: 'email', url: 'mailto:sam@example.com', icon: 'ms:mail' },
        ],
      },
      {
        type: 'text',
        markdown:
          "I work on payment infrastructure: ledgers, queues and the unglamorous plumbing that has to be right. I write about what breaks in production and how we fixed it.",
      },
      {
        type: 'stats',
        items: [
          { value: '9', label: 'years shipping' },
          { value: '2.1k', label: 'stars earned' },
          { value: '38', label: 'blog posts' },
        ],
      },
      {
        type: 'cards',
        title: 'Projects',
        columns: 2,
        items: [
          { icon: 'terminal', eyebrow: 'Rust', title: 'ledgerd', body: 'Double-entry ledger service with deterministic replay and a tiny footprint.', tags: ['rust', 'postgres'], cta: 'view repo', url: 'https://github.com/' },
          { icon: 'code', eyebrow: 'Go', title: 'queuecheck', body: 'CLI that finds stuck consumers and poison messages before your pager does.', tags: ['go', 'kafka'], cta: 'view repo', url: 'https://github.com/' },
          { icon: 'rocket', eyebrow: 'TypeScript', title: 'pg-migrate-lite', body: 'Zero-dependency Postgres migrations with advisory locks and dry runs.', tags: ['typescript', 'postgres'], cta: 'view repo', url: 'https://github.com/' },
          { icon: 'book', eyebrow: 'Writing', title: 'Notes on idempotency', body: 'A series on making retries safe across services, queues and humans.', tags: ['blog', 'series'], cta: 'read', url: 'https://example.com/blog' },
        ],
      },
      {
        type: 'list',
        title: 'Now',
        layout: 'rows',
        marker: 'arrow',
        items: [
          { title: 'Learning', body: 'Formal methods with TLA+ for the parts that must not fail.' },
          { title: 'Building', body: 'A simulator for testing ledger invariants under partitions.' },
        ],
      },
      {
        type: 'toolbox',
        title: 'Stack',
        icons: 'auto',
        rows: [
          { label: 'languages', items: tools('Rust', 'Go', 'TypeScript', 'Python') },
          { label: 'data', items: tools('PostgreSQL', 'Kafka', 'Redis', 'SQLite') },
          { label: 'infra', items: tools('Kubernetes', 'Terraform', 'AWS', 'GitHub Actions') },
        ],
      },
      {
        type: 'cta',
        eyebrow: 'Get in touch',
        heading: 'Have a hard backend problem?',
        body: 'I enjoy talking about ledgers, queues and failure modes.',
        button: 'say hello',
        url: 'mailto:sam@example.com',
      },
    ],
  },
  {
    id: 'creator',
    name: 'Creator',
    audience: 'Developer advocates, educators, content creators',
    description: 'Colourful gradients, audience numbers and your latest videos, posts and series.',
    palette: preset('Sunset'),
    blocks: [
      {
        type: 'banner',
        eyebrow: 'New video every Thursday',
        name: 'Lena Park',
        headline: 'I make frontend engineering easier to learn.',
        highlight: 'easier',
        subtitle: 'Developer Advocate · Educator · Host of the Render Loop podcast',
        tags: ['React', 'CSS', 'Web performance', 'Accessibility'],
        url: 'https://www.youtube.com/',
      },
      {
        type: 'buttons',
        items: [
          { label: 'Subscribe', url: 'https://www.youtube.com/', primary: true, icon: 'si:youtube' },
          { label: 'Newsletter', url: 'https://example.com/newsletter', icon: 'ms:mail' },
          { label: 'Podcast', url: 'https://example.com/podcast', icon: 'ms:podcasts' },
          { label: 'Bluesky', url: 'https://bsky.app/', icon: 'si:bluesky' },
        ],
      },
      {
        type: 'text',
        markdown:
          "Hi, I'm Lena. I turn confusing frontend topics into short videos, deep-dive articles and workshops. Everything I publish comes with a $\\color{#FB7185}{\\textsf{repo you can clone and break}}$.",
      },
      {
        type: 'stats',
        items: [
          { value: '120k', label: 'Subscribers' },
          { value: '210', label: 'Videos' },
          { value: '34', label: 'Conference talks' },
          { value: '18k', label: 'Newsletter readers' },
        ],
      },
      {
        type: 'cards',
        title: 'Latest',
        columns: 3,
        items: [
          { icon: 'video', eyebrow: 'Video', title: 'CSS layout in 2026', body: 'Subgrid, container queries and anchor positioning, with real examples.', tags: ['CSS', '18 min'], cta: 'Watch', url: 'https://www.youtube.com/' },
          { icon: 'pen', eyebrow: 'Article', title: 'Rendering, explained', body: 'What actually happens between setState and pixels on the screen.', tags: ['React', 'Deep dive'], cta: 'Read', url: 'https://example.com/blog' },
          { icon: 'users', eyebrow: 'Workshop', title: 'Accessible by default', body: 'A hands-on day for teams who want accessibility in their workflow.', tags: ['A11y', 'Live'], cta: 'Join', url: 'https://example.com/workshops' },
        ],
      },
      {
        type: 'list',
        title: 'What I talk about',
        items: [
          { title: 'Modern CSS', body: 'Layout, typography and the features that replace your utilities.' },
          { title: 'React internals', body: 'Mental models that survive the next major version.' },
          { title: 'Web performance', body: 'Measuring what users feel and fixing the slow parts.' },
          { title: 'Teaching', body: 'How to explain hard things without dumbing them down.' },
        ],
      },
      {
        type: 'cta',
        eyebrow: 'Collaborate',
        heading: "Let's make something people learn from.",
        body: 'Sponsorships, workshops and conference talks.',
        button: 'Work with me',
        note: 'Replies within two days',
        url: 'https://example.com/contact',
      },
      { type: 'footer', markdown: 'Made with care by Lena Park · [YouTube](https://www.youtube.com/) · [Newsletter](https://example.com/newsletter)' },
    ],
  },
  {
    id: 'maintainer',
    name: 'Maintainer',
    audience: 'Open source maintainers',
    description: 'Clean outlines: the projects you maintain, how to contribute and how to sponsor.',
    palette: preset('Clean blue'),
    blocks: [
      {
        type: 'banner',
        eyebrow: 'Open source maintainer',
        name: 'Noor Haddad',
        headline: 'Building developer tools in the open.',
        highlight: 'in the open',
        subtitle: 'Maintainer of formkit-lite and tinyroute. Funded by sponsors.',
        tags: ['formkit-lite', 'tinyroute', 'docs-starter', 'eslint-plugin-clear'],
      },
      {
        type: 'buttons',
        items: [
          { label: 'Sponsor', url: 'https://github.com/sponsors', primary: true },
          { label: 'Docs', url: 'https://example.com/docs' },
          { label: 'Discord', url: 'https://discord.com/' },
          { label: 'Roadmap', url: 'https://example.com/roadmap' },
        ],
      },
      {
        type: 'text',
        markdown:
          'I maintain a handful of small, well-documented libraries. I care about stable APIs, readable changelogs and making first contributions painless.',
      },
      {
        type: 'stats',
        items: [
          { value: '14k', label: 'GitHub stars' },
          { value: '3.2M', label: 'Monthly downloads' },
          { value: '280', label: 'Contributors' },
          { value: '97%', label: 'Issues answered' },
        ],
      },
      {
        type: 'cards',
        title: 'Projects I maintain',
        columns: 2,
        items: [
          { icon: 'star', eyebrow: 'v4.2', title: 'formkit-lite', body: 'Headless form state for any framework. 2 kB, fully typed, no dependencies.', tags: ['TypeScript', 'Forms'], cta: 'Repository', url: 'https://github.com/' },
          { icon: 'code', eyebrow: 'v2.0', title: 'tinyroute', body: 'A router that fits in one file and still handles nested layouts and data loading.', tags: ['Router', 'ESM'], cta: 'Repository', url: 'https://github.com/' },
          { icon: 'book', eyebrow: 'Template', title: 'docs-starter', body: 'A documentation template with search, versioning and dark mode out of the box.', tags: ['Docs', 'Template'], cta: 'Repository', url: 'https://github.com/' },
          { icon: 'pen', eyebrow: 'Plugin', title: 'eslint-plugin-clear', body: 'Lint rules that favour readable code over clever code.', tags: ['ESLint', 'DX'], cta: 'Repository', url: 'https://github.com/' },
        ],
      },
      {
        type: 'list',
        title: 'How to contribute',
        layout: 'timeline',
        items: [
          { title: 'Start with a good first issue', body: 'Each repo keeps a short, curated list with context and pointers.' },
          { title: 'Open a discussion first', body: 'For new features, agree on the API before writing the code.' },
          { title: 'Small pull requests', body: 'One change per PR, with a test and a changelog line.' },
          { title: 'Be kind', body: 'Reviews are about the code. Everyone here is a volunteer.' },
        ],
      },
      {
        type: 'toolbox',
        title: 'Built with',
        rows: [
          { label: 'Languages', items: tools('TypeScript', 'JavaScript', 'Rust') },
          { label: 'Tooling', items: tools('Node.js', 'Deno', 'GitHub Actions') },
        ],
      },
      {
        type: 'cta',
        eyebrow: 'Sustain the work',
        heading: 'Sponsorship keeps these projects maintained.',
        body: 'Every tier gets a mention in the release notes.',
        button: 'Become a sponsor',
        note: 'Monthly or one-time',
        url: 'https://github.com/sponsors',
      },
      { type: 'footer', markdown: 'MIT licensed · [Code of conduct](https://example.com/coc) · [Security policy](https://example.com/security)' },
    ],
  },
  {
    id: 'minimal',
    name: 'Minimal',
    audience: 'Anyone who wants one calm screen',
    description: 'Serif headline, hairlines and whitespace. Says who you are and where to find you.',
    palette: preset('Paper'),
    blocks: [
      {
        type: 'banner',
        eyebrow: 'Design engineer',
        name: 'Elio Marchetti',
        headline: 'I design and build quiet, careful interfaces.',
        highlight: 'careful',
        subtitle: 'Currently at Studio Fathom, Milan',
        tags: ['Interfaces', 'Typography', 'Prototyping'],
      },
      {
        type: 'buttons',
        items: [
          { label: 'Portfolio', url: 'https://example.com', primary: true },
          { label: 'Read.cv', url: 'https://example.com/cv' },
          { label: 'Email', url: 'mailto:elio@example.com' },
        ],
      },
      {
        type: 'cards',
        title: 'Selected work',
        columns: 3,
        items: [
          { eyebrow: '2026', title: 'Atlas reader', body: 'A reading app with typography that adapts to distance and light.', cta: 'Case study', url: 'https://example.com/atlas' },
          { eyebrow: '2025', title: 'Fathom design system', body: 'Tokens, components and guidelines used across eleven products.', cta: 'Case study', url: 'https://example.com/system' },
          { eyebrow: '2024', title: 'Type scale tool', body: 'An open source tool for building harmonious type scales.', cta: 'Repository', url: 'https://github.com/' },
        ],
      },
      {
        type: 'cta',
        heading: 'Open to select collaborations.',
        body: 'Product design, design systems and prototyping.',
        button: 'Get in touch',
        url: 'mailto:elio@example.com',
      },
      { type: 'footer', markdown: 'Elio Marchetti · Milan · [example.com](https://example.com)' },
    ],
  },
];

export const getTemplate = (id: TemplateId): Template => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];

export function sampleProfile(id: TemplateId): Profile {
  const t = getTemplate(id);
  return {
    version: 1,
    template: t.id,
    palette: { ...t.palette },
    blocks: JSON.parse(JSON.stringify(t.blocks)).map((b: Draft) => ({ ...b, id: uid() })) as Block[],
  };
}

/** A fresh block of the given type with placeholder content. */
export function newBlock(type: BlockType): Block {
  const id = uid();
  switch (type) {
    case 'banner':
      return { id, type, eyebrow: 'Hello', name: 'Your Name', headline: 'What you do, in one line.', highlight: 'one line', subtitle: 'Role · Company', tags: ['Tag one', 'Tag two'] };
    case 'buttons':
      return { id, type, items: [{ label: 'Website', url: 'https://example.com', primary: true }, { label: 'LinkedIn', url: 'https://www.linkedin.com/' }] };
    case 'text':
      return { id, type, markdown: 'A short paragraph about you. **Bold**, *italic* and [links](https://example.com) work here.' };
    case 'stats':
      return { id, type, items: [{ value: '10+', label: 'Years experience' }, { value: '25', label: 'Projects' }, { value: '5k', label: 'Followers' }] };
    case 'cards':
      return { id, type, title: 'Highlights', columns: 3, items: [{ icon: 'spark', title: 'First card', body: 'One or two sentences.', tags: ['Tag'], cta: 'Learn more', url: 'https://example.com' }, { icon: 'code', title: 'Second card', body: 'One or two sentences.', tags: ['Tag'], cta: 'Learn more', url: 'https://example.com' }, { icon: 'rocket', title: 'Third card', body: 'One or two sentences.', tags: ['Tag'], cta: 'Learn more', url: 'https://example.com' }] };
    case 'list':
      return { id, type, title: 'Current focus', items: [{ title: 'First thing', body: 'A sentence about it.' }, { title: 'Second thing', body: 'A sentence about it.' }] };
    case 'toolbox':
      return { id, type, title: 'Toolbox', rows: [{ label: 'Languages', items: tools('TypeScript', 'Python') }, { label: 'Platform', items: tools('Docker', 'Kubernetes') }] };
    case 'table':
      return { id, type, title: 'Experience', columns: ['Role', 'Company', 'Years'], rows: [['Senior Engineer', 'Acme', '2022 to now'], ['Engineer', 'Globex', '2018 to 2022']], style: 'image' };
    case 'heading':
      return { id, type, text: 'New section' };
    case 'divider':
      return { id, type, style: 'gradient' };
    case 'image':
      return { id, type, url: 'https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png', alt: 'Describe the image', width: 25 };
    case 'cta':
      return { id, type, eyebrow: "Let's talk", heading: 'Want to work together?', body: 'Tell me what you are building.', button: 'Get in touch', url: 'https://example.com' };
    case 'footer':
      return { id, type, markdown: '© 2026 Your Name · [example.com](https://example.com)' };
  }
}
