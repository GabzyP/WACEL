import { db, WACEL_SCHEMA_VERSION } from '@/db/db';
import type { WacelBackupData } from '@/db/schema';

export async function createBackupData(): Promise<WacelBackupData> {
  const exportedAt = new Date().toISOString();

  const [settings, assets, categories, products, transactions, debts] =
    await Promise.all([
      db.settings.toArray(),
      db.assets.orderBy('order').toArray(),
      db.categories.toArray(),
      db.products.toArray(),
      db.transactions.toArray(),
      db.debts.toArray(),
    ]);

  await db.settings.update('app', { lastBackupAt: exportedAt });

  return {
    appName: 'WACEL',
    schemaVersion: WACEL_SCHEMA_VERSION,
    exportedAt,
    tables: {
      settings: settings.map((s) =>
        s.id === 'app' ? { ...s, lastBackupAt: exportedAt } : s,
      ),
      assets,
      categories,
      products,
      transactions,
      debts,
    },
  };
}

export async function exportBackupJson(): Promise<string> {
  const data = await createBackupData();
  return JSON.stringify(data, null, 2);
}

export async function downloadBackupFile(): Promise<string> {
  const json = await exportBackupJson();
  const dateStamp = new Date().toISOString().slice(0, 10);
  const fileName = `wacel-backup-${dateStamp}.json`;

  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);

  return fileName;
}

function isValidBackupData(value: unknown): value is WacelBackupData {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Partial<WacelBackupData>;
  if (obj.appName !== 'WACEL') return false;
  if (!obj.tables || typeof obj.tables !== 'object') return false;

  const { tables } = obj;
  return (
    Array.isArray(tables.settings) &&
    Array.isArray(tables.assets) &&
    Array.isArray(tables.categories) &&
    Array.isArray(tables.products) &&
    Array.isArray(tables.transactions) &&
    Array.isArray(tables.debts)
  );
}

/**
 * Memulihkan seluruh database lokal dari file cadangan JSON WACEL secara atomik.
 */
export async function restoreBackupJson(rawJson: string): Promise<void> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('File cadangan bukan JSON yang valid.');
  }

  if (!isValidBackupData(parsed)) {
    throw new Error('Format file cadangan WACEL tidak valid.');
  }

  const { tables } = parsed;

  await db.transaction(
    'rw',
    [
      db.settings,
      db.assets,
      db.categories,
      db.products,
      db.transactions,
      db.debts,
    ],
    async () => {
      await Promise.all([
        db.settings.clear(),
        db.assets.clear(),
        db.categories.clear(),
        db.products.clear(),
        db.transactions.clear(),
        db.debts.clear(),
      ]);

      await Promise.all([
        db.settings.bulkPut(tables.settings),
        db.assets.bulkPut(tables.assets),
        db.categories.bulkPut(tables.categories),
        db.products.bulkPut(tables.products),
        db.transactions.bulkPut(tables.transactions),
        db.debts.bulkPut(tables.debts),
      ]);
    },
  );
}
