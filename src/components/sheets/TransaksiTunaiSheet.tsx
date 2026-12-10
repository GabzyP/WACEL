import { useEffect, useState } from 'react';
import { BottomSheet } from '@/components/ui/BottomSheet';

export interface TransaksiTunaiPayload {
  direction: 'income' | 'expense';
  nominal: number;
  title: string;
  note: string;
}

export interface TransaksiTunaiSheetProps {
  open: boolean;
  onClose: () => void;
  onSave: (payload: TransaksiTunaiPayload) => void;
}

export function TransaksiTunaiSheet({
  open,
  onClose,
  onSave,
}: TransaksiTunaiSheetProps) {
  const [direction, setDirection] = useState<'income' | 'expense'>('expense');
  const [nominal, setNominal] = useState('');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDirection('expense');
      setNominal('');
      setTitle('');
      setNote('');
      setErrorText(null);
    }
  }, [open]);

  const handleSubmit = () => {
    const parsedNominal = Number(nominal);
    if (!nominal.trim() || Number.isNaN(parsedNominal) || parsedNominal <= 0) {
      setErrorText('Isi nominal transaksi terlebih dahulu.');
      return;
    }
    if (!title.trim()) {
      setErrorText('Isi keterangan transaksi terlebih dahulu.');
      return;
    }

    onSave({
      direction,
      nominal: parsedNominal,
      title: title.trim(),
      note: note.trim(),
    });
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Transaksi Tunai Umum">
      <div className="grid grid-cols-2 gap-gutter-sm">
        <button
          type="button"
          onClick={() => setDirection('income')}
          className={[
            'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
            direction === 'income'
              ? 'bg-income text-on-income'
              : 'bg-surface-container text-on-surface hover:bg-surface-container-high',
          ].join(' ')}
        >
          Pemasukan (+)
        </button>
        <button
          type="button"
          onClick={() => setDirection('expense')}
          className={[
            'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
            direction === 'expense'
              ? 'bg-expense text-on-expense'
              : 'bg-surface-container text-on-surface hover:bg-surface-container-high',
          ].join(' ')}
        >
          Pengeluaran (-)
        </button>
      </div>

      <div className="flex flex-col gap-gutter-xs">
        <label
          htmlFor="tunai-nominal"
          className="font-label text-label-md text-on-surface"
        >
          Nominal <span className="text-expense">*</span>
        </label>
        <input
          id="tunai-nominal"
          type="number"
          inputMode="numeric"
          min={0}
          value={nominal}
          onChange={(event) => {
            setNominal(event.target.value);
            if (errorText) setErrorText(null);
          }}
          placeholder="Contoh: 45000"
          className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
        />
      </div>

      <div className="flex flex-col gap-gutter-xs">
        <label
          htmlFor="tunai-keterangan"
          className="font-label text-label-md text-on-surface"
        >
          Keterangan <span className="text-expense">*</span>
        </label>
        <input
          id="tunai-keterangan"
          type="text"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            if (errorText) setErrorText(null);
          }}
          placeholder={
            direction === 'income'
              ? 'Contoh: Tambahan Modal Warung'
              : 'Contoh: Belanja Dapur & Makan Siang'
          }
          className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md focus:border-primary focus:ring-primary"
        />
      </div>

      <input
        type="text"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Tambahkan catatan (opsional)…"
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
