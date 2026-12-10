import { db } from '@/db/db';
import type { SyncQueueRecord, SyncTableName } from '@/db/schema';

type SyncSchedulerFn = () => void;

let autoSyncScheduler: SyncSchedulerFn | null = null;

/**
 * Didaftarkan oleh syncService agar setiap perubahan lokal
 * memicu auto-sync ber-debounce saat perangkat online.
 */
export function registerAutoSyncScheduler(fn: SyncSchedulerFn | null): void {
  autoSyncScheduler = fn;
}

/**
 * Mencatat operasi lokal (create/update/delete) ke tabel sync_queue di Dexie.js.
 * Aman dipanggil di dalam maupun di luar transaksi Dexie (pastikan db.sync_queue
 * disertakan dalam daftar tabel bila dipanggil di dalam db.transaction).
 */
export async function enqueueSyncOperation(input: {
  table: SyncTableName;
  recordId: string;
  operation: 'upsert' | 'delete';
  payload?: Record<string, unknown>;
}): Promise<number> {
  const entry: SyncQueueRecord = {
    table: input.table,
    recordId: input.recordId,
    operation: input.operation,
    payload: input.payload,
    createdAt: Date.now(),
  };

  const id = (await db.sync_queue.add(entry)) as number;

  // Picu auto-sync di luar call stack transaksi saat ini
  if (autoSyncScheduler) {
    queueMicrotask(() => {
      autoSyncScheduler?.();
    });
  }

  return id;
}
