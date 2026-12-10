import { ChevronDown } from 'lucide-react';
import { SubPageLayout } from '@/components/layout/SubPageLayout';

const FAQ_ITEMS = [
  {
    id: 'faq-1',
    question: 'Cara catat penjualan sembako',
    answer:
      'Buka tab Etalase, tekan tombol (-) pada barang yang laku untuk stok keluar, lalu tekan tombol biru di bawah untuk pilih aset (Cash/BRI) dan simpan.',
    defaultOpen: true,
  },
  {
    id: 'faq-2',
    question: 'Cara catat transaksi BRILink',
    answer:
      'Buka tab Aset, tekan "+ Transaksi" di kartu BRI, pilih jenis layanan (Transfer, Tarik Tunai, atau Setor Tunai), lalu isi nominal dan biaya admin. Saldo BRI dan Cash otomatis menyesuaikan.',
    defaultOpen: false,
  },
  {
    id: 'faq-3',
    question: 'Cara pindah saldo ke JOLONA',
    answer:
      'Buka tab Aset, tekan tombol "Pindahkan Saldo", pilih Dari Aset (misalnya BRI atau Cash) dan Ke Aset (JOLONA), masukkan nominal, lalu simpan.',
    defaultOpen: false,
  },
  {
    id: 'faq-4',
    question: 'Cara catat kasbon',
    answer:
      'Buka menu Lainnya lalu pilih Hutang dan Piutang. Tekan "+ Catat" untuk mencatat kasbon baru, atau tekan "Catat Bayar" saat pelanggan mencicil.',
    defaultOpen: false,
  },
] as const;

export function CaraPakaiTentangPage() {
  return (
    <SubPageLayout
      title="Cara Pakai & Tentang"
      mainClassName="pt-gutter-lg gap-section"
    >
      {/* Accordion FAQ List */}
      <section
        aria-label="Panduan Penggunaan"
        className="flex flex-col gap-gutter-sm"
      >
        <h2 className="font-label text-label-md text-on-surface-variant px-gutter-xs">
          Panduan Singkat
        </h2>

        <div className="bg-surface-container-lowest rounded-lg shadow-card border border-outline-variant/60 divide-y divide-outline-variant overflow-hidden">
          {FAQ_ITEMS.map((faq) => (
            <details key={faq.id} open={faq.defaultOpen} className="group">
              <summary className="px-gutter-lg py-gutter-md min-h-[56px] flex items-center justify-between gap-gutter-md cursor-pointer list-none hover:bg-surface-container-low">
                <span className="font-title text-title-md text-on-surface">
                  {faq.question}
                </span>
                <ChevronDown
                  className="w-5 h-5 text-on-surface-variant shrink-0 transition-transform group-open:rotate-180"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </summary>
              <div className="px-gutter-lg pb-gutter-md">
                <p className="font-body text-body-md text-on-surface-variant">
                  {faq.answer}
                </p>
              </div>
            </details>
          ))}
        </div>
      </section>

      {/* Tentang WACEL Footer Card */}
      <section aria-label="Tentang WACEL">
        <div className="bg-surface-container-lowest rounded-lg p-gutter-xl shadow-card border border-outline-variant/60 flex items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-md bg-primary text-on-primary flex items-center justify-center font-headline text-headline-md shrink-0 select-none">
            W
          </div>
          <div className="min-w-0">
            <p className="font-title text-title-lg text-on-surface">
              Tentang WACEL
            </p>
            <p className="font-body text-body-md text-on-surface-variant tabular-nums">
              WACEL PWA v1.0 (Offline-First)
            </p>
          </div>
        </div>
      </section>
    </SubPageLayout>
  );
}
