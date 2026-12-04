import CircleAlert from 'lucide-react/icons/circle-alert';
import Info from 'lucide-react/icons/info';

export function LoginBanner({
  tone,
  children,
}: {
  tone: 'error' | 'info';
  children: string;
}) {
  const Icon = tone === 'error' ? CircleAlert : Info;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-ctl text-13 flex items-start gap-2 px-3 py-2.5 ${
        tone === 'error'
          ? 'bg-overdue-bg text-overdue'
          : 'bg-accent-soft text-accent'
      }`}
    >
      <Icon aria-hidden className="mt-px size-4 shrink-0" />
      <p className="m-0">{children}</p>
    </div>
  );
}
