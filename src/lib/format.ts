import type { AssetId, TransactionRecord } from '@/db/schema';

const HARI_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const;

const BULAN_SINGKAT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

const BULAN_PANJANG_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

const HONORIFICS = new Set(['ibu', 'bu', 'pak', 'bapak', 'kak', 'mas', 'mbak']);

export const ASSET_SHORT_LABELS: Record<AssetId, string> = {
  cash: 'Cash',
  bri: 'BRI',
  jolona: 'JOLONA',
};

/**
 * Format tanggal hari ini sesuai gaya referensi Stitch:
 * Contoh: "Kamis, 10 Des 2026"
 */
export function formatTanggalHariIni(date: Date = new Date()): string {
  const hari = HARI_ID[date.getDay()];
  const tanggal = date.getDate();
  const bulan = BULAN_SINGKAT_ID[date.getMonth()];
  const tahun = date.getFullYear();

  return `${hari}, ${tanggal} ${bulan} ${tahun}`;
}

export function formatShortDate(date: Date | number | string): string {
  const d =
    typeof date === 'string'
      ? new Date(`${date}T00:00:00`)
      : new Date(date);
  if (Number.isNaN(d.getTime())) return '-';
  const day = String(d.getDate()).padStart(2, '0');
  const month = BULAN_SINGKAT_ID[d.getMonth()];
  return `${day} ${month} ${d.getFullYear()}`;
}

export function formatShortDayMonth(date: Date | number | string): string {
  const d =
    typeof date === 'string'
      ? new Date(`${date}T00:00:00`)
      : new Date(date);
  if (Number.isNaN(d.getTime())) return '-';
  const day = String(d.getDate()).padStart(2, '0');
  const month = BULAN_SINGKAT_ID[d.getMonth()];
  return `${day} ${month}`;
}

export function formatMonthYear(date: Date): string {
  return `${BULAN_PANJANG_ID[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatTimeHHMM(timestamp: number): string {
  const d = new Date(timestamp);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatDateGroupHeading(timestamp: number): string {
  const target = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const shortStr = `${target.getDate()} ${BULAN_SINGKAT_ID[target.getMonth()]} ${target.getFullYear()}`;

  if (sameDay(target, today)) return `Hari Ini — ${shortStr}`;
  if (sameDay(target, yesterday)) return `Kemarin — ${shortStr}`;
  return `${HARI_ID[target.getDay()]}, ${shortStr}`;
}

/**
 * Ambil 1 huruf inisial utama untuk avatar bulat.
 * Contoh: "Pengguna" -> "P", "Ibu Ani" -> "A"
 */
export function getAvatarInitial(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return 'P';

  const primaryWord =
    words.find((word) => !HONORIFICS.has(word.toLowerCase())) ?? words[0];

  return primaryWord.charAt(0).toUpperCase();
}

/**
 * Format angka ke format Rupiah standar WACEL: "Rp 150.000"
 */
export function formatRupiah(amount: number): string {
  const isNegative = amount < 0;
  const formatted = Math.abs(Math.round(amount)).toLocaleString('id-ID');
  return `${isNegative ? '-' : ''}Rp ${formatted}`;
}

/**
 * Label aset ringkas pada baris riwayat kegiatan
 */
export function getTransactionAssetSubtitle(tx: TransactionRecord): string {
  if (tx.type === 'transfer_asset' && tx.fromAssetId && tx.toAssetId) {
    return `${ASSET_SHORT_LABELS[tx.fromAssetId]} → ${ASSET_SHORT_LABELS[tx.toAssetId]}`;
  }
  if (tx.type === 'brilink') {
    return 'BRI';
  }
  if (tx.type === 'pulsa') {
    return 'JOLONA';
  }
  const primaryAsset = tx.toAssetId ?? tx.fromAssetId ?? 'cash';
  return ASSET_SHORT_LABELS[primaryAsset];
}

/**
 * Nilai & warna nominal tampilan pada Ringkasan & Riwayat Lengkap:
 * - BRILink: menampilkan fee/laba (+Rp fee) agar sejalan dengan referensi Stitch 01-ringkasan
 * - Pindah saldo: netral (Rp nominal)
 * - Pengeluaran/kulakan: merah (-Rp nominal)
 * - Pemasukan/penjualan: hijau (+Rp nominal)
 */
export function getTransactionDisplayAmount(tx: TransactionRecord): {
  amount: number;
  tone: 'income' | 'expense' | 'neutral';
  formatted: string;
} {
  if (tx.type === 'transfer_asset') {
    return {
      amount: tx.amount,
      tone: 'neutral',
      formatted: formatRupiah(tx.amount),
    };
  }
  if (tx.type === 'brilink') {
    const shown = tx.fee > 0 ? tx.fee : tx.amount;
    return {
      amount: shown,
      tone: 'income',
      formatted: `+${formatRupiah(shown)}`,
    };
  }
  if (tx.expenseImpact > 0 && tx.incomeImpact === 0) {
    return {
      amount: -tx.expenseImpact,
      tone: 'expense',
      formatted: `-${formatRupiah(tx.expenseImpact)}`,
    };
  }
  const incomeShown = tx.incomeImpact > 0 ? tx.incomeImpact : tx.amount;
  return {
    amount: incomeShown,
    tone: 'income',
    formatted: `+${formatRupiah(incomeShown)}`,
  };
}
