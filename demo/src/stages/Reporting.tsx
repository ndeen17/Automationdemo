import { useEffect, useRef, useState } from 'react';
import { REF } from '../data';
import { useDemo } from '../context';
import { Actions, Msg, Rows, StageShell } from '../ui';

type Phase = 'review' | 'queryOpen' | 'answered' | 'closed';

const QUERY = 'Please confirm which equipment was used for this test.';
const ANSWER = 'Sample Resource 07, within its calibration date (sample).';

export default function Reporting() {
  const { scenario, has, addLog, run, setRun, next, log } = useDemo();
  const unusual = scenario.unusual;
  const [phase, setPhase] = useState<Phase>('review');
  const [version, setVersion] = useState(1);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    addLog('System', 'Approved results compiled into the report template', 2);
    addLog('System', 'Report v1 issued to the requester; dashboard updated', 1);
  }, [addLog]);

  const mustQuery = has('query') && version === 1;

  function raiseQuery() {
    addLog('Requester', `Query raised: "${QUERY}"`, 90, true);
    addLog('System', 'Query logged against the record and sent to the test team', 1, true);
    setPhase('queryOpen');
  }
  function answer() {
    addLog('Test team', `Query answered: "${ANSWER}"`, 60, true);
    addLog('System', 'Report reissued as v2; v1 kept in the record', 1, true);
    setVersion(2);
    setRun({ reportVersion: 2, queried: true });
    setPhase('answered');
  }
  function close() {
    addLog('Requester', `Report v${version} reviewed: no query`, version === 1 ? 90 : 30);
    addLog('System', 'Record archived and request closed', 1);
    setPhase('closed');
  }

  const active = phase === 'closed' ? 6 : phase === 'review' || phase === 'answered' ? 3 : 4;
  const approvedBy = unusual
    ? run.escalated
      ? 'Reviewer 1 and the review lead (after escalation)'
      : 'Reviewer 1 and Reviewer 2'
    : 'System, under the sample routine policy';

  return (
    <StageShell
      idx={5}
      role={phase === 'queryOpen' ? 'Test team' : 'Requester'}
      title={phase === 'closed' ? 'Request closed' : 'Final report'}
      sub="Generated from a template and issued to the requester automatically."
      active={active}
      exceptionAt={phase === 'queryOpen' ? 4 : undefined}
      showException={phase === 'queryOpen' || phase === 'answered' || version > 1}
    >
      <div className="report">
        <div className="report-head">
          <b>Integrity test report</b>
          <span>Version {version}</span>
        </div>
        <Rows
          rows={[
            ['Reference', REF],
            ['Requesting unit', 'Sample Unit A'],
            ['Test', `Sample Test Type 1 · ${run.team} · ${run.slot}`],
            ['Results', `Sample measure A: 92 · Sample measure B: ${unusual ? '9 (flagged)' : '3'}`],
            ['Outcome', unusual ? 'Finding confirmed after human review' : 'Passed'],
            ...(unusual ? ([['Recorded cause', run.cause || 'Recorded by engineer']] as [string, string][]) : []),
            ['Approved by', approvedBy],
            ...(version > 1 ? ([['Change in v2', `Equipment confirmed: ${ANSWER}`]] as [string, string][]) : []),
          ]}
        />
      </div>

      {phase === 'queryOpen' && (
        <>
          <Msg tone="warn">
            <b>Query from the requester:</b> “{QUERY}” It is logged against the record and assigned to the test team.
          </Msg>
          <Actions>
            <button onClick={answer}>Test team answers and reissues as v2</button>
          </Actions>
        </>
      )}

      {(phase === 'review' || phase === 'answered') && (
        <Actions>
          {mustQuery ? (
            <button className="warnbtn" onClick={raiseQuery}>
              Raise a query
            </button>
          ) : (
            <button onClick={close}>No query: accept and close</button>
          )}
        </Actions>
      )}

      {phase === 'closed' && (
        <>
          <Msg tone="ok">Record archived and request closed. Every step is in the audit trail.</Msg>
          <p className="note">
            The full audit trail ({log.length} entries, recorded automatically) is in the panel alongside.
          </p>
          <Actions>
            <button onClick={next}>Open the live dashboard →</button>
          </Actions>
        </>
      )}
    </StageShell>
  );
}
