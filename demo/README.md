# Integrity Testing – concept demo

A clickable mock-up of the six-stage process for integrity testing.
All data is sample data.

## Run the demo (no internet needed)

Double-click **`dist/index.html`**. It is one self-contained file, so it can be copied to a USB stick or another laptop.

## Presenting

- **Start screen:** choose *Routine* or *Unusual* result, and tick any exception paths to include.
- **Stage bar:** click any stage to jump straight to it (earlier stages are filled in automatically).
- **Restart** (top right) returns to the start screen.
- The **audit trail** on the right builds up as you go. Amber entries are exception paths.

## Change it

```
npm install
npm run dev      # live preview while editing
npm run build    # regenerates dist/index.html
```

Process text (stages, steps, exception paths, success measures) is in `src/data.ts`, copied from the deck.
Each stage's screen is in `src/stages/`.
