import type { Req, Settings } from '../model';
import type { Ctx } from '../workflow';

export interface Snapshot {
  requests: Req[];
  settings: Settings | null;
}

export interface Backend {
  mode: 'local';
  subscribe(cb: (s: Snapshot) => void, onError: (e: Error) => void): () => void;
  /** Runs fn against the latest data for request `id` (or none) and saves the result atomically. */
  transact(id: string | null, actor: string, fn: (c: Ctx) => void): Promise<Ctx>;
  reset(): Promise<void>;
}
