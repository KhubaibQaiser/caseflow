import { useState } from 'react';
import ChevronDown from 'lucide-react/icons/chevron-down';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { DropdownMenuContent } from '@/components/ui/dropdown-menu/dropdown-menu-content';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu/dropdown-menu-item';
import { DropdownMenuLabel } from '@/components/ui/dropdown-menu/dropdown-menu-label';
import { StatusPill } from '@/components/ui/pill/status-pill';
import { toast } from '@/components/ui/toaster';
import { STATUSES, STATUS_LABEL, type Status } from '@/lib/contracts/enums';

export function MoveMenu() {
  const [status, setStatus] = useState<Status>('lead');
  const move = (next: Status) => {
    setStatus(next);
    toast.success(`Marisol Ortega moved to ${STATUS_LABEL[next]}.`);
  };
  return (
    <div className="flex items-center gap-2">
      <StatusPill status={status} />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm">
            Move to…
            <ChevronDown aria-hidden className="size-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>Move Marisol to</DropdownMenuLabel>
          {STATUSES.filter((s) => s !== status).map((s) => (
            <DropdownMenuItem key={s} onSelect={() => move(s)}>
              <StatusPill status={s} />
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
