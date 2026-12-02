/**
 * Smoke test, run by `npm test` and in CI: render every template and a profile
 * that uses every block type and option, then check the output hangs together.
 * No network: icons and pictures are supplied as fixed resources.
 */
import { BLOCK_TYPES, TEMPLATE_IDS, mdToHtml, newBlock, normalizeProfile, renderProfile, sampleProfile, type Profile, type Resources } from '../src/core/index';

const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const resources: Resources = {
  'https://example.com/photo.png': PIXEL,
  'si:docker': 'icon:0 0 24 24|M2 2h20v20H2z',
  'si:typescript': 'icon:0 0 24 24|M2 2h20v20H2z',
  'ms:mail': 'icon:0 -960 960 960|M160-160h640v-640H160z',
};

let failures = 0;
const check = (ok: boolean, message: string) => {
  if (!ok) {
    failures++;
    console.error('FAIL', message);
  }
};

function verify(name: string, profile: Profile) {
  const { readme, assets } = renderProfile(profile, resources);
  const referenced = new Set([...readme.matchAll(/\.\/assets\/([\w.-]+)/g)].map((m) => m[1]));
  check([...referenced].every((file) => file in assets), `${name}: README references a missing asset`);
  check(Object.keys(assets).every((file) => referenced.has(file)), `${name}: an asset is never referenced`);
  for (const [file, svg] of Object.entries(assets)) {
    const drawn = svg.replace(/data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+/g, '');
    check(svg.startsWith('<svg ') && svg.trimEnd().endsWith('</svg>'), `${name}/${file}: not an SVG document`);
    check(!/undefined|NaN|\[object/.test(drawn), `${name}/${file}: contains undefined, NaN or [object`);
    check(!/<script|javascript:|\son\w+=/i.test(drawn), `${name}/${file}: contains script-like content`);
    check(!/(href|src)="https?:/.test(drawn), `${name}/${file}: loads an external file, which GitHub blocks`);
  }
  check(!/javascript:/i.test(readme), `${name}: README contains a javascript: link`);
  return Object.keys(assets).length;
}

for (const id of TEMPLATE_IDS) {
  const sample = sampleProfile(id);
  console.log(`${id} sample: ${verify(`${id} sample`, sample)} assets`);

  // Every block type with its defaults, plus the options that change the drawing.
  const everything = normalizeProfile({
    ...sample,
    blocks: [
      ...BLOCK_TYPES.map((type) => newBlock(type)),
      { type: 'banner', name: 'A very long name that has to shrink to fit the banner', image: 'https://example.com/photo.png', imagePlacement: 'background', colors: { primary: '#FF3D81' } },
      { type: 'banner', name: 'Side image', image: 'https://example.com/photo.png' },
      { type: 'buttons', items: [{ label: 'Mail', url: 'mailto:a@b.co', icon: 'ms:mail' }, { label: 'Bad link', url: 'javascript:alert(1)', icon: 'si:missing' }] },
      { type: 'cards', columns: 2, items: [{ title: 'Cover', image: 'https://example.com/photo.png', color: '#00B8A3' }, { title: 'Icon', icon: 'si:docker' }] },
      { type: 'list', layout: 'rows', marker: 'check', items: [{ title: 'One', body: 'Body' }, { title: 'Two' }] },
      { type: 'list', layout: 'timeline', marker: 'arrow', items: [{ title: 'One', body: 'Body' }, { title: 'Two' }] },
      { type: 'list', layout: 'tiles', marker: 'dot', items: [{ title: 'One' }] },
      { type: 'toolbox', icons: 'auto', rows: [{ label: 'Stack', items: ['Docker', { name: 'TypeScript', color: '#3178C6' }, { name: 'Hidden', icon: 'none' }, 'Unknown thing'] }] },
      { type: 'table', columns: ['A', 'B'], rows: [['1', '2 <b>&</b>'], ['3']], style: 'image' },
      { type: 'table', columns: ['A', 'B'], rows: [['x | y', 'z']], style: 'markdown' },
      { type: 'divider', style: 'dots' },
      { type: 'divider', style: 'space' },
      { type: 'text', markdown: '<script>alert(1)</script> & "quotes"' },
    ],
  });
  console.log(`${id} everything: ${verify(`${id} everything`, everything)} assets`);
}

check(renderProfile(normalizeProfile({ blocks: [] })).rows.length === 0, 'an empty profile renders nothing');
const html = mdToHtml('<img src=x onerror=alert(1)> $\\color{#FF3D81}{\\textsf{hi}}$\n\n| a |\n| --- |\n| 1 |');
check(!html.includes('<img src=x') && html.includes('color:#FF3D81') && html.includes('<table>'), 'markdown preview escapes HTML and renders colour and tables');

if (failures) {
  console.error(`${failures} check(s) failed`);
  process.exit(1);
}
console.log('All checks passed');
