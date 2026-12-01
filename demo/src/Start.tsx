import { useState } from 'react';
import { STAGES, type ExceptionDef, type ExceptionId } from './data';
import type { Scenario } from './context';

interface Props {
  initial: Scenario;
  exceptions: ExceptionDef[];
  onStart: (s: Scenario) => void;
}

export default function Start({ initial, exceptions, onStart }: Props) {
  const [problem, setProblem] = useState(initial.unusual);
  const [picked, setPicked] = useState<ExceptionId[]>(initial.exceptions);

  const available = (e: ExceptionDef) => !e.problemOnly || problem;
  const toggle = (id: ExceptionId) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  function start() {
    onStart({ unusual: problem, exceptions: picked.filter((id) => available(exceptions.find((e) => e.id === id)!)) });
  }

  return (
    <section className="card start">
      <h1>Integrity testing, made automatic</h1>
      <p className="lead">
        Today, each test is passed from person to person by hand. Work waits in inboxes, and it’s hard to know where
        anything is.
      </p>
      <p className="lead">
        This demo shows how one system could move a test from start to finish on its own. It brings people in only
        when they’re needed and keeps a record of every step.
      </p>

      <ol className="journey">
        {STAGES.map((s, i) => (
          <li key={s.name}>
            <span className="num">{i + 1}</span>
            <span>
              <b>{s.name}</b>
              {s.blurb}
            </span>
          </li>
        ))}
      </ol>

      <h3>Pick an example</h3>
      <div className="choices">
        <label className={`choice ${!problem ? 'sel' : ''}`}>
          <input type="radio" name="sc" checked={!problem} onChange={() => setProblem(false)} />
          <span>
            <b>Everything passes</b>
            The system handles it all. No one needs to step in.
          </span>
        </label>
        <label className={`choice ${problem ? 'sel' : ''}`}>
          <input type="radio" name="sc" checked={problem} onChange={() => setProblem(true)} />
          <span>
            <b>A problem is found</b>
            An engineer looks into it, and two people approve the result.
          </span>
        </label>
      </div>

      <details className="extras">
        <summary>Extra situations to show (optional){picked.length > 0 && ` · ${picked.length} chosen`}</summary>
        <p className="note">Each one adds a short detour showing how the system handles it.</p>
        {exceptions.map((e) => {
          const ok = available(e);
          return (
            <label key={e.id} className={`check ${ok ? '' : 'disabled'}`}>
              <input type="checkbox" disabled={!ok} checked={ok && picked.includes(e.id)} onChange={() => toggle(e.id)} />
              <span>
                {e.label}
                {!ok && <em> (only with “A problem is found”)</em>}
              </span>
            </label>
          );
        })}
        <div className="extras-links">
          <button className="link" onClick={() => setPicked(exceptions.map((e) => e.id))}>
            Choose all
          </button>
          <button className="link" onClick={() => setPicked([])}>
            Clear
          </button>
        </div>
      </details>

      <div className="actions">
        <button className="big" onClick={start}>
          Start the demo →
        </button>
      </div>
      <p className="note small">Takes about 5 minutes. All names and numbers are examples.</p>
    </section>
  );
}
