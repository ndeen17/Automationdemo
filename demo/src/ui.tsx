import { useState, type ReactNode } from 'react';
import { STAGES, ago, fmtDay, greeting, isLate, meLabel, nextStep, stageOf, statusText, waitingOn, type Me, type Req } from './model';
import { useStore } from './store';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Inbox,
  Info,
  ROLE_ICONS,
  Sparkles,
  User,
  XCircle,
  Zap,
  type LucideIcon,
} from './icons';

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

/** Six small dots showing how far a request has got. */
export function MiniProgress({ r }: { r: Req }) {
  const at = stageOf(r.status);
  const closed = r.status === 'closed';
  const late = isLate(r);
  return (
    <span className="mini-progress" aria-label={`Step ${Math.min(at + 1, 6)} of 6: ${STAGES[at]}`}>
      {STAGES.map((s, i) => (
        <i key={s} className={closed || i < at ? 'done' : i === at && r.status !== 'withdrawn' ? (late ? 'late' : 'now') : ''} />
      ))}
    </span>
  );
}

/**
 * Requests as a clickable table. With `me`, the last-but-one column shows what that person should do next;
 * otherwise it shows who the request is waiting on.
 */
export function RequestTable({
  list,
  empty,
  showWaiting = true,
  me,
  extra,
}: {
  list: Req[];
  empty: ReactNode;
  showWaiting?: boolean;
  me?: Me;
  extra?: { head: string; cell: (r: Req) => ReactNode };
}) {
  const { now } = useStore();
  if (!list.length) return <Empty>{empty}</Empty>;
  return (
    <div className="table-wrap">
      <table className="grid clickable">
        <thead>
          <tr>
            <th>Reference</th>
            <th>Progress</th>
            <th>Status</th>
            {me ? <th>Next step</th> : showWaiting && <th>Waiting on</th>}
            {extra && <th>{extra.head}</th>}
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          {list.map((r) => (
            <tr key={r.id} onClick={() => (location.hash = `/r/${r.id}`)}>
              <td>
                <a href={`#/r/${r.id}`}>{r.id}</a>
                <div className="small muted">
                  {r.unit} · {r.testType}
                </div>
              </td>
              <td>
                <MiniProgress r={r} />
              </td>
              <td>
                <StatusPill r={r} />
              </td>
              {me ? (
                <td>
                  <span className="next-step">
                    {nextStep(r, me)} <ArrowRight />
                  </span>
                </td>
              ) : (
                showWaiting && <td>{waitingOn(r)}</td>
              )}
              {extra && <td>{extra.cell(r)}</td>}
              <td className="small muted nowrap">{ago(r.updatedAt, now)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface TileDef {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: 'alert' | 'good';
  hint?: string;
}

/** Greeting, who is signed in, and the role's key numbers. */
export function DashHeader({ me, intro, tiles, action }: { me: Me; intro: string; tiles?: TileDef[]; action?: ReactNode }) {
  const { now } = useStore();
  const Icon = ROLE_ICONS[me.role];
  return (
    <section className="dash-head">
      <div className="dash-top">
        <span className="dash-role-icon">
          <Icon />
        </span>
        <div className="dash-hello">
          <span className="dash-date">{fmtDay(now)}</span>
          <h1>
            {greeting(now)}, {meLabel(me)}
          </h1>
          <p>{intro}</p>
        </div>
        {action && <div className="dash-action">{action}</div>}
      </div>
      {tiles && (
        <div className="dash-tiles">
          {tiles.map((t) => (
            <div key={t.label} className={`dash-tile ${t.tone ?? ''}`}>
              <span className="dash-tile-label">
                <t.icon /> {t.label}
              </span>
              <b>{t.value}</b>
              {t.hint && <span className="dash-tile-hint">{t.hint}</span>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/** Shown when there are no requests at all: offers to fill the prototype with examples. */
export function ExamplesPrompt() {
  const { requests, loadExamples } = useStore();
  const [busy, setBusy] = useState(false);
  if (requests.length) return null;
  return (
    <div className="examples-prompt">
      <Sparkles />
      <div>
        <b>No requests yet.</b> Fill the prototype with about ten example requests at different stages, so every role has
        something to see. Or start from scratch by signing in as a Requester.
      </div>
      <button
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await loadExamples();
          setBusy(false);
        }}
      >
        <Sparkles /> Fill with example requests
      </button>
    </div>
  );
}

export function useAction() {
  const { act } = useStore();
  return act;
}
