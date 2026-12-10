import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeftRight,
  BookOpen,
  ChevronRight,
  Landmark,
  Smartphone,
  Store,
  Utensils,
  Wallet,
} from 'lucide-react';
import { ProfitLossCard } from '@/components/ringkasan/ProfitLossCard';
import {
  DetailRiwayatSheet,
  type HistoryEditPayload,
  type HistorySheetItem,
} from '@/components/sheets';
import { MediaThumb } from '@/components/ui/MediaThumb';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { db, type TransactionRecord } from '@/db';
import {
  formatRupiah,
  formatTimeHHMM,
  getTransactionAssetSubtitle,
  getTransactionDisplayAmount,
} from '@/lib/format';
import { useToast } from '@/lib/useToast';
import {
  calculateTodaySummary,
  calculateTotalAssets,
  deleteTransaction,
  editTransaction,
} from '@/services';

function TransactionAvatar({ tx }: { tx: TransactionRecord }) {
  if (tx.imageUrl || tx.type === 'sale_sembako' || tx.type === 'stock_in' || tx.type === 'cake_order') {
    return (
      <MediaThumb
        src={tx.imageUrl}
        alt={tx.title}
        fallbackKind={tx.type === 'cake_order' ? 'kue' : 'sembako'}
        className="w-10 h-10 rounded-full border border-outline-variant/60 shrink-0"
        iconClassName="w-5 h-5"
      />
    );
  }

  switch (tx.type) {
    case 'brilink':
      return (
        <div className="w-10 h-10 rounded-full bg-income-container text-on-income-container flex items-center justify-center shrink-0">
          <Landmark className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
        </div>
      );
    case 'transfer_asset':
      return (
        <div className="w-10 h-10 rounded-full bg-primary-container text-primary flex items-center justify-center shrink-0">
          <ArrowLeftRight
            className="w-5 h-5"
            strokeWidth={2}
            aria-hidden="true"
          />
        </div>
      );
    case 'pulsa':
      return (
        <div className="w-10 h-10 rounded-full bg-income-container text-on-income-container flex items-center justify-center shrink-0">
          <Smartphone className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
        </div>
      );
    case 'debt_payment':
      return (
        <div
          className={[
            'w-10 h-10 rounded-full flex items-center justify-center shrink-0',
            tx.incomeImpact > 0
              ? 'bg-income-container text-on-income-container'
              : 'bg-expense-container text-on-expense-container',
          ].join(' ')}
        >
          <BookOpen className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
        </div>
      );
    case 'cash_general':
    default:
      return (
        <div
          className={[
            'w-10 h-10 rounded-full flex items-center justify-center shrink-0',
            tx.cashDirection === 'income'
              ? 'bg-income-container text-on-income-container'
              : 'bg-expense-container text-on-expense-container',
          ].join(' ')}
        >
          <Utensils className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
        </div>
      );
  }
}

export function RingkasanPage() {
  const assets = useLiveQuery(() => db.assets.orderBy('order').toArray(), [], []);
  const transactions = useLiveQuery(
    () => db.transactions.orderBy('timestamp').reverse().toArray(),
    [],
    [],
  );

  const [selectedTx, setSelectedTx] = useState<TransactionRecord | null>(null);
  const { toastMessage, showToast } = useToast();

  const todaySummary = useMemo(
    () => calculateTodaySummary(transactions),
    [transactions],
  );
  const totalAssets = useMemo(() => calculateTotalAssets(assets), [assets]);
  const recentTransactions = useMemo(
    () => transactions.slice(0, 7),
    [transactions],
  );

  const sheetItem: HistorySheetItem | null = useMemo(() => {
    if (!selectedTx) return null;
    const display = getTransactionDisplayAmount(selectedTx);
    return {
      id: selectedTx.id,
      title: selectedTx.title,
      subtitle: `${formatTimeHHMM(selectedTx.timestamp)} • ${getTransactionAssetSubtitle(selectedTx)} • Oleh: ${selectedTx.recordedByName || 'Pengguna'}`,
      displayAmount: display.amount,
      amountTone: display.tone,
      rawAmount: selectedTx.amount,
      isBrilink: selectedTx.type === 'brilink',
      fee: selectedTx.fee,
      note: selectedTx.note,
    };
  }, [selectedTx]);

  const handleEditSave = async (payload: HistoryEditPayload) => {
    await editTransaction(payload.id, {
      title: payload.title,
      amount: payload.amount,
      fee: payload.fee,
      note: payload.note,
    });
    showToast('Transaksi diperbarui & saldo disesuaikan');
  };

  const handleDeleteConfirm = async (id: string) => {
    await deleteTransaction(id);
    showToast('Transaksi dihapus, stok & saldo dikembalikan');
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <ToastNotice message={toastMessage} />

      {/* Main Profit / Loss Card (Blue when >= 0, Red when < 0) */}
      <section aria-label="Laba atau Rugi Bersih Hari Ini">
        <ProfitLossCard
          netProfit={todaySummary.netProfit}
          incomeToday={todaySummary.incomeToday}
          expenseToday={todaySummary.expenseToday}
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
              {formatRupiah(totalAssets)}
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
          {recentTransactions.length === 0 ? (
            <div className="p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <p className="font-title text-title-md text-on-surface">
                  Belum ada kegiatan tercatat
                </p>
                <p className="font-body text-body-md text-on-surface-variant">
                  Yuk mulai catat penjualan sembako atau pesanan kue dari Etalase.
                </p>
              </div>
              <Link
                to="/etalase"
                className="min-h-[44px] px-gutter-xl rounded-md bg-primary text-on-primary font-label text-label-lg inline-flex items-center gap-gutter-xs"
              >
                <Store className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                <span>Buka Etalase</span>
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {recentTransactions.map((tx) => {
                const display = getTransactionDisplayAmount(tx);
                const amountColorClass =
                  display.tone === 'income'
                    ? 'text-income'
                    : display.tone === 'expense'
                      ? 'text-expense'
                      : 'text-on-surface';

                return (
                  <li key={tx.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedTx(tx)}
                      className="w-full text-left px-gutter-lg py-gutter-md min-h-[68px] flex items-center justify-between gap-gutter-md hover:bg-surface-container-low active:bg-surface-container transition-colors duration-state-change"
                    >
                      <div className="flex items-center gap-gutter-md min-w-0">
                        <TransactionAvatar tx={tx} />
                        <div className="min-w-0">
                          <p className="font-title text-title-md text-on-surface text-balance">
                            {tx.title}
                          </p>
                          <p className="font-body text-body-md text-on-surface-variant">
                            {formatTimeHHMM(tx.timestamp)} •{' '}
                            {getTransactionAssetSubtitle(tx)} • Oleh:{' '}
                            {tx.recordedByName || 'Pengguna'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={[
                          'font-title text-title-md tabular-nums shrink-0',
                          amountColorClass,
                        ].join(' ')}
                      >
                        {display.formatted}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <Link
          to="/lainnya/riwayat-lengkap"
          className="w-full min-h-[48px] rounded-md text-primary hover:bg-primary-container/60 active:scale-[0.99] transition-colors duration-state-change font-label text-label-lg inline-flex items-center justify-center"
        >
          Lihat Semua Riwayat
        </Link>
      </section>

      {/* Bottom Sheet: Detail / Edit / Hapus Riwayat */}
      <DetailRiwayatSheet
        open={sheetItem !== null}
        item={sheetItem}
        onClose={() => setSelectedTx(null)}
        onEditSave={handleEditSave}
        onDeleteConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
