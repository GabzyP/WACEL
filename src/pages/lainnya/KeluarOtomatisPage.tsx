import { useLiveQuery } from 'dexie-react-hooks';
import { SubPageLayout } from '@/components/layout/SubPageLayout';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { db } from '@/db';
import { useToast } from '@/lib/useToast';
import { updateAutoLockMinutes } from '@/services';

type AutoLockValue = 5 | 15 | 30 | null;

const LOCK_OPTIONS: readonly { value: AutoLockValue; label: string }[] = [
  { value: 5, label: 'Setelah 5 menit' },
  { value: 15, label: 'Setelah 15 menit' },
  { value: 30, label: 'Setelah 30 menit' },
  { value: null, label: 'Jangan keluar otomatis' },
];

export function KeluarOtomatisPage() {
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const { toastMessage, showToast } = useToast();

  const currentValue: AutoLockValue = settings ? settings.autoLockMinutes : 15;

  const handleSelect = async (option: {
    value: AutoLockValue;
    label: string;
  }) => {
    await updateAutoLockMinutes(option.value);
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
              const isSelected = currentValue === option.value;
              return (
                <label
                  key={String(option.value)}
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
                    value={String(option.value ?? 'never')}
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
