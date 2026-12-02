/**
 * Render a profile.json without a browser.
 *
 *   npm run render -- profile.json out/      -> out/README.md + out/assets/*.svg
 *   npm run examples                         -> examples/<template>/ for every template
 *
 * This is the same engine the web editor uses, so an AI agent or a CI job can
 * regenerate a profile README from a JSON file.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isEmbeddedImage, normalizeProfile, renderProfile, sampleProfile, TEMPLATE_IDS, type Profile } from '../src/core/index';

/**
 * Banner and card pictures must be embedded in the SVG. The editor does this
 * in the browser; here we download https links and inline them as they are.
 */
async function embedImages(profile: Profile): Promise<Profile> {
  const load = async (v: string | undefined) => {
    if (!v || isEmbeddedImage(v)) return v;
    try {
      const res = await fetch(v);
      const type = (res.headers.get('content-type') ?? '').split(';')[0];
      if (!res.ok || !/^image\/(png|jpeg|webp|gif)$/.test(type)) throw new Error(`${res.status} ${type}`);
      return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
    } catch (e) {
      console.warn(`Skipped image ${v}: ${e instanceof Error ? e.message : e}`);
      return undefined;
    }
  };
  const blocks = await Promise.all(
    profile.blocks.map(async (b) => {
      if (b.type === 'banner') return { ...b, image: await load(b.image) };
      if (b.type === 'cards') return { ...b, items: await Promise.all(b.items.map(async (it) => ({ ...it, image: await load(it.image) }))) };
      return b;
    }),
  );
  return { ...profile, blocks };
}

function write(profile: Profile, outDir: string) {
  const { readme, assets } = renderProfile(profile);
  rmSync(join(outDir, 'assets'), { recursive: true, force: true });
  mkdirSync(join(outDir, 'assets'), { recursive: true });
  writeFileSync(join(outDir, 'README.md'), readme);
  writeFileSync(join(outDir, 'profile.json'), JSON.stringify(profile, null, 2) + '\n');
  for (const [name, svg] of Object.entries(assets)) writeFileSync(join(outDir, 'assets', name), svg);
  console.log(`${outDir}: README.md + ${Object.keys(assets).length} assets`);
}

const args = process.argv.slice(2);
if (args[0] === '--examples') {
  for (const id of TEMPLATE_IDS) write(sampleProfile(id), resolve('examples', id));
} else if (args.length >= 1) {
  const profile = await embedImages(normalizeProfile(JSON.parse(readFileSync(resolve(args[0]), 'utf8'))));
  write(profile, resolve(args[1] ?? 'out'));
} else {
  console.error('Usage: npm run render -- <profile.json> [outDir]   |   npm run examples');
  process.exit(1);
}
