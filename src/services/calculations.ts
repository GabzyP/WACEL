import type {
  AssetDeltas,
  AssetId,
  AssetRecord,
  BrilinkService,
  TransactionRecord,
} from '@/db/schema';

export interface PeriodSummary {
  netProfit: number;
  totalIncome: number;
  totalExpense: number;
  transactionCount: number;
}

export interface TodaySummary {
  netProfit: number;
  incomeToday: number;
  expenseToday: number;
}

export interface AssetFlowSummary {
  incomeToday: number;
  expenseToday: number;
}

export interface BusinessLineSummary {
  id: 'sembako' | 'kue' | 'pulsa' | 'brilink';
  transactionCount: number;
  netProfit: number;
}

export function getStartOfDayMs(date: Date = new Date()): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function getEndOfDayMs(date: Date = new Date()): number {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

export function calculateTotalAssets(assets: readonly AssetRecord[]): number {
  return assets.reduce((sum, asset) => sum + asset.currentBalance, 0);
}

/**
 * Menghitung ringkasan pemasukan, pengeluaran, dan Laba/Rugi Bersih pada rentang waktu tertentu.
 * Transaksi Pindahkan Saldo selalu bernilai netral (incomeImpact = 0, expenseImpact = 0, netProfitImpact = 0).
 */
export function calculatePeriodSummary(
  transactions: readonly TransactionRecord[],
  startMs?: number,
  endMs?: number,
): PeriodSummary {
  let totalIncome = 0;
  let totalExpense = 0;
  let transactionCount = 0;

  for (const tx of transactions) {
    if (startMs !== undefined && tx.timestamp < startMs) continue;
    if (endMs !== undefined && tx.timestamp > endMs) continue;

    transactionCount += 1;
    if (tx.type === 'transfer_asset') continue;

    totalIncome += tx.incomeImpact;
    totalExpense += tx.expenseImpact;
  }

  return {
    netProfit: totalIncome - totalExpense,
    totalIncome,
    totalExpense,
    transactionCount,
  };
}

export function calculateTodaySummary(
  transactions: readonly TransactionRecord[],
  now: Date = new Date(),
): TodaySummary {
  const start = getStartOfDayMs(now);
  const end = getEndOfDayMs(now);
  const summary = calculatePeriodSummary(transactions, start, end);

  return {
    netProfit: summary.netProfit,
    incomeToday: summary.totalIncome,
    expenseToday: summary.totalExpense,
  };
}

/**
 * Menghitung arus masuk & keluar harian pada satu aset spesifik berdasarkan assetDeltas.
 */
export function calculateAssetTodayFlow(
  transactions: readonly TransactionRecord[],
  assetId: AssetId,
  now: Date = new Date(),
): AssetFlowSummary {
  const start = getStartOfDayMs(now);
  const end = getEndOfDayMs(now);

  let incomeToday = 0;
  let expenseToday = 0;

  for (const tx of transactions) {
    if (tx.timestamp < start || tx.timestamp > end) continue;
    const delta = tx.assetDeltas[assetId] ?? 0;
    if (delta > 0) incomeToday += delta;
    else if (delta < 0) expenseToday += Math.abs(delta);
  }

  return { incomeToday, expenseToday };
}

/**
 * Aturan bisnis BRILink (otomatis pindah aset + fee sebagai laba bersih):
 * - Tarik Tunai: BRI (+nominal), Cash (-nominal)
 * - Transfer / Setor Tunai: BRI (-nominal), Cash (+nominal)
 * - Fee / Biaya Admin: masuk ke feeAssetId (Cash/BRI) dan menjadi pemasukan/laba bersih.
 */
export function calculateBrilinkImpact(
  service: BrilinkService,
  nominal: number,
  fee: number,
  feeAssetId: 'cash' | 'bri',
): {
  assetDeltas: AssetDeltas;
  fromAssetId: AssetId;
  toAssetId: AssetId;
  incomeImpact: number;
  expenseImpact: number;
  netProfitImpact: number;
} {
  const safeNominal = Math.max(0, Math.round(nominal));
  const safeFee = Math.max(0, Math.round(fee));

  let briDelta = 0;
  let cashDelta = 0;
  let fromAssetId: AssetId;
  let toAssetId: AssetId;

  if (service === 'Tarik Tunai') {
    briDelta += safeNominal;
    cashDelta -= safeNominal;
    fromAssetId = 'cash';
    toAssetId = 'bri';
  } else {
    briDelta -= safeNominal;
    cashDelta += safeNominal;
    fromAssetId = 'bri';
    toAssetId = 'cash';
  }

  if (feeAssetId === 'bri') {
    briDelta += safeFee;
  } else {
    cashDelta += safeFee;
  }

  const assetDeltas: AssetDeltas = {};
  if (briDelta !== 0) assetDeltas.bri = briDelta;
  if (cashDelta !== 0) assetDeltas.cash = cashDelta;

  return {
    assetDeltas,
    fromAssetId,
    toAssetId,
    incomeImpact: safeFee,
    expenseImpact: 0,
    netProfitImpact: safeFee,
  };
}

/**
 * Aturan bisnis Penjualan Pulsa (JOLONA):
 * - Saldo JOLONA berkurang sebesar Modal Pulsa
 * - Aset penerima (Cash/BRI) bertambah sebesar Harga Jual
 * - Laba bersih = Harga Jual - Modal Pulsa
 */
export function calculatePulsaImpact(
  costAmount: number,
  sellPrice: number,
  receiverAssetId: 'cash' | 'bri',
): {
  assetDeltas: AssetDeltas;
  incomeImpact: number;
  expenseImpact: number;
  netProfitImpact: number;
} {
  const safeCost = Math.max(0, Math.round(costAmount));
  const safeSell = Math.max(0, Math.round(sellPrice));

  const assetDeltas: AssetDeltas = {
    jolona: -safeCost,
    [receiverAssetId]: safeSell,
  };

  return {
    assetDeltas,
    incomeImpact: safeSell,
    expenseImpact: safeCost,
    netProfitImpact: safeSell - safeCost,
  };
}

/**
 * Rincian laba bersih & jumlah transaksi untuk 4 lini usaha utama WACEL.
 */
export function calculateBusinessBreakdown(
  transactions: readonly TransactionRecord[],
): BusinessLineSummary[] {
  const map: Record<BusinessLineSummary['id'], BusinessLineSummary> = {
    sembako: { id: 'sembako', transactionCount: 0, netProfit: 0 },
    kue: { id: 'kue', transactionCount: 0, netProfit: 0 },
    pulsa: { id: 'pulsa', transactionCount: 0, netProfit: 0 },
    brilink: { id: 'brilink', transactionCount: 0, netProfit: 0 },
  };

  for (const tx of transactions) {
    if (
      tx.businessLine === 'sembako' ||
      tx.businessLine === 'kue' ||
      tx.businessLine === 'pulsa' ||
      tx.businessLine === 'brilink'
    ) {
      map[tx.businessLine].transactionCount += 1;
      map[tx.businessLine].netProfit += tx.netProfitImpact;
    }
  }

  return [map.sembako, map.kue, map.pulsa, map.brilink];
}
