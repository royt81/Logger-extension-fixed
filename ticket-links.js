/**
 * Ticket Links — turn a pasted list of ticket numbers into an Excel table of
 * clickable links to https://rabot.enneo.ai/ticket/<number>.
 *
 * Opened as an extension page from the Tools sidebar. Uses SheetJS
 * (xlsx.full.min.js, already bundled) for the Excel export.
 */

const DEFAULT_BASE_URL = 'https://rabot.enneo.ai/ticket/';
const BASE_URL_KEY = 'logger_ticket_base_url';

// Configurable via the "Ticket base URL" field below, or pushed remotely
// through Update Info (see update-info.js SCHEMA.ticketBaseUrl).
let BASE_URL = localStorage.getItem(BASE_URL_KEY) || DEFAULT_BASE_URL;

const numbersEl = document.getElementById('numbers');
const countBadge = document.getElementById('countBadge');
const exportBtn = document.getElementById('exportBtn');
const clearBtn = document.getElementById('clearBtn');
const previewBody = document.querySelector('#previewTable tbody');
const baseUrlInput = document.getElementById('baseUrlInput');

document.getElementById('baseUrlLabel').textContent = BASE_URL;
baseUrlInput.value = BASE_URL;
baseUrlInput.addEventListener('change', () => {
  const value = baseUrlInput.value.trim();
  BASE_URL = value || DEFAULT_BASE_URL;
  baseUrlInput.value = BASE_URL;
  localStorage.setItem(BASE_URL_KEY, BASE_URL);
  document.getElementById('baseUrlLabel').textContent = BASE_URL;
  refresh();
});

// Current parsed ticket numbers (strings), de-duplicated, order preserved.
let tickets = [];

// Ticket numbers the user has checked off as done. Kept so the state
// survives re-renders while editing the list.
const doneTickets = new Set();

// Pull every run of digits out of the pasted text, drop duplicates.
function parseNumbers(text) {
  const matches = text.match(/\d+/g) || [];
  const seen = new Set();
  const out = [];
  for (const n of matches) {
    if (!seen.has(n)) { seen.add(n); out.push(n); }
  }
  return out;
}

function refresh() {
  tickets = parseNumbers(numbersEl.value);

  countBadge.textContent = tickets.length + (tickets.length === 1 ? ' ticket' : ' tickets');
  exportBtn.disabled = tickets.length === 0;

  previewBody.innerHTML = '';
  if (tickets.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.className = 'empty';
    td.textContent = 'Paste some ticket numbers above to see them here.';
    tr.appendChild(td);
    previewBody.appendChild(tr);
    return;
  }

  tickets.forEach((num, i) => {
    const tr = document.createElement('tr');

    const idx = document.createElement('td');
    idx.className = 'idx';
    idx.textContent = i + 1;

    const cell = document.createElement('td');
    const a = document.createElement('a');
    a.href = BASE_URL + num;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = num;
    if (doneTickets.has(num)) a.classList.add('done');
    cell.appendChild(a);

    const checkCell = document.createElement('td');
    checkCell.className = 'check';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.className = 'done-check';
    box.title = 'Mark done';
    box.checked = doneTickets.has(num);
    box.addEventListener('change', () => {
      if (box.checked) { doneTickets.add(num); a.classList.add('done'); }
      else { doneTickets.delete(num); a.classList.remove('done'); }
    });
    checkCell.appendChild(box);

    tr.appendChild(checkCell);
    tr.appendChild(idx);
    tr.appendChild(cell);
    previewBody.appendChild(tr);
  });
}

function exportToExcel() {
  if (tickets.length === 0) return;

  // One column: the ticket number, each cell hyperlinked to its ticket URL.
  const wb = XLSX.utils.book_new();
  const data = [['Ticket'], ...tickets.map(n => [Number(n)])];
  const ws = XLSX.utils.aoa_to_sheet(data);

  // Attach hyperlinks. Row 0 is the header, so tickets start at row 1.
  tickets.forEach((num, i) => {
    const ref = XLSX.utils.encode_cell({ r: i + 1, c: 0 });
    const cell = ws[ref];
    if (cell) {
      cell.l = { Target: BASE_URL + num, Tooltip: 'Open ticket ' + num };
    }
  });

  ws['!cols'] = [{ wch: 16 }];
  XLSX.utils.book_append_sheet(wb, ws, 'Tickets');

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, 'ticket-links_' + stamp + '.xlsx');
}

numbersEl.addEventListener('input', refresh);
clearBtn.addEventListener('click', () => { numbersEl.value = ''; refresh(); numbersEl.focus(); });
exportBtn.addEventListener('click', exportToExcel);

refresh();
