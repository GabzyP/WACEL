import { db } from '@/db/db';
import { hashPinLocal } from '@/db/pinHash';
import type {
  AppSettings,
  AssetRecord,
  CategoryRecord,
} from '@/db/schema';

export const DEFAULT_USER_NAME = 'Pengguna';
export const DEFAULT_BUSINESS_NAME = 'Usaha Saya';

/**
 * Membuat 3 aset default WACEL (Cash, BRI, JOLONA) dengan saldo awal Rp 0.
 * Dipakai saat inisialisasi awal maupun saat membuat profil usaha baru.
 */
export function createDefaultAssets(): AssetRecord[] {
  return [
    {
      id: 'cash',
      name: 'Cash',
      subtitle: 'Uang tunai di laci',
      maskedAccount: '',
      initialBalance: 0,
      currentBalance: 0,
      imageUrl: '/images/asset-cash.svg',
      order: 1,
    },
    {
      id: 'bri',
      name: 'BRI',
      subtitle: 'BRI ••••1234',
      maskedAccount: 'BRI ••••1234',
      initialBalance: 0,
      currentBalance: 0,
      imageUrl: '/images/asset-bri.svg',
      order: 2,
    },
    {
      id: 'jolona',
      name: 'JOLONA',
      subtitle: 'Saldo aplikasi pulsa',
      maskedAccount: '',
      initialBalance: 0,
      currentBalance: 0,
      imageUrl: '/images/asset-jolona.svg',
      order: 3,
    },
  ];
}

/**
 * Kategori dasar etalase (Sembako & Kue Pesanan) tanpa produk dummy.
 */
export function createDefaultCategories(now: number = Date.now()): CategoryRecord[] {
  return [
    {
      id: 'cat-sembako',
      name: 'Sembako',
      type: 'sembako',
      icon: 'shopping-basket',
      createdAt: now,
    },
    {
      id: 'cat-kue',
      name: 'Kue Pesanan',
      type: 'kue',
      icon: 'cake-slice',
      createdAt: now + 1,
    },
  ];
}

async function buildInitialCleanState(): Promise<{
  settings: AppSettings;
  assets: AssetRecord[];
  categories: CategoryRecord[];
}> {
  const now = Date.now();
  const defaultPinHash = await hashPinLocal('123456');

  const settings: AppSettings = {
    id: 'app',
    ownerName: DEFAULT_USER_NAME,
    greetingName: DEFAULT_USER_NAME,
    phone: '',
    businessName: DEFAULT_BUSINESS_NAME,
    businessAddress: '',
    openHours: '',
    activeBusinessLines: {
      sembako: true,
      kue: true,
      pulsa: true,
      brilink: true,
    },
    userId: null,
    userEmail: null,
    businessId: null,
    businessJoinCode: null,
    userRole: null,
    pinHash: defaultPinHash,
    textSize: 'normal',
    darkMode: false,
    autoLockMinutes: 15,
    lastBackupAt: null,
    lastSyncedAt: null,
    seeded: true,
  };

  return {
    settings,
    assets: createDefaultAssets(),
    categories: createDefaultCategories(now),
  };
}

let seedPromise: Promise<void> | null = null;

/**
 * Menjamin database lokal terinisialisasi dalam keadaan bersih (tanpa data dummy):
 * - Pengaturan default: nama "Pengguna", usaha "Usaha Saya"
 * - 3 aset default (Cash, BRI, JOLONA) bersaldo awal Rp 0
 * - Produk, transaksi, dan hutang/piutang dibiarkan kosong
 * Aman dipanggil berkali-kali (idempoten, aman terhadap React StrictMode).
 */
export function ensureDatabaseSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      const existingSettings = await db.settings.get('app');
      if (existingSettings?.seeded) {
        const assetCount = await db.assets.count();
        if (assetCount === 0) {
          await db.assets.bulkPut(createDefaultAssets());
        }
        return;
      }

      const initialData = await buildInitialCleanState();

      await db.transaction(
        'rw',
        [db.settings, db.assets, db.categories],
        async () => {
          const checkAgain = await db.settings.get('app');
          if (checkAgain?.seeded) return;

          await db.settings.put(initialData.settings);
          await db.assets.bulkPut(initialData.assets);

          const existingCategories = await db.categories.count();
          if (existingCategories === 0) {
            await db.categories.bulkPut(initialData.categories);
          }
        },
      );
    })().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }

  return seedPromise;
}

/**
 * Mereset promise internal (berguna untuk pengujian unit).
 */
export function resetSeedPromiseForTest(): void {
  seedPromise = null;
}
