import { useEffect, type ReactNode } from 'react';
import { STAGES } from './data';
import { useDemo } from './context';

export function Msg({ tone, children }: { tone: 'ok' | 'err' | 'warn' | 'info'; children: ReactNode }) {
  return <div className={`msg ${tone}`}>{children}</div>;
}

/** The five steps of a stage, showing progress and which ones happen automatically. */
export function StepRail({
  idx,
  active,
  problemAt,
  skipped = [],
}: {
  idx: number;
  active: number;
  problemAt?: number;
  skipped?: number[];
}) {
  return (
    <ol className="rail" aria-label="Steps in this stage">
      {STAGES[idx].steps.map((s, i) => {
        const n = i + 1;
        const state = skipped.includes(n)
          ? 'skip'
          : problemAt === n
            ? 'exc'
            : n < active || (problemAt && n < problemAt)
              ? 'done'
              : n === active
                ? 'now'
                : 'todo';
        return (
          <li key={n} className={`step ${state}`}>
            <span className="step-top">
              <span className="step-n">{state === 'done' ? '✓' : n}</span>
              <span className={s.auto ? 'who auto' : 'who person'}>{s.auto ? 'Automatic' : 'Person'}</span>
            </span>
            <span className="step-text">{s.text}</span>
            {state === 'skip' && <span className="skip-note">Not needed this time</span>}
          </li>
        );
      })}
    </ol>
  );
}

interface ShellProps {
  idx: number;
  role: string;
  title: string;
  sub?: ReactNode;
  active: number;
  problemAt?: number;
  skipped?: number[];
  children: ReactNode;
}

export function StageShell({ idx, role, title, sub, active, problemAt, skipped, children }: ShellProps) {
  const { setRole } = useDemo();
  useEffect(() => setRole(role), [role, setRole]);
  return (
    <section className="card">
      <div className="eyebrow">
        Step {idx + 1} of 6 · {STAGES[idx].name}
      </div>
      <h2>{title}</h2>
      {sub && <p className="sub">{sub}</p>}
      <StepRail idx={idx} active={active} problemAt={problemAt} skipped={skipped} />
      <div className="body">{children}</div>
    </section>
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
