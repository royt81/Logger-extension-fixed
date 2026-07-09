// Runs inside billing-report.html, a real static page bundled with the
// extension (opened from billing-pdf-reader.js's downloadMonthlyPdf()).
// Reads the report data out of chrome.storage.session (stashed there by the
// opener right before this page was opened), fills in the page, and — when
// the "Download PDF" button is clicked — builds a real PDF file with jsPDF +
// jspdf-autotable and saves it directly. No browser print dialog involved.
(function () {
  const STORAGE_KEY = 'billingReportData';

  function el(tag, props) {
    const e = document.createElement(tag);
    if (props) Object.assign(e, props);
    return e;
  }

  function renderPage(data) {
    document.title = data.filename || 'Billing Report';
    document.getElementById('reportTitle').textContent = data.title || '';
    document.getElementById('reportDetail').textContent = data.detailLine || '';

    const printBtn = document.getElementById('printBtn');
    if (data.downloadPdfLabel) printBtn.textContent = data.downloadPdfLabel;

    const kpisEl = document.getElementById('reportKpis');
    kpisEl.innerHTML = '';
    (data.kpis || []).forEach((k) => {
      const kpi = el('div', { className: 'kpi' });
      kpi.appendChild(el('div', { className: 'label', textContent: k.label }));
      kpi.appendChild(el('div', { className: 'value', textContent: k.value }));
      kpisEl.appendChild(kpi);
    });

    const theadEl = document.getElementById('reportThead');
    const headRow = el('tr');
    (data.tableHead || []).forEach((label, i) => {
      headRow.appendChild(el('th', { className: i === 0 ? '' : 'num', textContent: label }));
    });
    theadEl.innerHTML = '';
    theadEl.appendChild(headRow);

    const tbodyEl = document.getElementById('reportTbody');
    tbodyEl.innerHTML = '';
    (data.tableRows || []).forEach((row) => {
      const tr = el('tr');
      row.forEach((val, i) => {
        tr.appendChild(el('td', { className: i === 0 ? '' : 'num', textContent: val }));
      });
      tbodyEl.appendChild(tr);
    });

    const tfootEl = document.getElementById('reportTfoot');
    const footRow = el('tr');
    (data.tableFoot || []).forEach((val, i) => {
      footRow.appendChild(el('td', { className: i === 0 ? '' : 'num', textContent: val }));
    });
    tfootEl.innerHTML = '';
    tfootEl.appendChild(footRow);
  }

  function buildPdf(data) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      alert('PDF library failed to load. Please close this tab and try again.');
      return;
    }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(15);
    doc.setTextColor(20, 60, 46);
    doc.text(data.title, 14, 18);

    doc.setFontSize(9.5);
    doc.setTextColor(90, 90, 90);
    doc.text(data.detailLine, 14, 26);

    let y = 36;
    doc.setFontSize(8.5);
    doc.setTextColor(20, 60, 46);
    const kpiText = data.kpis.map((k) => k.label + ': ' + k.value).join('    ');
    doc.text(kpiText, 14, y, { maxWidth: 182 });
    y += 10;

    doc.autoTable({
      startY: y,
      head: [data.tableHead],
      body: data.tableRows,
      foot: [data.tableFoot],
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: { fillColor: [0, 133, 90], textColor: 255 },
      footStyles: { fillColor: [234, 251, 243], textColor: [0, 133, 90], fontStyle: 'bold' },
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } },
      // columnStyles' halign is not honored for the "foot" section in this
      // jsPDF-AutoTable build, so the TOTAL row silently falls back to
      // left-aligned text while the body stays right-aligned — the totals
      // end up several columns to the left of where they should sit.
      // Forcing halign per-cell here (didParseCell fires for every section,
      // including foot) fixes the misalignment.
      didParseCell: (hookData) => {
        if (hookData.section === 'foot' && hookData.column.index >= 1) {
          hookData.cell.styles.halign = 'right';
        }
      },
    });

    doc.save(data.filename + '.pdf');
  }

  chrome.storage.session.get(STORAGE_KEY, (result) => {
    const data = result && result[STORAGE_KEY];
    if (!data) {
      document.body.textContent = 'No report data found. Please close this tab and generate the report again.';
      return;
    }
    renderPage(data);
    document.getElementById('printBtn').addEventListener('click', () => buildPdf(data));
  });
})();
