# Integrity Testing – prototype

A working prototype of the six-stage integrity testing workflow, with every role:
Requester, Intake owner, Scheduler, Test team, Engineer, Approver, Manager,
Operations manager, Process owner, Compliance and Administrator.

It starts empty. A Requester sends a request, and you switch roles to move it from person to person until it is closed.
All names and numbers are examples. Work is saved in the browser it is opened in.

## Open it

Double-click **`dist/index.html`**. It is one self-contained file and needs no internet, so it can go on a USB stick.

Choose a role, then sign in on its prototype sign-in page (the details are examples; any password works).

To fill every dashboard, press **Fill with example requests** (shown while there are none) or, as **Administrator**, **Add example requests**. To start over, sign in as **Administrator** and choose **Delete all requests and reset the rules**.

## Share it as a web link (optional)

Go to <https://app.netlify.com/drop> and drag the `dist` folder onto the page. You get a link in a few seconds.
Each person who opens it gets their own copy of the data.

## Change it

```
npm install
npm run dev      # live preview while editing
npm run build    # regenerates dist/index.html
```

- `src/workflow.ts`: the rules for every step (what happens automatically, what each person can do)
- `src/model.ts`: roles, statuses, default rules, teams, equipment and time slots
- `src/pages/`: the screens
