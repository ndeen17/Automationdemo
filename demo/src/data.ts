// Process content taken from the proposal deck (slides 7 to 12, 16 and 18).
// Everything else in the demo (names, values, counts, criteria) is made up for the demo.

export type Kind = 'Person' | 'System' | 'Decision';

export interface StageDef {
  name: string;
  trigger: string;
  output: string;
  steps: { kind: Kind; text: string }[];
  exception: string;
}

export const STAGES: StageDef[] = [
  {
    name: 'Request',
    trigger: 'a test need is raised',
    output: 'a validated test order',
    steps: [
      { kind: 'Person', text: 'Requester submits a digital request form' },
      { kind: 'System', text: 'Validates mandatory fields and attachments' },
      { kind: 'Decision', text: 'Eligible and not a duplicate?' },
      { kind: 'System', text: 'Creates the test record and reference' },
      { kind: 'System', text: 'Notifies the requester and passes to scheduling' },
    ],
    exception:
      'Incomplete or duplicate requests return to the requester with the reason. Unresolved requests escalate to the intake owner after the agreed time limit.',
  },
  {
    name: 'Scheduling',
    trigger: 'a validated test order',
    output: 'a confirmed schedule',
    steps: [
      { kind: 'System', text: 'Reads test type, priority and requirements' },
      { kind: 'System', text: 'Matches people, equipment and open slots' },
      { kind: 'Decision', text: 'Resources available in time?' },
      { kind: 'System', text: 'Books resources and sends calendar invites' },
      { kind: 'Person', text: 'Test team accepts the booking' },
    ],
    exception:
      'If no slot fits, the scheduler is alerted to reprioritise or add capacity, and the requester sees the revised date. Declined bookings re-enter matching automatically.',
  },
  {
    name: 'Execution',
    trigger: 'a confirmed schedule',
    output: 'time-stamped results',
    steps: [
      { kind: 'System', text: 'Releases the guided checklist at start time' },
      { kind: 'Person', text: 'Test team runs the test to procedure' },
      { kind: 'System', text: 'Captures results from instruments and logs' },
      { kind: 'Decision', text: 'Is the data complete?' },
      { kind: 'System', text: 'Submits results for analysis' },
    ],
    exception:
      'If data is missing or the test is interrupted, the system flags a retest, keeps the original record and notifies the test team and scheduler.',
  },
  {
    name: 'Analysis',
    trigger: 'submitted results',
    output: 'evaluated results',
    steps: [
      { kind: 'System', text: 'Loads results and the applicable criteria' },
      { kind: 'System', text: 'Runs the automated calculations' },
      { kind: 'System', text: 'Applies pass or fail rules and flags anomalies' },
      { kind: 'Decision', text: 'Does the result pass?' },
      { kind: 'System', text: 'Sends evaluated results to review' },
    ],
    exception:
      'A failure or anomaly alerts an engineer with full context. The engineer investigates, records the cause and triggers a retest where needed.',
  },
  {
    name: 'Review',
    trigger: 'evaluated results',
    output: 'an approved outcome',
    steps: [
      { kind: 'System', text: 'Scores risk from the result and test type' },
      { kind: 'Decision', text: 'Routine and within policy?' },
      { kind: 'System', text: 'Auto-approves and records the decision' },
      { kind: 'System', text: 'Notifies the requester of the outcome' },
      { kind: 'System', text: 'Releases the outcome to reporting' },
    ],
    exception:
      'Results that are not routine go to reviewers in parallel, each with a deadline. Reminders and escalation follow a missed deadline, and the decision is recorded before the flow rejoins at step 4.',
  },
  {
    name: 'Reporting',
    trigger: 'an approved outcome',
    output: 'a final report and a closed request',
    steps: [
      { kind: 'System', text: 'Compiles approved results into the template' },
      { kind: 'System', text: 'Issues the report and updates the dashboard' },
      { kind: 'Person', text: 'Requester reviews the report' },
      { kind: 'Decision', text: 'Is a query raised?' },
      { kind: 'System', text: 'Archives the record and closes the request' },
    ],
    exception:
      'A query is logged against the record and answered by the test team. The report is reissued as a new version, then the flow continues to archive and closure.',
  },
];

export type ExceptionId =
  | 'incomplete'
  | 'duplicate'
  | 'noSlot'
  | 'declined'
  | 'missingData'
  | 'missedDeadline'
  | 'query';

export interface ExceptionDef {
  id: ExceptionId;
  stage: number;
  label: string;
  unusualOnly?: boolean;
}

export const EXCEPTIONS: ExceptionDef[] = [
  { id: 'incomplete', stage: 0, label: 'Incomplete request is returned with the reason' },
  { id: 'duplicate', stage: 0, label: 'Duplicate request is returned with the reason' },
  { id: 'noSlot', stage: 1, label: 'No slot fits: scheduler alerted, requester sees revised date' },
  { id: 'declined', stage: 1, label: 'Test team declines the booking: it re-enters matching' },
  { id: 'missingData', stage: 2, label: 'Data is missing: retest flagged, original record kept' },
  {
    id: 'missedDeadline',
    stage: 4,
    label: 'A reviewer misses the deadline: reminder, then escalation',
    unusualOnly: true,
  },
  { id: 'query', stage: 5, label: 'Requester raises a query: answered, report reissued as v2' },
];

export const SUCCESS_MEASURES = [
  'End-to-end test cycle time',
  'Request-to-schedule lead time',
  'Manual touchpoints per test',
  'Rework rate',
  'Report turnaround time',
];

export const REF = 'IT-DEMO-001';
