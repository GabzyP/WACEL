import { CheckCircle2 } from 'lucide-react';

export interface ToastNoticeProps {
  message: string | null;
}

export function ToastNotice({ message }: ToastNoticeProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-[84px] left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[398px] z-50 pointer-events-none animate-sheet-in"
    >
      <div className="bg-on-surface text-surface-container-lowest rounded-md px-gutter-lg py-gutter-md shadow-lg flex items-center gap-gutter-sm">
        <CheckCircle2
          className="w-5 h-5 text-income-container shrink-0"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span className="font-label text-label-lg leading-snug">{message}</span>
      </div>
    </div>
  );
}
