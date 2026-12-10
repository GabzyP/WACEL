import { useEffect, useState } from 'react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import type { AssetId, KueProductMock } from '@/data/mockData';
import { formatRupiah } from '@/lib/format';

export interface PesananKuePayload {
  kue: KueProductMock;
  customerName: string;
  quantity: number;
  pickupDate: string;
  totalPrice: number;
  dpAmount: number;
  receiverAsset: AssetId;
  note: string;
}

export interface PesananKueSheetProps {
  open: boolean;
  kue: KueProductMock | null;
  onClose: () => void;
  onSave: (payload: PesananKuePayload) => void;
}

const ASSET_OPTIONS: readonly { id: AssetId; label: string }[] = [
  { id: 'cash', label: 'Cash' },
  { id: 'bri', label: 'BRI' },
  { id: 'jolona', label: 'JOLONA' },
];

function getTomorrowIsoDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
}

export function PesananKueSheet({
  open,
  kue,
  onClose,
  onSave,
}: PesananKueSheetProps) {
  const [customerName, setCustomerName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [pickupDate, setPickupDate] = useState(getTomorrowIsoDate);
  const [totalPrice, setTotalPrice] = useState('');
  const [dpAmount, setDpAmount] = useState('');
  const [receiverAsset, setReceiverAsset] = useState<AssetId>('cash');
  const [note, setNote] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (open && kue) {
      setCustomerName('');
      setQuantity('1');
      setPickupDate(getTomorrowIsoDate());
      setTotalPrice(String(kue.price));
      setDpAmount('');
      setReceiverAsset('cash');
      setNote('');
      setErrorText(null);
    }
  }, [open, kue]);

  const handleQuantityChange = (nextVal: string) => {
    setQuantity(nextVal);
    if (!kue) return;
    const parsedQty = Math.max(1, Number(nextVal) || 1);
    setTotalPrice(String(parsedQty * kue.price));
  };

  const parsedTotal = Math.max(0, Number(totalPrice) || 0);
  const parsedDp = Math.max(0, Number(dpAmount) || 0);
  const remainingAmount = Math.max(0, parsedTotal - parsedDp);

  const handleSubmit = () => {
    if (!kue) return;
    if (!customerName.trim()) {
      setErrorText('Isi nama pemesan terlebih dahulu.');
      return;
    }
    if (parsedTotal <= 0) {
      setErrorText('Total harga harus lebih dari Rp 0.');
      return;
    }

    onSave({
      kue,
      customerName: customerName.trim(),
      quantity: Math.max(1, Number(quantity) || 1),
      pickupDate,
      totalPrice: parsedTotal,
      dpAmount: parsedDp,
      receiverAsset,
      note: note.trim(),
    });
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Pesanan Kue Baru"
      subtitle={kue ? `${kue.name} • ${formatRupiah(kue.price)}` : undefined}
      subtitleClassName="text-primary text-title-md font-title"
    >
      <div className="flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="kue-nama-pemesan"
            className="font-label text-label-md text-on-surface"
          >
            Nama Pemesan <span className="text-expense">*</span>
          </label>
          <input
            id="kue-nama-pemesan"
            type="text"
            value={customerName}
            onChange={(event) => {
              setCustomerName(event.target.value);
              if (errorText) setErrorText(null);
            }}
            placeholder="Contoh: Ibu Dewi"
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-primary"
          />
        </div>

        <div className="grid grid-cols-2 gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="kue-jumlah"
              className="font-label text-label-md text-on-surface"
            >
              Jumlah
            </label>
            <input
              id="kue-jumlah"
              type="number"
              inputMode="numeric"
              min={1}
              value={quantity}
              onChange={(event) => handleQuantityChange(event.target.value)}
              className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="kue-tanggal-ambil"
              className="font-label text-label-md text-on-surface"
            >
              Tanggal Ambil
            </label>
            <input
              id="kue-tanggal-ambil"
              type="date"
              value={pickupDate}
              onChange={(event) => setPickupDate(event.target.value)}
              className="w-full min-h-[48px] px-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-md tabular-nums focus:border-primary focus:ring-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="kue-total-harga"
              className="font-label text-label-md text-on-surface"
            >
              Total Harga
            </label>
            <input
              id="kue-total-harga"
              type="number"
              inputMode="numeric"
              min={0}
              value={totalPrice}
              onChange={(event) => {
                setTotalPrice(event.target.value);
                if (errorText) setErrorText(null);
              }}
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
              min={0}
              value={dpAmount}
              onChange={(event) => setDpAmount(event.target.value)}
              placeholder="0"
              className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
            />
          </div>
        </div>

        {/* Sisa Pelunasan Preview */}
        <div className="flex items-center justify-between bg-surface-container-low rounded-md px-gutter-lg py-gutter-sm border border-outline-variant/60">
          <span className="font-label text-label-md text-on-surface-variant">
            {remainingAmount === 0 && parsedTotal > 0
              ? 'Status Pembayaran'
              : 'Sisa Pelunasan'}
          </span>
          <span
            className={[
              'font-title text-title-md tabular-nums',
              remainingAmount === 0 && parsedTotal > 0
                ? 'text-income'
                : 'text-on-surface',
            ].join(' ')}
          >
            {remainingAmount === 0 && parsedTotal > 0
              ? 'Lunas'
              : formatRupiah(remainingAmount)}
          </span>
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
                onClick={() => setReceiverAsset(asset.id)}
                className={[
                  'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
                  receiverAsset === asset.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface hover:bg-surface-container-high',
                ].join(' ')}
              >
                {asset.label}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Catatan rasa, tulisan, atau jam ambil…"
          className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md focus:border-primary focus:ring-primary"
        />

        {errorText && (
          <p className="font-label text-label-md text-expense">{errorText}</p>
        )}

        <div className="grid grid-cols-2 gap-gutter-md pt-gutter-xs">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[52px] rounded-md bg-surface-container text-on-surface hover:bg-surface-container-high font-label text-label-lg"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="min-h-[52px] rounded-md bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg shadow-sm"
          >
            Simpan Pesanan
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
