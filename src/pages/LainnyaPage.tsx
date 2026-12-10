import { Link } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  ChevronRight,
  Download,
  HelpCircle,
  History,
  Info,
  Lock,
  LogOut,
  Moon,
  Package,
  Store,
  Tags,
  Timer,
  Type,
  User,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { useToast } from '@/lib/useToast';

interface MenuItem {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
}

interface MenuGroup {
  id: string;
  title: string;
  items: MenuItem[];
}

const LAINNYA_MENU_GROUPS: readonly MenuGroup[] = [
  {
    id: 'profil',
    title: 'Profil',
    items: [
      {
        id: 'profil-saya',
        label: 'Profil Saya',
        to: '/lainnya/profil-saya',
        icon: User,
      },
      {
        id: 'profil-usaha',
        label: 'Profil Usaha',
        to: '/lainnya/profil-usaha',
        icon: Store,
      },
    ],
  },
  {
    id: 'usaha-saya',
    title: 'Usaha Saya',
    items: [
      {
        id: 'kelola-produk',
        label: 'Kelola Produk',
        to: '/lainnya/kelola-produk',
        icon: Package,
      },
      {
        id: 'kelola-kategori-produk',
        label: 'Kelola Kategori Produk',
        to: '/lainnya/kelola-kategori-produk',
        icon: Tags,
      },
      {
        id: 'hutang-dan-piutang',
        label: 'Hutang dan Piutang',
        to: '/lainnya/hutang-dan-piutang',
        icon: BookOpen,
      },
      {
        id: 'kelola-aset',
        label: 'Kelola Aset',
        to: '/lainnya/kelola-aset',
        icon: Wallet,
      },
      {
        id: 'laporan',
        label: 'Laporan',
        to: '/lainnya/laporan',
        icon: BarChart3,
      },
    ],
  },
  {
    id: 'data',
    title: 'Data',
    items: [
      {
        id: 'ekspor-cadangan-data',
        label: 'Ekspor & Cadangan Data',
        to: '/lainnya/ekspor-dan-cadangan-data',
        icon: Download,
      },
      {
        id: 'riwayat-lengkap',
        label: 'Riwayat Lengkap',
        to: '/lainnya/riwayat-lengkap',
        icon: History,
      },
    ],
  },
  {
    id: 'keamanan',
    title: 'Keamanan',
    items: [
      {
        id: 'ganti-pin',
        label: 'Ganti Kata Sandi / PIN',
        to: '/lainnya/ganti-kata-sandi-pin',
        icon: Lock,
      },
      {
        id: 'keluar-otomatis',
        label: 'Keluar Otomatis',
        to: '/lainnya/keluar-otomatis',
        icon: Timer,
      },
    ],
  },
  {
    id: 'tampilan',
    title: 'Tampilan',
    items: [
      {
        id: 'ukuran-teks',
        label: 'Ukuran Teks',
        to: '/lainnya/ukuran-teks',
        icon: Type,
      },
      {
        id: 'mode-gelap',
        label: 'Mode Gelap',
        to: '/lainnya/ukuran-teks',
        icon: Moon,
      },
    ],
  },
  {
    id: 'bantuan',
    title: 'Bantuan',
    items: [
      {
        id: 'cara-pakai',
        label: 'Cara Pakai',
        to: '/lainnya/cara-pakai-dan-tentang',
        icon: HelpCircle,
      },
      {
        id: 'tentang-wacel',
        label: 'Tentang WACEL',
        to: '/lainnya/cara-pakai-dan-tentang',
        icon: Info,
      },
    ],
  },
];

export function LainnyaPage() {
  const { toastMessage, showToast } = useToast();

  return (
    <div className="flex flex-col gap-section">
      <ToastNotice message={toastMessage} />

      {LAINNYA_MENU_GROUPS.map((group) => (
        <section
          key={group.id}
          aria-label={group.title}
          className="flex flex-col gap-gutter-sm"
        >
          <h2 className="font-label text-label-md text-on-surface-variant px-gutter-xs">
            {group.title}
          </h2>
          <div className="bg-surface-container-lowest rounded-lg shadow-card border border-outline-variant/60 overflow-hidden">
            <ul className="divide-y divide-outline-variant">
              {group.items.map(({ id, label, to, icon: Icon }) => (
                <li key={id}>
                  <Link
                    to={to}
                    className="w-full px-gutter-lg py-gutter-md min-h-[56px] flex items-center justify-between gap-gutter-md hover:bg-surface-container-low active:bg-surface-container transition-colors duration-state-change"
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      <Icon
                        className="w-5 h-5 text-primary shrink-0"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span className="font-title text-title-md text-on-surface truncate">
                        {label}
                      </span>
                    </div>
                    <ChevronRight
                      className="w-5 h-5 text-on-surface-variant shrink-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}

      {/* Separate Red Logout Button */}
      <section aria-label="Keluar Aplikasi">
        <button
          type="button"
          onClick={() => showToast('Kunci layar / keluar dari sesi (simulasi)')}
          className="w-full min-h-[56px] bg-surface-container-lowest rounded-lg px-gutter-lg py-gutter-md shadow-card border border-outline-variant/60 hover:bg-expense-container/40 active:scale-[0.99] transition-colors duration-state-change flex items-center justify-center gap-gutter-sm text-expense"
        >
          <LogOut className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          <span className="font-title text-title-md">Keluar</span>
        </button>
      </section>
    </div>
  );
}
