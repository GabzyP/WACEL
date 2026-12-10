import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { SubPageLayout } from '@/components/layout/SubPageLayout';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { db, type AssetId, type DebtRecord, type DebtType } from '@/db';
import {
  formatRupiah,
  formatShortDate,
  formatShortDayMonth,
} from '@/lib/format';
import { useToast } from '@/lib/useToast';
import { createDebt, recordDebtPayment } from '@/services';

const ASSET_OPTIONS: readonly { id: AssetId; label: string }[] = [
  { id: 'cash', label: 'Cash' },
  { id: 'bri', label: 'BRI' },
  { id: 'jolona', label: 'JOLONA' },
];

export function HutangPiutangPage() {
  const records = useLiveQuery(
    () => db.debts.orderBy('createdAt').reverse().toArray(),
    [],
    [],
  );

  const [activeTab, setActiveTab] = useState<DebtType>('piutang');

  // Sheet 1: + Catat
  const [catatOpen, setCatatOpen] = useState(false);
  const [catatType, setCatatType] = useState<DebtType>('piutang');
  const [catatName, setCatatName] = useState('');
  const [catatNominal, setCatatNominal] = useState('');
  const [catatDueDate, setCatatDueDate] = useState('');
  const [catatNote, setCatatNote] = useState('');

  // Sheet 2: Catat Bayar
  const [payingRecord, setPayingRecord] = useState<DebtRecord | null>(null);
  const [payNominal, setPayNominal] = useState('');
  const [payAsset, setPayAsset] = useState<AssetId>('cash');

  const { toastMessage, showToast } = useToast();

  const totals = useMemo(() => {
    let piutang = 0;
    let hutang = 0;
    for (const item of records) {
      const remaining = Math.max(0, item.totalAmount - item.paidAmount);
      if (item.type === 'piutang') piutang += remaining;
      else hutang += remaining;
    }
    return { piutang, hutang };
  }, [records]);

  const visibleRecords = useMemo(
    () => records.filter((item) => item.type === activeTab),
    [records, activeTab],
  );

  const openCatatSheet = () => {
    setCatatType(activeTab);
    setCatatName('');
    setCatatNominal('');
    setCatatDueDate('');
    setCatatNote('');
    setCatatOpen(true);
  };

  const handleSaveCatat = async () => {
    const parsed = Number(catatNominal);
    if (!catatName.trim() || Number.isNaN(parsed) || parsed <= 0) return;

    await createDebt({
      type: catatType,
      personName: catatName,
      totalAmount: parsed,
      dueDate: catatDueDate || null,
      note: catatNote || (catatType === 'piutang' ? 'Kasbon warung' : 'Tempo pemasok'),
    });

    setActiveTab(catatType);
    setCatatOpen(false);
    showToast(
      `${catatType === 'piutang' ? 'Piutang' : 'Hutang'} baru berhasil dicatat`,
    );
  };

  const openBayarSheet = (record: DebtRecord) => {
    const remaining = Math.max(0, record.totalAmount - record.paidAmount);
    setPayingRecord(record);
    setPayNominal(String(remaining));
    setPayAsset('cash');
  };

  const handleSaveBayar = async () => {
    if (!payingRecord) return;
    const paid = Number(payNominal);
    if (Number.isNaN(paid) || paid <= 0) return;

    await recordDebtPayment({
      debtId: payingRecord.id,
      amount: paid,
      assetId: payAsset,
    });

    setPayingRecord(null);
    showToast(`Pembayaran ${formatRupiah(paid)} tersimpan & saldo aset diperbarui`);
  };

  return (
    <SubPageLayout
      title="Hutang dan Piutang"
      rightAction={
        <button
          type="button"
          onClick={openCatatSheet}
          className="min-h-[44px] px-gutter-lg py-gutter-sm rounded-md bg-primary text-on-primary hover:bg-on-primary-container active:scale-95 transition-transform duration-state-change ease-state-change inline-flex items-center justify-center gap-gutter-xs"
        >
          <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
          <span className="font-label text-label-lg">Catat</span>
        </button>
      }
    >
      <ToastNotice message={toastMessage} />

      {/* 2-Column Summary Card */}
      <section aria-label="Ringkasan Hutang dan Piutang">
        <div className="bg-surface-container-lowest rounded-lg p-gutter-lg shadow-card border border-outline-variant/60 grid grid-cols-2 gap-gutter-md">
          <div className="pr-gutter-sm border-r border-outline-variant">
            <p className="font-label text-label-md text-on-surface-variant">
              Total Piutang (Kasbon)
            </p>
            <p className="font-headline text-headline-md text-income tabular-nums mt-gutter-xs">
              {formatRupiah(totals.piutang)}
            </p>
          </div>
          <div className="pl-gutter-xs">
            <p className="font-label text-label-md text-on-surface-variant">
              Total Hutang
            </p>
            <p className="font-headline text-headline-md text-expense tabular-nums mt-gutter-xs">
              {formatRupiah(totals.hutang)}
            </p>
          </div>
        </div>
      </section>

      {/* 2-Tab Segmented Control */}
      <section aria-label="Kategori Catatan">
        <div
          role="tablist"
          aria-label="Pilih Piutang atau Hutang"
          className="bg-surface-container p-gutter-xs rounded-md grid grid-cols-2 gap-gutter-xs"
        >
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'piutang'}
            onClick={() => setActiveTab('piutang')}
            className={[
              'min-h-[44px] px-gutter-md rounded-sm font-label text-label-lg transition-colors duration-state-change',
              activeTab === 'piutang'
                ? 'bg-surface-container-lowest text-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface',
            ].join(' ')}
          >
            Piutang Pelanggan
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'hutang'}
            onClick={() => setActiveTab('hutang')}
            className={[
              'min-h-[44px] px-gutter-md rounded-sm font-label text-label-lg transition-colors duration-state-change',
              activeTab === 'hutang'
                ? 'bg-surface-container-lowest text-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface',
            ].join(' ')}
          >
            Hutang Pemasok
          </button>
        </div>
      </section>

      {/* Records Panel */}
      <section
        aria-label={
          activeTab === 'piutang'
            ? 'Daftar Piutang Pelanggan'
            : 'Daftar Hutang Pemasok'
        }
        className="flex flex-col gap-gutter-md"
      >
        {visibleRecords.length === 0 ? (
          <div className="bg-surface-container-lowest rounded-lg p-gutter-xl shadow-card border border-outline-variant/60 text-center flex flex-col items-center gap-gutter-sm">
            <p className="font-title text-title-md text-on-surface">
              Belum ada catatan {activeTab === 'piutang' ? 'piutang' : 'hutang'}
            </p>
            <p className="font-body text-body-md text-on-surface-variant">
              {activeTab === 'piutang'
                ? 'Catat kasbon pelanggan di sini agar mudah dipantau dan ditagih.'
                : 'Catat tempo atau hutang ke pemasok di sini agar pembayaran tertata.'}
            </p>
            <button
              type="button"
              onClick={openCatatSheet}
              className="mt-gutter-xs min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs"
            >
              <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              <span>
                Catat {activeTab === 'piutang' ? 'Piutang' : 'Hutang'}
              </span>
            </button>
          </div>
        ) : (
          visibleRecords.map((record) => {
            const remainingAmount = Math.max(
              0,
              record.totalAmount - record.paidAmount,
            );
            const isLunas = record.status === 'lunas' || remainingAmount === 0;
            const amountClass = isLunas
              ? 'text-income'
              : record.type === 'hutang'
                ? 'text-expense'
                : 'text-on-surface';

            const lastPayment = record.payments[record.payments.length - 1];
            const dateMeta = isLunas && lastPayment
              ? `${formatShortDate(record.createdAt)} • Dibayar ${formatShortDayMonth(lastPayment.timestamp)}`
              : record.dueDate
                ? `${formatShortDate(record.createdAt)} • Jatuh tempo ${formatShortDayMonth(record.dueDate)}`
                : formatShortDate(record.createdAt);

            return (
              <article
                key={record.id}
                className="bg-surface-container-lowest rounded-lg p-gutter-lg shadow-card border border-outline-variant/60 flex flex-col gap-gutter-md"
              >
                <div className="flex items-start justify-between gap-gutter-md">
                  <div className="min-w-0">
                    <h2 className="font-title text-title-lg text-on-surface">
                      {record.personName}
                    </h2>
                    <p className="font-body text-body-md text-on-surface-variant mt-gutter-xs text-balance">
                      {record.note}
                    </p>
                    <p className="font-label text-label-sm text-on-surface-variant mt-gutter-xs tabular-nums">
                      {dateMeta}
                    </p>
                  </div>
                  <span
                    className={[
                      'inline-block px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm shrink-0',
                      isLunas
                        ? 'bg-income-container text-on-income-container'
                        : 'bg-warning-container text-on-warning-container',
                    ].join(' ')}
                  >
                    {isLunas ? 'Lunas' : 'Belum Lunas'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-gutter-md pt-gutter-sm border-t border-outline-variant">
                  <div>
                    <p className="font-label text-label-sm text-on-surface-variant">
                      {record.type === 'piutang'
                        ? 'Sisa Tagihan'
                        : 'Sisa Hutang'}
                    </p>
                    <p
                      className={[
                        'font-headline text-headline-md tabular-nums',
                        amountClass,
                      ].join(' ')}
                    >
                      {formatRupiah(remainingAmount)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isLunas}
                    onClick={() => openBayarSheet(record)}
                    className={[
                      'min-h-[44px] px-gutter-lg rounded-md font-label text-label-lg shrink-0 transition-colors duration-state-change',
                      isLunas
                        ? 'bg-surface-container text-on-surface-variant cursor-not-allowed'
                        : 'bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary active:scale-95',
                    ].join(' ')}
                  >
                    Catat Bayar
                  </button>
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* Bottom Sheet 1: + Catat Hutang / Piutang */}
      <BottomSheet
        open={catatOpen}
        onClose={() => setCatatOpen(false)}
        title="Catat Hutang / Piutang"
      >
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">
            Jenis Catatan
          </span>
          <div className="grid grid-cols-2 gap-gutter-sm">
            {(['piutang', 'hutang'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setCatatType(type)}
                className={[
                  'min-h-[48px] rounded-md font-label text-label-lg transition-colors duration-state-change',
                  catatType === type
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface',
                ].join(' ')}
              >
                {type === 'piutang' ? 'Piutang' : 'Hutang'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="catat-nama"
            className="font-label text-label-md text-on-surface"
          >
            Nama
          </label>
          <input
            id="catat-nama"
            type="text"
            value={catatName}
            onChange={(event) => setCatatName(event.target.value)}
            placeholder={
              catatType === 'piutang'
                ? 'Contoh: Pak Agus'
                : 'Contoh: Agen Beras Makmur'
            }
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg focus:border-primary focus:ring-primary"
          />
        </div>

        <div className="grid grid-cols-2 gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="catat-nominal"
              className="font-label text-label-md text-on-surface"
            >
              Nominal (Rp)
            </label>
            <input
              id="catat-nominal"
              type="number"
              inputMode="numeric"
              min={0}
              value={catatNominal}
              onChange={(event) => setCatatNominal(event.target.value)}
              placeholder="175000"
              className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="catat-jatuh-tempo"
              className="font-label text-label-md text-on-surface"
            >
              Jatuh Tempo
            </label>
            <input
              id="catat-jatuh-tempo"
              type="date"
              value={catatDueDate}
              onChange={(event) => setCatatDueDate(event.target.value)}
              className="w-full min-h-[48px] px-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-md tabular-nums focus:border-primary focus:ring-primary"
            />
          </div>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="catat-note"
            className="font-label text-label-md text-on-surface"
          >
            Catatan
          </label>
          <input
            id="catat-note"
            type="text"
            value={catatNote}
            onChange={(event) => setCatatNote(event.target.value)}
            placeholder="Contoh: Kasbon beras & rokok"
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md focus:border-primary focus:ring-primary"
          />
        </div>

        <button
          type="button"
          onClick={handleSaveCatat}
          className="w-full min-h-[52px] rounded-md bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg shadow-sm mt-gutter-xs"
        >
          Simpan
        </button>
      </BottomSheet>

      {/* Bottom Sheet 2: Catat Bayar */}
      <BottomSheet
        open={payingRecord !== null}
        onClose={() => setPayingRecord(null)}
        title="Catat Pembayaran"
        subtitle={
          payingRecord
            ? `${payingRecord.personName} • Sisa ${formatRupiah(
                Math.max(0, payingRecord.totalAmount - payingRecord.paidAmount),
              )}`
            : undefined
        }
        subtitleClassName="text-on-surface-variant text-body-md font-body"
      >
        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="bayar-nominal"
            className="font-label text-label-md text-on-surface"
          >
            Nominal Bayar (Rp)
          </label>
          <input
            id="bayar-nominal"
            type="number"
            inputMode="numeric"
            min={0}
            value={payNominal}
            onChange={(event) => setPayNominal(event.target.value)}
            placeholder="Masukkan jumlah cicilan atau lunas"
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">
            {payingRecord?.type === 'piutang'
              ? 'Masuk ke Aset'
              : 'Bayar dari Aset'}
          </span>
          <div className="grid grid-cols-3 gap-gutter-sm">
            {ASSET_OPTIONS.map((asset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() => setPayAsset(asset.id)}
                className={[
                  'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
                  payAsset === asset.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface',
                ].join(' ')}
              >
                {asset.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveBayar}
          className="w-full min-h-[52px] rounded-md bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg shadow-sm"
        >
          Simpan Pembayaran
        </button>
      </BottomSheet>
    </SubPageLayout>
  );
}
