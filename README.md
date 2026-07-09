# Logger Helper

A Manifest V3 browser extension popup for the Rabot Charge customer service team. Keeps date utilities, copy-paste templates, work-day calculations, and a link sidebar one click away while writing customer notes and emails.

## Features

- **Logger entries** — click any row to copy a `DD.MM.YYYY_INITIALS: <message>` line to the clipboard, ready to paste into the case log. Set `logCode` in `a-lists.js` to prefix it as `DD.MM.YYYY_<logCode>_INITIALS: <message>` instead.
- **Date shortcuts** — six-weeks-ago, +3 / +5 work days from today; click to copy.
- **Work-day calculator** — bidirectional. Fill any two of *Start*, *+ work days*, *= End* and the third is calculated, respecting weekends and federal German public holidays (incl. movable Easter-based ones).
- **MP Calculator** — back-solves annual consumption from monthly prepayment (brutto), base price (netto) and work price (netto cents/kWh).
- **Sidebars** — Whitelabel partners, Handbook tools (incl. the Balance CSV Reporter), Formulas / forms, and a Copy/Paste menu.
- **Balance CSV Reporter** — opens in a new tab. Drag-and-drop a Billogram balance CSV, view the contract debt summary and full transaction list, export to Excel.
- **Ticket Links** — opens in a new tab from the Tools sidebar. Paste a list of ticket numbers and export an Excel table where each cell is a clickable link to the ticket.

## Install (load unpacked)

1. Clone this repo.
2. Open `chrome://extensions` (or `edge://extensions`) and turn on Developer mode.
3. Click **Load unpacked** and select this folder.
4. Pin the Logger icon to the toolbar and click it.

The first time you open it, type your initials and press Enter. They are stored in `localStorage` and reused on subsequent opens. Use the **Change initials** button to update them.

## File overview

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension manifest (MV3). |
| `popup.html` | Popup shell. |
| `index.js` | Popup wiring: sections, calculator, sidebars, work-day math. |
| `index.css` | All popup styles. Design tokens at the top. |
| `a-lists.js` | Static data: log entries and link lists. **Edit this file to add or change items.** |
| `csv-balance-reporter.html` / `.js` | The CSV reporter, opened from the Handbook sidebar. |
| `ticket-links.html` / `.js` | Ticket Links tool: paste ticket numbers, export an Excel table of clickable ticket links. Opened from the Tools sidebar. |
| `xlsx.full.min.js` | SheetJS Community, used by the CSV reporter and Ticket Links for Excel export. |
| `favicon/` | Icons. |

## Adding or changing entries

All user-visible content lives in `a-lists.js`:

- **New logger line** — append to `logEntries`. Shape: `[shortLabel, fullMessage]`.
- **New top shortcut** — append to `linkList`. Shape: `[url, label]`.
- **New whitelabel / handbook / formulas link** — `whitelabelLinks`, `handbookLinks`, `formulasLinks`. Same shape. In `handbookLinks`, a `null` URL means run an in-app action (currently the MP Calculator toggle).
- **New copy/paste snippet** — `copyPasteMenu`. Shape: `[labelShown, textCopied]`.

After editing, click the reload icon for the extension on `chrome://extensions`.

## Conventions

- Plain JavaScript, CSS, and HTML — no build step.
- Scripts in `popup.html` load in order: `a-lists.js` (data) before `index.js` (logic).
- Date format throughout is German: `DD.MM.YYYY`.
- Holidays cover federally observed German public holidays only; state-specific ones (Reformationstag, Allerheiligen, Heilige Drei Könige, etc.) are not included.

## Building the standalone CSV reporter

The reporter can be served as a single self-contained `.html` file (with SheetJS inlined) for distribution outside the extension. That artifact is generated, not tracked — see `.gitignore`. Rebuild by inlining `xlsx.full.min.js` into `csv-balance-reporter.html` and saving the result as `csv-balance-reporter-standalone.html`.
