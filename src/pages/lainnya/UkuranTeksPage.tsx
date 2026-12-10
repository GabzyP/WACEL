import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Circle, Moon } from 'lucide-react';
import { SubPageLayout } from '@/components/layout/SubPageLayout';
import { MediaThumb } from '@/components/ui/MediaThumb';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { SEMBAKO_PRODUCTS_MOCK } from '@/data/mockData';
import { db } from '@/db';
import { useToast } from '@/lib/useToast';
import { updateDisplaySettings } from '@/services';

type TextSizeOption = 'normal' | 'besar';

export function UkuranTeksPage() {
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const { toastMessage, showToast } = useToast();

  const textSize: TextSizeOption = settings?.textSize ?? 'normal';
  const darkMode = settings?.darkMode ?? false;

  const handleSizeChange = async (size: TextSizeOption) => {
    await updateDisplaySettings({ textSize: size });
    showToast(
      `Ukuran teks diubah ke ${size === 'normal' ? 'Normal' : 'Besar'}`,
    );
  };

  const handleDarkModeToggle = async () => {
    const next = !darkMode;
    await updateDisplaySettings({ darkMode: next });
    showToast(`Mode Gelap ${next ? 'diaktifkan' : 'dinonaktifkan'}`);
  };

  return (
    <SubPageLayout
      title="Ukuran Teks"
      mainClassName="pt-gutter-lg gap-section"
    >
      <ToastNotice message={toastMessage} />

      {/* Live Preview Transaction Card */}
      <section
        aria-label="Pratinjau Tampilan"
        className="flex flex-col gap-gutter-sm"
      >
        <h2 className="font-label text-label-md text-on-surface-variant px-gutter-xs">
          Pratinjau Tampilan
        </h2>

        <div className="bg-surface-container-lowest rounded-lg p-gutter-lg shadow-card border border-outline-variant/60 flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <MediaThumb
              src={SEMBAKO_PRODUCTS_MOCK[0].imageUrl}
              alt="Beras Pandan 5 kg"
              fallbackKind="sembako"
              className="w-11 h-11 rounded-full border border-outline-variant/60 shrink-0"
              iconClassName="w-5 h-5"
            />
            <div className="min-w-0">
              <p
                className={
                  textSize === 'besar'
                    ? 'font-headline text-headline-md text-on-surface'
                    : 'font-title text-title-md text-on-surface'
                }
              >
                Jual Beras 5 kg &amp; Telur
              </p>
              <p
                className={
                  textSize === 'besar'
                    ? 'font-body text-body-lg text-on-surface-variant'
                    : 'font-body text-body-md text-on-surface-variant'
                }
              >
                14:35 • Cash
              </p>
            </div>
          </div>
          <span
            className={[
              'text-income tabular-nums shrink-0',
              textSize === 'besar'
                ? 'font-headline text-headline-md'
                : 'font-title text-title-md',
            ].join(' ')}
          >
            +Rp 102.000
          </span>
        </div>
      </section>

      {/* Selectable Text Size Option Cards */}
      <section
        aria-label="Pilih Ukuran Teks"
        className="flex flex-col gap-gutter-sm"
      >
        <h2 className="font-label text-label-md text-on-surface-variant px-gutter-xs">
          Pilih Ukuran Teks
        </h2>

        <div className="flex flex-col gap-gutter-sm">
          {/* Option 1: Normal */}
          <button
            type="button"
            onClick={() => handleSizeChange('normal')}
            className={[
              'w-full text-left rounded-lg p-gutter-lg flex items-center justify-between gap-gutter-md transition-colors duration-state-change',
              textSize === 'normal'
                ? 'bg-primary-container/60 border-2 border-primary'
                : 'bg-surface-container-lowest border border-outline-variant/60 shadow-card',
            ].join(' ')}
          >
            <div>
              <p
                className={[
                  'font-title text-title-lg',
                  textSize === 'normal' ? 'text-primary' : 'text-on-surface',
                ].join(' ')}
              >
                Normal
              </p>
              <p
                className={[
                  'font-body text-body-md mt-gutter-xs',
                  textSize === 'normal'
                    ? 'text-on-primary-container'
                    : 'text-on-surface-variant',
                ].join(' ')}
              >
                Ukuran standar, muat lebih banyak baris
              </p>
            </div>
            {textSize === 'normal' ? (
              <CheckCircle2
                className="w-6 h-6 text-primary shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : (
              <Circle
                className="w-6 h-6 text-on-surface-variant shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            )}
          </button>

          {/* Option 2: Besar (Lebih Mudah Dibaca) */}
          <button
            type="button"
            onClick={() => handleSizeChange('besar')}
            className={[
              'w-full text-left rounded-lg p-gutter-lg flex items-center justify-between gap-gutter-md transition-colors duration-state-change',
              textSize === 'besar'
                ? 'bg-primary-container/60 border-2 border-primary'
                : 'bg-surface-container-lowest border border-outline-variant/60 shadow-card',
            ].join(' ')}
          >
            <div>
              <p
                className={[
                  'font-headline text-headline-md',
                  textSize === 'besar' ? 'text-primary' : 'text-on-surface',
                ].join(' ')}
              >
                Besar (Lebih Mudah Dibaca)
              </p>
              <p
                className={[
                  'font-body text-body-lg mt-gutter-xs',
                  textSize === 'besar'
                    ? 'text-on-primary-container'
                    : 'text-on-surface-variant',
                ].join(' ')}
              >
                Angka Rupiah lebih besar &amp; jelas
              </p>
            </div>
            {textSize === 'besar' ? (
              <CheckCircle2
                className="w-6 h-6 text-primary shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : (
              <Circle
                className="w-6 h-6 text-on-surface-variant shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </section>

      {/* Mode Gelap Toggle Row */}
      <section aria-label="Mode Gelap" className="flex flex-col gap-gutter-sm">
        <h2 className="font-label text-label-md text-on-surface-variant px-gutter-xs">
          Tampilan Layar
        </h2>

        <label className="bg-surface-container-lowest rounded-lg px-gutter-lg py-gutter-md shadow-card border border-outline-variant/60 min-h-[64px] flex items-center justify-between gap-gutter-md cursor-pointer">
          <div className="flex items-center gap-gutter-md">
            <div className="w-10 h-10 rounded-md bg-surface-container text-on-surface flex items-center justify-center shrink-0">
              <Moon className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <p className="font-title text-title-md text-on-surface">
                Mode Gelap
              </p>
              <p className="font-label text-label-md text-on-surface-variant">
                Nyaman dipakai di malam hari
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={darkMode}
            onChange={handleDarkModeToggle}
            aria-label="Aktifkan Mode Gelap"
            className="w-5 h-5 rounded text-primary border-outline-variant focus:ring-primary"
          />
        </label>
      </section>
    </SubPageLayout>
  );
}
