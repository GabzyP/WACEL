import { useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  HardDriveDownload,
  Upload,
} from 'lucide-react';
import { SubPageLayout } from '@/components/layout/SubPageLayout';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { useToast } from '@/lib/useToast';

const MONTHS = ['Oktober 2026', 'November 2026', 'Desember 2026'] as const;

export function EksporCadanganPage() {
  const [monthIdx, setMonthIdx] = useState(2);
  const { toastMessage, showToast } = useToast();

  const currentMonth = MONTHS[monthIdx];

  return (
    <SubPageLayout
      title="Ekspor & Cadangan Data"
      mainClassName="pt-gutter-lg gap-section"
    >
      <ToastNotice message={toastMessage} />

      {/* Offline-First Status Card */}
      <section aria-label="Status Penyimpanan Offline">
        <div className="bg-surface-container-lowest rounded-lg p-gutter-xl shadow-card border border-outline-variant/60 flex flex-col gap-gutter-sm">
          <div>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-income-container text-on-income-container font-label text-label-md">
              <CheckCircle2
                className="w-4 h-4 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Data Tersimpan di HP (Offline)</span>
            </span>
          </div>
          <p className="font-body text-body-md text-on-surface">
            Semua catatan usaha tersimpan aman di perangkat Anda tanpa butuh
            internet.
          </p>
          <p className="font-label text-label-md text-on-surface-variant tabular-nums">
            Cadangan terakhir: Hari ini, 09.00
          </p>
        </div>
      </section>

      {/* Section 1: Cadangkan & Pulihkan */}
      <section
        aria-label="Cadangkan dan Pulihkan"
        className="flex flex-col gap-gutter-md"
      >
        <h2 className="font-headline text-headline-md text-on-surface">
          Cadangkan &amp; Pulihkan
        </h2>

        <div className="flex flex-col gap-gutter-sm">
          <button
            type="button"
            onClick={() =>
              showToast('File cadangan JSON WACEL disiapkan (simulasi)')
            }
            className="w-full text-left bg-surface-container-lowest rounded-lg p-gutter-lg shadow-card border border-outline-variant/60 hover:border-primary/40 active:scale-[0.99] transition-transform duration-state-change flex items-center justify-between gap-gutter-md"
          >
            <div className="flex items-center gap-gutter-md min-w-0">
              <div className="w-12 h-12 rounded-md bg-primary text-on-primary flex items-center justify-center shrink-0">
                <HardDriveDownload
                  className="w-6 h-6"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0">
                <p className="font-title text-title-md text-on-surface">
                  Buat Cadangan Sekarang
                </p>
                <p className="font-body text-body-md text-on-surface-variant">
                  Simpan file cadangan lokal ke HP
                </p>
              </div>
            </div>
            <ChevronRight
              className="w-5 h-5 text-on-surface-variant shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() =>
              showToast('Pilih file cadangan JSON untuk dipulihkan (simulasi)')
            }
            className="w-full text-left bg-surface-container-lowest rounded-lg p-gutter-lg shadow-card border border-outline-variant/60 hover:border-primary/40 active:scale-[0.99] transition-transform duration-state-change flex items-center justify-between gap-gutter-md"
          >
            <div className="flex items-center gap-gutter-md min-w-0">
              <div className="w-12 h-12 rounded-md bg-primary-container text-primary flex items-center justify-center shrink-0">
                <Upload className="w-6 h-6" strokeWidth={2} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="font-title text-title-md text-on-surface">
                  Pulihkan Data dari File
                </p>
                <p className="font-body text-body-md text-on-surface-variant">
                  Kembalikan data dari file cadangan
                </p>
              </div>
            </div>
            <ChevronRight
              className="w-5 h-5 text-on-surface-variant shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>
        </div>
      </section>

      {/* Section 2: Ekspor Laporan */}
      <section
        aria-label="Ekspor Laporan"
        className="flex flex-col gap-gutter-md"
      >
        <h2 className="font-headline text-headline-md text-on-surface">
          Ekspor Laporan
        </h2>

        {/* Date Period Selector */}
        <div className="bg-surface-container-lowest rounded-md px-gutter-md py-gutter-xs border border-outline-variant flex items-center justify-between">
          <button
            type="button"
            aria-label="Bulan sebelumnya"
            disabled={monthIdx === 0}
            onClick={() => setMonthIdx((i) => Math.max(0, i - 1))}
            className="w-11 h-11 rounded-sm text-on-surface-variant hover:bg-surface-container disabled:opacity-40 inline-flex items-center justify-center"
          >
            <ChevronLeft className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          </button>
          <span className="font-title text-title-md text-on-surface">
            {currentMonth}
          </span>
          <button
            type="button"
            aria-label="Bulan berikutnya"
            disabled={monthIdx === MONTHS.length - 1}
            onClick={() => setMonthIdx((i) => Math.min(MONTHS.length - 1, i + 1))}
            className="w-11 h-11 rounded-sm text-on-surface-variant hover:bg-surface-container disabled:opacity-40 inline-flex items-center justify-center"
          >
            <ChevronRight className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <button
            type="button"
            onClick={() =>
              showToast(`Unduh Laporan PDF ${currentMonth} (simulasi)`)
            }
            className="w-full text-left bg-surface-container-lowest rounded-lg p-gutter-lg shadow-card border border-outline-variant/60 hover:border-primary/40 active:scale-[0.99] transition-transform duration-state-change flex items-center justify-between gap-gutter-md"
          >
            <div className="flex items-center gap-gutter-md min-w-0">
              <div className="w-12 h-12 rounded-md bg-expense-container text-expense flex items-center justify-center shrink-0">
                <FileText className="w-6 h-6" strokeWidth={2} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="font-title text-title-md text-on-surface">
                  Unduh Laporan PDF
                </p>
                <p className="font-body text-body-md text-on-surface-variant">
                  Ringkasan laba rugi siap cetak
                </p>
              </div>
            </div>
            <Download
              className="w-5 h-5 text-primary shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() =>
              showToast(`Unduh Excel / CSV ${currentMonth} (simulasi)`)
            }
            className="w-full text-left bg-surface-container-lowest rounded-lg p-gutter-lg shadow-card border border-outline-variant/60 hover:border-primary/40 active:scale-[0.99] transition-transform duration-state-change flex items-center justify-between gap-gutter-md"
          >
            <div className="flex items-center gap-gutter-md min-w-0">
              <div className="w-12 h-12 rounded-md bg-income-container text-income flex items-center justify-center shrink-0">
                <FileSpreadsheet
                  className="w-6 h-6"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0">
                <p className="font-title text-title-md text-on-surface">
                  Unduh Data Excel / CSV
                </p>
                <p className="font-body text-body-md text-on-surface-variant">
                  Tabel transaksi lengkap per hari
                </p>
              </div>
            </div>
            <Download
              className="w-5 h-5 text-primary shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>
        </div>
      </section>
    </SubPageLayout>
  );
}
