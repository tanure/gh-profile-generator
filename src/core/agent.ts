import { isHex } from './color';
import { getTemplate, uid } from './templates';
import { BLOCK_TYPES, ICONS, ROLES, TEMPLATE_IDS, type Block, type IconId, type Palette, type Profile, type TemplateId } from './types';
import { SITE_URL } from './render';

const str = (v: unknown, max: number): string | undefined => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const strs = (v: unknown, n: number, max: number): string[] =>
  arr(v)
    .map((x) => str(x, max))
    .filter((x): x is string => !!x)
    .slice(0, n);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

/**
 * Accepts anything (a hand-edited file, an agent's answer, an old export) and
 * returns a valid profile, dropping what it does not understand.
 * Throws only when there is nothing usable.
 */
export function normalizeProfile(input: unknown): Profile {
  const src = obj(input);
  if (!Array.isArray(src.blocks)) throw new Error('Not a profile: expected an object with a "blocks" array.');

  const template: TemplateId = TEMPLATE_IDS.includes(src.template as TemplateId) ? (src.template as TemplateId) : 'executive';
  const base = getTemplate(template).palette;
  const pal = obj(src.palette);
  const palette = Object.fromEntries(ROLES.map((role) => [role, isHex(pal[role]) ? (pal[role] as string).toUpperCase() : base[role]])) as Palette;

  const blocks: Block[] = [];
  for (const raw of src.blocks.slice(0, 40)) {
    const b = obj(raw);
    const id = str(b.id, 40) ?? uid();
    const title = str(b.title, 60);
    switch (b.type) {
      case 'banner':
        blocks.push({ id, type: 'banner', eyebrow: str(b.eyebrow, 40), name: str(b.name, 40) ?? 'Your Name', headline: str(b.headline, 110), highlight: str(b.highlight, 40), subtitle: str(b.subtitle, 110), tags: strs(b.tags, 6, 28), url: str(b.url, 300) });
        break;
      case 'buttons':
        blocks.push({ id, type: 'buttons', items: arr(b.items).slice(0, 8).map(obj).map((it) => ({ label: str(it.label, 28) ?? 'Link', url: str(it.url, 300) ?? '', primary: it.primary === true })) });
        break;
      case 'text':
        blocks.push({ id, type: 'text', title, markdown: str(b.markdown, 4000) ?? '' });
        break;
      case 'footer':
        blocks.push({ id, type: 'footer', markdown: str(b.markdown, 400) ?? '' });
        break;
      case 'stats':
        blocks.push({ id, type: 'stats', title, items: arr(b.items).slice(0, 6).map(obj).map((it) => ({ value: str(it.value, 10) ?? '', label: str(it.label, 30) ?? '' })) });
        break;
      case 'cards':
        blocks.push({
          id, type: 'cards', title, columns: b.columns === 2 ? 2 : 3,
          items: arr(b.items).slice(0, 9).map(obj).map((it) => ({
            icon: ICONS.includes(it.icon as IconId) ? (it.icon as IconId) : undefined,
            eyebrow: str(it.eyebrow, 24), title: str(it.title, 60) ?? 'Untitled', body: str(it.body, 240), tags: strs(it.tags, 4, 16), cta: str(it.cta, 24), url: str(it.url, 300),
          })),
        });
        break;
      case 'list':
        blocks.push({ id, type: 'list', title, items: arr(b.items).slice(0, 8).map(obj).map((it) => ({ title: str(it.title, 44) ?? 'Untitled', body: str(it.body, 160) })) });
        break;
      case 'toolbox':
        blocks.push({ id, type: 'toolbox', title, rows: arr(b.rows).slice(0, 6).map(obj).map((row) => ({ label: str(row.label, 22) ?? '', items: strs(row.items, 12, 24) })) });
        break;
      case 'cta':
        blocks.push({ id, type: 'cta', eyebrow: str(b.eyebrow, 40), heading: str(b.heading, 90) ?? 'Get in touch', body: str(b.body, 160), button: str(b.button, 32), note: str(b.note, 60), url: str(b.url, 300) });
        break;
    }
  }
  if (!blocks.length) throw new Error('The profile has no blocks this version understands.');
  return { version: 1, template, palette, blocks };
}

/** Pull the first JSON object out of a pasted answer (agents love code fences). */
export function extractJson(textIn: string): unknown {
  const text = textIn.trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  return JSON.parse(candidate);
}

const SCHEMA_NOTES = `Block types and their fields (all strings unless noted; "?" means optional):
- banner: eyebrow?, name (max 28 chars), headline? (max 90), highlight? (a word or phrase that appears inside headline), subtitle? (max 90), tags? (string[], max 5 short items), url?
- buttons: items [{ label (max 22), url, primary? (boolean, use true on at most one) }] (max 6)
- text: title?, markdown (short paragraphs; bold, italic and links allowed)
- stats: title?, items [{ value (max 7 chars, e.g. "20+", "1.2k"), label (max 26) }] (3 or 4 items)
- cards: title?, columns (2 or 3), items [{ icon? (${ICONS.join(' | ')}), eyebrow? (max 20), title (max 40), body? (max 150), tags? (string[], max 3, each max 14), cta? (max 18), url? }]
- list: title?, items [{ title (max 36), body? (max 110) }] (an even number reads best)
- toolbox: title?, rows [{ label (max 20), items (string[], technology names) }]
- cta: eyebrow?, heading (max 60), body? (max 110), button? (max 28), note? (max 50), url?
- footer: markdown (one line)`;

/**
 * A prompt the user can paste into any AI agent. The agent fills in the
 * content; colours and layout stay exactly as chosen in the editor.
 */
export function buildAgentPrompt(profile: Profile): string {
  const t = getTemplate(profile.template);
  const skeleton = { ...profile, blocks: profile.blocks.map(({ id: _id, ...rest }) => rest) };
  return `You are helping me write my GitHub profile README with gh-profile-generator (${SITE_URL}).

Your job is to produce one JSON document, called profile.json, that the tool renders into a README and SVG images. I picked the "${t.name}" template (${t.audience.toLowerCase()}). Keep its block structure and palette, and replace the placeholder content with content about me.

How to work:
1. Learn about me first. Use whatever you can access: my GitHub profile and pinned repositories, my website, my LinkedIn or CV if I paste them. If you cannot access something, ask me up to five short questions before writing.
2. Use only facts you found or that I gave you. Do not invent numbers, employers, awards or links. If you have no real value for a stat or a card, remove that item.
3. Write in first person, plain and specific. No buzzwords, no emoji.
4. Respect the length limits below. Text is drawn inside fixed-size images, so long text is cut off.
5. Every url must be a real https:// (or mailto:) link of mine.
6. Reply with the JSON only, in one \`\`\`json code block. No commentary.

Document shape:
{ "version": 1, "template": "${TEMPLATE_IDS.join('" | "')}", "palette": { ${ROLES.map((r) => `"${r}": "#RRGGBB"`).join(', ')} }, "blocks": [ ... ] }

${SCHEMA_NOTES}

Allowed block types: ${BLOCK_TYPES.join(', ')}. You may remove blocks that do not apply to me, reorder them, or add blocks of these types. Do not change "template" or "palette" unless I ask.

Full JSON Schema: ${SITE_URL}profile.schema.json

Here is my current document. Replace its content:

\`\`\`json
${JSON.stringify(skeleton, null, 2)}
\`\`\`
`;
}
