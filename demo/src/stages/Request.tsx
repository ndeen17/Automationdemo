import { useState } from 'react';
import { REF } from '../data';
import { useDemo } from '../context';
import { Actions, Msg, Rows, StageShell } from '../ui';

const EXAMPLE_REASON = 'Regular scheduled check';

type Phase = 'form' | 'missing' | 'duplicate' | 'accepted';

export default function Request() {
  const { has, addLog, next } = useDemo();
  const [reason, setReason] = useState(has('incomplete') ? '' : EXAMPLE_REASON);
  const [urgency, setUrgency] = useState('Normal');
  const [phase, setPhase] = useState<Phase>('form');
  const [dupCleared, setDupCleared] = useState(!has('duplicate'));

  function submit() {
    addLog('Requester', 'Sent the request form', 3);
    if (!reason.trim()) {
      addLog('System', 'Sent the form back: the reason was left blank', 1, true);
      setPhase('missing');
      return;
    }
    if (!dupCleared) {
      addLog('System', 'Sent the form back: it looks the same as request IT-DEMO-000', 1, true);
      setPhase('duplicate');
      return;
    }
    addLog('System', 'Checked the form: complete and not a repeat', 1);
    addLog('System', `Gave it reference number ${REF}`, 1);
    addLog('System', 'Confirmed to the requester and passed it on for scheduling', 1);
    setPhase('accepted');
  }

  function explainDuplicate() {
    setReason((r) => `${r || EXAMPLE_REASON}. This is for a different site from IT-DEMO-000`);
    setDupCleared(true);
    addLog('Requester', 'Explained it is a different need from IT-DEMO-000', 4);
    setPhase('form');
  }

  if (phase === 'accepted') {
    return (
      <StageShell idx={0} role="Requester" title="Request accepted" sub="The system checked it and passed it on." active={6}>
        <Msg tone="ok">
          Everything is in order. The reference number is <b>{REF}</b>.
        </Msg>
        <Rows
          rows={[
            ['Unit', 'Unit A'],
            ['Type of test', 'Test type 1'],
            ['How urgent', urgency],
            ['Reason', reason],
          ]}
        />
        <Msg tone="info">The requester has a confirmation. No one had to pass the request on by hand.</Msg>
        <Actions>
          <button onClick={next}>Next: scheduling →</button>
        </Actions>
      </StageShell>
    );
  }

  return (
    <StageShell
      idx={0}
      role="Requester"
      title="Ask for a test"
      sub="Fill in the form. The system checks it before accepting it."
      active={1}
      problemAt={phase === 'missing' ? 2 : phase === 'duplicate' ? 3 : undefined}
    >
      <div className="form">
        <label>
          Unit
          <input defaultValue="Unit A" />
        </label>
        <label>
          Type of test
          <select defaultValue="Test type 1">
            <option>Test type 1</option>
            <option>Test type 2</option>
          </select>
        </label>
        <label>
          How urgent?
          <select value={urgency} onChange={(e) => setUrgency(e.target.value)}>
            <option>Normal</option>
            <option>Urgent</option>
          </select>
        </label>
        <label>
          Why is the test needed?
          <input
            className={phase === 'missing' && !reason.trim() ? 'bad' : ''}
            value={reason}
            placeholder="Left blank to show what happens"
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
      </div>

      {phase === 'missing' && (
        <Msg tone="err">
          <b>Not accepted yet.</b> Please say why the test is needed. The form went straight back to the requester.
        </Msg>
      )}
      {phase === 'duplicate' && (
        <Msg tone="err">
          <b>Not accepted yet.</b> This looks the same as a request already in progress (IT-DEMO-000, same unit and
          type of test). It was sent back so the same test isn’t done twice.
        </Msg>
      )}

      <Actions>
        {phase === 'duplicate' ? (
          <button onClick={explainDuplicate}>Explain it’s a different need</button>
        ) : (
          <button onClick={submit}>Send request</button>
        )}
        {phase === 'missing' && (
          <button className="alt" onClick={() => setReason(EXAMPLE_REASON)}>
            Fill in an example reason
          </button>
        )}
      </Actions>
    </StageShell>
  );
}
