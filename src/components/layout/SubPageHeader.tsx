import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export interface SubPageHeaderProps {
  title: string;
  backTo?: string;
  rightAction?: ReactNode;
}

export function SubPageHeader({
  title,
  backTo = '/lainnya',
  rightAction,
}: SubPageHeaderProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    const historyIdx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (historyIdx > 0) {
      navigate(-1);
    } else {
      navigate(backTo);
    }
  };

  return (
    <header className="shrink-0 z-20 bg-surface-container-lowest border-b border-outline-variant px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
      <div className="flex items-center gap-gutter-sm min-w-0">
        <button
          type="button"
          onClick={handleBack}
          aria-label="Kembali"
          className="w-11 h-11 rounded-full bg-surface-container text-on-surface hover:bg-surface-container-high active:scale-95 transition-transform duration-state-change ease-state-change inline-flex items-center justify-center shrink-0"
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
        </button>
        <h1 className="font-headline text-headline-md text-on-surface truncate">
          {title}
        </h1>
      </div>

      {rightAction && <div className="shrink-0">{rightAction}</div>}
    </header>
  );
}
