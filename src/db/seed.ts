import { db } from '@/db/db';
import { hashPinLocal } from '@/db/pinHash';
import type {
  AppSettings,
  AssetId,
  AssetRecord,
  CategoryRecord,
  DebtRecord,
  ProductRecord,
  TransactionRecord,
} from '@/db/schema';
import {
  ASSET_CARDS_MOCK,
  KUE_PRODUCTS_MOCK,
  SEMBAKO_PRODUCTS_MOCK,
} from '@/data/mockData';

function makeLocalTime(daysOffset: number, hours: number, minutes: number): number {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  date.setHours(hours, minutes, 0, 0);
  return date.getTime();
}

function makeIsoDateOffset(daysOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().slice(0, 10);
}

async function buildInitialSeed() {
  const now = Date.now();
  const defaultPinHash = await hashPinLocal('123456');

  const settings: AppSettings = {
    id: 'app',
    ownerName: 'Ibu Siti Aminah',
    greetingName: 'Ibu Siti',
    phone: '0812-3456-7890',
    businessName: 'Warung WACEL Siti',
    businessAddress: 'Jl. Melati No. 14, Kel. Sukamaju',
    openHours: '06.00 - 21.00',
    activeBusinessLines: {
      sembako: true,
      kue: true,
      pulsa: true,
      brilink: true,
    },
    pinHash: defaultPinHash,
    textSize: 'normal',
    darkMode: false,
    autoLockMinutes: 15,
    lastBackupAt: null,
    seeded: true,
  };

  const categories: CategoryRecord[] = [
    {
      id: 'cat-sembako',
      name: 'Sembako',
      type: 'sembako',
      icon: 'shopping-basket',
      createdAt: now - 86_400_000 * 10,
    },
    {
      id: 'cat-kue',
      name: 'Kue Pesanan',
      type: 'kue',
      icon: 'cake-slice',
      createdAt: now - 86_400_000 * 10,
    },
    {
      id: 'cat-minuman',
      name: 'Minuman & Es',
      type: 'sembako',
      icon: 'cup-soda',
      createdAt: now - 86_400_000 * 8,
    },
    {
      id: 'cat-bumbu',
      name: 'Bumbu Dapur',
      type: 'sembako',
      icon: 'leaf',
      createdAt: now - 86_400_000 * 7,
    },
  ];

  const products: ProductRecord[] = [
    {
      id: 'prod-beras',
      categoryId: 'cat-sembako',
      type: 'sembako',
      name: SEMBAKO_PRODUCTS_MOCK[0].name,
      description: SEMBAKO_PRODUCTS_MOCK[0].description,
      price: SEMBAKO_PRODUCTS_MOCK[0].price,
      stock: SEMBAKO_PRODUCTS_MOCK[0].stock,
      minStockAlert: SEMBAKO_PRODUCTS_MOCK[0].minStockAlert,
      imageUrl: SEMBAKO_PRODUCTS_MOCK[0].imageUrl,
      createdAt: now - 86_400_000 * 10 + 1000,
      updatedAt: now,
    },
    {
      id: 'prod-minyak',
      categoryId: 'cat-sembako',
      type: 'sembako',
      name: SEMBAKO_PRODUCTS_MOCK[1].name,
      description: SEMBAKO_PRODUCTS_MOCK[1].description,
      price: SEMBAKO_PRODUCTS_MOCK[1].price,
      stock: SEMBAKO_PRODUCTS_MOCK[1].stock,
      minStockAlert: SEMBAKO_PRODUCTS_MOCK[1].minStockAlert,
      imageUrl: SEMBAKO_PRODUCTS_MOCK[1].imageUrl,
      createdAt: now - 86_400_000 * 10 + 2000,
      updatedAt: now,
    },
    {
      id: 'prod-gas',
      categoryId: 'cat-sembako',
      type: 'sembako',
      name: SEMBAKO_PRODUCTS_MOCK[2].name,
      description: SEMBAKO_PRODUCTS_MOCK[2].description,
      price: SEMBAKO_PRODUCTS_MOCK[2].price,
      stock: SEMBAKO_PRODUCTS_MOCK[2].stock,
      minStockAlert: SEMBAKO_PRODUCTS_MOCK[2].minStockAlert,
      imageUrl: SEMBAKO_PRODUCTS_MOCK[2].imageUrl,
      createdAt: now - 86_400_000 * 10 + 3000,
      updatedAt: now,
    },
    {
      id: 'prod-telur',
      categoryId: 'cat-sembako',
      type: 'sembako',
      name: SEMBAKO_PRODUCTS_MOCK[3].name,
      description: SEMBAKO_PRODUCTS_MOCK[3].description,
      price: SEMBAKO_PRODUCTS_MOCK[3].price,
      stock: SEMBAKO_PRODUCTS_MOCK[3].stock,
      minStockAlert: SEMBAKO_PRODUCTS_MOCK[3].minStockAlert,
      imageUrl: SEMBAKO_PRODUCTS_MOCK[3].imageUrl,
      createdAt: now - 86_400_000 * 10 + 4000,
      updatedAt: now,
    },
    {
      id: 'prod-bolu',
      categoryId: 'cat-kue',
      type: 'kue',
      name: KUE_PRODUCTS_MOCK[0].name,
      description: KUE_PRODUCTS_MOCK[0].description,
      price: KUE_PRODUCTS_MOCK[0].price,
      stock: null,
      minStockAlert: 0,
      imageUrl: KUE_PRODUCTS_MOCK[0].imageUrl,
      createdAt: now - 86_400_000 * 9 + 1000,
      updatedAt: now,
    },
    {
      id: 'prod-risoles',
      categoryId: 'cat-kue',
      type: 'kue',
      name: KUE_PRODUCTS_MOCK[1].name,
      description: KUE_PRODUCTS_MOCK[1].description,
      price: KUE_PRODUCTS_MOCK[1].price,
      stock: null,
      minStockAlert: 0,
      imageUrl: KUE_PRODUCTS_MOCK[1].imageUrl,
      createdAt: now - 86_400_000 * 9 + 2000,
      updatedAt: now,
    },
  ];

  const transactions: TransactionRecord[] = [
    // --- Hari Ini ---
    {
      id: 'tx-seed-1',
      type: 'sale_sembako',
      businessLine: 'sembako',
      timestamp: makeLocalTime(0, 14, 35),
      title: 'Jual Beras 5 kg & Telur',
      items: [
        {
          productId: 'prod-beras',
          productName: 'Beras Pandan 5 kg',
          quantity: 1,
          unitPrice: 74000,
        },
        {
          productId: 'prod-telur',
          productName: 'Telur Ayam 1 kg',
          quantity: 1,
          unitPrice: 28000,
        },
      ],
      amount: 102000,
      fee: 0,
      costAmount: 0,
      fromAssetId: null,
      toAssetId: 'cash',
      assetDeltas: { cash: 102000 },
      stockDeltas: [
        { productId: 'prod-beras', delta: -1 },
        { productId: 'prod-telur', delta: -1 },
      ],
      incomeImpact: 102000,
      expenseImpact: 0,
      netProfitImpact: 102000,
      note: 'Pembeli langganan RT 03',
      imageUrl: SEMBAKO_PRODUCTS_MOCK[0].imageUrl,
    },
    {
      id: 'tx-seed-2',
      type: 'brilink',
      businessLine: 'brilink',
      timestamp: makeLocalTime(0, 14, 10),
      title: 'Transfer BRILink (Pak Hendra)',
      items: [],
      amount: 700000,
      fee: 10000,
      costAmount: 0,
      fromAssetId: 'bri',
      toAssetId: 'cash',
      feeAssetId: 'cash',
      brilinkService: 'Transfer',
      assetDeltas: { bri: -700000, cash: 710000 },
      stockDeltas: [],
      incomeImpact: 10000,
      expenseImpact: 0,
      netProfitImpact: 10000,
      note: 'Transfer antar bank, biaya admin tunai',
    },
    {
      id: 'tx-seed-3',
      type: 'transfer_asset',
      businessLine: 'transfer',
      timestamp: makeLocalTime(0, 13, 20),
      title: 'Pindahkan Saldo ke JOLONA',
      items: [],
      amount: 500000,
      fee: 0,
      costAmount: 0,
      fromAssetId: 'bri',
      toAssetId: 'jolona',
      assetDeltas: { bri: -500000, jolona: 500000 },
      stockDeltas: [],
      incomeImpact: 0,
      expenseImpact: 0,
      netProfitImpact: 0,
      note: 'Isi saldo aplikasi pulsa',
    },
    {
      id: 'tx-seed-4',
      type: 'cake_order',
      businessLine: 'kue',
      timestamp: makeLocalTime(0, 11, 45),
      title: 'Lunas Bolu Pandan (2 Loyang)',
      items: [
        {
          productId: 'prod-bolu',
          productName: 'Bolu Pandan Keju',
          quantity: 2,
          unitPrice: 75000,
        },
      ],
      amount: 150000,
      fee: 0,
      costAmount: 0,
      fromAssetId: null,
      toAssetId: 'cash',
      cakeMeta: {
        customerName: 'Ibu Santi',
        pickupDate: makeIsoDateOffset(0),
        quantity: 2,
        totalPrice: 150000,
        dpAmount: 150000,
      },
      assetDeltas: { cash: 150000 },
      stockDeltas: [],
      incomeImpact: 150000,
      expenseImpact: 0,
      netProfitImpact: 150000,
      note: 'Sudah diambil siang ini',
      imageUrl: KUE_PRODUCTS_MOCK[0].imageUrl,
    },
    {
      id: 'tx-seed-5',
      type: 'brilink',
      businessLine: 'brilink',
      timestamp: makeLocalTime(0, 11, 30),
      title: 'Tarik Tunai BRILink (Ibu Rina)',
      items: [],
      amount: 500000,
      fee: 5000,
      costAmount: 0,
      fromAssetId: 'cash',
      toAssetId: 'bri',
      feeAssetId: 'cash',
      brilinkService: 'Tarik Tunai',
      assetDeltas: { bri: 500000, cash: -495000 },
      stockDeltas: [],
      incomeImpact: 5000,
      expenseImpact: 0,
      netProfitImpact: 5000,
      note: 'Tarik tunai kartu BRI',
    },
    {
      id: 'tx-seed-6',
      type: 'stock_in',
      businessLine: 'sembako',
      timestamp: makeLocalTime(0, 10, 15),
      title: 'Kulakan Minyak & Gula 1 Dus',
      items: [
        {
          productId: 'prod-minyak',
          productName: 'Minyak Kita 2 L',
          quantity: 6,
          unitPrice: 34000,
        },
      ],
      amount: 465000,
      fee: 0,
      costAmount: 0,
      fromAssetId: 'cash',
      toAssetId: null,
      assetDeltas: { cash: -465000 },
      stockDeltas: [{ productId: 'prod-minyak', delta: 6 }],
      incomeImpact: 0,
      expenseImpact: 465000,
      netProfitImpact: -465000,
      note: 'Sesuai struk agen grosir',
      imageUrl: SEMBAKO_PRODUCTS_MOCK[1].imageUrl,
    },
    {
      id: 'tx-seed-7',
      type: 'pulsa',
      businessLine: 'pulsa',
      timestamp: makeLocalTime(0, 9, 5),
      title: 'Token PLN 50rb (Bu Rina)',
      items: [],
      amount: 52500,
      fee: 0,
      costAmount: 50250,
      fromAssetId: 'jolona',
      toAssetId: 'cash',
      assetDeltas: { jolona: -50250, cash: 52500 },
      stockDeltas: [],
      incomeImpact: 52500,
      expenseImpact: 50250,
      netProfitImpact: 2250,
      note: 'Token listrik prabayar',
    },
    {
      id: 'tx-seed-8',
      type: 'cash_general',
      businessLine: 'umum',
      timestamp: makeLocalTime(0, 8, 30),
      title: 'Belanja Dapur & Makan Siang',
      items: [],
      amount: 45000,
      fee: 0,
      costAmount: 0,
      fromAssetId: 'cash',
      toAssetId: null,
      cashDirection: 'expense',
      assetDeltas: { cash: -45000 },
      stockDeltas: [],
      incomeImpact: 0,
      expenseImpact: 45000,
      netProfitImpact: -45000,
      note: 'Kebutuhan harian rumah',
    },
    {
      id: 'tx-seed-9',
      type: 'sale_sembako',
      businessLine: 'sembako',
      timestamp: makeLocalTime(0, 7, 45),
      title: 'Penjualan Warung Pagi',
      items: [
        {
          productId: 'prod-beras',
          productName: 'Beras Pandan 5 kg',
          quantity: 6,
          unitPrice: 74000,
        },
        {
          productId: 'prod-telur',
          productName: 'Telur Ayam 1 kg',
          quantity: 8,
          unitPrice: 28000,
        },
      ],
      amount: 668000,
      fee: 0,
      costAmount: 0,
      fromAssetId: null,
      toAssetId: 'cash',
      assetDeltas: { cash: 668000 },
      stockDeltas: [
        { productId: 'prod-beras', delta: -6 },
        { productId: 'prod-telur', delta: -8 },
      ],
      incomeImpact: 668000,
      expenseImpact: 0,
      netProfitImpact: 668000,
      note: 'Penjualan sembako pagi',
      imageUrl: SEMBAKO_PRODUCTS_MOCK[0].imageUrl,
    },

    // --- Kemarin ---
    {
      id: 'tx-seed-10',
      type: 'cake_order',
      businessLine: 'kue',
      timestamp: makeLocalTime(-1, 16, 20),
      title: 'Pesanan Risoles Mayo (2 Box)',
      items: [
        {
          productId: 'prod-risoles',
          productName: 'Risoles Mayo (10)',
          quantity: 2,
          unitPrice: 35000,
        },
      ],
      amount: 70000,
      fee: 0,
      costAmount: 0,
      fromAssetId: null,
      toAssetId: 'cash',
      cakeMeta: {
        customerName: 'Bu Yanti',
        pickupDate: makeIsoDateOffset(-1),
        quantity: 2,
        totalPrice: 70000,
        dpAmount: 70000,
      },
      assetDeltas: { cash: 70000 },
      stockDeltas: [],
      incomeImpact: 70000,
      expenseImpact: 0,
      netProfitImpact: 70000,
      note: 'Acara arisan RT',
      imageUrl: KUE_PRODUCTS_MOCK[1].imageUrl,
    },
    {
      id: 'tx-seed-11',
      type: 'brilink',
      businessLine: 'brilink',
      timestamp: makeLocalTime(-1, 14, 5),
      title: 'Tarik Tunai BRILink (Pak Budi)',
      items: [],
      amount: 350000,
      fee: 5000,
      costAmount: 0,
      fromAssetId: 'cash',
      toAssetId: 'bri',
      feeAssetId: 'cash',
      brilinkService: 'Tarik Tunai',
      assetDeltas: { bri: 350000, cash: -345000 },
      stockDeltas: [],
      incomeImpact: 5000,
      expenseImpact: 0,
      netProfitImpact: 5000,
      note: 'Tarik tunai sore',
    },
    {
      id: 'tx-seed-12',
      type: 'sale_sembako',
      businessLine: 'sembako',
      timestamp: makeLocalTime(-1, 10, 40),
      title: 'Jual Gas Elpiji 3 kg (2 Tabung)',
      items: [
        {
          productId: 'prod-gas',
          productName: 'Gas Elpiji 3 kg',
          quantity: 2,
          unitPrice: 21000,
        },
      ],
      amount: 42000,
      fee: 0,
      costAmount: 0,
      fromAssetId: null,
      toAssetId: 'cash',
      assetDeltas: { cash: 42000 },
      stockDeltas: [{ productId: 'prod-gas', delta: -2 }],
      incomeImpact: 42000,
      expenseImpact: 0,
      netProfitImpact: 42000,
      note: '',
      imageUrl: SEMBAKO_PRODUCTS_MOCK[2].imageUrl,
    },
  ];

  // Hitung initialBalance agar initialBalance + sum(assetDeltas) === target saldo prototipe
  const deltaSums: Record<AssetId, number> = { cash: 0, bri: 0, jolona: 0 };
  for (const tx of transactions) {
    if (tx.assetDeltas.cash) deltaSums.cash += tx.assetDeltas.cash;
    if (tx.assetDeltas.bri) deltaSums.bri += tx.assetDeltas.bri;
    if (tx.assetDeltas.jolona) deltaSums.jolona += tx.assetDeltas.jolona;
  }

  const targetBalances: Record<AssetId, number> = {
    cash: 3150000,
    bri: 12850000,
    jolona: 2450000,
  };

  const assets: AssetRecord[] = [
    {
      id: 'cash',
      name: 'Cash',
      subtitle: 'Uang tunai di laci',
      maskedAccount: '',
      initialBalance: targetBalances.cash - deltaSums.cash,
      currentBalance: targetBalances.cash,
      imageUrl: ASSET_CARDS_MOCK[0].imageUrl,
      order: 1,
    },
    {
      id: 'bri',
      name: 'BRI',
      subtitle: 'BRI ••••1234',
      maskedAccount: 'BRI ••••1234',
      initialBalance: targetBalances.bri - deltaSums.bri,
      currentBalance: targetBalances.bri,
      imageUrl: ASSET_CARDS_MOCK[1].imageUrl,
      order: 2,
    },
    {
      id: 'jolona',
      name: 'JOLONA',
      subtitle: 'Saldo aplikasi pulsa',
      maskedAccount: '',
      initialBalance: targetBalances.jolona - deltaSums.jolona,
      currentBalance: targetBalances.jolona,
      imageUrl: ASSET_CARDS_MOCK[2].imageUrl,
      order: 3,
    },
  ];

  const debts: DebtRecord[] = [
    {
      id: 'debt-seed-1',
      type: 'piutang',
      personName: 'Pak Agus',
      totalAmount: 175000,
      paidAmount: 0,
      status: 'belum_lunas',
      dueDate: makeIsoDateOffset(5),
      note: 'Kasbon beras & rokok',
      payments: [],
      createdAt: makeLocalTime(-2, 10, 0),
      updatedAt: makeLocalTime(-2, 10, 0),
    },
    {
      id: 'debt-seed-2',
      type: 'piutang',
      personName: 'Ibu Rina',
      totalAmount: 250000,
      paidAmount: 0,
      status: 'belum_lunas',
      dueDate: makeIsoDateOffset(3),
      note: 'Sisa bayar pesanan bolu & token PLN',
      payments: [],
      createdAt: makeLocalTime(-4, 15, 0),
      updatedAt: makeLocalTime(-4, 15, 0),
    },
    {
      id: 'debt-seed-3',
      type: 'piutang',
      personName: 'Mbak Dewi',
      totalAmount: 95000,
      paidAmount: 95000,
      status: 'lunas',
      dueDate: makeIsoDateOffset(-1),
      note: 'Kasbon minyak goreng & telur',
      payments: [
        {
          id: 'pay-seed-1',
          amount: 95000,
          assetId: 'cash',
          timestamp: makeLocalTime(-1, 9, 30),
          note: 'Lunas tunai',
        },
      ],
      createdAt: makeLocalTime(-7, 11, 0),
      updatedAt: makeLocalTime(-1, 9, 30),
    },
    {
      id: 'debt-seed-4',
      type: 'hutang',
      personName: 'Agen Beras Makmur',
      totalAmount: 650000,
      paidAmount: 0,
      status: 'belum_lunas',
      dueDate: makeIsoDateOffset(9),
      note: 'Tempo kulakan 10 karung beras',
      payments: [],
      createdAt: makeLocalTime(-5, 9, 0),
      updatedAt: makeLocalTime(-5, 9, 0),
    },
    {
      id: 'debt-seed-5',
      type: 'hutang',
      personName: 'Toko Bahan Kue Jaya',
      totalAmount: 200000,
      paidAmount: 0,
      status: 'belum_lunas',
      dueDate: makeIsoDateOffset(6),
      note: 'Tepung, keju & mentega pesanan',
      payments: [],
      createdAt: makeLocalTime(-3, 13, 0),
      updatedAt: makeLocalTime(-3, 13, 0),
    },
  ];

  return { settings, assets, categories, products, transactions, debts };
}

let seedPromise: Promise<void> | null = null;

/**
 * Menjamin database lokal terisi data awal saat aplikasi pertama kali dibuka.
 * Aman dipanggil berkali-kali (idempoten, aman terhadap React StrictMode).
 */
export function ensureDatabaseSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      const existingSettings = await db.settings.get('app');
      if (existingSettings?.seeded) {
        return;
      }

      const seedData = await buildInitialSeed();

      await db.transaction(
        'rw',
        [
          db.settings,
          db.assets,
          db.categories,
          db.products,
          db.transactions,
          db.debts,
        ],
        async () => {
          const checkAgain = await db.settings.get('app');
          if (checkAgain?.seeded) return;

          await db.settings.put(seedData.settings);
          await db.assets.bulkPut(seedData.assets);
          await db.categories.bulkPut(seedData.categories);
          await db.products.bulkPut(seedData.products);
          await db.transactions.bulkPut(seedData.transactions);
          await db.debts.bulkPut(seedData.debts);
        },
      );
    })().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }

  return seedPromise;
}
