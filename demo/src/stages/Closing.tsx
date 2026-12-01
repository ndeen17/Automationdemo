import { useEffect } from 'react';
import { REF, SUCCESS_MEASURES } from '../data';
import { useDemo } from '../context';
import { Actions, Msg } from '../ui';

export function Dashboard({ onMeasures }: { onMeasures: () => void }) {
  const { setRole, scenario } = useDemo();
  useEffect(() => setRole('Operations manager'), [setRole]);
  const tiles: [string, number][] = [
    ['Open requests', 12],
    ['Awaiting review', 3],
    ['Overdue', 1],
    ['Closed this month', 28],
  ];
  return (
    <section className="card">
      <div className="eyebrow">After closure</div>
      <h2>Live dashboard</h2>
      <p className="sub">
        Everyone sees the same live status. <b>The counts are made up</b> and are not performance claims.
      </p>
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
            <th>Stage</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>{REF}</td>
            <td>Reporting</td>
            <td>
              <span className="pill pass">Closed</span> {scenario.unusual ? 'finding confirmed' : 'passed'}
            </td>
          </tr>
          <tr>
            <td>IT-DEMO-002</td>
            <td>Scheduling</td>
            <td>
              <span className="pill neutral">On track</span>
            </td>
          </tr>
          <tr>
            <td>IT-DEMO-003</td>
            <td>Review</td>
            <td>
              <span className="pill fail">Overdue</span> escalated
            </td>
          </tr>
          <tr>
            <td>IT-DEMO-004</td>
            <td>Execution</td>
            <td>
              <span className="pill warn">Retest flagged</span>
            </td>
          </tr>
        </tbody>
      </table>
      <Actions>
        <button onClick={onMeasures}>How we will know it works →</button>
      </Actions>
    </section>
  );
}

export function Measures({ onRestart }: { onRestart: () => void }) {
  const { setRole } = useDemo();
  useEffect(() => setRole('Presenter'), [setRole]);
  return (
    <section className="card">
      <div className="eyebrow">From the proposal</div>
      <h2>Success measures</h2>
      <p className="sub">Baselines are captured in discovery; targets are agreed with stakeholders.</p>
      <table className="grid">
        <thead>
          <tr>
            <th>Measure</th>
            <th>Baseline</th>
            <th>Target</th>
          </tr>
        </thead>
        <tbody>
          {SUCCESS_MEASURES.map((m) => (
            <tr key={m}>
              <td>{m}</td>
              <td className="tbc">[TBC]</td>
              <td className="tbc">[TBC]</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Msg tone="info">
        <b>Decision requested:</b> endorse Phase 1 discovery and nominate a business owner.
      </Msg>
      <Actions>
        <button className="alt" onClick={onRestart}>
          Restart the demo
        </button>
      </Actions>
    </section>
  );
}
