import { createContext, useContext, useEffect, useState } from 'react';
import { readSaved } from '../utils/learningProgress.js';

export function owner() {
  return (localStorage.getItem('token') && readSaved('user', {})?.id) || 'guest';
}
export const draftKey = (slug, language) => 'draft:' + owner() + ':' + slug + ':' + language;
export const Notebook = createContext(null);
const prefix = () => 'notebook:' + owner() + ':';
const maxAge = 30 * 86400000;
export function clearNotebook() {
  for (const k of Object.keys(localStorage)) if (k.startsWith(prefix())) localStorage.removeItem(k);
}
export function notebookKey(slug, language, code) {
  let hash = 2166136261;
  for (let i = 0; i < code.length; i++) hash = Math.imul(hash ^ code.charCodeAt(i), 16777619);
  return prefix() + slug + ':' + language + ':' + code.length + '-' + (hash >>> 0);
}
export function useNote(key, initial, reset = false) {
  const book = useContext(Notebook);
  const slot = book && !key.startsWith('notebook:') ? book.key + ':' + key : key;
  const enabled =
    slot.startsWith(prefix()) &&
    !slot.startsWith('notebook:guest:') &&
    localStorage.getItem('pause:' + owner()) !== '1';
  const [record, setRecord] = useState(() => ({ slot, value: restore() }));
  function restore() {
    const saved = enabled && !reset && readSaved(slot, null);
    if (saved && saved.at > Date.now() - maxAge) return saved.value;
    return typeof initial === 'function' ? initial() : initial;
  }
  if (record.slot !== slot) setRecord({ slot, value: restore() });
  useEffect(() => {
    if (!enabled || slot !== record.slot || !slot.startsWith(prefix())) return;
    try {
      if (!localStorage.getItem(slot)) {
        const entries = Object.keys(localStorage)
          .filter((k) => k.startsWith(prefix()))
          .map((k) => [k, readSaved(k, null)?.at || 0])
          .sort((a, b) => b[1] - a[1]);
        entries.forEach(([k, at], i) => {
          if (i >= 99 || at < Date.now() - maxAge) localStorage.removeItem(k);
        });
      }
      localStorage.setItem(slot, JSON.stringify({ at: Date.now(), value: record.value }));
    } catch {
      book?.onFull?.();
    }
  }, [record, slot, enabled]);
  return [
    record.value,
    (next) => setRecord((prev) => ({ slot, value: typeof next === 'function' ? next(prev.value) : next })),
  ];
}
export const sharedNote = (slug, name) => prefix() + slug + ':' + name;
