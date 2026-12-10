import { db } from '@/db/db';
import { enqueueSyncOperation } from '@/db/syncQueue';
import type {
  AssetId,
  DebtPaymentEntry,
  DebtRecord,
  DebtType,
  TransactionRecord,
} from '@/db/schema';
import { getActiveRecorder } from '@/services/authService';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function getAllDebts(): Promise<DebtRecord[]> {
  return db.debts.orderBy('createdAt').reverse().toArray();
}

export async function createDebt(input: {
  type: DebtType;
  personName: string;
  totalAmount: number;
  dueDate?: string | null;
  note?: string;
}): Promise<DebtRecord> {
  const now = Date.now();
  const safeTotal = Math.max(0, Math.round(input.totalAmount));

  const record: DebtRecord = {
    id: makeId('debt'),
    type: input.type,
    personName: input.personName.trim(),
    totalAmount: safeTotal,
    paidAmount: 0,
    status: safeTotal === 0 ? 'lunas' : 'belum_lunas',
    dueDate: input.dueDate ?? null,
    note: input.note?.trim() ?? '',
    payments: [],
    createdAt: now,
    updatedAt: now,
  };

  await db.transaction('rw', [db.debts, db.sync_queue], async () => {
    await db.debts.put(record);
    await enqueueSyncOperation({
      table: 'debts',
      recordId: record.id,
      operation: 'upsert',
      payload: { ...record },
    });
  });

  return record;
}

/**
 * Mencatat cicilan atau pelunasan hutang/piutang secara atomik:
 * - Menambah entri ke `payments[]`, memperbarui `paidAmount` & `status`
 * - Mencatat transaksi `debt_payment` di tabel `transactions`
 * - Memperbarui saldo aset terkait (`+` untuk piutang dibayar, `-` untuk bayar hutang)
 */
export async function recordDebtPayment(input: {
  debtId: string;
  amount: number;
  assetId: AssetId;
  note?: string;
}): Promise<{ debt: DebtRecord; transaction: TransactionRecord }> {
  const safeAmount = Math.max(0, Math.round(input.amount));
  if (safeAmount <= 0) {
    throw new Error('Nominal pembayaran harus lebih dari Rp 0.');
  }

  const recorder = await getActiveRecorder();

  return db.transaction(
    'rw',
    [db.debts, db.assets, db.transactions, db.sync_queue],
    async () => {
      const debt = await db.debts.get(input.debtId);
      if (!debt) {
        throw new Error('Catatan hutang/piutang tidak ditemukan.');
      }

      const now = Date.now();
      const paymentId = makeId('pay');
      const txId = makeId('tx');

      const paymentEntry: DebtPaymentEntry = {
        id: paymentId,
        amount: safeAmount,
        assetId: input.assetId,
        timestamp: now,
        transactionId: txId,
        note: input.note?.trim() ?? '',
      };

      const nextPaidAmount = debt.paidAmount + safeAmount;
      const nextStatus =
        nextPaidAmount >= debt.totalAmount ? 'lunas' : 'belum_lunas';

      const updatedDebt: DebtRecord = {
        ...debt,
        paidAmount: nextPaidAmount,
        status: nextStatus,
        payments: [...debt.payments, paymentEntry],
        updatedAt: now,
      };

      const isPiutang = debt.type === 'piutang';
      const assetDelta = isPiutang ? safeAmount : -safeAmount;

      const tx: TransactionRecord = {
        id: txId,
        type: 'debt_payment',
        businessLine: 'umum',
        timestamp: now,
        title: isPiutang
          ? `Bayar Kasbon (${debt.personName})`
          : `Bayar Hutang (${debt.personName})`,
        items: [],
        amount: safeAmount,
        fee: 0,
        costAmount: 0,
        fromAssetId: isPiutang ? null : input.assetId,
        toAssetId: isPiutang ? input.assetId : null,
        debtId: debt.id,
        debtPaymentId: paymentId,
        assetDeltas: { [input.assetId]: assetDelta },
        stockDeltas: [],
        incomeImpact: isPiutang ? safeAmount : 0,
        expenseImpact: isPiutang ? 0 : safeAmount,
        netProfitImpact: isPiutang ? safeAmount : -safeAmount,
        note: input.note?.trim() || debt.note,
        recordedById: recorder.recordedById,
        recordedByName: recorder.recordedByName,
        updatedAt: now,
        deletedAt: null,
      };

      await db.debts.put(updatedDebt);
      await db.transactions.put(tx);

      const asset = await db.assets.get(input.assetId);
      if (asset) {
        await db.assets.update(input.assetId, {
          currentBalance: asset.currentBalance + assetDelta,
        });
      }

      await enqueueSyncOperation({
        table: 'debts',
        recordId: updatedDebt.id,
        operation: 'upsert',
        payload: { ...updatedDebt },
      });
      await enqueueSyncOperation({
        table: 'transactions',
        recordId: tx.id,
        operation: 'upsert',
        payload: { ...tx },
      });

      return { debt: updatedDebt, transaction: tx };
    },
  );
}

export async function deleteDebt(id: string): Promise<void> {
  await db.transaction('rw', [db.debts, db.sync_queue], async () => {
    await db.debts.delete(id);
    await enqueueSyncOperation({
      table: 'debts',
      recordId: id,
      operation: 'delete',
    });
  });
}
