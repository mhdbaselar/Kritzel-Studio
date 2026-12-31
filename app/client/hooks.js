import { useCallback, useSyncExternalStore } from 'react';
import { store } from './session.js';
import { translate } from './translations/index.js';

// Subscribe to one field so a clock tick only updates the timer.
export function useField(key) {
  return useSyncExternalStore(store.subscribe, () => store.get()[key]);
}
export function useText() {
  const language = useField('language');
  return useCallback((key, values) => translate(language, key, values), [language]);
}
export function useBusy() {
  const status = useField('connection');
  const pending = useField('pending');
  return status !== 'connected' || Boolean(pending);
}
