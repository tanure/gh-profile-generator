# GH Profile Generator

A visual editor for GitHub profile READMEs. Pick a template, generate a palette, edit blocks, and export a `README.md` with the SVG images it needs.

**Open the editor: https://tanure.github.io/gh-profile-generator/**

![The editor: templates on the left, a live GitHub preview on the right](docs/screenshot.png)

Everything runs in your browser. There is no backend, no account and no tracking; your work is saved in your browser's local storage. The only outside requests are for the icons and pictures you choose to reference (see [Images and icons](#images-and-icons)).

## What it does

- **Palette generator.** Press space to generate, lock the colours you like and keep going, in the spirit of [Coolors](https://coolors.co/generate). Palettes are role-based (background, surface, text, primary, two accents), come in dark or light, follow a colour harmony, and are checked for contrast. You can also paste a Coolors link.
- **Five templates.** Each one is a visual style that draws the same blocks differently, always in your palette.
- **Blocks.** Thirteen of them: banner, buttons, markdown, numbers, cards, list, toolbox, table, image, section heading, separator, call to action and footer. Add, remove, reorder and edit them with a live preview in GitHub's dark and light themes. Or start from an empty profile and add only what you need.
- **Images by URL.** Paste a link to put a photo or logo in the banner (beside the text or behind it) or a cover picture on a card.
- **Icons.** Buttons, cards and toolbox items take brand icons (`si:docker`), Google Material Symbols (`ms:database`) or any image link. The toolbox can look up brand icons from the item names on its own.
- **Your own colours.** Repaint any block with its own colours, or give a single card, number, list item or toolbox item its own accent.
- **Markdown with tools.** A formatting toolbar, plus buttons that colour the selected text with your palette.
- **List styles.** Tiles, rows or a timeline, marked with numbers, checks, dots or arrows.
- **Export.** One ZIP with `README.md`, `assets/*.svg` and a `profile.json` you can re-import later.
- **AI-ready.** The whole profile is one JSON document with a published schema, so an AI agent can write the content for you.

## Templates

| Template | For | Look | Example output |
|---|---|---|---|
| Executive | Consultants, architects, engineering leaders | Bold banner, numbered sections, filled call to action | [examples/executive](examples/executive/README.md) |
| Developer | Software engineers | Terminal window, monospace headings, dashed cards | [examples/developer](examples/developer/README.md) |
| Creator | Developer advocates, educators, content creators | Gradients, rounded cards, pill headers | [examples/creator](examples/creator/README.md) |
| Maintainer | Open source maintainers | Clean outlines, project chips, sponsor call to action | [examples/maintainer](examples/maintainer/README.md) |
| Minimal | Anyone who wants one calm screen | Serif headline, hairlines, whitespace | [examples/minimal](examples/minimal/README.md) |

## Why SVG

GitHub removes CSS and JavaScript from READMEs, which is why most profiles look like plain markdown. The generator draws each block as an SVG image and writes a README that lays the images out. Text blocks and the footer stay real, selectable text, and every image gets alt text built from its content.

Two things to keep in mind: images scale with the page, so text inside cards gets small on phones, and the images use system fonts, so they look slightly different on each operating system.

## Images and icons

GitHub does not let an SVG shown in a README load files from other sites. So when you reference a picture or an icon, the editor downloads it once and copies it into the SVG it draws. Your `profile.json` keeps only the link; the exported README no longer depends on it.

| You write | It comes from |
|---|---|
| `https://…/photo.png` | The link itself. If that site refuses to be read from another page, the picture is fetched through the [wsrv.nl](https://wsrv.nl) image proxy. |
| `si:docker` | [Simple Icons](https://simpleicons.org) (version 11), through the jsDelivr CDN |
| `ms:database` | [Material Symbols](https://fonts.google.com/icons), from Google Fonts |

From icon files only the path geometry is kept, so nothing scriptable can end up in your README. The **Image** block is the exception to all of this: it is a normal README image that stays linked to its URL, which is what you want for a GIF or a picture that changes.

Coloured text in a markdown block uses GitHub's math rendering (`$\color{#D3FF33}{\textsf{text}}$`), because markdown itself has no colour. It works for short phrases.

## Publish your README

1. Create a public repository named exactly like your GitHub username (for example `octocat/octocat`).
2. Unzip the export and put `README.md` and the `assets/` folder at the root of that repository.
3. Commit and push.

## Use it with an AI agent

The editor's **AI** tab has two paths:

1. **Copy prompt for my agent.** The prompt contains your template, palette and block structure, the length limits, and rules such as "do not invent facts". Paste it into Claude, Copilot, ChatGPT or any agent that can read your GitHub, website or CV.
2. **Import JSON.** Paste the agent's answer (or open a `profile.json` file). Unknown fields are dropped, text is clamped to the limits, and only `https://` and `mailto:` links are kept.

An agent that can run commands can skip the browser entirely, because the rendering engine has no DOM dependency:

```bash
git clone https://github.com/tanure/gh-profile-generator
cd gh-profile-generator && npm ci
npm run render -- path/to/profile.json out/   # writes out/README.md and out/assets/
```

The document format is described in [`public/profile.schema.json`](public/profile.schema.json), also served at `https://tanure.github.io/gh-profile-generator/profile.schema.json`. The `examples/` folders each contain a complete `profile.json`.

## Develop

```bash
npm install
npm run dev        # editor at http://localhost:5173
npm test           # type-check, then render every template and block option
npm run build      # build to dist/
npm run examples   # re-render examples/ from the template samples
```

```
src/core/   rendering engine: palette, blocks, templates, README writer (no DOM)
src/app/    the React editor
scripts/    command-line renderer
public/     profile.schema.json
```

To add a template, add a style to `src/core/style.ts`, a sample to `src/core/templates.ts`, and handle the new style in the block renderers in `src/core/blocks.ts`.

Pushing to `main` runs the tests and deploys to GitHub Pages through `.github/workflows/deploy.yml`. Pull requests run the same tests and build without deploying.

## Roadmap

- Publish the engine as an npm package with a `npx` command
- MCP server, so agents can list templates and render a profile as tools
- Share a design by link
- More block types (testimonials, latest posts, GitHub stats)
- Undo and drag-to-reorder in the editor

## License

[MIT](LICENSE) © Albert Tanure
