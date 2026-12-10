import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Info,
  Landmark,
  Search,
  Smartphone,
} from 'lucide-react';
import { SubPageLayout } from '@/components/layout/SubPageLayout';
import {
  DetailRiwayatSheet,
  type HistoryEditPayload,
  type HistorySheetItem,
} from '@/components/sheets';
import { MediaThumb } from '@/components/ui/MediaThumb';
import { ToastNotice } from '@/components/ui/ToastNotice';
import {
  KUE_PRODUCTS_MOCK,
  SEMBAKO_PRODUCTS_MOCK,
  type AmountTone,
} from '@/data/mockData';
import { formatRupiah } from '@/lib/format';
import { useToast } from '@/lib/useToast';

type DateFilter = 'semua' | 'hari-ini' | 'minggu-ini';
type TypeFilter = 'semua' | 'sembako' | 'kue' | 'pulsa' | 'brilink' | 'pindah';
type AssetFilter = 'semua' | 'cash' | 'bri' | 'jolona';

interface FullHistoryRow {
  id: string;
  dateBucket: 'hari-ini' | 'minggu-ini';
  dateHeading: string;
  type: Exclude<TypeFilter, 'semua'>;
  assets: ('cash' | 'bri' | 'jolona')[];
  title: string;
  time: string;
  assetLabel: string;
  amount: number;
  amountTone: AmountTone;
  imageUrl?: string;
  iconType?: 'landmark' | 'transfer' | 'smartphone';
  fallbackKind?: 'sembako' | 'kue';
}

const INITIAL_HISTORY: FullHistoryRow[] = [
  {
    id: 'hist-1',
    dateBucket: 'hari-ini',
    dateHeading: 'Hari Ini — 9 Des 2026',
    type: 'sembako',
    assets: ['cash'],
    title: 'Jual Beras 5 kg & Telur',
    time: '14:35',
    assetLabel: 'Cash',
    amount: 102000,
    amountTone: 'income',
    imageUrl: SEMBAKO_PRODUCTS_MOCK[0].imageUrl,
    fallbackKind: 'sembako',
  },
  {
    id: 'hist-2',
    dateBucket: 'hari-ini',
    dateHeading: 'Hari Ini — 9 Des 2026',
    type: 'brilink',
    assets: ['bri'],
    title: 'Transfer BRILink (Pak Hendra)',
    time: '14:10',
    assetLabel: 'BRI',
    amount: 10000,
    amountTone: 'income',
    iconType: 'landmark',
  },
  {
    id: 'hist-3',
    dateBucket: 'hari-ini',
    dateHeading: 'Hari Ini — 9 Des 2026',
    type: 'pindah',
    assets: ['bri', 'jolona'],
    title: 'Pindahkan Saldo ke JOLONA',
    time: '13:20',
    assetLabel: 'BRI → JOLONA',
    amount: 500000,
    amountTone: 'neutral',
    iconType: 'transfer',
  },
  {
    id: 'hist-4',
    dateBucket: 'hari-ini',
    dateHeading: 'Hari Ini — 9 Des 2026',
    type: 'kue',
    assets: ['cash'],
    title: 'Lunas Bolu Pandan (2 Loyang)',
    time: '11:45',
    assetLabel: 'Cash',
    amount: 150000,
    amountTone: 'income',
    imageUrl: KUE_PRODUCTS_MOCK[0].imageUrl,
    fallbackKind: 'kue',
  },
  {
    id: 'hist-5',
    dateBucket: 'hari-ini',
    dateHeading: 'Hari Ini — 9 Des 2026',
    type: 'sembako',
    assets: ['cash'],
    title: 'Kulakan Minyak & Gula 1 Dus',
    time: '10:15',
    assetLabel: 'Cash',
    amount: -465000,
    amountTone: 'expense',
    imageUrl: SEMBAKO_PRODUCTS_MOCK[1].imageUrl,
    fallbackKind: 'sembako',
  },
  {
    id: 'hist-6',
    dateBucket: 'hari-ini',
    dateHeading: 'Hari Ini — 9 Des 2026',
    type: 'pulsa',
    assets: ['jolona'],
    title: 'Token PLN 50rb (Bu Rina)',
    time: '09:05',
    assetLabel: 'JOLONA',
    amount: 52500,
    amountTone: 'income',
    iconType: 'smartphone',
  },
  {
    id: 'hist-7',
    dateBucket: 'minggu-ini',
    dateHeading: 'Kemarin — 8 Des 2026',
    type: 'kue',
    assets: ['cash'],
    title: 'Pesanan Risoles Mayo (2 Box)',
    time: '16:20',
    assetLabel: 'Cash',
    amount: 70000,
    amountTone: 'income',
    imageUrl: KUE_PRODUCTS_MOCK[1].imageUrl,
    fallbackKind: 'kue',
  },
  {
    id: 'hist-8',
    dateBucket: 'minggu-ini',
    dateHeading: 'Kemarin — 8 Des 2026',
    type: 'brilink',
    assets: ['bri'],
    title: 'Tarik Tunai BRILink (Pak Budi)',
    time: '14:05',
    assetLabel: 'BRI',
    amount: 5000,
    amountTone: 'income',
    iconType: 'landmark',
  },
  {
    id: 'hist-9',
    dateBucket: 'minggu-ini',
    dateHeading: 'Kemarin — 8 Des 2026',
    type: 'sembako',
    assets: ['cash'],
    title: 'Jual Gas Elpiji 3 kg (2 Tabung)',
    time: '10:40',
    assetLabel: 'Cash',
    amount: 42000,
    amountTone: 'income',
    imageUrl: SEMBAKO_PRODUCTS_MOCK[2].imageUrl,
    fallbackKind: 'sembako',
  },
];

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

function formatRowAmount(row: FullHistoryRow): string {
  if (row.amountTone === 'income') return `+${formatRupiah(Math.abs(row.amount))}`;
  if (row.amountTone === 'expense') return `-${formatRupiah(Math.abs(row.amount))}`;
  return formatRupiah(Math.abs(row.amount));
}

function RowAvatar({ row }: { row: FullHistoryRow }) {
  if (row.imageUrl) {
    return (
      <MediaThumb
        src={row.imageUrl}
        alt={row.title}
        fallbackKind={row.fallbackKind ?? 'sembako'}
        className="w-10 h-10 rounded-full border border-outline-variant/60 shrink-0"
        iconClassName="w-5 h-5"
      />
    );
  }
  if (row.iconType === 'transfer') {
    return (
      <div className="w-10 h-10 rounded-full bg-primary-container text-primary flex items-center justify-center shrink-0">
        <ArrowLeftRight className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
      </div>
    );
  }
  if (row.iconType === 'smartphone') {
    return (
      <div className="w-10 h-10 rounded-full bg-income-container text-on-income-container flex items-center justify-center shrink-0">
        <Smartphone className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className="w-10 h-10 rounded-full bg-income-container text-on-income-container flex items-center justify-center shrink-0">
      <Landmark className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
    </div>
  );
}

export function RiwayatLengkapPage() {
  const [rows, setRows] = useState<FullHistoryRow[]>(INITIAL_HISTORY);
  const [query, setQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<DateFilter>('semua');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('semua');
  const [assetFilter, setAssetFilter] = useState<AssetFilter>('semua');
  const [selectedRow, setSelectedRow] = useState<FullHistoryRow | null>(null);
  const { toastMessage, showToast } = useToast();

  const normalizedQuery = query.trim().toLowerCase();

  const groupedRows = useMemo(() => {
    const filtered = rows.filter((row) => {
      const matchDate =
        dateFilter === 'semua' ||
        row.dateBucket === dateFilter ||
        (dateFilter === 'minggu-ini' && row.dateBucket === 'hari-ini');
      const matchType = typeFilter === 'semua' || row.type === typeFilter;
      const matchAsset =
        assetFilter === 'semua' || row.assets.includes(assetFilter);
      const matchQuery =
        !normalizedQuery ||
        row.title.toLowerCase().includes(normalizedQuery) ||
        row.assetLabel.toLowerCase().includes(normalizedQuery);
      return matchDate && matchType && matchAsset && matchQuery;
    });

    const groups = new Map<string, FullHistoryRow[]>();
    for (const row of filtered) {
      const list = groups.get(row.dateHeading) ?? [];
      list.push(row);
      groups.set(row.dateHeading, list);
    }
    return Array.from(groups.entries());
  }, [rows, dateFilter, typeFilter, assetFilter, normalizedQuery]);

  const sheetItem: HistorySheetItem | null = selectedRow
    ? {
        id: selectedRow.id,
        title: selectedRow.title,
        subtitle: `${selectedRow.time} • ${selectedRow.assetLabel}`,
        amount: selectedRow.amount,
        amountTone: selectedRow.amountTone,
      }
    : null;

  const handleEditSave = (payload: HistoryEditPayload) => {
    setRows((prev) =>
      prev.map((row) =>
        row.id === payload.id
          ? { ...row, title: payload.title, amount: payload.amount }
          : row,
      ),
    );
    showToast('Perubahan riwayat disimpan (simulasi)');
  };

  const handleDeleteConfirm = (id: string) => {
    setRows((prev) => prev.filter((row) => row.id !== id));
    showToast('Riwayat transaksi dihapus (simulasi)');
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
            Tidak ada transaksi yang cocok
          </p>
          <p className="font-body text-body-md text-on-surface-variant">
            Coba ubah filter atau kata kunci pencarian.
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
                {items.map((row) => {
                  const amountClass =
                    row.amountTone === 'income'
                      ? 'text-income'
                      : row.amountTone === 'expense'
                        ? 'text-expense'
                        : 'text-on-surface';

                  return (
                    <li key={row.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedRow(row)}
                        className="w-full text-left px-gutter-lg py-gutter-md min-h-[68px] flex items-center justify-between gap-gutter-md hover:bg-surface-container-low active:bg-surface-container transition-colors duration-state-change"
                      >
                        <div className="flex items-center gap-gutter-md min-w-0">
                          <RowAvatar row={row} />
                          <div className="min-w-0">
                            <p className="font-title text-title-md text-on-surface text-balance">
                              {row.title}
                            </p>
                            <p className="font-body text-body-md text-on-surface-variant">
                              {row.time} • {row.assetLabel}
                            </p>
                          </div>
                        </div>
                        <span
                          className={[
                            'font-title text-title-md tabular-nums shrink-0',
                            amountClass,
                          ].join(' ')}
                        >
                          {formatRowAmount(row)}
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
        onClose={() => setSelectedRow(null)}
        onEditSave={handleEditSave}
        onDeleteConfirm={handleDeleteConfirm}
      />
    </SubPageLayout>
  );
}
