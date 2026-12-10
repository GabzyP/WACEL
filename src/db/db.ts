import Dexie, { type EntityTable } from 'dexie';
import type {
  AppSettings,
  AssetRecord,
  CategoryRecord,
  DebtRecord,
  ProductRecord,
  TransactionRecord,
} from '@/db/schema';

export const WACEL_DB_NAME = 'wacel_db';
export const WACEL_SCHEMA_VERSION = 1;

export class WacelDatabase extends Dexie {
  settings!: EntityTable<AppSettings, 'id'>;
  assets!: EntityTable<AssetRecord, 'id'>;
  categories!: EntityTable<CategoryRecord, 'id'>;
  products!: EntityTable<ProductRecord, 'id'>;
  transactions!: EntityTable<TransactionRecord, 'id'>;
  debts!: EntityTable<DebtRecord, 'id'>;

  constructor() {
    super(WACEL_DB_NAME);

    this.version(WACEL_SCHEMA_VERSION).stores({
      settings: 'id',
      assets: 'id, order',
      categories: 'id, type, name',
      products: 'id, categoryId, type, name',
      transactions:
        'id, type, timestamp, businessLine, fromAssetId, toAssetId, debtId',
      debts: 'id, type, status, createdAt, dueDate',
    });
  }
}

export const db = new WacelDatabase();
