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
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrAamvnYKoerNRvloDhzp12-lDi4qGE7cAq5t7UR895syVYWsPSZx2Y4GIkWZdKl8qKvqvY1Vpweyy6TBGPdEkhI2xg36v43RjP5kffuD98SMxGRU3pxzITcma3nQG-S1MAPj5JD4jSjcKhq4x-UphssPlll8PYO6XMEim-V3J1zB8cmpd47ZkIA0Yt-3nSmujT-2-C0BJR7qqqtrVxIHZ_asByG2OIjEN-61Jl46XxiGEJt5Qtr4A',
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
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrBRaL4eDPxWMixaLk1y7gfN-6mvNnMDkHTco-TZw_0TNhlk-X9U7YWuyPkfkyXoE-aku_xhV-u4q4ORJV8a2m3wOpNQF0nuVYx_YybFWLHbaeMiSnWKHGuNABKKTblm9810wP-VUAicK6eRg8K68IMShb7ordKlnTjJFu1xbf6ubCTrBPKP4t9dRtyxP2HPR3eCBsISFsgAEKnQZgbBUzcp50kIQnDlasYudMhEjFTAQRGA2Xbj',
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
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrDtyKWxhy-X8H26s73m8_pceXpkBP2dXGrmrNrppSgsfA3EmrMTU_Fl0xF49cNd30Rhawx5LhXOj0KMGhID6fDTrtard_naWZanbDIsZUP9uu74X_9Mab1d4-Oa5MFV5me7_2TNTDKhRYjkej86eN80CptuVNRbnYiGM1X4QT8ZPagiOoywvhTYki585_aAiHaknYUpT2vSv7f77aBFpylf8KYBuMVKHYud5Jz3rLnvwPQbBVWXiSZT',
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
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrAamvnYKoerNRvloDhzp12-lDi4qGE7cAq5t7UR895syVYWsPSZx2Y4GIkWZdKl8qKvqvY1Vpweyy6TBGPdEkhI2xg36v43RjP5kffuD98SMxGRU3pxzITcma3nQG-S1MAPj5JD4jSjcKhq4x-UphssPlll8PYO6XMEim-V3J1zB8cmpd47ZkIA0Yt-3nSmujT-2-C0BJR7qqqtrVxIHZ_asByG2OIjEN-61Jl46XxiGEJt5Qtr4A',
  },
  {
    id: 'smb-2',
    name: 'Minyak Kita 2 L',
    description: 'Minyak goreng pouch kemasan 2 liter',
    price: 34000,
    stock: 3,
    minStockAlert: 5,
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrCC_HMeayota8Ld9Ab7VNATdAE1RV8SdT4VcDKWmV9tROTkTmXQwv8fEZweXYGpOHzmhOSmp4tcZO10HsFzTH89DCqXiISGb-UryWxO9nXq-Rb4aza_EqfHOjkzG0wpCG_k4AxGCnz3oefjretUzI87mMhb4xAtCc6svXA65AY-pelE8n-APAv63Wf_JyW7w4_fnoaJrD_0Kn3YcciLYS6t2ZxTfdy1mBEct1i0Ruf7ENdvwe0H2XiT',
  },
  {
    id: 'smb-3',
    name: 'Gas Elpiji 3 kg',
    description: 'Tabung gas melon isi ulang',
    price: 21000,
    stock: 0,
    minStockAlert: 3,
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrC3OjCqbmnXsFanJUfv97vDY-0CVg1JhSQH6ZOY32gC8JmFYGiLkNg5eykOfQPZnGbaGwrX4z1KZS9l0VR_a4gjgf8QW2TLo-oriuL39v-OkWNSWlnvEPYNKBFaHIQwBr_zxyu-bSu5ux6oaQqHGOn6dFDGuhwpaMRq6oG-gsy5q083hFHZuYFGJSZhMgiZ4A24LLvCoXZcgDwjn_GyKMS2x6d6lgkOgzHAwM0ZqemCGg-1Qw',
  },
  {
    id: 'smb-4',
    name: 'Telur Ayam 1 kg',
    description: 'Telur segar pilihan isi ±16 butir',
    price: 28000,
    stock: 18,
    minStockAlert: 5,
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrD1pIciHOQo4Yx3eNokJ9-hnrhl-78APOUEKfr_Z3F_SbLXRPcZjmsdW38WnL4BkQoP2de_ZRkZ3Uic5iJyXF7WSoT1TDrtDfUZ1tRA8rA_8-XYwXJhT2W94ZoSf3dEqiDWy7dlOo8C3JYr8vxYMl62hSPqr-Bjw_ITMeI-6MAech2hsf439fHif0drt4NZ-tw9JLArkYp4V08u37dr-TdxvPQEmnSFyzlcFh9vdFJ46YBi3lc',
  },
];

export const KUE_PRODUCTS_MOCK: KueProductMock[] = [
  {
    id: 'kue-1',
    name: 'Bolu Pandan Keju',
    description: 'Loyang bulat 22 cm, tabur keju parut',
    price: 75000,
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrBRaL4eDPxWMixaLk1y7gfN-6mvNnMDkHTco-TZw_0TNhlk-X9U7YWuyPkfkyXoE-aku_xhV-u4q4ORJV8a2m3wOpNQF0nuVYx_YybFWLHbaeMiSnWKHGuNABKKTblm9810wP-VUAicK6eRg8K68IMShb7ordKlnTjJFu1xbf6ubCTrBPKP4t9dRtyxP2HPR3eCBsISFsgAEKnQZgbBUzcp50kIQnDlasYudMhEjFTAQRGA2Xbj',
  },
  {
    id: 'kue-2',
    name: 'Risoles Mayo (10)',
    description: 'Isi smoked beef, telur, dan mayo gurih',
    price: 35000,
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrDAHoL4zeKHwKJowW8zW3ySqZOP8lF1zigRNb157yoIn68KfdOQFWRvrRTg-HImFyySFPbyuyiiorE4pD1KzyoSK1vkYRzzqEjc3WbwqnMxBvD0f82ZNOF2NvBUqqQHth-nRH2KVluBXqXC8hUExIlUMTUMGvnvlCk5jEwgWVm7n84mfTlNcQQIf3qJ8w6VVmvUIhGZheAPhScF0QzgbTyxPdaqkXOYuMk55Y0f3uk4mS05N8Hk5g',
  },
];

export const ASSET_CARDS_MOCK: AssetCardMock[] = [
  {
    id: 'cash',
    name: 'Cash',
    balance: 3150000,
    incomeToday: 620000,
    expenseToday: 510000,
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrC6FI9sKRiHdyM5gxpKfnm1JxOWShRZbPcAl2rbIARll0xNSLDa5hCzS5yjgN4_RDKlZB2TvZ8PuOQi8WsGq5x20ZymC01U5TRkSmX7lyVWh2aaSYV_lou-nXWgaTVQyVvcPz-iJTofpURWRDp4OxvY2wuwwCoy0-ico0wBu3qCS4TQcbnmjCP_hApAsBnzI7QoC739P3IBVL2gK7Y8BtEAOkdnAEBlU8LWF8wf55lW_c3o',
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
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrDni0m8vlmFoC82aw0gpSkDAN9vgan2xEyNq_DTiM1Yu9_sqc1WvWVHjg4hxCGY7utZ6YuZmAz0dtNMUxbTRwJvLGWQkbu5GVnFFAoO80S6pOAD1VgcW-3XV1Fj0UJ4kW3RXeA3ZV1MaQt_slqFLWLYDuk8pBCIEXGDEzyr1pP42-yhirz2m3RMLw0I7_wu--qPsYE_Fz7ms_jlirElKfyrPtPAFKZSX2Kz9OU5aD2dpU0',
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
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrAKWnqi1eBUymahTfwXoOacCA9ot5kJQQL_RpLGV9jocaRnL8OUOGQnzsh8qLl3Q5R380SN1SJHajVd1vw7Gec0V5kJP6PVSnx1oKtqptUCUpLKXacu5WIWOXPFc66zyPcKvGm7uNifzlk6RBhD5ZjYJqy9hdVSQ62aFDVRyJRZDw7B_t-5zDQx-QxclI5ryUEaes9qrGs1Miqkmt-YcaNrlNTCVAaZJXd3SCAdz0JnVo65wHNy',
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
