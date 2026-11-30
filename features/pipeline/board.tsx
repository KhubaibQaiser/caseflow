'use client';

import { ListTransition } from '../contacts/url-state';
import { BoardResults } from './board-results';
import type { BoardProps } from './board-props';

export function Board(props: BoardProps) {
  return (
    <ListTransition>
      <BoardResults {...props} />
    </ListTransition>
  );
}
