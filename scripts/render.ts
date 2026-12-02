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
import { collectRefs, loadResource, normalizeProfile, renderProfile, sampleProfile, TEMPLATE_IDS, type Profile, type Resources } from '../src/core/index';

/**
 * Banner and card pictures, and icons, must be copied into the SVG files. The
 * editor does this in the browser; here we download each reference once.
 * Pictures are inlined as they are, so prefer reasonably small files.
 */
async function loadAll(profile: Profile): Promise<Resources> {
  const resources: Resources = {};
  await Promise.all(
    collectRefs(profile).map(async (ref) => {
      try {
        resources[ref] = await loadResource(ref, async (blob) => `data:${blob.type.split(';')[0]};base64,${Buffer.from(await blob.arrayBuffer()).toString('base64')}`);
      } catch (e) {
        console.warn(`Skipped ${ref}: ${e instanceof Error ? e.message : e}`);
      }
    }),
  );
  return resources;
}

async function write(profile: Profile, outDir: string) {
  const { readme, assets } = renderProfile(profile, await loadAll(profile));
  rmSync(join(outDir, 'assets'), { recursive: true, force: true });
  mkdirSync(join(outDir, 'assets'), { recursive: true });
  writeFileSync(join(outDir, 'README.md'), readme);
  writeFileSync(join(outDir, 'profile.json'), JSON.stringify(profile, null, 2) + '\n');
  for (const [name, svg] of Object.entries(assets)) writeFileSync(join(outDir, 'assets', name), svg);
  console.log(`${outDir}: README.md + ${Object.keys(assets).length} assets`);
}

const args = process.argv.slice(2);
if (args[0] === '--examples') {
  for (const id of TEMPLATE_IDS) await write(sampleProfile(id), resolve('examples', id));
} else if (args.length >= 1) {
  await write(normalizeProfile(JSON.parse(readFileSync(resolve(args[0]), 'utf8'))), resolve(args[1] ?? 'out'));
} else {
  console.error('Usage: npm run render -- <profile.json> [outDir]   |   npm run examples');
  process.exit(1);
}
