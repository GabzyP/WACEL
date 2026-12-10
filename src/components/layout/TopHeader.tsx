import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Cloud,
  CloudOff,
  RefreshCw,
} from 'lucide-react';
import { useSyncStatus } from '@/components/sync/SyncProvider';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { db } from '@/db';
import {
  formatShortDate,
  formatTanggalHariIni,
  formatTimeHHMM,
  getAvatarInitial,
} from '@/lib/format';

export interface TopHeaderProps {
  userName?: string;
  dateLabel?: string;
}

export function TopHeader({ userName, dateLabel }: TopHeaderProps) {
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const products = useLiveQuery(() => db.products.toArray(), [], []);
  const {
    displayStatus,
    isOnline,
    isConfigured,
    pendingCount,
    lastSyncedAt,
    lastError,
    triggerSync,
  } = useSyncStatus();

  const [notifOpen, setNotifOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);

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

  const syncBadge = useMemo(() => {
    switch (displayStatus) {
      case 'syncing':
        return {
          compactLabel: 'Sync...',
          fullLabel: 'Menyinkronkan...',
          pillClass: 'bg-primary-container text-primary',
        };
      case 'offline':
        return {
          compactLabel:
            pendingCount > 0 ? `Offline • ${pendingCount}` : 'Offline',
          fullLabel:
            pendingCount > 0
              ? `Offline • ${pendingCount} menunggu`
              : 'Offline',
          pillClass: 'bg-warning-container text-on-warning-container',
        };
      case 'pending':
        return {
          compactLabel: `${pendingCount} menunggu`,
          fullLabel: `${pendingCount} perubahan menunggu sinkronisasi`,
          pillClass: 'bg-primary-container text-on-primary-container',
        };
      case 'error':
        return {
          compactLabel: 'Gagal sync',
          fullLabel: 'Sinkronisasi tertunda',
          pillClass: 'bg-expense-container text-on-expense-container',
        };
      case 'synced':
      default:
        return {
          compactLabel: 'Tersinkron',
          fullLabel: 'Tersinkron',
          pillClass: 'bg-income-container text-on-income-container',
        };
    }
  }, [displayStatus, pendingCount]);

  const lastSyncedLabel = useMemo(() => {
    if (!lastSyncedAt) return 'Belum pernah tersinkron';
    const d = new Date(lastSyncedAt);
    if (Number.isNaN(d.getTime())) return 'Belum pernah tersinkron';
    return `${formatShortDate(d)}, ${formatTimeHHMM(d.getTime())}`;
  }, [lastSyncedAt]);

  return (
    <>
      <header className="shrink-0 z-20 bg-surface-container-lowest border-b border-outline-variant px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-md min-w-0 flex-1">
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

        <div className="flex items-center gap-gutter-xs shrink-0">
          {(isConfigured || !isOnline || pendingCount > 0) && (
            <button
              type="button"
              onClick={() => setSyncOpen(true)}
              aria-label={`Status sinkronisasi: ${syncBadge.fullLabel}`}
              className={[
                'min-h-[34px] px-2.5 rounded-full font-label text-label-sm inline-flex items-center gap-1.5 active:scale-95 transition-transform duration-state-change shrink-0',
                syncBadge.pillClass,
              ].join(' ')}
            >
              {displayStatus === 'syncing' ? (
                <RefreshCw
                  className="w-3.5 h-3.5 animate-spin shrink-0"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              ) : displayStatus === 'offline' ? (
                <CloudOff
                  className="w-3.5 h-3.5 shrink-0"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              ) : displayStatus === 'error' ? (
                <AlertTriangle
                  className="w-3.5 h-3.5 shrink-0"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              ) : (
                <Cloud
                  className="w-3.5 h-3.5 shrink-0"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              )}
              <span className="tabular-nums">{syncBadge.compactLabel}</span>
            </button>
          )}

          <button
            type="button"
            aria-label="Notifikasi"
            onClick={() => setNotifOpen(true)}
            className="relative w-11 h-11 rounded-full bg-surface-container text-on-surface hover:bg-surface-container-high active:scale-95 transition-transform duration-state-change ease-state-change inline-flex items-center justify-center shrink-0"
          >
            <Bell className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
            {hasUnread && (
              <span
                className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-primary"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </header>

      {/* Bottom Sheet: Status Sinkronisasi */}
      <BottomSheet
        open={syncOpen}
        onClose={() => setSyncOpen(false)}
        title="Status Sinkronisasi"
      >
        <div
          className={[
            'rounded-md p-gutter-md flex items-center justify-between gap-gutter-md',
            syncBadge.pillClass,
          ].join(' ')}
        >
          <div className="flex items-center gap-gutter-sm min-w-0">
            {displayStatus === 'syncing' ? (
              <RefreshCw
                className="w-5 h-5 animate-spin shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : displayStatus === 'offline' ? (
              <CloudOff className="w-5 h-5 shrink-0" strokeWidth={2} aria-hidden="true" />
            ) : displayStatus === 'error' ? (
              <AlertTriangle
                className="w-5 h-5 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : (
              <Cloud className="w-5 h-5 shrink-0" strokeWidth={2} aria-hidden="true" />
            )}
            <span className="font-title text-title-md">
              {syncBadge.fullLabel}
            </span>
          </div>
          {pendingCount > 0 && (
            <span className="font-label text-label-md tabular-nums shrink-0">
              {pendingCount} antrean
            </span>
          )}
        </div>

        <div className="flex flex-col gap-gutter-xs text-on-surface-variant font-body text-body-md">
          <p className="tabular-nums">
            Terakhir sinkron: <strong className="text-on-surface">{lastSyncedLabel}</strong>
          </p>
          <p>
            Semua catatan selalu tersimpan instan di HP Anda dan otomatis
            disinkronkan saat internet tersedia.
          </p>
          {lastError && (
            <p className="font-label text-label-md text-expense">{lastError}</p>
          )}
        </div>

        <button
          type="button"
          disabled={!isOnline || displayStatus === 'syncing' || !isConfigured}
          onClick={() => void triggerSync()}
          className="w-full min-h-[52px] rounded-md bg-primary text-on-primary hover:bg-on-primary-container disabled:opacity-50 font-label text-label-lg shadow-sm inline-flex items-center justify-center gap-gutter-sm"
        >
          <RefreshCw
            className={[
              'w-5 h-5',
              displayStatus === 'syncing' ? 'animate-spin' : '',
            ].join(' ')}
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>
            {displayStatus === 'syncing'
              ? 'Menyinkronkan…'
              : 'Sinkronkan Sekarang'}
          </span>
        </button>
      </BottomSheet>

      {/* Bottom Sheet: Notifikasi Warung */}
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
