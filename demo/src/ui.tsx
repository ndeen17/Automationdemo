import { useEffect, type ReactNode } from 'react';
import { STAGES } from './data';
import { useDemo } from './context';

export function Msg({ tone, children }: { tone: 'ok' | 'err' | 'warn' | 'info'; children: ReactNode }) {
  return <div className={`msg ${tone}`}>{children}</div>;
}

/** Shows the deck's five steps for a stage, with progress. */
export function StepRail({
  idx,
  active,
  exceptionAt,
  skipped = [],
}: {
  idx: number;
  active: number;
  exceptionAt?: number;
  skipped?: number[];
}) {
  return (
    <ol className="rail" aria-label="Steps in this stage, from the proposal">
      {STAGES[idx].steps.map((s, i) => {
        const n = i + 1;
        const state = skipped.includes(n)
          ? 'skip'
          : exceptionAt === n
            ? 'exc'
            : n < active || (exceptionAt && n < exceptionAt)
              ? 'done'
              : n === active
                ? 'now'
                : 'todo';
        return (
          <li key={n} className={`step ${state}`}>
            <span className={`kind k-${s.kind.toLowerCase()}`}>
              {state === 'done' ? '✓' : n} · {s.kind}
            </span>
            <span className="step-text">{s.text}</span>
            {state === 'skip' && <span className="skip-note">Not used on this path</span>}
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
  exceptionAt?: number;
  skipped?: number[];
  showException?: boolean;
  children: ReactNode;
}

export function StageShell({ idx, role, title, sub, active, exceptionAt, skipped, showException, children }: ShellProps) {
  const { setRole } = useDemo();
  useEffect(() => setRole(role), [role, setRole]);
  const st = STAGES[idx];
  return (
    <section className="card">
      <div className="eyebrow">
        Stage {idx + 1} of 6 · {st.name}
      </div>
      <h2>{title}</h2>
      {sub && <p className="sub">{sub}</p>}
      <StepRail idx={idx} active={active} exceptionAt={exceptionAt} skipped={skipped} />
      <p className="tio">
        <span>
          <b>Trigger:</b> {st.trigger}
        </span>
        <span>
          <b>Output:</b> {st.output}
        </span>
      </p>
      {showException && (
        <div className="exc-box">
          <b>Exception path (from the proposal):</b> {st.exception}
        </div>
      )}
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

export function Tag({ children }: { children: ReactNode }) {
  return <span className="tag">{children}</span>;
}
