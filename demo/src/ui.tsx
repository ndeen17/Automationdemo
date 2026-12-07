import type { ReactNode } from 'react';
import { STAGES, ago, isLate, stageOf, statusText, waitingOn, type Req } from './model';
import { useStore } from './store';
import { AlertTriangle, Check, CheckCircle2, Clock, Inbox, Info, User, XCircle, Zap, type LucideIcon } from './icons';

const TONE_ICON = { ok: CheckCircle2, err: XCircle, warn: AlertTriangle, info: Info };

export function Msg({ tone, children }: { tone: 'ok' | 'err' | 'warn' | 'info'; children: ReactNode }) {
  const Icon = TONE_ICON[tone];
  return (
    <div className={`msg ${tone}`} role={tone === 'err' ? 'alert' : undefined}>
      <Icon className="msg-icon" />
      <div>{children}</div>
    </div>
  );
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

export function Card({
  title,
  sub,
  children,
  right,
  icon: Icon,
}: {
  title?: ReactNode;
  sub?: ReactNode;
  children: ReactNode;
  right?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <section className="card">
      {(title || right) && (
        <div className="card-head">
          {title && (
            <h2 className="card-title">
              {Icon && (
                <span className="title-icon">
                  <Icon />
                </span>
              )}
              <span>{title}</span>
            </h2>
          )}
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
          <li key={s} className={state} aria-current={state === 'now' || state === 'late' ? 'step' : undefined}>
            <span className="dot">{state === 'done' ? <Check /> : state === 'late' ? <Clock /> : i + 1}</span>
            {s}
          </li>
        );
      })}
    </ol>
  );
}

export function StatusPill({ r }: { r: Req }) {
  const late = isLate(r);
  const tone =
    r.status === 'closed'
      ? 'pass'
      : r.status === 'withdrawn'
        ? 'neutral'
        : late
          ? 'fail'
          : r.status === 'engineer' || r.status === 'retest' || r.status === 'returned'
            ? 'warn'
            : 'info';
  const Icon = r.status === 'closed' ? CheckCircle2 : late ? Clock : tone === 'warn' ? AlertTriangle : null;
  return (
    <span className={`pill ${tone}`}>
      {Icon && <Icon />}
      {statusText(r)}
    </span>
  );
}

/** Lightning = done automatically by the system; person = done by someone; warning = needed attention. */
export function ActorIcon({ actor, flag }: { actor: string; flag?: boolean }) {
  const Icon = flag ? AlertTriangle : actor === 'System' ? Zap : User;
  const kind = flag ? 'flag' : actor === 'System' ? 'auto' : 'person';
  return (
    <span className={`actor-icon ${kind}`} title={flag ? 'Needed attention' : actor === 'System' ? 'Automatic' : 'Done by a person'}>
      <Icon />
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Inbox />
      <p>{children}</p>
    </div>
  );
}

export function RequestTable({ list, empty, showWaiting = true }: { list: Req[]; empty: ReactNode; showWaiting?: boolean }) {
  const { now } = useStore();
  if (!list.length) return <Empty>{empty}</Empty>;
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
              <td className="small muted nowrap">{ago(r.updatedAt, now)}</td>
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
