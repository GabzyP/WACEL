import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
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
import { db, type AssetId, type TransactionRecord } from '@/db';
import { formatRupiah, formatTimeHHMM } from '@/lib/format';
import { useToast } from '@/lib/useToast';
import {
  calculateAssetTodayFlow,
  calculateTotalAssets,
  deleteTransaction,
  editTransaction,
  recordAssetTransfer,
  recordBrilinkTransaction,
  recordCashGeneral,
  recordPulsaSale,
} from '@/services';

type ActiveSheet =
  | null
  | { type: 'transfer' }
  | { type: 'brilink' }
  | { type: 'cash' }
  | { type: 'jolona' }
  | { type: 'row'; assetId: AssetId; assetName: string; tx: TransactionRecord };

export function AsetPage() {
  const assets = useLiveQuery(() => db.assets.orderBy('order').toArray(), [], []);
  const transactions = useLiveQuery(
    () => db.transactions.orderBy('timestamp').reverse().toArray(),
    [],
    [],
  );

  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const { toastMessage, showToast } = useToast();

  const totalAssets = useMemo(() => calculateTotalAssets(assets), [assets]);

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

  const handleSaveBrilink = async (payload: BrilinkPayload) => {
    await recordBrilinkTransaction({
      service: payload.service,
      nominal: payload.nominal,
      fee: payload.fee,
      feeAssetId: payload.feeAsset,
      note: payload.note,
    });
    closeSheet();
    showToast(
      `BRILink ${payload.service} ${formatRupiah(payload.nominal)} tersimpan`,
    );
  };

  const handleSavePulsa = async (payload: PenjualanPulsaPayload) => {
    await recordPulsaSale({
      buyer: payload.buyer,
      costAmount: payload.costAmount,
      sellPrice: payload.sellPrice,
      receiverAssetId: payload.receiverAsset,
      note: payload.note,
    });
    closeSheet();
    showToast(`Penjualan pulsa ${formatRupiah(payload.sellPrice)} tersimpan`);
  };

  const handleSaveTunai = async (payload: TransaksiTunaiPayload) => {
    await recordCashGeneral({
      direction: payload.direction,
      nominal: payload.nominal,
      title: payload.title,
      note: payload.note,
    });
    closeSheet();
    const label = payload.direction === 'income' ? 'Pemasukan' : 'Pengeluaran';
    showToast(`${label} tunai ${formatRupiah(payload.nominal)} tersimpan`);
  };

  const handleSaveTransfer = async (payload: PindahkanSaldoPayload) => {
    await recordAssetTransfer({
      fromAssetId: payload.fromAsset,
      toAssetId: payload.toAsset,
      nominal: payload.nominal,
      note: payload.note,
    });
    closeSheet();
    showToast(`Pindah saldo ${formatRupiah(payload.nominal)} tersimpan`);
  };

  const rowSheetItem: HistorySheetItem | null = useMemo(() => {
    if (activeSheet?.type !== 'row') return null;
    const { tx, assetId, assetName } = activeSheet;
    const delta = tx.assetDeltas[assetId] ?? 0;
    const tone: 'income' | 'expense' | 'neutral' =
      delta > 0 ? 'income' : delta < 0 ? 'expense' : 'neutral';

    return {
      id: tx.id,
      title: tx.title,
      subtitle: `${formatTimeHHMM(tx.timestamp)} • ${assetName} • Oleh: ${tx.recordedByName || 'Pengguna'}`,
      displayAmount: delta,
      amountTone: tone,
      rawAmount: tx.amount,
      isBrilink: tx.type === 'brilink',
      fee: tx.fee,
      note: tx.note,
    };
  }, [activeSheet]);

  const handleEditAssetRow = async (payload: HistoryEditPayload) => {
    await editTransaction(payload.id, {
      title: payload.title,
      amount: payload.amount,
      fee: payload.fee,
      note: payload.note,
    });
    showToast('Transaksi diperbarui & saldo disesuaikan');
  };

  const handleDeleteAssetRow = async (txId: string) => {
    await deleteTransaction(txId);
    showToast('Transaksi dihapus, stok & saldo dikembalikan');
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
            {formatRupiah(totalAssets)}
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
        {assets.map((asset) => {
          const displayName =
            asset.id === 'bri' && asset.maskedAccount
              ? asset.maskedAccount
              : asset.name;
          const flow = calculateAssetTodayFlow(transactions, asset.id);
          const recentAssetTxs = transactions
            .filter((tx) => (tx.assetDeltas[asset.id] ?? 0) !== 0)
            .slice(0, 2);

          return (
            <article
              key={asset.id}
              className="bg-surface-container-lowest rounded-lg p-gutter-lg shadow-card border border-outline-variant/60 flex flex-col gap-gutter-md"
            >
              <div className="flex items-start justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-md min-w-0">
                  <MediaThumb
                    src={asset.imageUrl}
                    alt={displayName}
                    fallbackKind={asset.id}
                    className="w-11 h-11 rounded-md border border-outline-variant/60 shrink-0"
                    iconClassName="w-5 h-5"
                  />
                  <div className="min-w-0">
                    <h2 className="font-title text-title-lg text-on-surface truncate">
                      {displayName}
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openAssetTransactionSheet(asset.id)}
                  className={[
                    'min-h-[44px] px-gutter-md rounded-md transition-colors duration-state-change font-label text-label-md inline-flex items-center gap-gutter-xs shrink-0',
                    asset.id === 'bri'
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
                  {formatRupiah(asset.currentBalance)}
                </p>
                <div className="flex items-center gap-gutter-lg mt-gutter-xs flex-wrap">
                  <span className="font-label text-label-md text-income tabular-nums">
                    Masuk: +{formatRupiah(flow.incomeToday)}
                  </span>
                  <span className="font-label text-label-md text-expense tabular-nums">
                    Keluar: -{formatRupiah(flow.expenseToday)}
                  </span>
                </div>
              </div>

              <ul className="divide-y divide-outline-variant border-t border-outline-variant pt-gutter-xs">
                {recentAssetTxs.length === 0 ? (
                  <li className="py-gutter-sm font-body text-body-md text-on-surface-variant text-center">
                    Belum ada transaksi terbaru
                  </li>
                ) : (
                  recentAssetTxs.map((tx) => {
                    const delta = tx.assetDeltas[asset.id] ?? 0;
                    const isPositive = delta >= 0;
                    const recorderName = tx.recordedByName || 'Pengguna';
                    const subMeta =
                      tx.type === 'brilink' && tx.fee > 0
                        ? `${formatTimeHHMM(tx.timestamp)} • Admin ${formatRupiah(tx.fee)} • Oleh: ${recorderName}`
                        : `${formatTimeHHMM(tx.timestamp)} • Oleh: ${recorderName}`;

                    return (
                      <li key={tx.id}>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveSheet({
                              type: 'row',
                              assetId: asset.id,
                              assetName: displayName,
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
                              {subMeta}
                            </p>
                          </div>
                          <span
                            className={[
                              'font-label text-label-lg tabular-nums shrink-0',
                              isPositive ? 'text-income' : 'text-expense',
                            ].join(' ')}
                          >
                            {isPositive ? '+' : '-'}
                            {formatRupiah(Math.abs(delta))}
                          </span>
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            </article>
          );
        })}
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
