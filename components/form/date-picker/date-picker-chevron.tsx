import type { ChevronProps } from 'react-day-picker';
import ChevronDown from 'lucide-react/icons/chevron-down';
import ChevronLeft from 'lucide-react/icons/chevron-left';
import ChevronRight from 'lucide-react/icons/chevron-right';

export function DatePickerChevron({ orientation }: ChevronProps) {
  const Icon =
    orientation === 'left'
      ? ChevronLeft
      : orientation === 'down'
        ? ChevronDown
        : ChevronRight;
  return <Icon aria-hidden className="size-4" />;
}
