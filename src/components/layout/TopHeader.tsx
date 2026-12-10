import { Bell } from 'lucide-react';
import { formatTanggalHariIni, getAvatarInitial } from '@/lib/format';

export interface TopHeaderProps {
  userName?: string;
  dateLabel?: string;
  hasUnreadNotification?: boolean;
  onNotificationClick?: () => void;
}

export function TopHeader({
  userName = 'Ibu Siti',
  dateLabel,
  hasUnreadNotification = true,
  onNotificationClick,
}: TopHeaderProps) {
  const initial = getAvatarInitial(userName);
  const displayDate = dateLabel ?? formatTanggalHariIni();

  return (
    <header className="shrink-0 z-20 bg-surface-container-lowest border-b border-outline-variant px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
      <div className="flex items-center gap-gutter-md min-w-0">
        <div
          aria-hidden="true"
          className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-headline-md shrink-0 select-none"
        >
          {initial}
        </div>
        <div className="min-w-0">
          <h1 className="font-title text-title-lg text-on-surface leading-tight truncate">
            Halo, {userName}
          </h1>
          <p className="font-label text-label-md text-on-surface-variant truncate">
            {displayDate}
          </p>
        </div>
      </div>

      <button
        type="button"
        aria-label="Notifikasi"
        onClick={onNotificationClick}
        className="relative w-12 h-12 rounded-full bg-surface-container text-on-surface hover:bg-surface-container-high active:scale-95 transition-transform duration-state-change ease-state-change inline-flex items-center justify-center shrink-0"
      >
        <Bell className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
        {hasUnreadNotification && (
          <span
            className="absolute top-3 right-3 w-2 h-2 rounded-full bg-primary"
            aria-hidden="true"
          />
        )}
      </button>
    </header>
  );
}
