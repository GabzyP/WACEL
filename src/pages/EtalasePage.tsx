import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Minus, Plus, Search } from 'lucide-react';
import {
  PesananKueSheet,
  StokConfirmSheet,
  type PesananKuePayload,
  type SelectedStokItem,
  type StokConfirmPayload,
} from '@/components/sheets';
import { MediaThumb } from '@/components/ui/MediaThumb';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { db, type ProductRecord } from '@/db';
import {
  applyDirectQuantityInput,
  applyStepperStep,
  deriveActiveMode,
  getStepperControlState,
  type EtalaseCartMode,
} from '@/lib/etalaseStepper';
import { formatRupiah } from '@/lib/format';
import { useToast } from '@/lib/useToast';
import {
  recordCakeOrder,
  recordSembakoStockIn,
  recordSembakoStockOut,
} from '@/services';

type EtalaseFilter = 'semua' | 'sembako' | 'kue';

const FILTER_TABS: readonly { id: EtalaseFilter; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'sembako', label: 'Sembako' },
  { id: 'kue', label: 'Kue' },
];

function getStockBadge(product: ProductRecord) {
  const stock = product.stock ?? 0;
  if (stock <= 0) {
    return {
      label: 'Habis',
      className: 'bg-expense-container text-on-expense-container',
    };
  }
  if (stock <= product.minStockAlert) {
    return {
      label: 'Stok menipis',
      className: 'bg-warning-container text-on-warning-container',
    };
  }
  return {
    label: `Stok: ${stock}`,
    className: 'bg-surface-container text-on-surface-variant',
  };
}

export function EtalasePage() {
  const products = useLiveQuery(
    async () => {
      const list = await db.products.toArray();
      return list.sort((a, b) => a.createdAt - b.createdAt);
    },
    [],
    [],
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<EtalaseFilter>('semua');
  // Negatif = Stok Keluar (penjualan), Positif = Stok Masuk (kulakan), 0 = netral
  const [deltas, setDeltas] = useState<Record<string, number>>({});
  const [draftInputs, setDraftInputs] = useState<Record<string, string>>({});
  const focusedModeRef = useRef<EtalaseCartMode>(null);
  const [confirmSheetOpen, setConfirmSheetOpen] = useState(false);
  const [selectedKue, setSelectedKue] = useState<ProductRecord | null>(null);
  const { toastMessage, showToast } = useToast();

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const sembakoProducts = useMemo(
    () => products.filter((p) => p.type === 'sembako'),
    [products],
  );

  const kueProducts = useMemo(
    () => products.filter((p) => p.type === 'kue'),
    [products],
  );

  const filteredSembako = useMemo(() => {
    if (activeFilter === 'kue') return [];
    return sembakoProducts.filter(
      (item) =>
        !normalizedQuery ||
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery),
    );
  }, [sembakoProducts, activeFilter, normalizedQuery]);

  const filteredKue = useMemo(() => {
    if (activeFilter === 'sembako') return [];
    return kueProducts.filter(
      (item) =>
        !normalizedQuery ||
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery),
    );
  }, [kueProducts, activeFilter, normalizedQuery]);

  const activeMode = useMemo(() => deriveActiveMode(deltas), [deltas]);

  const stepQty = (product: ProductRecord, step: -1 | 1) => {
    const stock = product.stock ?? 0;
    setDeltas((prev) => applyStepperStep(prev, product.id, stock, step));
    setDraftInputs((prev) => {
      if (!(product.id in prev)) return prev;
      const next = { ...prev };
      delete next[product.id];
      return next;
    });
  };

  const handleDirectInputChange = (product: ProductRecord, rawValue: string) => {
    const stock = product.stock ?? 0;

    if (rawValue === '') {
      setDraftInputs((prev) => ({ ...prev, [product.id]: '' }));
      setDeltas((prev) => {
        if (!(product.id in prev)) return prev;
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
      return;
    }

    const parsed = Number(rawValue);
    if (Number.isNaN(parsed)) return;

    const preferredMode = focusedModeRef.current;
    setDeltas((prev) =>
      applyDirectQuantityInput(prev, product.id, stock, parsed, preferredMode),
    );
    setDraftInputs((prev) => {
      if (!(product.id in prev)) return prev;
      const next = { ...prev };
      delete next[product.id];
      return next;
    });
  };

  const handleDirectInputBlur = (productId: string) => {
    focusedModeRef.current = null;
    setDraftInputs((prev) => {
      if (!(productId in prev)) return prev;
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  };

  const selectionSummary = useMemo(() => {
    const items: SelectedStokItem[] = [];
    let totalCount = 0;
    let totalSalesRp = 0;

    for (const product of sembakoProducts) {
      const rawDelta = deltas[product.id] ?? 0;
      if (rawDelta !== 0) {
        const count = Math.abs(rawDelta);
        totalCount += count;
        totalSalesRp += count * product.price;
        items.push({ product, count });
      }
    }

    const confirmMode: 'stock_in' | 'stock_out' =
      activeMode === 'in' ? 'stock_in' : 'stock_out';

    return {
      items,
      totalCount,
      totalSalesRp,
      mode: confirmMode,
    };
  }, [sembakoProducts, deltas, activeMode]);

  const handleConfirmStok = async (payload: StokConfirmPayload) => {
    const txItems = payload.items.map(({ product, count }) => ({
      productId: product.id,
      productName: product.name,
      quantity: count,
      unitPrice: product.price,
    }));
    const firstImage = payload.items[0]?.product.imageUrl;

    if (payload.mode === 'stock_out') {
      await recordSembakoStockOut({
        items: txItems,
        assetId: payload.assetId,
        note: payload.note,
        imageUrl: firstImage,
      });
      showToast(`Stok keluar disimpan (${formatRupiah(payload.totalAmount)})`);
    } else {
      await recordSembakoStockIn({
        items: txItems,
        totalReceiptAmount: payload.totalAmount,
        assetId: payload.assetId,
        note: payload.note,
        imageUrl: firstImage,
      });
      showToast(`Stok masuk disimpan (${formatRupiah(payload.totalAmount)})`);
    }

    setConfirmSheetOpen(false);
    setDeltas({});
    setDraftInputs({});
  };

  const handleSaveKueOrder = async (payload: PesananKuePayload) => {
    await recordCakeOrder({
      productId: payload.kue.id,
      productName: payload.kue.name,
      customerName: payload.customerName,
      quantity: payload.quantity,
      pickupDate: payload.pickupDate,
      totalPrice: payload.totalPrice,
      dpAmount: payload.dpAmount,
      receiverAssetId: payload.receiverAsset,
      note: payload.note,
      imageUrl: payload.kue.imageUrl,
    });
    setSelectedKue(null);
    showToast(`Pesanan ${payload.kue.name} untuk ${payload.customerName} disimpan`);
  };

  const hasSelection = selectionSummary.totalCount > 0;

  return (
    <div
      className={[
        'flex flex-col gap-section',
        hasSelection ? 'pb-20' : '',
      ].join(' ')}
    >
      <ToastNotice message={toastMessage} />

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
              const stock = product.stock ?? 0;
              const rawQty = deltas[product.id] ?? 0;
              const { isMinusDisabled, isPlusDisabled, isInputDisabled } =
                getStepperControlState(rawQty, stock, activeMode);
              const displayInputValue =
                product.id in draftInputs
                  ? draftInputs[product.id]
                  : String(Math.abs(rawQty));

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

                  {/* Stepper only: -, input angka jumlah, + (tanpa tombol konfirmasi di kartu) */}
                  <div className="flex items-center justify-between gap-gutter-xs pt-gutter-sm border-t border-outline-variant">
                    <button
                      type="button"
                      disabled={isMinusDisabled}
                      aria-label={`Kurangi jumlah ${product.name}`}
                      onClick={() => stepQty(product, -1)}
                      className={[
                        'w-11 h-11 shrink-0 rounded-sm inline-flex items-center justify-center',
                        isMinusDisabled
                          ? 'bg-surface-container text-on-surface-variant opacity-40 cursor-not-allowed'
                          : 'bg-surface-container text-on-surface hover:bg-surface-container-high active:scale-95 transition-transform duration-state-change',
                      ].join(' ')}
                    >
                      <Minus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                    </button>

                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={activeMode === 'out' ? stock : undefined}
                      disabled={isInputDisabled}
                      aria-label={`Jumlah ${product.name}`}
                      value={displayInputValue}
                      onFocus={(event) => {
                        focusedModeRef.current = activeMode;
                        event.currentTarget.select();
                      }}
                      onChange={(event) =>
                        handleDirectInputChange(product, event.target.value)
                      }
                      onBlur={() => handleDirectInputBlur(product.id)}
                      className={[
                        'w-full min-w-0 flex-1 h-11 px-1 text-center rounded-sm bg-transparent border border-transparent focus:border-primary focus:bg-surface-container-low focus:ring-0 focus:outline-none font-title text-title-md tabular-nums no-number-spinner disabled:opacity-40 disabled:cursor-not-allowed',
                        qtyColorClass,
                      ].join(' ')}
                    />

                    <button
                      type="button"
                      disabled={isPlusDisabled}
                      aria-label={`Tambah jumlah ${product.name}`}
                      onClick={() => stepQty(product, 1)}
                      className={[
                        'w-11 h-11 shrink-0 rounded-sm inline-flex items-center justify-center',
                        isPlusDisabled
                          ? 'bg-surface-container text-on-surface-variant opacity-40 cursor-not-allowed'
                          : 'bg-primary-container text-primary hover:bg-primary hover:text-on-primary active:scale-95 transition-colors duration-state-change',
                      ].join(' ')}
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

      {/* Empty Search / Catalog Result */}
      {filteredSembako.length === 0 && filteredKue.length === 0 && (
        <div className="bg-surface-container-lowest rounded-lg p-gutter-xl shadow-card border border-outline-variant/60 text-center flex flex-col items-center gap-gutter-sm">
          <p className="font-title text-title-md text-on-surface">
            {products.length === 0
              ? 'Etalase masih kosong'
              : 'Produk tidak ditemukan'}
          </p>
          <p className="font-body text-body-md text-on-surface-variant">
            {products.length === 0
              ? 'Tambahkan produk sembako atau kue pesanan agar muncul di Etalase.'
              : 'Coba kata kunci lain atau tambahkan produk baru di Kelola Produk.'}
          </p>
          <Link
            to="/lainnya/kelola-produk"
            className="mt-gutter-xs min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs"
          >
            <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            <span>Kelola Produk</span>
          </Link>
        </div>
      )}

      {/* Wide Floating Confirmation Button (above bottom nav) */}
      {hasSelection && activeMode !== null && (
        <div className="fixed bottom-[88px] left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[398px] z-20">
          <button
            type="button"
            onClick={() => setConfirmSheetOpen(true)}
            className="w-full min-h-[52px] px-gutter-xl py-gutter-md rounded-lg bg-primary text-on-primary shadow-[0_8px_24px_rgba(29,78,216,0.3)] hover:bg-on-primary-container active:scale-[0.98] transition-transform duration-state-change font-title text-title-md flex items-center justify-center gap-gutter-sm"
          >
            <CheckCircle2 className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
            <span>
              {activeMode === 'in'
                ? `Konfirmasi Stok Masuk (${selectionSummary.totalCount} barang)`
                : `Konfirmasi Stok Keluar (${selectionSummary.totalCount} barang)`}
            </span>
          </button>
        </div>
      )}

      {/* Bottom Sheet 1: Konfirmasi Stok Keluar / Stok Masuk */}
      <StokConfirmSheet
        open={confirmSheetOpen}
        onClose={() => setConfirmSheetOpen(false)}
        mode={selectionSummary.mode}
        items={selectionSummary.items}
        totalSalesRp={selectionSummary.totalSalesRp}
        onConfirm={handleConfirmStok}
      />

      {/* Bottom Sheet 2: Pesanan Kue Baru */}
      <PesananKueSheet
        open={selectedKue !== null}
        kue={selectedKue}
        onClose={() => setSelectedKue(null)}
        onSave={handleSaveKueOrder}
      />
    </div>
  );
}
