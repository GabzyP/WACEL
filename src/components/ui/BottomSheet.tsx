import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-40 bg-on-surface/40 flex items-end justify-center"
    >
      <div className="w-full max-w-[430px] max-h-[88dvh] overflow-y-auto bg-surface-container-lowest rounded-t-xl p-gutter-xl pb-[calc(20px+env(safe-area-inset-bottom))] flex flex-col gap-gutter-md shadow-xl">
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="min-w-0">
            <h2 className="font-headline text-headline-md text-on-surface leading-snug">
              {title}
            </h2>
            {subtitle && (
              <p className="font-headline text-headline-md text-on-surface-variant tabular-nums mt-gutter-xs">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-12 h-12 rounded-full bg-surface-container text-on-surface hover:bg-surface-container-high active:scale-95 transition-transform duration-state-change ease-state-change inline-flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
