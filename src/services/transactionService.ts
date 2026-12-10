import { db } from '@/db/db';
import { enqueueSyncOperation } from '@/db/syncQueue';
import type {
  AssetDeltas,
  AssetId,
  BrilinkService,
  StockDelta,
  TransactionItem,
  TransactionRecord,
} from '@/db/schema';
import {
  calculateBrilinkImpact,
  calculatePulsaImpact,
} from '@/services/calculations';
import { getActiveRecorder } from '@/services/authService';

function makeTxId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `tx-${crypto.randomUUID()}`;
  }
  return `tx-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function applyAssetDeltas(
  deltas: AssetDeltas,
  multiplier: 1 | -1,
): Promise<void> {
  const entries = Object.entries(deltas) as [AssetId, number][];
  for (const [assetId, delta] of entries) {
    if (!delta) continue;
    const asset = await db.assets.get(assetId);
    if (!asset) continue;
    await db.assets.update(assetId, {
      currentBalance: asset.currentBalance + delta * multiplier,
    });
  }
}

async function applyStockDeltas(
  stockDeltas: readonly StockDelta[],
  multiplier: 1 | -1,
): Promise<void> {
  for (const entry of stockDeltas) {
    if (!entry.delta) continue;
    const product = await db.products.get(entry.productId);
    if (!product || product.type !== 'sembako' || product.stock === null) {
      continue;
    }
    const nextStock = Math.max(0, product.stock + entry.delta * multiplier);
    const updatedAt = Date.now();
    await db.products.update(entry.productId, {
      stock: nextStock,
      updatedAt,
    });
    await enqueueSyncOperation({
      table: 'products',
      recordId: entry.productId,
      operation: 'upsert',
      payload: { ...product, stock: nextStock, updatedAt },
    });
  }
}

function buildMultiItemTitle(prefix: string, items: readonly TransactionItem[]): string {
  if (items.length === 0) return prefix;
  if (items.length === 1) {
    const first = items[0];
    return `${prefix} ${first.productName}${first.quantity > 1 ? ` (${first.quantity})` : ''}`;
  }
  const first = items[0];
  const restCount = items.length - 1;
  return `${prefix} ${first.productName} & ${restCount} lainnya`;
}

// --- Read Helpers ---

export async function getAllTransactions(): Promise<TransactionRecord[]> {
  return db.transactions.orderBy('timestamp').reverse().toArray();
}

export async function getTransactionsInRange(
  startMs: number,
  endMs: number,
): Promise<TransactionRecord[]> {
  return db.transactions
    .where('timestamp')
    .between(startMs, endMs, true, true)
    .reverse()
    .toArray();
}

// --- Atomic Transaction Creators ---

/**
 * 1. Stok Keluar (Penjualan Sembako multi-item)
 */
export async function recordSembakoStockOut(input: {
  items: TransactionItem[];
  assetId: AssetId;
  note?: string;
  imageUrl?: string;
}): Promise<TransactionRecord> {
  const now = Date.now();
  const recorder = await getActiveRecorder();
  const totalAmount = input.items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0,
  );
  const stockDeltas: StockDelta[] = input.items.map((item) => ({
    productId: item.productId,
    delta: -Math.abs(item.quantity),
  }));

  const tx: TransactionRecord = {
    id: makeTxId(),
    type: 'sale_sembako',
    businessLine: 'sembako',
    timestamp: now,
    title: buildMultiItemTitle('Jual', input.items),
    items: input.items,
    amount: totalAmount,
    fee: 0,
    costAmount: 0,
    fromAssetId: null,
    toAssetId: input.assetId,
    assetDeltas: { [input.assetId]: totalAmount },
    stockDeltas,
    incomeImpact: totalAmount,
    expenseImpact: 0,
    netProfitImpact: totalAmount,
    note: input.note?.trim() ?? '',
    imageUrl: input.imageUrl,
    recordedById: recorder.recordedById,
    recordedByName: recorder.recordedByName,
    updatedAt: now,
    deletedAt: null,
  };

  await db.transaction(
    'rw',
    [db.assets, db.products, db.transactions, db.sync_queue],
    async () => {
      await db.transactions.put(tx);
      await applyAssetDeltas(tx.assetDeltas, 1);
      await applyStockDeltas(tx.stockDeltas, 1);
      await enqueueSyncOperation({
        table: 'transactions',
        recordId: tx.id,
        operation: 'upsert',
        payload: { ...tx },
      });
    },
  );

  return tx;
}

/**
 * 2. Stok Masuk (Kulakan Sembako — nominal manual sesuai struk)
 */
export async function recordSembakoStockIn(input: {
  items: TransactionItem[];
  totalReceiptAmount: number;
  assetId: AssetId;
  note?: string;
  imageUrl?: string;
}): Promise<TransactionRecord> {
  const now = Date.now();
  const recorder = await getActiveRecorder();
  const receiptAmount = Math.max(0, Math.round(input.totalReceiptAmount));
  const stockDeltas: StockDelta[] = input.items.map((item) => ({
    productId: item.productId,
    delta: Math.abs(item.quantity),
  }));

  const tx: TransactionRecord = {
    id: makeTxId(),
    type: 'stock_in',
    businessLine: 'sembako',
    timestamp: now,
    title: buildMultiItemTitle('Kulakan', input.items),
    items: input.items,
    amount: receiptAmount,
    fee: 0,
    costAmount: 0,
    fromAssetId: input.assetId,
    toAssetId: null,
    assetDeltas: { [input.assetId]: -receiptAmount },
    stockDeltas,
    incomeImpact: 0,
    expenseImpact: receiptAmount,
    netProfitImpact: -receiptAmount,
    note: input.note?.trim() ?? '',
    imageUrl: input.imageUrl,
    recordedById: recorder.recordedById,
    recordedByName: recorder.recordedByName,
    updatedAt: now,
    deletedAt: null,
  };

  await db.transaction(
    'rw',
    [db.assets, db.products, db.transactions, db.sync_queue],
    async () => {
      await db.transactions.put(tx);
      await applyAssetDeltas(tx.assetDeltas, 1);
      await applyStockDeltas(tx.stockDeltas, 1);
      await enqueueSyncOperation({
        table: 'transactions',
        recordId: tx.id,
        operation: 'upsert',
        payload: { ...tx },
      });
    },
  );

  return tx;
}

/**
 * 3. Pesanan Kue Baru (Made-to-Order, tanpa stok)
 */
export async function recordCakeOrder(input: {
  productId: string;
  productName: string;
  customerName: string;
  quantity: number;
  pickupDate: string;
  totalPrice: number;
  dpAmount: number;
  receiverAssetId: AssetId;
  note?: string;
  imageUrl?: string;
}): Promise<TransactionRecord> {
  const now = Date.now();
  const recorder = await getActiveRecorder();
  const safeTotal = Math.max(0, Math.round(input.totalPrice));
  const safeDp = Math.max(0, Math.round(input.dpAmount));
  const receivedNow = safeDp > 0 ? safeDp : safeTotal;
  const isLunas = receivedNow >= safeTotal;
  const prefix = isLunas ? 'Lunas' : 'DP';

  const tx: TransactionRecord = {
    id: makeTxId(),
    type: 'cake_order',
    businessLine: 'kue',
    timestamp: now,
    title: `${prefix} ${input.productName} (${input.customerName.trim()})`,
    items: [
      {
        productId: input.productId,
        productName: input.productName,
        quantity: Math.max(1, input.quantity),
        unitPrice:
          input.quantity > 0 ? Math.round(safeTotal / input.quantity) : safeTotal,
      },
    ],
    amount: receivedNow,
    fee: 0,
    costAmount: 0,
    fromAssetId: null,
    toAssetId: input.receiverAssetId,
    cakeMeta: {
      customerName: input.customerName.trim(),
      pickupDate: input.pickupDate,
      quantity: Math.max(1, input.quantity),
      totalPrice: safeTotal,
      dpAmount: receivedNow,
    },
    assetDeltas: { [input.receiverAssetId]: receivedNow },
    stockDeltas: [],
    incomeImpact: receivedNow,
    expenseImpact: 0,
    netProfitImpact: receivedNow,
    note: input.note?.trim() ?? '',
    imageUrl: input.imageUrl,
    recordedById: recorder.recordedById,
    recordedByName: recorder.recordedByName,
    updatedAt: now,
    deletedAt: null,
  };

  await db.transaction(
    'rw',
    [db.assets, db.transactions, db.sync_queue],
    async () => {
      await db.transactions.put(tx);
      await applyAssetDeltas(tx.assetDeltas, 1);
      await enqueueSyncOperation({
        table: 'transactions',
        recordId: tx.id,
        operation: 'upsert',
        payload: { ...tx },
      });
    },
  );

  return tx;
}

/**
 * 4. Transaksi BRILink (otomatis pindah BRI <-> Cash + Fee sebagai pemasukan/laba)
 */
export async function recordBrilinkTransaction(input: {
  service: BrilinkService;
  nominal: number;
  fee: number;
  feeAssetId: 'cash' | 'bri';
  note?: string;
}): Promise<TransactionRecord> {
  const now = Date.now();
  const recorder = await getActiveRecorder();
  const safeNominal = Math.max(0, Math.round(input.nominal));
  const safeFee = Math.max(0, Math.round(input.fee));
  const impact = calculateBrilinkImpact(
    input.service,
    safeNominal,
    safeFee,
    input.feeAssetId,
  );
  const trimmedNote = input.note?.trim() ?? '';

  const tx: TransactionRecord = {
    id: makeTxId(),
    type: 'brilink',
    businessLine: 'brilink',
    timestamp: now,
    title: trimmedNote
      ? `${input.service} BRILink (${trimmedNote})`
      : `${input.service} BRILink`,
    items: [],
    amount: safeNominal,
    fee: safeFee,
    costAmount: 0,
    fromAssetId: impact.fromAssetId,
    toAssetId: impact.toAssetId,
    feeAssetId: input.feeAssetId,
    brilinkService: input.service,
    assetDeltas: impact.assetDeltas,
    stockDeltas: [],
    incomeImpact: impact.incomeImpact,
    expenseImpact: impact.expenseImpact,
    netProfitImpact: impact.netProfitImpact,
    note: trimmedNote,
    recordedById: recorder.recordedById,
    recordedByName: recorder.recordedByName,
    updatedAt: now,
    deletedAt: null,
  };

  await db.transaction(
    'rw',
    [db.assets, db.transactions, db.sync_queue],
    async () => {
      await db.transactions.put(tx);
      await applyAssetDeltas(tx.assetDeltas, 1);
      await enqueueSyncOperation({
        table: 'transactions',
        recordId: tx.id,
        operation: 'upsert',
        payload: { ...tx },
      });
    },
  );

  return tx;
}

/**
 * 5. Penjualan Pulsa (JOLONA -modal, Cash/BRI +harga jual, Laba = jual - modal)
 */
export async function recordPulsaSale(input: {
  buyer?: string;
  costAmount: number;
  sellPrice: number;
  receiverAssetId: 'cash' | 'bri';
  note?: string;
}): Promise<TransactionRecord> {
  const now = Date.now();
  const recorder = await getActiveRecorder();
  const safeCost = Math.max(0, Math.round(input.costAmount));
  const safeSell = Math.max(0, Math.round(input.sellPrice));
  const impact = calculatePulsaImpact(safeCost, safeSell, input.receiverAssetId);
  const buyerLabel = input.buyer?.trim();

  const tx: TransactionRecord = {
    id: makeTxId(),
    type: 'pulsa',
    businessLine: 'pulsa',
    timestamp: now,
    title: buyerLabel ? `Pulsa / Token (${buyerLabel})` : 'Penjualan Pulsa JOLONA',
    items: [],
    amount: safeSell,
    fee: 0,
    costAmount: safeCost,
    fromAssetId: 'jolona',
    toAssetId: input.receiverAssetId,
    assetDeltas: impact.assetDeltas,
    stockDeltas: [],
    incomeImpact: impact.incomeImpact,
    expenseImpact: impact.expenseImpact,
    netProfitImpact: impact.netProfitImpact,
    note: input.note?.trim() ?? '',
    recordedById: recorder.recordedById,
    recordedByName: recorder.recordedByName,
    updatedAt: now,
    deletedAt: null,
  };

  await db.transaction(
    'rw',
    [db.assets, db.transactions, db.sync_queue],
    async () => {
      await db.transactions.put(tx);
      await applyAssetDeltas(tx.assetDeltas, 1);
      await enqueueSyncOperation({
        table: 'transactions',
        recordId: tx.id,
        operation: 'upsert',
        payload: { ...tx },
      });
    },
  );

  return tx;
}

/**
 * 6. Transaksi Tunai Umum (Cash Pemasukan / Pengeluaran)
 */
export async function recordCashGeneral(input: {
  direction: 'income' | 'expense';
  nominal: number;
  title: string;
  note?: string;
}): Promise<TransactionRecord> {
  const now = Date.now();
  const recorder = await getActiveRecorder();
  const safeNominal = Math.max(0, Math.round(input.nominal));
  const isIncome = input.direction === 'income';

  const tx: TransactionRecord = {
    id: makeTxId(),
    type: 'cash_general',
    businessLine: 'umum',
    timestamp: now,
    title: input.title.trim(),
    items: [],
    amount: safeNominal,
    fee: 0,
    costAmount: 0,
    fromAssetId: isIncome ? null : 'cash',
    toAssetId: isIncome ? 'cash' : null,
    cashDirection: input.direction,
    assetDeltas: { cash: isIncome ? safeNominal : -safeNominal },
    stockDeltas: [],
    incomeImpact: isIncome ? safeNominal : 0,
    expenseImpact: isIncome ? 0 : safeNominal,
    netProfitImpact: isIncome ? safeNominal : -safeNominal,
    note: input.note?.trim() ?? '',
    recordedById: recorder.recordedById,
    recordedByName: recorder.recordedByName,
    updatedAt: now,
    deletedAt: null,
  };

  await db.transaction(
    'rw',
    [db.assets, db.transactions, db.sync_queue],
    async () => {
      await db.transactions.put(tx);
      await applyAssetDeltas(tx.assetDeltas, 1);
      await enqueueSyncOperation({
        table: 'transactions',
        recordId: tx.id,
        operation: 'upsert',
        payload: { ...tx },
      });
    },
  );

  return tx;
}

/**
 * 7. Pindahkan Saldo (Netral — tidak memengaruhi Laba/Rugi Bersih Hari Ini)
 */
export async function recordAssetTransfer(input: {
  fromAssetId: AssetId;
  toAssetId: AssetId;
  nominal: number;
  note?: string;
}): Promise<TransactionRecord> {
  if (input.fromAssetId === input.toAssetId) {
    throw new Error('Aset asal dan tujuan harus berbeda.');
  }

  const now = Date.now();
  const recorder = await getActiveRecorder();
  const safeNominal = Math.max(0, Math.round(input.nominal));
  const assetLabels: Record<AssetId, string> = {
    cash: 'Cash',
    bri: 'BRI',
    jolona: 'JOLONA',
  };

  const tx: TransactionRecord = {
    id: makeTxId(),
    type: 'transfer_asset',
    businessLine: 'transfer',
    timestamp: now,
    title: `Pindahkan Saldo ke ${assetLabels[input.toAssetId]}`,
    items: [],
    amount: safeNominal,
    fee: 0,
    costAmount: 0,
    fromAssetId: input.fromAssetId,
    toAssetId: input.toAssetId,
    assetDeltas: {
      [input.fromAssetId]: -safeNominal,
      [input.toAssetId]: safeNominal,
    },
    stockDeltas: [],
    incomeImpact: 0,
    expenseImpact: 0,
    netProfitImpact: 0,
    note: input.note?.trim() ?? '',
    recordedById: recorder.recordedById,
    recordedByName: recorder.recordedByName,
    updatedAt: now,
    deletedAt: null,
  };

  await db.transaction(
    'rw',
    [db.assets, db.transactions, db.sync_queue],
    async () => {
      await db.transactions.put(tx);
      await applyAssetDeltas(tx.assetDeltas, 1);
      await enqueueSyncOperation({
        table: 'transactions',
        recordId: tx.id,
        operation: 'upsert',
        payload: { ...tx },
      });
    },
  );

  return tx;
}

// --- Atomic Edit & Delete with Full Rollback ---

/**
 * Edit transaksi secara atomik dengan rollback dampak saldo lama dan menerapkan dampak baru.
 */
export async function editTransaction(
  id: string,
  updates: {
    title?: string;
    amount?: number;
    fee?: number;
    costAmount?: number;
    note?: string;
  },
): Promise<TransactionRecord | undefined> {
  return db.transaction(
    'rw',
    [db.assets, db.products, db.transactions, db.debts, db.sync_queue],
    async () => {
      const existing = await db.transactions.get(id);
      if (!existing) return undefined;

      // 1. Rollback dampak aset lama
      await applyAssetDeltas(existing.assetDeltas, -1);

      const nextTitle = updates.title?.trim() || existing.title;
      const nextNote =
        updates.note !== undefined ? updates.note.trim() : existing.note;
      const nextAmount =
        updates.amount !== undefined
          ? Math.max(0, Math.round(Math.abs(updates.amount)))
          : existing.amount;
      const nextFee =
        updates.fee !== undefined
          ? Math.max(0, Math.round(updates.fee))
          : existing.fee;
      const nextCost =
        updates.costAmount !== undefined
          ? Math.max(0, Math.round(updates.costAmount))
          : existing.costAmount;

      let nextAssetDeltas: AssetDeltas = { ...existing.assetDeltas };
      let nextIncome = existing.incomeImpact;
      let nextExpense = existing.expenseImpact;
      let nextNet = existing.netProfitImpact;

      switch (existing.type) {
        case 'sale_sembako':
        case 'cake_order': {
          const target = existing.toAssetId ?? 'cash';
          nextAssetDeltas = { [target]: nextAmount };
          nextIncome = nextAmount;
          nextExpense = 0;
          nextNet = nextAmount;
          break;
        }
        case 'stock_in': {
          const source = existing.fromAssetId ?? 'cash';
          nextAssetDeltas = { [source]: -nextAmount };
          nextIncome = 0;
          nextExpense = nextAmount;
          nextNet = -nextAmount;
          break;
        }
        case 'cash_general': {
          const isIncome = existing.cashDirection === 'income';
          nextAssetDeltas = { cash: isIncome ? nextAmount : -nextAmount };
          nextIncome = isIncome ? nextAmount : 0;
          nextExpense = isIncome ? 0 : nextAmount;
          nextNet = isIncome ? nextAmount : -nextAmount;
          break;
        }
        case 'transfer_asset': {
          const from = existing.fromAssetId ?? 'bri';
          const to = existing.toAssetId ?? 'jolona';
          nextAssetDeltas = { [from]: -nextAmount, [to]: nextAmount };
          nextIncome = 0;
          nextExpense = 0;
          nextNet = 0;
          break;
        }
        case 'brilink': {
          const impact = calculateBrilinkImpact(
            existing.brilinkService ?? 'Transfer',
            nextAmount,
            nextFee,
            existing.feeAssetId ?? 'cash',
          );
          nextAssetDeltas = impact.assetDeltas;
          nextIncome = impact.incomeImpact;
          nextExpense = impact.expenseImpact;
          nextNet = impact.netProfitImpact;
          break;
        }
        case 'pulsa': {
          const receiver: 'cash' | 'bri' =
            existing.toAssetId === 'bri' ? 'bri' : 'cash';
          const impact = calculatePulsaImpact(nextCost, nextAmount, receiver);
          nextAssetDeltas = impact.assetDeltas;
          nextIncome = impact.incomeImpact;
          nextExpense = impact.expenseImpact;
          nextNet = impact.netProfitImpact;
          break;
        }
        case 'debt_payment': {
          const isPiutang = existing.incomeImpact > 0;
          const targetAsset =
            existing.toAssetId ?? existing.fromAssetId ?? 'cash';
          nextAssetDeltas = {
            [targetAsset]: isPiutang ? nextAmount : -nextAmount,
          };
          nextIncome = isPiutang ? nextAmount : 0;
          nextExpense = isPiutang ? 0 : nextAmount;
          nextNet = isPiutang ? nextAmount : -nextAmount;

          if (existing.debtId && existing.debtPaymentId) {
            const debt = await db.debts.get(existing.debtId);
            if (debt) {
              const updatedPayments = debt.payments.map((p) =>
                p.id === existing.debtPaymentId ? { ...p, amount: nextAmount } : p,
              );
              const totalPaid = updatedPayments.reduce(
                (sum, p) => sum + p.amount,
                0,
              );
              await db.debts.update(debt.id, {
                payments: updatedPayments,
                paidAmount: totalPaid,
                status: totalPaid >= debt.totalAmount ? 'lunas' : 'belum_lunas',
                updatedAt: Date.now(),
              });
              const updatedDebt = await db.debts.get(debt.id);
              if (updatedDebt) {
                await enqueueSyncOperation({
                  table: 'debts',
                  recordId: debt.id,
                  operation: 'upsert',
                  payload: { ...updatedDebt },
                });
              }
            }
          }
          break;
        }
      }

      const updated: TransactionRecord = {
        ...existing,
        title: nextTitle,
        amount: nextAmount,
        fee: nextFee,
        costAmount: nextCost,
        assetDeltas: nextAssetDeltas,
        incomeImpact: nextIncome,
        expenseImpact: nextExpense,
        netProfitImpact: nextNet,
        note: nextNote,
        updatedAt: Date.now(),
      };

      await db.transactions.put(updated);
      // 2. Terapkan dampak aset baru
      await applyAssetDeltas(updated.assetDeltas, 1);
      await enqueueSyncOperation({
        table: 'transactions',
        recordId: updated.id,
        operation: 'upsert',
        payload: { ...updated },
      });

      return updated;
    },
  );
}

/**
 * Hapus transaksi secara atomik dengan rollback penuh:
 * - Saldo semua aset terkait dikembalikan
 * - Stok semua produk sembako terkait dikembalikan
 * - Jika terkait cicilan hutang/piutang, catatan bayar di tabel debts ikut dikembalikan
 */
export async function deleteTransaction(id: string): Promise<boolean> {
  return db.transaction(
    'rw',
    [db.assets, db.products, db.transactions, db.debts, db.sync_queue],
    async () => {
      const existing = await db.transactions.get(id);
      if (!existing) return false;

      await applyAssetDeltas(existing.assetDeltas, -1);
      await applyStockDeltas(existing.stockDeltas, -1);

      if (existing.debtId && existing.debtPaymentId) {
        const debt = await db.debts.get(existing.debtId);
        if (debt) {
          const remainingPayments = debt.payments.filter(
            (p) => p.id !== existing.debtPaymentId,
          );
          const totalPaid = remainingPayments.reduce(
            (sum, p) => sum + p.amount,
            0,
          );
          await db.debts.update(debt.id, {
            payments: remainingPayments,
            paidAmount: totalPaid,
            status: totalPaid >= debt.totalAmount ? 'lunas' : 'belum_lunas',
            updatedAt: Date.now(),
          });
          const updatedDebt = await db.debts.get(debt.id);
          if (updatedDebt) {
            await enqueueSyncOperation({
              table: 'debts',
              recordId: debt.id,
              operation: 'upsert',
              payload: { ...updatedDebt },
            });
          }
        }
      }

      await db.transactions.delete(id);
      await enqueueSyncOperation({
        table: 'transactions',
        recordId: id,
        operation: 'delete',
      });
      return true;
    },
  );
}
