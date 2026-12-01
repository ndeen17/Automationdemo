import { useEffect, useRef, useState } from 'react';
import { REF } from '../data';
import { useDemo } from '../context';
import { Actions, Msg, Rows, StageShell } from '../ui';
import { readings } from './Execution';

const DEFAULT_CAUSE = 'Reading above the limit. Set-up and equipment checked. No need to repeat the test.';

export default function Analysis() {
  const { scenario, addLog, run, setRun, next } = useDemo();
  const problem = scenario.unusual;
  const [engineer, setEngineer] = useState(false);
  const [cause, setCause] = useState(DEFAULT_CAUSE);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    addLog('System', 'Loaded the results and the rules for Test type 1', 1);
    addLog('System', 'Did the calculations', 1);
    if (problem) {
      addLog('System', 'Found a problem: Reading B is 9, the limit is 5', 1, true);
      addLog('System', 'Alerted an engineer and gave them the full history', 1, true);
    } else {
      addLog('System', 'Compared results with the rules: all passed', 1);
    }
  }, [addLog, problem]);

  function send() {
    if (problem) {
      setRun({ cause });
      addLog('Engineer', `Recorded the cause: ${cause}`, 35, true);
    }
    addLog('System', 'Sent the results for approval', 1);
    next();
  }

  const v = readings(problem);

  if (problem && engineer) {
    return (
      <StageShell
        idx={3}
        role="Engineer"
        title="The engineer looks into it"
        sub="Everything they need is already gathered for them."
        active={5}
      >
        <Rows
          rows={[
            ['Request', `${REF} · Unit A · Test type 1`],
            ['Booking', `${run.team} · Equipment 07 · ${run.slot}`],
            ['Tries', run.retest ? '2 (first try had a missing reading)' : '1'],
            ['Past results', 'All passed before'],
          ]}
        />
        <label className="field">
          What caused it?
          <input value={cause} onChange={(e) => setCause(e.target.value)} />
        </label>
        <Actions>
          <button onClick={send}>Save and send for approval →</button>
        </Actions>
      </StageShell>
    );
  }

  return (
    <StageShell
      idx={3}
      role="System"
      title="Check the results"
      sub="The system compares each result with the rules. No one has to work it out by hand."
      active={problem ? 4 : 5}
      problemAt={problem ? 4 : undefined}
    >
      <table className="grid">
        <thead>
          <tr>
            <th>Reading</th>
            <th>Rule</th>
            <th>Result</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Reading A</td>
            <td>80 or more</td>
            <td>{v[0].value}</td>
            <td>
              <span className="pill pass">Pass</span>
            </td>
          </tr>
          <tr className={problem ? 'flagrow' : ''}>
            <td>Reading B</td>
            <td>5 or less</td>
            <td>{v[1].value}</td>
            <td>{problem ? <span className="pill fail">Problem</span> : <span className="pill pass">Pass</span>}</td>
          </tr>
        </tbody>
      </table>

      {problem ? (
        <>
          <Msg tone="warn">
            <b>Reading B is over the limit.</b> An engineer has been alerted automatically.
          </Msg>
          <Actions>
            <button onClick={() => setEngineer(true)}>See the engineer’s screen</button>
          </Actions>
        </>
      ) : (
        <>
          <Msg tone="ok">Everything passed.</Msg>
          <Actions>
            <button onClick={send}>Next: approval →</button>
          </Actions>
        </>
      )}
    </StageShell>
  );
}
