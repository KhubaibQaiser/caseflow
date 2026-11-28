import { createContext } from 'react';

/** True where cards drag: a board 768px or wider, for a user who may move contacts (ADR-0014). */
export const DragEnabled = createContext(false);
