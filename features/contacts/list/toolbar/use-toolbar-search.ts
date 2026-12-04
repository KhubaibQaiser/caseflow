'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, KeyboardEvent } from 'react';

import { useListQuery } from '@/hooks/use-list-query';

/** The search box: local text, one debounced write to the URL, and a way to mirror the URL back in. */
export function useToolbarSearch() {
  const [query, setQuery] = useListQuery();
  // The box is local; the URL gets one write, 250ms after the last key. nuqs's own debounce times each key
  // separately, so q and the page reset could land apart (an extra server render with a stale page).
  const [text, setText] = useState(query.q ?? '');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const searchBox = useRef<HTMLInputElement>(null);
  // What this box last wrote (or started from): a q that differs came from outside the box.
  const lastSent = useRef(query.q ?? '');
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if ((query.q ?? '') === lastSent.current) return; // our own write echoing back
    // Chip, Clear filters, back/forward: drop any keystroke still waiting and show the URL's q.
    clearTimeout(timer.current);
    lastSent.current = query.q ?? '';
    setText(query.q ?? '');
  }, [query.q]);
  const commit = (q: string) => {
    clearTimeout(timer.current);
    // Whitespace alone never takes: the box mirrors the URL, so it empties.
    if (!q.trim()) setText('');
    lastSent.current = q.trim() ? q : '';
    setQuery({ q: q.trim() ? q : null, page: null }, { history: 'replace' });
  };
  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => commit(next), 250);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Escape' || !text) return;
    e.preventDefault();
    setText('');
    commit('');
  };
  const clear = () => {
    setText('');
    commit('');
    searchBox.current?.focus();
  };
  return { query, text, searchBox, onChange, onKeyDown, clear };
}
