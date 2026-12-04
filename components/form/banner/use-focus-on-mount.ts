import { useEffect, useRef } from 'react';

/** A ref for an element that takes focus as soon as it mounts. */
export function useFocusOnMount() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return ref;
}
