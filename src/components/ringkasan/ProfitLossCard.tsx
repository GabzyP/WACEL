import { formatRupiah } from '@/lib/format';

export interface ProfitLossCardProps {
  netProfit: number;
  incomeToday: number;
  expenseToday: number;
}

/**
 * Kartu Laba / Rugi Bersih Hari Ini (1:1 dengan 01-ringkasan):
 * - Biru fintech (bg-primary) saat >= Rp 0
 * - Merah (bg-expense) saat minus (< Rp 0)
 */
export function ProfitLossCard({
  netProfit,
  incomeToday,
  expenseToday,
}: ProfitLossCardProps) {
  const isNegative = netProfit < 0;

  return (
    <div
      className={[
        'rounded-lg p-gutter-xl flex flex-col gap-gutter-lg transition-colors duration-state-change',
        isNegative
          ? 'bg-expense text-on-expense shadow-hero-expense'
          : 'bg-primary text-on-primary shadow-hero-primary',
      ].join(' ')}
    >
      <div>
        <p className="font-display text-display-lg tabular-nums mt-gutter-xs">
          {formatRupiah(netProfit)}
        </p>
      </div>

      <div
        className={[
          'grid grid-cols-2 gap-gutter-md pt-gutter-md border-t',
          isNegative ? 'border-on-expense/20' : 'border-on-primary/20',
        ].join(' ')}
      >
        <div>
          <p
            className={[
              'font-label text-label-sm',
              isNegative ? 'text-expense-container' : 'text-primary-container',
            ].join(' ')}
          >
            Pemasukan Hari Ini
          </p>
          <p className="font-title text-title-lg tabular-nums mt-gutter-xs">
            +{formatRupiah(Math.abs(incomeToday))}
          </p>
        </div>

        <div>
          <p
            className={[
              'font-label text-label-sm',
              isNegative ? 'text-expense-container' : 'text-primary-container',
            ].join(' ')}
          >
            Pengeluaran Hari Ini
          </p>
          <p className="font-title text-title-lg tabular-nums mt-gutter-xs">
            -{formatRupiah(Math.abs(expenseToday))}
          </p>
        </div>
      </div>
    </div>
  );
}
