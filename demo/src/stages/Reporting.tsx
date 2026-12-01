import { useEffect, useRef, useState } from 'react';
import { REF } from '../data';
import { useDemo } from '../context';
import { Actions, Msg, Rows, StageShell } from '../ui';

type Phase = 'review' | 'question' | 'answered' | 'closed';

const QUESTION = 'Which equipment was used?';
const ANSWER = 'Equipment 07, checked and in date.';

export default function Reporting() {
  const { scenario, has, addLog, run, setRun, next } = useDemo();
  const problem = scenario.unusual;
  const [phase, setPhase] = useState<Phase>('review');
  const [version, setVersion] = useState(1);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    addLog('System', 'Created the report', 2);
    addLog('System', 'Sent the report to the requester and updated the overview', 1);
  }, [addLog]);

  const mustAsk = has('query') && version === 1;

  function ask() {
    addLog('Requester', `Asked: “${QUESTION}”`, 90, true);
    addLog('System', 'Sent the question to the test team', 1, true);
    setPhase('question');
  }
  function answer() {
    addLog('Test team', `Answered: “${ANSWER}”`, 60, true);
    addLog('System', 'Updated the report to version 2 (version 1 kept)', 1, true);
    setVersion(2);
    setRun({ reportVersion: 2, queried: true });
    setPhase('answered');
  }
  function close() {
    addLog('Requester', 'Read the report: no questions', version === 1 ? 90 : 30);
    addLog('System', 'Filed the record and closed the request', 1);
    setPhase('closed');
  }

  const approvedBy = problem ? (run.escalated ? 'Approver 1 and the manager' : 'Approver 1 and Approver 2') : 'Automatically';

  if (phase === 'closed') {
    return (
      <StageShell idx={5} role="Requester" title="Request closed" sub="Filed and closed automatically." active={6}>
        <Msg tone="ok">
          Done. From request to report, every step was recorded automatically. You can see it in the activity record.
        </Msg>
        <Actions>
          <button onClick={next}>See the live overview →</button>
        </Actions>
      </StageShell>
    );
  }

  return (
    <StageShell
      idx={5}
      role={phase === 'question' ? 'Test team' : 'Requester'}
      title="The report"
      sub="Created automatically and sent to the requester."
      active={phase === 'question' ? 4 : 3}
      problemAt={phase === 'question' ? 4 : undefined}
    >
      <div className="report">
        <div className="report-head">
          <b>Test report · {REF}</b>
          <span>Version {version}</span>
        </div>
        <Rows
          rows={[
            ['Unit', 'Unit A'],
            ['Test', `Test type 1 · ${run.team} · ${run.slot}`],
            ['Results', `Reading A: 92 · Reading B: ${problem ? '9 (over the limit)' : '3'}`],
            ['Outcome', problem ? 'Problem confirmed' : 'Passed'],
            ...(problem ? ([['Cause', run.cause || 'Recorded by the engineer']] as [string, string][]) : []),
            ['Approved by', approvedBy],
            ...(version > 1 ? ([['Added in version 2', ANSWER]] as [string, string][]) : []),
          ]}
        />
      </div>

      {phase === 'question' ? (
        <>
          <Msg tone="warn">
            <b>The requester asked:</b> “{QUESTION}” The test team has been asked to answer.
          </Msg>
          <Actions>
            <button onClick={answer}>Team answers and the report is updated</button>
          </Actions>
        </>
      ) : (
        <Actions>
          {mustAsk ? (
            <button className="warnbtn" onClick={ask}>
              Ask a question about the report
            </button>
          ) : (
            <button onClick={close}>Looks good: close the request</button>
          )}
        </Actions>
      )}
    </StageShell>
  );
}
