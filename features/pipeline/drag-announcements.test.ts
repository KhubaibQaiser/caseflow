import { expect, it } from 'vitest';

import {
  DRAG_INSTRUCTIONS,
  dragAnnouncer,
  endText,
  overText,
  startText,
} from './drag-announcements';

it('keeps "Picked up" until the card leaves its column, then says where it is', () => {
  const say = dragAnnouncer();
  expect(say.start('Marisol Ortega', 'lead')).toBe(
    'Picked up Marisol Ortega from Lead.',
  );
  // dnd-kit reports the card over its own column the moment it is lifted.
  expect(say.over('Marisol Ortega', 'lead', 'lead')).toBeUndefined();
  expect(say.over('Marisol Ortega', 'lead', 'active')).toBe(
    'Marisol Ortega is over Active.',
  );
  expect(say.over('Marisol Ortega', 'lead', 'lead')).toBe(
    'Marisol Ortega is over Lead.',
  );
  expect(say.over('Marisol Ortega', 'lead', null)).toBe(
    'Marisol Ortega is not over a column.',
  );
  // The next drag starts fresh.
  say.start('Rosa Delgado', 'active');
  expect(say.over('Rosa Delgado', 'active', 'active')).toBeUndefined();
});

it('announcements say where the card is, and leave a completed move to the toast', () => {
  expect(DRAG_INSTRUCTIONS).toBe(
    'Press Space to pick up this contact. Use the Left and Right arrow keys to choose a column, Space to drop, Escape to cancel.',
  );
  expect(startText('Marisol Ortega', 'lead')).toBe(
    'Picked up Marisol Ortega from Lead.',
  );
  expect(overText('Marisol Ortega', 'active')).toBe(
    'Marisol Ortega is over Active.',
  );
  expect(overText('Marisol Ortega', null)).toBe(
    'Marisol Ortega is not over a column.',
  );
  expect(endText('Marisol Ortega', 'lead', 'active', true)).toBe(
    'Marisol Ortega was not moved.',
  );
  expect(endText('Marisol Ortega', 'lead', 'lead', false)).toBe(
    'Marisol Ortega stays in Lead.',
  );
  expect(endText('Marisol Ortega', 'lead', null, false)).toBe(
    'Marisol Ortega stays in Lead.',
  );
  expect(endText('Marisol Ortega', 'lead', 'active', false)).toBeUndefined();
});
