/**
 * merge-custom.js — keeps the user's own entries alive across Update Info.
 *
 * Loaded by both popup.html (inline Update Info form) and update-info.html
 * (standalone page) so the two apply paths behave identically.
 *
 * The problem this solves: applying an Update Info JSON used to replace a
 * whole list in localStorage, which silently deleted anything the user had
 * added themselves via the "+" buttons (Formulas, Quick copy, Top shortcuts,
 * Whitelabel, Handbook, Custom tools). "My notes" was never affected because
 * logger_notes isn't part of the update schema.
 *
 * The rule now:
 *   final list = [ everything from the shared JSON ] + [ the user's own items ]
 *
 * A user's own item is one carrying `custom: true`, which index.js stamps on
 * every entry created through an add-form. Items from the shared JSON never
 * carry the flag, so an admin edit to a shared entry still wins — only the
 * user's own additions are protected.
 *
 * Raw-tuple lists (logEntries, phoneticAlphabet) are not merged: they have no
 * add-form in the UI, so there is nothing of the user's to preserve.
 */

(function (global) {
  'use strict';

  // Marks that the one-time rescue of pre-flag additions has already run for a
  // given list, so it can't fire twice and resurrect entries an admin removed
  // on purpose. Kept per-list: applying a JSON that only covers Formulas must
  // not spend the rescue that Quick copy still needs.
  var MIGRATION_PREFIX = 'logger_custom_migrated::';

  // Identity of an item, used both to dedupe the user's items against the
  // shared list and to work out which stored items are unrecognised.
  // nameUrl lists key on the URL; label/text lists key on the label.
  function identity(item, mode) {
    if (!item || typeof item !== 'object') return '';
    if (mode === 'labelText') {
      return String(item.label == null ? '' : item.label).trim().toLowerCase();
    }
    return String(item.url == null ? '' : item.url)
      .trim()
      .toLowerCase()
      .replace(/\/+$/, '');
  }

  function identitySet(items, mode) {
    var set = Object.create(null);
    (items || []).forEach(function (item) {
      var id = identity(item, mode);
      if (id) set[id] = true;
    });
    return set;
  }

  function migrationDone(storageKey) {
    return localStorage.getItem(MIGRATION_PREFIX + storageKey) === '1';
  }

  function markMigrationDone(storageKey) {
    localStorage.setItem(MIGRATION_PREFIX + storageKey, '1');
  }

  /**
   * Work out which of the currently stored items belong to the user.
   *
   * Normally that's just the flagged ones. But entries added before this
   * version shipped carry no flag, so the first time an update is applied we
   * fall back to a diff: any stored item the shared JSON doesn't know about,
   * and that isn't one of the extension's built-in defaults from a-lists.js,
   * must have been added by the user. `defaults` may be undefined, in which
   * case nothing is excluded on that basis.
   */
  function findCustomItems(storageKey, stored, incoming, defaults, mode) {
    var flagged = stored.filter(function (item) {
      return item && item.custom === true;
    });

    // Flagged items exist already, or the rescue has had its one run for this
    // list — either way, trust the flags from here on.
    if (flagged.length > 0 || migrationDone(storageKey)) return flagged;

    var inIncoming = identitySet(incoming, mode);
    var inDefaults = identitySet(defaults, mode);

    return stored.filter(function (item) {
      var id = identity(item, mode);
      if (!id) return false;
      return !inIncoming[id] && !inDefaults[id];
    }).map(function (item) {
      // Stamp the flag so this item is recognised without the diff next time.
      var copy = {};
      for (var k in item) if (Object.prototype.hasOwnProperty.call(item, k)) copy[k] = item[k];
      copy.custom = true;
      return copy;
    });
  }

  /**
   * Merge an incoming shared list with whatever the user added.
   *
   * @param {string} storageKey  localStorage key for this list
   * @param {Array}  incoming    items parsed from the update JSON ({name,url} / {label,text})
   * @param {string} mode        'nameUrl' | 'labelText'
   * @param {Array}  [defaults]  built-in seed list from a-lists.js, same shape as incoming
   * @returns {{items: Array, kept: number}} merged list and how many user items survived
   */
  function mergeWithCustom(storageKey, incoming, mode, defaults) {
    var stored;
    try {
      stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
    } catch (err) {
      stored = [];
    }
    if (!Array.isArray(stored)) stored = [];

    var customItems = findCustomItems(storageKey, stored, incoming, defaults, mode);

    // Shared list wins on collisions: drop a user item whose identity now
    // appears in the shared JSON, so the same link can't show up twice.
    var inIncoming = identitySet(incoming, mode);
    var kept = customItems.filter(function (item) {
      return !inIncoming[identity(item, mode)];
    });

    // This list has now been through the rescue; from here on only the
    // custom flag decides what's the user's.
    markMigrationDone(storageKey);

    return { items: incoming.concat(kept), kept: kept.length };
  }

  global.LoggerMerge = {
    mergeWithCustom: mergeWithCustom,
    MIGRATION_PREFIX: MIGRATION_PREFIX,
  };
})(typeof window !== 'undefined' ? window : this);
