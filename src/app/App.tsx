import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { normalizeProfile, on, renderProfile, sampleProfile, contrast, type Profile, type Role } from '../core';
import { AiPanel, ExportPanel, downloadZip } from './panels';
import { BlocksPanel } from './BlocksPanel';
import { PalettePanel } from './PalettePanel';
import { Preview } from './Preview';
import { TemplatesPanel } from './TemplatesPanel';
import { ResourceContext, useResources } from './resources';

const STORAGE_KEY = 'ghpg:profile:v1';
export const REPO_URL = 'https://github.com/tanure/gh-profile-generator';

function load(): Profile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalizeProfile(JSON.parse(raw));
  } catch {
    /* storage unavailable or stale data: start from the sample */
  }
  return sampleProfile('executive');
}

const TABS = [
  { id: 'templates', label: 'Templates' },
  { id: 'palette', label: 'Palette' },
  { id: 'blocks', label: 'Blocks' },
  { id: 'ai', label: 'AI' },
  { id: 'export', label: 'Export' },
] as const;
type TabId = (typeof TABS)[number]['id'];

export type Locks = Partial<Record<Role, boolean>>;

export function App() {
  const [profile, setProfile] = useState<Profile>(load);
  const [tab, setTab] = useState<TabId>('templates');
  const [locks, setLocks] = useState<Locks>({});
  const [toast, setToast] = useState('');
  const saveFailed = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      saveFailed.current = false;
    } catch {
      // Usually the browser's storage quota, reached with several large pictures.
      if (!saveFailed.current) setToast('Too large to autosave. Download the ZIP to keep your work.');
      saveFailed.current = true;
    }
  }, [profile]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  // Pictures and icons are downloaded once and inlined when rendering.
  const resources = useResources(profile);
  const result = useMemo(() => renderProfile(profile, resources.ready), [profile, resources.ready]);
  const notify = useCallback((msg: string) => setToast(msg), []);

  // The editor borrows the profile's primary colour, as long as it reads on dark chrome.
  const accent = contrast(profile.palette.primary, '#101114') >= 3 ? profile.palette.primary : '#D3FF33';

  return (
    <ResourceContext.Provider value={resources.state}>
    <div className="app" style={{ ['--accent' as string]: accent, ['--on-accent' as string]: on(accent) }}>
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            <i style={{ background: profile.palette.primary }} />
            <i style={{ background: profile.palette.accent1 }} />
            <i style={{ background: profile.palette.accent2 }} />
          </span>
          <div>
            <strong>GH Profile Generator</strong>
            <span>Design your GitHub profile README</span>
          </div>
        </div>
        <div className="topbar-actions">
          <a className="btn ghost" href={REPO_URL} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <button
            className="btn primary"
            onClick={() => {
              downloadZip(profile, result);
              notify('ZIP downloaded');
            }}
          >
            Download ZIP
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <nav className="tabs" role="tablist">
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </nav>
          <div className="panel">
            {tab === 'templates' && <TemplatesPanel profile={profile} setProfile={setProfile} notify={notify} onStartEmpty={() => setTab('blocks')} />}
            {tab === 'palette' && <PalettePanel profile={profile} setProfile={setProfile} locks={locks} setLocks={setLocks} notify={notify} />}
            {tab === 'blocks' && <BlocksPanel profile={profile} setProfile={setProfile} notify={notify} />}
            {tab === 'ai' && <AiPanel profile={profile} setProfile={setProfile} notify={notify} />}
            {tab === 'export' && <ExportPanel profile={profile} result={result} notify={notify} />}
          </div>
        </aside>
        <Preview profile={profile} result={result} notify={notify} />
      </div>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
    </ResourceContext.Provider>
  );
}

export interface PanelProps {
  profile: Profile;
  setProfile: React.Dispatch<React.SetStateAction<Profile>>;
  notify: (msg: string) => void;
}
