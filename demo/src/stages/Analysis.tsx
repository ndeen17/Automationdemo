import { useEffect, useRef, useState } from 'react';
import { REF } from '../data';
import { useDemo } from '../context';
import { Actions, Msg, Rows, StageShell } from '../ui';
import { readings } from './Execution';

const DEFAULT_CAUSE = 'Reading above the sample limit; setup and instrument checked; retest not needed (sample)';

export default function Analysis() {
  const { scenario, addLog, run, setRun, next } = useDemo();
  const unusual = scenario.unusual;
  const [engineer, setEngineer] = useState(false);
  const [cause, setCause] = useState(DEFAULT_CAUSE);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    addLog('System', 'Loaded results and Sample Test Type 1 criteria', 1);
    addLog('System', 'Automated calculations run', 1);
    if (unusual) {
      addLog('System', 'Anomaly flagged: Sample measure B = 9 (limit 5 or less)', 1, true);
      addLog('System', 'Engineer alerted with the full record', 1, true);
    } else {
      addLog('System', 'Pass or fail rules applied: all checks passed', 1);
    }
  }, [addLog, unusual]);

  function send() {
    if (unusual) {
      setRun({ cause });
      addLog('Engineer', `Cause recorded: ${cause}`, 35, true);
    }
    addLog('System', 'Evaluated results sent to review', 1);
    next();
  }

  const v = readings(unusual);
  const results = (
    <table className="grid">
      <thead>
        <tr>
          <th>Check</th>
          <th>Criterion (sample)</th>
          <th>Result</th>
          <th>Outcome</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Sample measure A</td>
          <td>80 or more</td>
          <td>{v[0].value}</td>
          <td>
            <span className="pill pass">Pass</span>
          </td>
        </tr>
        <tr className={unusual ? 'flagrow' : ''}>
          <td>Sample measure B</td>
          <td>5 or less</td>
          <td>{v[1].value}</td>
          <td>{unusual ? <span className="pill fail">Flagged</span> : <span className="pill pass">Pass</span>}</td>
        </tr>
      </tbody>
    </table>
  );

  return (
    <StageShell
      idx={3}
      role={engineer ? 'Engineer' : 'System'}
      title={engineer ? 'Engineer investigation' : 'Automatic analysis'}
      sub={`${REF} · Criteria are made up for illustration.`}
      active={unusual ? (engineer ? 5 : 4) : 5}
      exceptionAt={unusual && !engineer ? 4 : undefined}
      showException={unusual}
    >
      {results}

      {!unusual && (
        <>
          <Msg tone="ok">All checks passed. No one had to re-key or recalculate anything.</Msg>
          <Actions>
            <button onClick={send}>Send to review →</button>
          </Actions>
        </>
      )}

      {unusual && !engineer && (
        <>
          <Msg tone="warn">
            <b>Anomaly flagged.</b> An engineer has been alerted and given the full record.
          </Msg>
          <Actions>
            <button onClick={() => setEngineer(true)}>Open as the engineer</button>
          </Actions>
        </>
      )}

      {unusual && engineer && (
        <>
          <h3>Full context, provided automatically</h3>
          <Rows
            rows={[
              ['Request', `${REF} · Sample Unit A · Sample Test Type 1`],
              ['Schedule', `${run.team} · Sample Resource 07 · ${run.slot}`],
              ['Attempts', run.retest ? '2 (attempt 1 kept: incomplete data)' : '1'],
              ['History', 'Previous Sample Test Type 1 results: all passed (sample)'],
            ]}
          />
          <label className="field">
            Recorded cause
            <input value={cause} onChange={(e) => setCause(e.target.value)} />
          </label>
          <p className="note">If needed, the engineer can trigger a retest here. This demo goes straight to review.</p>
          <Actions>
            <button onClick={send}>Record cause and send to review →</button>
          </Actions>
        </>
      )}
    </StageShell>
  );
}
