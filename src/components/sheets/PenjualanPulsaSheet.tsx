import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { formatRupiah } from '@/lib/format';

export interface PenjualanPulsaPayload {
  buyer: string;
  costAmount: number;
  sellPrice: number;
  receiverAsset: 'cash' | 'bri';
  note: string;
}

export interface PenjualanPulsaSheetProps {
  open: boolean;
  onClose: () => void;
  onSave: (payload: PenjualanPulsaPayload) => void;
}

export function PenjualanPulsaSheet({
  open,
  onClose,
  onSave,
}: PenjualanPulsaSheetProps) {
  const [buyer, setBuyer] = useState('');
  const [costAmount, setCostAmount] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [receiverAsset, setReceiverAsset] = useState<'cash' | 'bri'>('cash');
  const [note, setNote] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setBuyer('');
      setCostAmount('');
      setSellPrice('');
      setReceiverAsset('cash');
      setNote('');
      setErrorText(null);
    }
  }, [open]);

  const parsedCost = Number(costAmount) || 0;
  const parsedSell = Number(sellPrice) || 0;
  const hasBothNumbers = parsedCost > 0 && parsedSell > 0;
  const estimatedProfit = parsedSell - parsedCost;

  const handleSubmit = () => {
    if (parsedCost <= 0 || parsedSell <= 0) {
      setErrorText('Isi Modal Pulsa dan Harga Jual terlebih dahulu.');
      return;
    }

    onSave({
      buyer: buyer.trim(),
      costAmount: parsedCost,
      sellPrice: parsedSell,
      receiverAsset,
      note: note.trim(),
    });
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Penjualan Pulsa">
      <div className="flex flex-col gap-gutter-xs">
        <label
          htmlFor="pulsa-pembeli"
          className="font-label text-label-md text-on-surface"
        >
          Nomor / Nama Pembeli (Opsional)
        </label>
        <input
          id="pulsa-pembeli"
          type="text"
          value={buyer}
          onChange={(event) => setBuyer(event.target.value)}
          placeholder="Contoh: Bu Rina — Token PLN 50rb"
          className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md focus:border-primary focus:ring-primary"
        />
      </div>

      <div className="grid grid-cols-2 gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="pulsa-modal"
            className="font-label text-label-md text-on-surface"
          >
            Modal Pulsa <span className="text-expense">*</span>
          </label>
          <input
            id="pulsa-modal"
            type="number"
            inputMode="numeric"
            min={0}
            value={costAmount}
            onChange={(event) => {
              setCostAmount(event.target.value);
              if (errorText) setErrorText(null);
            }}
            placeholder="50250"
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="pulsa-harga-jual"
            className="font-label text-label-md text-on-surface"
          >
            Harga Jual <span className="text-expense">*</span>
          </label>
          <input
            id="pulsa-harga-jual"
            type="number"
            inputMode="numeric"
            min={0}
            value={sellPrice}
            onChange={(event) => {
              setSellPrice(event.target.value);
              if (errorText) setErrorText(null);
            }}
            placeholder="52500"
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
          />
        </div>
      </div>

      {hasBothNumbers && (
        <div
          className={[
            'flex items-center justify-between rounded-md px-gutter-lg py-gutter-sm',
            estimatedProfit >= 0
              ? 'bg-income-container text-on-income-container'
              : 'bg-expense-container text-on-expense-container',
          ].join(' ')}
        >
          <span className="font-label text-label-md">Perkiraan Laba</span>
          <span className="font-title text-title-md tabular-nums">
            {estimatedProfit >= 0 ? '+' : ''}
            {formatRupiah(estimatedProfit)}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-on-surface">
          Aset Penerima Pembayaran
        </span>
        <div className="grid grid-cols-2 gap-gutter-sm">
          {(['cash', 'bri'] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setReceiverAsset(id)}
              className={[
                'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
                receiverAsset === id
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface hover:bg-surface-container-high',
              ].join(' ')}
            >
              {id === 'cash' ? 'Cash' : 'BRI'}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-primary-container rounded-md px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
        <Info
          className="w-4 h-4 text-primary shrink-0 mt-0.5"
          strokeWidth={2}
          aria-hidden="true"
        />
        <p className="font-label text-label-md text-on-primary-container leading-snug">
          Saldo JOLONA berkurang sebesar modal, dan saldo{' '}
          {receiverAsset === 'cash' ? 'Cash' : 'BRI'} bertambah sebesar harga
          jual.
        </p>
      </div>

      <input
        type="text"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Tambahkan catatan…"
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
          Simpan Transaksi
        </button>
      </div>
    </BottomSheet>
  );
}
