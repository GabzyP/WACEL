import { useState } from 'react';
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
import { formatRupiah } from '@/lib/format';
import { useToast } from '@/lib/useToast';

type PeriodKey = 'harian' | 'mingguan' | 'bulanan';

interface ChartBarGroup {
  label: string;
  incomeHeightPx: number;
  expenseHeightPx: number;
}

interface BusinessBreakdown {
  id: string;
  name: string;
  txCount: number;
  netProfit: number;
  icon: LucideIcon;
  badgeClass: string;
}

interface PeriodReportData {
  rangeLabel: string;
  netProfit: number;
  totalIncome: number;
  totalExpense: number;
  bars: ChartBarGroup[];
  breakdown: BusinessBreakdown[];
}

const REPORT_DATA: Record<PeriodKey, PeriodReportData> = {
  harian: {
    rangeLabel: 'Selasa, 9 Des 2026',
    netProfit: 485000,
    totalIncome: 1620000,
    totalExpense: 1135000,
    bars: [
      { label: 'Pagi', incomeHeightPx: 62, expenseHeightPx: 44 },
      { label: 'Siang', incomeHeightPx: 92, expenseHeightPx: 68 },
      { label: 'Sore', incomeHeightPx: 74, expenseHeightPx: 36 },
      { label: 'Malam', incomeHeightPx: 50, expenseHeightPx: 22 },
    ],
    breakdown: [
      {
        id: 'sembako',
        name: 'Warung Sembako',
        txCount: 16,
        netProfit: 235000,
        icon: ShoppingBasket,
        badgeClass: 'bg-primary-container text-primary',
      },
      {
        id: 'kue',
        name: 'Kue Pesanan',
        txCount: 2,
        netProfit: 150000,
        icon: CakeSlice,
        badgeClass: 'bg-warning-container text-on-warning-container',
      },
      {
        id: 'pulsa',
        name: 'Penjualan Pulsa (JOLONA)',
        txCount: 9,
        netProfit: 45000,
        icon: Smartphone,
        badgeClass: 'bg-primary-container text-primary',
      },
      {
        id: 'brilink',
        name: 'Agen BRILink',
        txCount: 7,
        netProfit: 55000,
        icon: Landmark,
        badgeClass: 'bg-income-container text-on-income-container',
      },
    ],
  },
  mingguan: {
    rangeLabel: '2 – 9 Des 2026',
    netProfit: 1920000,
    totalIncome: 5450000,
    totalExpense: 3530000,
    bars: [
      { label: 'Sen–Sel', incomeHeightPx: 78, expenseHeightPx: 52 },
      { label: 'Rab–Kam', incomeHeightPx: 96, expenseHeightPx: 64 },
      { label: 'Jum–Sab', incomeHeightPx: 110, expenseHeightPx: 70 },
      { label: 'Min', incomeHeightPx: 86, expenseHeightPx: 48 },
    ],
    breakdown: [
      {
        id: 'sembako',
        name: 'Warung Sembako',
        txCount: 44,
        netProfit: 980000,
        icon: ShoppingBasket,
        badgeClass: 'bg-primary-container text-primary',
      },
      {
        id: 'kue',
        name: 'Kue Pesanan',
        txCount: 8,
        netProfit: 520000,
        icon: CakeSlice,
        badgeClass: 'bg-warning-container text-on-warning-container',
      },
      {
        id: 'pulsa',
        name: 'Penjualan Pulsa (JOLONA)',
        txCount: 27,
        netProfit: 185000,
        icon: Smartphone,
        badgeClass: 'bg-primary-container text-primary',
      },
      {
        id: 'brilink',
        name: 'Agen BRILink',
        txCount: 19,
        netProfit: 235000,
        icon: Landmark,
        badgeClass: 'bg-income-container text-on-income-container',
      },
    ],
  },
  bulanan: {
    rangeLabel: 'Desember 2026',
    netProfit: 6840000,
    totalIncome: 18420000,
    totalExpense: 11580000,
    bars: [
      { label: 'Mgg 1', incomeHeightPx: 84, expenseHeightPx: 56 },
      { label: 'Mgg 2', incomeHeightPx: 96, expenseHeightPx: 64 },
      { label: 'Mgg 3', incomeHeightPx: 76, expenseHeightPx: 48 },
      { label: 'Mgg 4', incomeHeightPx: 108, expenseHeightPx: 64 },
    ],
    breakdown: [
      {
        id: 'sembako',
        name: 'Warung Sembako',
        txCount: 142,
        netProfit: 3450000,
        icon: ShoppingBasket,
        badgeClass: 'bg-primary-container text-primary',
      },
      {
        id: 'kue',
        name: 'Kue Pesanan',
        txCount: 28,
        netProfit: 1890000,
        icon: CakeSlice,
        badgeClass: 'bg-warning-container text-on-warning-container',
      },
      {
        id: 'pulsa',
        name: 'Penjualan Pulsa (JOLONA)',
        txCount: 94,
        netProfit: 680000,
        icon: Smartphone,
        badgeClass: 'bg-primary-container text-primary',
      },
      {
        id: 'brilink',
        name: 'Agen BRILink',
        txCount: 63,
        netProfit: 820000,
        icon: Landmark,
        badgeClass: 'bg-income-container text-on-income-container',
      },
    ],
  },
};

const PERIOD_TABS: readonly { id: PeriodKey; label: string }[] = [
  { id: 'harian', label: 'Harian' },
  { id: 'mingguan', label: 'Mingguan' },
  { id: 'bulanan', label: 'Bulanan' },
];

export function LaporanPage() {
  const [period, setPeriod] = useState<PeriodKey>('bulanan');
  const { toastMessage, showToast } = useToast();

  const currentReport = REPORT_DATA[period];
  const isNegative = currentReport.netProfit < 0;

  return (
    <SubPageLayout
      title="Laporan"
      rightAction={
        <button
          type="button"
          onClick={() => showToast('Unduh laporan periode terpilih (simulasi)')}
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
                onClick={() => setPeriod(tab.id)}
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
            onClick={() => showToast('Menampilkan periode sebelumnya (simulasi)')}
            className="w-11 h-11 rounded-sm text-on-surface-variant hover:bg-surface-container inline-flex items-center justify-center"
          >
            <ChevronLeft className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          </button>
          <span className="font-title text-title-md text-on-surface">
            {currentReport.rangeLabel}
          </span>
          <button
            type="button"
            aria-label="Periode berikutnya"
            onClick={() => showToast('Menampilkan periode berikutnya (simulasi)')}
            className="w-11 h-11 rounded-sm text-on-surface-variant hover:bg-surface-container inline-flex items-center justify-center"
          >
            <ChevronRight className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Full-Width Blue Summary Card */}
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
            <p className="font-label text-label-md text-primary-container">
              Laba / Rugi Bersih
            </p>
            <p className="font-display text-display-lg text-on-primary tabular-nums mt-gutter-xs">
              {formatRupiah(currentReport.netProfit)}
            </p>
          </div>

          <div className="bg-surface-container-lowest rounded-md p-gutter-md grid grid-cols-2 gap-gutter-md">
            <div className="pr-gutter-sm border-r border-outline-variant">
              <p className="font-label text-label-sm text-on-surface-variant">
                Total Pemasukan
              </p>
              <p className="font-title text-title-lg text-income tabular-nums mt-gutter-xs">
                +{formatRupiah(currentReport.totalIncome)}
              </p>
            </div>
            <div className="pl-gutter-xs">
              <p className="font-label text-label-sm text-on-surface-variant">
                Total Pengeluaran
              </p>
              <p className="font-title text-title-lg text-expense tabular-nums mt-gutter-xs">
                -{formatRupiah(currentReport.totalExpense)}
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
            {currentReport.bars.map((bar) => (
              <div
                key={bar.label}
                className="flex flex-col items-center gap-gutter-xs h-full justify-end"
              >
                <div className="flex items-end gap-1.5 h-[120px]">
                  <div
                    className="w-5 bg-income rounded-t-sm transition-all duration-surface-enter"
                    style={{ height: `${bar.incomeHeightPx}px` }}
                    title={`Pemasukan ${bar.label}`}
                  />
                  <div
                    className="w-5 bg-expense rounded-t-sm transition-all duration-surface-enter"
                    style={{ height: `${bar.expenseHeightPx}px` }}
                    title={`Pengeluaran ${bar.label}`}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* X-axis Labels */}
          <div className="grid grid-cols-4 gap-gutter-md text-center">
            {currentReport.bars.map((bar) => (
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
          {currentReport.breakdown.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.id}
                className="bg-surface-container-lowest rounded-lg p-gutter-lg shadow-card border border-outline-variant/60 flex items-center justify-between gap-gutter-md"
              >
                <div className="flex items-center gap-gutter-md min-w-0">
                  <div
                    className={[
                      'w-11 h-11 rounded-md flex items-center justify-center shrink-0',
                      item.badgeClass,
                    ].join(' ')}
                  >
                    <Icon className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-title text-title-md text-on-surface">
                      {item.name}
                    </h3>
                    <p className="font-label text-label-sm text-on-surface-variant tabular-nums">
                      {item.txCount} transaksi
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-label text-label-sm text-on-surface-variant">
                    Laba Bersih
                  </p>
                  <p className="font-title text-title-lg text-income tabular-nums">
                    +{formatRupiah(item.netProfit)}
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
