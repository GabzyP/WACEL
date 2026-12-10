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

const HONORIFICS = new Set(['ibu', 'bu', 'pak', 'bapak', 'kak', 'mas', 'mbak']);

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

/**
 * Ambil 1 huruf inisial utama untuk avatar bulat.
 * Contoh: "Ibu Siti" -> "S", "Wacel" -> "W"
 */
export function getAvatarInitial(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return 'W';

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
