import { useState } from 'react';
import ListFilter from 'lucide-react/icons/list-filter';

import { Button } from '@/components/ui/button';

export function FiltersButton({ initialOpen }: { initialOpen: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  return (
    <Button
      variant="ghost"
      aria-expanded={open}
      onClick={() => setOpen((o) => !o)}
    >
      <ListFilter aria-hidden className="size-4" />
      Filters
      <span className="tnum bg-accent text-on-accent rounded-pill min-w-4.5 px-1.5 text-center text-xs leading-4.5 forced-colors:forced-color-adjust-auto">
        2
      </span>
      <span className="sr-only"> active</span>
    </Button>
  );
}
