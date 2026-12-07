import { localBackend } from './local';
import type { Backend } from './types';

// Data is saved in the browser the prototype is opened in.
export function createBackend(): Backend {
  return localBackend();
}

export type { Backend, Snapshot } from './types';
