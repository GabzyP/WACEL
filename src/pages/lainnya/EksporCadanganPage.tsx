import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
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
import { db } from '@/db';
import {
  formatMonthYear,
  formatShortDate,
  formatTimeHHMM,
} from '@/lib/format';
import { useToast } from '@/lib/useToast';
import {
  downloadBackupFile,
  exportReportPdf,
  exportTransactionsCsv,
  getEndOfDayMs,
  getStartOfDayMs,
  restoreBackupJson,
} from '@/services';

export function EksporCadanganPage() {
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const transactions = useLiveQuery(
    () => db.transactions.orderBy('timestamp').reverse().toArray(),
    [],
    [],
  );

  const [monthOffset, setMonthOffset] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { toastMessage, showToast } = useToast();

  const monthRange = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    const end = new Date(now.getFullYear(), now.getMonth() + monthOffset + 1, 0);
    return {
      startMs: getStartOfDayMs(start),
      endMs: getEndOfDayMs(end),
      label: formatMonthYear(start),
    };
  }, [monthOffset]);

  const monthTransactions = useMemo(
    () =>
      transactions.filter(
        (tx) =>
          tx.timestamp >= monthRange.startMs && tx.timestamp <= monthRange.endMs,
      ),
    [transactions, monthRange.startMs, monthRange.endMs],
  );

  const lastBackupLabel = useMemo(() => {
    if (!settings?.lastBackupAt) return 'Belum pernah dicadangkan';
    const d = new Date(settings.lastBackupAt);
    if (Number.isNaN(d.getTime())) return 'Belum pernah dicadangkan';
    return `${formatShortDate(d)}, ${formatTimeHHMM(d.getTime())}`;
  }, [settings?.lastBackupAt]);

  const handleBackupNow = async () => {
    const fileName = await downloadBackupFile();
    showToast(`Cadangan tersimpan: ${fileName}`);
  };

  const handleRestoreFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      await restoreBackupJson(text);
      showToast('Data berhasil dipulihkan dari file cadangan');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal memulihkan file cadangan',
      );
    }
  };

  const handleExportPdf = () => {
    const fileName = exportReportPdf({
      businessName: settings?.businessName ?? 'Warung WACEL Siti',
      periodLabel: monthRange.label,
      transactions: monthTransactions,
    });
    showToast(`PDF diunduh: ${fileName}`);
  };

  const handleExportCsv = () => {
    const fileName = exportTransactionsCsv(monthTransactions, monthRange.label);
    showToast(`CSV/Excel diunduh: ${fileName}`);
  };

  return (
    <SubPageLayout
      title="Ekspor & Cadangan Data"
      mainClassName="pt-gutter-lg gap-section"
    >
      <ToastNotice message={toastMessage} />

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleRestoreFile}
        className="sr-only"
      />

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
            Cadangan terakhir: {lastBackupLabel}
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
            onClick={handleBackupNow}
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
                  Simpan file cadangan lokal (.json) ke HP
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
            onClick={() => fileInputRef.current?.click()}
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
                  Kembalikan data dari file cadangan (.json)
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
            onClick={() => setMonthOffset((prev) => prev - 1)}
            className="w-11 h-11 rounded-sm text-on-surface-variant hover:bg-surface-container inline-flex items-center justify-center"
          >
            <ChevronLeft className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          </button>
          <span className="font-title text-title-md text-on-surface">
            {monthRange.label}
          </span>
          <button
            type="button"
            aria-label="Bulan berikutnya"
            disabled={monthOffset >= 0}
            onClick={() => setMonthOffset((prev) => Math.min(0, prev + 1))}
            className="w-11 h-11 rounded-sm text-on-surface-variant hover:bg-surface-container disabled:opacity-40 inline-flex items-center justify-center"
          >
            <ChevronRight className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <button
            type="button"
            onClick={handleExportPdf}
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
                  Ringkasan laba rugi siap cetak ({monthTransactions.length}{' '}
                  transaksi)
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
            onClick={handleExportCsv}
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
