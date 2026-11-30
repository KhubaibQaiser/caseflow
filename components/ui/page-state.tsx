import type { ReactNode } from 'react';

/** Centres a state that is the whole page. */
export function PageState({
  as: Tag = 'div',
  children,
}: {
  as?: 'div' | 'main';
  children: ReactNode;
}) {
  return (
    <Tag className="flex flex-1 flex-col items-center justify-center px-4 py-10">
      {children}
    </Tag>
  );
}
