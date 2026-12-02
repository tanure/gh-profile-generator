import { useCallback, useEffect, useState } from 'react';
import {
  HARMONIES,
  PRESETS,
  ROLES,
  checkPalette,
  generatePalette,
  isHex,
  luminance,
  on,
  paletteFromHexList,
  type Harmony,
  type Mode,
  type Role,
} from '../core';
import type { Locks, PanelProps } from './App';

const ROLE_INFO: Record<Role, [string, string]> = {
  background: ['Background', 'Fill behind banners and headers'],
  surface: ['Surface', 'Cards and panels'],
  border: ['Border', 'Outlines and dividers'],
  text: ['Text', 'Titles and main copy'],
  muted: ['Muted', 'Secondary copy and labels'],
  primary: ['Primary', 'Highlights, buttons, first accent'],
  accent1: ['Accent 1', 'Second card colour, gradients'],
  accent2: ['Accent 2', 'Third card colour, gradients'],
};

interface Props extends PanelProps {
  locks: Locks;
  setLocks: React.Dispatch<React.SetStateAction<Locks>>;
}

export function PalettePanel({ profile, setProfile, locks, setLocks, notify }: Props) {
  const p = profile.palette;
  const [mode, setMode] = useState<Mode>(luminance(p.background) < 0.4 ? 'dark' : 'light');
  const [harmony, setHarmony] = useState<Harmony>('split');
  const [importText, setImportText] = useState('');

  const generate = useCallback(
    (m: Mode = mode, h: Harmony = harmony) => {
      setProfile((prev) => ({ ...prev, palette: generatePalette({ mode: m, harmony: h, locked: locks, current: prev.palette }) }));
    },
    [mode, harmony, locks, setProfile],
  );

  // Space bar generates, like Coolors, unless you are typing somewhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.code !== 'Space' || e.repeat) return;
      if (el && /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(el.tagName)) return;
      e.preventDefault();
      generate();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [generate]);

  const setColor = (role: Role, value: string) => {
    if (isHex(value)) setProfile((prev) => ({ ...prev, palette: { ...prev.palette, [role]: value.toUpperCase() } }));
  };

  const checks = checkPalette(p);

  return (
    <div className="stack">
      <div className="gen">
        <div className="row">
          <label className="field inline">
            <span>Mode</span>
            <select
              value={mode}
              onChange={(e) => {
                const m = e.target.value as Mode;
                setMode(m);
                generate(m, harmony);
              }}
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
          </label>
          <label className="field inline">
            <span>Harmony</span>
            <select
              value={harmony}
              onChange={(e) => {
                const h = e.target.value as Harmony;
                setHarmony(h);
                generate(mode, h);
              }}
            >
              {HARMONIES.map((h) => (
                <option key={h} value={h}>
                  {h[0].toUpperCase() + h.slice(1)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button className="btn primary wide" onClick={() => generate()}>
          Generate palette <kbd>Space</kbd>
        </button>
        <p className="hint">Lock the colours you like, then keep generating. A locked primary keeps the hue family.</p>
      </div>

      <div className="swatches">
        {ROLES.map((role) => {
          const ink = on(p[role]);
          return (
            <div key={role} className="swatch" style={{ background: p[role], color: ink }}>
              <div className="swatch-top">
                <strong>{ROLE_INFO[role][0]}</strong>
                <button
                  className="lock"
                  aria-pressed={!!locks[role]}
                  title={locks[role] ? 'Unlock' : 'Lock this colour'}
                  onClick={() => setLocks((l) => ({ ...l, [role]: !l[role] }))}
                  style={{ color: ink, borderColor: ink }}
                >
                  {locks[role] ? 'Locked' : 'Lock'}
                </button>
              </div>
              <small>{ROLE_INFO[role][1]}</small>
              <div className="swatch-edit">
                <HexInput value={p[role]} ink={ink} onCommit={(v) => setColor(role, v)} label={`${ROLE_INFO[role][0]} hex`} />
                <label className="picker" style={{ borderColor: ink }} title="Pick a colour">
                  <input type="color" value={p[role]} onChange={(e) => setColor(role, e.target.value)} aria-label={`${ROLE_INFO[role][0]} colour picker`} />
                </label>
              </div>
            </div>
          );
        })}
      </div>

      <section>
        <h3>Contrast</h3>
        <ul className="checks">
          {checks.map((c) => (
            <li key={c.label} className={c.ok ? 'ok' : 'bad'}>
              <span>{c.label}</span>
              <span>
                {c.ratio.toFixed(1)}:1 {c.ok ? 'OK' : `needs ${c.min}:1`}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3>Presets</h3>
        <div className="presets">
          {PRESETS.map((preset) => (
            <button key={preset.name} className="preset" onClick={() => setProfile((prev) => ({ ...prev, palette: { ...preset.palette } }))} title={preset.name}>
              <span className="chips">
                {(['background', 'primary', 'accent1', 'accent2', 'text'] as Role[]).map((r) => (
                  <i key={r} style={{ background: preset.palette[r] }} />
                ))}
              </span>
              {preset.name}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3>Import from Coolors</h3>
        <p className="hint">Paste a coolors.co palette link, or hex codes separated by dashes. Colours are assigned to roles by lightness and saturation.</p>
        <div className="row">
          <input
            className="grow"
            placeholder="https://coolors.co/palette/0a0a0b-d3ff33-0ea5e9-8b5cf6-f4f4f5"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            aria-label="Coolors link or hex list"
          />
          <button
            className="btn small"
            onClick={() => {
              const pal = paletteFromHexList(importText);
              if (!pal) return notify('No hex colours found in that text');
              setProfile((prev) => ({ ...prev, palette: pal }));
              notify('Palette imported');
            }}
          >
            Import
          </button>
        </div>
      </section>
    </div>
  );
}

function HexInput({ value, ink, onCommit, label }: { value: string; ink: string; onCommit: (v: string) => void; label: string }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <input
      className="hex"
      style={{ color: ink, borderColor: ink }}
      value={draft}
      aria-label={label}
      spellCheck={false}
      maxLength={7}
      onChange={(e) => {
        let v = e.target.value.trim();
        if (v && !v.startsWith('#')) v = '#' + v;
        setDraft(v);
        if (isHex(v)) onCommit(v);
      }}
      onBlur={() => setDraft(value)}
    />
  );
}
