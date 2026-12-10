import { useState } from 'react';
import { SubPageLayout } from '@/components/layout/SubPageLayout';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { useToast } from '@/lib/useToast';

type AutoLockOption = '5' | '15' | '30' | 'never';

const LOCK_OPTIONS: readonly { value: AutoLockOption; label: string }[] = [
  { value: '5', label: 'Setelah 5 menit' },
  { value: '15', label: 'Setelah 15 menit' },
  { value: '30', label: 'Setelah 30 menit' },
  { value: 'never', label: 'Jangan keluar otomatis' },
];

export function KeluarOtomatisPage() {
  const [selected, setSelected] = useState<AutoLockOption>('15');
  const { toastMessage, showToast } = useToast();

  const handleSelect = (option: { value: AutoLockOption; label: string }) => {
    setSelected(option.value);
    showToast(`Keluar otomatis diatur: ${option.label}`);
  };

  return (
    <SubPageLayout title="Keluar Otomatis">
      <ToastNotice message={toastMessage} />

      {/* Short Explanation Text */}
      <p className="font-body text-body-md text-on-surface-variant px-gutter-xs">
        Untuk menjaga keamanan catatan usaha Anda, aplikasi akan mengunci layar
        secara otomatis jika tidak digunakan selama waktu berikut.
      </p>

      {/* Radio Button List */}
      <section aria-label="Pilihan Waktu Keluar Otomatis">
        <div className="bg-surface-container-lowest rounded-lg shadow-card border border-outline-variant/60 overflow-hidden">
          <div
            role="radiogroup"
            aria-label="Waktu kunci otomatis"
            className="divide-y divide-outline-variant"
          >
            {LOCK_OPTIONS.map((option) => {
              const isSelected = selected === option.value;
              return (
                <label
                  key={option.value}
                  className={[
                    'px-gutter-lg py-gutter-md min-h-[60px] flex items-center justify-between gap-gutter-md cursor-pointer transition-colors duration-state-change',
                    isSelected
                      ? 'bg-primary-container/40 hover:bg-primary-container/60'
                      : 'hover:bg-surface-container-low',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'font-title text-title-md',
                      isSelected ? 'text-primary' : 'text-on-surface',
                    ].join(' ')}
                  >
                    {option.label}
                  </span>
                  <input
                    type="radio"
                    name="auto-lock"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => handleSelect(option)}
                    className="w-5 h-5 text-primary border-outline-variant focus:ring-primary"
                  />
                </label>
              );
            })}
          </div>
        </div>
      </section>
    </SubPageLayout>
  );
}
