import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createBackend, type Backend } from './backend';
import { meLabel, type Me, type Req, type Settings } from './model';
import { ActionError, needsTick, tick, type Ctx } from './workflow';
import { SEEDS } from './seed';

interface Store {
  mode: Backend['mode'];
  ready: boolean;
  error: string | null;
  requests: Req[];
  settings: Settings;
  me: Me | null;
  setMe: (m: Me | null) => void;
  now: number;
  /** Runs a workflow action as the signed-in person. Returns an error message, or null when it worked. */
  act: (id: string | null, fn: (c: Ctx) => void) => Promise<{ error: string | null; ctx?: Ctx }>;
  reset: () => Promise<void>;
  /** Adds the example requests (see seed.ts). */
  loadExamples: () => Promise<void>;
}

const StoreContext = createContext<Store | null>(null);
const ME_KEY = 'it-prototype-me';

function readMe(): Me | null {
  try {
    const raw = localStorage.getItem(ME_KEY);
    return raw ? (JSON.parse(raw) as Me) : null;
  } catch {
    return null;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const backend = useRef<Backend>();
  if (!backend.current) backend.current = createBackend();
  const b = backend.current;

  const [requests, setRequests] = useState<Req[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [me, setMeState] = useState<Me | null>(readMe);
  const [now, setNow] = useState(Date.now());

  useEffect(
    () =>
      b.subscribe(
        (s) => {
          setRequests([...s.requests].sort((a, z) => z.createdAt - a.createdAt));
          if (s.settings) setSettings(s.settings);
          setError(null);
        },
        (e) => setError(e.message),
      ),
    [b],
  );

  // Keep the clock moving so "late" and "x min ago" stay current.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);

  // Apply reminders and hand-overs when deadlines pass. Any open copy of the app can do this; it is safe to repeat.
  const ticking = useRef(new Set<string>());
  useEffect(() => {
    if (!settings) return;
    for (const r of requests) {
      if (ticking.current.has(r.id) || !needsTick(r, Date.now(), settings)) continue;
      ticking.current.add(r.id);
      b.transact(r.id, 'System', tick)
        .catch(() => {})
        .finally(() => ticking.current.delete(r.id));
    }
  }, [requests, settings, now, b]);

  const setMe = useCallback((m: Me | null) => {
    setMeState(m);
    try {
      if (m) localStorage.setItem(ME_KEY, JSON.stringify(m));
      else localStorage.removeItem(ME_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const act = useCallback<Store['act']>(
    async (id, fn) => {
      try {
        const ctx = await b.transact(id, me ? meLabel(me) : 'Someone', fn);
        return { error: null, ctx };
      } catch (e) {
        if (e instanceof ActionError) return { error: e.message };
        return { error: 'Something went wrong saving that. Please check the connection and try again.' };
      }
    },
    [b, me],
  );

  const value = useMemo<Store | null>(
    () =>
      settings
        ? {
            mode: b.mode,
            ready: true,
            error,
            requests,
            settings,
            me,
            setMe,
            now,
            act,
            reset: () => b.reset(),
            loadExamples: async () => {
              for (const seed of SEEDS) await b.transact(null, 'System', seed);
            },
          }
        : null,
    [b, error, requests, settings, me, setMe, now, act],
  );

  if (!value)
    return (
      <div className="loading">
        {error ? (
          <>
            <b>Can’t connect.</b> {error}
          </>
        ) : (
          'Loading…'
        )}
      </div>
    );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('StoreProvider missing');
  return s;
}

/** Tiny hash router: #/ , #/new , #/r/IT-0001 , #/rules … */
export function useRoute(): [string, (to: string) => void] {
  const [hash, setHash] = useState(() => location.hash.slice(1) || '/');
  useEffect(() => {
    const on = () => {
      setHash(location.hash.slice(1) || '/');
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = useCallback((to: string) => {
    location.hash = to;
  }, []);
  return [hash, go];
}
