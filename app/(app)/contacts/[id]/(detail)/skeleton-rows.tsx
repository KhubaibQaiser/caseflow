import { SkeletonLine } from './skeleton-line';

export function SkeletonRows({ widths }: { widths: string[] }) {
  return (
    <div className="flex flex-col gap-2">
      {widths.map((w, i) => (
        <SkeletonLine key={i} bar={w} />
      ))}
    </div>
  );
}
