import { useState } from 'react';
import { REF } from '../data';
import { useDemo } from '../context';
import { Actions, Msg, Rows, StageShell } from '../ui';

type Phase = 'start' | 'noSlot' | 'booked' | 'accepted';

export default function Scheduling() {
  const { has, addLog, run, setRun, next } = useDemo();
  const [phase, setPhase] = useState<Phase>('start');
  const [declinedOnce, setDeclinedOnce] = useState(false);

  function book(team: string, slotDay: number) {
    const slot = `Day ${slotDay}, 10:00 to 12:00`;
    setRun({ team, slotDay, slot });
    addLog('System', `Matched: ${team}, Sample Resource 07, ${slot}`, 1);
    addLog('System', 'Resources booked and calendar invites sent', 1);
    setPhase('booked');
  }

  function match() {
    addLog('System', 'Read test type, priority and requirements', 30);
    if (has('noSlot')) {
      addLog('System', 'No slot fits the target date (Day 3). Scheduler alerted', 1, true);
      setPhase('noSlot');
      return;
    }
    book('Test Team B', 2);
  }

  function addCapacity() {
    addLog('Scheduler', 'Added capacity: extra session opened on Day 4', 25, true);
    addLog('System', 'Requester shown revised date: Day 4', 1, true);
    setRun({ revisedDate: true });
    book('Test Team B', 4);
  }

  function decline() {
    addLog('Test team', `${run.team} declined the booking (team unavailable, sample)`, 40, true);
    addLog('System', 'Declined booking re-entered matching automatically', 1, true);
    setDeclinedOnce(true);
    book('Test Team C', run.slotDay);
  }

  function accept() {
    addLog('Test team', `${run.team} accepted the booking`, 20);
    setPhase('accepted');
  }

  const mustDecline = has('declined') && !declinedOnce;
  const active = phase === 'start' ? 1 : phase === 'booked' ? 5 : phase === 'accepted' ? 6 : 3;
  const exceptionAt = phase === 'noSlot' ? 3 : undefined;
  const role = phase === 'noSlot' ? 'Scheduler' : phase === 'start' ? 'System' : 'Test team';

  const requirements = (
    <Rows
      rows={[
        ['Reference', REF],
        ['Test type', 'Sample Test Type 1'],
        ['Needs', '2 trained testers, Sample Resource 07 (or equivalent), 2 hours'],
        ['Target date', 'By Day 3 (sample service level)'],
      ]}
    />
  );

  return (
    <StageShell
      idx={1}
      role={role}
      title={phase === 'accepted' ? 'Schedule confirmed' : 'Automatic scheduling'}
      sub="A rules engine matches the test type to people, equipment and open slots."
      active={active}
      exceptionAt={exceptionAt}
      showException={phase === 'noSlot' || declinedOnce}
    >
      {phase === 'start' && (
        <>
          {requirements}
          <Actions>
            <button onClick={match}>Run automatic matching</button>
          </Actions>
        </>
      )}

      {phase === 'noSlot' && (
        <>
          {requirements}
          <Msg tone="warn">
            <b>No slot fits before the target date.</b> All matching teams and equipment are booked until Day 4. The
            scheduler has been alerted to reprioritise or add capacity.
          </Msg>
          <Actions>
            <button onClick={addCapacity}>Scheduler adds capacity on Day 4</button>
          </Actions>
        </>
      )}

      {(phase === 'booked' || phase === 'accepted') && (
        <>
          <Rows
            rows={[
              ['Team', run.team],
              ['Equipment', 'Sample Resource 07'],
              ['Slot', run.slot],
              ['Invites', 'Sent automatically (simulated)'],
            ]}
          />
          {run.revisedDate && <Msg tone="info">The requester can see the revised date (Day 4) on their request.</Msg>}
          {declinedOnce && phase === 'booked' && (
            <Msg tone="info">Test Team B declined. The booking went back into matching and was offered to Test Team C.</Msg>
          )}
          {phase === 'booked' && (
            <Actions>
              {mustDecline ? (
                <button className="warnbtn" onClick={decline}>
                  Decline booking (team unavailable)
                </button>
              ) : (
                <button onClick={accept}>Accept booking</button>
              )}
            </Actions>
          )}
          {phase === 'accepted' && (
            <>
              <Msg tone="ok">Booking accepted. Confirmed schedule recorded.</Msg>
              <Actions>
                <button onClick={next}>Go to start time →</button>
              </Actions>
            </>
          )}
        </>
      )}
    </StageShell>
  );
}
