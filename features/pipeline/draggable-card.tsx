import { use } from 'react';

import { DragCard } from './drag-card';
import { DragEnabled } from './drag-enabled';
import { PipelineCard } from './pipeline-card';
import type { PipelineCardProps } from './pipeline-card';

/**
 * A pipeline card that drags wherever the board allows it (ADR-0014). Elsewhere it is the plain card and
 * dnd-kit never hears of it: its Accessibility plugin writes role="button", tabindex and aria-disabled onto
 * every card it knows, even a disabled one, which would stop a Viewer's or a phone's card being a list item.
 */
export function DraggableCard(props: PipelineCardProps) {
  return use(DragEnabled) ? (
    <DragCard {...props} />
  ) : (
    <PipelineCard {...props} />
  );
}
