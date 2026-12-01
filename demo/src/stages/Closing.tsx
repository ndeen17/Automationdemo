import { useEffect } from 'react';
import { REF, SUCCESS_MEASURES } from '../data';
import { useDemo } from '../context';
import { Actions, Msg } from '../ui';

export function Dashboard({ onMeasures }: { onMeasures: () => void }) {
  const { setRole, scenario } = useDemo();
  useEffect(() => setRole('Manager'), [setRole]);
  const tiles: [string, number][] = [
    ['In progress', 12],
    ['Waiting for approval', 3],
    ['Late', 1],
    ['Closed this month', 28],
  ];
  return (
    <section className="card">
      <div className="eyebrow">For managers</div>
      <h2>Live overview</h2>
      <p className="sub">Managers can see where every test is, at any time, without chasing anyone.</p>
      <div className="tiles">
        {tiles.map(([k, v]) => (
          <div className="tile" key={k}>
            <span>{k}</span>
            <b>{v}</b>
          </div>
        ))}
      </div>
      <table className="grid">
        <thead>
          <tr>
            <th>Reference</th>
            <th>Where it is</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>{REF}</td>
            <td>Report</td>
            <td>
              <span className="pill pass">Closed</span> {scenario.unusual ? 'problem confirmed' : 'passed'}
            </td>
          </tr>
          <tr>
            <td>IT-DEMO-002</td>
            <td>Scheduling</td>
            <td>
              <span className="pill neutral">On time</span>
            </td>
          </tr>
          <tr>
            <td>IT-DEMO-003</td>
            <td>Approval</td>
            <td>
              <span className="pill fail">Late</span> passed to manager
            </td>
          </tr>
          <tr>
            <td>IT-DEMO-004</td>
            <td>Testing</td>
            <td>
              <span className="pill warn">Being repeated</span>
            </td>
          </tr>
        </tbody>
      </table>
      <p className="note small">The numbers are examples.</p>
      <Actions>
        <button onClick={onMeasures}>Next: how we’ll know it works →</button>
      </Actions>
    </section>
  );
}

export function Measures({ onRestart }: { onRestart: () => void }) {
  const { setRole } = useDemo();
  useEffect(() => setRole('Everyone'), [setRole]);
  return (
    <section className="card">
      <div className="eyebrow">What’s next</div>
      <h2>How we’ll know it works</h2>
      <p className="sub">First we measure how things work today. Then we agree the targets together.</p>
      <table className="grid">
        <thead>
          <tr>
            <th>What we’ll measure</th>
            <th>Today</th>
            <th>Target</th>
          </tr>
        </thead>
        <tbody>
          {SUCCESS_MEASURES.map((m) => (
            <tr key={m}>
              <td>{m}</td>
              <td className="tbc">To be measured</td>
              <td className="tbc">To be agreed</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Msg tone="info">
        <b>The next step:</b> approve a first phase to map how testing works today and agree the targets, and name a
        business owner to lead it.
      </Msg>
      <Actions>
        <button className="alt" onClick={onRestart}>
          Start again
        </button>
      </Actions>
    </section>
  );
}
