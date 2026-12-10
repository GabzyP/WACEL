import { useMemo, useState } from 'react';
import { CheckCircle2, Minus, Plus, Search } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { MediaThumb } from '@/components/ui/MediaThumb';
import {
  KUE_PRODUCTS_MOCK,
  SEMBAKO_PRODUCTS_MOCK,
  type AssetId,
  type KueProductMock,
  type SembakoProductMock,
} from '@/data/mockData';
import { formatRupiah } from '@/lib/format';

type EtalaseFilter = 'semua' | 'sembako' | 'kue';

const FILTER_TABS: readonly { id: EtalaseFilter; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'sembako', label: 'Sembako' },
  { id: 'kue', label: 'Kue' },
];

const ASSET_OPTIONS: readonly { id: AssetId; label: string }[] = [
  { id: 'cash', label: 'Cash' },
  { id: 'bri', label: 'BRI' },
  { id: 'jolona', label: 'JOLONA' },
];

function getStockBadge(product: SembakoProductMock) {
  if (product.stock <= 0) {
    return {
      label: 'Habis',
      className: 'bg-expense-container text-on-expense-container',
    };
  }
  if (product.stock <= product.minStockAlert) {
    return {
      label: 'Stok menipis',
      className: 'bg-warning-container text-on-warning-container',
    };
  }
  return {
    label: `Stok: ${product.stock}`,
    className: 'bg-surface-container text-on-surface-variant',
  };
}

export function EtalasePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<EtalaseFilter>('semua');
  // Negatif = Stok Keluar (penjualan), Positif = Stok Masuk (kulakan)
  const [deltas, setDeltas] = useState<Record<string, number>>({});
  const [confirmSheetOpen, setConfirmSheetOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<AssetId>('cash');
  const [strukTotal, setStrukTotal] = useState('');
  const [notes, setNotes] = useState('');

  // Bottom sheet pesanan kue
  const [selectedKue, setSelectedKue] = useState<KueProductMock | null>(null);
  const [kueAsset, setKueAsset] = useState<AssetId>('cash');

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredSembako = useMemo(() => {
    if (activeFilter === 'kue') return [];
    return SEMBAKO_PRODUCTS_MOCK.filter(
      (item) =>
        !normalizedQuery ||
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery),
    );
  }, [activeFilter, normalizedQuery]);

  const filteredKue = useMemo(() => {
    if (activeFilter === 'sembako') return [];
    return KUE_PRODUCTS_MOCK.filter(
      (item) =>
        !normalizedQuery ||
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery),
    );
  }, [activeFilter, normalizedQuery]);

  const stepQty = (product: SembakoProductMock, step: -1 | 1) => {
    setDeltas((prev) => {
      const current = prev[product.id] ?? 0;
      let next = current + step;
      if (step < 0 && product.stock === 0 && next < 0) return prev;
      if (next < -product.stock) next = -product.stock;

      const updated = { ...prev };
      if (next === 0) {
        delete updated[product.id];
      } else {
        updated[product.id] = next;
      }
      return updated;
    });
  };

  const selectionSummary = useMemo(() => {
    const items: { product: SembakoProductMock; rawDelta: number; count: number }[] =
      [];
    let totalCount = 0;
    let totalSalesRp = 0;
    let direction: -1 | 1 = -1;

    for (const product of SEMBAKO_PRODUCTS_MOCK) {
      const rawDelta = deltas[product.id] ?? 0;
      if (rawDelta !== 0) {
        const count = Math.abs(rawDelta);
        totalCount += count;
        totalSalesRp += count * product.price;
        direction = rawDelta < 0 ? -1 : 1;
        items.push({ product, rawDelta, count });
      }
    }

    const isStockOut = items.every((item) => item.rawDelta < 0);

    return {
      items,
      totalCount,
      totalSalesRp,
      direction,
      isStockOut,
    };
  }, [deltas]);

  const handleSaveConfirm = () => {
    setConfirmSheetOpen(false);
    setDeltas({});
    setStrukTotal('');
    setNotes('');
  };

  const hasSelection = selectionSummary.totalCount > 0;

  return (
    <div
      className={[
        'flex flex-col gap-section',
        hasSelection ? 'pb-20' : '',
      ].join(' ')}
    >
      {/* Search Input */}
      <div className="relative">
        <Search
          className="w-5 h-5 text-on-surface-variant absolute left-gutter-lg top-1/2 -translate-y-1/2 pointer-events-none"
          strokeWidth={2}
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Cari sembako atau kue..."
          className="w-full min-h-[48px] pl-12 pr-gutter-lg py-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-primary"
        />
      </div>

      {/* Category Filter Pills: Semua / Sembako / Kue */}
      <div>
        <div
          role="tablist"
          aria-label="Kategori etalase"
          className="flex items-center gap-gutter-sm"
        >
          {FILTER_TABS.map((tab) => {
            const isSelected = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => setActiveFilter(tab.id)}
                className={[
                  'min-h-[44px] px-gutter-lg py-gutter-sm rounded-full transition-colors duration-state-change shrink-0',
                  isSelected
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:bg-surface-container',
                ].join(' ')}
              >
                <span className="font-label text-label-lg">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 1: Produk Sembako (2-column grid) */}
      {activeFilter !== 'kue' && filteredSembako.length > 0 && (
        <section
          aria-label="Produk Sembako"
          className="flex flex-col gap-gutter-md"
        >
          <h2 className="font-headline text-headline-md text-on-surface">
            Warung
          </h2>

          <div className="grid grid-cols-2 gap-gutter-md items-stretch">
            {filteredSembako.map((product) => {
              const badge = getStockBadge(product);
              const rawQty = deltas[product.id] ?? 0;
              const isMinusDisabled =
                product.stock === 0 || rawQty <= -product.stock;

              const qtyColorClass =
                rawQty < 0
                  ? 'text-expense'
                  : rawQty > 0
                    ? 'text-income'
                    : 'text-on-surface';

              return (
                <article
                  key={product.id}
                  className="bg-surface-container-lowest rounded-lg p-gutter-md shadow-card border border-outline-variant/60 flex flex-col justify-between gap-gutter-sm h-full"
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <MediaThumb
                      src={product.imageUrl}
                      alt={product.name}
                      fallbackKind="sembako"
                      className="w-full aspect-[4/3] rounded-sm"
                      iconClassName="w-8 h-8"
                    />
                    <div className="flex flex-col gap-gutter-xs">
                      <h3 className="font-title text-title-md text-on-surface leading-snug">
                        {product.name}
                      </h3>
                      <p className="font-body text-label-md text-on-surface-variant line-clamp-2">
                        {product.description}
                      </p>
                      <p className="font-title text-title-md text-primary tabular-nums">
                        {formatRupiah(product.price)}
                      </p>
                      <div>
                        <span
                          className={[
                            'inline-block px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm',
                            badge.className,
                          ].join(' ')}
                        >
                          {badge.label}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Stepper only: -, angka jumlah, + (tanpa tombol konfirmasi di kartu) */}
                  <div className="flex items-center justify-between gap-gutter-xs pt-gutter-sm border-t border-outline-variant">
                    <button
                      type="button"
                      disabled={isMinusDisabled}
                      aria-label={`Kurangi stok ${product.name}`}
                      onClick={() => stepQty(product, -1)}
                      className={[
                        'w-11 h-11 rounded-sm inline-flex items-center justify-center',
                        isMinusDisabled
                          ? 'bg-surface-container text-on-surface-variant opacity-40 cursor-not-allowed'
                          : 'bg-surface-container text-on-surface hover:bg-surface-container-high active:scale-95 transition-transform duration-state-change',
                      ].join(' ')}
                    >
                      <Minus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                    </button>

                    <span
                      className={[
                        'font-title text-title-md tabular-nums',
                        qtyColorClass,
                      ].join(' ')}
                    >
                      {Math.abs(rawQty)}
                    </span>

                    <button
                      type="button"
                      aria-label={`Tambah stok ${product.name}`}
                      onClick={() => stepQty(product, 1)}
                      className="w-11 h-11 rounded-sm bg-primary-container text-primary hover:bg-primary hover:text-on-primary active:scale-95 transition-colors duration-state-change inline-flex items-center justify-center"
                    >
                      <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Section 2: Kue Pesanan (2-column grid, TANPA label stok & TANPA +/-) */}
      {activeFilter !== 'sembako' && filteredKue.length > 0 && (
        <section
          aria-label="Kue Pesanan"
          className={[
            'flex flex-col gap-gutter-md',
            activeFilter === 'semua' && filteredSembako.length > 0
              ? 'pt-gutter-sm border-t border-outline-variant'
              : '',
          ].join(' ')}
        >
          <h2 className="font-headline text-headline-md text-on-surface">
            Pesanan Kue
          </h2>

          <div className="grid grid-cols-2 gap-gutter-md items-stretch">
            {filteredKue.map((kue) => (
              <article
                key={kue.id}
                className="bg-surface-container-lowest rounded-lg p-gutter-md shadow-card border border-outline-variant/60 flex flex-col justify-between gap-gutter-sm h-full"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <MediaThumb
                    src={kue.imageUrl}
                    alt={kue.name}
                    fallbackKind="kue"
                    className="w-full aspect-[4/3] rounded-sm"
                    iconClassName="w-8 h-8"
                  />
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-title text-title-md text-on-surface leading-snug">
                      {kue.name}
                    </h3>
                    <p className="font-body text-label-md text-on-surface-variant line-clamp-2">
                      {kue.description}
                    </p>
                    <p className="font-title text-title-md text-primary tabular-nums">
                      {formatRupiah(kue.price)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedKue(kue)}
                  className="w-full min-h-[44px] rounded-md bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary active:scale-[0.98] transition-colors duration-state-change font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs"
                >
                  <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                  <span>Pesanan</span>
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Empty Search Result */}
      {filteredSembako.length === 0 && filteredKue.length === 0 && (
        <div className="bg-surface-container-lowest rounded-lg p-gutter-xl shadow-card border border-outline-variant/60 text-center flex flex-col gap-gutter-xs">
          <p className="font-title text-title-md text-on-surface">
            Produk tidak ditemukan
          </p>
          <p className="font-body text-body-md text-on-surface-variant">
            Coba kata kunci lain untuk mencari sembako atau kue pesanan.
          </p>
        </div>
      )}

      {/* Wide Floating Confirmation Button (above bottom nav) */}
      {hasSelection && (
        <div className="fixed bottom-[88px] left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[398px] z-20">
          <button
            type="button"
            onClick={() => setConfirmSheetOpen(true)}
            className="w-full min-h-[52px] px-gutter-xl py-gutter-md rounded-lg bg-primary text-on-primary shadow-[0_8px_24px_rgba(29,78,216,0.3)] hover:bg-on-primary-container active:scale-[0.98] transition-transform duration-state-change font-title text-title-md flex items-center justify-center gap-gutter-sm"
          >
            <CheckCircle2 className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
            <span>
              {selectionSummary.isStockOut
                ? `Konfirmasi Stok Keluar (${selectionSummary.totalCount} barang)`
                : `Konfirmasi Stok Masuk (${selectionSummary.totalCount} barang)`}
            </span>
          </button>
        </div>
      )}

      {/* Confirmation Bottom Sheet (Stok Keluar / Stok Masuk) */}
      <BottomSheet
        open={confirmSheetOpen}
        onClose={() => setConfirmSheetOpen(false)}
        title={
          selectionSummary.isStockOut
            ? 'Konfirmasi Stok Keluar'
            : 'Konfirmasi Stok Masuk'
        }
      >
        <div className="bg-surface-container-low rounded-md p-gutter-md flex flex-col gap-gutter-sm divide-y divide-outline-variant">
          {selectionSummary.items.map(({ product, count }) => (
            <div
              key={product.id}
              className="flex items-center justify-between pt-gutter-xs first:pt-0 gap-gutter-sm"
            >
              <span className="font-body text-body-md text-on-surface">
                {product.name} × {count}
              </span>
              <span className="font-title text-title-md text-on-surface tabular-nums shrink-0">
                {formatRupiah(count * product.price)}
              </span>
            </div>
          ))}
        </div>

        {selectionSummary.isStockOut ? (
          <div className="flex items-center justify-between bg-income-container rounded-md px-gutter-lg py-gutter-md">
            <span className="font-label text-label-lg text-on-income-container">
              Total Penjualan
            </span>
            <span className="font-headline text-headline-md text-on-income-container tabular-nums">
              {formatRupiah(selectionSummary.totalSalesRp)}
            </span>
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="input-struk"
              className="font-label text-label-lg text-on-surface"
            >
              Total Belanja Sesuai Struk
            </label>
            <input
              id="input-struk"
              type="number"
              inputMode="numeric"
              value={strukTotal}
              onChange={(event) => setStrukTotal(event.target.value)}
              placeholder="Contoh: 250000"
              className="w-full min-h-[48px] px-gutter-lg py-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant text-title-md text-on-surface tabular-nums focus:border-primary focus:ring-primary"
            />
          </div>
        )}

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-lg text-on-surface">
            Pilih Aset <span className="text-expense">*</span>
          </span>
          <div className="grid grid-cols-3 gap-gutter-sm">
            {ASSET_OPTIONS.map((asset) => {
              const isSelected = selectedAsset === asset.id;
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => setSelectedAsset(asset.id)}
                  className={[
                    'min-h-[48px] rounded-md font-label text-label-lg transition-colors duration-state-change',
                    isSelected
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container text-on-surface hover:bg-surface-container-high',
                  ].join(' ')}
                >
                  {asset.label}
                </button>
              );
            })}
          </div>
          <p
            className={[
              'font-label text-label-md mt-gutter-xs',
              selectionSummary.isStockOut ? 'text-income' : 'text-expense',
            ].join(' ')}
          >
            {selectionSummary.isStockOut
              ? 'Saldo aset terpilih akan bertambah'
              : 'Saldo aset terpilih akan berkurang'}
          </p>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <input
            type="text"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Tambahkan catatan…"
            className="w-full min-h-[48px] px-gutter-lg py-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-primary"
          />
        </div>

        <div className="grid grid-cols-2 gap-gutter-md">
          <button
            type="button"
            onClick={() => setConfirmSheetOpen(false)}
            className="min-h-[52px] rounded-md bg-surface-container text-on-surface hover:bg-surface-container-high font-label text-label-lg"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSaveConfirm}
            className="min-h-[52px] rounded-md bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg shadow-sm"
          >
            Simpan Transaksi
          </button>
        </div>
      </BottomSheet>

      {/* Bottom Sheet: Catat Pesanan Kue */}
      <BottomSheet
        open={selectedKue !== null}
        onClose={() => setSelectedKue(null)}
        title={selectedKue ? `Pesanan: ${selectedKue.name}` : 'Catat Pesanan Kue'}
        subtitle={selectedKue ? formatRupiah(selectedKue.price) : undefined}
      >
        <div className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="kue-pemesan"
              className="font-label text-label-md text-on-surface"
            >
              Nama Pemesan
            </label>
            <input
              id="kue-pemesan"
              type="text"
              placeholder="Contoh: Ibu Dewi"
              className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="kue-qty"
                className="font-label text-label-md text-on-surface"
              >
                Jumlah
              </label>
              <input
                id="kue-qty"
                type="number"
                min={1}
                defaultValue={1}
                className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="kue-tanggal"
                className="font-label text-label-md text-on-surface"
              >
                Tanggal Ambil
              </label>
              <input
                id="kue-tanggal"
                type="date"
                className="w-full min-h-[48px] px-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-md tabular-nums focus:border-primary focus:ring-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="kue-total"
                className="font-label text-label-md text-on-surface"
              >
                Total Harga
              </label>
              <input
                id="kue-total"
                type="number"
                inputMode="numeric"
                defaultValue={selectedKue?.price ?? 0}
                className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="kue-dp"
                className="font-label text-label-md text-on-surface"
              >
                Uang Muka (DP)
              </label>
              <input
                id="kue-dp"
                type="number"
                inputMode="numeric"
                placeholder="Contoh: 50000"
                className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
              />
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">
              Aset Penerima
            </span>
            <div className="grid grid-cols-3 gap-gutter-sm">
              {ASSET_OPTIONS.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => setKueAsset(asset.id)}
                  className={[
                    'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
                    kueAsset === asset.id
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container text-on-surface',
                  ].join(' ')}
                >
                  {asset.label}
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            placeholder="Catatan rasa, tulisan, atau jam ambil…"
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md focus:border-primary focus:ring-primary"
          />

          <div className="grid grid-cols-2 gap-gutter-md">
            <button
              type="button"
              onClick={() => setSelectedKue(null)}
              className="min-h-[52px] rounded-md bg-surface-container text-on-surface font-label text-label-lg"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => setSelectedKue(null)}
              className="min-h-[52px] rounded-md bg-primary text-on-primary font-label text-label-lg shadow-sm"
            >
              Simpan Pesanan
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
