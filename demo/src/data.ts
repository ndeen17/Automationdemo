// The six stages and their steps, in plain English.
// All names, values and counts in the demo are made-up examples.

export interface StageDef {
  name: string;
  blurb: string;
  steps: { text: string; auto: boolean }[];
}

export const STAGES: StageDef[] = [
  {
    name: 'Request',
    blurb: 'Someone asks for a test using an online form.',
    steps: [
      { text: 'Fill in the request form', auto: false },
      { text: 'Check nothing is missing', auto: true },
      { text: 'Check it isn’t a repeat', auto: true },
      { text: 'Give it a reference number', auto: true },
      { text: 'Pass it on for scheduling', auto: true },
    ],
  },
  {
    name: 'Scheduling',
    blurb: 'The system finds the right people, equipment and time.',
    steps: [
      { text: 'Read what the test needs', auto: true },
      { text: 'Find people, equipment and a time', auto: true },
      { text: 'Check a time is free', auto: true },
      { text: 'Book it and send invites', auto: true },
      { text: 'Team accepts the booking', auto: false },
    ],
  },
  {
    name: 'Testing',
    blurb: 'The team does the test. Results are saved straight from the equipment.',
    steps: [
      { text: 'Give the team a checklist', auto: true },
      { text: 'Team does the test', auto: false },
      { text: 'Save results from the equipment', auto: true },
      { text: 'Check no results are missing', auto: true },
      { text: 'Send results for checking', auto: true },
    ],
  },
  {
    name: 'Checking',
    blurb: 'The system checks the results against the rules.',
    steps: [
      { text: 'Load the results and the rules', auto: true },
      { text: 'Do the calculations', auto: true },
      { text: 'Compare results with the rules', auto: true },
      { text: 'Did it pass?', auto: true },
      { text: 'Send for approval', auto: true },
    ],
  },
  {
    name: 'Approval',
    blurb: 'Normal results are approved automatically. Anything unusual goes to people.',
    steps: [
      { text: 'Check how serious it is', auto: true },
      { text: 'Is it routine?', auto: true },
      { text: 'Approve automatically', auto: true },
      { text: 'Tell the requester', auto: true },
      { text: 'Pass it on for the report', auto: true },
    ],
  },
  {
    name: 'Report',
    blurb: 'A report is created and shared, and the request is closed.',
    steps: [
      { text: 'Create the report', auto: true },
      { text: 'Send it and update the overview', auto: true },
      { text: 'Requester reads the report', auto: false },
      { text: 'Any questions?', auto: false },
      { text: 'File it and close the request', auto: true },
    ],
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
  problemOnly?: boolean;
}

export const EXCEPTIONS: ExceptionDef[] = [
  { id: 'incomplete', stage: 0, label: 'The form is missing information' },
  { id: 'duplicate', stage: 0, label: 'The same request was already made' },
  { id: 'noSlot', stage: 1, label: 'No time is free before the deadline' },
  { id: 'declined', stage: 1, label: 'The team turns down the booking' },
  { id: 'missingData', stage: 2, label: 'Some results don’t come through' },
  { id: 'missedDeadline', stage: 4, label: 'An approver doesn’t reply in time', problemOnly: true },
  { id: 'query', stage: 5, label: 'The requester has a question about the report' },
];

export const SUCCESS_MEASURES = [
  'Time from request to final report',
  'Time from request to booking',
  'Number of manual steps per test',
  'How often work has to be redone',
  'Time to produce the report',
];

export const REF = 'IT-DEMO-001';
