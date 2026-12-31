import de from './de.json';
import en from './en.json';

/** @typedef {function(string, Object<string, string|number>=): string} Translator */

const dictionaries = { de, en };

/**
 * Formats an interface string with an English and then key fallback.
 * @param {string} language UI language code.
 * @param {string} key Translation key.
 * @param {Object<string, string|number>} [values] Placeholder substitutions.
 * @returns {string} Localized text.
 */
export function translate(language, key, values = {}) {
  const message = (dictionaries[language] || en)[key] ?? en[key] ?? key;
  return message.replace(/\{(\w+)\}/g, (match, slot) => String(values[slot] ?? match));
}

/**
 * @param {string} key Preference key, relative to the application namespace.
 * @param {string} [fallback=""] Default if storage is empty or unavailable.
 * @param {"localStorage"|"sessionStorage"} [storage="localStorage"] Browser storage scope.
 * @returns {string} Stored or fallback value.
 */
export function readPreference(key, fallback = '', storage = 'localStorage') {
  try {
    const preferences = globalThis[storage];
    const current = preferences.getItem(`kritzel.${key}`);
    const legacy = key === 'language' && storage === 'localStorage' ? preferences.getItem('preferredLanguage') : null;
    return current ?? legacy ?? fallback;
  } catch {
    return fallback;
  }
}

/**
 * Stores a preference when browser storage is available.
 * @param {string} key Preference key.
 * @param {string} value Value to persist.
 * @param {"localStorage"|"sessionStorage"} [storage="localStorage"] Browser storage scope.
 */
export function savePreference(key, value, storage = 'localStorage') {
  try {
    globalThis[storage].setItem(`kritzel.${key}`, value);
  } catch {
    // The game still works when browser storage is disabled.
  }
}
