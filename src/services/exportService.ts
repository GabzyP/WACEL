import { jsPDF } from 'jspdf';
import type { TransactionRecord } from '@/db/schema';
import {
  formatRupiah,
  formatShortDate,
  formatTimeHHMM,
  getTransactionAssetSubtitle,
} from '@/lib/format';
import {
  calculateBusinessBreakdown,
  calculatePeriodSummary,
} from '@/services/calculations';

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const BUSINESS_LABELS: Record<string, string> = {
  sembako: 'Warung Sembako',
  kue: 'Kue Pesanan',
  pulsa: 'Penjualan Pulsa (JOLONA)',
  brilink: 'Agen BRILink',
  umum: 'Tunai Umum',
  transfer: 'Pindah Saldo',
};

/**
 * Ekspor daftar transaksi pada periode tertentu ke file CSV (UTF-8 BOM, rapi di Excel).
 */
export function exportTransactionsCsv(
  transactions: readonly TransactionRecord[],
  periodLabel: string,
): string {
  const headers = [
    'Tanggal',
    'Jam',
    'Kegiatan',
    'Usaha',
    'Aset',
    'Nominal',
    'Pemasukan',
    'Pengeluaran',
    'Laba Bersih',
    'Pencatat',
    'Catatan',
  ];

  const rows = transactions.map((tx) => [
    formatShortDate(tx.timestamp),
    formatTimeHHMM(tx.timestamp),
    tx.title,
    BUSINESS_LABELS[tx.businessLine] ?? tx.businessLine,
    getTransactionAssetSubtitle(tx),
    tx.amount,
    tx.incomeImpact,
    tx.expenseImpact,
    tx.netProfitImpact,
    tx.recordedByName || 'Pengguna',
    tx.note,
  ]);

  const csvBody = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  const safeSlug = periodLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const fileName = `wacel-transaksi-${safeSlug || 'laporan'}.csv`;

  const blob = new Blob([`\uFEFF${csvBody}`], {
    type: 'text/csv;charset=utf-8;',
  });
  triggerDownload(blob, fileName);
  return fileName;
}

/**
 * Ekspor ringkasan laporan usaha siap cetak ke file PDF (jsPDF).
 */
export function exportReportPdf(input: {
  businessName: string;
  periodLabel: string;
  transactions: readonly TransactionRecord[];
}): string {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const summary = calculatePeriodSummary(input.transactions);
  const breakdown = calculateBusinessBreakdown(input.transactions);

  let y = 48;

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(29, 78, 216);
  doc.text('WACEL — Laporan Usaha', 40, y);

  y += 20;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(`${input.businessName} • Periode: ${input.periodLabel}`, 40, y);

  y += 28;
  // Summary Box
  doc.setFillColor(239, 246, 255);
  doc.roundedRect(40, y, 515, 72, 8, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 58, 138);
  doc.text('Laba / Rugi Bersih', 56, y + 22);
  doc.setFontSize(20);
  doc.text(formatRupiah(summary.netProfit), 56, y + 48);

  doc.setFontSize(10);
  doc.setTextColor(21, 128, 61);
  doc.text(`Pemasukan: +${formatRupiah(summary.totalIncome)}`, 320, y + 28);
  doc.setTextColor(200, 30, 30);
  doc.text(`Pengeluaran: -${formatRupiah(summary.totalExpense)}`, 320, y + 50);

  y += 98;
  // Rincian Per Usaha
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text('Rincian Per Usaha', 40, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  for (const item of breakdown) {
    doc.setTextColor(15, 23, 42);
    doc.text(
      `${BUSINESS_LABELS[item.id]} (${item.transactionCount} transaksi)`,
      48,
      y,
    );
    doc.setFont('helvetica', 'bold');
    doc.text(formatRupiah(item.netProfit), 545, y, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    y += 18;
  }

  y += 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(`Daftar Transaksi (${input.transactions.length})`, 40, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  for (const tx of input.transactions.slice(0, 40)) {
    if (y > 780) {
      doc.addPage();
      y = 48;
    }
    const lineLeft = `${formatShortDate(tx.timestamp)} ${formatTimeHHMM(tx.timestamp)} — ${tx.title}`;
    const lineRight =
      tx.type === 'transfer_asset'
        ? formatRupiah(tx.amount)
        : tx.netProfitImpact >= 0
          ? `+${formatRupiah(tx.netProfitImpact)}`
          : formatRupiah(tx.netProfitImpact);

    doc.setTextColor(15, 23, 42);
    doc.text(lineLeft.slice(0, 72), 44, y);
    doc.text(lineRight, 545, y, { align: 'right' });
    y += 15;
  }

  const safeSlug = input.periodLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const fileName = `wacel-laporan-${safeSlug || 'usaha'}.pdf`;

  doc.save(fileName);
  return fileName;
}
