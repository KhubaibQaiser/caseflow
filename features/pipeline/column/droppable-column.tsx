import { useDragOperation, useDroppable } from '@dnd-kit/react';

import { Column } from './column';
import type { ColumnProps } from './column';
import type { CardData } from '../board-drag/use-board-drag';

/** A column a card can drop on. It lights up only for a card from another column. */
export function DroppableColumn(props: ColumnProps) {
  const { ref, isDropTarget } = useDroppable({ id: props.status });
  const { source } = useDragOperation<CardData>();
  return (
    <Column
      {...props}
      sectionRef={ref}
      dropTarget={isDropTarget && source?.data.row.status !== props.status}
    />
  );
}
