import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '@/components/auth/AuthProvider';
import { db } from '@/db';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  getSyncStatusSnapshot,
  initAutoSyncListeners,
  subscribeSyncStatus,
  syncNow,
  type SyncLifecycleState,
  type SyncRunResult,
} from '@/services/syncService';

export type DisplaySyncStatus =
  | 'syncing'
  | 'offline'
  | 'pending'
  | 'error'
  | 'synced';

export interface SyncContextValue {
  displayStatus: DisplaySyncStatus;
  rawState: SyncLifecycleState;
  isOnline: boolean;
  isConfigured: boolean;
  pendingCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
  triggerSync: () => Promise<SyncRunResult>;
}

const SyncContext = createContext<SyncContextValue | null>(null);

export function SyncProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const snapshot = useSyncExternalStore(
    subscribeSyncStatus,
    getSyncStatusSnapshot,
    getSyncStatusSnapshot,
  );
  const pendingCount = useLiveQuery(() => db.sync_queue.count(), [], 0);
  const settings = useLiveQuery(() => db.settings.get('app'), []);

  // Pasang listener online/offline, visibilitychange, dan debounced auto-sync
  useEffect(() => {
    return initAutoSyncListeners();
  }, []);

  // Jalankan auto-sync saat aplikasi dibuka dan sudah memiliki businessId (jika online)
  useEffect(() => {
    if (!isSupabaseConfigured || !session?.businessId) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    void syncNow();
  }, [session?.businessId]);

  const triggerSync = useCallback(() => syncNow(), []);

  const displayStatus: DisplaySyncStatus = useMemo(() => {
    if (snapshot.state === 'syncing') return 'syncing';
    if (!snapshot.isOnline || snapshot.state === 'offline') return 'offline';
    if (snapshot.state === 'error') return 'error';
    if (pendingCount > 0) return 'pending';
    return 'synced';
  }, [snapshot.state, snapshot.isOnline, pendingCount]);

  const value = useMemo<SyncContextValue>(
    () => ({
      displayStatus,
      rawState: snapshot.state,
      isOnline: snapshot.isOnline,
      isConfigured: isSupabaseConfigured,
      pendingCount,
      lastSyncedAt: snapshot.lastSyncedAt ?? settings?.lastSyncedAt ?? null,
      lastError: snapshot.lastError,
      triggerSync,
    }),
    [
      displayStatus,
      snapshot.state,
      snapshot.isOnline,
      snapshot.lastSyncedAt,
      snapshot.lastError,
      pendingCount,
      settings?.lastSyncedAt,
      triggerSync,
    ],
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSyncStatus(): SyncContextValue {
  const ctx = useContext(SyncContext);
  if (!ctx) {
    throw new Error('useSyncStatus harus digunakan di dalam SyncProvider.');
  }
  return ctx;
}
