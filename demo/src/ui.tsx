import type { ReactNode } from 'react';
import { STAGES, ago, isLate, stageOf, statusText, waitingOn, type Req } from './model';
import { useStore } from './store';

export function Msg({ tone, children }: { tone: 'ok' | 'err' | 'warn' | 'info'; children: ReactNode }) {
  return <div className={`msg ${tone}`}>{children}</div>;
}

export function Rows({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return (
    <table className="kv">
      <tbody>
        {rows.map(([k, v], i) => (
          <tr key={i}>
            <th scope="row">{k}</th>
            <td>{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Actions({ children }: { children: ReactNode }) {
  return <div className="actions">{children}</div>;
}

export function Card({ title, sub, children, right }: { title?: ReactNode; sub?: ReactNode; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="card">
      {(title || right) && (
        <div className="card-head">
          {title && <h2>{title}</h2>}
          {right}
        </div>
      )}
      {sub && <p className="sub">{sub}</p>}
      {children}
    </section>
  );
}

/** Six-stage progress bar for a request. */
export function Progress({ r }: { r: Req }) {
  const at = stageOf(r.status);
  const done = r.status === 'closed';
  const ended = r.status === 'withdrawn';
  return (
    <ol className="progress" aria-label="Progress">
      {STAGES.map((s, i) => {
        const state = done || i < at ? 'done' : ended ? 'todo' : i === at ? (isLate(r) ? 'late' : 'now') : 'todo';
        return (
          <li key={s} className={state}>
            <span className="dot">{state === 'done' ? '✓' : i + 1}</span>
            {s}
          </li>
        );
      })}
    </ol>
  );
}

export function StatusPill({ r }: { r: Req }) {
  const tone =
    r.status === 'closed' ? 'pass' : r.status === 'withdrawn' ? 'neutral' : isLate(r) ? 'fail' : r.status === 'engineer' || r.status === 'retest' || r.status === 'returned' ? 'warn' : 'info';
  return <span className={`pill ${tone}`}>{statusText(r)}</span>;
}

export function RequestTable({ list, empty, showWaiting = true }: { list: Req[]; empty: ReactNode; showWaiting?: boolean }) {
  const { now } = useStore();
  if (!list.length) return <p className="empty">{empty}</p>;
  return (
    <div className="table-wrap">
      <table className="grid clickable">
        <thead>
          <tr>
            <th>Reference</th>
            <th>Test</th>
            <th>Status</th>
            {showWaiting && <th>Waiting on</th>}
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          {list.map((r) => (
            <tr key={r.id} onClick={() => (location.hash = `/r/${r.id}`)}>
              <td>
                <a href={`#/r/${r.id}`}>{r.id}</a>
                <div className="small muted">{r.unit}</div>
              </td>
              <td>{r.testType}</td>
              <td>
                <StatusPill r={r} />
              </td>
              {showWaiting && <td>{waitingOn(r)}</td>}
              <td className="small muted">{ago(r.updatedAt, now)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function useAction() {
  const { act } = useStore();
  return act;
}
