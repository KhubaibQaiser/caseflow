import { useDraggable } from '@dnd-kit/react';
import { memo } from 'react';

import { DragHandle } from './drag-handle';
import { PipelineCard } from './pipeline-card';
import type { PipelineCardProps } from './pipeline-card';
import { dragId } from './use-board-drag';
import type { CardData } from './use-board-drag';

/** A pipeline card registered with dnd-kit: the whole card drags by pointer, its Drag button by keyboard (ADR-0014). */
export const DragCard = memo(function DragCard(props: PipelineCardProps) {
  const { ref, handleRef, isDragSource } = useDraggable<CardData>({
    id: dragId(props.row),
    data: { row: props.row },
  });
  return (
    <PipelineCard
      {...props}
      cardRef={ref}
      dragging={isDragSource}
      dragHandle={
        <DragHandle name={props.row.fullName} handleRef={handleRef} />
      }
    />
  );
});
