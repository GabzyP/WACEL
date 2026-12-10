import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  CakeSlice,
  ChevronLeft,
  ChevronRight,
  Download,
  Landmark,
  ShoppingBasket,
  Smartphone,
  type LucideIcon,
} from 'lucide-react';
import { SubPageLayout } from '@/components/layout/SubPageLayout';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { db, type TransactionRecord } from '@/db';
import {
  formatMonthYear,
  formatRupiah,
  formatShortDayMonth,
  formatTanggalHariIni,
} from '@/lib/format';
import { useToast } from '@/lib/useToast';
import {
  calculateBusinessBreakdown,
  calculatePeriodSummary,
  exportReportPdf,
  getEndOfDayMs,
  getStartOfDayMs,
} from '@/services';

type PeriodKey = 'harian' | 'mingguan' | 'bulanan';

interface ChartBarGroup {
  label: string;
  income: number;
  expense: number;
  incomeHeightPx: number;
  expenseHeightPx: number;
}

const PERIOD_TABS: readonly { id: PeriodKey; label: string }[] = [
  { id: 'harian', label: 'Harian' },
  { id: 'mingguan', label: 'Mingguan' },
  { id: 'bulanan', label: 'Bulanan' },
];

const BUSINESS_META: Record<
  'sembako' | 'kue' | 'pulsa' | 'brilink',
  { name: string; icon: LucideIcon; badgeClass: string }
> = {
  sembako: {
    name: 'Warung Sembako',
    icon: ShoppingBasket,
    badgeClass: 'bg-primary-container text-primary',
  },
  kue: {
    name: 'Kue Pesanan',
    icon: CakeSlice,
    badgeClass: 'bg-warning-container text-on-warning-container',
  },
  pulsa: {
    name: 'Penjualan Pulsa (JOLONA)',
    icon: Smartphone,
    badgeClass: 'bg-primary-container text-primary',
  },
  brilink: {
    name: 'Agen BRILink',
    icon: Landmark,
    badgeClass: 'bg-income-container text-on-income-container',
  },
};

function getPeriodRange(period: PeriodKey, offset: number): {
  startMs: number;
  endMs: number;
  label: string;
} {
  const now = new Date();

  if (period === 'harian') {
    const target = new Date(now);
    target.setDate(now.getDate() + offset);
    return {
      startMs: getStartOfDayMs(target),
      endMs: getEndOfDayMs(target),
      label: formatTanggalHariIni(target),
    };
  }

  if (period === 'mingguan') {
    const end = new Date(now);
    end.setDate(now.getDate() + offset * 7);
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    return {
      startMs: getStartOfDayMs(start),
      endMs: getEndOfDayMs(end),
      label: `${formatShortDayMonth(start)} – ${formatShortDayMonth(end)} ${end.getFullYear()}`,
    };
  }

  // Bulanan
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0);
  return {
    startMs: getStartOfDayMs(start),
    endMs: getEndOfDayMs(end),
    label: formatMonthYear(start),
  };
}

function buildBarGroups(
  period: PeriodKey,
  startMs: number,
  endMs: number,
  transactions: readonly TransactionRecord[],
): ChartBarGroup[] {
  const labels =
    period === 'harian'
      ? ['Pagi', 'Siang', 'Sore', 'Malam']
      : period === 'mingguan'
        ? ['Hari 1–2', 'Hari 3–4', 'Hari 5–6', 'Hari 7']
        : ['Mgg 1', 'Mgg 2', 'Mgg 3', 'Mgg 4'];

  const buckets = labels.map((label) => ({ label, income: 0, expense: 0 }));
  const totalSpan = Math.max(1, endMs - startMs);

  for (const tx of transactions) {
    if (tx.type === 'transfer_asset') continue;
    let idx = 0;

    if (period === 'harian') {
      const hour = new Date(tx.timestamp).getHours();
      if (hour < 11) idx = 0;
      else if (hour < 15) idx = 1;
      else if (hour < 18) idx = 2;
      else idx = 3;
    } else if (period === 'bulanan') {
      const day = new Date(tx.timestamp).getDate();
      idx = Math.min(3, Math.floor((day - 1) / 8));
    } else {
      const ratio = (tx.timestamp - startMs) / totalSpan;
      idx = Math.min(3, Math.max(0, Math.floor(ratio * 4)));
    }

    buckets[idx].income += tx.incomeImpact;
    buckets[idx].expense += tx.expenseImpact;
  }

  const maxVal = Math.max(
    1,
    ...buckets.flatMap((b) => [b.income, b.expense]),
  );

  const scaleHeight = (val: number) => {
    if (val <= 0) return 4;
    return Math.max(10, Math.round((val / maxVal) * 112));
  };

  return buckets.map((b) => ({
    ...b,
    incomeHeightPx: scaleHeight(b.income),
    expenseHeightPx: scaleHeight(b.expense),
  }));
}

export function LaporanPage() {
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const transactions = useLiveQuery(
    () => db.transactions.orderBy('timestamp').reverse().toArray(),
    [],
    [],
  );

  const [period, setPeriod] = useState<PeriodKey>('bulanan');
  const [offset, setOffset] = useState(0);
  const { toastMessage, showToast } = useToast();

  const range = useMemo(
    () => getPeriodRange(period, offset),
    [period, offset],
  );

  const periodTransactions = useMemo(
    () =>
      transactions.filter(
        (tx) => tx.timestamp >= range.startMs && tx.timestamp <= range.endMs,
      ),
    [transactions, range.startMs, range.endMs],
  );

  const summary = useMemo(
    () => calculatePeriodSummary(periodTransactions),
    [periodTransactions],
  );

  const bars = useMemo(
    () =>
      buildBarGroups(period, range.startMs, range.endMs, periodTransactions),
    [period, range.startMs, range.endMs, periodTransactions],
  );

  const breakdown = useMemo(
    () => calculateBusinessBreakdown(periodTransactions),
    [periodTransactions],
  );

  const isNegative = summary.netProfit < 0;

  const handleDownloadPdf = () => {
    const fileName = exportReportPdf({
      businessName: settings?.businessName ?? 'Warung WACEL Siti',
      periodLabel: range.label,
      transactions: periodTransactions,
    });
    showToast(`Laporan PDF diunduh: ${fileName}`);
  };

  return (
    <SubPageLayout
      title="Laporan"
      rightAction={
        <button
          type="button"
          onClick={handleDownloadPdf}
          aria-label="Unduh Laporan"
          className="w-11 h-11 rounded-full bg-surface-container text-primary hover:bg-primary-container active:scale-95 transition-transform duration-state-change ease-state-change inline-flex items-center justify-center"
        >
          <Download className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
        </button>
      }
    >
      <ToastNotice message={toastMessage} />

      {/* Period Filter Pills + Date Range Selector */}
      <section
        aria-label="Filter Periode Laporan"
        className="flex flex-col gap-gutter-md"
      >
        <div
          role="tablist"
          aria-label="Periode laporan"
          className="grid grid-cols-3 gap-gutter-sm"
        >
          {PERIOD_TABS.map((tab) => {
            const isSelected = period === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => {
                  setPeriod(tab.id);
                  setOffset(0);
                }}
                className={[
                  'min-h-[44px] px-gutter-md rounded-full font-label text-label-lg transition-colors duration-state-change',
                  isSelected
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:bg-surface-container',
                ].join(' ')}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Date Range Selector */}
        <div className="bg-surface-container-lowest rounded-md px-gutter-md py-gutter-xs border border-outline-variant flex items-center justify-between">
          <button
            type="button"
            aria-label="Periode sebelumnya"
            onClick={() => setOffset((prev) => prev - 1)}
            className="w-11 h-11 rounded-sm text-on-surface-variant hover:bg-surface-container inline-flex items-center justify-center"
          >
            <ChevronLeft className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          </button>
          <span className="font-title text-title-md text-on-surface text-center">
            {range.label}
          </span>
          <button
            type="button"
            aria-label="Periode berikutnya"
            disabled={offset >= 0}
            onClick={() => setOffset((prev) => Math.min(0, prev + 1))}
            className="w-11 h-11 rounded-sm text-on-surface-variant hover:bg-surface-container disabled:opacity-40 inline-flex items-center justify-center"
          >
            <ChevronRight className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Full-Width Blue/Red Summary Card */}
      <section aria-label="Ringkasan Laba Rugi">
        <div
          className={[
            'rounded-lg p-gutter-xl flex flex-col gap-gutter-lg',
            isNegative
              ? 'bg-expense text-on-expense shadow-hero-expense'
              : 'bg-primary text-on-primary shadow-hero-primary',
          ].join(' ')}
        >
          <div>
            <p
              className={[
                'font-label text-label-md',
                isNegative ? 'text-expense-container' : 'text-primary-container',
              ].join(' ')}
            >
              Laba / Rugi Bersih
            </p>
            <p className="font-display text-display-lg tabular-nums mt-gutter-xs">
              {formatRupiah(summary.netProfit)}
            </p>
          </div>

          <div className="bg-surface-container-lowest rounded-md p-gutter-md grid grid-cols-2 gap-gutter-md">
            <div className="pr-gutter-sm border-r border-outline-variant">
              <p className="font-label text-label-sm text-on-surface-variant">
                Total Pemasukan
              </p>
              <p className="font-title text-title-lg text-income tabular-nums mt-gutter-xs">
                +{formatRupiah(summary.totalIncome)}
              </p>
            </div>
            <div className="pl-gutter-xs">
              <p className="font-label text-label-sm text-on-surface-variant">
                Total Pengeluaran
              </p>
              <p className="font-title text-title-lg text-expense tabular-nums mt-gutter-xs">
                -{formatRupiah(summary.totalExpense)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Visual Bar Chart: Pemasukan vs Pengeluaran */}
      <section aria-label="Grafik Pemasukan dan Pengeluaran">
        <div className="bg-surface-container-lowest rounded-lg p-gutter-lg shadow-card border border-outline-variant/60 flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
            <h2 className="font-title text-title-lg text-on-surface">
              Pemasukan vs Pengeluaran
            </h2>
            <div className="flex items-center gap-gutter-md">
              <div className="flex items-center gap-gutter-xs">
                <span
                  className="w-2.5 h-2.5 rounded-full bg-income inline-block"
                  aria-hidden="true"
                />
                <span className="font-label text-label-sm text-on-surface-variant">
                  Masuk
                </span>
              </div>
              <div className="flex items-center gap-gutter-xs">
                <span
                  className="w-2.5 h-2.5 rounded-full bg-expense inline-block"
                  aria-hidden="true"
                />
                <span className="font-label text-label-sm text-on-surface-variant">
                  Keluar
                </span>
              </div>
            </div>
          </div>

          {/* 4 Bar Groups */}
          <div className="grid grid-cols-4 gap-gutter-md items-end h-[160px] pt-gutter-md border-b border-outline-variant pb-gutter-xs">
            {bars.map((bar) => (
              <div
                key={bar.label}
                className="flex flex-col items-center gap-gutter-xs h-full justify-end"
              >
                <div className="flex items-end gap-1.5 h-[120px]">
                  <div
                    className="w-5 bg-income rounded-t-sm transition-all duration-surface-enter"
                    style={{ height: `${bar.incomeHeightPx}px` }}
                    title={`Pemasukan ${bar.label}: ${formatRupiah(bar.income)}`}
                  />
                  <div
                    className="w-5 bg-expense rounded-t-sm transition-all duration-surface-enter"
                    style={{ height: `${bar.expenseHeightPx}px` }}
                    title={`Pengeluaran ${bar.label}: ${formatRupiah(bar.expense)}`}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* X-axis Labels */}
          <div className="grid grid-cols-4 gap-gutter-md text-center">
            {bars.map((bar) => (
              <span
                key={bar.label}
                className="font-label text-label-sm text-on-surface-variant"
              >
                {bar.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Rincian Per Usaha (4 Compact Cards) */}
      <section
        aria-label="Rincian Per Usaha"
        className="flex flex-col gap-gutter-md"
      >
        <h2 className="font-headline text-headline-md text-on-surface">
          Rincian Per Usaha
        </h2>

        <div className="flex flex-col gap-gutter-sm">
          {breakdown.map((item) => {
            const meta = BUSINESS_META[item.id];
            const Icon = meta.icon;
            const isLoss = item.netProfit < 0;

            return (
              <article
                key={item.id}
                className="bg-surface-container-lowest rounded-lg p-gutter-lg shadow-card border border-outline-variant/60 flex items-center justify-between gap-gutter-md"
              >
                <div className="flex items-center gap-gutter-md min-w-0">
                  <div
                    className={[
                      'w-11 h-11 rounded-md flex items-center justify-center shrink-0',
                      meta.badgeClass,
                    ].join(' ')}
                  >
                    <Icon className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-title text-title-md text-on-surface">
                      {meta.name}
                    </h3>
                    <p className="font-label text-label-sm text-on-surface-variant tabular-nums">
                      {item.transactionCount} transaksi
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-label text-label-sm text-on-surface-variant">
                    Laba Bersih
                  </p>
                  <p
                    className={[
                      'font-title text-title-lg tabular-nums',
                      isLoss ? 'text-expense' : 'text-income',
                    ].join(' ')}
                  >
                    {isLoss ? '' : '+'}
                    {formatRupiah(item.netProfit)}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </SubPageLayout>
  );
}
