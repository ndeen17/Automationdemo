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
  const all: [number, string, string, number][] = [
    [0, 'Requester', 'Request form submitted', 3],
    [0, 'System', 'Mandatory fields and attachment present; eligible; no duplicate found', 1],
    [0, 'System', `Test record created with reference ${REF}`, 1],
    [0, 'System', 'Requester notified; validated test order passed to scheduling', 1],
    [1, 'System', 'Read test type, priority and requirements', 30],
    [1, 'System', 'Matched: Test Team B, Sample Resource 07, Day 2, 10:00 to 12:00', 1],
    [1, 'System', 'Resources booked and calendar invites sent', 1],
    [1, 'Test team', 'Test Team B accepted the booking', 20],
    [2, 'System', 'Guided checklist released at start time', 0], // clock jumps to the Day 2 slot (see begin)
    [2, 'Test team', 'Test carried out to procedure; checklist complete', 95],
    [2, 'System', 'Results captured from Instrument SR-07 and logs', 1],
    [2, 'System', 'Data complete', 1],
    [2, 'System', 'Time-stamped results submitted for analysis', 1],
    [3, 'System', 'Loaded results and Sample Test Type 1 criteria', 1],
    [3, 'System', 'Automated calculations run', 1],
    ...(unusual
      ? ([
          [3, 'System', 'Anomaly flagged: Sample measure B = 9 (limit 5 or less)', 1],
          [3, 'Engineer', 'Cause recorded (sample)', 35],
        ] as [number, string, string, number][])
      : ([[3, 'System', 'Pass or fail rules applied: all checks passed', 1]] as [number, string, string, number][])),
    [3, 'System', 'Evaluated results sent to review', 1],
    ...(unusual
      ? ([
          [4, 'Reviewer 1', 'Finding confirmed', 180],
          [4, 'Reviewer 2', 'Finding confirmed', 60],
        ] as [number, string, string, number][])
      : ([[4, 'System', 'Risk Low: auto-approved under the sample routine policy', 2]] as [number, string, string, number][])),
    [4, 'System', 'Requester notified; outcome released to reporting', 1],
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
      <div className="banner" role="note">
        Concept mock-up · All data is fictitious · Not a working system
      </div>
      <header className="top">
        <div className="brand">
          <b>Integrity Testing Workflow</b>
          <span>End-to-end automation · concept</span>
        </div>
        <div className="top-right">
          {inRun && (
            <span className="viewing">
              Viewing as <b>{role}</b>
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
    <aside className="audit" aria-label="Audit trail">
      <div className="audit-head">
        <b>Audit trail</b>
        <span>{REF} · recorded automatically</span>
      </div>
      {log.length === 0 ? (
        <p className="note">Entries appear here as the request moves through the process.</p>
      ) : (
        <ol ref={list}>
          {log.map((e, i) => (
            <li key={i} className={e.exception ? 'exc' : ''}>
              <span className="when">
                {e.time} · {e.stage}
              </span>
              <span>
                <b>{e.actor}:</b> {e.text}
              </span>
            </li>
          ))}
        </ol>
      )}
      <p className="note small">Times are fictitious. Amber entries are exception paths.</p>
    </aside>
  );
}
