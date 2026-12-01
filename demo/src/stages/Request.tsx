import { useState } from 'react';
import { REF } from '../data';
import { useDemo } from '../context';
import { Actions, Msg, Rows, StageShell, Tag } from '../ui';

const SAMPLE_REASON = 'Scheduled periodic check (sample)';

type Phase = 'form' | 'missing' | 'duplicate' | 'accepted';

export default function Request() {
  const { has, addLog, next } = useDemo();
  const [reason, setReason] = useState(has('incomplete') ? '' : SAMPLE_REASON);
  const [priority, setPriority] = useState('Normal');
  const [phase, setPhase] = useState<Phase>('form');
  const [dupCleared, setDupCleared] = useState(!has('duplicate'));

  function submit() {
    addLog('Requester', 'Request form submitted', 3);
    if (!reason.trim()) {
      addLog('System', 'Returned to requester: "Reason for request" is mandatory and was blank', 1, true);
      setPhase('missing');
      return;
    }
    if (!dupCleared) {
      addLog('System', 'Returned to requester: possible duplicate of IT-DEMO-000 (same unit and test type, still open)', 1, true);
      setPhase('duplicate');
      return;
    }
    addLog('System', 'Mandatory fields and attachment present; eligible; no duplicate found', 1);
    addLog('System', `Test record created with reference ${REF}`, 1);
    addLog('System', 'Requester notified; validated test order passed to scheduling', 1);
    setPhase('accepted');
  }

  function explainDuplicate() {
    setReason((r) => `${r || SAMPLE_REASON}. Separate need from IT-DEMO-000: different site (sample)`);
    setDupCleared(true);
    addLog('Requester', 'Added explanation: separate need from IT-DEMO-000', 4);
    setPhase('form');
  }

  const active = phase === 'accepted' ? 6 : 1;
  const exceptionAt = phase === 'missing' ? 2 : phase === 'duplicate' ? 3 : undefined;

  if (phase === 'accepted') {
    return (
      <StageShell idx={0} role="Requester" title="Request accepted" sub="The test record was created automatically." active={active}>
        <Msg tone="ok">
          Mandatory fields complete · Eligible · No duplicate found. Reference <b>{REF}</b>.
        </Msg>
        <Rows
          rows={[
            ['Reference', REF],
            ['Requesting unit', 'Sample Unit A'],
            ['Test type', 'Sample Test Type 1'],
            ['Priority', priority],
            ['Reason', reason],
          ]}
        />
        <Msg tone="info">Requester notified. Validated test order passed to scheduling automatically.</Msg>
        <Actions>
          <button onClick={next}>Continue to scheduling →</button>
        </Actions>
      </StageShell>
    );
  }

  return (
    <StageShell
      idx={0}
      role="Requester"
      title="New test request"
      sub="A digital form that checks the request before accepting it."
      active={active}
      exceptionAt={exceptionAt}
      showException={!!exceptionAt}
    >
      <div className="form">
        <label>
          Requesting unit
          <input defaultValue="Sample Unit A" />
        </label>
        <label>
          Test type
          <select defaultValue="Sample Test Type 1">
            <option>Sample Test Type 1</option>
            <option>Sample Test Type 2</option>
          </select>
        </label>
        <label>
          Priority
          <select value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option>Normal</option>
            <option>High</option>
          </select>
        </label>
        <label>
          Reason for request <span className="req">(mandatory)</span>
          <input
            className={phase === 'missing' && !reason.trim() ? 'bad' : ''}
            value={reason}
            placeholder="Left blank on purpose for this demo"
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
        <div className="attach">
          Attachment: <Tag>sample-supporting-note.pdf (fictitious)</Tag>
        </div>
      </div>

      {phase === 'missing' && (
        <Msg tone="err">
          <b>Not accepted.</b> "Reason for request" is mandatory. The request was returned to the requester with this
          reason. If it is not resolved, it escalates to the intake owner after the agreed time limit.
        </Msg>
      )}
      {phase === 'duplicate' && (
        <>
          <Msg tone="err">
            <b>Not accepted: possible duplicate.</b> The request was returned to the requester with the reason below.
          </Msg>
          <Rows
            rows={[
              ['Existing request', 'IT-DEMO-000 (fictitious)'],
              ['Match', 'Same requesting unit and test type'],
              ['Status', 'Open, at scheduling'],
            ]}
          />
        </>
      )}

      <Actions>
        {phase === 'duplicate' ? (
          <button onClick={explainDuplicate}>Explain it is a separate need</button>
        ) : (
          <button onClick={submit}>Submit request</button>
        )}
        {phase === 'missing' && (
          <button className="alt" onClick={() => setReason(SAMPLE_REASON)}>
            Fill in a sample reason
          </button>
        )}
      </Actions>
    </StageShell>
  );
}
