import { useEffect, useState } from 'react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import type { AssetId, SembakoProductMock } from '@/data/mockData';
import { formatRupiah } from '@/lib/format';

export interface SelectedStokItem {
  product: SembakoProductMock;
  count: number;
}

export interface StokConfirmPayload {
  mode: 'stock_out' | 'stock_in';
  items: SelectedStokItem[];
  totalAmount: number;
  assetId: AssetId;
  note: string;
}

export interface StokConfirmSheetProps {
  open: boolean;
  onClose: () => void;
  mode: 'stock_out' | 'stock_in';
  items: SelectedStokItem[];
  totalSalesRp: number;
  onConfirm: (payload: StokConfirmPayload) => void;
}

const ASSET_OPTIONS: readonly { id: AssetId; label: string }[] = [
  { id: 'cash', label: 'Cash' },
  { id: 'bri', label: 'BRI' },
  { id: 'jolona', label: 'JOLONA' },
];

export function StokConfirmSheet({
  open,
  onClose,
  mode,
  items,
  totalSalesRp,
  onConfirm,
}: StokConfirmSheetProps) {
  const [selectedAsset, setSelectedAsset] = useState<AssetId>('cash');
  const [strukTotal, setStrukTotal] = useState('');
  const [note, setNote] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  const isStockOut = mode === 'stock_out';

  useEffect(() => {
    if (open) {
      setSelectedAsset('cash');
      setStrukTotal('');
      setNote('');
      setErrorText(null);
    }
  }, [open, mode]);

  const handleSubmit = () => {
    if (!isStockOut) {
      const parsedStruk = Number(strukTotal);
      if (!strukTotal.trim() || Number.isNaN(parsedStruk) || parsedStruk <= 0) {
        setErrorText('Isi Total Belanja Sesuai Struk terlebih dahulu.');
        return;
      }
      onConfirm({
        mode: 'stock_in',
        items,
        totalAmount: parsedStruk,
        assetId: selectedAsset,
        note: note.trim(),
      });
      return;
    }

    onConfirm({
      mode: 'stock_out',
      items,
      totalAmount: totalSalesRp,
      assetId: selectedAsset,
      note: note.trim(),
    });
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={isStockOut ? 'Konfirmasi Stok Keluar' : 'Konfirmasi Stok Masuk'}
    >
      {/* Selected Items Summary */}
      <div className="bg-surface-container-low rounded-md p-gutter-md flex flex-col gap-gutter-sm divide-y divide-outline-variant">
        {items.map(({ product, count }) => (
          <div
            key={product.id}
            className="flex items-center justify-between pt-gutter-xs first:pt-0 gap-gutter-sm"
          >
            <span className="font-body text-body-md text-on-surface">
              {product.name} × {count}
            </span>
            <span className="font-title text-title-md text-on-surface tabular-nums shrink-0">
              {isStockOut
                ? formatRupiah(count * product.price)
                : `+${count} stok`}
            </span>
          </div>
        ))}
      </div>

      {/* Total Penjualan (Stok Keluar) vs Manual Input Struk (Stok Masuk) */}
      {isStockOut ? (
        <div className="flex items-center justify-between bg-income-container rounded-md px-gutter-lg py-gutter-md">
          <span className="font-label text-label-lg text-on-income-container">
            Total Penjualan
          </span>
          <span className="font-headline text-headline-md text-on-income-container tabular-nums">
            {formatRupiah(totalSalesRp)}
          </span>
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="input-total-struk"
            className="font-label text-label-lg text-on-surface"
          >
            Total Belanja Sesuai Struk <span className="text-expense">*</span>
          </label>
          <div className="relative">
            <span className="font-title text-title-md text-on-surface-variant absolute left-gutter-lg top-1/2 -translate-y-1/2 pointer-events-none">
              Rp
            </span>
            <input
              id="input-total-struk"
              type="number"
              inputMode="numeric"
              min={0}
              value={strukTotal}
              onChange={(event) => {
                setStrukTotal(event.target.value);
                if (errorText) setErrorText(null);
              }}
              placeholder="Contoh: 250000"
              className="w-full min-h-[48px] pl-12 pr-gutter-lg py-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant text-title-md text-on-surface tabular-nums focus:border-primary focus:ring-primary"
            />
          </div>
          {errorText && (
            <p className="font-label text-label-md text-expense">{errorText}</p>
          )}
        </div>
      )}

      {/* Required Asset Selector */}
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
            isStockOut ? 'text-income' : 'text-expense',
          ].join(' ')}
        >
          {isStockOut
            ? 'Saldo aset terpilih akan bertambah'
            : 'Saldo aset terpilih akan berkurang'}
        </p>
      </div>

      {/* Optional Notes */}
      <div className="flex flex-col gap-gutter-xs">
        <input
          type="text"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Tambahkan catatan…"
          className="w-full min-h-[48px] px-gutter-lg py-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-primary"
        />
      </div>

      {/* Bottom Action Buttons */}
      <div className="grid grid-cols-2 gap-gutter-md pt-gutter-xs">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[52px] rounded-md bg-surface-container text-on-surface hover:bg-surface-container-high active:scale-[0.99] transition-colors duration-state-change font-label text-label-lg"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          className="min-h-[52px] rounded-md bg-primary text-on-primary hover:bg-on-primary-container active:scale-[0.99] transition-colors duration-state-change font-label text-label-lg shadow-sm"
        >
          Simpan Transaksi
        </button>
      </div>
    </BottomSheet>
  );
}
