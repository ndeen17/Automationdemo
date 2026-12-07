// Local test mode: data is kept in this browser only. Other tabs on the same computer stay in sync.
import { defaultSettings, type Req, type Settings } from '../model';
import type { Ctx } from '../workflow';
import type { Backend, Snapshot } from './types';

const KEY = 'it-prototype-data-v1';

interface Data {
  requests: Record<string, Req>;
  settings: Settings | null;
}

function load(): Data {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Data;
  } catch {
    /* ignore */
  }
  return { requests: {}, settings: null };
}

export function localBackend(): Backend {
  const listeners = new Set<(s: Snapshot) => void>();
  let channel: BroadcastChannel | null = null;
  try {
    channel = new BroadcastChannel(KEY);
  } catch {
    /* older browsers */
  }

  const emit = () => {
    const d = load();
    const snap: Snapshot = { requests: Object.values(d.requests), settings: d.settings };
    listeners.forEach((l) => l(snap));
  };
  channel?.addEventListener('message', emit);
  window.addEventListener('storage', (e) => e.key === KEY && emit());

  const save = (d: Data) => {
    localStorage.setItem(KEY, JSON.stringify(d));
    channel?.postMessage('changed');
    emit();
  };

  return {
    mode: 'local',
    subscribe(cb) {
      listeners.add(cb);
      const d = load();
      if (!d.settings) {
        d.settings = defaultSettings(Date.now());
        save(d);
      } else cb({ requests: Object.values(d.requests), settings: d.settings });
      return () => listeners.delete(cb);
    },
    async transact(id, actor, fn) {
      const d = load();
      const settings = d.settings ?? defaultSettings(Date.now());
      const c: Ctx = {
        req: id ? (structuredClone(d.requests[id]) ?? null) : null,
        settings: structuredClone(settings),
        now: Date.now(),
        actor,
      };
      fn(c);
      // Drop undefined fields, as the online store does.
      if (c.req) d.requests[c.req.id] = JSON.parse(JSON.stringify(c.req));
      d.settings = JSON.parse(JSON.stringify(c.settings));
      save(d);
      return c;
    },
    async reset() {
      save({ requests: {}, settings: defaultSettings(Date.now()) });
    },
  };
}
