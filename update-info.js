/**
 * Update Info — lets a teammate refresh the Logger's data lists (log
 * entries, links, whitelabel partners, etc.) from a single shared JSON
 * file, without reinstalling the extension. The user downloads
 * logger-data.json from wherever it's shared (OneDrive link, Confluence
 * attachment, etc.) and picks that downloaded file here.
 *
 * Any filename works — we don't require an exact match, since
 * downloads/syncs frequently rename files (e.g. "logger-data (1).json").
 *
 * Writes go straight into the same localStorage keys index.js already
 * reads via getWhitelabelLinks() / getLogEntries() / etc. — see the
 * "seed-or-load" helpers in index.js. Nothing here touches the network.
 */

// key in the JSON file → { label, storageKey, mode }
// mode 'raw'      → store the tuple array exactly as given
// mode 'nameUrl'  → [url, label] tuples → [{name, url}, ...]
//                   (formulasLinks may add a 3rd/4th element — category and
//                   sub-category — see a-lists.js for the full shape)
// mode 'labelText'→ [label, text] tuples → [{label, text}, ...]
// mode 'library'  → [title, text, library, folder] tuples → [{title, text, library, folder}, ...]
//                   (team texts for the Notes libraries; the user's own texts
//                   live in logger_notes and are never touched by an update)
const SCHEMA = {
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

const DATA_UPDATED_KEY = 'logger_data_updated_at';

// Built-in seed lists from a-lists.js, keyed the same way as SCHEMA. Used by
// merge-custom.js to tell a genuine user addition apart from a factory entry
// the shared JSON has since dropped. Guarded with typeof so this page still
// works if a-lists.js ever fails to load.
function defaultsFor(key) {
  const asNameUrl   = (list) => (Array.isArray(list) ? list : []).map(([url, name, group, subgroup]) => ({ name, url, group: group || '', subgroup: subgroup || '' }));
  const asLabelText = (list) => (Array.isArray(list) ? list : []).map(([label, text]) => ({ label, text }));
  switch (key) {
    case 'linkList':        return typeof linkList        === 'undefined' ? [] : asNameUrl(linkList);
    case 'whitelabelLinks': return typeof whitelabelLinks === 'undefined' ? [] : asNameUrl(whitelabelLinks);
    case 'handbookLinks':   return typeof handbookLinks   === 'undefined' ? [] : asNameUrl(handbookLinks);
    case 'formulasLinks':   return typeof formulasLinks   === 'undefined' ? [] : asNameUrl(formulasLinks);
    case 'copyPasteMenu':   return typeof copyPasteMenu   === 'undefined' ? [] : asLabelText(copyPasteMenu);
    default:                return [];  // customTools has no a-lists.js seed
  }
}

const pickFileBtn     = document.getElementById('pickFileBtn');
const fileInput       = document.getElementById('fileInput');
const fileBadge       = document.getElementById('fileBadge');
const pasteInput      = document.getElementById('pasteInput');
const pasteBtn        = document.getElementById('pasteBtn');
const pickMessage     = document.getElementById('pickMessage');
const lastUpdatedEl   = document.getElementById('lastUpdated');
const previewCard     = document.getElementById('previewCard');
const previewBody     = document.getElementById('previewBody');
const previewWarnings = document.getElementById('previewWarnings');
const applyBtn        = document.getElementById('applyBtn');
const applyMessage    = document.getElementById('applyMessage');

let pendingData = null; // parsed + validated JSON, ready to apply

showLastUpdated();

pickFileBtn.addEventListener('click', () => {
  // Reset the input's value first — otherwise some browsers treat picking
  // the exact same file path twice in a row as "no change" and either
  // skip the change event or hand back a stale cached File object instead
  // of re-reading the edited file from disk.
  fileInput.value = '';
  fileInput.click();
});
fileInput.addEventListener('change', handleFilePicked);
pasteBtn.addEventListener('click', handlePastedText);
applyBtn.addEventListener('click', applyUpdate);

function showLastUpdated() {
  const stamp = localStorage.getItem(DATA_UPDATED_KEY);
  if (!stamp) return;
  const d = new Date(stamp);
  const formatted = isNaN(d) ? stamp : formatDateTimeDE(d);
  lastUpdatedEl.textContent = `Last update applied: ${formatted}`;
  lastUpdatedEl.classList.remove('hidden');
}

function formatDateTimeDE(d) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function handleFilePicked(event) {
  pendingData = null;
  previewCard.classList.add('hidden');
  applyMessage.textContent = '';
  pickMessage.innerHTML = '';

  const file = (event.target.files || [])[0];
  if (!file) return;

  fileBadge.textContent = file.name;
  fileBadge.classList.remove('hidden');

  if (!file.name.toLowerCase().endsWith('.json')) {
    pickMessage.innerHTML = `<div class="err">${escapeHtml(file.name)} doesn't look like a .json file. Pick the logger-data.json file you downloaded.</div>`;
    return;
  }

  loadJsonFile(file);
}

function loadJsonFile(file) {
  const reader = new FileReader();
  reader.onerror = () => {
    pickMessage.innerHTML = `<div class="err">Could not read ${escapeHtml(file.name)} from that folder.</div>`;
  };
  reader.onload = () => {
    const mtime = file.lastModified ? new Date(file.lastModified) : null;
    const mtimeStr = mtime ? ` (last modified ${formatDateTimeDE(mtime)})` : '';
    parseAndPreview(reader.result, file.name, mtimeStr);
  };
  reader.readAsText(file);
}

function handlePastedText() {
  pendingData = null;
  previewCard.classList.add('hidden');
  applyMessage.textContent = '';
  pickMessage.innerHTML = '';
  fileBadge.classList.add('hidden');

  const text = pasteInput.value.trim();
  if (!text) {
    pickMessage.innerHTML = `<div class="err">Paste the JSON text first.</div>`;
    return;
  }
  parseAndPreview(text, 'pasted text', '');
}

// Shared by both the file-upload and paste paths.
function parseAndPreview(text, sourceLabel, extraLabel) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    pickMessage.innerHTML = `<div class="err">${escapeHtml(sourceLabel)} is not valid JSON: ${escapeHtml(err.message)}</div>`;
    return;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    pickMessage.innerHTML = `<div class="err">${escapeHtml(sourceLabel)} must contain a JSON object with list names as keys.</div>`;
    return;
  }

  // Confluence (and some editors/chat tools) auto-linkify bare URLs, turning
  // "https://example.com" into "[https://example.com](https://example.com)"
  // when the text is copied out. That breaks the extension's own link
  // detection (it no longer starts with "http"), so unwrap any string that
  // is ENTIRELY a markdown link before we use it.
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

  const fixedNote = linksFixed > 0
    ? ` — auto-fixed ${linksFixed} markdown-wrapped link${linksFixed === 1 ? '' : 's'}`
    : '';
  pickMessage.innerHTML = `<div class="ok">Loaded ${escapeHtml(sourceLabel)}${escapeHtml(extraLabel)}${escapeHtml(fixedNote)}</div>`;
  renderPreview(parsed);
}

function isValidForKey(key, value) {
  return SCHEMA[key].mode === 'string' ? typeof value === 'string' : Array.isArray(value);
}

function renderPreview(parsed) {
  const knownKeys = Object.keys(SCHEMA);
  const foundKeys = Object.keys(parsed).filter((k) => knownKeys.includes(k) && isValidForKey(k, parsed[k]));
  const unknownKeys = Object.keys(parsed).filter((k) => !knownKeys.includes(k));
  const badShapeKeys = Object.keys(parsed).filter((k) => knownKeys.includes(k) && !isValidForKey(k, parsed[k]));

  if (foundKeys.length === 0) {
    pickMessage.innerHTML = `<div class="err">No recognized lists found. Expected one or more of: ${knownKeys.join(', ')}.</div>`;
    return;
  }

  previewBody.innerHTML = '';
  foundKeys.forEach((key) => {
    const row = document.createElement('tr');
    const nameCell = document.createElement('td');
    nameCell.textContent = SCHEMA[key].label;
    const countCell = document.createElement('td');
    countCell.className = 'count';
    countCell.textContent = SCHEMA[key].mode === 'string' ? parsed[key] : parsed[key].length;
    row.appendChild(nameCell);
    row.appendChild(countCell);
    previewBody.appendChild(row);
  });

  const warnings = [];
  if (unknownKeys.length) warnings.push(`Ignoring unrecognized key(s): ${unknownKeys.join(', ')}.`);
  if (badShapeKeys.length) warnings.push(`Ignoring key(s) that aren't arrays: ${badShapeKeys.join(', ')}.`);
  const skippedKeys = knownKeys.filter((k) => !foundKeys.includes(k));
  if (skippedKeys.length) warnings.push(`Not included in this file, so left unchanged: ${skippedKeys.map((k) => SCHEMA[k].label).join(', ')}.`);

  previewWarnings.innerHTML = warnings.length
    ? `<div class="warn">${warnings.map(escapeHtml).join('<br>')}</div>`
    : '';

  pendingData = {};
  foundKeys.forEach((key) => { pendingData[key] = parsed[key]; });

  // Reset the Apply button back to its normal, ready-to-click state every
  // time fresh data is loaded (it may have been left disabled/labeled
  // "Applied" from a previous round).
  applyBtn.disabled = false;
  applyBtn.classList.add('ready');
  applyBtn.innerHTML = '✓&nbsp;&nbsp;Apply update';
  applyMessage.innerHTML = '';

  previewCard.classList.remove('hidden');
  // Bring the review table + Apply button into view automatically — no
  // manual scrolling needed to get from "Load pasted text" to "Apply".
  previewCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function applyUpdate() {
  if (!pendingData) return;

  // Tracks how many of the user's own entries were carried over, so the
  // confirmation can reassure them nothing of theirs was lost.
  let keptCustom = 0;

  Object.keys(pendingData).forEach((key) => {
    const { storageKey, mode } = SCHEMA[key];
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
      toStore = raw.map(libraryEntryFromTuple);
    } else if (mode === 'string') {
      localStorage.setItem(storageKey, raw);
      return;
    } else {
      // Raw tuple lists (log entries, phonetic alphabet) have no add-form in
      // the popup, so there's nothing user-created to preserve.
      toStore = raw;
    }

    // Re-append anything the user added themselves instead of replacing the
    // whole list — see merge-custom.js.
    if (mode === 'nameUrl' || mode === 'labelText') {
      const merged = LoggerMerge.mergeWithCustom(storageKey, toStore, mode, defaultsFor(key));
      toStore = merged.items;
      keptCustom += merged.kept;
    }

    // Log lines the user added in the popup end in `true`; keep those too.
    if (key === 'logEntries') {
      let stored;
      try { stored = JSON.parse(localStorage.getItem(storageKey) || '[]'); } catch { stored = []; }
      const seen = new Set(toStore.map((e) => JSON.stringify([e[0], e[1]])));
      const own = (Array.isArray(stored) ? stored : [])
        .filter((e) => Array.isArray(e) && e[2] === true && !seen.has(JSON.stringify([e[0], e[1]])));
      toStore = toStore.concat(own);
      keptCustom += own.length;
    }

    localStorage.setItem(storageKey, JSON.stringify(toStore));
  });

  const now = new Date();
  localStorage.setItem(DATA_UPDATED_KEY, now.toISOString());

  const updatedLabels = Object.keys(pendingData).map((key) => SCHEMA[key].label);
  const count = updatedLabels.length;

  // Settle the button so it's obvious the action already happened — no
  // more pulsing, and the label itself confirms success.
  applyBtn.disabled = true;
  applyBtn.classList.remove('ready');
  applyBtn.innerHTML = '✓&nbsp;&nbsp;Applied';

  applyMessage.innerHTML = `
    <div class="confirm-banner">
      <div class="icon">✓</div>
      <div>
        <div class="title">Update applied — ${count} list${count === 1 ? '' : 's'} saved</div>
        <div class="detail">${escapeHtml(updatedLabels.join(', '))}${
          keptCustom > 0
            ? `<br>Kept ${keptCustom} of your own entr${keptCustom === 1 ? 'y' : 'ies'}.`
            : ''
        }<br>Close this tab and reopen the Logger popup to see the changes.</div>
      </div>
    </div>`;
  applyMessage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  showLastUpdated();
  pendingData = null;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// [title, text, library, folder] → { title, text, library?, folder? }.
// A folder without a library is dropped, like a Formulas sub-category.
function libraryEntryFromTuple([title, text, library, folder]) {
  const entry = { title: String(title || ''), text: String(text || '') };
  const lib = String(library || '').trim();
  const fol = String(folder || '').trim();
  if (lib) entry.library = lib;
  if (lib && fol) entry.folder = fol;
  return entry;
}
