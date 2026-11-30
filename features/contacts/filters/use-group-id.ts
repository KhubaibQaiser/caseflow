'use client';

import { useState } from 'react';

let groupSeq = 0;

/** A stable id for one group's heading, so the group can be labelled by it. */
export function useGroupId() {
  const [id] = useState(() => `filters-group-${++groupSeq}`);
  return id;
}
