import { STAGES, isLate, isOpen, stageOf } from '../model';
import { useStore } from '../store';
import { Card, RequestTable } from '../ui';
import { Activity, AlertTriangle, CheckCircle2, LayoutDashboard, List, Zap, type LucideIcon } from '../icons';

export default function Overview() {
  const { requests } = useStore();
  const open = requests.filter(isOpen);
  const late = open.filter(isLate);
  const closed = requests.filter((r) => r.status === 'closed');
  const autoShare = closed.length ? Math.round((closed.filter((r) => r.autoApproved).length / closed.length) * 100) : null;
  const tiles: [string, string | number, LucideIcon][] = [
    ['In progress', open.length, Activity],
    ['Late or stuck', late.length, AlertTriangle],
    ['Closed', closed.length, CheckCircle2],
    ['Approved automatically', autoShare === null ? '—' : `${autoShare}%`, Zap],
  ];
  const byStage = STAGES.map((s, i) => ({ s, n: open.filter((r) => stageOf(r.status) === i).length }));
  const max = Math.max(1, ...byStage.map((b) => b.n));

  return (
    <>
      <Card icon={LayoutDashboard} title="Live overview" sub="Where every request is, right now. Updates by itself as people work.">
        <div className="tiles">
          {tiles.map(([k, v, Icon]) => (
            <div key={k} className={`tile ${k === 'Late or stuck' && late.length ? 'alert' : ''}`}>
              <span className="tile-label">
                <Icon /> {k}
              </span>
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
        <Card icon={AlertTriangle} title="Late or stuck" sub="Past a deadline, sent back, or waiting for a time.">
          <RequestTable list={late} empty="" />
        </Card>
      )}
      <Card icon={List} title="All requests">
        <RequestTable list={requests} empty="No requests yet. They appear here as soon as a requester asks for a test." />
      </Card>
    </>
  );
}
