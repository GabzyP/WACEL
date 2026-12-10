export type AssetId = 'cash' | 'bri' | 'jolona';

export interface DailySummaryMock {
  netProfit: number;
  incomeToday: number;
  expenseToday: number;
  totalAssets: number;
}

export type HistoryIconType = 'landmark' | 'transfer' | 'smartphone' | 'utensils';
export type AmountTone = 'income' | 'expense' | 'neutral';

export interface ActivityHistoryItem {
  id: string;
  title: string;
  time: string;
  assetLabel: string;
  amount: number;
  amountTone: AmountTone;
  imageUrl?: string;
  imageAlt?: string;
  iconType?: HistoryIconType;
  fallbackCategory: 'sembako' | 'kue' | 'brilink' | 'transfer' | 'pulsa' | 'expense';
}

export interface SembakoProductMock {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  minStockAlert: number;
  imageUrl: string;
}

export interface KueProductMock {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
}

export interface AssetRecentTxMock {
  id: string;
  title: string;
  subtitle: string;
  amount: number;
  amountTone: 'income' | 'expense';
}

export interface AssetCardMock {
  id: AssetId;
  name: string;
  balance: number;
  incomeToday: number;
  expenseToday: number;
  imageUrl: string;
  primaryActionHighlight?: boolean;
  recentTransactions: AssetRecentTxMock[];
}

export const DAILY_SUMMARY_MOCK: DailySummaryMock = {
  netProfit: 485000,
  incomeToday: 1620000,
  expenseToday: 1135000,
  totalAssets: 18450000,
};

export const RECENT_ACTIVITIES_MOCK: ActivityHistoryItem[] = [
  {
    id: 'act-1',
    title: 'Jual Beras 5 kg & Telur',
    time: '14:35',
    assetLabel: 'Cash',
    amount: 102000,
    amountTone: 'income',
    imageUrl: '/images/beras.svg',
    imageAlt: 'Beras Pandan 5 kg',
    fallbackCategory: 'sembako',
  },
  {
    id: 'act-2',
    title: 'Transfer BRILink (Pak Hendra)',
    time: '14:10',
    assetLabel: 'BRI',
    amount: 10000,
    amountTone: 'income',
    iconType: 'landmark',
    fallbackCategory: 'brilink',
  },
  {
    id: 'act-3',
    title: 'Pindahkan Saldo ke JOLONA',
    time: '13:20',
    assetLabel: 'BRI → JOLONA',
    amount: 500000,
    amountTone: 'neutral',
    iconType: 'transfer',
    fallbackCategory: 'transfer',
  },
  {
    id: 'act-4',
    title: 'Lunas Bolu Pandan (2 Loyang)',
    time: '11:45',
    assetLabel: 'Cash',
    amount: 150000,
    amountTone: 'income',
    imageUrl: '/images/bolu.svg',
    imageAlt: 'Bolu Pandan Keju',
    fallbackCategory: 'kue',
  },
  {
    id: 'act-5',
    title: 'Kulakan Minyak & Gula 1 Dus',
    time: '10:15',
    assetLabel: 'Cash',
    amount: -465000,
    amountTone: 'expense',
    imageUrl: '/images/minyak.svg',
    imageAlt: 'Minyak Kita 2 L',
    fallbackCategory: 'sembako',
  },
  {
    id: 'act-6',
    title: 'Token PLN 50rb (Bu Rina)',
    time: '09:05',
    assetLabel: 'JOLONA',
    amount: 52500,
    amountTone: 'income',
    iconType: 'smartphone',
    fallbackCategory: 'pulsa',
  },
  {
    id: 'act-7',
    title: 'Belanja Dapur & Makan Siang',
    time: '08:30',
    assetLabel: 'Cash',
    amount: -45000,
    amountTone: 'expense',
    iconType: 'utensils',
    fallbackCategory: 'expense',
  },
];

export const SEMBAKO_PRODUCTS_MOCK: SembakoProductMock[] = [
  {
    id: 'smb-1',
    name: 'Beras Pandan 5 kg',
    description: 'Pulen wangi kemasan karung rapi',
    price: 74000,
    stock: 12,
    minStockAlert: 5,
    imageUrl: '/images/beras.svg',
  },
  {
    id: 'smb-2',
    name: 'Minyak Kita 2 L',
    description: 'Minyak goreng pouch kemasan 2 liter',
    price: 34000,
    stock: 3,
    minStockAlert: 5,
    imageUrl: '/images/minyak.svg',
  },
  {
    id: 'smb-3',
    name: 'Gas Elpiji 3 kg',
    description: 'Tabung gas melon isi ulang',
    price: 21000,
    stock: 0,
    minStockAlert: 3,
    imageUrl: '/images/gas.svg',
  },
  {
    id: 'smb-4',
    name: 'Telur Ayam 1 kg',
    description: 'Telur segar pilihan isi ±16 butir',
    price: 28000,
    stock: 18,
    minStockAlert: 5,
    imageUrl: '/images/telur.svg',
  },
];

export const KUE_PRODUCTS_MOCK: KueProductMock[] = [
  {
    id: 'kue-1',
    name: 'Bolu Pandan Keju',
    description: 'Loyang bulat 22 cm, tabur keju parut',
    price: 75000,
    imageUrl: '/images/bolu.svg',
  },
  {
    id: 'kue-2',
    name: 'Risoles Mayo (10)',
    description: 'Isi smoked beef, telur, dan mayo gurih',
    price: 35000,
    imageUrl: '/images/risoles.svg',
  },
];

export const ASSET_CARDS_MOCK: AssetCardMock[] = [
  {
    id: 'cash',
    name: 'Cash',
    balance: 3150000,
    incomeToday: 620000,
    expenseToday: 510000,
    imageUrl: '/images/asset-cash.svg',
    recentTransactions: [
      {
        id: 'tx-cash-1',
        title: 'Jual Beras 5 kg & Telur',
        subtitle: '14:35',
        amount: 102000,
        amountTone: 'income',
      },
      {
        id: 'tx-cash-2',
        title: 'Kulakan Minyak & Gula 1 Dus',
        subtitle: '10:15',
        amount: -465000,
        amountTone: 'expense',
      },
    ],
  },
  {
    id: 'bri',
    name: 'BRI ••••1234',
    balance: 12850000,
    incomeToday: 850000,
    expenseToday: 1200000,
    imageUrl: '/images/asset-bri.svg',
    primaryActionHighlight: true,
    recentTransactions: [
      {
        id: 'tx-bri-1',
        title: 'Transfer BRILink (Pak Hendra)',
        subtitle: '14:10 • Admin Rp 10.000',
        amount: -700000,
        amountTone: 'expense',
      },
      {
        id: 'tx-bri-2',
        title: 'Tarik Tunai BRILink (Ibu Rina)',
        subtitle: '11:30 • Admin Rp 5.000',
        amount: 500000,
        amountTone: 'income',
      },
    ],
  },
  {
    id: 'jolona',
    name: 'JOLONA',
    balance: 2450000,
    incomeToday: 500000,
    expenseToday: 275000,
    imageUrl: '/images/asset-jolona.svg',
    recentTransactions: [
      {
        id: 'tx-jol-1',
        title: 'Pindahkan Saldo dari BRI',
        subtitle: '13:20',
        amount: 500000,
        amountTone: 'income',
      },
      {
        id: 'tx-jol-2',
        title: 'Token PLN 50rb (Bu Rina)',
        subtitle: '09:05',
        amount: -50250,
        amountTone: 'expense',
      },
    ],
  },
];
