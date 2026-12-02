import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { collectRefs, isEmbeddedImage, isVectorIcon, loadResource, type Profile, type Resources } from '../core';
import { blobToDataUri } from './images';

/** ref -> downloaded value, or "error:<reason>" when it could not be loaded. */
export type ResourceState = Record<string, string>;

export const ResourceContext = createContext<ResourceState>({});
export const useResourceState = () => useContext(ResourceContext);

export function describe(state: ResourceState, ref: string | undefined): { status: 'idle' | 'loading' | 'ok' | 'error'; message: string } {
  if (!ref) return { status: 'idle', message: '' };
  const v = state[ref];
  if (v === undefined) return { status: 'loading', message: 'Loading…' };
  if (v.startsWith('error:')) return { status: 'error', message: v.slice(6) };
  return { status: 'ok', message: 'Loaded' };
}

/**
 * Downloads every picture and icon the profile refers to, once, a moment
 * after the user stops typing. The profile itself keeps only the references.
 */
export function useResources(profile: Profile): { state: ResourceState; ready: Resources } {
  const [state, setState] = useState<ResourceState>({});
  const started = useRef(new Set<string>());
  const key = useMemo(() => collectRefs(profile).join('\n'), [profile]);

  useEffect(() => {
    if (!key) return;
    const timer = setTimeout(() => {
      for (const ref of key.split('\n')) {
        if (started.current.has(ref)) continue;
        started.current.add(ref);
        loadResource(ref, blobToDataUri)
          .then((value) => setState((s) => ({ ...s, [ref]: value })))
          .catch((e) => setState((s) => ({ ...s, [ref]: 'error:' + (e instanceof Error ? e.message : 'could not be loaded') })));
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [key]);

  const ready = useMemo(() => Object.fromEntries(Object.entries(state).filter(([, v]) => isEmbeddedImage(v) || isVectorIcon(v))), [state]);
  return { state, ready };
}
