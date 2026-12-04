import type { ReactNode } from 'react';

export function Legend({ children }: { children: ReactNode }) {
  return (
    <legend className="text-13 text-ink px-1 font-semibold">{children}</legend>
  );
}
