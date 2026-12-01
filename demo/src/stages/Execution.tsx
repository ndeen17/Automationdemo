import { useEffect, useRef, useState } from 'react';
import { REF } from '../data';
import { useDemo } from '../context';
import { Actions, Msg, StageShell } from '../ui';

const CHECKS = [
  'Confirm authorisation and setup',
  'Confirm Sample Resource 07 is ready',
  'Carry out the test to procedure',
  'Confirm records are complete',
];

type Phase = 'checklist' | 'missing' | 'complete';

export function readings(unusual: boolean) {
  return [
    { name: 'Sample measure A', value: '92', source: 'Instrument SR-07 (sample)' },
    { name: 'Sample measure B', value: unusual ? '9' : '3', source: 'Instrument SR-07 (sample)' },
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
    addLog('System', 'Guided checklist released at start time', 0);
  }, [addLog, setClock, run.slotDay]);

  function capture() {
    addLog('Test team', 'Test carried out to procedure; checklist complete', 95);
    addLog('System', 'Results captured from Instrument SR-07 and logs', 1);
    if (has('missingData') && !run.retest) {
      addLog('System', 'Data incomplete: Sample measure B missing. Retest flagged; original record kept', 1, true);
      addLog('System', 'Test team and scheduler notified', 1, true);
      setPhase('missing');
      return;
    }
    addLog('System', 'Data complete', 1);
    setPhase('complete');
  }

  function retest() {
    setRun({ retest: true });
    addLog('Test team', 'Retest carried out (attempt 2)', 70, true);
    addLog('System', 'Results captured from Instrument SR-07; data complete', 1);
    setPhase('complete');
  }

  function submit() {
    addLog('System', 'Time-stamped results submitted for analysis', 1);
    next();
  }

  const allTicked = ticked.every(Boolean);
  const active = phase === 'checklist' ? (allTicked ? 3 : 2) : phase === 'missing' ? 4 : 5;
  const values = readings(scenario.unusual);
  const t = `Day ${run.slotDay}, 11:3`;

  return (
    <StageShell
      idx={2}
      role="Test team"
      title={phase === 'checklist' ? 'Guided checklist' : 'Results captured'}
      sub={`${REF} · ${run.team} · ${run.slot}`}
      active={active}
      exceptionAt={phase === 'missing' ? 4 : undefined}
      showException={phase === 'missing' || run.retest}
    >
      {phase === 'checklist' && (
        <>
          <p>Tick each step as it is done. Results then come straight from the instrument; nothing is typed in again.</p>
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
              Finish test and capture results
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
              <th>Attempt</th>
              <th>Measure</th>
              <th>Value</th>
              <th>Source</th>
              <th>Captured</th>
            </tr>
          </thead>
          <tbody>
            {(phase === 'missing' || run.retest) &&
              values.map((v, i) => (
                <tr key={`a1${i}`} className="muted">
                  <td>1 (kept)</td>
                  <td>{v.name}</td>
                  <td>{i === 1 ? <b className="red">No data</b> : v.value}</td>
                  <td>{v.source}</td>
                  <td>{t}1</td>
                </tr>
              ))}
            {phase === 'complete' &&
              values.map((v, i) => (
                <tr key={`a2${i}`}>
                  <td>{run.retest ? 2 : 1}</td>
                  <td>{v.name}</td>
                  <td>{v.value}</td>
                  <td>{v.source}</td>
                  <td>{run.retest ? `Day ${run.slotDay}, 12:4${i}` : `${t}${i + 1}`}</td>
                </tr>
              ))}
          </tbody>
        </table>
      )}

      {phase === 'missing' && (
        <>
          <Msg tone="warn">
            <b>Data incomplete.</b> The instrument link dropped during the test (sample). A retest has been flagged, the
            original record is kept, and the test team and scheduler have been notified.
          </Msg>
          <Actions>
            <button onClick={retest}>Run the retest</button>
          </Actions>
        </>
      )}

      {phase === 'complete' && (
        <>
          <Msg tone="ok">Data complete. Each result is time-stamped and linked to its source.</Msg>
          <Actions>
            <button onClick={submit}>Submit results for analysis →</button>
          </Actions>
        </>
      )}
    </StageShell>
  );
}
