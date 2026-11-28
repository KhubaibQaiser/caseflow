import { useDraggable } from '@dnd-kit/react';
import { use } from 'react';

import { DragEnabled } from './drag-enabled';
import { DragHandle } from './drag-handle';
import { PipelineCard } from './pipeline-card';
import type { PipelineCardProps } from './pipeline-card';
import type { CardData } from './use-board-drag';

/** A pipeline card that drags wherever the board allows it: the whole card by pointer, its Drag button by keyboard (ADR-0014). */
export function DraggableCard(props: PipelineCardProps) {
  const enabled = use(DragEnabled);
  const { ref, handleRef, isDragSource } = useDraggable<CardData>({
    id: props.row.id,
    data: { row: props.row },
    disabled: !enabled,
  });
  return (
    <PipelineCard
      {...props}
      cardRef={ref}
      dragging={isDragSource}
      dragHandle={
        enabled ? (
          <DragHandle name={props.row.fullName} handleRef={handleRef} />
        ) : null
      }
    />
  );
}
