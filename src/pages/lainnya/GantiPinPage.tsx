import { useState, type FormEvent } from 'react';
import { ShieldCheck } from 'lucide-react';
import { SubPageLayout } from '@/components/layout/SubPageLayout';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { useToast } from '@/lib/useToast';
import { changePin } from '@/services';

export function GantiPinPage() {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const { toastMessage, showToast } = useToast();

  const handleNumericOnly = (val: string) => val.replace(/\D/g, '').slice(0, 6);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (currentPin.length < 6 || newPin.length < 6 || confirmPin.length < 6) {
      setErrorText('Semua kolom PIN harus berisi 6 angka.');
      return;
    }
    if (newPin !== confirmPin) {
      setErrorText('Konfirmasi PIN baru tidak cocok.');
      return;
    }

    const result = await changePin(currentPin, newPin);
    if (!result.ok) {
      setErrorText(result.error ?? 'Gagal mengubah PIN.');
      return;
    }

    setErrorText(null);
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    showToast('PIN keamanan berhasil diperbarui');
  };

  return (
    <SubPageLayout title="Ganti Kata Sandi / PIN">
      <ToastNotice message={toastMessage} />

      {/* Helper Info */}
      <div className="bg-primary-container rounded-md px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
        <ShieldCheck
          className="w-4 h-4 text-primary shrink-0 mt-0.5"
          strokeWidth={2}
          aria-hidden="true"
        />
        <p className="font-label text-label-md text-on-primary-container">
          Gunakan 6 angka PIN yang mudah Anda ingat tapi sulit ditebak orang
          lain. (PIN awal bawaan: 123456)
        </p>
      </div>

      {/* 6-Digit PIN Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-surface-container-lowest rounded-lg p-gutter-xl shadow-card border border-outline-variant/60 flex flex-col gap-gutter-lg"
      >
        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="pin-saat-ini"
            className="font-label text-label-md text-on-surface"
          >
            PIN Saat Ini
          </label>
          <input
            id="pin-saat-ini"
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={currentPin}
            onChange={(event) => {
              setCurrentPin(handleNumericOnly(event.target.value));
              if (errorText) setErrorText(null);
            }}
            placeholder="••••••"
            className="w-full min-h-[52px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-headline-md tracking-widest text-center tabular-nums text-on-surface focus:border-primary focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="pin-baru"
            className="font-label text-label-md text-on-surface"
          >
            PIN Baru
          </label>
          <input
            id="pin-baru"
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={newPin}
            onChange={(event) => {
              setNewPin(handleNumericOnly(event.target.value));
              if (errorText) setErrorText(null);
            }}
            placeholder="••••••"
            className="w-full min-h-[52px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-headline-md tracking-widest text-center tabular-nums text-on-surface focus:border-primary focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="konfirmasi-pin"
            className="font-label text-label-md text-on-surface"
          >
            Konfirmasi PIN Baru
          </label>
          <input
            id="konfirmasi-pin"
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={confirmPin}
            onChange={(event) => {
              setConfirmPin(handleNumericOnly(event.target.value));
              if (errorText) setErrorText(null);
            }}
            placeholder="••••••"
            className="w-full min-h-[52px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-headline-md tracking-widest text-center tabular-nums text-on-surface focus:border-primary focus:ring-primary"
          />
        </div>

        {errorText && (
          <p className="font-label text-label-md text-expense">{errorText}</p>
        )}

        <button
          type="submit"
          className="w-full min-h-[52px] px-gutter-xl rounded-md bg-primary text-on-primary hover:bg-on-primary-container active:scale-[0.99] transition-transform duration-state-change ease-state-change font-label text-label-lg shadow-sm mt-gutter-xs"
        >
          Simpan PIN
        </button>
      </form>
    </SubPageLayout>
  );
}
