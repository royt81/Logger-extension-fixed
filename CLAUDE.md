# CLAUDE.md — Logger Helper

Context for any Claude agent working in this repo. Read this before answering questions about
the Logger or producing anything that describes it.

## What this is

**Logger Helper** is a Manifest V3 browser-extension popup for the customer service team at
Rabot Energy DE GmbH. It removes the repetitive handling from writing case notes: prewritten
log lines copied with one click, date and work-day maths in German format, a consumption
back-calculator, and the team's links, forms, handbook and notes in one panel.

Designed, built and maintained by **Roy Tate** (Customer Service), who is not a developer — the
code was written in conversation with AI. Keep that attribution intact in anything you produce;
the README asks for it explicitly.

Plain JavaScript, CSS and HTML. **No build step, no framework, no dependencies.**

## Your job in this repo

You will mostly be asked to produce *material about* the Logger: documentation, video scripts,
guides, onboarding texts, submission write-ups, Confluence pages. Three rules govern all of it.

**1 · Quote the interface verbatim.** Every label the user sees is in the code. Material that
says "click the Dates button" when the button says `+3 workdays` is worse than useless, because
the reader stops trusting it. Check before you write — the grep recipes are at the bottom.

**2 · Never invent numbers.** No usage figures, time saved, error rates or user counts unless
Roy supplies them or you derived them from something real and said so. Impact claims get
scrutinised; a soft number taints the true ones around it.

**3 · The UI is English, the content is German.** Buttons read `Whitelabel`, `Hand-book`,
`Formulas`, `Notes`, `Tools`. What they contain — log lines, forms, snippets — is German, and
dates are `DD.MM.YYYY` everywhere. Don't "translate" labels in either direction.

## Fast facts

| | |
|---|---|
| Version | **1.5.5** (`manifest.json` is the source of truth) |
| Permissions | **none** — the manifest requests no permissions, no host access, no content scripts |
| Network | **no calls of any kind**; everything is local |
| Storage | `localStorage` only; clearing browser data resets it |
| Install | Load unpacked (`chrome://extensions` → Developer mode), or Chrome Web Store |
| Dates | German `DD.MM.YYYY` throughout |
| Holidays | German **federal** holidays only — state holidays (Reformationstag, Allerheiligen, Heilige Drei Könige) are **not** covered |

The permissions and network facts are safe to state publicly and are the strongest data-
protection claim the project has. They are verifiable in ten seconds: `manifest.json` has no
`permissions` key, and nothing in `index.js` fetches.

## What it does

Top bar, left to right: `Whitelabel` · `Hand-book` · `Formulas` · `Notes` · `Tools`.

- **Log lines** — the main list. Each row displays `DD.MM.YYYY INITIALS: <short label>`; clicking
  it copies `DD.MM.YYYY_INITIALS: <full message>`. With a log code configured, the copied form
  is `DD.MM.YYYY_<CODE>_INITIALS: <full message>`. Below the list: `Adjust text size` (cycles
  three sizes) and `Change initials`.
- **Initials** — asked once on first open (`Your initials...` + `SUBMIT`), stored locally,
  stamped into every copied line.
- **Date shortcuts** — three rows above the list: `6 weeks:`, `+5 workdays:`, `+3 workdays:`.
  Click to copy.
- **Work-day calculator** — rows `Start`, `+work days`, `= End`. Fill any two, press
  `Calculate`, get the third; the computed field is highlighted and clicking it copies it.
  `Today` and a 📅 picker fill the date fields. Works in both directions, including backwards.
- **Shortcut panel** — the team's links; `+` adds your own.
- **Sidebars** — Whitelabel partners; Hand-book documentation; Formulas, where entries nest into
  category and sub-category folders with `Back to all categories`, and a `Search all forms...`
  box appears once there are more than five entries; Notes, holding free notes plus quick-copy
  snippets.
- **Tools** — `ABC` (phonetic alphabet), `MP Calculator`, `IBAN Validator`, `Compare text`,
  `Update Info`, then user-added custom tools. The ✎ button hides built-ins and adds any
  name + URL as a tool.
- **MP Calculator** — back-solves annual kWh from monthly prepayment. Field hint on screen:
  *MP in brutto, GP in netto, AP in netto*. Result: `Annual Consumption: … kWh`.

## Where the content comes from — read this before describing a fresh install

**The seed lists in `a-lists.js` are empty.** `logEntries`, `linkList`, `whitelabelLinks`,
`handbookLinks`, `formulasLinks` and `copyPasteMenu` all ship as `[]`; only `phoneticAlphabet`
has data. A newly installed Logger shows an empty popup, and that is deliberate.

Content arrives through **Update Info**: Tools → `Update Info` → paste JSON → `Apply`. The JSON
is maintained in **Mnemosyne**, a separate single-page tool (repo: `Logger-Settings-Tool`), which
exports it via `Copy JSON`, with a *Single-line format (for Confluence)* option. The team pastes
it from the Confluence page.

Two consequences worth stating in any material: **rolling out new content needs no new version
and no IT involvement**, and **a user's own additions survive an update** — the shared list is
replaced, personal entries are re-appended below it (`merge-custom.js`).

Keys accepted by Update Info: `logCode`, `logEntries`, `linkList`, `whitelabelLinks`,
`handbookLinks`, `formulasLinks`, `phoneticAlphabet`, `copyPasteMenu`, `customTools`.

## The surrounding tools

Built the same way, hosted separately on GitHub Pages, added to the Tools sidebar as custom
tools: the **Balance CSV Reporter** and the **Billing PDF Reader**. **Mnemosyne** is the settings
editor described above. None of them call an AI model at runtime — if you are writing anything
that touches on AI, the honest framing is that AI was the *build system*, not a component.

## File map

| File | Purpose |
|---|---|
| `manifest.json` | MV3 manifest. Version lives here. |
| `popup.html` | Shell. Loads `a-lists.js` → `merge-custom.js` → `index.js`, in that order. |
| `index.js` | All popup logic, ~2600 lines, sectioned by `// =====` banners. |
| `index.css` | All styles; design tokens at the top. |
| `a-lists.js` | Seed data and `logCode`. Mostly empty by design. |
| `merge-custom.js` | Keeps user additions alive across an Update Info import. |
| `update-info.html` / `.js` | Standalone Update Info page (the in-popup form is in `index.js`). |
| `build-zip.ps1` | Web Store packaging. Never zip the folder by hand. |
| `docs/` | Material about the Logger. `intro-video-script.md` is the bilingual recording script. |

## Verifying a claim

```bash
grep -n "makeTopBarButton('" index.js          # top-bar labels
grep -n "name: '" index.js                     # Tools sidebar entries
grep -nE "placeholder|innerText|textContent" index.js   # on-screen strings
grep -n '"version"' manifest.json              # current version
sed -n '/function buildWorkDayCalculator/,/^}/p' index.js   # calculator behaviour
```

When material and code disagree, the code wins — then fix the material.

## Conventions for material you write

- **Bilingual.** Roy ships DE and EN versions side by side. German uses **du**, not Sie — this is
  an internal tool for colleagues.
- **No customer data, ever**, in screenshots, examples or recordings. For IBAN examples use the
  public test IBAN `DE89 3704 0044 0532 0130 00`.
- **Spell numbers out in anything meant for text-to-speech** ("six weeks", not "6 weeks") —
  TTS engines read digits inconsistently.
- Follow the format of `docs/intro-video-script.md` when writing another script: shot number,
  timecode, duration, what is on screen, the narration in both languages.

## Traps

- **The usage counter is gone.** Version 1.5.4 had a counter in the version footer
  (`v1.5.4 · 318 · 24d`). It was removed in 1.5.5 — the footer now shows the version only.
  Any older document that mentions it is stale. Do not write about it.
- **Uncommitted work.** As of this writing the tree carries uncommitted changes and `docs/` is
  untracked. A clone from GitHub may be a version behind what is on Roy's machine. Check
  `git status` before you trust the repo as current.
- **README drift.** The README still lists **Ticket Links** under *External tools* and in the
  Tools-sidebar bullet. It is no longer distributed in the shared list — don't carry it into new
  material.
- **State holidays.** The calculator covers federal holidays only. Material that promises "all
  German public holidays" is wrong.
- **Edge works too**, via `edge://extensions` — same steps as Chrome.

## Contact

Roy Tate · Customer Service · Rabot Energy DE GmbH · r.tate@rabot.energy
