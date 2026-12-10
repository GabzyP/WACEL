import { useState } from 'react';
import {
  ArrowLeftRight,
  Info,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { MediaThumb } from '@/components/ui/MediaThumb';
import {
  ASSET_CARDS_MOCK,
  DAILY_SUMMARY_MOCK,
  type AssetId,
  type AssetRecentTxMock,
} from '@/data/mockData';
import { formatRupiah } from '@/lib/format';

type ActiveSheet =
  | null
  | { type: 'transfer' }
  | { type: 'brilink' }
  | { type: 'cash' }
  | { type: 'jolona' }
  | { type: 'row'; tx: AssetRecentTxMock };

type BriService = 'Transfer' | 'Tarik Tunai' | 'Setor Tunai';

const ASSET_PILLS: readonly { id: AssetId; label: string }[] = [
  { id: 'cash', label: 'Cash' },
  { id: 'bri', label: 'BRI' },
  { id: 'jolona', label: 'JOLONA' },
];

const BRI_SERVICES: readonly BriService[] = [
  'Transfer',
  'Tarik Tunai',
  'Setor Tunai',
];

function formatAssetTxAmount(tx: AssetRecentTxMock): string {
  const prefix = tx.amountTone === 'income' ? '+' : '-';
  return `${prefix}${formatRupiah(Math.abs(tx.amount))}`;
}

export function AsetPage() {
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);

  // State UI statis untuk form bottom sheet
  const [fromAsset, setFromAsset] = useState<AssetId>('bri');
  const [toAsset, setToAsset] = useState<AssetId>('jolona');
  const [briService, setBriService] = useState<BriService>('Transfer');
  const [cashDirection, setCashDirection] = useState<'income' | 'expense'>(
    'income',
  );
  const [pulsaReceiver, setPulsaReceiver] = useState<'cash' | 'bri'>('cash');

  const closeSheet = () => setActiveSheet(null);

  const openAssetTransactionSheet = (assetId: AssetId) => {
    if (assetId === 'bri') {
      setActiveSheet({ type: 'brilink' });
    } else if (assetId === 'cash') {
      setActiveSheet({ type: 'cash' });
    } else {
      setActiveSheet({ type: 'jolona' });
    }
  };

  return (
    <div className="flex flex-col gap-section">
      {/* Total Semua Aset Summary Card + Pindahkan Saldo CTA */}
      <section aria-label="Total Semua Aset" className="flex flex-col gap-gutter-md">
        <div className="bg-primary text-on-primary rounded-lg p-gutter-xl shadow-hero-primary">
          <p className="font-label text-label-md text-primary-container">
            Total Semua Aset
          </p>
          <p className="font-display text-display-lg text-on-primary tabular-nums mt-gutter-xs">
            {formatRupiah(DAILY_SUMMARY_MOCK.totalAssets)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveSheet({ type: 'transfer' })}
          className="w-full min-h-12 px-gutter-xl py-gutter-md rounded-md bg-primary-container text-on-primary-container hover:bg-surface-container-high active:scale-[0.98] transition-transform duration-state-change ease-state-change inline-flex items-center justify-center gap-gutter-sm"
        >
          <ArrowLeftRight className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          <span className="font-label text-label-lg">Pindahkan Saldo</span>
        </button>
      </section>

      {/* Exactly 3 Stacked Full-Width Asset Cards: Cash, BRI ••••1234, JOLONA */}
      <section aria-label="Daftar Aset" className="flex flex-col gap-gutter-lg">
        {ASSET_CARDS_MOCK.map((asset) => (
          <article
            key={asset.id}
            className="bg-surface-container-lowest rounded-lg p-gutter-lg shadow-card border border-outline-variant/60 flex flex-col gap-gutter-md"
          >
            <div className="flex items-start justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md min-w-0">
                <MediaThumb
                  src={asset.imageUrl}
                  alt={asset.name}
                  fallbackKind={asset.id}
                  className="w-11 h-11 rounded-md border border-outline-variant/60 shrink-0"
                  iconClassName="w-5 h-5"
                />
                <div className="min-w-0">
                  <h2 className="font-title text-title-lg text-on-surface truncate">
                    {asset.name}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openAssetTransactionSheet(asset.id)}
                className={[
                  'min-h-[44px] px-gutter-md rounded-md transition-colors duration-state-change font-label text-label-md inline-flex items-center gap-gutter-xs shrink-0',
                  asset.primaryActionHighlight
                    ? 'bg-primary text-on-primary hover:bg-on-primary-container'
                    : 'bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary',
                ].join(' ')}
              >
                <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                <span>Transaksi</span>
              </button>
            </div>

            <div>
              <p className="font-display text-display-lg-mobile text-on-surface tabular-nums">
                {formatRupiah(asset.balance)}
              </p>
              <div className="flex items-center gap-gutter-lg mt-gutter-xs flex-wrap">
                <span className="font-label text-label-md text-income tabular-nums">
                  Masuk: +{formatRupiah(asset.incomeToday)}
                </span>
                <span className="font-label text-label-md text-expense tabular-nums">
                  Keluar: -{formatRupiah(asset.expenseToday)}
                </span>
              </div>
            </div>

            <ul className="divide-y divide-outline-variant border-t border-outline-variant pt-gutter-xs">
              {asset.recentTransactions.map((tx) => (
                <li key={tx.id}>
                  <button
                    type="button"
                    onClick={() => setActiveSheet({ type: 'row', tx })}
                    className="w-full text-left py-gutter-sm min-h-[48px] flex items-center justify-between gap-gutter-md hover:bg-surface-container-low rounded-sm px-gutter-xs transition-colors duration-state-change"
                  >
                    <div className="min-w-0">
                      <p className="font-body text-body-md text-on-surface">
                        {tx.title}
                      </p>
                      <p className="font-label text-label-sm text-on-surface-variant">
                        {tx.subtitle}
                      </p>
                    </div>
                    <span
                      className={[
                        'font-label text-label-lg tabular-nums shrink-0',
                        tx.amountTone === 'income'
                          ? 'text-income'
                          : 'text-expense',
                      ].join(' ')}
                    >
                      {formatAssetTxAmount(tx)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      {/* Bottom Sheet 1: Transaksi BRILink */}
      <BottomSheet
        open={activeSheet?.type === 'brilink'}
        onClose={closeSheet}
        title="Transaksi BRILink"
      >
        <div className="grid grid-cols-3 gap-gutter-sm">
          {BRI_SERVICES.map((service) => (
            <button
              key={service}
              type="button"
              onClick={() => setBriService(service)}
              className={[
                'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
                briService === service
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface',
              ].join(' ')}
            >
              {service}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="bri-nominal"
            className="font-label text-label-md text-on-surface"
          >
            Nominal Transaksi
          </label>
          <input
            id="bri-nominal"
            type="number"
            inputMode="numeric"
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
            placeholder="Contoh: 5000"
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
          />
        </div>

        <div className="bg-primary-container rounded-md px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
          <Info className="w-4 h-4 text-primary shrink-0" strokeWidth={2} aria-hidden="true" />
          <p className="font-label text-label-md text-on-primary-container">
            Saldo BRI dan Cash akan menyesuaikan otomatis.
          </p>
        </div>

        <input
          type="text"
          placeholder="Tambahkan catatan…"
          className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md focus:border-primary focus:ring-primary"
        />

        <button
          type="button"
          onClick={closeSheet}
          className="w-full min-h-[52px] rounded-md bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg shadow-sm"
        >
          Simpan Transaksi
        </button>
      </BottomSheet>

      {/* Bottom Sheet 2: Pindahkan Saldo */}
      <BottomSheet
        open={activeSheet?.type === 'transfer'}
        onClose={closeSheet}
        title="Pindahkan Saldo"
      >
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">
            Dari Aset
          </span>
          <div className="grid grid-cols-3 gap-gutter-sm">
            {ASSET_PILLS.map((asset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() => setFromAsset(asset.id)}
                className={[
                  'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
                  fromAsset === asset.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface',
                ].join(' ')}
              >
                {asset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">
            Ke Aset
          </span>
          <div className="grid grid-cols-3 gap-gutter-sm">
            {ASSET_PILLS.map((asset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() => setToAsset(asset.id)}
                className={[
                  'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
                  toAsset === asset.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface',
                ].join(' ')}
              >
                {asset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="tf-nominal"
            className="font-label text-label-md text-on-surface"
          >
            Nominal
          </label>
          <input
            id="tf-nominal"
            type="number"
            inputMode="numeric"
            placeholder="Contoh: 500000"
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
          />
        </div>

        <input
          type="text"
          placeholder="Tambahkan catatan…"
          className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md focus:border-primary focus:ring-primary"
        />

        <button
          type="button"
          onClick={closeSheet}
          className="w-full min-h-[52px] rounded-md bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg shadow-sm"
        >
          Simpan Transaksi
        </button>
      </BottomSheet>

      {/* Bottom Sheet 3: Transaksi Cash Umum */}
      <BottomSheet
        open={activeSheet?.type === 'cash'}
        onClose={closeSheet}
        title="Transaksi Cash"
      >
        <div className="grid grid-cols-2 gap-gutter-sm">
          <button
            type="button"
            onClick={() => setCashDirection('income')}
            className={[
              'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
              cashDirection === 'income'
                ? 'bg-income text-on-income'
                : 'bg-surface-container text-on-surface',
            ].join(' ')}
          >
            Pemasukan (+)
          </button>
          <button
            type="button"
            onClick={() => setCashDirection('expense')}
            className={[
              'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
              cashDirection === 'expense'
                ? 'bg-expense text-on-expense'
                : 'bg-surface-container text-on-surface',
            ].join(' ')}
          >
            Pengeluaran (-)
          </button>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="cash-nominal"
            className="font-label text-label-md text-on-surface"
          >
            Nominal
          </label>
          <input
            id="cash-nominal"
            type="number"
            inputMode="numeric"
            placeholder="Contoh: 45000"
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="cash-keterangan"
            className="font-label text-label-md text-on-surface"
          >
            Keterangan
          </label>
          <input
            id="cash-keterangan"
            type="text"
            placeholder="Contoh: Belanja Dapur & Makan Siang"
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md focus:border-primary focus:ring-primary"
          />
        </div>

        <input
          type="text"
          placeholder="Tambahkan catatan…"
          className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md focus:border-primary focus:ring-primary"
        />

        <button
          type="button"
          onClick={closeSheet}
          className="w-full min-h-[52px] rounded-md bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg shadow-sm"
        >
          Simpan Transaksi
        </button>
      </BottomSheet>

      {/* Bottom Sheet 4: Transaksi Pulsa (JOLONA) */}
      <BottomSheet
        open={activeSheet?.type === 'jolona'}
        onClose={closeSheet}
        title="Jual Pulsa (JOLONA)"
      >
        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="pulsa-pembeli"
            className="font-label text-label-md text-on-surface"
          >
            Nomor / Nama Pembeli (Opsional)
          </label>
          <input
            id="pulsa-pembeli"
            type="text"
            placeholder="Contoh: Bu Rina — Token PLN 50rb"
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md focus:border-primary focus:ring-primary"
          />
        </div>

        <div className="grid grid-cols-2 gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="pulsa-modal"
              className="font-label text-label-md text-on-surface"
            >
              Modal Pulsa
            </label>
            <input
              id="pulsa-modal"
              type="number"
              inputMode="numeric"
              placeholder="50250"
              className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="pulsa-jual"
              className="font-label text-label-md text-on-surface"
            >
              Harga Jual
            </label>
            <input
              id="pulsa-jual"
              type="number"
              inputMode="numeric"
              placeholder="52500"
              className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
            />
          </div>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">
            Aset Penerima Pembayaran
          </span>
          <div className="grid grid-cols-2 gap-gutter-sm">
            {(['cash', 'bri'] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setPulsaReceiver(id)}
                className={[
                  'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
                  pulsaReceiver === id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface',
                ].join(' ')}
              >
                {id === 'cash' ? 'Cash' : 'BRI'}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          placeholder="Tambahkan catatan…"
          className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md focus:border-primary focus:ring-primary"
        />

        <button
          type="button"
          onClick={closeSheet}
          className="w-full min-h-[52px] rounded-md bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg shadow-sm"
        >
          Simpan Transaksi
        </button>
      </BottomSheet>

      {/* Bottom Sheet 5: Edit / Hapus Row */}
      <BottomSheet
        open={activeSheet?.type === 'row'}
        onClose={closeSheet}
        title={
          activeSheet?.type === 'row' ? activeSheet.tx.title : 'Detail Transaksi'
        }
        subtitle={
          activeSheet?.type === 'row'
            ? formatAssetTxAmount(activeSheet.tx)
            : 'Rp 0'
        }
      >
        <div className="grid grid-cols-2 gap-gutter-md pt-gutter-xs">
          <button
            type="button"
            onClick={closeSheet}
            className="min-h-[52px] rounded-md bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary font-title text-title-md flex items-center justify-center gap-gutter-sm transition-colors duration-state-change"
          >
            <Pencil className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={closeSheet}
            className="min-h-[52px] rounded-md bg-expense-container text-on-expense-container hover:bg-expense hover:text-on-expense font-title text-title-md flex items-center justify-center gap-gutter-sm transition-colors duration-state-change"
          >
            <Trash2 className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
            <span>Hapus</span>
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
