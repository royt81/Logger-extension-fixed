# Logger Helper

A Manifest V3 browser extension popup for the Rabot Charge customer service team. Keeps date utilities, copy-paste templates, work-day calculations, and a link sidebar one click away while writing customer notes and emails.

## Author

Designed and built by **Roy Tate** (Customer Service, Rabot Energy DE GmbH), who
maintains it. Questions, bugs and requests: roytate.berlin@googlemail.com

It began as a personal tool for cutting repetitive work out of writing case notes,
and became the CS team's standard toolbox as colleagues asked for their own
additions. Please keep this attribution intact in forks and redistributions.

## Features

- **Logger entries** — click any row to copy a `DD.MM.YYYY_INITIALS: <message>` line to the clipboard, ready to paste into the case log. Set `logCode` in `a-lists.js` to prefix it as `DD.MM.YYYY_<logCode>_INITIALS: <message>` instead.
- **Date shortcuts** — six-weeks-ago, +3 / +5 work days from today; click to copy.
- **Work-day calculator** — bidirectional. Fill any two of *Start*, *+ work days*, *= End* and the third is calculated, respecting weekends and federal German public holidays (incl. movable Easter-based ones).
- **MP Calculator** — back-solves annual consumption from monthly prepayment (brutto), base price (netto) and work price (netto cents/kWh).
- **Sidebars** — Whitelabel partners, Handbook tools, Formulas / forms, and a Copy/Paste menu.
- **Formulas sub-menus** — Formulas entries can carry a category (e.g. *Whitelabel*, *Invoice*) and, within that, a sub-category (e.g. *Offboarding*). Each category becomes a folder you click into, and each sub-category a folder inside that, with a Back button at every level; entries with no category (or category but no sub-category) stay at the top of the level they'd otherwise nest under. A search box appears once there are more than five entries and looks through every category and sub-category at once.
- **Your own entries survive updates** — anything added via a "+" button is kept when an Update Info JSON is applied. The shared list is replaced, your additions are re-appended below it.
- **Tools sidebar** — in-app tools (ABC, MP Calculator, IBAN Validator, Compare text, Update Info) plus user-added custom tools: any name + URL, added via the sidebar's edit mode or pushed via Update Info (`customTools` key). Company-specific tools (Balance CSV Reporter, Billing PDF Reader, Ticket Links) live in their own repos and are hosted on GitHub Pages; add their URLs as custom tools.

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
| `merge-custom.js` | Merge rules that keep the user's own sidebar entries alive when an Update Info JSON is applied. Loaded by both `popup.html` and `update-info.html`. |
| `update-info.html` / `.js` | Update Info page: import shared JSON (file or paste) to refresh the data lists, including `customTools`. |
| `favicon/` | Icons. |

## Adding or changing entries

All user-visible content lives in `a-lists.js`:

- **New logger line** — append to `logEntries`. Shape: `[shortLabel, fullMessage]`.
- **New top shortcut** — append to `linkList`. Shape: `[url, label]`.
- **New whitelabel / handbook link** — `whitelabelLinks`, `handbookLinks`. Same shape. In `handbookLinks`, a `null` URL means run an in-app action (currently the MP Calculator toggle).
- **New formulas link** — `formulasLinks`. Shape: `[url, label]`, `[url, label, category]`, or `[url, label, category, subcategory]`. The optional third element is the category folder the entry appears under; the optional fourth is a sub-category folder inside that one (a sub-category with no category is dropped). Categories and sub-categories are created just by naming one. Matching is case-insensitive, and the first spelling used is the one displayed.
- **New copy/paste snippet** — `copyPasteMenu`. Shape: `[labelShown, textCopied]`.

After editing, click the reload icon for the extension on `chrome://extensions`.

## Conventions

- Plain JavaScript, CSS, and HTML — no build step.
- Scripts in `popup.html` load in order: `a-lists.js` (data), `merge-custom.js` (helpers), then `index.js` (logic). `update-info.html` loads the same three minus `index.js`.
- Date format throughout is German: `DD.MM.YYYY`.
- Holidays cover federally observed German public holidays only; state-specific ones (Reformationstag, Allerheiligen, Heilige Drei Könige, etc.) are not included.

## Usage counter (temporary)

The version footer doubles as a small usage counter: `v1.5.4 · 318 · 24d` —
total actions, then the number of distinct days the popup has been used. Hover
for the breakdown, click to copy a one-line summary, hold for 1.5 s to reset.

Two choke points feed it: `copyText()` for anything reaching the clipboard
(logger entries, date shortcuts, the work-day calculator, copy/paste snippets,
notes) and `openLink()` for every shortcut, sidebar link and custom tool opened.
Handbook entries with a `null` URL run an in-app action and are not counted.

It stores four integers under `logger_stats` and nothing else — no copied text,
no URLs, no ticket references, no initials, no per-action timestamps, and no
network calls. Clearing browser data removes it.

Push `{"usageCounter": false}` through Update Info to switch it off for everyone
without a new release; `true` switches it back on.

**This is temporary — remove it before v2.0:**

1. Delete the `Usage counter — TEMPORARY` block in `index.js` (it ends with
   `// ===== end usage counter =====`, just above
   `showVersionFooter()`).
2. Revert `copyText(text, kind)` to `copyText(text)` and drop `bumpStat(kind)`;
   remove the `, 'log'` argument at the logger-entry call site, and remove the
   `bumpStat('link')` line at the top of `openLink()`.
3. Restore the four-line `showVersionFooter()`.
4. Remove `#version-footer:hover` from `index.css`.
5. Remove the `usageCounter` entry and the three `flag` branches in
   `update-info.js`.

## External tools

The company-specific tools formerly bundled here now live in their own repos, hosted via GitHub Pages: [Balance-CSV](https://github.com/royt81/Balance-CSV), [Billing-PDF-Reader](https://github.com/royt81/Billing-PDF-Reader), and [Ticket-Links](https://github.com/royt81/Ticket-Links). Add their Pages URLs to the Tools sidebar (edit mode → *+ Add tool*) or distribute them via Update Info's `customTools` list.

## Packaging for the Chrome Web Store

Run `build-zip.ps1` — it copies only the files Chrome needs into a clean staging folder and produces `logger-helper-<version>.zip`:

```powershell
powershell -ExecutionPolicy Bypass -File .\build-zip.ps1
```

Do **not** zip the repository folder by hand. `dev-assets/` (store screenshots and the pre-submission scanner) and the git metadata must stay out of the package — a stray file is a documented rejection reason. If you add a real extension file, add it to the allowlist at the top of `build-zip.ps1`.

Before uploading:

- Bump `version` in `manifest.json` — it must be higher than the version currently live in the store.
- Run `node dev-assets/precheck-remote-code.js` from the repo root for a last remote-code scan.
- Confirm the privacy policy URL in the Developer Dashboard points at a publicly reachable page.
