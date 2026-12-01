import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EXCEPTIONS, REF, STAGES, type ExceptionId } from './data';
import {
  DAY,
  DemoContext,
  START_CLOCK,
  formatClock,
  initialRun,
  type Demo,
  type LogEntry,
  type RunData,
  type Scenario,
} from './context';
import Request from './stages/Request';
import Scheduling from './stages/Scheduling';
import Execution from './stages/Execution';
import Analysis from './stages/Analysis';
import Review from './stages/Review';
import Reporting from './stages/Reporting';
import { Dashboard, Measures } from './stages/Closing';
import Start from './Start';

const START = -1;
const DASHBOARD = 6;
const MEASURES = 7;
const STAGE_VIEWS = [Request, Scheduling, Execution, Analysis, Review, Reporting];

/** Main-path audit entries for stages skipped over when the presenter jumps ahead. */
function cannedLog(upTo: number, unusual: boolean): [number, string, string, number][] {
  type E = [number, string, string, number];
  const all: E[] = [
    [0, 'Requester', 'Sent the request form', 3],
    [0, 'System', 'Checked the form: complete and not a repeat', 1],
    [0, 'System', `Gave it reference number ${REF}`, 1],
    [0, 'System', 'Confirmed to the requester and passed it on for scheduling', 1],
    [1, 'System', 'Read what the test needs', 30],
    [1, 'System', 'Found Team B, Equipment 07, Day 2, 10:00 to 12:00', 1],
    [1, 'System', 'Booked it and sent calendar invites', 1],
    [1, 'Test team', 'Team B accepted the booking', 20],
    [2, 'System', 'Gave the team the checklist at the start time', 0], // clock jumps to the Day 2 slot (see begin)
    [2, 'Test team', 'Did the test and completed the checklist', 95],
    [2, 'System', 'Saved the results straight from Equipment 07', 1],
    [2, 'System', 'Checked all results are in', 1],
    [2, 'System', 'Sent the results for checking', 1],
    [3, 'System', 'Loaded the results and the rules for Test type 1', 1],
    [3, 'System', 'Did the calculations', 1],
    ...(unusual
      ? ([
          [3, 'System', 'Found a problem: Reading B is 9, the limit is 5', 1],
          [3, 'Engineer', 'Recorded the cause', 35],
        ] as E[])
      : ([[3, 'System', 'Compared results with the rules: all passed', 1]] as E[])),
    [3, 'System', 'Sent the results for approval', 1],
    ...(unusual
      ? ([
          [4, 'Approver 1', 'Confirmed the problem', 180],
          [4, 'Approver 2', 'Confirmed the problem', 60],
        ] as E[])
      : ([[4, 'System', 'Rated it routine and approved it automatically', 2]] as E[])),
    [4, 'System', 'Told the requester and passed it on for the report', 1],
  ];
  return all.filter(([s]) => s < upTo);
}

export default function App() {
  const [view, setView] = useState(START);
  const [scenario, setScenario] = useState<Scenario>({ unusual: false, exceptions: [] });
  const [log, setLog] = useState<LogEntry[]>([]);
  const [run, setRunState] = useState<RunData>(initialRun);
  const [role, setRole] = useState('Presenter');
  const [runId, setRunId] = useState(0);
  const clock = useRef(START_CLOCK);
  const stageRef = useRef(0);

  const addLog = useCallback<Demo['addLog']>((actor, text, minutes = 1, exception = false) => {
    clock.current += minutes;
    const entry: LogEntry = { time: formatClock(clock.current), stage: STAGES[stageRef.current].name, actor, text, exception };
    setLog((l) => [...l, entry]);
  }, []);

  const setClock = useCallback<Demo['setClock']>((day, hour, minute = 0) => {
    const t = (day - 1) * DAY + hour * 60 + minute;
    if (t > clock.current) clock.current = t;
  }, []);

  const setRun = useCallback((patch: Partial<RunData>) => setRunState((r) => ({ ...r, ...patch })), []);

  const goTo = useCallback((n: number) => {
    if (n >= 0 && n <= 5) stageRef.current = n;
    setView(n);
    window.scrollTo(0, 0);
  }, []);

  const begin = (scn: Scenario, at = 0) => {
    setScenario(scn);
    clock.current = START_CLOCK;
    const entries: LogEntry[] = cannedLog(at, scn.unusual).map(([s, actor, text, mins]) => {
      if (s === 2 && clock.current < DAY + 10 * 60) clock.current = DAY + 10 * 60;
      clock.current += mins;
      return { time: formatClock(clock.current), stage: STAGES[s].name, actor, text, exception: false };
    });
    setLog(entries);
    setRunState(initialRun());
    setRunId((x) => x + 1);
    goTo(at);
  };

  const has = useCallback((id: ExceptionId) => scenario.exceptions.includes(id), [scenario]);

  const demo: Demo = useMemo(
    () => ({ scenario, has, addLog, setClock, run, setRun, setRole, next: () => goTo(view + 1), log }),
    [scenario, has, addLog, setClock, run, setRun, goTo, view, log],
  );

  useEffect(() => {
    if (view === START) setRole('Presenter');
  }, [view]);

  const StageView = view >= 0 && view <= 5 ? STAGE_VIEWS[view] : null;
  const inRun = view !== START;

  return (
    <DemoContext.Provider value={demo}>
      <header className="top">
        <div className="brand">
          <b>Integrity Testing</b>
        </div>
        <div className="top-right">
          {inRun && view !== MEASURES && (
            <span className="viewing">
              {role === 'System' ? (
                <b>Automatic: no one needed</b>
              ) : (
                <>
                  Screen for: <b>{role}</b>
                </>
              )}
            </span>
          )}
          {inRun && (
            <button className="ghost" onClick={() => goTo(START)}>
              Restart
            </button>
          )}
        </div>
      </header>

      {inRun && (
        <nav className="stages" aria-label="Stages">
          {STAGES.map((s, i) => {
            const state = i < view ? 'done' : i === view ? 'on' : '';
            return (
              <button
                key={s.name}
                className={`stage-pill ${state}`}
                aria-current={i === view ? 'step' : undefined}
                title={`Jump to ${s.name}`}
                onClick={() => begin(scenario, i)}
              >
                <span className="num">{i < view ? '✓' : i + 1}</span> {s.name}
              </button>
            );
          })}
        </nav>
      )}

      <main className={inRun ? 'layout' : 'layout single'}>
        <div className="main-col">
          {view === START && (
            <Start initial={scenario} onStart={(s) => begin(s, 0)} exceptions={EXCEPTIONS} />
          )}
          {StageView && <StageView key={`${runId}-${view}`} />}
          {view === DASHBOARD && <Dashboard onMeasures={() => goTo(MEASURES)} />}
          {view === MEASURES && <Measures onRestart={() => goTo(START)} />}
        </div>
        {inRun && <AuditPanel log={log} />}
      </main>
    </DemoContext.Provider>
  );
}

function AuditPanel({ log }: { log: LogEntry[] }) {
  // Keep the newest entry visible by scrolling the list itself, never the page.
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [log.length]);
  return (
    <aside className="audit" aria-label="Activity record">
      <div className="audit-head">
        <b>Activity record</b>
        <span>Every step is saved automatically</span>
      </div>
      {log.length === 0 ? (
        <p className="note">Steps appear here as the request moves along.</p>
      ) : (
        <ol ref={list}>
          {log.map((e, i) => (
            <li key={i} className={e.exception ? 'exc' : ''}>
              <span className="when">{e.time}</span>
              <span>
                <b>{e.actor}:</b> {e.text}
              </span>
            </li>
          ))}
        </ol>
      )}
      <p className="note small">Yellow means something needed attention.</p>
    </aside>
  );
}
