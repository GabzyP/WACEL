import { useState } from 'react';
import { ArrowLeftRight, Plus } from 'lucide-react';
import {
  BrilinkSheet,
  DetailRiwayatSheet,
  PenjualanPulsaSheet,
  PindahkanSaldoSheet,
  TransaksiTunaiSheet,
  type BrilinkPayload,
  type HistoryEditPayload,
  type HistorySheetItem,
  type PenjualanPulsaPayload,
  type PindahkanSaldoPayload,
  type TransaksiTunaiPayload,
} from '@/components/sheets';
import { MediaThumb } from '@/components/ui/MediaThumb';
import { ToastNotice } from '@/components/ui/ToastNotice';
import {
  ASSET_CARDS_MOCK,
  DAILY_SUMMARY_MOCK,
  type AssetCardMock,
  type AssetId,
  type AssetRecentTxMock,
} from '@/data/mockData';
import { formatRupiah } from '@/lib/format';
import { useToast } from '@/lib/useToast';

type ActiveSheet =
  | null
  | { type: 'transfer' }
  | { type: 'brilink' }
  | { type: 'cash' }
  | { type: 'jolona' }
  | { type: 'row'; assetId: AssetId; assetName: string; tx: AssetRecentTxMock };

function formatAssetTxAmount(tx: AssetRecentTxMock): string {
  const prefix = tx.amountTone === 'income' ? '+' : '-';
  return `${prefix}${formatRupiah(Math.abs(tx.amount))}`;
}

export function AsetPage() {
  const [assets, setAssets] = useState<AssetCardMock[]>(ASSET_CARDS_MOCK);
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const { toastMessage, showToast } = useToast();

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

  const handleSaveBrilink = (payload: BrilinkPayload) => {
    closeSheet();
    showToast(
      `BRILink ${payload.service} ${formatRupiah(payload.nominal)} dicatat`,
    );
  };

  const handleSavePulsa = (payload: PenjualanPulsaPayload) => {
    closeSheet();
    showToast(
      `Penjualan pulsa ${formatRupiah(payload.sellPrice)} dicatat`,
    );
  };

  const handleSaveTunai = (payload: TransaksiTunaiPayload) => {
    closeSheet();
    const label = payload.direction === 'income' ? 'Pemasukan' : 'Pengeluaran';
    showToast(`${label} tunai ${formatRupiah(payload.nominal)} dicatat`);
  };

  const handleSaveTransfer = (payload: PindahkanSaldoPayload) => {
    closeSheet();
    showToast(`Pindah saldo ${formatRupiah(payload.nominal)} dicatat`);
  };

  const rowSheetItem: HistorySheetItem | null =
    activeSheet?.type === 'row'
      ? {
          id: activeSheet.tx.id,
          title: activeSheet.tx.title,
          subtitle: `${activeSheet.tx.subtitle} • ${activeSheet.assetName}`,
          amount: activeSheet.tx.amount,
          amountTone: activeSheet.tx.amountTone,
        }
      : null;

  const handleEditAssetRow = (payload: HistoryEditPayload) => {
    if (activeSheet?.type !== 'row') return;
    const targetAssetId = activeSheet.assetId;
    setAssets((prev) =>
      prev.map((asset) =>
        asset.id === targetAssetId
          ? {
              ...asset,
              recentTransactions: asset.recentTransactions.map((tx) =>
                tx.id === payload.id
                  ? { ...tx, title: payload.title, amount: payload.amount }
                  : tx,
              ),
            }
          : asset,
      ),
    );
    showToast('Perubahan riwayat disimpan (simulasi)');
  };

  const handleDeleteAssetRow = (txId: string) => {
    if (activeSheet?.type !== 'row') return;
    const targetAssetId = activeSheet.assetId;
    setAssets((prev) =>
      prev.map((asset) =>
        asset.id === targetAssetId
          ? {
              ...asset,
              recentTransactions: asset.recentTransactions.filter(
                (tx) => tx.id !== txId,
              ),
            }
          : asset,
      ),
    );
    showToast('Riwayat transaksi dihapus (simulasi)');
  };

  return (
    <div className="flex flex-col gap-section">
      <ToastNotice message={toastMessage} />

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
        {assets.map((asset) => (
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
              {asset.recentTransactions.length === 0 ? (
                <li className="py-gutter-sm font-body text-body-md text-on-surface-variant text-center">
                  Belum ada transaksi terbaru
                </li>
              ) : (
                asset.recentTransactions.map((tx) => (
                  <li key={tx.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSheet({
                          type: 'row',
                          assetId: asset.id,
                          assetName: asset.name,
                          tx,
                        })
                      }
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
                ))
              )}
            </ul>
          </article>
        ))}
      </section>

      {/* Bottom Sheet 3: Transaksi BRILink */}
      <BrilinkSheet
        open={activeSheet?.type === 'brilink'}
        onClose={closeSheet}
        onSave={handleSaveBrilink}
      />

      {/* Bottom Sheet 4: Penjualan Pulsa (JOLONA) */}
      <PenjualanPulsaSheet
        open={activeSheet?.type === 'jolona'}
        onClose={closeSheet}
        onSave={handleSavePulsa}
      />

      {/* Bottom Sheet 5: Transaksi Tunai Umum (Cash) */}
      <TransaksiTunaiSheet
        open={activeSheet?.type === 'cash'}
        onClose={closeSheet}
        onSave={handleSaveTunai}
      />

      {/* Bottom Sheet 6: Pindahkan Saldo */}
      <PindahkanSaldoSheet
        open={activeSheet?.type === 'transfer'}
        onClose={closeSheet}
        onSave={handleSaveTransfer}
      />

      {/* Bottom Sheet 7: Detail / Edit / Hapus Riwayat */}
      <DetailRiwayatSheet
        open={rowSheetItem !== null}
        item={rowSheetItem}
        onClose={closeSheet}
        onEditSave={handleEditAssetRow}
        onDeleteConfirm={handleDeleteAssetRow}
      />
    </div>
  );
}
