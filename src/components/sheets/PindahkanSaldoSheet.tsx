import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import type { AssetId } from '@/data/mockData';

export interface PindahkanSaldoPayload {
  fromAsset: AssetId;
  toAsset: AssetId;
  nominal: number;
  note: string;
}

export interface PindahkanSaldoSheetProps {
  open: boolean;
  onClose: () => void;
  onSave: (payload: PindahkanSaldoPayload) => void;
}

const ASSET_PILLS: readonly { id: AssetId; label: string }[] = [
  { id: 'cash', label: 'Cash' },
  { id: 'bri', label: 'BRI' },
  { id: 'jolona', label: 'JOLONA' },
];

export function PindahkanSaldoSheet({
  open,
  onClose,
  onSave,
}: PindahkanSaldoSheetProps) {
  const [fromAsset, setFromAsset] = useState<AssetId>('bri');
  const [toAsset, setToAsset] = useState<AssetId>('jolona');
  const [nominal, setNominal] = useState('');
  const [note, setNote] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setFromAsset('bri');
      setToAsset('jolona');
      setNominal('');
      setNote('');
      setErrorText(null);
    }
  }, [open]);

  const handleSelectFrom = (nextFrom: AssetId) => {
    if (nextFrom === toAsset) {
      setToAsset(fromAsset);
    }
    setFromAsset(nextFrom);
    if (errorText) setErrorText(null);
  };

  const handleSelectTo = (nextTo: AssetId) => {
    if (nextTo === fromAsset) {
      setFromAsset(toAsset);
    }
    setToAsset(nextTo);
    if (errorText) setErrorText(null);
  };

  const handleSubmit = () => {
    const parsedNominal = Number(nominal);
    if (!nominal.trim() || Number.isNaN(parsedNominal) || parsedNominal <= 0) {
      setErrorText('Isi nominal yang ingin dipindahkan.');
      return;
    }
    if (fromAsset === toAsset) {
      setErrorText('Pilih aset asal dan tujuan yang berbeda.');
      return;
    }

    onSave({
      fromAsset,
      toAsset,
      nominal: parsedNominal,
      note: note.trim(),
    });
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Pindahkan Saldo">
      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-on-surface">
          Dari Aset
        </span>
        <div className="grid grid-cols-3 gap-gutter-sm">
          {ASSET_PILLS.map((asset) => (
            <button
              key={asset.id}
              type="button"
              onClick={() => handleSelectFrom(asset.id)}
              className={[
                'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
                fromAsset === asset.id
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface hover:bg-surface-container-high',
              ].join(' ')}
            >
              {asset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-on-surface">
          Ke Aset
        </span>
        <div className="grid grid-cols-3 gap-gutter-sm">
          {ASSET_PILLS.map((asset) => (
            <button
              key={asset.id}
              type="button"
              onClick={() => handleSelectTo(asset.id)}
              className={[
                'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
                toAsset === asset.id
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface hover:bg-surface-container-high',
              ].join(' ')}
            >
              {asset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-gutter-xs">
        <label
          htmlFor="tf-nominal"
          className="font-label text-label-md text-on-surface"
        >
          Nominal <span className="text-expense">*</span>
        </label>
        <input
          id="tf-nominal"
          type="number"
          inputMode="numeric"
          min={0}
          value={nominal}
          onChange={(event) => {
            setNominal(event.target.value);
            if (errorText) setErrorText(null);
          }}
          placeholder="Contoh: 500000"
          className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
        />
      </div>

      <div className="bg-surface-container-low border border-outline-variant rounded-md px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
        <Info
          className="w-4 h-4 text-on-surface-variant shrink-0 mt-0.5"
          strokeWidth={2}
          aria-hidden="true"
        />
        <p className="font-label text-label-md text-on-surface-variant leading-snug">
          Pindah saldo bersifat netral dan tidak memengaruhi Laba / Rugi Bersih
          Hari Ini.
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
