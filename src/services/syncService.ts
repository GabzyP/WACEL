import { db } from '@/db/db';
import {
  DEFAULT_BUSINESS_NAME,
  DEFAULT_USER_NAME,
} from '@/db/seed';
import { registerAutoSyncScheduler } from '@/db/syncQueue';
import type {
  ActiveBusinessLines,
  AssetId,
  AssetRecord,
  CategoryIconKey,
  CategoryRecord,
  DebtRecord,
  ProductRecord,
  SyncQueueRecord,
  TransactionRecord,
} from '@/db/schema';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { recalculateAllAssetBalances } from '@/services/assetService';
import {
  getCachedAuthSession,
  saveCachedAuthSession,
} from '@/services/authService';

export type SyncLifecycleState =
  | 'idle'
  | 'syncing'
  | 'synced'
  | 'offline'
  | 'error';

export interface SyncStatusSnapshot {
  state: SyncLifecycleState;
  isOnline: boolean;
  lastSyncedAt: string | null;
  lastError: string | null;
}

export interface SyncRunResult {
  ok: boolean;
  pushed: number;
  pulled: number;
  skippedReason?: 'offline' | 'unconfigured' | 'no_business';
  error?: string;
}

const listeners = new Set<() => void>();

let statusSnapshot: SyncStatusSnapshot = {
  state:
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'idle',
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  lastSyncedAt: null,
  lastError: null,
};

let inFlightSync: Promise<SyncRunResult> | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

function emitStatus(patch: Partial<SyncStatusSnapshot>): void {
  statusSnapshot = { ...statusSnapshot, ...patch };
  for (const listener of listeners) {
    listener();
  }
}

export function getSyncStatusSnapshot(): SyncStatusSnapshot {
  return statusSnapshot;
}

export function subscribeSyncStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// --- Mapping Dexie <-> Supabase ---

function toIsoTimestamp(ms?: number | null): string {
  if (!ms || Number.isNaN(ms)) return new Date().toISOString();
  return new Date(ms).toISOString();
}

function mapAssetToRemote(asset: AssetRecord, businessId: string) {
  return {
    id: asset.id,
    business_id: businessId,
    name: asset.name,
    subtitle: asset.subtitle,
    masked_account: asset.maskedAccount,
    initial_balance: Math.round(asset.initialBalance),
    current_balance: Math.round(asset.currentBalance),
    image_url: asset.imageUrl ?? null,
    sort_order: asset.order,
    updated_at: toIsoTimestamp(asset.updatedAt),
    deleted_at: null,
  };
}

function mapCategoryToRemote(category: CategoryRecord, businessId: string) {
  return {
    id: category.id,
    business_id: businessId,
    name: category.name,
    type: category.type,
    icon: category.icon,
    created_at: toIsoTimestamp(category.createdAt),
    updated_at: toIsoTimestamp(category.updatedAt ?? category.createdAt),
    deleted_at: null,
  };
}

function mapProductToRemote(product: ProductRecord, businessId: string) {
  return {
    id: product.id,
    business_id: businessId,
    category_id: product.categoryId,
    type: product.type,
    name: product.name,
    description: product.description,
    price: Math.round(product.price),
    stock: product.type === 'kue' ? null : Math.round(product.stock ?? 0),
    min_stock_alert: Math.round(product.minStockAlert ?? 0),
    image_url: product.imageUrl ?? null,
    created_at: toIsoTimestamp(product.createdAt),
    updated_at: toIsoTimestamp(product.updatedAt),
    deleted_at: null,
  };
}

function mapTransactionToRemote(
  tx: TransactionRecord,
  businessId: string,
  fallbackUserId: string | null,
) {
  return {
    id: tx.id,
    business_id: businessId,
    type: tx.type,
    business_line: tx.businessLine,
    timestamp: Math.round(tx.timestamp),
    title: tx.title,
    items: tx.items ?? [],
    amount: Math.round(tx.amount),
    fee: Math.round(tx.fee ?? 0),
    cost_amount: Math.round(tx.costAmount ?? 0),
    from_asset_id: tx.fromAssetId ?? null,
    to_asset_id: tx.toAssetId ?? null,
    fee_asset_id: tx.feeAssetId ?? null,
    brilink_service: tx.brilinkService ?? null,
    cash_direction: tx.cashDirection ?? null,
    cake_meta: tx.cakeMeta ?? null,
    debt_id: tx.debtId ?? null,
    debt_payment_id: tx.debtPaymentId ?? null,
    asset_deltas: tx.assetDeltas ?? {},
    stock_deltas: tx.stockDeltas ?? [],
    income_impact: Math.round(tx.incomeImpact ?? 0),
    expense_impact: Math.round(tx.expenseImpact ?? 0),
    net_profit_impact: Math.round(tx.netProfitImpact ?? 0),
    note: tx.note ?? '',
    image_url: tx.imageUrl ?? null,
    recorded_by_id: tx.recordedById ?? fallbackUserId,
    recorded_by_name: tx.recordedByName?.trim() || DEFAULT_USER_NAME,
    updated_at: toIsoTimestamp(tx.updatedAt ?? tx.timestamp),
    deleted_at: null,
  };
}

function mapDebtToRemote(debt: DebtRecord, businessId: string) {
  return {
    id: debt.id,
    business_id: businessId,
    type: debt.type,
    person_name: debt.personName,
    total_amount: Math.round(debt.totalAmount),
    paid_amount: Math.round(debt.paidAmount),
    status: debt.status,
    due_date: debt.dueDate || null,
    note: debt.note ?? '',
    payments: debt.payments ?? [],
    created_at: toIsoTimestamp(debt.createdAt),
    updated_at: toIsoTimestamp(debt.updatedAt),
    deleted_at: null,
  };
}

function mapRemoteAssetToLocal(row: Record<string, unknown>): AssetRecord {
  return {
    id: row.id as AssetId,
    name: String(row.name ?? ''),
    subtitle: String(row.subtitle ?? ''),
    maskedAccount: String(row.masked_account ?? ''),
    initialBalance: Number(row.initial_balance ?? 0),
    currentBalance: Number(row.current_balance ?? 0),
    imageUrl: row.image_url ? String(row.image_url) : undefined,
    order: Number(row.sort_order ?? 1),
    updatedAt: row.updated_at ? new Date(String(row.updated_at)).getTime() : Date.now(),
  };
}

function mapRemoteCategoryToLocal(row: Record<string, unknown>): CategoryRecord {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    type: row.type === 'kue' ? 'kue' : 'sembako',
    icon: (row.icon as CategoryIconKey) || 'tag',
    createdAt: row.created_at ? new Date(String(row.created_at)).getTime() : Date.now(),
    updatedAt: row.updated_at ? new Date(String(row.updated_at)).getTime() : Date.now(),
  };
}

function mapRemoteProductToLocal(row: Record<string, unknown>): ProductRecord {
  const isKue = row.type === 'kue';
  return {
    id: String(row.id),
    categoryId: String(row.category_id ?? (isKue ? 'cat-kue' : 'cat-sembako')),
    type: isKue ? 'kue' : 'sembako',
    name: String(row.name ?? ''),
    description: String(row.description ?? ''),
    price: Number(row.price ?? 0),
    stock: isKue ? null : Number(row.stock ?? 0),
    minStockAlert: Number(row.min_stock_alert ?? 5),
    imageUrl: row.image_url ? String(row.image_url) : undefined,
    createdAt: row.created_at ? new Date(String(row.created_at)).getTime() : Date.now(),
    updatedAt: row.updated_at ? new Date(String(row.updated_at)).getTime() : Date.now(),
  };
}

function mapRemoteTransactionToLocal(
  row: Record<string, unknown>,
): TransactionRecord {
  return {
    id: String(row.id),
    type: row.type as TransactionRecord['type'],
    businessLine: row.business_line as TransactionRecord['businessLine'],
    timestamp: Number(row.timestamp ?? Date.now()),
    title: String(row.title ?? ''),
    items: Array.isArray(row.items) ? row.items : [],
    amount: Number(row.amount ?? 0),
    fee: Number(row.fee ?? 0),
    costAmount: Number(row.cost_amount ?? 0),
    fromAssetId: (row.from_asset_id as AssetId | null) ?? null,
    toAssetId: (row.to_asset_id as AssetId | null) ?? null,
    feeAssetId: (row.fee_asset_id as 'cash' | 'bri' | null) ?? null,
    brilinkService:
      (row.brilink_service as TransactionRecord['brilinkService']) ?? undefined,
    cashDirection:
      (row.cash_direction as TransactionRecord['cashDirection']) ?? undefined,
    cakeMeta: (row.cake_meta as TransactionRecord['cakeMeta']) ?? undefined,
    debtId: row.debt_id ? String(row.debt_id) : undefined,
    debtPaymentId: row.debt_payment_id ? String(row.debt_payment_id) : undefined,
    assetDeltas: (row.asset_deltas as TransactionRecord['assetDeltas']) ?? {},
    stockDeltas: Array.isArray(row.stock_deltas) ? row.stock_deltas : [],
    incomeImpact: Number(row.income_impact ?? 0),
    expenseImpact: Number(row.expense_impact ?? 0),
    netProfitImpact: Number(row.net_profit_impact ?? 0),
    note: String(row.note ?? ''),
    imageUrl: row.image_url ? String(row.image_url) : undefined,
    recordedById: row.recorded_by_id ? String(row.recorded_by_id) : null,
    recordedByName: String(row.recorded_by_name ?? DEFAULT_USER_NAME),
    updatedAt: row.updated_at
      ? new Date(String(row.updated_at)).getTime()
      : Date.now(),
    deletedAt: null,
  };
}

function mapRemoteDebtToLocal(row: Record<string, unknown>): DebtRecord {
  return {
    id: String(row.id),
    type: row.type === 'hutang' ? 'hutang' : 'piutang',
    personName: String(row.person_name ?? ''),
    totalAmount: Number(row.total_amount ?? 0),
    paidAmount: Number(row.paid_amount ?? 0),
    status: row.status === 'lunas' ? 'lunas' : 'belum_lunas',
    dueDate: row.due_date ? String(row.due_date) : null,
    note: String(row.note ?? ''),
    payments: Array.isArray(row.payments) ? row.payments : [],
    createdAt: row.created_at ? new Date(String(row.created_at)).getTime() : Date.now(),
    updatedAt: row.updated_at ? new Date(String(row.updated_at)).getTime() : Date.now(),
  };
}

// --- 1. PUSH: Kirim seluruh antrean sync_queue ke Supabase secara berurutan ---

async function pushSingleQueueItem(
  item: SyncQueueRecord,
  businessId: string,
  userId: string | null,
): Promise<void> {
  if (!supabase) return;

  const nowIso = new Date().toISOString();

  if (item.table === 'businesses') {
    const settings = await db.settings.get('app');
    const payload = item.payload ?? {
      name: settings?.businessName || DEFAULT_BUSINESS_NAME,
      address: settings?.businessAddress ?? '',
      open_hours: settings?.openHours ?? '',
      active_lines: settings?.activeBusinessLines ?? {
        sembako: true,
        kue: true,
        pulsa: true,
        brilink: true,
      },
    };
    const { error } = await supabase
      .from('businesses')
      .update({
        name: payload.name,
        address: payload.address,
        open_hours: payload.open_hours,
        active_lines: payload.active_lines,
        updated_at: nowIso,
      })
      .eq('id', businessId);

    if (error) throw new Error(`Gagal sinkron profil usaha: ${error.message}`);
    return;
  }

  if (item.table === 'profiles') {
    const targetUserId = userId ?? item.recordId;
    if (!targetUserId) return;
    const settings = await db.settings.get('app');
    const payload = item.payload ?? {
      full_name: settings?.ownerName || DEFAULT_USER_NAME,
      phone: settings?.phone ?? '',
      avatar_url: settings?.avatarUrl ?? null,
    };
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: payload.full_name,
        phone: payload.phone,
        ...(payload.avatar_url !== undefined
          ? { avatar_url: payload.avatar_url }
          : {}),
        updated_at: nowIso,
      })
      .eq('id', targetUserId);

    if (error) throw new Error(`Gagal sinkron profil saya: ${error.message}`);
    return;
  }

  // Operasi soft-delete untuk tabel data usaha
  if (item.operation === 'delete') {
    const { error } = await supabase
      .from(item.table)
      .update({
        deleted_at: nowIso,
        updated_at: nowIso,
      })
      .eq('business_id', businessId)
      .eq('id', item.recordId);

    if (error) {
      throw new Error(`Gagal menghapus ${item.table} di server: ${error.message}`);
    }
    return;
  }

  // Operasi upsert untuk assets, categories, products, transactions, debts
  let remoteRow: Record<string, unknown> | null = null;

  switch (item.table) {
    case 'assets': {
      const local =
        (await db.assets.get(item.recordId as AssetId)) ??
        (item.payload as AssetRecord | undefined);
      if (local) remoteRow = mapAssetToRemote(local, businessId);
      break;
    }
    case 'categories': {
      const local =
        (await db.categories.get(item.recordId)) ??
        (item.payload as CategoryRecord | undefined);
      if (local) remoteRow = mapCategoryToRemote(local, businessId);
      break;
    }
    case 'products': {
      const local =
        (await db.products.get(item.recordId)) ??
        (item.payload as ProductRecord | undefined);
      if (local) remoteRow = mapProductToRemote(local, businessId);
      break;
    }
    case 'transactions': {
      const local =
        (await db.transactions.get(item.recordId)) ??
        (item.payload as TransactionRecord | undefined);
      if (local) {
        remoteRow = mapTransactionToRemote(local, businessId, userId);
      }
      break;
    }
    case 'debts': {
      const local =
        (await db.debts.get(item.recordId)) ??
        (item.payload as DebtRecord | undefined);
      if (local) remoteRow = mapDebtToRemote(local, businessId);
      break;
    }
  }

  // Jika item sudah terhapus lokal sebelum sempat di-push, lewati upsert (delete menyusul di antrean)
  if (!remoteRow) return;

  const { error } = await supabase
    .from(item.table)
    .upsert(remoteRow, { onConflict: 'business_id,id' });

  if (error) {
    throw new Error(`Gagal mengirim ${item.table}: ${error.message}`);
  }
}

export async function pushSyncQueue(
  businessId: string,
  userId: string | null,
): Promise<number> {
  const queue = await db.sync_queue.orderBy('id').toArray();
  let pushedCount = 0;

  for (const item of queue) {
    await pushSingleQueueItem(item, businessId, userId);
    if (item.id !== undefined) {
      await db.sync_queue.delete(item.id);
    }
    pushedCount += 1;
  }

  return pushedCount;
}

// --- 2. PULL: Ambil pembaruan terbaru dari Supabase & gabungkan ke Dexie lokal ---

export async function pullRemoteChanges(businessId: string): Promise<number> {
  if (!supabase) return 0;

  const settings = await db.settings.get('app');
  const lastSyncedAt = settings?.lastSyncedAt ?? null;

  // Beri margin mundur 2 detik agar tidak melewatkan pembaruan dengan timestamp yang hampir bersamaan
  const sinceIso = lastSyncedAt
    ? new Date(Math.max(0, new Date(lastSyncedAt).getTime() - 2000)).toISOString()
    : null;

  const syncStartIso = new Date().toISOString();

  const buildTableQuery = (table: string) => {
    let q = supabase!
      .from(table)
      .select('*')
      .eq('business_id', businessId);
    if (sinceIso) {
      q = q.gte('updated_at', sinceIso);
    }
    return q;
  };

  const [bizRes, assetsRes, categoriesRes, productsRes, txRes, debtsRes] =
    await Promise.all([
      supabase
        .from('businesses')
        .select('id, name, address, open_hours, join_code, active_lines, updated_at')
        .eq('id', businessId)
        .maybeSingle(),
      buildTableQuery('assets'),
      buildTableQuery('categories'),
      buildTableQuery('products'),
      buildTableQuery('transactions'),
      buildTableQuery('debts'),
    ]);

  const firstError =
    bizRes.error ??
    assetsRes.error ??
    categoriesRes.error ??
    productsRes.error ??
    txRes.error ??
    debtsRes.error;

  if (firstError) {
    throw new Error(`Gagal menarik data terbaru: ${firstError.message}`);
  }

  // Jangan timpa record yang masih menunggu di sync_queue
  const remainingQueue = await db.sync_queue.toArray();
  const pendingKeys = new Set(
    remainingQueue.map((entry) => `${entry.table}:${entry.recordId}`),
  );

  let pulledCount = 0;

  await db.transaction(
    'rw',
    [db.settings, db.assets, db.categories, db.products, db.transactions, db.debts],
    async () => {
      // 1. Gabungkan profil usaha terbaru
      if (bizRes.data && !pendingKeys.has(`businesses:${businessId}`)) {
        const biz = bizRes.data as {
          name?: string;
          address?: string;
          open_hours?: string;
          join_code?: string;
          active_lines?: ActiveBusinessLines | null;
        };
        await db.settings.update('app', {
          businessName: biz.name?.trim() || DEFAULT_BUSINESS_NAME,
          businessAddress: biz.address ?? '',
          openHours: biz.open_hours ?? '',
          ...(biz.join_code ? { businessJoinCode: biz.join_code } : {}),
          ...(biz.active_lines ? { activeBusinessLines: biz.active_lines } : {}),
        });

        const cached = getCachedAuthSession();
        if (cached && cached.businessId === businessId) {
          saveCachedAuthSession({
            ...cached,
            businessName: biz.name?.trim() || cached.businessName,
            joinCode: biz.join_code ?? cached.joinCode,
          });
        }
      }

      // 2. Gabungkan assets
      for (const row of (assetsRes.data ?? []) as Record<string, unknown>[]) {
        const id = String(row.id) as AssetId;
        if (pendingKeys.has(`assets:${id}`)) continue;
        if (row.deleted_at) {
          await db.assets.delete(id);
        } else {
          await db.assets.put(mapRemoteAssetToLocal(row));
        }
        pulledCount += 1;
      }

      // 3. Gabungkan categories
      for (const row of (categoriesRes.data ?? []) as Record<string, unknown>[]) {
        const id = String(row.id);
        if (pendingKeys.has(`categories:${id}`)) continue;
        if (row.deleted_at) {
          await db.categories.delete(id);
        } else {
          await db.categories.put(mapRemoteCategoryToLocal(row));
        }
        pulledCount += 1;
      }

      // 4. Gabungkan products
      for (const row of (productsRes.data ?? []) as Record<string, unknown>[]) {
        const id = String(row.id);
        if (pendingKeys.has(`products:${id}`)) continue;
        if (row.deleted_at) {
          await db.products.delete(id);
        } else {
          await db.products.put(mapRemoteProductToLocal(row));
        }
        pulledCount += 1;
      }

      // 5. Gabungkan transactions
      for (const row of (txRes.data ?? []) as Record<string, unknown>[]) {
        const id = String(row.id);
        if (pendingKeys.has(`transactions:${id}`)) continue;
        if (row.deleted_at) {
          await db.transactions.delete(id);
        } else {
          await db.transactions.put(mapRemoteTransactionToLocal(row));
        }
        pulledCount += 1;
      }

      // 6. Gabungkan debts
      for (const row of (debtsRes.data ?? []) as Record<string, unknown>[]) {
        const id = String(row.id);
        if (pendingKeys.has(`debts:${id}`)) continue;
        if (row.deleted_at) {
          await db.debts.delete(id);
        } else {
          await db.debts.put(mapRemoteDebtToLocal(row));
        }
        pulledCount += 1;
      }

      await db.settings.update('app', { lastSyncedAt: syncStartIso });
    },
  );

  // Hitung ulang saldo seluruh aset (Cash, BRI, JOLONA) secara deterministik tanpa konflik
  await recalculateAllAssetBalances();

  return pulledCount;
}

// --- 3. Orkestrasi Sync Dua Arah (Single-Flight) & Auto-Sync ---

export function syncNow(): Promise<SyncRunResult> {
  if (inFlightSync) {
    return inFlightSync;
  }

  inFlightSync = (async (): Promise<SyncRunResult> => {
    const isOnline =
      typeof navigator === 'undefined' ? true : navigator.onLine;

    if (!isSupabaseConfigured || !supabase) {
      emitStatus({
        state: isOnline ? 'idle' : 'offline',
        isOnline,
        lastError: null,
      });
      return { ok: true, pushed: 0, pulled: 0, skippedReason: 'unconfigured' };
    }

    if (!isOnline) {
      emitStatus({
        state: 'offline',
        isOnline: false,
      });
      return { ok: false, pushed: 0, pulled: 0, skippedReason: 'offline' };
    }

    const cached = getCachedAuthSession();
    const settings = await db.settings.get('app');
    const businessId = cached?.businessId ?? settings?.businessId ?? null;
    const userId = cached?.userId ?? settings?.userId ?? null;

    if (!businessId) {
      emitStatus({
        state: 'idle',
        isOnline: true,
        lastError: null,
      });
      return { ok: true, pushed: 0, pulled: 0, skippedReason: 'no_business' };
    }

    emitStatus({
      state: 'syncing',
      isOnline: true,
      lastError: null,
    });

    try {
      const pushed = await pushSyncQueue(businessId, userId);
      const pulled = await pullRemoteChanges(businessId);
      const refreshedSettings = await db.settings.get('app');

      emitStatus({
        state: 'synced',
        isOnline: true,
        lastSyncedAt: refreshedSettings?.lastSyncedAt ?? new Date().toISOString(),
        lastError: null,
      });

      return { ok: true, pushed, pulled };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Sinkronisasi gagal.';
      const stillOnline =
        typeof navigator === 'undefined' ? true : navigator.onLine;

      emitStatus({
        state: stillOnline ? 'error' : 'offline',
        isOnline: stillOnline,
        lastError: message,
      });

      return { ok: false, pushed: 0, pulled: 0, error: message };
    }
  })().finally(() => {
    inFlightSync = null;
  });

  return inFlightSync;
}

/**
 * Menjadwalkan sinkronisasi otomatis ber-debounce (1,2 detik) setelah operasi lokal.
 */
export function scheduleAutoSync(): void {
  if (!isSupabaseConfigured) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    emitStatus({ state: 'offline', isOnline: false });
    return;
  }

  if (debounceTimer !== null) {
    clearTimeout(debounceTimer);
  }

  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void syncNow();
  }, 1200);
}

/**
 * Memasang listener auto-sync saat perangkat online/offline & saat aplikasi dibuka kembali.
 */
export function initAutoSyncListeners(): () => void {
  registerAutoSyncScheduler(scheduleAutoSync);

  // Hydrate lastSyncedAt dari Dexie saat startup
  db.settings
    .get('app')
    .then((settings) => {
      const online = typeof navigator === 'undefined' ? true : navigator.onLine;
      emitStatus({
        isOnline: online,
        lastSyncedAt: settings?.lastSyncedAt ?? null,
        state: online
          ? settings?.lastSyncedAt
            ? 'synced'
            : 'idle'
          : 'offline',
      });
    })
    .catch(() => {
      // Abaikan
    });

  const handleOnline = () => {
    emitStatus({ isOnline: true });
    void syncNow();
  };

  const handleOffline = () => {
    emitStatus({ state: 'offline', isOnline: false });
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'visible' && navigator.onLine) {
      void syncNow();
    }
  };

  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  document.addEventListener('visibilitychange', handleVisibilityChange);

  return () => {
    registerAutoSyncScheduler(null);
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}
