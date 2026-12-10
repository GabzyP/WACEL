export type AssetId = 'cash' | 'bri' | 'jolona';

export type ProductType = 'sembako' | 'kue';

export type CategoryIconKey =
  | 'shopping-basket'
  | 'cake-slice'
  | 'cup-soda'
  | 'leaf'
  | 'tag';

export type TransactionType =
  | 'sale_sembako'
  | 'stock_in'
  | 'cake_order'
  | 'pulsa'
  | 'brilink'
  | 'cash_general'
  | 'transfer_asset'
  | 'debt_payment';

export type BusinessLineKey =
  | 'sembako'
  | 'kue'
  | 'pulsa'
  | 'brilink'
  | 'umum'
  | 'transfer';

export type BrilinkService = 'Transfer' | 'Tarik Tunai' | 'Setor Tunai';

export type DebtType = 'piutang' | 'hutang';
export type DebtStatus = 'belum_lunas' | 'lunas';

export interface ActiveBusinessLines {
  sembako: boolean;
  kue: boolean;
  pulsa: boolean;
  brilink: boolean;
}

export type UserRole = 'owner' | 'member';

export type SyncTableName =
  | 'businesses'
  | 'profiles'
  | 'assets'
  | 'categories'
  | 'products'
  | 'transactions'
  | 'debts';

export interface AppSettings {
  id: 'app';
  ownerName: string;
  greetingName: string;
  phone: string;
  avatarUrl?: string;
  businessName: string;
  businessAddress: string;
  openHours: string;
  activeBusinessLines: ActiveBusinessLines;
  /** Cache sesi lokal untuk mode offline-first */
  userId?: string | null;
  userEmail?: string | null;
  businessId?: string | null;
  businessJoinCode?: string | null;
  userRole?: UserRole | null;
  pinHash: string;
  textSize: 'normal' | 'besar';
  darkMode: boolean;
  autoLockMinutes: 5 | 15 | 30 | null;
  lastBackupAt: string | null;
  lastSyncedAt?: string | null;
  seeded: boolean;
}

export interface AssetRecord {
  id: AssetId;
  name: string;
  subtitle: string;
  maskedAccount: string;
  initialBalance: number;
  currentBalance: number;
  imageUrl?: string;
  order: number;
  updatedAt?: number;
}

export interface CategoryRecord {
  id: string;
  name: string;
  type: ProductType;
  icon: CategoryIconKey;
  createdAt: number;
  updatedAt?: number;
}

export interface ProductRecord {
  id: string;
  categoryId: string;
  type: ProductType;
  name: string;
  description: string;
  price: number;
  /** Nullable: wajib null untuk produk kue (made-to-order) */
  stock: number | null;
  minStockAlert: number;
  imageUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface TransactionItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface StockDelta {
  productId: string;
  /** Negatif untuk stok keluar (penjualan), positif untuk stok masuk (kulakan) */
  delta: number;
}

export type AssetDeltas = Partial<Record<AssetId, number>>;

export interface CakeOrderMeta {
  customerName: string;
  pickupDate: string;
  quantity: number;
  totalPrice: number;
  dpAmount: number;
}

export interface TransactionRecord {
  id: string;
  type: TransactionType;
  businessLine: BusinessLineKey;
  timestamp: number;
  title: string;
  items: TransactionItem[];
  /** Nominal utama transaksi (>= 0) */
  amount: number;
  /** Fee / biaya admin BRILink */
  fee: number;
  /** Modal pulsa JOLONA */
  costAmount: number;
  fromAssetId: AssetId | null;
  toAssetId: AssetId | null;
  feeAssetId?: 'cash' | 'bri' | null;
  brilinkService?: BrilinkService;
  cashDirection?: 'income' | 'expense';
  cakeMeta?: CakeOrderMeta;
  debtId?: string;
  debtPaymentId?: string;
  /** Dampak pasti ke saldo tiap aset — sumber rollback atomik */
  assetDeltas: AssetDeltas;
  /** Dampak pasti ke stok tiap produk — sumber rollback atomik */
  stockDeltas: StockDelta[];
  /** Dampak ke pemasukan harian (>= 0) */
  incomeImpact: number;
  /** Dampak ke pengeluaran harian (>= 0) */
  expenseImpact: number;
  /** Dampak ke Laba/Rugi Bersih = incomeImpact - expenseImpact (0 untuk pindah saldo) */
  netProfitImpact: number;
  note: string;
  imageUrl?: string;
  /** Jejak pencatat transaksi (multi-user keluarga) */
  recordedById?: string | null;
  recordedByName?: string;
  updatedAt?: number;
  deletedAt?: number | null;
}

export interface SyncQueueRecord {
  id?: number;
  table: SyncTableName;
  recordId: string;
  operation: 'upsert' | 'delete';
  payload?: Record<string, unknown>;
  createdAt: number;
}

export interface DebtPaymentEntry {
  id: string;
  amount: number;
  assetId: AssetId;
  timestamp: number;
  transactionId?: string;
  note?: string;
}

export interface DebtRecord {
  id: string;
  type: DebtType;
  personName: string;
  totalAmount: number;
  paidAmount: number;
  status: DebtStatus;
  dueDate: string | null;
  note: string;
  payments: DebtPaymentEntry[];
  createdAt: number;
  updatedAt: number;
}

export interface WacelBackupData {
  appName: 'WACEL';
  schemaVersion: number;
  exportedAt: string;
  tables: {
    settings: AppSettings[];
    assets: AssetRecord[];
    categories: CategoryRecord[];
    products: ProductRecord[];
    transactions: TransactionRecord[];
    debts: DebtRecord[];
  };
}
