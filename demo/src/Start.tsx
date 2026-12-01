import { useState } from 'react';
import { STAGES, type ExceptionDef, type ExceptionId } from './data';
import type { Scenario } from './context';
import { Actions } from './ui';

interface Props {
  initial: Scenario;
  exceptions: ExceptionDef[];
  onStart: (s: Scenario) => void;
}

export default function Start({ initial, exceptions, onStart }: Props) {
  const [unusual, setUnusual] = useState(initial.unusual);
  const [picked, setPicked] = useState<ExceptionId[]>(initial.exceptions);

  const available = (e: ExceptionDef) => !e.unusualOnly || unusual;
  const toggle = (id: ExceptionId) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  function start() {
    onStart({ unusual, exceptions: picked.filter((id) => available(exceptions.find((e) => e.id === id)!)) });
  }

  return (
    <section className="card start">
      <h1>Integrity testing: what end-to-end automation could look like</h1>
      <p className="lead">
        Follow one fictitious request, <b>IT-DEMO-001</b>, through the six stages in the proposal. Each screen shows the
        proposal’s steps for that stage, and the audit trail builds up alongside as you go.
      </p>

      <ol className="overview">
        {STAGES.map((s, i) => (
          <li key={s.name}>
            <span className="num">{i + 1}</span>
            {s.name}
          </li>
        ))}
      </ol>

      <h3>1. Choose the result</h3>
      <div className="choices">
        <label className={`choice ${!unusual ? 'sel' : ''}`}>
          <input type="radio" name="sc" checked={!unusual} onChange={() => setUnusual(false)} />
          <span>
            <b>Routine result</b>
            All checks pass and the result is approved automatically under a sample policy.
          </span>
        </label>
        <label className={`choice ${unusual ? 'sel' : ''}`}>
          <input type="radio" name="sc" checked={unusual} onChange={() => setUnusual(true)} />
          <span>
            <b>Unusual result</b>
            An anomaly is flagged, an engineer records the cause, and two reviewers decide in parallel.
          </span>
        </label>
      </div>

      <h3>2. Add exception paths (optional)</h3>
      <p className="note">Each one adds a short detour at its stage. Leave them all off for the quickest run.</p>
      <div className="exc-list">
        {exceptions.map((e) => {
          const ok = available(e);
          return (
            <label key={e.id} className={`check ${ok ? '' : 'disabled'}`}>
              <input type="checkbox" disabled={!ok} checked={ok && picked.includes(e.id)} onChange={() => toggle(e.id)} />
              <span className="exc-stage">{STAGES[e.stage].name}</span>
              <span>
                {e.label}
                {!ok && <em> (unusual result only)</em>}
              </span>
            </label>
          );
        })}
      </div>
      <Actions>
        <button onClick={start}>Start the demo →</button>
        <button className="alt" onClick={() => setPicked(exceptions.map((e) => e.id))}>
          Select all exceptions
        </button>
        <button className="alt" onClick={() => setPicked([])}>
          Clear
        </button>
      </Actions>

      <p className="legend">
        Step labels follow the proposal: <span className="kind k-person">Person</span>{' '}
        <span className="kind k-system">System</span> <span className="kind k-decision">Decision</span>
      </p>
    </section>
  );
}
