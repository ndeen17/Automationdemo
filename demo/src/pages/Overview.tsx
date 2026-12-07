import { STAGES, isLate, isOpen, stageOf } from '../model';
import { useStore } from '../store';
import { Card, RequestTable } from '../ui';

export default function Overview() {
  const { requests } = useStore();
  const open = requests.filter(isOpen);
  const late = open.filter(isLate);
  const closed = requests.filter((r) => r.status === 'closed');
  const autoShare = closed.length ? Math.round((closed.filter((r) => r.autoApproved).length / closed.length) * 100) : null;
  const tiles: [string, string | number][] = [
    ['In progress', open.length],
    ['Late or stuck', late.length],
    ['Closed', closed.length],
    ['Approved automatically', autoShare === null ? '—' : `${autoShare}%`],
  ];
  const byStage = STAGES.map((s, i) => ({ s, n: open.filter((r) => stageOf(r.status) === i).length }));
  const max = Math.max(1, ...byStage.map((b) => b.n));

  return (
    <>
      <Card title="Live overview" sub="Where every request is, right now. Updates by itself as people work.">
        <div className="tiles">
          {tiles.map(([k, v]) => (
            <div key={k} className={`tile ${k === 'Late or stuck' && late.length ? 'alert' : ''}`}>
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
        </div>
        <h3>Open requests by step</h3>
        <div className="bars">
          {byStage.map((b) => (
            <div key={b.s} className="bar-row">
              <span>{b.s}</span>
              <span className="bar">
                <span style={{ width: `${(b.n / max) * 100}%` }} />
              </span>
              <b>{b.n}</b>
            </div>
          ))}
        </div>
      </Card>
      {late.length > 0 && (
        <Card title="Late or stuck" sub="Past a deadline, sent back, or waiting for a time.">
          <RequestTable list={late} empty="" />
        </Card>
      )}
      <Card title="All requests">
        <RequestTable list={requests} empty="No requests yet. They appear here as soon as a requester asks for a test." />
      </Card>
    </>
  );
}
