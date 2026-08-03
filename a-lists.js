/**
 * Logger Helper — static data
 *
 * Edit the arrays in this file to add or change entries shown in the popup.
 * All shapes are documented next to each list. Strings can include line
 * breaks; the click handlers in index.js copy them to the clipboard verbatim.
 */

// =====================================================================
// Optional tag inserted into the copied log line, e.g. "RC" for
// "DD.MM.YYYY_RC_INITIALS: <fullMessage>". Leave as '' to copy just
// "DD.MM.YYYY_INITIALS: <fullMessage>" (no tag, no extra underscore).
// =====================================================================
const logCode = '';

// =====================================================================
// Logger entries shown in the main list.
// Shape: [shortLabel, fullMessage]
//   shortLabel  — what the user sees in the row
//   fullMessage — what gets copied as `DD.MM.YYYY_INITIALS: <fullMessage>`
//                 (or `DD.MM.YYYY_<logCode>_INITIALS: <fullMessage>` if
//                 logCode above is set)
// =====================================================================
const logEntries = [
];

// =====================================================================
// Top shortcut links shown in the main "shortcuts" panel.
// Shape: [url, label]
// =====================================================================
const linkList = [
];

// =====================================================================
// Whitelabel partners shown in the Whitelabel sidebar.
// Shape: [url, label]
// =====================================================================
const whitelabelLinks = [
];

// =====================================================================
// Handbook links shown in the Handbook sidebar.
// Shape: [url, label]
//   url starts with "http"  → open in a new tab
//   relative path           → opened as an extension page in a new tab
//
// In-app tools (MP Calculator, IBAN Validator, Compare text, ABC, Update
// Info) live in the Tools sidebar — see index.js → toggleToolsSidebar().
// External tools (Balance CSV, Billing PDF Reader, Ticket Links) are hosted
// on GitHub Pages and added as custom tools (Tools sidebar edit mode or the
// customTools key in Update Info).
// =====================================================================
const handbookLinks = [
];

// =====================================================================
// Forms / formulas shown in the Formulas sidebar.
// Shape: [url, label] or [url, label, category] or
//        [url, label, category, subcategory]
//
// The optional third element groups entries into a category folder. The
// optional fourth further groups them into a sub-category folder inside
// that category — a sub-category with no category is dropped rather than
// filed somewhere unreachable. The sidebar lists each category as a folder
// you click into, and each sub-category as a folder inside that; entries
// with no category stay at the top level, below the folders, and the same
// goes for entries with a category but no sub-category. Categories and
// sub-categories are created just by naming one — there is no separate list
// to maintain. Spelling matters: "Invoice" and "invoices" become two
// different folders.
//
//   ['https://…/wl-form',   'Onboarding form', 'Whitelabel'],
//   ['https://…/wl-cancel', 'Cancellation',     'Whitelabel', 'Offboarding'],
//   ['https://…/credit',    'Credit note',      'Invoice'],
//   ['https://…/misc',      'Loose link'],      // stays at top level
// =====================================================================
const formulasLinks = [
];

// =====================================================================
// German phonetic alphabet (DIN 5009).
// Shape: [letter, phoneticWord]
// =====================================================================
const phoneticAlphabet = [
  ['A',   'Anton'],
  ['Ä',   'Ärger'],
  ['B',   'Berta'],
  ['C',   'Cäsar'],
  ['Ch',  'Charlotte'],
  ['D',   'Dora'],
  ['E',   'Emil'],
  ['F',   'Friedrich'],
  ['G',   'Gustav'],
  ['H',   'Heinrich'],
  ['I',   'Ida'],
  ['J',   'Julius'],
  ['K',   'Kaufmann'],
  ['L',   'Ludwig'],
  ['M',   'Martha'],
  ['N',   'Nordpol'],
  ['O',   'Otto'],
  ['Ö',   'Ökonom'],
  ['P',   'Paula'],
  ['Q',   'Quelle'],
  ['R',   'Richard'],
  ['S',   'Samuel'],
  ['Sch', 'Schule'],
  ['T',   'Theodor'],
  ['U',   'Ulrich'],
  ['Ü',   'Übermut'],
  ['V',   'Viktor'],
  ['W',   'Wilhelm'],
  ['X',   'Xanthippe'],
  ['Y',   'Ypsilon'],
  ['Z',   'Zacharias'],
];

// =====================================================================
// Copy/Paste menu items.
// Shape: [labelShown, textCopied]
// =====================================================================
const copyPasteMenu = [
];
