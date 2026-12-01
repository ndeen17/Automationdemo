import { useEffect, useRef, useState } from 'react';
import { useDemo } from '../context';
import { Actions, Msg, StageShell } from '../ui';

const CHECKS = ['Set-up is approved', 'Equipment 07 is ready', 'Test done the standard way', 'Records are complete'];

type Phase = 'checklist' | 'missing' | 'complete';

export function readings(problem: boolean) {
  return [
    { name: 'Reading A', value: '92' },
    { name: 'Reading B', value: problem ? '9' : '3' },
  ];
}

export default function Execution() {
  const { has, scenario, addLog, setClock, run, setRun, next } = useDemo();
  const [ticked, setTicked] = useState<boolean[]>(CHECKS.map(() => false));
  const [phase, setPhase] = useState<Phase>('checklist');
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    setClock(run.slotDay, 10, 0);
    addLog('System', 'Gave the team the checklist at the start time', 0);
  }, [addLog, setClock, run.slotDay]);

  function capture() {
    addLog('Test team', 'Did the test and completed the checklist', 95);
    addLog('System', 'Saved the results straight from Equipment 07', 1);
    if (has('missingData') && !run.retest) {
      addLog('System', 'Reading B didn’t come through: the test will be repeated, first try kept', 1, true);
      addLog('System', 'Told the team and the scheduler', 1, true);
      setPhase('missing');
      return;
    }
    addLog('System', 'Checked all results are in', 1);
    setPhase('complete');
  }

  function retest() {
    setRun({ retest: true });
    addLog('Test team', 'Repeated the test', 70, true);
    addLog('System', 'Saved the results; all are in', 1);
    setPhase('complete');
  }

  function submit() {
    addLog('System', 'Sent the results for checking', 1);
    next();
  }

  const allTicked = ticked.every(Boolean);
  const values = readings(scenario.unusual);
  const showTries = phase === 'missing' || run.retest;

  return (
    <StageShell
      idx={2}
      role="Test team"
      title={phase === 'checklist' ? 'Do the test' : 'Results saved'}
      sub="Results go straight from the equipment into the system. Nothing is typed in by hand."
      active={phase === 'checklist' ? (allTicked ? 3 : 2) : phase === 'missing' ? 4 : 5}
      problemAt={phase === 'missing' ? 4 : undefined}
    >
      {phase === 'checklist' && (
        <>
          <p>
            {run.team} · {run.slot}. Tick each item as it’s done.
          </p>
          <div className="checks">
            {CHECKS.map((c, i) => (
              <label key={c} className="check">
                <input
                  type="checkbox"
                  checked={ticked[i]}
                  onChange={() => setTicked((t) => t.map((v, j) => (j === i ? !v : v)))}
                />
                {c}
              </label>
            ))}
          </div>
          <Actions>
            <button disabled={!allTicked} onClick={capture}>
              Finish test
            </button>
            {!allTicked && (
              <button className="alt" onClick={() => setTicked(CHECKS.map(() => true))}>
                Tick all
              </button>
            )}
          </Actions>
        </>
      )}

      {phase !== 'checklist' && (
        <table className="grid">
          <thead>
            <tr>
              {showTries && <th>Try</th>}
              <th>Reading</th>
              <th>Result</th>
              <th>Saved at</th>
            </tr>
          </thead>
          <tbody>
            {showTries &&
              values.map((v, i) => (
                <tr key={`a${i}`} className="muted">
                  <td>1st (kept)</td>
                  <td>{v.name}</td>
                  <td>{i === 1 ? <b className="red">Missing</b> : v.value}</td>
                  <td>Day {run.slotDay}, 11:3{i + 1}</td>
                </tr>
              ))}
            {phase === 'complete' &&
              values.map((v, i) => (
                <tr key={`b${i}`}>
                  {showTries && <td>2nd</td>}
                  <td>{v.name}</td>
                  <td>{v.value}</td>
                  <td>
                    Day {run.slotDay}, {run.retest ? `12:4${i + 1}` : `11:3${i + 1}`}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      )}

      {phase === 'missing' && (
        <>
          <Msg tone="warn">
            <b>Reading B didn’t come through</b> because the connection dropped. The test will be repeated. The first try
            stays on record, and the team and scheduler have been told.
          </Msg>
          <Actions>
            <button onClick={retest}>Repeat the test</button>
          </Actions>
        </>
      )}

      {phase === 'complete' && (
        <>
          <Msg tone="ok">All results are in, each with the time it was saved.</Msg>
          <Actions>
            <button onClick={submit}>Next: checking →</button>
          </Actions>
        </>
      )}
    </StageShell>
  );
}
