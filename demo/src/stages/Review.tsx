import { useEffect, useRef, useState } from 'react';
import { REF } from '../data';
import { useDemo } from '../context';
import { Actions, Msg, Rows, StageShell } from '../ui';

type R2 = 'waiting' | 'reminded' | 'escalated' | 'done';

export default function Review() {
  const { scenario, has, addLog, setRun, next } = useDemo();
  const unusual = scenario.unusual;
  const lateReviewer = has('missedDeadline');
  const [r1, setR1] = useState(false);
  const [r2, setR2] = useState<R2>('waiting');
  const [released, setReleased] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (unusual) {
      addLog('System', 'Risk scored: High (anomaly on Sample measure B)', 1);
      addLog('System', 'Not routine: sent to Reviewer 1 and Reviewer 2 in parallel, due in 48 hours', 1, true);
    } else {
      addLog('System', 'Risk scored: Low (routine, all checks passed)', 1);
      addLog('System', 'Auto-approved under the sample routine policy; decision recorded', 1);
      addLog('System', 'Requester notified of the outcome', 1);
    }
  }, [addLog, unusual]);

  const bothDone = r1 && r2 === 'done';

  useEffect(() => {
    if (unusual && bothDone) addLog('System', 'Both decisions recorded; requester notified of the outcome', 1);
  }, [bothDone, unusual, addLog]);

  function release() {
    addLog('System', 'Approved outcome released to reporting', 1);
    setRun({ escalated: r2 === 'done' && lateReviewer });
    setReleased(true);
    next();
  }

  function confirm1() {
    setR1(true);
    addLog('Reviewer 1', 'Finding confirmed', 180, true);
  }
  function confirm2() {
    setR2('done');
    addLog(lateReviewer ? 'Review lead' : 'Reviewer 2', 'Finding confirmed', lateReviewer ? 45 : 240, true);
  }
  function passDeadline() {
    setR2('reminded');
    addLog('System', 'Reviewer 2 missed the 48-hour deadline: reminder sent', 48 * 60 - 180 + 5, true);
  }
  function escalate() {
    setR2('escalated');
    addLog('System', 'Still no decision after reminder: escalated to the review lead (sample)', 24 * 60, true);
  }

  if (!unusual) {
    return (
      <StageShell
        idx={4}
        role="System"
        title="Risk-based review"
        sub={`${REF} · Routine results are approved automatically; people review the exceptions.`}
        active={6}
      >
        <Rows
          rows={[
            ['Risk score', <span className="pill pass">Low</span>],
            ['Why', 'Routine test type; all checks passed; within the sample policy'],
            ['Decision', 'Auto-approved and recorded'],
          ]}
        />
        <Msg tone="info">The requester has been notified. The real approval policy must be agreed with compliance.</Msg>
        <Actions>
          <button disabled={released} onClick={release}>
            Release to reporting →
          </button>
        </Actions>
      </StageShell>
    );
  }

  const r2Cell = () => {
    if (r2 === 'done') return <span className="ok-text">✓ Confirmed{lateReviewer ? ' (by review lead after escalation)' : ''}</span>;
    if (!lateReviewer) return <button onClick={confirm2}>Confirm finding</button>;
    if (r2 === 'waiting')
      return (
        <button className="warnbtn" onClick={passDeadline}>
          Let the deadline pass
        </button>
      );
    if (r2 === 'reminded')
      return (
        <>
          <span className="red">Overdue · reminder sent</span>{' '}
          <button className="warnbtn" onClick={escalate}>
            Still no reply: escalate
          </button>
        </>
      );
    return (
      <>
        <span className="red">Escalated to review lead</span> <button onClick={confirm2}>Review lead confirms</button>
      </>
    );
  };

  return (
    <StageShell
      idx={4}
      role="Reviewers"
      title="Exception review"
      sub={`${REF} · Not routine, so no auto-approval. Two reviewers decide in parallel (sample setup).`}
      active={bothDone ? 5 : 2}
      exceptionAt={bothDone ? undefined : 2}
      skipped={bothDone ? [3] : []}
      showException
    >
      <Rows
        rows={[
          ['Risk score', <span className="pill fail">High</span>],
          ['Why', 'Sample measure B outside its limit'],
          ['Engineer’s cause', 'Provided with the record'],
          ['Deadline', '48 hours from assignment (sample)'],
        ]}
      />
      <table className="grid">
        <thead>
          <tr>
            <th>Reviewer</th>
            <th>Decision</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Reviewer 1</td>
            <td>{r1 ? <span className="ok-text">✓ Confirmed</span> : <button onClick={confirm1}>Confirm finding</button>}</td>
          </tr>
          <tr>
            <td>Reviewer 2</td>
            <td>{r2Cell()}</td>
          </tr>
        </tbody>
      </table>
      {bothDone ? (
        <Msg tone="ok">Both decisions recorded. The flow rejoins at step 4: requester notified.</Msg>
      ) : (
        <Msg tone="warn">Waiting for both decisions. Reminders and escalation follow if the deadline is missed.</Msg>
      )}
      <Actions>
        <button disabled={!bothDone || released} onClick={release}>
          Release to reporting →
        </button>
      </Actions>
    </StageShell>
  );
}
