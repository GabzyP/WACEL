import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ChevronRight,
  Landmark,
  Pencil,
  Smartphone,
  Trash2,
  Utensils,
  Wallet,
} from 'lucide-react';
import { ProfitLossCard } from '@/components/ringkasan/ProfitLossCard';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { MediaThumb } from '@/components/ui/MediaThumb';
import {
  DAILY_SUMMARY_MOCK,
  RECENT_ACTIVITIES_MOCK,
  type ActivityHistoryItem,
} from '@/data/mockData';
import { formatRupiah } from '@/lib/format';

function formatActivityAmount(item: ActivityHistoryItem): string {
  if (item.amountTone === 'income') {
    return `+${formatRupiah(Math.abs(item.amount))}`;
  }
  if (item.amountTone === 'expense') {
    return `-${formatRupiah(Math.abs(item.amount))}`;
  }
  return formatRupiah(Math.abs(item.amount));
}

function ActivityAvatar({ item }: { item: ActivityHistoryItem }) {
  if (item.imageUrl) {
    return (
      <MediaThumb
        src={item.imageUrl}
        alt={item.imageAlt ?? item.title}
        fallbackKind={item.fallbackCategory === 'kue' ? 'kue' : 'sembako'}
        className="w-10 h-10 rounded-full border border-outline-variant/60 shrink-0"
        iconClassName="w-5 h-5"
      />
    );
  }

  switch (item.iconType) {
    case 'landmark':
      return (
        <div className="w-10 h-10 rounded-full bg-income-container text-on-income-container flex items-center justify-center shrink-0">
          <Landmark className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
        </div>
      );
    case 'transfer':
      return (
        <div className="w-10 h-10 rounded-full bg-primary-container text-primary flex items-center justify-center shrink-0">
          <ArrowLeftRight
            className="w-5 h-5"
            strokeWidth={2}
            aria-hidden="true"
          />
        </div>
      );
    case 'smartphone':
      return (
        <div className="w-10 h-10 rounded-full bg-income-container text-on-income-container flex items-center justify-center shrink-0">
          <Smartphone className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
        </div>
      );
    case 'utensils':
    default:
      return (
        <div className="w-10 h-10 rounded-full bg-expense-container text-on-expense-container flex items-center justify-center shrink-0">
          <Utensils className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
        </div>
      );
  }
}

export function RingkasanPage() {
  const [selectedActivity, setSelectedActivity] =
    useState<ActivityHistoryItem | null>(null);

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Main Profit / Loss Card (Blue when positive/zero, Red when negative) */}
      <section aria-label="Laba atau Rugi Bersih Hari Ini">
        <ProfitLossCard
          netProfit={DAILY_SUMMARY_MOCK.netProfit}
          incomeToday={DAILY_SUMMARY_MOCK.incomeToday}
          expenseToday={DAILY_SUMMARY_MOCK.expenseToday}
        />
      </section>

      {/* Compact Total Semua Aset Shortcut */}
      <section aria-label="Pintasan Total Aset">
        <Link
          to="/aset"
          className="min-h-[60px] bg-surface-container-lowest rounded-lg px-gutter-lg py-gutter-md shadow-card border border-outline-variant/60 hover:border-primary/40 active:scale-[0.99] transition-transform duration-state-change ease-state-change flex items-center justify-between gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-md min-w-0">
            <div className="w-10 h-10 rounded-md bg-primary-container text-primary flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
            </div>
            <span className="font-title text-title-md text-on-surface">
              Total Semua Aset
            </span>
          </div>
          <div className="flex items-center gap-gutter-sm shrink-0">
            <span className="font-title text-title-lg text-primary tabular-nums">
              {formatRupiah(DAILY_SUMMARY_MOCK.totalAssets)}
            </span>
            <ChevronRight
              className="w-5 h-5 text-on-surface-variant"
              strokeWidth={2}
              aria-hidden="true"
            />
          </div>
        </Link>
      </section>

      {/* Riwayat Kegiatan Terakhir */}
      <section
        aria-label="Riwayat Kegiatan Terakhir"
        className="flex flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-on-surface">
            Riwayat Kegiatan Terakhir
          </h2>
        </div>

        <div className="bg-surface-container-lowest rounded-lg shadow-card border border-outline-variant/60 overflow-hidden">
          <ul className="divide-y divide-outline-variant">
            {RECENT_ACTIVITIES_MOCK.map((item) => {
              const amountColorClass =
                item.amountTone === 'income'
                  ? 'text-income'
                  : item.amountTone === 'expense'
                    ? 'text-expense'
                    : 'text-on-surface';

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedActivity(item)}
                    className="w-full text-left px-gutter-lg py-gutter-md min-h-[68px] flex items-center justify-between gap-gutter-md hover:bg-surface-container-low active:bg-surface-container transition-colors duration-state-change"
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      <ActivityAvatar item={item} />
                      <div className="min-w-0">
                        <p className="font-title text-title-md text-on-surface text-balance">
                          {item.title}
                        </p>
                        <p className="font-body text-body-md text-on-surface-variant">
                          {item.time} • {item.assetLabel}
                        </p>
                      </div>
                    </div>
                    <span
                      className={[
                        'font-title text-title-md tabular-nums shrink-0',
                        amountColorClass,
                      ].join(' ')}
                    >
                      {formatActivityAmount(item)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <button
          type="button"
          className="w-full min-h-[48px] rounded-md text-primary hover:bg-primary-container/60 active:scale-[0.99] transition-colors duration-state-change font-label text-label-lg inline-flex items-center justify-center"
        >
          Lihat Semua Riwayat
        </button>
      </section>

      {/* Transaction Action Bottom Sheet */}
      <BottomSheet
        open={selectedActivity !== null}
        onClose={() => setSelectedActivity(null)}
        title={selectedActivity?.title ?? 'Detail Transaksi'}
        subtitle={
          selectedActivity ? formatActivityAmount(selectedActivity) : 'Rp 0'
        }
      >
        <div className="grid grid-cols-2 gap-gutter-md pt-gutter-xs">
          <button
            type="button"
            onClick={() => setSelectedActivity(null)}
            className="min-h-[52px] rounded-md bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary active:scale-[0.99] transition-colors duration-state-change font-title text-title-md flex items-center justify-center gap-gutter-sm"
          >
            <Pencil className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedActivity(null)}
            className="min-h-[52px] rounded-md bg-expense-container text-on-expense-container hover:bg-expense hover:text-on-expense active:scale-[0.99] transition-colors duration-state-change font-title text-title-md flex items-center justify-center gap-gutter-sm"
          >
            <Trash2 className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
            <span>Hapus</span>
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
