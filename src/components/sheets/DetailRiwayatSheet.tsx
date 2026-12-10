import { useEffect, useState } from 'react';
import { AlertTriangle, Info, Pencil, Trash2 } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { formatRupiah } from '@/lib/format';

export interface HistorySheetItem {
  id: string;
  title: string;
  subtitle: string;
  /** Nominal yang ditampilkan pada header detail */
  displayAmount: number;
  amountTone: 'income' | 'expense' | 'neutral';
  /** Nominal transaksi sebenarnya untuk form edit */
  rawAmount: number;
  /** Bila transaksi BRILink, fee ikut bisa diedit */
  isBrilink?: boolean;
  fee?: number;
  note?: string;
}

export interface HistoryEditPayload {
  id: string;
  title: string;
  amount: number;
  fee?: number;
  note: string;
}

export interface DetailRiwayatSheetProps {
  open: boolean;
  item: HistorySheetItem | null;
  onClose: () => void;
  onEditSave?: (payload: HistoryEditPayload) => void | Promise<void>;
  onDeleteConfirm?: (id: string) => void | Promise<void>;
}

type SheetMode = 'detail' | 'edit' | 'confirm_delete';

function formatSignedAmount(
  amount: number,
  tone: 'income' | 'expense' | 'neutral',
): string {
  const absFormatted = formatRupiah(Math.abs(amount));
  if (tone === 'income') return `+${absFormatted}`;
  if (tone === 'expense') return `-${absFormatted}`;
  return absFormatted;
}

export function DetailRiwayatSheet({
  open,
  item,
  onClose,
  onEditSave,
  onDeleteConfirm,
}: DetailRiwayatSheetProps) {
  const [mode, setMode] = useState<SheetMode>('detail');
  const [titleInput, setTitleInput] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [feeInput, setFeeInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (open && item) {
      setMode('detail');
      setTitleInput(item.title);
      setAmountInput(String(Math.abs(item.rawAmount)));
      setFeeInput(item.fee !== undefined ? String(item.fee) : '0');
      setNoteInput(item.note ?? '');
      setErrorText(null);
    }
  }, [open, item]);

  const subtitleText = item
    ? formatSignedAmount(item.displayAmount, item.amountTone)
    : undefined;

  const subtitleColorClass =
    item?.amountTone === 'income'
      ? 'text-income'
      : item?.amountTone === 'expense'
        ? 'text-expense'
        : 'text-on-surface-variant';

  const handleSaveEdit = async () => {
    if (!item) return;
    const parsedAmount = Number(amountInput);
    if (!titleInput.trim()) {
      setErrorText('Judul kegiatan tidak boleh kosong.');
      return;
    }
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorText('Nominal harus lebih dari Rp 0.');
      return;
    }

    const parsedFee = item.isBrilink ? Math.max(0, Number(feeInput) || 0) : undefined;

    await onEditSave?.({
      id: item.id,
      title: titleInput.trim(),
      amount: parsedAmount,
      fee: parsedFee,
      note: noteInput.trim(),
    });
    onClose();
  };

  const handleConfirmDelete = async () => {
    if (!item) return;
    await onDeleteConfirm?.(item.id);
    onClose();
  };

  const sheetTitle =
    mode === 'edit'
      ? 'Edit Riwayat'
      : mode === 'confirm_delete'
        ? 'Hapus Riwayat?'
        : (item?.title ?? 'Detail Transaksi');

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={sheetTitle}
      subtitle={mode === 'detail' ? subtitleText : undefined}
      subtitleClassName={subtitleColorClass}
    >
      {mode === 'detail' && item && (
        <>
          <div className="bg-surface-container-low rounded-md p-gutter-md flex flex-col gap-gutter-xs border border-outline-variant/60">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-on-surface-variant">
                Waktu &amp; Aset
              </span>
              <span className="font-title text-title-md text-on-surface text-right">
                {item.subtitle}
              </span>
            </div>
            {item.isBrilink && (
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-on-surface-variant">
                  Nominal / Admin
                </span>
                <span className="font-title text-title-md text-on-surface tabular-nums text-right">
                  {formatRupiah(item.rawAmount)} • Admin{' '}
                  {formatRupiah(item.fee ?? 0)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-on-surface-variant">
                Catatan
              </span>
              <span className="font-body text-body-md text-on-surface-variant text-right">
                {item.note && item.note.length > 0
                  ? item.note
                  : 'Tidak ada catatan'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md pt-gutter-xs">
            <button
              type="button"
              onClick={() => setMode('edit')}
              className="min-h-[52px] rounded-md bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary active:scale-[0.99] transition-colors duration-state-change font-title text-title-md flex items-center justify-center gap-gutter-sm"
            >
              <Pencil className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('confirm_delete')}
              className="min-h-[52px] rounded-md bg-expense-container text-on-expense-container hover:bg-expense hover:text-on-expense active:scale-[0.99] transition-colors duration-state-change font-title text-title-md flex items-center justify-center gap-gutter-sm"
            >
              <Trash2 className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
              <span>Hapus</span>
            </button>
          </div>
        </>
      )}

      {mode === 'edit' && item && (
        <div className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="edit-riwayat-judul"
              className="font-label text-label-md text-on-surface"
            >
              Judul Kegiatan
            </label>
            <input
              id="edit-riwayat-judul"
              type="text"
              value={titleInput}
              onChange={(event) => {
                setTitleInput(event.target.value);
                if (errorText) setErrorText(null);
              }}
              className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md focus:border-primary focus:ring-primary"
            />
          </div>

          <div
            className={
              item.isBrilink
                ? 'grid grid-cols-2 gap-gutter-sm'
                : 'flex flex-col gap-gutter-xs'
            }
          >
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="edit-riwayat-nominal"
                className="font-label text-label-md text-on-surface"
              >
                Nominal
              </label>
              <input
                id="edit-riwayat-nominal"
                type="number"
                inputMode="numeric"
                min={0}
                value={amountInput}
                onChange={(event) => {
                  setAmountInput(event.target.value);
                  if (errorText) setErrorText(null);
                }}
                className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
              />
            </div>

            {item.isBrilink && (
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="edit-riwayat-fee"
                  className="font-label text-label-md text-on-surface"
                >
                  Fee / Admin
                </label>
                <input
                  id="edit-riwayat-fee"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={feeInput}
                  onChange={(event) => setFeeInput(event.target.value)}
                  className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="edit-riwayat-catatan"
              className="font-label text-label-md text-on-surface"
            >
              Catatan
            </label>
            <input
              id="edit-riwayat-catatan"
              type="text"
              value={noteInput}
              onChange={(event) => setNoteInput(event.target.value)}
              placeholder="Tambahkan catatan…"
              className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md focus:border-primary focus:ring-primary"
            />
          </div>

          <div className="bg-primary-container rounded-md px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
            <Info
              className="w-4 h-4 text-primary shrink-0 mt-0.5"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p className="font-label text-label-md text-on-primary-container leading-snug">
              Perubahan akan menyesuaikan stok produk dan saldo aset terkait
              secara otomatis.
            </p>
          </div>

          {errorText && (
            <p className="font-label text-label-md text-expense">{errorText}</p>
          )}

          <div className="grid grid-cols-2 gap-gutter-md pt-gutter-xs">
            <button
              type="button"
              onClick={() => setMode('detail')}
              className="min-h-[52px] rounded-md bg-surface-container text-on-surface hover:bg-surface-container-high font-label text-label-lg"
            >
              Kembali
            </button>
            <button
              type="button"
              onClick={handleSaveEdit}
              className="min-h-[52px] rounded-md bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg shadow-sm"
            >
              Simpan Perubahan
            </button>
          </div>
        </div>
      )}

      {mode === 'confirm_delete' && item && (
        <div className="flex flex-col gap-gutter-md">
          <div className="bg-expense-container rounded-md p-gutter-md flex items-start gap-gutter-sm">
            <AlertTriangle
              className="w-5 h-5 text-expense shrink-0 mt-0.5"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div className="flex flex-col gap-gutter-xs">
              <p className="font-title text-title-md text-on-expense-container">
                {item.title} (
                {formatSignedAmount(item.displayAmount, item.amountTone)})
              </p>
              <p className="font-body text-body-md text-on-expense-container leading-snug">
                Stok produk dan saldo aset yang terkait dengan transaksi ini
                akan dikembalikan otomatis.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md pt-gutter-xs">
            <button
              type="button"
              onClick={() => setMode('detail')}
              className="min-h-[52px] rounded-md bg-surface-container text-on-surface hover:bg-surface-container-high font-label text-label-lg"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="min-h-[52px] rounded-md bg-expense text-on-expense hover:bg-on-expense-container font-label text-label-lg shadow-sm"
            >
              Ya, Hapus
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
