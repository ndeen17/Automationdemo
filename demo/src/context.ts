import { createContext, useContext } from 'react';
import type { ExceptionId } from './data';

export interface Scenario {
  unusual: boolean;
  exceptions: ExceptionId[];
}

export interface LogEntry {
  time: string;
  stage: string;
  actor: string;
  text: string;
  exception: boolean;
}

/** Facts about the fictitious request that later stages need. */
export interface RunData {
  team: string;
  slotDay: number;
  slot: string;
  revisedDate: boolean;
  retest: boolean;
  cause: string;
  escalated: boolean;
  reportVersion: number;
  queried: boolean;
}

export const initialRun = (): RunData => ({
  team: 'Test Team B',
  slotDay: 2,
  slot: 'Day 2, 10:00 to 12:00',
  revisedDate: false,
  retest: false,
  cause: '',
  escalated: false,
  reportVersion: 1,
  queried: false,
});

export interface Demo {
  scenario: Scenario;
  has: (id: ExceptionId) => boolean;
  /** Adds an audit entry, moving the fictitious clock forward by `minutes`. */
  addLog: (actor: string, text: string, minutes?: number, exception?: boolean) => void;
  setClock: (day: number, hour: number, minute?: number) => void;
  run: RunData;
  setRun: (patch: Partial<RunData>) => void;
  setRole: (role: string) => void;
  next: () => void;
  log: LogEntry[];
}

export const DemoContext = createContext<Demo | null>(null);

export function useDemo(): Demo {
  const d = useContext(DemoContext);
  if (!d) throw new Error('DemoContext missing');
  return d;
}

export const DAY = 24 * 60;
export const START_CLOCK = 9 * 60; // Day 1, 09:00

export function formatClock(mins: number): string {
  const day = Math.floor(mins / DAY) + 1;
  const m = mins % DAY;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `Day ${day}, ${hh}:${mm}`;
}
