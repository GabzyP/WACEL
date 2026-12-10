import Dexie, { type EntityTable } from 'dexie';
import type {
  AppSettings,
  AssetRecord,
  CategoryRecord,
  DebtRecord,
  ProductRecord,
  SyncQueueRecord,
  TransactionRecord,
} from '@/db/schema';

export const WACEL_DB_NAME = 'wacel_db';
export const WACEL_SCHEMA_VERSION = 4;

const LOCAL_PRODUCT_IMAGES: Record<string, string> = {
  'prod-beras': '/images/beras.svg',
  'prod-minyak': '/images/minyak.svg',
  'prod-gas': '/images/gas.svg',
  'prod-telur': '/images/telur.svg',
  'prod-bolu': '/images/bolu.svg',
  'prod-risoles': '/images/risoles.svg',
};

const LOCAL_ASSET_IMAGES: Record<string, string> = {
  cash: '/images/asset-cash.svg',
  bri: '/images/asset-bri.svg',
  jolona: '/images/asset-jolona.svg',
};

export class WacelDatabase extends Dexie {
  settings!: EntityTable<AppSettings, 'id'>;
  assets!: EntityTable<AssetRecord, 'id'>;
  categories!: EntityTable<CategoryRecord, 'id'>;
  products!: EntityTable<ProductRecord, 'id'>;
  transactions!: EntityTable<TransactionRecord, 'id'>;
  debts!: EntityTable<DebtRecord, 'id'>;
  sync_queue!: EntityTable<SyncQueueRecord, 'id'>;

  constructor() {
    super(WACEL_DB_NAME);

    this.version(1).stores({
      settings: 'id',
      assets: 'id, order',
      categories: 'id, type, name',
      products: 'id, categoryId, type, name',
      transactions:
        'id, type, timestamp, businessLine, fromAssetId, toAssetId, debtId',
      debts: 'id, type, status, createdAt, dueDate',
    });

    this.version(2).stores({
      settings: 'id',
      assets: 'id, order',
      categories: 'id, type, name, createdAt',
      products: 'id, categoryId, type, name, createdAt',
      transactions:
        'id, type, timestamp, businessLine, fromAssetId, toAssetId, debtId',
      debts: 'id, type, status, createdAt, dueDate',
    });

    this.version(3)
      .stores({
        settings: 'id',
        assets: 'id, order',
        categories: 'id, type, name, createdAt',
        products: 'id, categoryId, type, name, createdAt',
        transactions:
          'id, type, timestamp, businessLine, fromAssetId, toAssetId, debtId',
        debts: 'id, type, status, createdAt, dueDate',
      })
      .upgrade(async (tx) => {
        await tx
          .table('products')
          .toCollection()
          .modify((prod: ProductRecord) => {
            if (
              prod.imageUrl?.includes('lh3.googleusercontent.com') &&
              LOCAL_PRODUCT_IMAGES[prod.id]
            ) {
              prod.imageUrl = LOCAL_PRODUCT_IMAGES[prod.id];
            }
          });
        await tx
          .table('assets')
          .toCollection()
          .modify((asset: AssetRecord) => {
            if (
              asset.imageUrl?.includes('lh3.googleusercontent.com') &&
              LOCAL_ASSET_IMAGES[asset.id]
            ) {
              asset.imageUrl = LOCAL_ASSET_IMAGES[asset.id];
            }
          });
        await tx
          .table('transactions')
          .toCollection()
          .modify((record: TransactionRecord) => {
            if (record.imageUrl?.includes('lh3.googleusercontent.com')) {
              const firstProdId = record.items[0]?.productId;
              record.imageUrl = firstProdId
                ? LOCAL_PRODUCT_IMAGES[firstProdId]
                : undefined;
            }
          });
      });

    this.version(WACEL_SCHEMA_VERSION)
      .stores({
        settings: 'id',
        assets: 'id, order',
        categories: 'id, type, name, createdAt',
        products: 'id, categoryId, type, name, createdAt',
        transactions:
          'id, type, timestamp, businessLine, fromAssetId, toAssetId, debtId, recordedById',
        debts: 'id, type, status, createdAt, dueDate',
        sync_queue: '++id, table, recordId, createdAt',
      })
      .upgrade(async (tx) => {
        const settings = (await tx.table('settings').get('app')) as
          | AppSettings
          | undefined;
        const fallbackName =
          settings?.greetingName?.trim() ||
          settings?.ownerName?.trim() ||
          'Pengguna';
        await tx
          .table('transactions')
          .toCollection()
          .modify((record: TransactionRecord) => {
            if (!record.recordedByName) {
              record.recordedByName = fallbackName;
            }
            if (record.recordedById === undefined) {
              record.recordedById = settings?.userId ?? null;
            }
            if (record.updatedAt === undefined) {
              record.updatedAt = record.timestamp;
            }
          });
      });
  }
}

export const db = new WacelDatabase();
