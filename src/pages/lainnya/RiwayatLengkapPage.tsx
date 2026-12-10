import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeftRight,
  BookOpen,
  Info,
  Landmark,
  Search,
  Smartphone,
  Utensils,
} from 'lucide-react';
import { SubPageLayout } from '@/components/layout/SubPageLayout';
import {
  DetailRiwayatSheet,
  type HistoryEditPayload,
  type HistorySheetItem,
} from '@/components/sheets';
import { MediaThumb } from '@/components/ui/MediaThumb';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { db, type AssetId, type TransactionRecord } from '@/db';
import {
  formatDateGroupHeading,
  formatTimeHHMM,
  getTransactionAssetSubtitle,
  getTransactionDisplayAmount,
} from '@/lib/format';
import { useToast } from '@/lib/useToast';
import {
  deleteTransaction,
  editTransaction,
  getStartOfDayMs,
} from '@/services';

type DateFilter = 'semua' | 'hari-ini' | 'minggu-ini';
type TypeFilter = 'semua' | 'sembako' | 'kue' | 'pulsa' | 'brilink' | 'pindah';
type AssetFilter = 'semua' | AssetId;

const DATE_CHIPS: readonly { id: DateFilter; label: string }[] = [
  { id: 'semua', label: 'Semua Tanggal' },
  { id: 'hari-ini', label: 'Hari Ini' },
  { id: 'minggu-ini', label: 'Minggu Ini' },
];

const TYPE_CHIPS: readonly { id: TypeFilter; label: string }[] = [
  { id: 'semua', label: 'Semua Jenis' },
  { id: 'sembako', label: 'Sembako' },
  { id: 'kue', label: 'Kue' },
  { id: 'pulsa', label: 'Pulsa' },
  { id: 'brilink', label: 'BRILink' },
  { id: 'pindah', label: 'Pindah Saldo' },
];

const ASSET_CHIPS: readonly { id: AssetFilter; label: string }[] = [
  { id: 'semua', label: 'Semua Aset' },
  { id: 'cash', label: 'Cash' },
  { id: 'bri', label: 'BRI' },
  { id: 'jolona', label: 'JOLONA' },
];

function matchesTypeFilter(tx: TransactionRecord, filter: TypeFilter): boolean {
  if (filter === 'semua') return true;
  if (filter === 'pindah') return tx.type === 'transfer_asset';
  return tx.businessLine === filter;
}

function RowAvatar({ tx }: { tx: TransactionRecord }) {
  if (
    tx.imageUrl ||
    tx.type === 'sale_sembako' ||
    tx.type === 'stock_in' ||
    tx.type === 'cake_order'
  ) {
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
  if (tx.type === 'transfer_asset') {
    return (
      <div className="w-10 h-10 rounded-full bg-primary-container text-primary flex items-center justify-center shrink-0">
        <ArrowLeftRight className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
      </div>
    );
  }
  if (tx.type === 'pulsa') {
    return (
      <div className="w-10 h-10 rounded-full bg-income-container text-on-income-container flex items-center justify-center shrink-0">
        <Smartphone className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
      </div>
    );
  }
  if (tx.type === 'brilink') {
    return (
      <div className="w-10 h-10 rounded-full bg-income-container text-on-income-container flex items-center justify-center shrink-0">
        <Landmark className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
      </div>
    );
  }
  if (tx.type === 'debt_payment') {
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
  }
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

export function RiwayatLengkapPage() {
  const transactions = useLiveQuery(
    () => db.transactions.orderBy('timestamp').reverse().toArray(),
    [],
    [],
  );

  const [query, setQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<DateFilter>('semua');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('semua');
  const [assetFilter, setAssetFilter] = useState<AssetFilter>('semua');
  const [selectedTx, setSelectedTx] = useState<TransactionRecord | null>(null);
  const { toastMessage, showToast } = useToast();

  const normalizedQuery = query.trim().toLowerCase();

  const groupedRows = useMemo(() => {
    const startOfToday = getStartOfDayMs(new Date());
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const startOfWeek = getStartOfDayMs(sevenDaysAgo);

    const filtered = transactions.filter((tx) => {
      const matchDate =
        dateFilter === 'semua' ||
        (dateFilter === 'hari-ini' && tx.timestamp >= startOfToday) ||
        (dateFilter === 'minggu-ini' && tx.timestamp >= startOfWeek);

      const matchType = matchesTypeFilter(tx, typeFilter);

      const matchAsset =
        assetFilter === 'semua' || (tx.assetDeltas[assetFilter] ?? 0) !== 0;

      const matchQuery =
        !normalizedQuery ||
        tx.title.toLowerCase().includes(normalizedQuery) ||
        tx.note.toLowerCase().includes(normalizedQuery) ||
        (tx.recordedByName ?? '').toLowerCase().includes(normalizedQuery) ||
        getTransactionAssetSubtitle(tx).toLowerCase().includes(normalizedQuery);

      return matchDate && matchType && matchAsset && matchQuery;
    });

    const groups = new Map<string, TransactionRecord[]>();
    for (const tx of filtered) {
      const heading = formatDateGroupHeading(tx.timestamp);
      const list = groups.get(heading) ?? [];
      list.push(tx);
      groups.set(heading, list);
    }
    return Array.from(groups.entries());
  }, [transactions, dateFilter, typeFilter, assetFilter, normalizedQuery]);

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

  const chipClass = (active: boolean) =>
    [
      'min-h-[40px] px-gutter-md rounded-full font-label text-label-md shrink-0 transition-colors duration-state-change',
      active
        ? 'bg-primary text-on-primary'
        : 'bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:bg-surface-container',
    ].join(' ');

  return (
    <SubPageLayout title="Riwayat Lengkap">
      <ToastNotice message={toastMessage} />

      {/* Search Bar */}
      <div className="relative">
        <Search
          className="w-5 h-5 text-on-surface-variant absolute left-gutter-lg top-1/2 -translate-y-1/2 pointer-events-none"
          strokeWidth={2}
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari transaksi..."
          className="w-full min-h-[48px] pl-12 pr-gutter-lg py-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-primary"
        />
      </div>

      {/* Horizontal Scrollable Filter Chips */}
      <section aria-label="Filter Riwayat" className="flex flex-col gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs">
          {DATE_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setDateFilter(chip.id)}
              className={chipClass(dateFilter === chip.id)}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs">
          {TYPE_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setTypeFilter(chip.id)}
              className={chipClass(typeFilter === chip.id)}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs">
          {ASSET_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setAssetFilter(chip.id)}
              className={chipClass(assetFilter === chip.id)}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </section>

      {/* Helper Cue */}
      <div className="bg-primary-container rounded-md px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
        <Info className="w-4 h-4 text-primary shrink-0" strokeWidth={2} aria-hidden="true" />
        <p className="font-label text-label-md text-on-primary-container">
          Ketuk baris transaksi untuk Edit atau Hapus.
        </p>
      </div>

      {/* Grouped Transactions */}
      {groupedRows.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-lg p-gutter-xl shadow-card border border-outline-variant/60 text-center flex flex-col gap-gutter-xs">
          <p className="font-title text-title-md text-on-surface">
            {transactions.length === 0
              ? 'Belum ada riwayat transaksi'
              : 'Tidak ada transaksi yang cocok'}
          </p>
          <p className="font-body text-body-md text-on-surface-variant">
            {transactions.length === 0
              ? 'Semua transaksi dari Etalase dan Aset akan otomatis tercatat di sini.'
              : 'Coba ubah filter atau kata kunci pencarian.'}
          </p>
        </div>
      ) : (
        groupedRows.map(([heading, items]) => (
          <section
            key={heading}
            aria-label={heading}
            className="flex flex-col gap-gutter-sm"
          >
            <h2 className="font-label text-label-md text-on-surface-variant px-gutter-xs">
              {heading}
            </h2>
            <div className="bg-surface-container-lowest rounded-lg shadow-card border border-outline-variant/60 overflow-hidden">
              <ul className="divide-y divide-outline-variant">
                {items.map((tx) => {
                  const display = getTransactionDisplayAmount(tx);
                  const amountClass =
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
                          <RowAvatar tx={tx} />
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
                            amountClass,
                          ].join(' ')}
                        >
                          {display.formatted}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        ))
      )}

      {/* Detail / Edit / Hapus Sheet */}
      <DetailRiwayatSheet
        open={sheetItem !== null}
        item={sheetItem}
        onClose={() => setSelectedTx(null)}
        onEditSave={handleEditSave}
        onDeleteConfirm={handleDeleteConfirm}
      />
    </SubPageLayout>
  );
}
