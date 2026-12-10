import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, Bell, CheckCircle2 } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { db } from '@/db';
import { formatTanggalHariIni, getAvatarInitial } from '@/lib/format';

export interface TopHeaderProps {
  userName?: string;
  dateLabel?: string;
}

export function TopHeader({ userName, dateLabel }: TopHeaderProps) {
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const products = useLiveQuery(() => db.products.toArray(), [], []);
  const [notifOpen, setNotifOpen] = useState(false);

  const displayName =
    (userName ?? settings?.greetingName)?.trim() || 'Pengguna';
  const avatarUrl = settings?.avatarUrl;
  const initial = getAvatarInitial(displayName);
  const displayDate = dateLabel ?? formatTanggalHariIni();

  const lowStockItems = useMemo(
    () =>
      products.filter(
        (p) =>
          p.type === 'sembako' &&
          p.stock !== null &&
          p.stock <= p.minStockAlert,
      ),
    [products],
  );

  const hasUnread = lowStockItems.length > 0;

  return (
    <>
      <header className="shrink-0 z-20 bg-surface-container-lowest border-b border-outline-variant px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-md min-w-0">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={displayName}
              className="w-11 h-11 rounded-full object-cover border border-outline-variant/60 shrink-0"
            />
          ) : (
            <div
              aria-hidden="true"
              className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-headline-md shrink-0 select-none"
            >
              {initial}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-title text-title-lg text-on-surface leading-tight truncate">
              Halo, {displayName}
            </h1>
            <p className="font-label text-label-md text-on-surface-variant truncate">
              {displayDate}
            </p>
          </div>
        </div>

        <button
          type="button"
          aria-label="Notifikasi"
          onClick={() => setNotifOpen(true)}
          className="relative w-12 h-12 rounded-full bg-surface-container text-on-surface hover:bg-surface-container-high active:scale-95 transition-transform duration-state-change ease-state-change inline-flex items-center justify-center shrink-0"
        >
          <Bell className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          {hasUnread && (
            <span
              className="absolute top-3 right-3 w-2 h-2 rounded-full bg-primary"
              aria-hidden="true"
            />
          )}
        </button>
      </header>

      <BottomSheet
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="Notifikasi Warung"
      >
        {lowStockItems.length === 0 ? (
          <div className="bg-income-container rounded-md p-gutter-md flex items-center gap-gutter-sm text-on-income-container">
            <CheckCircle2 className="w-5 h-5 shrink-0" strokeWidth={2} aria-hidden="true" />
            <p className="font-body text-body-md">
              Semua stok sembako di warung dalam kondisi aman.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-gutter-sm">
            {lowStockItems.map((item) => {
              const isOut = (item.stock ?? 0) <= 0;
              return (
                <li
                  key={item.id}
                  className={[
                    'rounded-md p-gutter-md flex items-center justify-between gap-gutter-md',
                    isOut
                      ? 'bg-expense-container text-on-expense-container'
                      : 'bg-warning-container text-on-warning-container',
                  ].join(' ')}
                >
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <AlertTriangle
                      className="w-4 h-4 shrink-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span className="font-title text-title-md truncate">
                      {item.name}
                    </span>
                  </div>
                  <span className="font-label text-label-md shrink-0 tabular-nums">
                    {isOut ? 'Habis' : `Sisa ${item.stock}`}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </BottomSheet>
    </>
  );
}
