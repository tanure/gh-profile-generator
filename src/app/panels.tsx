import { useMemo, useRef, useState } from 'react';
import { strToU8, zipSync } from 'fflate';
import { buildAgentPrompt, extractJson, normalizeProfile, restoreImages, stripImages, SITE_URL, type Profile, type RenderResult } from '../core';
import { embedRemoteImages } from './images';
import type { PanelProps } from './App';

function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadZip(profile: Profile, result: RenderResult) {
  const assets = Object.fromEntries(Object.entries(result.assets).map(([name, svg]) => [name, strToU8(svg)]));
  const zip = zipSync({
    'README.md': strToU8(result.readme),
    'profile.json': strToU8(JSON.stringify(profile, null, 2) + '\n'),
    assets,
  });
  download('github-profile-readme.zip', zip, 'application/zip');
}

async function copy(text: string, notify: (m: string) => void, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    notify(`${what} copied`);
  } catch {
    notify('Copy failed. Select the text and copy it manually.');
  }
}

// ---------------------------------------------------------------- AI

export function AiPanel({ profile, setProfile, notify }: PanelProps) {
  const prompt = useMemo(() => buildAgentPrompt(profile), [profile]);
  const [pasted, setPasted] = useState('');
  const [error, setError] = useState('');
  const [showPrompt, setShowPrompt] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const importText = async (text: string) => {
    try {
      // Put back the pictures the prompt replaced with "embedded:N" tokens, then load any new image links.
      const next = normalizeProfile(restoreImages(extractJson(text), stripImages(profile).images));
      setProfile(next);
      setError('');
      setPasted('');
      notify('Profile imported');
      const resolved = await embedRemoteImages(next);
      if (resolved.embedded) setProfile(resolved.profile);
      if (resolved.failed) notify(`${resolved.failed} image link(s) could not be loaded. Upload those pictures in Blocks.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That is not valid JSON.');
    }
  };

  return (
    <div className="stack">
      <p className="hint">
        Your whole profile is one JSON document. Any AI agent can write it for you: the agent supplies the content, and your template and palette
        decide how it looks. Nothing is sent anywhere from this page.
      </p>

      <section className="step">
        <h3>
          <span>1</span> Give your agent the brief
        </h3>
        <p>
          The prompt includes your current template, palette and block structure, the length limits and the rules (no invented facts). Paste it into
          Claude, Copilot, ChatGPT or any agent that can read your GitHub, site or CV.
        </p>
        <div className="row">
          <button className="btn primary" onClick={() => copy(prompt, notify, 'Agent prompt')}>
            Copy prompt for my agent
          </button>
          <button className="btn ghost small" onClick={() => setShowPrompt((s) => !s)} aria-expanded={showPrompt}>
            {showPrompt ? 'Hide' : 'Show'} prompt
          </button>
        </div>
        {showPrompt && <textarea className="mono" readOnly rows={12} value={prompt} aria-label="Agent prompt" />}
      </section>

      <section className="step">
        <h3>
          <span>2</span> Paste what it returns
        </h3>
        <textarea
          className="mono"
          rows={8}
          placeholder={'```json\n{ "version": 1, "template": "…", "palette": { … }, "blocks": [ … ] }\n```'}
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          aria-label="Agent JSON answer"
        />
        {error && <p className="error">{error}</p>}
        <div className="row">
          <button className="btn" disabled={!pasted.trim()} onClick={() => importText(pasted)}>
            Import JSON
          </button>
          <button className="btn ghost small" onClick={() => fileRef.current?.click()}>
            Open profile.json…
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) importText(await file.text());
              e.target.value = '';
            }}
          />
        </div>
      </section>

      <section className="step">
        <h3>
          <span>3</span> Or let the agent do everything
        </h3>
        <p>
          The same engine runs without a browser. An agent working in a clone of this repository can write <code>profile.json</code> and render the
          README itself:
        </p>
        <pre className="code small">npm run render -- profile.json out/</pre>
        <p>
          Schema: <a href={`${SITE_URL}profile.schema.json`} target="_blank" rel="noreferrer">profile.schema.json</a>
        </p>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------- Export

export function ExportPanel({ profile, result, notify }: { profile: Profile; result: RenderResult; notify: (m: string) => void }) {
  const count = Object.keys(result.assets).length;
  const bytes = Object.values(result.assets).reduce((n, s) => n + s.length, 0);
  return (
    <div className="stack">
      <section className="step">
        <h3>
          <span>1</span> Download
        </h3>
        <p>
          The ZIP holds <code>README.md</code>, an <code>assets/</code> folder with {count} SVG files ({Math.round(bytes / 1024)} kB) and{' '}
          <code>profile.json</code>, which you can import here later to keep editing.
        </p>
        <div className="row">
          <button
            className="btn primary"
            onClick={() => {
              downloadZip(profile, result);
              notify('ZIP downloaded');
            }}
          >
            Download ZIP
          </button>
          <button className="btn ghost small" onClick={() => download('profile.json', JSON.stringify(profile, null, 2) + '\n', 'application/json')}>
            profile.json only
          </button>
        </div>
      </section>

      <section className="step">
        <h3>
          <span>2</span> Publish
        </h3>
        <ol className="howto">
          <li>
            On GitHub, create a public repository named exactly like your username (for example <code>octocat/octocat</code>). GitHub shows its README on
            your profile.
          </li>
          <li>
            Unzip and put <code>README.md</code> and the <code>assets/</code> folder at the root of that repository.
          </li>
          <li>Commit and push. Your profile updates immediately.</li>
        </ol>
        <pre className="code small">{`git clone https://github.com/<you>/<you>
cd <you>
# copy README.md and assets/ here
git add README.md assets profile.json
git commit -m "New profile README"
git push`}</pre>
      </section>

      <section className="step">
        <h3>Good to know</h3>
        <ul className="howto">
          <li>GitHub strips CSS and scripts from READMEs, so the design is drawn as SVG images. Text blocks and the footer stay real text.</li>
          <li>Every image carries alt text built from its content, for screen readers and search.</li>
          <li>Images scale with the page. On phones, text inside cards gets small; keep it short.</li>
          <li>The images use system fonts, so they look slightly different on each operating system.</li>
        </ul>
      </section>
    </div>
  );
}
