import type { Profile } from './types';

/**
 * External things a profile points at (pictures and icons), keyed by the
 * reference written in the profile: an https URL, "si:<brand>" or "ms:<name>".
 *
 * An SVG shown through <img> may not load anything from the network, so every
 * reference is downloaded once and inlined when the README is rendered:
 * pictures as data URIs, vector icons as their path data ("icon:<viewBox>|<d>…").
 */
export type Resources = Record<string, string>;

export const isEmbeddedImage = (s: unknown): s is string => typeof s === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s);
export const isVectorIcon = (s: unknown): s is string => typeof s === 'string' && s.startsWith('icon:');
const isHttps = (s: unknown): s is string => typeof s === 'string' && /^https:\/\/\S+$/.test(s);
export const isIconSpec = (s: unknown): s is string => typeof s === 'string' && (/^(si|ms):[a-z0-9_]+$/.test(s) || isHttps(s));

/** Simple Icons slugs for names that do not map letter by letter. */
const SLUGS: Record<string, string> = {
  'c#': 'csharp', '.net': 'dotnet', kafka: 'apachekafka', java: 'openjdk', 'c++': 'cplusplus', 'node.js': 'nodedotjs', node: 'nodedotjs', 'next.js': 'nextdotjs', 'nuxt.js': 'nuxtdotjs',
  vue: 'vuedotjs', 'vue.js': 'vuedotjs', azure: 'microsoftazure', aws: 'amazonaws', gcp: 'googlecloud', 'google cloud': 'googlecloud',
  tailwind: 'tailwindcss', 'github actions': 'githubactions', k8s: 'kubernetes', postgres: 'postgresql', 'vs code': 'visualstudiocode',
  vscode: 'visualstudiocode', html: 'html5', css: 'css3', golang: 'go', x: 'x', twitter: 'twitter', 'react native': 'react', sql: 'postgresql',
  'azure devops': 'azuredevops', 'sql server': 'microsoftsqlserver', powershell: 'powershell', 'spring boot': 'springboot', 'asp.net': 'dotnet',
};

/** Brand icon reference for a technology or network name, e.g. "Node.js" -> "si:nodedotjs". */
export function brandIcon(name: string): string {
  const key = name.trim().toLowerCase();
  const slug = SLUGS[key] ?? key.replace(/\+/g, 'plus').replace(/\./g, 'dot').replace(/#/g, 'sharp').replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
  return `si:${slug}`;
}

/** Every reference a profile needs, in the order they appear. */
export function collectRefs(profile: Profile): string[] {
  const refs = new Set<string>();
  const image = (v: unknown) => {
    if (isHttps(v)) refs.add(v);
  };
  const icon = (v: unknown) => {
    if (isIconSpec(v)) refs.add(v);
  };
  for (const b of profile.blocks) {
    if (b.type === 'banner') image(b.image);
    if (b.type === 'buttons') b.items.forEach((it) => icon(it.icon));
    if (b.type === 'cards')
      b.items.forEach((it) => {
        image(it.image);
        icon(it.icon);
      });
    if (b.type === 'toolbox')
      b.rows.forEach((row) =>
        row.items.forEach((it) => {
          if (it.icon === 'none') return;
          if (it.icon) icon(it.icon);
          else if (b.icons === 'auto' && it.name) refs.add(brandIcon(it.name));
        }),
      );
  }
  return [...refs];
}

/** Where to download a reference from, best source first. */
export function sourcesFor(ref: string, maxSide: number): string[] {
  if (ref.startsWith('si:')) return [`https://cdn.jsdelivr.net/npm/simple-icons@11/icons/${ref.slice(3)}.svg`];
  if (ref.startsWith('ms:')) {
    const name = ref.slice(3);
    return [
      `https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/${name}/default/24px.svg`,
      `https://cdn.jsdelivr.net/npm/@material-symbols/svg-400/outlined/${name}.svg`,
    ];
  }
  // Many sites do not send CORS headers; the wsrv.nl image proxy does, and resizes on the way.
  return [ref, `https://wsrv.nl/?url=${encodeURIComponent(ref)}&w=${maxSide}&h=${maxSide}&fit=inside&we&output=webp`];
}

/** Keep only path geometry from an SVG file, so nothing scriptable is ever inlined. */
export function parseSvgIcon(svg: string): string | undefined {
  const viewBox = svg.match(/viewBox="([\d\s.,-]+)"/)?.[1]?.trim();
  const paths = [...svg.matchAll(/<path\b[^>]*?\sd="([^"]+)"/g)].map((m) => m[1]).filter((d) => /^[MmLlHhVvCcSsQqTtAaZz0-9eE\s,.+-]+$/.test(d));
  if (!viewBox || !paths.length || paths.join('').length > 20000) return undefined;
  return `icon:${viewBox}|${paths.join('|')}`;
}

/**
 * Download one reference and turn it into something that can be inlined.
 * `toDataUri` converts a picture: the browser resizes it on a canvas, Node
 * base64-encodes it as it is.
 */
export async function loadResource(ref: string, toDataUri: (blob: Blob, maxSide: number) => Promise<string>, fetcher: typeof fetch = fetch): Promise<string> {
  const isIcon = ref.startsWith('si:') || ref.startsWith('ms:');
  const maxSide = isIcon ? 96 : 1400;
  let last = 'not found';
  for (const url of sourcesFor(ref, maxSide)) {
    try {
      const res = await fetcher(url, { mode: 'cors', credentials: 'omit' });
      if (!res.ok) {
        last = `error ${res.status}`;
        continue;
      }
      const type = (res.headers.get('content-type') ?? '').split(';')[0].trim();
      if (type === 'image/svg+xml' || isIcon) {
        const icon = parseSvgIcon(await res.text());
        if (icon) return icon;
        last = 'this SVG has no simple paths to draw';
        continue;
      }
      if (!type.startsWith('image/')) {
        last = 'the link is not an image';
        continue;
      }
      return await toDataUri(await res.blob(), maxSide);
    } catch (e) {
      last = e instanceof Error && e.message ? e.message : 'could not be loaded';
    }
  }
  throw new Error(last);
}
