import { db } from '@/db/db';
import { enqueueSyncOperation } from '@/db/syncQueue';
import type { AssetId, AssetRecord } from '@/db/schema';

export async function getAllAssets(): Promise<AssetRecord[]> {
  return db.assets.orderBy('order').toArray();
}

/**
 * Menghitung ulang saldo terkini ketiga aset (Cash, BRI, JOLONA)
 * berdasarkan Saldo Awal + seluruh delta transaksi di database.
 */
export async function recalculateAllAssetBalances(): Promise<AssetRecord[]> {
  return db.transaction('rw', [db.assets, db.transactions], async () => {
    const [assets, transactions] = await Promise.all([
      db.assets.orderBy('order').toArray(),
      db.transactions.toArray(),
    ]);

    const deltaSums: Record<AssetId, number> = { cash: 0, bri: 0, jolona: 0 };
    for (const tx of transactions) {
      if (tx.assetDeltas.cash) deltaSums.cash += tx.assetDeltas.cash;
      if (tx.assetDeltas.bri) deltaSums.bri += tx.assetDeltas.bri;
      if (tx.assetDeltas.jolona) deltaSums.jolona += tx.assetDeltas.jolona;
    }

    const updatedAssets = assets.map((asset) => ({
      ...asset,
      currentBalance: asset.initialBalance + deltaSums[asset.id],
    }));

    await db.assets.bulkPut(updatedAssets);
    return updatedAssets;
  });
}

export async function updateAssetConfig(
  id: AssetId,
  input: {
    name?: string;
    maskedAccount?: string;
    initialBalance?: number;
  },
): Promise<AssetRecord[]> {
  return db.transaction(
    'rw',
    [db.assets, db.transactions, db.sync_queue],
    async () => {
      const existing = await db.assets.get(id);
      if (!existing) {
        throw new Error(`Aset ${id} tidak ditemukan.`);
      }

      const nextName = input.name?.trim() || existing.name;
      const nextMasked =
        id === 'bri'
          ? (input.maskedAccount?.trim() ?? existing.maskedAccount)
          : existing.maskedAccount;
      const nextSubtitle =
        id === 'bri' && nextMasked ? nextMasked : existing.subtitle;
      const nextInitial =
        input.initialBalance !== undefined
          ? Math.max(0, Math.round(input.initialBalance))
          : existing.initialBalance;

      await db.assets.update(id, {
        name: nextName,
        maskedAccount: nextMasked,
        subtitle: nextSubtitle,
        initialBalance: nextInitial,
        updatedAt: Date.now(),
      });

      const recalculated = await recalculateAllAssetBalances();
      const updatedAsset = recalculated.find((a) => a.id === id);

      await enqueueSyncOperation({
        table: 'assets',
        recordId: id,
        operation: 'upsert',
        payload: updatedAsset
          ? ({ ...updatedAsset } as Record<string, unknown>)
          : undefined,
      });

      return recalculated;
    },
  );
}
