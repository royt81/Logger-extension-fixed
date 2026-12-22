/**
 * Logger Helper — popup logic
 *
 * Static data (logEntries, linkList, *Links, copyPasteMenu) is loaded from
 * a-lists.js before this file runs. See a-lists.js for the data contract.
 */

// =====================================================================
// Constants & module-level state
// =====================================================================
const INITIALS_KEY = 'logger_initials';
const TOOLS_HIDDEN_KEY = 'logger_tools_hidden';
const TOOLS_CUSTOM_KEY = 'logger_tools_custom';
const VAT_RATE = 1.19; // German MwSt
const contact = document.getElementById('contact');
const today = new Date();
const dateToday = formatDateDE(today);

// Sidebar elements; created lazily, removed on close.
let whitelabelSidebar = null;
let handbookSidebar = null;
let formulasSidebar = null;
let notesSidebar = null;
let phoneticSidebar = null;
let toolsSidebar = null;

// Formulas sidebar view state. null = top level; otherwise the name of the
// category (and, once inside one, optionally the sub-category) currently
// open. Reset every time the sidebar is opened.
let formulasOpenGroup = null;
let formulasOpenSubgroup = null;
let formulasFilter = '';


// Note add-form element (lives in main content, below #oldDate).
let noteFormEl = null;

// Link add-form element (lives in main content, below #shortcutsWrapper).
let linkFormEl = null;

// localStorage keys.
const NOTES_KEY           = 'logger_notes';
const LINKS_KEY           = 'logger_links';       // unified list (static + custom)
const QUICK_COPY_KEY      = 'logger_quick_copy';  // quick-copy items in Notes sidebar
const WHITELABEL_KEY      = 'logger_whitelabel';
const HANDBOOK_KEY        = 'logger_handbook';
const FORMULAS_KEY        = 'logger_formulas';
const LOGENTRIES_KEY      = 'logger_logentries';
const PHONETIC_KEY        = 'logger_phonetic';
const LOGCODE_KEY         = 'logger_log_code'; // set by update-info.html (SCHEMA.logCode)
const DATA_UPDATED_KEY    = 'logger_data_updated_at'; // set by update-info.html
const THEME_KEY           = 'logger_theme';      // 'blue' | 'warm' | 'dark'
const TEXT_SIZE_KEY       = 'logger_text_size';  // 'small' | 'normal' | 'large'

// Theme and text size live on <html> as data attributes; index.css does
// the rest. Applied first so the popup never flashes the wrong colours.
applyDisplaySettings();
function applyDisplaySettings() {
  const root = document.documentElement;
  root.dataset.theme = localStorage.getItem(THEME_KEY) || 'blue';
  root.dataset.size  = localStorage.getItem(TEXT_SIZE_KEY) || 'normal';
}

// Update Info schema — data structure and validation
const UPDATE_INFO_SCHEMA = {
  logCode:          { label: 'Log Code (RC tag)',    storageKey: 'logger_log_code',        mode: 'string' },
  logEntries:       { label: 'Logger entries',      storageKey: 'logger_logentries',      mode: 'raw' },
  linkList:         { label: 'Top shortcuts',       storageKey: 'logger_links',           mode: 'nameUrl' },
  whitelabelLinks:  { label: 'Whitelabel partners',  storageKey: 'logger_whitelabel',      mode: 'nameUrl' },
  handbookLinks:    { label: 'Handbook links',       storageKey: 'logger_handbook',        mode: 'nameUrl' },
  formulasLinks:    { label: 'Formulas / forms',     storageKey: 'logger_formulas',        mode: 'nameUrl' },
  phoneticAlphabet: { label: 'Phonetic alphabet',    storageKey: 'logger_phonetic',        mode: 'raw' },
  copyPasteMenu:    { label: 'Copy/Paste menu',      storageKey: 'logger_quick_copy',      mode: 'labelText' },
  customTools:      { label: 'Custom tools',         storageKey: 'logger_tools_custom',    mode: 'nameUrl' },
  textLibrary:      { label: 'Text library',         storageKey: 'logger_text_library',    mode: 'library' },
};

// Built-in seed lists from a-lists.js, keyed like UPDATE_INFO_SCHEMA and in
// the same {name,url} / {label,text} shape the storage keys use. merge-custom.js
// needs these to tell a real user addition apart from a factory entry the
// shared JSON has since dropped.
function updateDefaultsFor(key) {
  const asNameUrl   = (list) => (Array.isArray(list) ? list : []).map(([url, name, group, subgroup]) => ({ name, url, group: group || '', subgroup: subgroup || '' }));
  const asLabelText = (list) => (Array.isArray(list) ? list : []).map(([label, text]) => ({ label, text }));
  switch (key) {
    case 'linkList':        return asNameUrl(linkList);
    case 'whitelabelLinks': return asNameUrl(whitelabelLinks);
    case 'handbookLinks':   return asNameUrl(handbookLinks);
    case 'formulasLinks':   return asNameUrl(formulasLinks);
    case 'copyPasteMenu':   return asLabelText(copyPasteMenu);
    default:                return [];  // customTools has no a-lists.js seed
  }
}

// Inline update info UI state
let updateInfoFormEl = null;

// logCode (from a-lists.js) is only the built-in default. Once Update Info
// has pushed a value — even an explicit empty string, to turn the tag back
// off — that always wins, same as every other list on this page.
function getLogCode() {
  const stored = localStorage.getItem(LOGCODE_KEY);
  return stored !== null ? stored : logCode;
}

// Initials prompt elements (created up front so we can prefill from storage).
const nameInput = document.createElement('input');
nameInput.id = 'nameInput';
nameInput.placeholder = 'Your initials...';
nameInput.className = 'contactObject';

const submitButton = document.createElement('button');
submitButton.id = 'button';
submitButton.className = 'contactObject';
submitButton.innerText = 'SUBMIT';
submitButton.addEventListener('click', run);

contact.appendChild(nameInput);
contact.appendChild(submitButton);

// Submit on Enter from anywhere in the popup root.
contact.addEventListener('keydown', (event) => {
  if (event.defaultPrevented) return;
  if (event.key === 'Enter') {
    run();
    event.preventDefault();
  }
}, true);

// If we already know the user, skip the prompt.
showVersionFooter();

const storedInitials = localStorage.getItem(INITIALS_KEY);
if (storedInitials) {
  nameInput.value = storedInitials;
  run();
}

// =====================================================================
// Boot — called after initials are known
// =====================================================================
function run() {
  const rawInitials = nameInput.value.trim();
  if (!rawInitials) {
    alert('Please enter your initials first.');
    return;
  }

  const workerInitials = rawInitials.toUpperCase();
  localStorage.setItem(INITIALS_KEY, workerInitials);
  nameInput.value = workerInitials;
  contact.innerHTML = '';

  migrateHandbookLinks();
  buildSections();
  buildDateShortcuts();
  buildShortcutLinks();
  buildLogList();
  buildMPCalculator();
  buildTextCompare();
  showVersionFooter();
  focusGlobalSearch();
}

// Target of the "relax" link in the version footer. Opened through
// openLink() like every other link in the popup, so a popup-blocked
// window.open() can't swallow it.
const RELAX_URL = 'https://curious-quest-mda.pages.dev/';

function showVersionFooter() {
  const el = document.getElementById('version-footer');
  if (!el) return;
  el.textContent = '';

  // getManifest() throws when the page is opened outside the extension
  // (e.g. straight from disk); the relax link still renders in that case.
  let version = '';
  try { version = chrome.runtime.getManifest().version; } catch (_) {}
  if (version) el.appendChild(document.createTextNode('v' + version + ' \u00b7 '));

  const relax = document.createElement('span');
  relax.id = 'version-relax';
  relax.textContent = 'relax';
  relax.title = 'Take a break';
  relax.setAttribute('role', 'link');
  relax.tabIndex = 0;

  const open = (event) => {
    event.stopPropagation();
    openLink(RELAX_URL);
  };
  relax.addEventListener('click', open);
  relax.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open(event);
    }
  });

  el.appendChild(relax);
}

// One-time cleanup: these three lived in the Handbook sidebar before being
// moved into the Tools sidebar. Drop them from any user's stored handbook
// list so they don't appear in both places. User-added items are preserved.
function migrateHandbookLinks() {
  const stored = localStorage.getItem(HANDBOOK_KEY);
  if (!stored) return;
  try {
    const items = JSON.parse(stored);
    const LEGACY = new Set([
      '__mp_calc__',
      'csv-balance-reporter.html',
      'https://www.iban-rechner.de/iban_validieren.html',
    ]);
    const filtered = items.filter(item => !LEGACY.has(item.url));
    if (filtered.length !== items.length) {
      localStorage.setItem(HANDBOOK_KEY, JSON.stringify(filtered));
    }
  } catch { /* ignore malformed storage */ }
}

// =====================================================================
// Layout — top bar, content scaffolding
// =====================================================================
function buildSections() {
  // Top bar with sidebars
  const topBar = document.createElement('div');
  topBar.id = 'topBar';

  topBar.setAttribute('role', 'navigation');
  topBar.setAttribute('aria-label', 'Sections');
  topBar.appendChild(makeTopBarButton('Whitelabel', toggleWhitelabelSidebar, 'tag'));
  topBar.appendChild(makeTopBarButton('Hand-book',  toggleHandbookSidebar,   'book'));
  topBar.appendChild(makeTopBarButton('Formulas',   toggleFormulasSidebar,   'form'));
  topBar.appendChild(makeTopBarButton('Notes',      toggleNotesSidebar,      'note'));
  topBar.appendChild(makeTopBarButton('Tools',      toggleToolsSidebar,      'tool'));

  // Main content column
  const mainSideContact = document.createElement('div');
  mainSideContact.id = 'mainSideContact';

  const oldDate = document.createElement('div');
  oldDate.id = 'oldDate';

  const eventList = document.createElement('div');
  eventList.id = 'eventList';

  // shortcutsWrapper = card shell; shortcutsTable = scrollable body inside it.
  const shortcutsWrapper = document.createElement('div');
  shortcutsWrapper.id = 'shortcutsWrapper';

  const shortcutsTable = document.createElement('div');
  shortcutsTable.id = 'shortcutsTable';

  const linksAddBtn = document.createElement('button');
  linksAddBtn.id = 'linksAddBtn';
  linksAddBtn.className = 'pill-btn';
  linksAddBtn.title = 'Add link';
  linksAddBtn.appendChild(svgIcon('plus', 14));
  linksAddBtn.appendChild(document.createTextNode('Add'));
  linksAddBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openLinkForm();
  });

  shortcutsWrapper.appendChild(makeSectionHead('Links'));
  shortcutsWrapper.appendChild(shortcutsTable);
  // Add sits at the bottom right, like Edit in the log card.
  const linksFoot = document.createElement('div');
  linksFoot.className = 'links-foot';
  linksFoot.appendChild(linksAddBtn);
  shortcutsWrapper.appendChild(linksFoot);

  const mpCalculator = document.createElement('div');
  mpCalculator.id = 'MPCalculator';

  // Hidden by default — toggled from the Tools sidebar.
  const textCompare = document.createElement('div');
  textCompare.id = 'textCompare';

  const ibanPanel = document.createElement('div');
  ibanPanel.id = 'ibanPanel';

  mainSideContact.appendChild(oldDate);
  mainSideContact.appendChild(eventList);
  mainSideContact.appendChild(shortcutsWrapper);
  mainSideContact.appendChild(mpCalculator);
  mainSideContact.appendChild(textCompare);
  mainSideContact.appendChild(ibanPanel);

  // Any rebuild (new initials, Update Info) starts back on the main view.
  toolPanelEl = null;
  toolPanelKey = null;

  contact.appendChild(buildAppHeader());
  contact.appendChild(topBar);
  contact.appendChild(buildGlobalSearch());
  contact.appendChild(mainSideContact);
  requestAnimationFrame(updateMenuTop);
}

// Menus open just under the section bar, wherever that ends up.
function updateMenuTop() {
  const bar = document.getElementById('topBar');
  if (bar) contact.style.setProperty('--menu-top', (bar.offsetTop + bar.offsetHeight + 6) + 'px');
}

function makeTopBarButton(label, onClick, icon) {
  const btn = document.createElement('button');
  btn.className = 'topBarButton';
  btn.dataset.section = label;
  btn.setAttribute('aria-pressed', 'false');
  if (icon) btn.appendChild(svgIcon(icon, 18));
  const span = document.createElement('span');
  span.innerText = label;
  btn.appendChild(span);
  btn.addEventListener('click', (event) => {
    event.stopPropagation();
    onClick();
    syncHeaderState();
  });
  return btn;
}

// =====================================================================
// Date shortcuts + work-day calculator
// =====================================================================
function buildDateShortcuts() {
  const sixWeeksAgo       = offsetDate(today, -42);
  const fiveWorkDaysLater = addWorkDays(today, 5);
  const threeWorkDaysLater = addWorkDays(today, 3);

  const oldDate = document.getElementById('oldDate');
  oldDate.innerHTML = '';

  oldDate.appendChild(makeDateUnit('6 weeks',     sixWeeksAgo));
  oldDate.appendChild(makeDateUnit('+5 workdays', fiveWorkDaysLater));
  oldDate.appendChild(makeDateUnit('+3 workdays', threeWorkDaysLater));

  buildWorkDayCalculator();
}

function makeDateUnit(label, date) {
  const el = document.createElement('div');
  el.className = 'dateUnit';
  el.title = 'Copy ' + formatDateDE(date);
  const l = document.createElement('span');
  l.className = 'dateUnit-label';
  l.textContent = label;
  const d = document.createElement('span');
  d.className = 'dateUnit-date';
  d.textContent = formatDateDE(date);
  el.appendChild(l);
  el.appendChild(d);
  el.addEventListener('click', () => copyText(formatDateDE(date)));
  return el;
}

function buildWorkDayCalculator() {
  const container = document.getElementById('oldDate');

  const calc = document.createElement('div');
  calc.id = 'workDayCalc';

  const toggle = document.createElement('button');
  toggle.className = 'calcToggle';
  toggle.innerHTML = 'Work day calculator <span class="calcArrow">▼</span>';
  calc.appendChild(toggle);

  const calcBody = document.createElement('div');
  calcBody.id = 'workDayCalcBody';
  calc.appendChild(calcBody);

  toggle.addEventListener('click', () => {
    const open = calcBody.classList.toggle('open');
    toggle.querySelector('.calcArrow').innerText = open ? '▲' : '▼';
  });

  calcBody.appendChild(makeCalcRow('Start',       'text',   'calcStart'));
  calcBody.appendChild(makeCalcRow('+work days',  'number', 'calcDays'));
  calcBody.appendChild(makeCalcRow('= End',       'text',   'calcEnd'));

  container.appendChild(calc);

  const startInput = document.getElementById('calcStart');
  const daysInput  = document.getElementById('calcDays');
  const endInput   = document.getElementById('calcEnd');

  // Track which field is currently auto-calculated so editing it cancels the auto state.
  let autoField = null;
  const clearAuto = () => [startInput, daysInput, endInput].forEach(i => i.classList.remove('calc-result'));

  function recalc() {
    const sv = startInput.value.trim();
    const dv = daysInput.value.trim();
    const ev = endInput.value.trim();

    // Decide which field to compute: an empty field, otherwise the current auto field.
    let toCalc = null;
    if      (!sv) toCalc = 'start';
    else if (!dv) toCalc = 'days';
    else if (!ev) toCalc = 'end';
    else          toCalc = autoField;
    if (!toCalc) return;

    if (toCalc === 'end' && sv && dv) {
      const days = parseInt(dv, 10);
      if (Number.isNaN(days)) return;
      clearAuto(); autoField = 'end';
      endInput.value = formatDateDE(addWorkDays(parseDateDE(sv), days));
      endInput.classList.add('calc-result');
    } else if (toCalc === 'days' && sv && ev) {
      clearAuto(); autoField = 'days';
      daysInput.value = countWorkDays(parseDateDE(sv), parseDateDE(ev));
      daysInput.classList.add('calc-result');
    } else if (toCalc === 'start' && dv && ev) {
      const days = parseInt(dv, 10);
      if (Number.isNaN(days)) return;
      clearAuto(); autoField = 'start';
      startInput.value = formatDateDE(addWorkDays(parseDateDE(ev), -days));
      startInput.classList.add('calc-result');
    }
  }

  // Editing a field manually cancels its auto-calculated state.
  startInput.addEventListener('input', () => { if (autoField === 'start') autoField = null; });
  daysInput .addEventListener('input', () => { if (autoField === 'days')  autoField = null; });
  endInput  .addEventListener('input', () => { if (autoField === 'end')   autoField = null; });

  const calcBtn = document.createElement('button');
  calcBtn.className = 'calcButton';
  calcBtn.innerText = 'Calculate';
  calcBtn.addEventListener('click', recalc);
  calcBody.appendChild(calcBtn);

  // Click an auto-calculated date field to copy it.
  [startInput, endInput].forEach(input => {
    input.addEventListener('click', () => {
      if (input.classList.contains('calc-result') && input.value) {
        copyText(input.value);
      }
    });
  });
}

function makeCalcRow(labelText, type, id) {
  const row = document.createElement('div');
  row.className = 'calcRow';

  const label = document.createElement('span');
  label.className = 'calcLabel';
  label.innerText = labelText;

  const input = document.createElement('input');
  input.type = type;
  input.id = id;
  input.className = 'calcInput';
  if (type === 'number') { input.placeholder = '0'; input.step = '1'; }
  if (type === 'text')   { input.placeholder = 'DD.MM.YYYY'; }

  row.appendChild(label);
  row.appendChild(input);

  // Date inputs get a calendar picker + Today shortcut.
  if (type === 'text') {
    const calBtn = document.createElement('button');
    calBtn.className = 'calcCalBtn';
    calBtn.title = 'Pick a date';
    calBtn.innerText = '📅';

    const hiddenDate = document.createElement('input');
    hiddenDate.type = 'date';
    hiddenDate.className = 'calcHiddenDate';

    const todayBtn = document.createElement('button');
    todayBtn.className = 'calcTodayBtn';
    todayBtn.innerText = 'Today';
    todayBtn.addEventListener('click', () => {
      input.value = formatDateDE(new Date());
    });

    calBtn.addEventListener('click', () => hiddenDate.showPicker());
    hiddenDate.addEventListener('change', () => {
      if (hiddenDate.value) {
        input.value = formatDateDE(new Date(hiddenDate.value + 'T00:00:00'));
      }
    });

    row.appendChild(calBtn);
    row.appendChild(todayBtn);
    row.appendChild(hiddenDate);
  }

  return row;
}

// =====================================================================
// Logger entry list + utility buttons (text size, change initials)
// =====================================================================
function buildLogList() {
  const eventList = document.getElementById('eventList');
  const workerInitials = nameInput.value.toUpperCase();
  eventList.innerHTML = '';

  const editBtn = makePill(logEditMode ? 'check' : 'pen', logEditMode ? 'Done' : 'Edit',
    logEditMode ? 'Finish editing' : 'Add, edit or remove log lines');
  editBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    logEditMode = !logEditMode;
    closeNoteForm();
    buildLogList();
  });
  eventList.setAttribute('aria-label', 'Log lines');
  eventList.classList.toggle('editing', logEditMode === true);

  if (logEditMode) {
    const hint = document.createElement('div');
    hint.className = 'log-edit-hint';
    const star = svgIcon('star', 12);
    star.classList.add('own-star');
    hint.appendChild(star);
    hint.appendChild(document.createTextNode(
      ' = your own line, kept when the team list is updated. Changes to team lines last until the next Update Info.'));
    eventList.appendChild(hint);
  }

  getLogEntries().forEach((entry, i) => {
    const [shortLabel, fullMessage, own] = entry;
    const item = document.createElement('div');
    item.className = `item ${i % 2 === 0 ? 'item-even' : 'item-odd'}`;
    item.title = buildLogLine(fullMessage);
    const text = document.createElement('span');
    text.className = 'item-text';
    // An entry with no label copies just the date and initials.
    // Same look as the copied line: date and initials, then the label.
    const prefix = document.createElement('span');
    prefix.className = 'item-prefix';
    prefix.textContent = `${dateToday} ${workerInitials}:`;
    text.appendChild(prefix);
    if (shortLabel) text.appendChild(document.createTextNode(' ' + shortLabel));
    if (own === true) {
      const star = svgIcon('star', 12);
      star.classList.add('own-star');
      star.title = 'Added by you';
      text.appendChild(star);
    }
    item.appendChild(text);

    if (logEditMode) {
      const edit = document.createElement('button');
      edit.className = 'text-row-btn';
      edit.title = 'Edit this log line';
      edit.appendChild(svgIcon('pen', 14));
      edit.addEventListener('click', (e) => {
        e.stopPropagation();
        showNoteForm(makeLogForm({ label: shortLabel, text: fullMessage }, (v) => {
          const list = getLogEntries();
          list[i] = own === true ? [v.label, v.text, true] : [v.label, v.text];
          saveLogEntries(list);
        }), item);
      });
      const del = document.createElement('button');
      del.className = 'text-row-btn danger';
      del.title = 'Remove this log line';
      del.appendChild(svgIcon('x', 14));
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!confirm(`Remove the log line \u201c${shortLabel || '(date and initials only)'}\u201d?`)) return;
        const list = getLogEntries();
        list.splice(i, 1);
        saveLogEntries(list);
      });
      item.appendChild(edit);
      item.appendChild(del);
    } else {
      const state = document.createElement('span');
      state.className = 'item-state';
      state.appendChild(svgIcon('copy', 16));
      item.appendChild(state);
      item.addEventListener('click', async () => {
        if (await copyText(buildLogLine(fullMessage))) flashCopied(item, state);
      });
    }
    eventList.appendChild(item);
  });

  if (logEditMode) {
    const add = document.createElement('button');
    add.className = 'log-add-btn';
    add.appendChild(svgIcon('plus', 15));
    add.appendChild(document.createTextNode('Add log line'));
    add.addEventListener('click', (e) => {
      e.stopPropagation();
      showNoteForm(makeLogForm({}, (v) => {
        const list = getLogEntries();
        // true marks it as yours, so Update Info keeps it
        list.push([v.label, v.text, true]);
        saveLogEntries(list);
      }), add);
    });
    eventList.appendChild(add);
  }
  const foot = document.createElement('div');
  foot.className = 'log-foot';
  foot.appendChild(editBtn);
  eventList.appendChild(foot);
}

// Edit mode for the log lines (the Edit / Done button in the card).
var logEditMode = false;

function makeLogForm(values, apply) {
  return makeEntryForm([
    { key: 'label', placeholder: 'Short label shown in the list (e.g. WP E01)' },
    { key: 'text',  placeholder: 'Full message that gets copied after date and initials', area: 3 },
  ], values, (v) => {
    if (!v.text) return 'text';
    apply(v);
    buildLogList();
  });
}

function saveLogEntries(list) {
  localStorage.setItem(LOGENTRIES_KEY, JSON.stringify(list));
  buildLogList();
}

// The full line that goes to the clipboard for a log entry.
// The log code tag is optional — omit it (and its extra underscore)
// entirely when blank, instead of hardcoding "_RC_". getLogCode()
// prefers whatever Update Info has pushed to storage over the
// a-lists.js default, so the Logger Settings Tool's Log Code field
// actually takes effect once pasted through Update Info.
function buildLogLine(fullMessage) {
  const workerInitials = (localStorage.getItem(INITIALS_KEY) || nameInput.value || '').toUpperCase();
  const activeLogCode = getLogCode();
  const codeTag = (typeof activeLogCode === 'string' && activeLogCode.trim()) ? activeLogCode.trim() + '_' : '';
  return `${dateToday}_${codeTag}${workerInitials}: ${fullMessage}`;
}

// =====================================================================
// Top shortcut links
// =====================================================================

// Returns all links from localStorage. On first run seeds from a-lists.js linkList.
function getLinks() {
  const stored = localStorage.getItem(LINKS_KEY);
  if (stored !== null) {
    try { return JSON.parse(stored); } catch { return []; }
  }
  const initial = linkList.map(([url, name]) => ({ name, url }));
  localStorage.setItem(LINKS_KEY, JSON.stringify(initial));
  return initial;
}

function saveLinks(links) {
  localStorage.setItem(LINKS_KEY, JSON.stringify(links));
}

function buildShortcutLinks() {
  const shortcutsTable = document.getElementById('shortcutsTable');
  shortcutsTable.innerHTML = '';

  const links = getLinks();
  links.forEach(({ name, url }, idx) => {
    const row = document.createElement('div');
    row.className = 'link-element-custom';

    const label = document.createElement('span');
    label.className = 'link-element-label';
    label.innerText = name;
    label.addEventListener('click', () => openLink(url));

    const delBtn = document.createElement('button');
    delBtn.className = 'link-delete-btn';
    delBtn.title = 'Remove link';
    delBtn.innerText = '×';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const current = getLinks();
      current.splice(idx, 1);
      saveLinks(current);
      buildShortcutLinks();
    });

    row.appendChild(label);
    row.appendChild(delBtn);
    shortcutsTable.appendChild(row);
  });
}

function openLinkForm() {
  closeLinkForm();

  linkFormEl = document.createElement('div');
  linkFormEl.id = 'linkForm';

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'note-form-input';
  nameInput.placeholder = 'Link name...';

  const urlInput = document.createElement('input');
  urlInput.type = 'text';
  urlInput.className = 'note-form-input';
  urlInput.placeholder = 'https://...';

  const btnRow = document.createElement('div');
  btnRow.className = 'note-form-btns';

  const saveBtn = document.createElement('button');
  saveBtn.className = 'note-form-save';
  saveBtn.innerText = 'Save';
  saveBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const name = nameInput.value.trim();
    let url = urlInput.value.trim();
    if (!name) { nameInput.focus(); return; }
    if (!url)  { urlInput.focus();  return; }
    if (!/^(https?|file|ftp|chrome|edge|about|mailto|tel):/i.test(url)) url = 'https://' + url;
    const links = getLinks();
    // custom: true survives Update Info — see mergeWithCustom().
    links.push({ name, url, custom: true });
    saveLinks(links);
    closeLinkForm();
    buildShortcutLinks();
  });

  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'note-form-cancel';
  cancelBtn.innerText = 'Cancel';
  cancelBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeLinkForm();
  });

  btnRow.appendChild(saveBtn);
  btnRow.appendChild(cancelBtn);
  linkFormEl.appendChild(nameInput);
  linkFormEl.appendChild(urlInput);
  linkFormEl.appendChild(btnRow);

  // Insert after the whole wrapper card
  const wrapper = document.getElementById('shortcutsWrapper');
  if (wrapper) wrapper.after(linkFormEl);

  nameInput.focus();
}

function closeLinkForm() {
  if (linkFormEl) {
    linkFormEl.remove();
    linkFormEl = null;
  }
}

// =====================================================================
// MP Calculator — back-solve annual consumption from a monthly bill
// =====================================================================
function buildMPCalculator() {
  const root = document.getElementById('MPCalculator');
  root.innerHTML = '';

  const warningLabel = document.createElement('div');
  warningLabel.id = 'warningLabel';
  warningLabel.innerText = 'MP in brutto, GP in netto, AP in netto';

  const inputElements = document.createElement('div');
  inputElements.id = 'inputElements';

  const endPrice  = makeMpInput('endPrice',  'MP 100 €');
  const basePrice = makeMpInput('basePrice', 'GP 8,45 €');
  const workPrice = makeMpInput('workPrice', 'AP 22,74 ¢');

  inputElements.appendChild(endPrice);
  inputElements.appendChild(basePrice);
  inputElements.appendChild(workPrice);

  const calculate = document.createElement('div');
  calculate.id = 'calculate';
  calculate.innerText = 'Calculate';
  calculate.addEventListener('click', runMPCalculation);

  // Result element is intentionally separate from the inputs so we no longer
  // destroy the form on each calculation.
  const result = document.createElement('div');
  result.id = 'mpResult';

  root.appendChild(warningLabel);
  root.appendChild(inputElements);
  root.appendChild(calculate);
  root.appendChild(result);
}

function makeMpInput(id, placeholder) {
  const input = document.createElement('input');
  input.id = id;
  input.className = 'MPCalculatorInput';
  input.placeholder = placeholder;
  return input;
}

function runMPCalculation() {
  const endPriceEl  = document.getElementById('endPrice');
  const basePriceEl = document.getElementById('basePrice');
  const workPriceEl = document.getElementById('workPrice');
  const result      = document.getElementById('mpResult');

  if (!endPriceEl.value.trim() || !basePriceEl.value.trim() || !workPriceEl.value.trim()) {
    result.innerText = 'Please fill all the fields.';
    result.className = 'mpResult-error';
    return;
  }

  const valueEnd  = parseGermanNumber(endPriceEl.value);
  const valueBase = parseGermanNumber(basePriceEl.value);
  const valueWork = parseGermanNumber(workPriceEl.value);

  if (Number.isNaN(valueEnd) || Number.isNaN(valueBase) || Number.isNaN(valueWork) || valueWork === 0) {
    result.innerText = 'Could not parse one of the values.';
    result.className = 'mpResult-error';
    return;
  }

  const annualKwh = ((valueEnd - (valueBase * VAT_RATE)) / ((valueWork / 100) * VAT_RATE)) * 12;
  result.innerText = `Annual Consumption: ${Math.round(annualKwh)} kWh`;
  result.className = 'mpResult-ok';
}

function toggleMPCalculator() {
  openToolPanel('mp');
}

function parseGermanNumber(value) {
  // Strip anything that isn't a digit, comma, or dot.
  let s = String(value).replace(/[^0-9,.]/g, '');
  // Treat dots as thousands separators, comma as decimal.
  s = s.replace(/\./g, '').replace(',', '.');
  return parseFloat(s);
}

// =====================================================================
// Compare-text tool — checks if two strings match ignoring whitespace.
// Useful for confirming a pasted IBAN or email address.
// =====================================================================
function buildTextCompare() {
  const root = document.getElementById('textCompare');
  root.innerHTML = '';

  const title = document.createElement('div');
  title.id = 'textCompareTitle';
  title.innerText = 'Compare text';

  const inputA = document.createElement('textarea');
  inputA.id = 'textCompareA';
  inputA.className = 'textCompare-input';
  inputA.placeholder = 'Text 1…';
  inputA.rows = 2;

  const inputB = document.createElement('textarea');
  inputB.id = 'textCompareB';
  inputB.className = 'textCompare-input';
  inputB.placeholder = 'Text 2…';
  inputB.rows = 2;

  // Toggle row: which normalisations to apply before comparing.
  const opts = document.createElement('div');
  opts.id = 'textCompareOpts';
  // "Ignore spaces" defaults on (preserves the original behaviour).
  // "Ignore case" defaults off.
  opts.appendChild(makeCompareToggle('textCompareIgnoreSpaces', 'Ignore spaces', true));
  opts.appendChild(makeCompareToggle('textCompareIgnoreCase',   'Ignore case',   false));

  const runBtn = document.createElement('div');
  runBtn.id = 'textCompareRun';
  runBtn.innerText = 'Run';
  runBtn.addEventListener('click', runTextCompare);

  // Result element is separate so we don't destroy the form on each run.
  const result = document.createElement('div');
  result.id = 'textCompareResult';

  root.appendChild(title);
  root.appendChild(inputA);
  root.appendChild(inputB);
  root.appendChild(opts);
  root.appendChild(runBtn);
  root.appendChild(result);

  // Live-clear the previous result while the user edits.
  [inputA, inputB].forEach(el => el.addEventListener('input', () => {
    result.innerText = '';
    result.className = '';
  }));
}

function makeCompareToggle(id, label, defaultOn) {
  const btn = document.createElement('button');
  btn.id = id;
  btn.type = 'button';
  btn.className = 'textCompare-opt' + (defaultOn ? ' active' : '');
  btn.innerText = label;
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    btn.classList.toggle('active');
  });
  return btn;
}

function runTextCompare() {
  const a = document.getElementById('textCompareA').value;
  const b = document.getElementById('textCompareB').value;
  const result = document.getElementById('textCompareResult');
  result.innerHTML = '';

  if (!a.trim() || !b.trim()) {
    result.innerText = 'Please fill both fields.';
    result.className = 'textCompare-error';
    return;
  }

  const ignoreSpaces = document.getElementById('textCompareIgnoreSpaces').classList.contains('active');
  const ignoreCase   = document.getElementById('textCompareIgnoreCase').classList.contains('active');

  // Apply the selected normalisations. The diff is computed on the
  // normalised strings, so what you see highlighted is exactly what
  // was compared.
  let normA = a, normB = b;
  if (ignoreSpaces) {
    normA = normA.replace(/\s+/g, '');
    normB = normB.replace(/\s+/g, '');
  }
  if (ignoreCase) {
    normA = normA.toLowerCase();
    normB = normB.toLowerCase();
  }

  if (normA === normB) {
    result.innerText = '✓ Match';
    result.className = 'textCompare-ok';
    return;
  }

  // Strings differ — show both, highlighting the diverging characters.
  result.className = 'textCompare-error';

  const header = document.createElement('div');
  header.className = 'textCompare-header';
  header.innerText = '✗ No match';
  result.appendChild(header);

  const ops = diffChars(normA, normB);
  result.appendChild(renderDiffLine('Text 1: ', ops, true));
  result.appendChild(renderDiffLine('Text 2: ', ops, false));
}

// Character-level diff (LCS backtrack). Returns ops in order:
//   { type: 'eq',  char } — present in both
//   { type: 'del', char } — present in A only (extra in Text 1)
//   { type: 'ins', char } — present in B only (extra in Text 2)
function diffChars(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1] + 1
        : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  const ops = [];
  let i = m, j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) {
      ops.push({ type: 'eq',  char: a[i - 1] }); i--; j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      ops.push({ type: 'ins', char: b[j - 1] }); j--;
    } else {
      ops.push({ type: 'del', char: a[i - 1] }); i--;
    }
  }
  return ops.reverse();
}

// Render one line of the diff. `forA = true` shows Text 1 (eq + del),
// `forA = false` shows Text 2 (eq + ins).
function renderDiffLine(prefix, ops, forA) {
  const line = document.createElement('div');
  line.className = 'textCompare-line';

  const prefixSpan = document.createElement('span');
  prefixSpan.className = 'textCompare-prefix';
  prefixSpan.innerText = prefix;
  line.appendChild(prefixSpan);

  ops.forEach(op => {
    if (op.type === 'eq') {
      const s = document.createElement('span');
      s.className = 'textCompare-eq';
      s.innerText = op.char;
      line.appendChild(s);
    } else if (forA && op.type === 'del') {
      const s = document.createElement('span');
      s.className = 'textCompare-del';
      s.innerText = op.char;
      line.appendChild(s);
    } else if (!forA && op.type === 'ins') {
      const s = document.createElement('span');
      s.className = 'textCompare-ins';
      s.innerText = op.char;
      line.appendChild(s);
    }
  });

  return line;
}

function toggleTextCompare() {
  openToolPanel('compare');
}

function toggleIbanPanel() {
  openToolPanel('iban');
}

function buildIbanPanel(el) {
  el.innerHTML = '';

  const title = document.createElement('div');
  title.className = 'iban-title';
  title.textContent = 'IBAN Validator';

  const input = document.createElement('input');
  input.id = 'ibanInput';
  input.className = 'iban-input';
  input.placeholder = 'Enter IBAN…';
  input.spellcheck = false;

  const result = document.createElement('div');
  result.className = 'iban-result';

  const bottomRow = document.createElement('div');
  bottomRow.className = 'iban-bottom-row';

  const formatted = document.createElement('div');
  formatted.className = 'iban-formatted';

  const copyBtn = document.createElement('button');
  copyBtn.className = 'iban-copy-btn';
  copyBtn.textContent = 'Copy';
  copyBtn.style.display = 'none';
  copyBtn.addEventListener('click', () => {
    const raw = input.value.replace(/\s+/g, '').toUpperCase();
    copyText(raw).then((ok) => {
      if (!ok) return;
      copyBtn.textContent = 'Copied!';
      setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1500);
    });
  });

  input.addEventListener('input', () => {
    const raw = input.value.replace(/\s+/g, '').toUpperCase();
    if (!raw) {
      result.textContent = ''; result.className = 'iban-result';
      formatted.textContent = ''; copyBtn.style.display = 'none'; return;
    }
    const check = validateIBAN(raw);
    if (check.valid) {
      result.textContent = '✓ Valid — ' + (check.country || '');
      result.className = 'iban-result iban-valid';
      formatted.textContent = raw.match(/.{1,4}/g).join(' ');
      copyBtn.style.display = 'inline-block';
    } else {
      result.textContent = '✗ ' + check.reason;
      result.className = 'iban-result iban-invalid';
      formatted.textContent = ''; copyBtn.style.display = 'none';
    }
  });

  bottomRow.appendChild(formatted);
  bottomRow.appendChild(copyBtn);

  el.appendChild(title);
  el.appendChild(input);
  el.appendChild(result);
  el.appendChild(bottomRow);
  input.focus();
}

// ── MaLo-ID Validator ────────────────────────────────────────────────
// BDEW rule: digits 1,3,5,7,9 summed; digits 2,4,6,8,10 summed and doubled;
// the check digit fills the total up to the next multiple of 10 (10 → 0).
function maloCheckDigit(first10) {
  let odd = 0, even = 0;
  for (let i = 0; i < 10; i++) {
    const d = Number(first10[i]);
    if (i % 2 === 0) odd += d; else even += d;
  }
  return (10 - ((odd + even * 2) % 10)) % 10;
}

function validateMaLo(id) {
  if (!/^\d+$/.test(id)) return { valid: false, reason: 'Only digits allowed' };
  if (id.length === 10) return { valid: false, reason: 'Only 10 digits \u2014 the last digit would be ' + maloCheckDigit(id) };
  if (id.length !== 11) return { valid: false, reason: 'A MaLo-ID has 11 digits (got ' + id.length + ')' };
  const expected = maloCheckDigit(id);
  if (Number(id[10]) !== expected) return { valid: false, reason: 'Check digit wrong \u2014 the last digit should be ' + expected };
  return { valid: true };
}

function buildMaloPanel() {
  const el = document.createElement('div');
  el.id = 'maloPanel';
  const input = document.createElement('input');
  input.className = 'iban-input';
  input.placeholder = 'Enter MaLo-ID\u2026';
  input.spellcheck = false;
  input.inputMode = 'numeric';
  input.setAttribute('aria-label', 'MaLo-ID');
  const result = document.createElement('div');
  result.className = 'iban-result';
  result.setAttribute('aria-live', 'polite');
  const bottomRow = document.createElement('div');
  bottomRow.className = 'iban-bottom-row';
  const formatted = document.createElement('div');
  formatted.className = 'iban-formatted';
  const copyBtn = document.createElement('button');
  copyBtn.className = 'iban-copy-btn';
  copyBtn.textContent = 'Copy';
  copyBtn.style.display = 'none';
  const clean = () => input.value.replace(/[\s.\-]+/g, '');
  copyBtn.addEventListener('click', () => {
    copyText(clean()).then((ok) => {
      if (!ok) return;
      copyBtn.textContent = 'Copied!';
      setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1500);
    });
  });
  input.addEventListener('input', () => {
    const raw = clean();
    if (!raw) {
      result.textContent = ''; result.className = 'iban-result';
      formatted.textContent = ''; copyBtn.style.display = 'none'; return;
    }
    const check = validateMaLo(raw);
    if (check.valid) {
      result.textContent = '\u2713 Valid MaLo-ID';
      result.className = 'iban-result iban-valid';
      formatted.textContent = raw;
      copyBtn.style.display = 'inline-block';
    } else {
      result.textContent = '\u2717 ' + check.reason;
      result.className = 'iban-result iban-invalid';
      formatted.textContent = ''; copyBtn.style.display = 'none';
    }
  });
  bottomRow.appendChild(formatted);
  bottomRow.appendChild(copyBtn);
  el.appendChild(input);
  el.appendChild(result);
  el.appendChild(bottomRow);
  return el;
}

// IBAN country code → [expected length, country name]
const IBAN_LENGTHS = {
  AD:24, AE:23, AL:28, AT:20, AZ:28, BA:20, BE:16, BG:22, BH:22, BR:29,
  BY:28, CH:21, CR:22, CY:28, CZ:24, DE:22, DK:18, DO:28, EE:20, EG:29,
  ES:24, FI:18, FK:18, FO:18, FR:27, GB:22, GE:22, GI:23, GL:18, GR:27,
  GT:28, HR:21, HU:28, IE:22, IL:23, IQ:23, IS:26, IT:27, JO:30, KW:30,
  KZ:20, LB:28, LC:32, LI:21, LT:20, LU:20, LV:21, LY:25, MC:27, MD:24,
  ME:22, MK:19, MR:27, MT:31, MU:30, NL:18, NO:15, PK:24, PL:28, PS:29,
  PT:25, QA:29, RO:24, RS:22, SA:24, SC:31, SD:18, SE:24, SI:19, SK:24,
  SM:27, ST:25, SV:28, TL:23, TN:24, TR:26, UA:29, VA:22, VG:24, XK:20,
};

const IBAN_COUNTRIES = {
  AD:'Andorra', AE:'UAE', AL:'Albania', AT:'Austria', AZ:'Azerbaijan',
  BA:'Bosnia', BE:'Belgium', BG:'Bulgaria', BH:'Bahrain', BR:'Brazil',
  BY:'Belarus', CH:'Switzerland', CR:'Costa Rica', CY:'Cyprus', CZ:'Czech Republic',
  DE:'Germany', DK:'Denmark', DO:'Dominican Republic', EE:'Estonia', EG:'Egypt',
  ES:'Spain', FI:'Finland', FK:'Falkland Islands', FO:'Faroe Islands', FR:'France',
  GB:'United Kingdom', GE:'Georgia', GI:'Gibraltar', GL:'Greenland', GR:'Greece',
  GT:'Guatemala', HR:'Croatia', HU:'Hungary', IE:'Ireland', IL:'Israel',
  IQ:'Iraq', IS:'Iceland', IT:'Italy', JO:'Jordan', KW:'Kuwait',
  KZ:'Kazakhstan', LB:'Lebanon', LC:'Saint Lucia', LI:'Liechtenstein', LT:'Lithuania',
  LU:'Luxembourg', LV:'Latvia', LY:'Libya', MC:'Monaco', MD:'Moldova',
  ME:'Montenegro', MK:'North Macedonia', MR:'Mauritania', MT:'Malta', MU:'Mauritius',
  NL:'Netherlands', NO:'Norway', PK:'Pakistan', PL:'Poland', PS:'Palestine',
  PT:'Portugal', QA:'Qatar', RO:'Romania', RS:'Serbia', SA:'Saudi Arabia',
  SC:'Seychelles', SD:'Sudan', SE:'Sweden', SI:'Slovenia', SK:'Slovakia',
  SM:'San Marino', ST:'São Tomé', SV:'El Salvador', TL:'Timor-Leste', TN:'Tunisia',
  TR:'Turkey', UA:'Ukraine', VA:'Vatican', VG:'British Virgin Islands', XK:'Kosovo',
};

function validateIBAN(iban) {
  if (iban.length < 5) return { valid: false, reason: 'Too short' };

  const country = iban.slice(0, 2);
  if (!/^[A-Z]{2}$/.test(country)) return { valid: false, reason: 'Invalid country code' };
  if (!/^\d{2}$/.test(iban.slice(2, 4))) return { valid: false, reason: 'Invalid check digits' };

  const expectedLen = IBAN_LENGTHS[country];
  if (!expectedLen) return { valid: false, reason: 'Unknown country code' };
  if (iban.length !== expectedLen) return { valid: false, reason: country + ' IBAN must be ' + expectedLen + ' characters (got ' + iban.length + ')' };

  // Rearrange: move first 4 chars to end, replace letters with numbers
  const rearranged = (iban.slice(4) + iban.slice(0, 4))
    .split('')
    .map(c => c >= 'A' && c <= 'Z' ? (c.charCodeAt(0) - 55).toString() : c)
    .join('');

  // Mod 97 on large number using chunked division
  let remainder = 0;
  for (let i = 0; i < rearranged.length; i++) {
    remainder = (remainder * 10 + parseInt(rearranged[i])) % 97;
  }

  if (remainder !== 1) return { valid: false, reason: 'Check digit mismatch' };
  return { valid: true, country: IBAN_COUNTRIES[country] || country };
}

// =====================================================================
// Sidebars (Whitelabel, Handbook, Formulas, Copy/Paste)
// =====================================================================
function closeAllSidebars() {
  for (const ref of [whitelabelSidebar, handbookSidebar, formulasSidebar, notesSidebar, phoneticSidebar, toolsSidebar]) {
    if (ref) ref.remove();
  }
  whitelabelSidebar = handbookSidebar = formulasSidebar = notesSidebar = phoneticSidebar = toolsSidebar = null;
  closeNoteForm();
  closeLinkForm();
  syncHeaderState();
}

// Close any open sidebar on outside-click.
// Clicking inside the note form keeps the sidebar open so the user doesn't lose their input.
document.addEventListener('click', (event) => {
  const clickedInsideTopBar = event.target.closest('#topBar');
  const clickedInsideAnyMenu =
    (whitelabelSidebar && whitelabelSidebar.contains(event.target)) ||
    (handbookSidebar   && handbookSidebar.contains(event.target))   ||
    (formulasSidebar   && formulasSidebar.contains(event.target))   ||
    (notesSidebar      && notesSidebar.contains(event.target))      ||
    (phoneticSidebar   && phoneticSidebar.contains(event.target))   ||
    (toolsSidebar      && toolsSidebar.contains(event.target));
  const clickedInsideNoteForm = noteFormEl && noteFormEl.contains(event.target);
  const clickedInsideLinkForm = linkFormEl && linkFormEl.contains(event.target);
  const clickedInsideUpdateForm = updateInfoFormEl && updateInfoFormEl.contains(event.target);
  const clickedInsidePanel = !!(event.target.closest && event.target.closest('#toolPanel, #appHeader'));
  if (!clickedInsideTopBar && !clickedInsideAnyMenu && !clickedInsideNoteForm && !clickedInsideLinkForm && !clickedInsideUpdateForm && !clickedInsidePanel) {
    closeAllSidebars();
    // Update Info in the tool panel stays open until the panel closes.
    if (toolPanelKey !== 'update') closeUpdateInfoForm();
  }
});

// ── Storage helpers for managed sidebars ─────────────────────────────

function getWhitelabelLinks() {
  return loadOrSeed(WHITELABEL_KEY, () =>
    whitelabelLinks.map(([url, name]) => ({ name, url })));
}
function saveWhitelabelLinks(items) { localStorage.setItem(WHITELABEL_KEY, JSON.stringify(items)); }

function getHandbookLinks() {
  return loadOrSeed(HANDBOOK_KEY, () =>
    handbookLinks.map(([url, name]) => ({ name, url })));
}
function saveHandbookLinks(items) { localStorage.setItem(HANDBOOK_KEY, JSON.stringify(items)); }

// Formulas entries carry an optional `group` — the category folder they
// live in — and, within a group, an optional `subgroup` for a second folder
// level. Empty or missing means "no folder", i.e. shown at the top of
// whichever level it would otherwise nest under.
function getFormulasLinks() {
  return loadOrSeed(FORMULAS_KEY, () =>
    formulasLinks.map(([url, name, group, subgroup]) => ({ name, url, group: group || '', subgroup: subgroup || '' })));
}
function saveFormulasLinks(items) { localStorage.setItem(FORMULAS_KEY, JSON.stringify(items)); }

// Logger entries and the phonetic alphabet follow the same seed-once pattern
// as the managed link sidebars, but keep their raw a-lists.js tuple shape
// ([shortLabel, fullMessage] / [letter, word]) rather than {name,url} objects,
// since that's what buildLogList() / togglePhoneticSidebar() expect.
// update-info.html writes directly to LOGENTRIES_KEY / PHONETIC_KEY to push
// updates without needing a new extension version.
function getLogEntries() {
  return loadOrSeed(LOGENTRIES_KEY, () => logEntries);
}
function getPhoneticAlphabet() {
  return loadOrSeed(PHONETIC_KEY, () => phoneticAlphabet);
}

// Generic seed-or-load helper used by all managed sidebars.
function loadOrSeed(key, seed) {
  const stored = localStorage.getItem(key);
  if (stored !== null) { try { return JSON.parse(stored); } catch { return []; } }
  const initial = seed();
  localStorage.setItem(key, JSON.stringify(initial));
  return initial;
}

// ── Shared renderer for managed link sidebars ─────────────────────────
// Renders a list of { name, url } items with delete buttons and an inline
// add-form. urlHandler(url) is called when an item is clicked.

function renderManagedLinkSidebar(sidebarEl, getItems, saveItems, urlHandler) {
  sidebarEl.innerHTML = '';

  getItems().forEach(({ name, url }, idx) => {
    const row = document.createElement('div');
    row.className = 'notes-item';

    const label = document.createElement('span');
    label.className = 'notes-item-title';
    label.innerText = name;
    label.addEventListener('click', (e) => {
      e.stopPropagation();
      urlHandler(url);
    });

    const delBtn = document.createElement('button');
    delBtn.className = 'notes-delete-btn';
    delBtn.title = 'Remove';
    delBtn.innerText = '×';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const current = getItems();
      current.splice(idx, 1);
      saveItems(current);
      renderManagedLinkSidebar(sidebarEl, getItems, saveItems, urlHandler);
    });

    row.appendChild(label);
    row.appendChild(delBtn);
    sidebarEl.appendChild(row);
  });

  // "+" add-item button with inline form
  const addBtn = document.createElement('button');
  addBtn.className = 'notes-add-btn';
  addBtn.title = 'Add item';
  addBtn.innerText = '+';
  addBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const existing = sidebarEl.querySelector('.sidebar-link-form');
    if (existing) { existing.remove(); return; }

    const form = document.createElement('div');
    form.className = 'quick-copy-form sidebar-link-form';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'note-form-input';
    nameInput.placeholder = 'Label...';

    const urlInput = document.createElement('input');
    urlInput.type = 'text';
    urlInput.className = 'note-form-input';
    urlInput.placeholder = 'https://...';

    const btnRow = document.createElement('div');
    btnRow.className = 'note-form-btns';

    const saveBtn = document.createElement('button');
    saveBtn.className = 'note-form-save';
    saveBtn.innerText = 'Save';
    saveBtn.addEventListener('click', (e2) => {
      e2.stopPropagation();
      const name = nameInput.value.trim();
      let url = urlInput.value.trim();
      if (!name) { nameInput.focus(); return; }
      if (!url)  { urlInput.focus();  return; }
      if (!/^(https?|file|ftp|chrome|edge|about|mailto|tel):/i.test(url)) url = 'https://' + url;
      const current = getItems();
      // custom: true marks this as the user's own entry, so applying an
      // Update Info JSON re-appends it instead of wiping it out.
      current.push({ name, url, custom: true });
      saveItems(current);
      renderManagedLinkSidebar(sidebarEl, getItems, saveItems, urlHandler);
    });

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'note-form-cancel';
    cancelBtn.innerText = 'Cancel';
    cancelBtn.addEventListener('click', (e2) => { e2.stopPropagation(); form.remove(); });

    btnRow.appendChild(saveBtn);
    btnRow.appendChild(cancelBtn);
    form.appendChild(nameInput);
    form.appendChild(urlInput);
    form.appendChild(btnRow);
    addBtn.after(form);
    nameInput.focus();
  });
  sidebarEl.appendChild(addBtn);
}

// ── Formulas sidebar (sub-menus) ──────────────────────────────────────
// Unlike the other link sidebars, this one drills down: an entry may carry a
// `group` (category), and within a group it may further carry a `subgroup`
// (sub-category). Each distinct group becomes a folder you click into, and
// each distinct subgroup becomes a folder inside that. Entries without a
// group stay at the top level, and entries with a group but no subgroup stay
// at the top of that category — listed below the folders at each level — so
// a setup with no categories at all still behaves exactly like the old flat
// list, and nothing has to be migrated. A subgroup with no group is not
// possible: it's dropped when saved.
//
// Only two levels of nesting are supported on purpose: the panel is 210px
// wide inside a ~380px popup, and anything deeper starts feeling like a file
// tree rather than a couple of taps to the form you need.

function formulaGroupOf(item) {
  return String((item && item.group) || '').trim();
}

function formulaSubgroupOf(item) {
  return String((item && item.subgroup) || '').trim();
}

function sameGroup(a, b) {
  return String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
}

// Distinct group names, in the order they first appear in the stored list —
// so reordering entries in the Settings Tool also reorders the folders.
// Compared case-insensitively so "Invoice" and "invoice" don't split in two,
// but the first spelling seen is the one displayed.
function formulaGroupNames(items) {
  const seen = [];
  items.forEach((item) => {
    const g = formulaGroupOf(item);
    if (g && !seen.some((s) => sameGroup(s, g))) seen.push(g);
  });
  return seen;
}

// Same idea, one level down: distinct subgroup names among the entries that
// belong to a given group.
function formulaSubgroupNames(items, groupName) {
  const seen = [];
  items.forEach((item) => {
    if (!sameGroup(formulaGroupOf(item), groupName)) return;
    const sg = formulaSubgroupOf(item);
    if (sg && !seen.some((s) => sameGroup(s, sg))) seen.push(sg);
  });
  return seen;
}

function renderFormulasSidebar(sidebarEl) {
  sidebarEl.innerHTML = '';

  const all    = getFormulasLinks();
  const groups = formulaGroupNames(all);
  const filter = formulasFilter.trim().toLowerCase();

  // The open folder can vanish under us — e.g. its last entry was deleted, or
  // an update removed it. Fall back a level at a time instead of a blank panel.
  if (formulasOpenGroup && !groups.some((g) => sameGroup(g, formulasOpenGroup))) {
    formulasOpenGroup = null;
    formulasOpenSubgroup = null;
  }
  const subgroups = formulasOpenGroup ? formulaSubgroupNames(all, formulasOpenGroup) : [];
  if (formulasOpenSubgroup && !subgroups.some((s) => sameGroup(s, formulasOpenSubgroup))) {
    formulasOpenSubgroup = null;
  }

  // Entries paired with their index in the stored array, since edit and
  // delete need to write back to the right slot in the full list.
  const indexed = all.map((item, idx) => ({ item, idx }));

  // ── Back bar, when inside a folder ──
  if (formulasOpenGroup && !filter) {
    const back = document.createElement('button');
    back.className = 'formulas-back';
    back.innerHTML = '<span class="formulas-back-chevron">‹</span>';
    back.appendChild(document.createTextNode(
      formulasOpenSubgroup ? `${formulasOpenGroup} › ${formulasOpenSubgroup}` : formulasOpenGroup));
    back.title = formulasOpenSubgroup ? `Back to ${formulasOpenGroup}` : 'Back to all categories';
    back.addEventListener('click', (e) => {
      e.stopPropagation();
      // One level at a time: leave the sub-category first, then the category.
      if (formulasOpenSubgroup) formulasOpenSubgroup = null;
      else formulasOpenGroup = null;
      renderFormulasSidebar(sidebarEl);
    });
    sidebarEl.appendChild(back);
  }

  // ── Filter box ──
  // Hidden for short lists, where scanning is faster than typing.
  if (all.length > 5 || filter) {
    const searchWrap = document.createElement('div');
    searchWrap.className = 'formulas-search';

    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'formulas-search-input';
    searchInput.placeholder = 'Search all forms...';
    searchInput.value = formulasFilter;
    searchInput.addEventListener('click', (e) => e.stopPropagation());
    searchInput.addEventListener('input', () => {
      const caret = searchInput.selectionStart;
      formulasFilter = searchInput.value;
      renderFormulasSidebar(sidebarEl);
      // Re-rendering replaces the input, so put the cursor back where it was.
      const fresh = sidebarEl.querySelector('.formulas-search-input');
      if (fresh) {
        fresh.focus();
        try { fresh.setSelectionRange(caret, caret); } catch (_) {}
      }
    });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && formulasFilter) {
        e.stopPropagation();
        formulasFilter = '';
        renderFormulasSidebar(sidebarEl);
        const fresh = sidebarEl.querySelector('.formulas-search-input');
        if (fresh) fresh.focus();
      }
    });

    searchWrap.appendChild(searchInput);
    sidebarEl.appendChild(searchWrap);
  }

  // ── Body ──
  if (filter) {
    // Searching looks through every folder at once — the whole point is not
    // having to remember which one a form is filed under.
    const hits = indexed.filter(({ item }) =>
      String(item.name || '').toLowerCase().includes(filter) ||
      String(item.url  || '').toLowerCase().includes(filter) ||
      formulaGroupOf(item).toLowerCase().includes(filter) ||
      formulaSubgroupOf(item).toLowerCase().includes(filter));

    if (hits.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'notes-empty';
      empty.innerText = 'No forms match.';
      sidebarEl.appendChild(empty);
    } else {
      hits.forEach(({ item, idx }) => appendFormulaRow(sidebarEl, item, idx, true));
    }
    return;  // no add button while filtering — the form would be confusing here
  }

  if (formulasOpenSubgroup) {
    // Deepest level: just the entries filed under this sub-category.
    indexed
      .filter(({ item }) =>
        sameGroup(formulaGroupOf(item), formulasOpenGroup) &&
        sameGroup(formulaSubgroupOf(item), formulasOpenSubgroup))
      .forEach(({ item, idx }) => appendFormulaRow(sidebarEl, item, idx, false));
  } else if (formulasOpenGroup) {
    // Inside a category: its sub-category folders first, then the entries
    // filed directly under the category with no sub-category.
    subgroups.forEach((subgroupName) => {
      const count = all.filter((item) =>
        sameGroup(formulaGroupOf(item), formulasOpenGroup) &&
        sameGroup(formulaSubgroupOf(item), subgroupName)).length;

      const row = document.createElement('div');
      row.className = 'formulas-group-row';
      row.addEventListener('click', (e) => {
        e.stopPropagation();
        formulasOpenSubgroup = subgroupName;
        renderFormulasSidebar(sidebarEl);
      });

      const name = document.createElement('span');
      name.className = 'formulas-group-name';
      name.innerText = subgroupName;

      const badge = document.createElement('span');
      badge.className = 'formulas-group-count';
      badge.innerText = String(count);

      const chevron = document.createElement('span');
      chevron.className = 'formulas-group-chevron';
      chevron.innerText = '›';

      row.appendChild(name);
      row.appendChild(badge);
      row.appendChild(chevron);
      sidebarEl.appendChild(row);
    });

    const loose = indexed.filter(({ item }) =>
      sameGroup(formulaGroupOf(item), formulasOpenGroup) && !formulaSubgroupOf(item));
    if (subgroups.length && loose.length) {
      const divider = document.createElement('div');
      divider.className = 'notes-divider';
      sidebarEl.appendChild(divider);
    }
    loose.forEach(({ item, idx }) => appendFormulaRow(sidebarEl, item, idx, false));

    if (!subgroups.length && !loose.length) {
      const empty = document.createElement('div');
      empty.className = 'notes-empty';
      empty.innerText = 'No forms yet.';
      sidebarEl.appendChild(empty);
    }
  } else {
    // Folders first, then the loose entries — same convention as a file list.
    groups.forEach((groupName) => {
      const count = all.filter((item) => sameGroup(formulaGroupOf(item), groupName)).length;

      const row = document.createElement('div');
      row.className = 'formulas-group-row';
      row.addEventListener('click', (e) => {
        e.stopPropagation();
        formulasOpenGroup = groupName;
        formulasOpenSubgroup = null;
        renderFormulasSidebar(sidebarEl);
      });

      const name = document.createElement('span');
      name.className = 'formulas-group-name';
      name.innerText = groupName;

      const badge = document.createElement('span');
      badge.className = 'formulas-group-count';
      badge.innerText = String(count);

      const chevron = document.createElement('span');
      chevron.className = 'formulas-group-chevron';
      chevron.innerText = '›';

      row.appendChild(name);
      row.appendChild(badge);
      row.appendChild(chevron);
      sidebarEl.appendChild(row);
    });

    const loose = indexed.filter(({ item }) => !formulaGroupOf(item));
    if (groups.length && loose.length) {
      const divider = document.createElement('div');
      divider.className = 'notes-divider';
      sidebarEl.appendChild(divider);
    }
    loose.forEach(({ item, idx }) => appendFormulaRow(sidebarEl, item, idx, false));

    if (!all.length) {
      const empty = document.createElement('div');
      empty.className = 'notes-empty';
      empty.innerText = 'No forms yet.';
      sidebarEl.appendChild(empty);
    }
  }

  // ── Add button ──
  const addBtn = document.createElement('button');
  addBtn.className = 'notes-add-btn';
  addBtn.title = formulasOpenSubgroup
    ? `Add form to ${formulasOpenGroup} › ${formulasOpenSubgroup}`
    : formulasOpenGroup
      ? `Add form to ${formulasOpenGroup}`
      : 'Add form';
  addBtn.innerText = '+';
  addBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openFormulaForm(sidebarEl, addBtn, null);
  });
  sidebarEl.appendChild(addBtn);
}

// One entry row. `showGroupTag` labels the row with its folder, which only
// makes sense in search results where rows come from all over.
function appendFormulaRow(sidebarEl, item, idx, showGroupTag) {
  const row = document.createElement('div');
  row.className = 'notes-item';

  const label = document.createElement('span');
  label.className = 'notes-item-title';
  label.innerText = item.name;
  label.title = item.url;
  label.addEventListener('click', (e) => {
    e.stopPropagation();
    openLink(item.url);
  });
  row.appendChild(label);

  if (showGroupTag && formulaGroupOf(item)) {
    const tag = document.createElement('span');
    tag.className = 'formulas-group-tag';
    const subgroup = formulaSubgroupOf(item);
    tag.innerText = subgroup ? `${formulaGroupOf(item)} › ${subgroup}` : formulaGroupOf(item);
    row.appendChild(tag);
  }

  const editBtn = document.createElement('button');
  editBtn.className = 'notes-edit-btn';
  editBtn.title = 'Edit';
  editBtn.innerText = '✎';
  editBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openFormulaForm(sidebarEl, row, idx);
  });
  row.appendChild(editBtn);

  const delBtn = document.createElement('button');
  delBtn.className = 'notes-delete-btn';
  delBtn.title = 'Remove';
  delBtn.innerText = '×';
  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const current = getFormulasLinks();
    current.splice(idx, 1);
    saveFormulasLinks(current);
    renderFormulasSidebar(sidebarEl);
  });
  row.appendChild(delBtn);

  sidebarEl.appendChild(row);
}

// Add/edit form. `editIndex` is the entry's position in the stored list, or
// null to add a new one.
function openFormulaForm(sidebarEl, anchorEl, editIndex) {
  const key = editIndex === null ? '' : String(editIndex);
  const existing = sidebarEl.querySelector('.formulas-form');
  const sameTrigger = existing && existing.dataset.editIndex === key;
  if (existing) existing.remove();
  // Clicking the same "+" or ✎ a second time closes the form again.
  if (sameTrigger) return;

  const all = getFormulasLinks();
  const item = editIndex !== null ? all[editIndex] : null;
  if (editIndex !== null && !item) return;

  const form = document.createElement('div');
  form.className = 'quick-copy-form formulas-form';
  form.dataset.editIndex = key;
  form.addEventListener('click', (e) => e.stopPropagation());

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'note-form-input';
  nameInput.placeholder = 'Label...';
  nameInput.value = item ? item.name || '' : '';

  const urlInput = document.createElement('input');
  urlInput.type = 'text';
  urlInput.className = 'note-form-input';
  urlInput.placeholder = 'https://...';
  urlInput.value = item ? item.url || '' : '';

  const groupInput = document.createElement('input');
  groupInput.type = 'text';
  groupInput.className = 'note-form-input';
  groupInput.placeholder = 'Category (optional)...';
  // Adding from inside a folder pre-fills that folder — the common case.
  groupInput.value = item ? formulaGroupOf(item) : (formulasOpenGroup || '');

  const subgroupInput = document.createElement('input');
  subgroupInput.type = 'text';
  subgroupInput.className = 'note-form-input';
  subgroupInput.placeholder = 'Sub-category (optional)...';
  subgroupInput.value = item ? formulaSubgroupOf(item) : (formulasOpenSubgroup || '');

  // Suggest the categories that already exist, so they don't get re-typed
  // slightly differently and split into two folders.
  const groupListId = 'formulaGroupOptions';
  const oldGroupList = document.getElementById(groupListId);
  if (oldGroupList) oldGroupList.remove();
  const groupDatalist = document.createElement('datalist');
  groupDatalist.id = groupListId;
  formulaGroupNames(all).forEach((g) => {
    const opt = document.createElement('option');
    opt.value = g;
    groupDatalist.appendChild(opt);
  });
  groupInput.setAttribute('list', groupListId);
  form.appendChild(groupDatalist);

  // Same idea for sub-categories, scoped to whichever category is currently
  // typed in above — refreshed live as that field changes, since the right
  // set of suggestions depends on it.
  const subgroupListId = 'formulaSubgroupOptions';
  const oldSubgroupList = document.getElementById(subgroupListId);
  if (oldSubgroupList) oldSubgroupList.remove();
  const subgroupDatalist = document.createElement('datalist');
  subgroupDatalist.id = subgroupListId;
  form.appendChild(subgroupDatalist);
  function refreshSubgroupOptions() {
    subgroupDatalist.innerHTML = '';
    formulaSubgroupNames(all, groupInput.value.trim()).forEach((sg) => {
      const opt = document.createElement('option');
      opt.value = sg;
      subgroupDatalist.appendChild(opt);
    });
  }
  refreshSubgroupOptions();
  groupInput.addEventListener('input', refreshSubgroupOptions);
  subgroupInput.setAttribute('list', subgroupListId);

  const btnRow = document.createElement('div');
  btnRow.className = 'note-form-btns';

  const saveBtn = document.createElement('button');
  saveBtn.className = 'note-form-save';
  saveBtn.innerText = 'Save';
  saveBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const name = nameInput.value.trim();
    let url = urlInput.value.trim();
    let group = groupInput.value.trim();
    let subgroup = subgroupInput.value.trim();
    if (!name) { nameInput.focus(); return; }
    if (!url)  { urlInput.focus();  return; }
    if (!/^(https?|file|ftp|chrome|edge|about|mailto|tel):/i.test(url)) url = 'https://' + url;

    // A sub-category only makes sense inside a category — drop an orphaned
    // one rather than filing it somewhere it can never be seen again.
    if (!group) subgroup = '';

    // Snap to an existing category/sub-category that differs only in case,
    // so "invoice" lands in the "Invoice" folder rather than creating a twin.
    const current = getFormulasLinks();
    const canonicalGroup = formulaGroupNames(current).find((g) => sameGroup(g, group));
    if (canonicalGroup) group = canonicalGroup;
    if (subgroup) {
      const canonicalSubgroup = formulaSubgroupNames(current, group).find((sg) => sameGroup(sg, subgroup));
      if (canonicalSubgroup) subgroup = canonicalSubgroup;
    }

    const entry = { name, url };
    if (group) entry.group = group;
    if (subgroup) entry.subgroup = subgroup;

    if (editIndex !== null) {
      // Keep the custom flag: editing your own entry mustn't hand it over to
      // the shared list, where the next update would overwrite it.
      if (current[editIndex] && current[editIndex].custom) entry.custom = true;
      current[editIndex] = entry;
    } else {
      entry.custom = true;
      current.push(entry);
      // Jump into the folder the new form just landed in, so it's visible.
      if (group) {
        formulasOpenGroup = group;
        formulasOpenSubgroup = subgroup || null;
      }
    }

    saveFormulasLinks(current);
    renderFormulasSidebar(sidebarEl);
  });

  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'note-form-cancel';
  cancelBtn.innerText = 'Cancel';
  cancelBtn.addEventListener('click', (e) => { e.stopPropagation(); form.remove(); });

  btnRow.appendChild(saveBtn);
  btnRow.appendChild(cancelBtn);
  form.appendChild(nameInput);
  form.appendChild(urlInput);
  form.appendChild(groupInput);
  form.appendChild(subgroupInput);
  form.appendChild(btnRow);

  anchorEl.after(form);
  nameInput.focus();
}

// ── Toggle functions ──────────────────────────────────────────────────

function toggleWhitelabelSidebar() {
  if (whitelabelSidebar) { closeAllSidebars(); return; }
  closeAllSidebars();
  whitelabelSidebar = document.createElement('div');
  whitelabelSidebar.id = 'whitelabelSidebar';
  renderManagedLinkSidebar(whitelabelSidebar, getWhitelabelLinks, saveWhitelabelLinks,
    (url) => openLink(url));
  contact.appendChild(whitelabelSidebar);
}

function toggleHandbookSidebar() {
  if (handbookSidebar) { closeAllSidebars(); return; }
  closeAllSidebars();
  handbookSidebar = document.createElement('div');
  handbookSidebar.id = 'handbookSidebar';
  renderManagedLinkSidebar(handbookSidebar, getHandbookLinks, saveHandbookLinks,
    (url) => openLink(url));
  contact.appendChild(handbookSidebar);
}

function toggleFormulasSidebar() {
  if (formulasSidebar) { closeAllSidebars(); return; }
  closeAllSidebars();
  // Always open at the top level with a clear filter, so the panel looks the
  // same every time rather than resuming wherever the last session ended.
  formulasOpenGroup = null;
  formulasOpenSubgroup = null;
  formulasFilter = '';
  formulasSidebar = document.createElement('div');
  formulasSidebar.id = 'formulasSidebar';
  renderFormulasSidebar(formulasSidebar);
  contact.appendChild(formulasSidebar);
}

function toggleToolsSidebar() {
  if (toolsSidebar) { closeAllSidebars(); return; }
  closeAllSidebars();

  toolsSidebar = document.createElement('div');
  toolsSidebar.id = 'toolsSidebar';

  renderToolsSidebar(toolsSidebar);
  contact.appendChild(toolsSidebar);
}

// Built-in tools, in sidebar order. Also used by the global search.
function getBuiltInTools() {
  return [
    { name: 'ABC',             action: () => togglePhoneticSidebar() },
    { name: 'MP Calculator',   action: () => { closeAllSidebars(); toggleMPCalculator(); } },
    { name: 'IBAN Validator',  action: () => { closeAllSidebars(); toggleIbanPanel(); } },
    { name: 'MaLo-ID Validator', action: () => { closeAllSidebars(); openToolPanel('malo'); } },
    { name: 'Compare text',    action: () => { closeAllSidebars(); toggleTextCompare(); } },
    { name: 'Update Info',     action: () => { closeAllSidebars(); openToolPanel('update'); } },
  ].map((t) => ({ ...t, desc: TOOL_DESCRIPTIONS[t.name] || '' }));
}

// Tools the user can currently see in the sidebar: built-ins they haven't
// hidden, plus their custom name + URL tools.
function getVisibleTools() {
  let hidden, custom;
  try { hidden = JSON.parse(localStorage.getItem(TOOLS_HIDDEN_KEY) || '[]'); } catch { hidden = []; }
  try { custom = JSON.parse(localStorage.getItem(TOOLS_CUSTOM_KEY) || '[]'); } catch { custom = []; }
  const customTools = custom.map(c => ({ name: c.name, url: c.url, desc: 'Opens in a new tab', custom: true, action: () => { closeAllSidebars(); openLink(c.url); } }));
  return getBuiltInTools().concat(customTools).filter(t => !hidden.includes(t.name));
}

function renderToolsSidebar(container, editMode = false) {
  container.innerHTML = '';

  const allTools = getBuiltInTools();

  let hidden;
  try { hidden = JSON.parse(localStorage.getItem(TOOLS_HIDDEN_KEY) || '[]'); }
  catch { hidden = []; }

  let custom;
  try { custom = JSON.parse(localStorage.getItem(TOOLS_CUSTOM_KEY) || '[]'); }
  catch { custom = []; }

  const customTools = custom.map(c => ({
    name: c.name,
    custom: true,
    action: () => { openLink(c.url); closeAllSidebars(); },
  }));

  if (editMode) {
    allTools.forEach(({ name }) => {
      const row = document.createElement('div');
      row.className = 'tools-edit-row';
      const isHidden = hidden.includes(name);

      const label = document.createElement('span');
      label.className = 'tools-edit-label' + (isHidden ? ' tools-edit-hidden' : '');
      label.textContent = name;

      const btn = document.createElement('button');
      btn.className = 'tools-edit-toggle';
      btn.textContent = isHidden ? '+' : '×';
      btn.title = isHidden ? 'Show' : 'Hide';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        let h;
        try { h = JSON.parse(localStorage.getItem(TOOLS_HIDDEN_KEY) || '[]'); } catch { h = []; }
        if (isHidden) {
          h = h.filter(n => n !== name);
        } else {
          if (!h.includes(name)) h.push(name);
        }
        localStorage.setItem(TOOLS_HIDDEN_KEY, JSON.stringify(h));
        renderToolsSidebar(container, true);
      });

      row.appendChild(label);
      row.appendChild(btn);
      container.appendChild(row);
    });

    custom.forEach((c, idx) => {
      const row = document.createElement('div');
      row.className = 'tools-edit-row';

      const label = document.createElement('span');
      label.className = 'tools-edit-label';
      label.textContent = c.name;
      label.title = c.url;

      const btn = document.createElement('button');
      btn.className = 'tools-edit-toggle';
      btn.textContent = '×';
      btn.title = 'Remove';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        let cu;
        try { cu = JSON.parse(localStorage.getItem(TOOLS_CUSTOM_KEY) || '[]'); } catch { cu = []; }
        cu.splice(idx, 1);
        localStorage.setItem(TOOLS_CUSTOM_KEY, JSON.stringify(cu));
        renderToolsSidebar(container, true);
      });

      row.appendChild(label);
      row.appendChild(btn);
      container.appendChild(row);
    });

    const addForm = document.createElement('div');
    addForm.className = 'tools-add-form';

    const nameInput = document.createElement('input');
    nameInput.className = 'tools-add-input';
    nameInput.placeholder = 'Name';

    const urlInput = document.createElement('input');
    urlInput.className = 'tools-add-input';
    urlInput.placeholder = 'URL';

    const addBtn = document.createElement('button');
    addBtn.className = 'tools-add-btn';
    addBtn.textContent = '+ Add tool';
    addBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const name = nameInput.value.trim();
      const url = urlInput.value.trim();
      if (!name || !url) return;
      let cu;
      try { cu = JSON.parse(localStorage.getItem(TOOLS_CUSTOM_KEY) || '[]'); } catch { cu = []; }
      // custom: true survives Update Info — see mergeWithCustom().
      cu.push({ name, url, custom: true });
      localStorage.setItem(TOOLS_CUSTOM_KEY, JSON.stringify(cu));
      renderToolsSidebar(container, true);
    });

    addForm.appendChild(nameInput);
    addForm.appendChild(urlInput);
    addForm.appendChild(addBtn);
    container.appendChild(addForm);

    const doneBtn = document.createElement('button');
    doneBtn.className = 'tools-edit-done';
    doneBtn.textContent = 'Done';
    doneBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      renderToolsSidebar(container, false);
    });
    container.appendChild(doneBtn);

  } else {
    const visible = getVisibleTools();
    visible.forEach(({ name, action, desc }) => {
      const line = document.createElement('div');
      line.className = 'tools-row';
      const row = document.createElement('button');
      row.className = 'tools-item';
      const n = document.createElement('span');
      n.className = 'tools-item-name';
      n.textContent = name;
      row.appendChild(n);
      if (desc) {
        const d = document.createElement('span');
        d.className = 'tools-item-desc';
        d.textContent = desc;
        row.appendChild(d);
      }
      row.addEventListener('click', (e) => {
        e.stopPropagation();
        action();
      });
      line.appendChild(row);
      container.appendChild(line);
      if (TOOL_HELP[name]) {
        const help = makeHelpText(TOOL_HELP[name]);
        line.appendChild(makeHelpButton(name, help));
        container.appendChild(help);
      }
    });

    const editBtn = document.createElement('button');
    editBtn.className = 'tools-edit-btn';
    editBtn.textContent = '✎';
    editBtn.title = 'Edit tools';
    editBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      renderToolsSidebar(container, true);
    });
    container.appendChild(editBtn);
  }
}

function togglePhoneticSidebar() {
  if (phoneticSidebar) { closeAllSidebars(); return; }
  closeAllSidebars();
  phoneticSidebar = document.createElement('div');
  phoneticSidebar.id = 'phoneticSidebar';

  const title = document.createElement('div');
  title.className = 'phonetic-title';
  title.innerText = 'Deutsches Alphabet';
  phoneticSidebar.appendChild(title);

  const table = document.createElement('div');
  table.className = 'phonetic-table';
  getPhoneticAlphabet().forEach(([letter, word]) => {
    const row = document.createElement('div');
    row.className = 'phonetic-row';
    const letterEl = document.createElement('span');
    letterEl.className = 'phonetic-letter';
    letterEl.innerText = letter;
    const wordEl = document.createElement('span');
    wordEl.className = 'phonetic-word';
    wordEl.innerText = word;
    row.appendChild(letterEl);
    row.appendChild(wordEl);
    table.appendChild(row);
  });
  phoneticSidebar.appendChild(table);
  contact.appendChild(phoneticSidebar);
}

// =====================================================================
// Notes sidebar (includes quick-copy section + personal notes)
// =====================================================================
function getQuickCopy() {
  const stored = localStorage.getItem(QUICK_COPY_KEY);
  if (stored !== null) {
    try { return JSON.parse(stored); } catch { return []; }
  }
  // Seed from a-lists.js on first run
  const initial = copyPasteMenu.map(([label, text]) => ({ label, text }));
  localStorage.setItem(QUICK_COPY_KEY, JSON.stringify(initial));
  return initial;
}

function saveQuickCopy(items) {
  localStorage.setItem(QUICK_COPY_KEY, JSON.stringify(items));
}

function getNotes() {
  try {
    return JSON.parse(localStorage.getItem(NOTES_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveNotes(notes) {
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}

// Notes opens as a full panel (see "Notes panel" near the end of the file).
function toggleNotesSidebar() {
  openToolPanel('notes');
}

function closeNoteForm() {
  if (noteFormEl) {
    noteFormEl.remove();
    noteFormEl = null;
  }
}

// Resolve extension-internal paths through chrome.runtime.getURL so they
// work regardless of where window.open resolves the relative URL from.
// Only schemeless values (e.g. "handbook.html") are extension-internal —
// anything with a scheme (https:, file:, mailto:, …) is opened as-is,
// so file:///C:/... links don't get an extension://<id>/ prefix.
function openLink(url) {
  if (!url) return;
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(url);
  const target = !hasScheme && typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL
    ? chrome.runtime.getURL(url)
    : url;
  // chrome.tabs.create handles schemes window.open silently refuses from a
  // popup (notably file:///…, which still needs "Allow access to file URLs"
  // enabled on the extension's details page).
  if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create) {
    chrome.tabs.create({ url: target }, () => {
      if (chrome.runtime && chrome.runtime.lastError) {
        // Most common cause: a file:/// link without local file access.
        const reason = chrome.runtime.lastError.message || 'Unknown error';
        const hint = /^file:/i.test(target)
          ? '\n\nTo open file:/// links, enable "Allow access to file URLs" for this extension:\nbrowser menu → Extensions → Logger Helper → Details.'
          : '';
        alert('Could not open the link:\n' + target + '\n\n' + reason + hint);
      }
    });
  } else {
    window.open(target, '_blank');
  }
}

// =====================================================================
// Clipboard helper
// =====================================================================
// Every copy in the popup goes through here, so every copy shows the same
// "Copied ✓" message with a short preview of what landed on the clipboard.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('Copied \u2713', text, 'success');
    return true;
  } catch (err) {
    console.error('Clipboard write failed:', err);
    showToast('Could not copy', 'Click into the popup and try again.', 'error');
    return false;
  }
}

// =====================================================================
// Toast — short status message at the bottom of the popup
// =====================================================================
var toastEl = null;
var toastTimer = null;

function showToast(message, detail = '', kind = 'success') {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.id = 'toast';
    // Screen readers announce the message without moving focus.
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = '';
  toastEl.className = 'toast toast-' + kind;

  const msg = document.createElement('span');
  msg.className = 'toast-msg';
  msg.textContent = message;
  toastEl.appendChild(msg);

  const preview = String(detail || '').replace(/\s+/g, ' ').trim();
  if (preview) {
    const d = document.createElement('span');
    d.className = 'toast-detail';
    d.textContent = preview.length > 70 ? preview.slice(0, 67) + '\u2026' : preview;
    toastEl.appendChild(d);
  }

  // Restart the fade-in even when a toast is already showing.
  void toastEl.offsetWidth;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), kind === 'error' ? 3500 : 1800);
}

// =====================================================================
// Global search — one box for log lines, links, forms, notes and tools
// =====================================================================
// Plain `var` with no initial value: run() executes at load time from the
// top of this file, before this line is reached. `let` would throw there,
// and `var x = null` would wipe out what run() has just set up.
var globalSearchWrap, globalSearchInput, globalSearchList;
var globalSearchResults, globalSearchActive;
var SEARCH_MAX_RESULTS = 40;

function buildGlobalSearch() {
  globalSearchResults = [];
  globalSearchActive = -1;
  globalSearchWrap = document.createElement('div');
  globalSearchWrap.id = 'globalSearch';
  globalSearchWrap.setAttribute('role', 'search');

  globalSearchInput = document.createElement('input');
  globalSearchInput.id = 'globalSearchInput';
  globalSearchInput.type = 'search';
  globalSearchInput.autocomplete = 'off';
  globalSearchInput.spellcheck = false;
  globalSearchInput.placeholder = 'Search everything\u2026  (Ctrl+K)';
  globalSearchInput.setAttribute('aria-label', 'Search log lines, links, forms, notes and tools');
  globalSearchInput.setAttribute('role', 'combobox');
  globalSearchInput.setAttribute('aria-autocomplete', 'list');
  globalSearchInput.setAttribute('aria-expanded', 'false');
  globalSearchInput.setAttribute('aria-controls', 'globalSearchResults');
  globalSearchInput.addEventListener('input', () => renderSearchResults(globalSearchInput.value));
  globalSearchInput.addEventListener('focus', () => {
    if (globalSearchInput.value.trim()) renderSearchResults(globalSearchInput.value);
  });

  globalSearchList = document.createElement('div');
  globalSearchList.id = 'globalSearchResults';
  globalSearchList.setAttribute('role', 'listbox');
  globalSearchList.setAttribute('aria-label', 'Search results');
  globalSearchList.hidden = true;

  globalSearchWrap.appendChild(globalSearchInput);
  globalSearchWrap.appendChild(globalSearchList);
  return globalSearchWrap;
}

function focusGlobalSearch() {
  if (globalSearchInput) globalSearchInput.focus();
}

// Lower-case and strip accents, so "a" also finds "ä" and "Ä".
function normalizeForSearch(str) {
  return String(str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// Everything the search can find. Read fresh on every keystroke, so it
// always matches what the sidebars show (including the user's own entries).
function collectSearchItems() {
  const items = [];
  const add = (type, title, sub, verb, run) => {
    if (title) items.push({ type, title: String(title), sub: String(sub || ''), verb, run });
  };

  getLogEntries().forEach(([shortLabel, fullMessage]) =>
    add('Log line', shortLabel, fullMessage, 'copy', () => copyText(buildLogLine(fullMessage))));
  getQuickCopy().forEach(({ label, text }) =>
    add('Quick copy', label, text, 'copy', () => copyText(text)));
  getAllTexts().forEach((t) =>
    add(t.own ? 'Note' : 'Text', t.title, textPath(t) + ' \u00b7 ' + t.text, 'copy', () => copyText(t.text)));
  getFormulasLinks().forEach((item) => {
    const where = [formulaGroupOf(item), formulaSubgroupOf(item)].filter(Boolean).join(' \u203a ');
    add('Formulas', item.name, where, 'open', () => openLink(item.url));
  });
  getLinks().forEach(({ name, url }) => add('Link', name, '', 'open', () => openLink(url)));
  getWhitelabelLinks().forEach(({ name, url }) => add('Whitelabel', name, '', 'open', () => openLink(url)));
  getHandbookLinks().forEach(({ name, url }) => add('Hand-book', name, '', 'open', () => openLink(url)));
  getVisibleTools().forEach((tool) => add('Tool', tool.name, '', 'open', tool.action));

  return items;
}

function renderSearchResults(query) {
  const terms = normalizeForSearch(query).split(/\s+/).filter(Boolean);
  globalSearchList.innerHTML = '';
  globalSearchActive = -1;
  globalSearchInput.removeAttribute('aria-activedescendant');

  if (!terms.length) { closeSearchResults(); return; }
  closeAllSidebars();

  // Every word has to appear somewhere; hits in the name rank above hits
  // in the text, and names that start with the first word rank highest.
  globalSearchResults = collectSearchItems()
    .map((item) => {
      const title = normalizeForSearch(item.title);
      const all = title + ' ' + normalizeForSearch(item.sub) + ' ' + normalizeForSearch(item.type);
      if (!terms.every((t) => all.includes(t))) return null;
      let score = 0;
      if (title.startsWith(terms[0])) score += 4;
      terms.forEach((t) => { if (title.includes(t)) score += 2; });
      return { item, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, SEARCH_MAX_RESULTS)
    .map((r) => r.item);

  if (!globalSearchResults.length) {
    const empty = document.createElement('div');
    empty.className = 'search-empty';
    empty.textContent = `No matches for \u201c${query.trim()}\u201d`;
    globalSearchList.appendChild(empty);
  }

  globalSearchResults.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'search-result';
    row.id = 'search-result-' + idx;
    row.setAttribute('role', 'option');
    row.setAttribute('aria-selected', 'false');

    const top = document.createElement('div');
    top.className = 'search-result-top';
    const badge = document.createElement('span');
    badge.className = 'search-badge search-badge-' + normalizeForSearch(item.type).replace(/[^a-z]+/g, '-');
    badge.textContent = item.type;
    const title = document.createElement('span');
    title.className = 'search-result-title';
    title.textContent = item.title;
    const verb = document.createElement('span');
    verb.className = 'search-result-verb';
    verb.textContent = item.verb === 'copy' ? 'Copy' : 'Open';
    top.appendChild(badge);
    top.appendChild(title);
    top.appendChild(verb);
    row.appendChild(top);

    if (item.sub) {
      const sub = document.createElement('div');
      sub.className = 'search-result-sub';
      sub.textContent = item.sub;
      row.appendChild(sub);
    }

    row.addEventListener('mousemove', () => setSearchActive(idx, false));
    row.addEventListener('click', (e) => {
      // Keep the document click handler from closing a sidebar the tool
      // has just opened (ABC, for example).
      e.stopPropagation();
      runSearchResult(idx);
    });
    globalSearchList.appendChild(row);
  });

  globalSearchList.hidden = false;
  globalSearchInput.setAttribute('aria-expanded', 'true');
  if (globalSearchResults.length) setSearchActive(0, false);
}

function setSearchActive(idx, scroll = true) {
  const rows = globalSearchList.querySelectorAll('.search-result');
  if (!rows.length) return;
  idx = (idx + rows.length) % rows.length;
  rows.forEach((r, i) => {
    const on = i === idx;
    r.classList.toggle('active', on);
    r.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  globalSearchActive = idx;
  globalSearchInput.setAttribute('aria-activedescendant', rows[idx].id);
  if (scroll) rows[idx].scrollIntoView({ block: 'nearest' });
}

function runSearchResult(idx) {
  const item = globalSearchResults[idx];
  if (!item) return;
  // Copy results keep the query, so several lines can be copied in a row.
  // Open results clear it, because the view changes anyway.
  if (item.verb === 'open') {
    globalSearchInput.value = '';
    closeSearchResults();
  }
  item.run();
}

function closeSearchResults() {
  if (!globalSearchList) return;
  globalSearchList.hidden = true;
  globalSearchList.innerHTML = '';
  globalSearchResults = [];
  globalSearchActive = -1;
  globalSearchInput.setAttribute('aria-expanded', 'false');
  globalSearchInput.removeAttribute('aria-activedescendant');
}

// Close the result list on a click anywhere else.
document.addEventListener('click', (event) => {
  if (globalSearchWrap && !globalSearchWrap.contains(event.target)) closeSearchResults();
});

// =====================================================================
// Keyboard handling and accessibility helpers
// =====================================================================
// Registered on document in the capture phase so it runs before the
// Enter-to-submit handler on #contact — otherwise Enter in the search box
// would rebuild the popup.
document.addEventListener('keydown', (e) => {
  const target = e.target;

  // Ctrl+K (or Cmd+K), or "/" outside a text field: jump to search.
  const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
  if (globalSearchInput && (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing))) {
    e.preventDefault();
    globalSearchInput.focus();
    globalSearchInput.select();
    return;
  }

  if (target === globalSearchInput) {
    const open = !globalSearchList.hidden && globalSearchResults.length > 0;
    if (e.key === 'ArrowDown' && open) { e.preventDefault(); setSearchActive(globalSearchActive + 1); }
    else if (e.key === 'ArrowUp' && open) { e.preventDefault(); setSearchActive(globalSearchActive - 1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (open) runSearchResult(globalSearchActive < 0 ? 0 : globalSearchActive);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (globalSearchInput.value) { globalSearchInput.value = ''; closeSearchResults(); }
      else globalSearchInput.blur();
    }
    return;
  }

  // Escape closes an open menu first, then a tool panel.
  if (e.key === 'Escape') {
    const menuOpen = whitelabelSidebar || handbookSidebar || formulasSidebar || notesSidebar || phoneticSidebar || toolsSidebar;
    if (menuOpen) closeAllSidebars(); else if (toolPanelKey) goHome();
    return;
  }

  // Enter / Space on a clickable non-button element acts like a click.
  if ((e.key === 'Enter' || e.key === ' ') && target && target.getAttribute &&
      target.getAttribute('role') === 'button' && target.tagName !== 'BUTTON') {
    e.preventDefault();
    target.click();
  }
}, true);

// Many clickable rows are <div>/<span> elements. Give them a button role and
// a tab stop, give icon-only buttons (×, ✏, +) a spoken name, and give inputs
// that only have a placeholder a label. A MutationObserver covers sidebars
// and forms that are built later.
const A11Y_CLICKABLE = [
  '.item', '.dateUnit', '.link-element-label', '#linksAddBtn', '.notes-item-title',
  '.formulas-group-row', '.formulas-back', '.calcToggle', '.textCompare-opt', '#version-relax',
  '#calculate',
].join(',');

function enhanceA11y(root) {
  if (!root || !root.querySelectorAll) return;
  const all = [root, ...root.querySelectorAll('*')];
  all.forEach((el) => {
    if (!(el instanceof HTMLElement)) return;
    if (el.matches(A11Y_CLICKABLE) && el.tagName !== 'BUTTON' && el.tagName !== 'A') {
      if (!el.hasAttribute('role')) el.setAttribute('role', 'button');
      if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
    }
    if (el.tagName === 'BUTTON' && el.title && !el.hasAttribute('aria-label')) {
      el.setAttribute('aria-label', el.title);
    }
    if (el.id === 'linksAddBtn' && !el.hasAttribute('aria-label')) el.setAttribute('aria-label', 'Add link');
    if ((el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && el.placeholder &&
        !el.hasAttribute('aria-label') && !(el.labels && el.labels.length)) {
      el.setAttribute('aria-label', el.placeholder);
    }
  });
}

new MutationObserver((mutations) => {
  mutations.forEach((m) => m.addedNodes.forEach((n) => enhanceA11y(n)));
}).observe(document.body, { childList: true, subtree: true });
enhanceA11y(document.body);

// =====================================================================
// Date utilities
// =====================================================================
function formatDateDE(date) {
  const d = date || new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

function parseDateDE(str) {
  const [dd, mm, yyyy] = str.split('.');
  return new Date(parseInt(yyyy, 10), parseInt(mm, 10) - 1, parseInt(dd, 10));
}

function normalizeDate(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function offsetDate(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear()
      && a.getMonth()    === b.getMonth()
      && a.getDate()     === b.getDate();
}

function isWeekend(date) {
  const day = date.getDay(); // 0 = Sun, 6 = Sat
  return day === 0 || day === 6;
}

// Butcher / Meeus algorithm for Easter Sunday (Gregorian).
function getEasterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = March, 4 = April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

// Federally observed German public holidays. Excludes state-specific ones
// (Reformationstag, Allerheiligen, Heilige Drei Könige, etc.).
function getGermanPublicHolidays(year) {
  const holidays = [
    new Date(year,  0,  1), // Neujahr
    new Date(year,  4,  1), // Tag der Arbeit
    new Date(year,  9,  3), // Tag der Deutschen Einheit
    new Date(year, 11, 25), // 1. Weihnachtstag
    new Date(year, 11, 26), // 2. Weihnachtstag
  ];
  const easter = getEasterSunday(year);
  holidays.push(offsetDate(easter, -2)); // Karfreitag
  holidays.push(offsetDate(easter,  1)); // Ostermontag
  holidays.push(offsetDate(easter, 39)); // Christi Himmelfahrt
  holidays.push(offsetDate(easter, 50)); // Pfingstmontag
  return holidays.map(normalizeDate);
}

function isGermanPublicHoliday(date) {
  const d = normalizeDate(date);
  return getGermanPublicHolidays(d.getFullYear()).some(h => sameDay(h, d));
}

function isGermanWorkDay(date) {
  return !isWeekend(date) && !isGermanPublicHoliday(date);
}

function countWorkDays(startDate, endDate) {
  const start = normalizeDate(startDate);
  const end   = normalizeDate(endDate);
  if (start.getTime() === end.getTime()) return 0;

  const direction = end > start ? 1 : -1;
  let count = 0;
  let current = new Date(start);
  while (current.getTime() !== end.getTime()) {
    current = offsetDate(current, direction);
    if (isGermanWorkDay(current)) count++;
  }
  return direction * count;
}

function addWorkDays(startDate, workDays) {
  let date = normalizeDate(startDate);
  let remaining = Math.abs(workDays);
  const direction = workDays >= 0 ? 1 : -1;

  while (remaining > 0) {
    date = offsetDate(date, direction);
    if (isGermanWorkDay(date)) remaining--;
  }
  return date;
}

// =====================================================================
// Inline Update Info form
// =====================================================================
function toggleUpdateInfoForm() {
  if (updateInfoFormEl) {
    closeUpdateInfoForm();
    return;
  }
  openUpdateInfoForm();
}

function openUpdateInfoForm() {
  updateInfoFormEl = document.createElement('div');
  updateInfoFormEl.id = 'updateInfoForm';
  updateInfoFormEl.className = 'update-info-form';

  const textarea = document.createElement('textarea');
  textarea.id = 'updateInfoInput';
  textarea.className = 'update-info-textarea';
  textarea.placeholder = 'Paste JSON here…';
  textarea.spellcheck = 'false';

  const btnContainer = document.createElement('div');
  btnContainer.className = 'update-info-buttons';

  const submitBtn = document.createElement('button');
  submitBtn.className = 'update-info-submit';
  submitBtn.textContent = 'Apply';
  submitBtn.addEventListener('click', handleUpdateInfoSubmit);

  const closeBtn = document.createElement('button');
  closeBtn.className = 'update-info-close';
  closeBtn.textContent = 'Cancel';
  closeBtn.addEventListener('click', closeUpdateInfoForm);

  btnContainer.appendChild(submitBtn);
  btnContainer.appendChild(closeBtn);

  updateInfoFormEl.appendChild(textarea);
  updateInfoFormEl.appendChild(btnContainer);

  const mainContent = document.getElementById('mainSideContact');
  mainContent.insertBefore(updateInfoFormEl, mainContent.firstChild);

  textarea.focus();
}

function closeUpdateInfoForm() {
  if (updateInfoFormEl) {
    updateInfoFormEl.remove();
    updateInfoFormEl = null;
  }
}

function handleUpdateInfoSubmit() {
  const textarea = document.getElementById('updateInfoInput');
  const text = textarea.value.trim();

  if (!text) {
    showUpdateInfoMessage('Paste JSON first.', 'error');
    return;
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    showUpdateInfoMessage('Invalid JSON: ' + err.message, 'error');
    return;
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    showUpdateInfoMessage('JSON must be an object with list names as keys.', 'error');
    return;
  }

  // Unwrap markdown links like update-info.js does
  let linksFixed = 0;
  function unwrapMarkdownLinks(value) {
    if (typeof value === 'string') {
      // Greedy match so URLs containing ")" or "]" (e.g. "file.pdf%20(1).pdf")
      // still unwrap — anchored, so it only matches strings that are entirely
      // one markdown link.
      const m = value.match(/^\[([\s\S]*)\]\(([\s\S]*)\)$/);
      if (m) { linksFixed++; return m[2]; }
      return value;
    }
    if (Array.isArray(value)) return value.map(unwrapMarkdownLinks);
    if (value && typeof value === 'object') {
      const out = {};
      for (const k of Object.keys(value)) out[k] = unwrapMarkdownLinks(value[k]);
      return out;
    }
    return value;
  }
  parsed = unwrapMarkdownLinks(parsed);

  // Validate and collect known keys
  const knownKeys = Object.keys(UPDATE_INFO_SCHEMA);
  const foundKeys = Object.keys(parsed).filter((k) => knownKeys.includes(k) && isValidForKey(k, parsed[k]));

  if (foundKeys.length === 0) {
    showUpdateInfoMessage('No recognized lists found.', 'error');
    return;
  }

  // Apply to storage
  applyUpdateInfo(parsed, foundKeys);
}

// The user's own log lines ([label, message, true]) that are not already in
// the incoming team list.
function keepOwnLogEntries(incoming) {
  let stored;
  try { stored = JSON.parse(localStorage.getItem(LOGENTRIES_KEY) || '[]'); } catch { stored = []; }
  const seen = new Set((incoming || []).map((e) => JSON.stringify([e[0], e[1]])));
  return (Array.isArray(stored) ? stored : [])
    .filter((e) => Array.isArray(e) && e[2] === true && !seen.has(JSON.stringify([e[0], e[1]])));
}

function isValidForKey(key, value) {
  return UPDATE_INFO_SCHEMA[key].mode === 'string' ? typeof value === 'string' : Array.isArray(value);
}

function applyUpdateInfo(parsed, foundKeys) {
  const pendingData = {};
  foundKeys.forEach((key) => { pendingData[key] = parsed[key]; });

  // Counts the user's own entries carried over, for the confirmation message.
  let keptCustom = 0;

  Object.keys(pendingData).forEach((key) => {
    const { storageKey, mode } = UPDATE_INFO_SCHEMA[key];
    const raw = pendingData[key];
    let toStore;
    if (mode === 'nameUrl') {
      // A third tuple element is the optional category, and a fourth the
      // optional sub-category within it — only Formulas uses either, and
      // they're simply absent everywhere else. A sub-category with no
      // category is dropped rather than filed somewhere unreachable.
      toStore = raw.map(([url, name, group, subgroup]) => {
        const entry = { name, url };
        if (group) entry.group = group;
        if (group && subgroup) entry.subgroup = subgroup;
        return entry;
      });
    } else if (mode === 'labelText') {
      toStore = raw.map(([label, text]) => ({ label, text }));
    } else if (mode === 'library') {
      // Team texts replace the old team texts. The user's own texts are in
      // logger_notes, which no update touches.
      toStore = raw.map(([title, text, library, folder]) => {
        const entry = { title: String(title || ''), text: String(text || '') };
        const lib = String(library || '').trim();
        const fol = String(folder || '').trim();
        if (lib) entry.library = lib;
        if (lib && fol) entry.folder = fol;
        return entry;
      });
    } else if (mode === 'string') {
      localStorage.setItem(storageKey, raw);
      return;
    } else {
      // Raw tuple lists (log entries, phonetic alphabet) have no add-form,
      // so there's nothing user-created to preserve.
      toStore = raw;
    }

    // Re-append the user's own entries instead of replacing the whole list.
    if (mode === 'nameUrl' || mode === 'labelText') {
      const merged = LoggerMerge.mergeWithCustom(storageKey, toStore, mode, updateDefaultsFor(key));
      toStore = merged.items;
      keptCustom += merged.kept;
    }
    // Log lines the user added themselves end in `true`; keep those too.
    if (key === 'logEntries') {
      const own = keepOwnLogEntries(toStore);
      toStore = toStore.concat(own);
      keptCustom += own.length;
    }

    localStorage.setItem(storageKey, JSON.stringify(toStore));
  });

  // Set update timestamp
  const now = new Date();
  localStorage.setItem(DATA_UPDATED_KEY, now.toISOString());

  // Show success message with counts
  const updatedLabels = Object.keys(pendingData).map((key) => UPDATE_INFO_SCHEMA[key].label);
  const count = updatedLabels.length;
  const timestamp = formatDateTimeDE(now);
  const keptNote = keptCustom > 0
    ? ` — kept ${keptCustom} of your own entr${keptCustom === 1 ? 'y' : 'ies'}`
    : '';
  const msg = `✓ Updated: ${updatedLabels.join(', ')}${keptNote} (${timestamp})`;

  showUpdateInfoMessage(msg, 'success');

  // Close form and popup after 1.5 seconds
  setTimeout(() => {
    closeUpdateInfoForm();
    setTimeout(() => window.close(), 300);
  }, 1500);
}

function showUpdateInfoMessage(text, type) {
  let messageEl = document.getElementById('updateInfoMessage');
  if (!messageEl) {
    messageEl = document.createElement('div');
    messageEl.id = 'updateInfoMessage';
    const formEl = document.getElementById('updateInfoForm');
    if (formEl) formEl.insertAdjacentElement('afterend', messageEl);
  }
  messageEl.className = 'update-info-message update-info-' + type;
  messageEl.textContent = text;
}

function formatDateTimeDE(d) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}


// =====================================================================
// Icons — inline SVG, no network
// =====================================================================
// A function, not a const: run() draws icons at load time, before this
// part of the file has been reached.
function iconPath(name) {
  const ICON_PATHS = {
  home:   '<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  gear:   '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  tag:    '<path d="M3 12V4h8l9 9-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
  book:   '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/>',
  form:   '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  note:   '<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M9 12h6M9 16h6"/>',
  tool:   '<path d="M14.5 5.5a4 4 0 0 0-5 5L4 16l4 4 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-2.5z"/>',
  copy:   '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>',
  check:  '<path d="m5 12 5 5 9-10"/>',
  plus:   '<path d="M12 5v14M5 12h14"/>',
  left:   '<path d="m15 6-6 6 6 6"/>',
  right:  '<path d="m9 6 6 6-6 6"/>',
  x:      '<path d="M6 6l12 12M18 6 6 18"/>',
  star:   '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.7l5.9-.8z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  ext:    '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  pen:    '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  chev:   '<path d="m6 9 6 6 6-6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  };
  return ICON_PATHS[name] || '';
}

function svgIcon(name, size = 18) {
  const span = document.createElement('span');
  span.className = 'icon icon-' + name;
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${iconPath(name)}</svg>`;
  return span;
}

// Small "LABEL ............ right-side" heading used by the cards.
function makeSectionHead(label, rightEl) {
  const head = document.createElement('div');
  head.className = 'section-head';
  const l = document.createElement('span');
  l.className = 'section-label';
  l.textContent = label;
  head.appendChild(l);
  if (rightEl) head.appendChild(rightEl);
  return head;
}

// Row feedback next to the "Copied ✓" toast: the row says "Copied" briefly.
function flashCopied(row, stateEl) {
  row.classList.add('just-copied');
  stateEl.innerHTML = '';
  stateEl.appendChild(svgIcon('check', 14));
  stateEl.appendChild(document.createTextNode('Copied'));
  clearTimeout(row._copiedTimer);
  row._copiedTimer = setTimeout(() => {
    row.classList.remove('just-copied');
    stateEl.innerHTML = '';
    stateEl.appendChild(svgIcon('copy', 16));
  }, 1600);
}

// =====================================================================
// Header — logo, Home, Settings, initials
// =====================================================================
function buildAppHeader() {
  const header = document.createElement('div');
  header.id = 'appHeader';

  const brand = document.createElement('div');
  brand.className = 'app-brand';
  const mark = document.createElement('span');
  mark.className = 'app-mark';
  mark.setAttribute('aria-hidden', 'true');
  const name = document.createElement('span');
  name.className = 'app-name';
  name.textContent = 'Logger';
  brand.appendChild(mark);
  brand.appendChild(name);

  const homeBtn = document.createElement('button');
  homeBtn.id = 'homeBtn';
  homeBtn.title = 'Back to the main view (Esc)';
  homeBtn.appendChild(svgIcon('home', 20));
  homeBtn.appendChild(document.createTextNode('Home'));
  homeBtn.addEventListener('click', (e) => { e.stopPropagation(); goHome(); });

  const settingsBtn = document.createElement('button');
  settingsBtn.id = 'settingsBtn';
  settingsBtn.className = 'header-icon-btn';
  settingsBtn.title = 'Settings';
  settingsBtn.setAttribute('aria-label', 'Settings');
  settingsBtn.appendChild(svgIcon('gear', 18));
  settingsBtn.addEventListener('click', (e) => { e.stopPropagation(); openToolPanel('settings'); });

  const initialsBtn = document.createElement('button');
  initialsBtn.id = 'initialsBtn';
  const initials = localStorage.getItem(INITIALS_KEY) || '';
  initialsBtn.textContent = initials;
  initialsBtn.title = 'Your initials: ' + initials + ' (change in Settings)';
  initialsBtn.addEventListener('click', (e) => { e.stopPropagation(); openToolPanel('settings'); });

  header.appendChild(brand);
  header.appendChild(homeBtn);
  header.appendChild(settingsBtn);
  header.appendChild(initialsBtn);
  return header;
}

function goHome() {
  closeAllSidebars();
  closeToolPanel();
  closeUpdateInfoForm();
  if (globalSearchInput && globalSearchInput.value) {
    globalSearchInput.value = '';
    closeSearchResults();
  }
  window.scrollTo({ top: 0 });
  syncHeaderState();
}

// Highlights Home / Settings / the section button for what is on screen.
function syncHeaderState() {
  const home = document.getElementById('homeBtn');
  if (!home) return;
  const menu = whitelabelSidebar ? 'Whitelabel'
            : handbookSidebar   ? 'Hand-book'
            : formulasSidebar   ? 'Formulas'
            : (notesSidebar || toolPanelKey === 'notes') ? 'Notes'
            : (toolsSidebar || phoneticSidebar || (toolPanelKey && toolPanelKey !== 'settings')) ? 'Tools'
            : null;
  const onHome = !toolPanelKey;
  home.classList.toggle('active', onHome);
  if (onHome) home.setAttribute('aria-current', 'page'); else home.removeAttribute('aria-current');
  const settings = document.getElementById('settingsBtn');
  if (settings) settings.classList.toggle('active', toolPanelKey === 'settings');
  document.querySelectorAll('.topBarButton').forEach((b) => {
    const on = b.dataset.section === menu;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
document.addEventListener('click', () => syncHeaderState());

// =====================================================================
// Tool panel — tools open at the top of the popup, not below the links
// =====================================================================
var toolPanelEl, toolPanelKey;  // `var`: run() uses them before this line runs

const TOOL_DESCRIPTIONS = {
  'ABC':            'German spelling alphabet for names on the phone',
  'MP Calculator':  'Works out yearly kWh from the monthly prepayment',
  'IBAN Validator': 'Checks an IBAN and formats it for copying',
  'MaLo-ID Validator': 'Checks the check digit of a Marktlokations-ID',
  'Compare text':   'Shows what changed between two texts',
  'Update Info':    'Loads the team\u2019s latest lists and links',
};

const TOOL_PANELS = {
  mp:       { title: 'MP Calculator',  desc: 'Works out the yearly consumption from the monthly prepayment. MP in brutto, GP in netto, AP in netto.' },
  iban:     { title: 'IBAN Validator', desc: 'Checks an IBAN and formats it for copying.' },
  malo:     { title: 'MaLo-ID Validator', desc: 'Checks a Marktlokations-ID (11 digits) for typos using its check digit.' },
  compare:  { title: 'Compare text',   desc: 'Paste two texts to see what changed between them.' },
  update:   { title: 'Update Info',    desc: 'Paste the team JSON and press Apply. Your own entries are kept.' },
  settings: { title: 'Settings',       desc: '' },
  notes:    { title: 'Notes',          desc: '' },
};

function openToolPanel(key) {
  if (toolPanelKey === key) { goHome(); return; }
  closeToolPanel();
  closeAllSidebars();
  const info = TOOL_PANELS[key];
  const main = document.getElementById('mainSideContact');
  if (!info || !main) return;

  toolPanelKey = key;
  toolPanelEl = document.createElement('section');
  toolPanelEl.id = 'toolPanel';
  toolPanelEl.setAttribute('aria-label', info.title);

  const head = document.createElement('div');
  head.className = 'tool-panel-head';
  const isTool = key !== 'settings' && key !== 'notes';
  if (isTool) {
    const back = document.createElement('button');
    back.className = 'tool-panel-btn';
    back.title = 'Back to Tools';
    back.setAttribute('aria-label', 'Back to Tools');
    back.appendChild(svgIcon('left', 18));
    back.addEventListener('click', (e) => { e.stopPropagation(); closeToolPanel(); toggleToolsSidebar(); syncHeaderState(); });
    head.appendChild(back);
  }
  const titles = document.createElement('div');
  titles.className = 'tool-panel-titles';
  if (isTool) {
    const kicker = document.createElement('span');
    kicker.className = 'tool-panel-kicker';
    kicker.textContent = 'Tools';
    titles.appendChild(kicker);
  }
  const h = document.createElement('h2');
  h.className = 'tool-panel-title';
  h.textContent = info.title;
  titles.appendChild(h);
  head.appendChild(titles);
  const close = document.createElement('button');
  close.className = 'tool-panel-btn tool-panel-close';
  close.title = 'Close (Esc)';
  close.setAttribute('aria-label', 'Close');
  close.appendChild(svgIcon('x', 18));
  close.addEventListener('click', (e) => { e.stopPropagation(); goHome(); });
  const helpText = TOOL_HELP[info.title] ? makeHelpText(TOOL_HELP[info.title]) : null;
  if (helpText) head.appendChild(makeHelpButton(info.title, helpText));
  head.appendChild(close);
  // Notes has no title bar: its close button sits in the Quick copy row.
  if (key !== 'notes') toolPanelEl.appendChild(head);
  if (helpText) toolPanelEl.appendChild(helpText);

  if (info.desc) {
    const d = document.createElement('p');
    d.className = 'tool-panel-desc';
    d.textContent = info.desc;
    toolPanelEl.appendChild(d);
  }

  const body = document.createElement('div');
  body.className = 'tool-panel-body';
  toolPanelEl.appendChild(body);
  main.insertBefore(toolPanelEl, main.firstChild);
  main.classList.add('panel-open');

  if (key === 'mp' || key === 'compare') {
    const el = document.getElementById(key === 'mp' ? 'MPCalculator' : 'textCompare');
    body.appendChild(el);
    el.style.display = 'flex';
  } else if (key === 'iban') {
    const el = document.getElementById('ibanPanel');
    if (!el.childElementCount) buildIbanPanel(el);
    body.appendChild(el);
  } else if (key === 'malo') {
    body.appendChild(buildMaloPanel());
  } else if (key === 'update') {
    openUpdateInfoForm();
    body.appendChild(updateInfoFormEl);
  } else if (key === 'settings') {
    body.appendChild(buildSettingsBody());
  } else if (key === 'notes') {
    notesPanelBody = body;
    notesView = { lib: null, folder: null };
    renderNotesPanel();
  }

  window.scrollTo({ top: 0 });
  syncHeaderState();
  const first = body.querySelector('input, textarea');
  if (first) first.focus();
}

function closeToolPanel() {
  if (!toolPanelEl) { toolPanelKey = null; return; }
  const main = document.getElementById('mainSideContact');
  // Put the tool elements back where they live, hidden, so their state
  // (e.g. typed MP values) is kept for next time.
  ['MPCalculator', 'textCompare', 'ibanPanel'].forEach((id) => {
    const el = document.getElementById(id);
    if (el && toolPanelEl.contains(el)) {
      main.appendChild(el);
      el.style.display = '';
    }
  });
  const iban = document.getElementById('ibanPanel');
  if (iban) iban.innerHTML = '';
  if (toolPanelKey === 'update') closeUpdateInfoForm();
  notesPanelBody = null;
  closeNoteForm();
  toolPanelEl.remove();
  toolPanelEl = null;
  toolPanelKey = null;
  if (main) main.classList.remove('panel-open');
  syncHeaderState();
}


// =====================================================================
// Settings — theme, text size, initials, backup / restore
// =====================================================================
const THEMES = [
  { id: 'blue', name: 'Rabot blue', colors: ['#ebf5fa', '#fafdff', '#001928', '#05d282'] },
  { id: 'warm', name: 'Warm',       colors: ['#f6efe6', '#fffcf7', '#3a2414', '#ff9696'] },
  { id: 'dark', name: 'Dark',       colors: ['#000c14', '#002337', '#0aff9b', '#05d282'] },
];

function buildSettingsBody() {
  const wrap = document.createElement('div');
  wrap.className = 'settings';

  // Colour theme
  const themeBox = settingsGroup(wrap, 'Colour theme');
  const themeRow = document.createElement('div');
  themeRow.className = 'theme-options';
  themeRow.setAttribute('role', 'radiogroup');
  themeRow.setAttribute('aria-label', 'Colour theme');
  const current = document.documentElement.dataset.theme || 'blue';
  THEMES.forEach((t) => {
    const b = document.createElement('button');
    b.className = 'theme-option' + (t.id === current ? ' selected' : '');
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', t.id === current ? 'true' : 'false');
    const [shell, card, primary, mark] = t.colors;
    const prev = document.createElement('span');
    prev.className = 'theme-preview';
    prev.setAttribute('aria-hidden', 'true');
    prev.style.background = shell;
    prev.innerHTML =
      `<span style="background:${primary};width:55%"></span>` +
      `<span style="background:${card}"></span>` +
      `<span style="background:${card}"><i style="background:${mark}"></i></span>`;
    const name = document.createElement('span');
    name.className = 'theme-name';
    name.textContent = t.name;
    b.appendChild(prev);
    b.appendChild(name);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      localStorage.setItem(THEME_KEY, t.id);
      applyDisplaySettings();
      themeRow.querySelectorAll('.theme-option').forEach((o) => {
        const on = o === b;
        o.classList.toggle('selected', on);
        o.setAttribute('aria-checked', on ? 'true' : 'false');
      });
    });
    themeRow.appendChild(b);
  });
  themeBox.appendChild(themeRow);

  // Text size
  const sizeBox = settingsGroup(wrap, 'Text size');
  const sizeRow = document.createElement('div');
  sizeRow.className = 'segmented';
  sizeRow.setAttribute('role', 'radiogroup');
  sizeRow.setAttribute('aria-label', 'Text size');
  const curSize = document.documentElement.dataset.size || 'normal';
  [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']].forEach(([id, label]) => {
    const b = document.createElement('button');
    b.className = 'segment seg-' + id + (id === curSize ? ' selected' : '');
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', id === curSize ? 'true' : 'false');
    b.textContent = label;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      localStorage.setItem(TEXT_SIZE_KEY, id);
      applyDisplaySettings();
      sizeRow.querySelectorAll('.segment').forEach((o) => {
        const on = o === b;
        o.classList.toggle('selected', on);
        o.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      updateMenuTop();
    });
    sizeRow.appendChild(b);
  });
  sizeBox.appendChild(sizeRow);

  // Initials
  const initBox = settingsGroup(wrap, 'Your initials');
  const initRow = document.createElement('div');
  initRow.className = 'settings-inline';
  const initInput = document.createElement('input');
  initInput.className = 'settings-input';
  initInput.value = localStorage.getItem(INITIALS_KEY) || '';
  initInput.maxLength = 6;
  initInput.setAttribute('aria-label', 'Your initials');
  const initSave = document.createElement('button');
  initSave.className = 'settings-btn';
  initSave.textContent = 'Save';
  const saveInitials = () => {
    const v = initInput.value.trim().toUpperCase();
    if (!v) { initInput.focus(); return; }
    localStorage.setItem(INITIALS_KEY, v);
    nameInput.value = v;
    run();
    showToast('Initials saved', v, 'success');
  };
  initSave.addEventListener('click', (e) => { e.stopPropagation(); saveInitials(); });
  initInput.addEventListener('keydown', (e) => {
    // Handled here, so the popup's own Enter handler doesn't fire first.
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); saveInitials(); }
  });
  initRow.appendChild(initInput);
  initRow.appendChild(initSave);
  initBox.appendChild(initRow);
  initBox.appendChild(settingsNote('Added to every log line you copy.'));

  // Backup / restore
  const dataBox = settingsGroup(wrap, 'Your data');
  const dataRow = document.createElement('div');
  dataRow.className = 'settings-two';
  const backupBtn = document.createElement('button');
  backupBtn.className = 'settings-btn';
  backupBtn.appendChild(svgIcon('download', 16));
  backupBtn.appendChild(document.createTextNode('Backup'));
  backupBtn.addEventListener('click', (e) => { e.stopPropagation(); downloadBackup(); });
  const restoreBtn = document.createElement('button');
  restoreBtn.className = 'settings-btn';
  restoreBtn.appendChild(svgIcon('upload', 16));
  restoreBtn.appendChild(document.createTextNode('Restore'));
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'application/json,.json';
  fileInput.hidden = true;
  fileInput.addEventListener('change', () => { if (fileInput.files[0]) restoreBackup(fileInput.files[0]); });
  restoreBtn.addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });
  dataRow.appendChild(backupBtn);
  dataRow.appendChild(restoreBtn);
  dataBox.appendChild(dataRow);
  dataBox.appendChild(fileInput);
  dataBox.appendChild(settingsNote('Saves everything in the Logger (lists, links, notes, settings) to a file. Restore loads such a file again, e.g. after clearing the browser.'));

  // Export JSON — the Update Info / Mnemosyne format
  const exportBox = settingsGroup(wrap, 'Export');
  const exportBtn = document.createElement('button');
  exportBtn.className = 'settings-btn settings-btn-wide';
  exportBtn.appendChild(svgIcon('download', 16));
  exportBtn.appendChild(document.createTextNode('Export JSON'));
  exportBtn.addEventListener('click', (e) => { e.stopPropagation(); exportJson(); });
  exportBox.appendChild(exportBtn);
  exportBox.appendChild(settingsNote('All current lists plus your own log lines, quick-copy texts and notes, in the same format as Mnemosyne and Update Info. Load the file in Mnemosyne to share it with the team.'));

  return wrap;
}

function settingsGroup(parent, title) {
  const g = document.createElement('div');
  g.className = 'settings-group';
  const h = document.createElement('div');
  h.className = 'section-label';
  h.textContent = title;
  g.appendChild(h);
  parent.appendChild(g);
  return g;
}

function settingsNote(text) {
  const p = document.createElement('p');
  p.className = 'settings-note';
  p.textContent = text;
  return p;
}

// Every logger_* key in localStorage, as one JSON file.
function downloadBackup() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('logger_')) data[k] = localStorage.getItem(k);
  }
  const payload = { app: 'Logger Helper', exportedAt: new Date().toISOString(), data };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const d = new Date();
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  a.href = url;
  a.download = `logger-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Backup saved', a.download, 'success');
}

function restoreBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let parsed;
    try { parsed = JSON.parse(reader.result); } catch { parsed = null; }
    const data = parsed && parsed.data;
    const keys = data && typeof data === 'object' ? Object.keys(data).filter((k) => k.startsWith('logger_') && typeof data[k] === 'string') : [];
    if (!keys.length) { showToast('Could not restore', 'This is not a Logger backup file.', 'error'); return; }
    if (!confirm(`Replace your current Logger data with this backup (${keys.length} entries)?`)) return;
    keys.forEach((k) => localStorage.setItem(k, data[k]));
    applyDisplaySettings();
    const ini = localStorage.getItem(INITIALS_KEY);
    if (ini) nameInput.value = ini;
    run();
    showToast('Backup restored', `${keys.length} entries loaded`, 'success');
  };
  reader.readAsText(file);
}


// =====================================================================
// Tool help — the "?" next to each tool
// =====================================================================
// Short introductions, keyed by the tool's name as shown in the menu.
// Custom tools have none unless one is added here.
const TOOL_HELP = {
  'ABC':
    'The German spelling alphabet (one word per letter). Use it to spell names, ' +
    'street names or meter numbers clearly on the phone.',
  'MP Calculator':
    'Enter the monthly prepayment (MP, gross), the base price (GP, net per month) and the ' +
    'work price (AP, net in ct/kWh). It works out how many kWh a year that prepayment covers, ' +
    'so you can see whether a customer\u2019s Abschlag fits their consumption.',
  'MaLo-ID Validator':
    'Type or paste a Marktlokations-ID. It checks that it has 11 digits and that the last digit (the check ' +
    'digit, BDEW rule) is right. A valid result only means there is no typo: it does not show that the ' +
    'MaLo-ID exists or belongs to the customer. With 10 digits it shows which last digit is missing.',
  'IBAN Validator':
    'Type or paste an IBAN. It checks the country, the length and the check digits, and shows ' +
    'the IBAN in groups of four. Copy gives you the IBAN without spaces.',
  'Compare text':
    'Paste two texts, for example a meter number from the customer and one from the system. ' +
    'The differences are highlighted. \u201cIgnore spaces\u201d and \u201cIgnore case\u201d decide what counts as a difference.',
  'Update Info':
    'Loads the team\u2019s current lists (log lines, links, forms, quick copy and more). Copy the ' +
    'JSON from the Confluence page, paste it here and press Apply. Entries you added yourself are kept.',
};

function makeHelpText(text) {
  const p = document.createElement('p');
  p.className = 'help-text';
  p.textContent = text;
  p.hidden = true;
  p.id = 'help-' + Math.random().toString(36).slice(2, 9);
  return p;
}

function makeHelpButton(toolName, helpEl) {
  const b = document.createElement('button');
  b.className = 'help-btn';
  b.textContent = '?';
  b.title = 'What does ' + toolName + ' do?';
  b.setAttribute('aria-label', 'What does ' + toolName + ' do?');
  b.setAttribute('aria-expanded', 'false');
  b.setAttribute('aria-controls', helpEl.id);
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    helpEl.hidden = !helpEl.hidden;
    b.setAttribute('aria-expanded', helpEl.hidden ? 'false' : 'true');
  });
  return b;
}


// =====================================================================
// Notes panel — Quick copy chips + libraries of longer texts
// =====================================================================
// Longer texts come from two places:
//   team texts  logger_text_library  set by Update Info ("textLibrary"),
//                                     maintained in Mnemosyne; read-only here
//   own texts   logger_notes          added in the popup; starred; never
//                                     touched by an update
// Both have a library and an optional folder. Own texts without a library
// go to "My texts"; team texts without one go to "General".
var notesPanelBody, notesContentEl;
var notesView = { lib: null, folder: null };
const TEXT_LIBRARY_KEY = 'logger_text_library';
const MY_LIBRARY = 'My texts';
const TEAM_DEFAULT_LIBRARY = 'General';

function getTeamTexts() {
  try {
    const v = JSON.parse(localStorage.getItem(TEXT_LIBRARY_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}

function getAllTexts() {
  const team = getTeamTexts().map((t, i) => ({
    title: t.title || '', text: t.text || '',
    library: (t.library || '').trim() || TEAM_DEFAULT_LIBRARY,
    folder: (t.folder || '').trim(), own: false, idx: i,
  }));
  const mine = getNotes().map((n, i) => ({
    title: n.title || '', text: n.text || '',
    library: (n.library || '').trim() || MY_LIBRARY,
    folder: (n.folder || '').trim(), own: true, idx: i,
  }));
  return team.concat(mine);
}

function textPath(t) {
  return t.folder ? `${t.library} \u203a ${t.folder}` : t.library;
}

// Library names in the order they first appear (team first); "My texts"
// is always offered so there is somewhere to add your own.
function libraryNames(texts) {
  const names = [];
  texts.forEach((t) => { if (!names.includes(t.library)) names.push(t.library); });
  if (!names.includes(MY_LIBRARY)) names.push(MY_LIBRARY);
  return names;
}

function renderNotesPanel() {
  const root = notesPanelBody;
  if (!root) return;
  root.innerHTML = '';

  // No search box here: "Search everything" at the top already finds
  // quick-copy texts and every library text.
  notesContentEl = document.createElement('div');
  notesContentEl.className = 'notes-content';
  root.appendChild(notesContentEl);
  renderNotesContent();
}

function renderNotesContent() {
  const root = notesContentEl;
  if (!root) return;
  root.innerHTML = '';
  closeNoteForm();
  const texts = getAllTexts();


  // ── Inside a library (and maybe a folder) ──
  if (notesView.lib) {
    const inLib = texts.filter((t) => t.library === notesView.lib);
    const back = makeNavRow('left', notesView.folder ? notesView.lib : 'All libraries', () => {
      if (notesView.folder) notesView.folder = null; else notesView.lib = null;
      renderNotesContent();
    });
    back.classList.add('notes-back');
    const top = document.createElement('div');
    top.className = 'notes-top';
    top.appendChild(back);
    top.appendChild(makeNotesClose());
    root.appendChild(top);

    const newBtn = makePill('plus', 'New', 'Add a text here');
    const head = makeSectionHead(notesView.folder || notesView.lib, newBtn);
    head.classList.add('notes-place-head');
    root.appendChild(head);
    newBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openTextForm(head, null, { library: notesView.lib, folder: notesView.folder || '' });
    });

    if (!notesView.folder) {
      const folders = [];
      inLib.forEach((t) => { if (t.folder && !folders.includes(t.folder)) folders.push(t.folder); });
      folders.forEach((f) => {
        const n = inLib.filter((t) => t.folder === f).length;
        root.appendChild(makeNavRow('folder', f, () => { notesView.folder = f; renderNotesContent(); }, countLabel(n)));
      });
    }
    const here = inLib.filter((t) => t.folder === (notesView.folder || ''));
    here.forEach((t) => root.appendChild(makeTextRow(t, false)));
    if (!here.length && !(notesView.folder ? false : inLib.some((t) => t.folder))) {
      root.appendChild(notesEmpty(notesView.lib === MY_LIBRARY
        ? 'No texts yet. Press New to add your first one.'
        : 'Nothing here yet.'));
    }
    return;
  }

  // ── Start: Quick copy, then the libraries ──
  renderQuickCopySection(root);

  const libHead = makeSectionHead('Libraries');
  root.appendChild(libHead);
  libraryNames(texts).forEach((name) => {
    const n = texts.filter((t) => t.library === name).length;
    const row = makeNavRow('book', name, () => { notesView.lib = name; notesView.folder = null; renderNotesContent(); }, countLabel(n));
    if (texts.some((t) => t.library === name && t.own)) {
      const star = svgIcon('star', 13);
      star.classList.add('own-star');
      star.title = 'Has texts you added';
      row.querySelector('.notes-nav-name').appendChild(star);
    }
    root.appendChild(row);
  });

  const newRow = document.createElement('div');
  newRow.className = 'notes-new-row';
  const newBtn = makePill('plus', 'New', 'Add a longer text');
  newBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openTextForm(newRow, null, { library: MY_LIBRARY, folder: '' });
  });
  newRow.appendChild(newBtn);
  root.appendChild(newRow);
}

function countLabel(n) { return n === 1 ? '1 text' : `${n} texts`; }

function notesEmpty(text) {
  const d = document.createElement('div');
  d.className = 'notes-empty';
  d.textContent = text;
  return d;
}


function makePill(icon, label, title) {
  const b = document.createElement('button');
  b.className = 'pill-btn';
  b.title = title || label;
  b.appendChild(svgIcon(icon, 14));
  b.appendChild(document.createTextNode(label));
  return b;
}

// A clickable row that opens a library or folder (or goes back).
function makeNavRow(icon, name, onOpen, meta) {
  const row = document.createElement('button');
  row.className = 'notes-nav';
  row.appendChild(svgIcon(icon, 18));
  const n = document.createElement('span');
  n.className = 'notes-nav-name';
  n.textContent = name;
  row.appendChild(n);
  if (meta) {
    const m = document.createElement('span');
    m.className = 'notes-nav-meta';
    m.textContent = meta;
    row.appendChild(m);
  }
  if (icon !== 'left') row.appendChild(svgIcon('right', 16));
  row.addEventListener('click', (e) => { e.stopPropagation(); onOpen(); });
  return row;
}

// Close button for the Notes panel (it has no title bar).
function makeNotesClose() {
  const close = document.createElement('button');
  close.className = 'tool-panel-btn notes-close';
  close.title = 'Close Notes (Esc)';
  close.setAttribute('aria-label', 'Close Notes');
  close.appendChild(svgIcon('x', 16));
  close.addEventListener('click', (e) => { e.stopPropagation(); goHome(); });
  return close;
}

// ── Quick copy ───────────────────────────────────────────────────────
function renderQuickCopySection(root) {
  const add = makePill('plus', 'Add', 'Add a quick-copy text');
  const right = document.createElement('span');
  right.className = 'section-right';
  right.appendChild(add);
  right.appendChild(makeNotesClose());
  const head = makeSectionHead('Quick copy', right);
  root.appendChild(head);
  const wrap = document.createElement('div');
  wrap.className = 'qc-chips qc-grid';
  const items = getQuickCopy();
  items.forEach((q, idx) => wrap.appendChild(makeQuickChip(q, idx)));
  if (!items.length) wrap.appendChild(notesEmpty('No quick-copy texts yet. Add short texts you use all the time.'));
  root.appendChild(wrap);

  add.addEventListener('click', (e) => {
    e.stopPropagation();
    const form = makeEntryForm([
      { key: 'label', placeholder: 'Label shown on the chip' },
      { key: 'text',  placeholder: 'Text to copy', area: 3 },
    ], {}, (v) => {
      if (!v.text) return 'text';
      const current = getQuickCopy();
      // custom: true keeps it through the next Update Info (merge-custom.js)
      current.push({ label: v.label, text: v.text, custom: true });
      saveQuickCopy(current);
      renderNotesContent();
    });
    showNoteForm(form, head);
  });
}

function makeQuickChip(q, idx) {
  const row = document.createElement('div');
  row.className = 'notes-item qc-chip';
  row.title = q.text;
  if (q.custom) {
    const star = svgIcon('star', 13);
    star.classList.add('own-star');
    star.title = 'Added by you';
    row.appendChild(star);
  }
  const label = document.createElement('span');
  label.className = 'notes-item-title';
  label.textContent = q.label;
  label.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (await copyText(q.text)) {
      row.classList.add('copied');
      setTimeout(() => row.classList.remove('copied'), 600);
    }
  });
  row.appendChild(label);

  const edit = document.createElement('button');
  edit.className = 'notes-edit-btn';
  edit.title = 'Edit';
  edit.appendChild(svgIcon('pen', 12));
  edit.addEventListener('click', (e) => {
    e.stopPropagation();
    const form = makeEntryForm([
      { key: 'label', placeholder: 'Label shown on the chip' },
      { key: 'text',  placeholder: 'Text to copy', area: 3 },
    ], { label: q.label, text: q.text }, (v) => {
      const current = getQuickCopy();
      // Keep the custom flag, so editing doesn't turn your own entry into
      // a shared one that the next update would overwrite.
      current[idx] = { label: v.label, text: v.text, ...(current[idx] && current[idx].custom ? { custom: true } : {}) };
      saveQuickCopy(current);
      renderNotesContent();
    });
    showNoteForm(form, row);
  });
  const del = document.createElement('button');
  del.className = 'notes-delete-btn';
  del.title = 'Remove';
  del.appendChild(svgIcon('x', 12));
  del.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!confirm(`Remove \u201c${q.label}\u201d from Quick copy?`)) return;
    const current = getQuickCopy();
    current.splice(idx, 1);
    saveQuickCopy(current);
    renderNotesContent();
  });
  row.appendChild(edit);
  row.appendChild(del);
  return row;
}

// ── Longer texts ─────────────────────────────────────────────────────
function makeTextRow(t, showPath) {
  const box = document.createElement('div');
  box.className = 'text-row' + (t.own ? ' own' : '');

  const main = document.createElement('button');
  main.className = 'text-row-main';
  main.title = 'Copy';
  const top = document.createElement('span');
  top.className = 'text-row-title';
  top.textContent = t.title || '(no title)';
  if (t.own) {
    const star = svgIcon('star', 13);
    star.classList.add('own-star');
    star.title = 'Added by you';
    top.appendChild(star);
  }
  const sub = document.createElement('span');
  sub.className = 'text-row-preview';
  sub.textContent = showPath ? textPath(t) : (t.text || '').split('\n')[0];
  main.appendChild(top);
  main.appendChild(sub);
  main.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (await copyText(t.text)) {
      box.classList.add('copied');
      setTimeout(() => box.classList.remove('copied'), 600);
    }
  });

  const actions = document.createElement('div');
  actions.className = 'text-row-actions';
  const full = document.createElement('pre');
  full.className = 'text-row-full';
  full.textContent = t.text;
  full.hidden = true;
  const more = document.createElement('button');
  more.className = 'text-row-btn';
  more.title = 'Show the whole text';
  more.setAttribute('aria-expanded', 'false');
  more.appendChild(svgIcon('chev', 16));
  more.addEventListener('click', (e) => {
    e.stopPropagation();
    full.hidden = !full.hidden;
    more.setAttribute('aria-expanded', full.hidden ? 'false' : 'true');
    box.classList.toggle('open', !full.hidden);
  });
  actions.appendChild(more);

  if (t.own) {
    const edit = document.createElement('button');
    edit.className = 'text-row-btn';
    edit.title = 'Edit';
    edit.appendChild(svgIcon('pen', 14));
    edit.addEventListener('click', (e) => { e.stopPropagation(); openTextForm(box, t.idx, t); });
    const del = document.createElement('button');
    del.className = 'text-row-btn danger';
    del.title = 'Delete';
    del.appendChild(svgIcon('x', 14));
    del.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!confirm(`Delete \u201c${t.title}\u201d?`)) return;
      const notes = getNotes();
      notes.splice(t.idx, 1);
      saveNotes(notes);
      renderNotesContent();
    });
    actions.appendChild(edit);
    actions.appendChild(del);
  }

  const line = document.createElement('div');
  line.className = 'text-row-line';
  line.appendChild(main);
  line.appendChild(actions);
  box.appendChild(line);
  box.appendChild(full);
  return box;
}

// Add (idx null) or edit (idx = position in logger_notes) one of your texts.
function openTextForm(anchor, idx, values) {
  const texts = getAllTexts();
  const libs = libraryNames(texts);
  const form = makeEntryForm([
    { key: 'title',   placeholder: 'Title' },
    { key: 'library', placeholder: 'Library', choices: libs, newLabel: '+ New library\u2026' },
    { key: 'folder',  placeholder: 'Folder (optional)',
      list: () => [...new Set(texts.filter((t) => t.library === (form._get('library') || MY_LIBRARY) && t.folder).map((t) => t.folder))] },
    { key: 'text',    placeholder: 'Text (emails and long answers welcome)', area: 9 },
  ], {
    title: idx == null ? '' : values.title,
    library: values.library || MY_LIBRARY,
    folder: values.folder || '',
    text: idx == null ? '' : values.text,
  }, (v) => {
    if (!v.text) return 'text';
    const library = v.library || MY_LIBRARY;
    const entry = { title: v.title, text: v.text };
    if (library !== MY_LIBRARY) entry.library = library;
    if (v.folder) entry.folder = v.folder;
    const notes = getNotes();
    if (idx == null) notes.push(entry); else notes[idx] = entry;
    saveNotes(notes);
    notesView.lib = library;
    notesView.folder = v.folder || null;
    renderNotesPanel();
  });
  showNoteForm(form, anchor);
}

// A small form with Save / Cancel. fields: { key, placeholder, area?: rows,
// list?: [values] | () => [values] }. onSave(values) may return a field key
// to put the cursor back into that field instead of saving.
function makeEntryForm(fields, values, onSave) {
  const form = document.createElement('div');
  form.className = 'entry-form';
  const inputs = {};
  fields.forEach((f) => {
    // A dropdown of existing values, plus a "new" entry that reveals a text
    // field. (A text field with suggestions only offers what matches what is
    // already typed, so a pre-filled value hid every other choice.)
    if (f.choices) {
      const wrap = document.createElement('div');
      wrap.className = 'entry-choice';
      const sel = document.createElement('select');
      sel.className = 'entry-input entry-select';
      sel.setAttribute('aria-label', f.placeholder);
      const current = values[f.key] || '';
      const opts = f.choices.slice();
      if (current && !opts.includes(current)) opts.push(current);
      opts.forEach((v) => {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = v;
        sel.appendChild(o);
      });
      const NEW = '\u0000new';
      const oNew = document.createElement('option');
      oNew.value = NEW;
      oNew.textContent = f.newLabel || '+ New\u2026';
      sel.appendChild(oNew);
      sel.value = current || opts[0] || NEW;
      const custom = document.createElement('input');
      custom.type = 'text';
      custom.className = 'entry-input';
      custom.placeholder = 'Name of the new ' + f.placeholder.toLowerCase();
      custom.setAttribute('aria-label', custom.placeholder);
      custom.hidden = sel.value !== NEW;
      sel.addEventListener('change', () => {
        custom.hidden = sel.value !== NEW;
        if (!custom.hidden) custom.focus();
      });
      custom.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); save(); }
      });
      wrap.appendChild(sel);
      wrap.appendChild(custom);
      form.appendChild(wrap);
      inputs[f.key] = {
        get value() { return sel.value === NEW ? custom.value : sel.value; },
        focus() { (sel.value === NEW ? custom : sel).focus(); },
      };
      return;
    }
    let el;
    if (f.area) {
      el = document.createElement('textarea');
      el.rows = f.area;
      el.className = 'entry-input entry-area';
    } else {
      el = document.createElement('input');
      el.type = 'text';
      el.className = 'entry-input';
    }
    el.placeholder = f.placeholder;
    el.setAttribute('aria-label', f.placeholder);
    el.value = values[f.key] || '';
    if (f.list) {
      const dl = document.createElement('datalist');
      dl.id = 'dl-' + f.key + '-' + Math.random().toString(36).slice(2, 7);
      const fill = () => {
        dl.innerHTML = '';
        (typeof f.list === 'function' ? f.list() : f.list).forEach((v) => {
          const o = document.createElement('option');
          o.value = v;
          dl.appendChild(o);
        });
      };
      // A list given as a function depends on other fields (folders of the
      // chosen library), so it is filled when the field is focused.
      if (typeof f.list !== 'function') fill();
      el.addEventListener('focus', fill);
      el.setAttribute('list', dl.id);
      form.appendChild(dl);
    }
    // Enter in a one-line field saves; in the text area it adds a new line.
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !f.area) { e.preventDefault(); e.stopPropagation(); save(); }
      if (e.key === 'Enter' && f.area) e.stopPropagation();
    });
    inputs[f.key] = el;
    form.appendChild(el);
  });
  form._get = (k) => (inputs[k] ? inputs[k].value.trim() : '');

  const btns = document.createElement('div');
  btns.className = 'note-form-btns';
  const saveBtn = document.createElement('button');
  saveBtn.className = 'note-form-save';
  saveBtn.textContent = 'Save';
  const cancel = document.createElement('button');
  cancel.className = 'note-form-cancel';
  cancel.textContent = 'Cancel';
  function save() {
    const v = {};
    Object.keys(inputs).forEach((k) => { v[k] = inputs[k].value.trim(); });
    // Text areas keep their line breaks, only the ends are trimmed.
    fields.forEach((f) => { if (f.area) v[f.key] = inputs[f.key].value.replace(/^\s+|\s+$/g, ''); });
    if (!v[fields[0].key]) { inputs[fields[0].key].focus(); return; }
    const missing = onSave(v);
    if (missing && inputs[missing]) inputs[missing].focus();
    else closeNoteForm();
  }
  saveBtn.addEventListener('click', (e) => { e.stopPropagation(); save(); });
  cancel.addEventListener('click', (e) => { e.stopPropagation(); closeNoteForm(); });
  btns.appendChild(saveBtn);
  btns.appendChild(cancel);
  form.appendChild(btns);
  return form;
}

// One form at a time; it sits under the row or heading it belongs to.
function showNoteForm(form, anchor) {
  closeNoteForm();
  noteFormEl = form;
  anchor.after(form);
  const first = form.querySelector('input, textarea');
  if (first) first.focus();
}


// =====================================================================
// Export JSON — Update Info / Mnemosyne format
// =====================================================================
// Same keys and tuple shapes Mnemosyne writes, so the file can be loaded
// there (Import → upload file) or pasted into Update Info. Your own entries
// are included as normal entries; links are plain URLs.
function buildExportObject() {
  const pairs = (list) => (list || []).map(({ name, url }) => [url || '', name || '']);
  let customTools;
  try { customTools = JSON.parse(localStorage.getItem(TOOLS_CUSTOM_KEY) || '[]'); } catch { customTools = []; }
  return {
    logCode: getLogCode() || '',
    logEntries: getLogEntries().map((e) => [e[0] || '', e[1] || '']),
    linkList: pairs(getLinks()),
    whitelabelLinks: pairs(getWhitelabelLinks()),
    handbookLinks: pairs(getHandbookLinks()),
    formulasLinks: getFormulasLinks().map((f) => {
      const row = [f.url || '', f.name || ''];
      if (f.group) { row.push(f.group); if (f.subgroup) row.push(f.subgroup); }
      return row;
    }),
    copyPasteMenu: getQuickCopy().map((q) => [q.label || '', q.text || '']),
    textLibrary: getAllTexts().map((t) => {
      const row = [t.title, t.text, t.library];
      if (t.folder) row.push(t.folder);
      return row;
    }),
    customTools: pairs(customTools),
  };
}

function exportJson() {
  const d = new Date();
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  saveJsonFile(buildExportObject(), `logger-data-${stamp}.json`);
  showToast('JSON exported', `logger-data-${stamp}.json`, 'success');
}

function saveJsonFile(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
