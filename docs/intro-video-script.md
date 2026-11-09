# Logger Helper — intro video: recording script & storyboard

Version covered: **Logger Helper v1.5.4** + the **Mnemosyne** settings tool.
Chapter A (~4:29) is for every colleague. Chapter B (~2:30) is a separate video for whoever maintains the shared list.
Narration is given in English and German — record one language per pass.

**No installation in this video.** The Logger is already installed and pinned before the first frame; the setup steps get their own short clip if anyone needs them.

---

## Before you hit record

1. **Clean profile** — fresh Chrome profile, no customer data anywhere in frame: no real ticket, name, address or IBAN, tabs and bookmarks included.
2. **Demo data** — build a harmless `logger-data.json` in Mnemosyne first: 5–6 log lines, 3 shortcuts, 6+ formulas over two categories with one sub-category, so the folder view *and* the search box appear on camera.
3. **Window & crop** — Chrome at 1280×800, zoom 100%. The popup is small: capture the full screen and zoom to the popup in the edit, or set up a cropped source in OBS before the first take.
4. **Capture** — OBS Studio, or `Win+Alt+R` (Xbox Game Bar). Cut in Clipchamp. 1080p / 30 fps is plenty.
5. **Paste target** — keep an empty Notepad next to Chrome; every copy action gets pasted there on camera.
6. **Cursor** — install PowerToys and switch on **Mouse Highlighter** (`Win+Shift+H`, a coloured circle on every click) plus **Find My Mouse** (double-tap `Ctrl`, spotlight). Bump the pointer size two steps in *Settings → Accessibility → Mouse pointer and touch*. Record with OBS **Display Capture** — Window Capture can miss these overlays.
7. **Pace** — pause ~1 s after every click so the feedback is visible, and move the mouse slowly.
8. **Sound** — record the picture silent, cut it, then read the narration against the cut. Mono, close mic, no music under the voice.
9. **Test IBAN** — use the public test IBAN `DE89 3704 0044 0532 0130 00`. Never a customer's.

---

## Chapter A — the tour

### A1 · 0:00 (14 s) — Cold open

**On screen:** title card "Logger Helper v1.5.4", hold ~4 s → cut to Chrome, click the pinned Logger icon, the popup opens → hold the open popup while the last sentence lands.
**Lower third:** Logger Helper v1.5.4

> **EN** — This is the Logger — the toolbox the CS team keeps open while writing case notes. Log lines, dates, the work-day calculator, our links, the handbook, the forms, your notes and the tools: all of it one click away in the browser bar. In the next four minutes, what every button does.

> **DE** — Das ist der Logger — der Werkzeugkasten, den das CS-Team beim Schreiben von Fallnotizen offen hat. Logzeilen, Daten, der Arbeitstage-Rechner, unsere Links, das Handbuch, die Formulare, deine Notizen und die Tools: alles einen Klick entfernt in der Browserleiste. In den nächsten vier Minuten: was jeder Button macht.

### A2 · 0:14 (20 s) — First open: your initials

**On screen:** click the icon → one field, `Your initials...`, and **SUBMIT** → type `RT`, press Enter → main view builds → point at **Change initials** at the bottom of the list (don't click).
**Lower third:** Initials → stored locally, asked once

> **EN** — The first open asks for one thing: your initials. Type them, press Enter — they are stored locally, so you are never asked again. They go into every line you copy. Mistyped them? Change initials, at the bottom of the list, fixes that.

> **DE** — Beim ersten Öffnen fragt der Logger nur eine Sache: deine Initialen. Eintippen, Enter — sie werden lokal gespeichert, du wirst nie wieder gefragt. Sie stehen in jeder Zeile, die du kopierst. Verschrieben? „Change initials" unten in der Liste korrigiert das.

### A3 · 0:34 (35 s) — Fill it: Update Info

**On screen:** the fresh popup is empty (hold a beat) → **Tools** → **Update Info** → `Paste JSON here…` → paste the JSON from Confluence → **Apply** → the lists fill.
**Lower third:** Tools → Update Info → paste → Apply
**Watch out:** repeat this scene's last sentence in the outro — it's the most reassuring fact about updates.

> **EN** — A fresh install is empty on purpose — the content comes from our shared list. Open Tools, click Update Info, paste the JSON from Confluence and hit Apply. Log lines, shortcuts, whitelabel partners, formulas, copy-paste snippets and custom tools all arrive at once. And anything you added yourself is kept — it is re-appended below the shared list.

> **DE** — Eine frische Installation ist absichtlich leer — die Inhalte kommen aus unserer gemeinsamen Liste. Tools öffnen, Update Info anklicken, das JSON aus Confluence einfügen und auf Apply klicken. Logzeilen, Shortcuts, Whitelabel-Partner, Formulare, Copy-Paste-Snippets und eigene Tools sind auf einen Schlag da. Und was du selbst hinzugefügt hast, bleibt erhalten — es wird unter die gemeinsame Liste gehängt.

### A4 · 1:09 (35 s) — The log lines

**On screen:** hover the list (`25.08.2026 RT: <short label>`) → click a row → Alt-Tab to Notepad, paste (`25.08.2026_RT: <full message>`) → back in the popup, click **Adjust text size** twice.
**Lower third:** Click a row = line on your clipboard
**Watch out:** if a log code is set (e.g. RC) the copied line reads `DD.MM.YYYY_RC_INITIALS: …` — only mention it if your demo JSON sets one.

> **EN** — The main list is the heart of it. Every row is a prewritten log line, already stamped with today's date and your initials. Click it and the full text is on your clipboard — paste it straight into the case log. What you see in the row is a short label; what lands in the log is the long version. And if the popup is too tight to read, Adjust text size cycles through three sizes.

> **DE** — Die Hauptliste ist das Herzstück. Jede Zeile ist eine vorgeschriebene Logzeile, schon mit dem heutigen Datum und deinen Initialen. Ein Klick — und der vollständige Text liegt in der Zwischenablage, direkt zum Einfügen ins Fall-Log. In der Zeile steht das Kurzlabel, im Log landet die Langfassung. Und wenn das Popup zu klein ist: „Adjust text size" schaltet durch drei Schriftgrößen.

### A5 · 1:44 (20 s) — The three dates

**On screen:** point at `6 weeks:`, `+5 workdays:`, `+3 workdays:` → click **+3 workdays** → paste in Notepad.
**Lower third:** 6 weeks · +3 workdays · +5 workdays

> **EN** — Above the list are the three dates we need all day: six weeks back, and three or five working days ahead. One click copies the date in German format — weekends and public holidays already taken out.

> **DE** — Über der Liste stehen die drei Daten, die wir ständig brauchen: sechs Wochen zurück und drei oder fünf Arbeitstage nach vorn. Ein Klick kopiert das Datum im deutschen Format — Wochenenden und Feiertage sind schon rausgerechnet.

### A6 · 2:04 (35 s) — Work-day calculator

**On screen:** the three rows **Start** / **+work days** / **= End** → **Today** in Start, type `14`, **Calculate** → End fills, highlighted → click End, paste in Notepad → clear +work days, enter an End date instead, Calculate again → the day count is computed.
**Lower third:** Fill two fields → Calculate → third field

> **EN** — For every other date there is the work-day calculator. Fill any two of the three fields and Calculate gives you the third: start plus fourteen working days gives you the deadline — start and end give you the number of working days in between. The calculated field is highlighted, and clicking it copies it. The calendar button and Today save you typing. German federal holidays are included; state holidays are not, so check yourself around Reformationstag or Allerheiligen.

> **DE** — Für jedes andere Datum gibt es den Arbeitstage-Rechner. Fülle zwei der drei Felder, Calculate liefert das dritte: Start plus vierzehn Arbeitstage ergibt die Frist — Start und Ende ergeben die Anzahl der Arbeitstage dazwischen. Das berechnete Feld ist hervorgehoben, ein Klick darauf kopiert es. Das Kalender-Symbol und „Today" sparen Tippen. Die bundesweiten Feiertage sind berücksichtigt, Landesfeiertage nicht — bei Reformationstag oder Allerheiligen also selbst nachsehen.

### A7 · 2:39 (15 s) — Shortcut panel

**On screen:** scroll the shortcuts card, click a link (tab opens) → **+** → `Link name...` / `https://...` → save → the new row appears.
**Lower third:** "+" = your own shortcut

> **EN** — Under the list sits the shortcut panel — the pages we open twenty times a day. One click, one tab. The plus button adds your own, and those stay yours through every update.

> **DE** — Unter der Liste liegt das Shortcut-Panel — die Seiten, die wir zwanzigmal am Tag öffnen. Ein Klick, ein Tab. Mit dem Plus fügst du eigene hinzu, und die bleiben dir über jedes Update hinweg.

### A8 · 2:54 (40 s) — The four sidebars

**On screen:** **Whitelabel** → partner list, close → **Hand-book** → doc links, close → **Formulas** → into a category folder, into a sub-category, **Back to all categories**, then type two letters into `Search all forms...` → **Notes** → one note, then click a quick-copy snippet and paste it.
**Lower third:** Whitelabel · Hand-book · Formulas · Notes · Tools

> **EN** — Five buttons across the top open the sidebars. Whitelabel: our partners. Hand-book: the internal documentation. Formulas: every form, sorted into folders — click into a category, into a sub-category, and Back at each level. Once there are more than five entries a search box appears, and it searches every folder at once. Notes is your own scratchpad, plus quick-copy snippets: one click, text copied.

> **DE** — Fünf Buttons oben öffnen die Sidebars. Whitelabel: unsere Partner. Hand-book: die interne Dokumentation. Formulas: alle Formulare, in Ordner sortiert — in eine Kategorie klicken, in eine Unterkategorie, und mit „Back" jeweils zurück. Ab mehr als fünf Einträgen erscheint ein Suchfeld, und das durchsucht alle Ordner gleichzeitig. „Notes" ist dein eigener Notizblock, dazu Quick-Copy-Snippets: ein Klick, Text kopiert.

### A9 · 3:34 (35 s) — Tools: the calculators

**On screen:** **Tools** → the list (ABC, MP Calculator, IBAN Validator, Compare text, Update Info, then our own tools) → **MP Calculator**: 100 / 8,45 / 22,74 → **Calculate** → "Annual Consumption: … kWh" → **IBAN Validator**: test IBAN → "✓ Valid" → **Compare text**: two nearly identical strings → run → **ABC** → phonetic alphabet → pencil (**Edit tools**): hide one entry, **+ Add tool**, **Done**.
**Lower third:** MP in brutto, GP in netto, AP in netto
**Watch out:** don't click anything that opens a confirm dialog, and keep real ticket URLs out of the Tools list.

> **EN** — The Tools sidebar holds the calculators. ABC is the phonetic alphabet for spelling names on the phone. The MP Calculator back-solves annual consumption from a monthly prepayment — prepayment gross, base price and unit price net — and Calculate gives you the kilowatt-hours. The IBAN Validator checks an IBAN before you paste it anywhere. Compare text tells you whether two strings really match, optionally ignoring spaces and capitals. Below them sit our own tools — the Balance CSV Reporter and the Billing PDF Reader. The pencil hides what you never use, and adds any URL as a tool of your own.

> **DE** — In der Tools-Sidebar stecken die Rechner. ABC ist das Buchstabieralphabet fürs Telefon. Der MP-Rechner rechnet aus dem monatlichen Abschlag die Jahresmenge zurück — Abschlag brutto, Grundpreis und Arbeitspreis netto — und Calculate liefert die Kilowattstunden. Der IBAN-Validator prüft eine IBAN, bevor du sie irgendwo einfügst. „Compare text" sagt dir, ob zwei Texte wirklich identisch sind, optional ohne Leerzeichen und Groß-/Kleinschreibung. Darunter liegen unsere eigenen Tools — der Balance CSV Reporter und der Billing PDF Reader. Mit dem Stift blendest du aus, was du nie brauchst, und fügst jede URL als eigenes Tool hinzu.

### A10 · 4:09 (20 s) — Outro

**On screen:** back to the full popup for a beat, scrolled to the top so the whole toolbox is in frame → end card: "Questions, bugs, a log line for the shared list → Roy".
**Lower third:** Your entries survive every update
**Watch out:** don't linger on the version footer and don't mention the counter — it's temporary and not part of the story.

> **EN** — That is the tour. The one thing to remember: everything you add yourself — your shortcuts, your notes, your own tools — survives the next update. Questions, bugs, or a log line you want in the shared list: message Roy.

> **DE** — Das war die Tour. Das Wichtigste zum Mitnehmen: Alles, was du selbst hinzufügst — deine Shortcuts, deine Notizen, deine eigenen Tools — überlebt das nächste Update. Fragen, Fehler oder eine Logzeile, die in die gemeinsame Liste soll: schreib Roy.

---

## Chapter B — Mnemosyne & rollout (maintainers, separate video)

### B1 · 0:00 (35 s) — Mnemosyne, the settings editor

**On screen:** open the settings tool → left nav (General, Log Entries, Shortcut Links, Whitelabel, Handbook, Formulas, Copy/Paste Menu, Custom Tools, Import) with counts → point at "All changes saved locally".
**Lower third:** Mnemosyne · Logger settings editor

> **EN** — The shared list is not edited in the extension — it is edited here, in Mnemosyne, the Logger's settings editor. One view per list on the left, each with its entry count. Everything you type autosaves in this browser, so you can close the tab in the middle of an edit.

> **DE** — Die gemeinsame Liste wird nicht in der Erweiterung bearbeitet, sondern hier: in Mnemosyne, dem Einstellungs-Editor des Loggers. Links eine Ansicht pro Liste, jeweils mit Anzahl. Alles, was du tippst, wird automatisch in diesem Browser gespeichert — du kannst den Tab mitten in der Bearbeitung schließen.

### B2 · 0:35 (45 s) — Edit the lists

**On screen:** **Import** → paste the live JSON → **Load pasted JSON** → **Log Entries** → **+ Add entry** (short label, full message) → **Formulas Links** (URL, label, *Category*, *Sub-category*, show the autocomplete) → **General** → **Log Code**: type `RC`, then clear it.
**Lower third:** Category + sub-category = folder + folder

> **EN** — Always start from what is live: Import, paste the current JSON, load it. Then edit. Log entries take a short label and the full message — the label is what colleagues see, the message is what gets copied. Formulas take a URL and a label, plus an optional category and sub-category; the fields autocomplete from what is already there, and a folder exists the moment you name it. Under General, the Log Code puts a tag into every copied line — leave it blank for none.

> **DE** — Fang immer mit dem Live-Stand an: Import, aktuelles JSON einfügen, laden. Dann bearbeiten. Log Entries bestehen aus Kurzlabel und Volltext — das Label sehen die Kolleg:innen, den Volltext kopiert der Logger. Formulare brauchen URL und Label, dazu optional Kategorie und Unterkategorie; die Felder vervollständigen sich aus dem Bestand, und ein Ordner existiert, sobald du ihn benennst. Unter „General" setzt der Log Code ein Kürzel in jede kopierte Zeile — leer lassen heißt: keins.

### B3 · 1:20 (30 s) — Export the JSON

**On screen:** read the **Current content** stats → tick **Single-line format (for Confluence)** → **Copy JSON** (toast) → show **⬇** as the alternative (`logger-data.json`).
**Lower third:** Single-line format → Confluence code block

> **EN** — When it is right: check Current content first — it flags empty lists before the team gets them. Then tick Single-line format for the Confluence page, because one line pastes cleanly into a code block, and hit Copy JSON. The download button gives you logger-data.json for the archive.

> **DE** — Wenn es passt: erst „Current content" prüfen — dort fallen leere Listen auf, bevor das Team sie bekommt. Dann für die Confluence-Seite „Single-line format" anhaken, weil sich eine Zeile sauber in einen Code-Block einfügen lässt, und „Copy JSON" klicken. Der Download-Button gibt dir logger-data.json fürs Archiv.

### B4 · 1:50 (40 s) — Rollout, and when a release is needed

**On screen:** paste the new JSON into the extension's **Update Info** → **Apply** → result message → show a user-added entry still sitting below the shared list → cut to code: bump `version` in `manifest.json`, run `node dev-assets/precheck-remote-code.js`, then `build-zip.ps1`.
**Lower third:** New list = no new version

> **EN** — Rolling out a new list is one message to the team: new list on the Confluence page, Tools, Update Info, paste, Apply. No new version, and their own additions stay. Only a code change needs a release: bump the version in manifest.json, run the remote-code precheck, then build-zip. Never zip the folder by hand — dev-assets and the git metadata must stay out of the package.

> **DE** — Eine neue Liste ausrollen ist eine Nachricht ans Team: neue Liste auf der Confluence-Seite, Tools, Update Info, einfügen, Apply. Keine neue Version, und die eigenen Einträge bleiben. Nur eine Code-Änderung braucht ein Release: Version in manifest.json hochziehen, den Remote-Code-Precheck laufen lassen, dann build-zip. Den Ordner niemals per Hand zippen — dev-assets und die Git-Metadaten dürfen nicht ins Paket.

---

*Labels in this script quote the UI word for word (v1.5.4). If a label changes in the extension, update it here too.*
