import { useEffect, useRef, useState } from 'react';
import { useDemo } from '../context';
import { Actions, Msg, Rows, StageShell } from '../ui';

type Second = 'waiting' | 'reminded' | 'passedUp' | 'done';

export default function Review() {
  const { scenario, has, addLog, setRun, next } = useDemo();
  const problem = scenario.unusual;
  const late = has('missedDeadline');
  const [first, setFirst] = useState(false);
  const [second, setSecond] = useState<Second>('waiting');
  const [released, setReleased] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (problem) {
      addLog('System', 'Rated it serious: not routine, so people must decide', 1);
      addLog('System', 'Sent to Approver 1 and Approver 2 at the same time, 48 hours to reply', 1, true);
    } else {
      addLog('System', 'Rated it routine: everything passed', 1);
      addLog('System', 'Approved it automatically and recorded the decision', 1);
      addLog('System', 'Told the requester', 1);
    }
  }, [addLog, problem]);

  const bothDone = first && second === 'done';

  useEffect(() => {
    if (problem && bothDone) addLog('System', 'Both approved: told the requester', 1);
  }, [bothDone, problem, addLog]);

  function release() {
    addLog('System', 'Passed it on for the report', 1);
    setRun({ escalated: late });
    setReleased(true);
    next();
  }

  if (!problem) {
    return (
      <StageShell
        idx={4}
        role="System"
        title="Approved automatically"
        sub="Routine results that pass are approved without waiting for anyone."
        active={6}
      >
        <Rows
          rows={[
            ['How serious?', <span className="pill pass">Routine</span>],
            ['Why', 'Everything passed'],
            ['Decision', 'Approved automatically'],
          ]}
        />
        <Msg tone="info">The requester has been told. People only step in when something is unusual.</Msg>
        <Actions>
          <button disabled={released} onClick={release}>
            Next: report →
          </button>
        </Actions>
      </StageShell>
    );
  }

  const secondCell = () => {
    if (second === 'done') return <span className="ok-text">✓ Approved{late ? ' (by the manager)' : ''}</span>;
    if (!late)
      return (
        <button
          onClick={() => {
            setSecond('done');
            addLog('Approver 2', 'Confirmed the problem', 240, true);
          }}
        >
          Approve
        </button>
      );
    if (second === 'waiting')
      return (
        <button
          className="warnbtn"
          onClick={() => {
            setSecond('reminded');
            addLog('System', 'Approver 2 missed the deadline: sent a reminder', 48 * 60 - 175, true);
          }}
        >
          Let the deadline pass
        </button>
      );
    if (second === 'reminded')
      return (
        <>
          <span className="red">Late · reminder sent</span>{' '}
          <button
            className="warnbtn"
            onClick={() => {
              setSecond('passedUp');
              addLog('System', 'Still no reply: passed it to the manager', 24 * 60, true);
            }}
          >
            Still no reply
          </button>
        </>
      );
    return (
      <>
        <span className="red">Passed to the manager</span>{' '}
        <button
          onClick={() => {
            setSecond('done');
            addLog('Manager', 'Confirmed the problem', 45, true);
          }}
        >
          Manager approves
        </button>
      </>
    );
  };

  return (
    <StageShell
      idx={4}
      role="Approvers"
      title="Two people approve"
      sub="This isn’t routine, so people decide. Both approvers get it at the same time, with 48 hours to reply."
      active={bothDone ? 4 : 2}
      problemAt={bothDone ? undefined : 2}
      skipped={bothDone ? [3] : []}
    >
      <table className="grid">
        <thead>
          <tr>
            <th>Approver</th>
            <th>Decision</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Approver 1</td>
            <td>
              {first ? (
                <span className="ok-text">✓ Approved</span>
              ) : (
                <button
                  onClick={() => {
                    setFirst(true);
                    addLog('Approver 1', 'Confirmed the problem', 180, true);
                  }}
                >
                  Approve
                </button>
              )}
            </td>
          </tr>
          <tr>
            <td>Approver 2</td>
            <td>{secondCell()}</td>
          </tr>
        </tbody>
      </table>
      {bothDone ? (
        <Msg tone="ok">Both have approved. The requester has been told.</Msg>
      ) : (
        <Msg tone="info">If someone doesn’t reply in time, they get a reminder. Then it goes to their manager.</Msg>
      )}
      <Actions>
        <button disabled={!bothDone || released} onClick={release}>
          Next: report →
        </button>
      </Actions>
    </StageShell>
  );
}
