import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';

export type BriServiceType = 'Transfer' | 'Tarik Tunai' | 'Setor Tunai';

export interface BrilinkPayload {
  service: BriServiceType;
  nominal: number;
  fee: number;
  feeAsset: 'cash' | 'bri';
  note: string;
}

export interface BrilinkSheetProps {
  open: boolean;
  onClose: () => void;
  onSave: (payload: BrilinkPayload) => void;
}

const BRI_SERVICES: readonly BriServiceType[] = [
  'Transfer',
  'Tarik Tunai',
  'Setor Tunai',
];

export function BrilinkSheet({ open, onClose, onSave }: BrilinkSheetProps) {
  const [service, setService] = useState<BriServiceType>('Transfer');
  const [nominal, setNominal] = useState('');
  const [fee, setFee] = useState('');
  const [feeAsset, setFeeAsset] = useState<'cash' | 'bri'>('cash');
  const [note, setNote] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setService('Transfer');
      setNominal('');
      setFee('');
      setFeeAsset('cash');
      setNote('');
      setErrorText(null);
    }
  }, [open]);

  const autoMoveInfo =
    service === 'Tarik Tunai'
      ? 'Otomatis: Saldo BRI bertambah dan Cash berkurang sesuai nominal. Fee dicatat sebagai pemasukan.'
      : 'Otomatis: Saldo BRI berkurang dan Cash bertambah sesuai nominal. Fee dicatat sebagai pemasukan.';

  const handleSubmit = () => {
    const parsedNominal = Number(nominal);
    const parsedFee = Number(fee) || 0;

    if (!nominal.trim() || Number.isNaN(parsedNominal) || parsedNominal <= 0) {
      setErrorText('Isi Nominal Transaksi terlebih dahulu.');
      return;
    }

    onSave({
      service,
      nominal: parsedNominal,
      fee: Math.max(0, parsedFee),
      feeAsset,
      note: note.trim(),
    });
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Transaksi BRILink">
      <div className="grid grid-cols-3 gap-gutter-sm">
        {BRI_SERVICES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setService(item)}
            className={[
              'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
              service === item
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container text-on-surface hover:bg-surface-container-high',
            ].join(' ')}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-gutter-xs">
        <label
          htmlFor="bri-nominal"
          className="font-label text-label-md text-on-surface"
        >
          Nominal Transaksi <span className="text-expense">*</span>
        </label>
        <input
          id="bri-nominal"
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

      <div className="flex flex-col gap-gutter-xs">
        <label
          htmlFor="bri-fee"
          className="font-label text-label-md text-on-surface"
        >
          Fee / Biaya Admin
        </label>
        <input
          id="bri-fee"
          type="number"
          inputMode="numeric"
          min={0}
          value={fee}
          onChange={(event) => setFee(event.target.value)}
          placeholder="Contoh: 5000"
          className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
        />
      </div>

      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-on-surface">
          Aset Penerima Fee
        </span>
        <div className="grid grid-cols-2 gap-gutter-sm">
          {(['cash', 'bri'] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setFeeAsset(id)}
              className={[
                'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
                feeAsset === id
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
          {autoMoveInfo}
        </p>
      </div>

      <input
        type="text"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Tambahkan catatan (misal: nama pelanggan)…"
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
