import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Check,
  ChevronRight,
  Cloud,
  CloudOff,
  Copy,
  Download,
  HelpCircle,
  History,
  Info,
  Lock,
  LogOut,
  Moon,
  Package,
  RefreshCw,
  Store,
  Tags,
  Timer,
  Type,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { useAppSecurity } from '@/components/security/AppRuntimeProvider';
import { useSyncStatus } from '@/components/sync/SyncProvider';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { db } from '@/db';
import { formatShortDate, formatTimeHHMM } from '@/lib/format';
import { useToast } from '@/lib/useToast';
import {
  fetchFamilyMembers,
  getCachedFamilyMembers,
  getPendingSyncCount,
  type FamilyMember,
} from '@/services';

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
      {
        id: 'anggota-keluarga',
        label: 'Anggota Keluarga',
        to: '/lainnya/anggota-keluarga',
        icon: Users,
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
  const navigate = useNavigate();
  const { session, signOut } = useAuth();
  const { lockNow } = useAppSecurity();
  const {
    displayStatus,
    isOnline,
    isConfigured,
    pendingCount,
    lastSyncedAt,
    lastError,
    triggerSync,
  } = useSyncStatus();
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const { toastMessage, showToast } = useToast();

  const [members, setMembers] = useState<FamilyMember[]>(() =>
    getCachedFamilyMembers(),
  );
  const [copiedCode, setCopiedCode] = useState(false);
  const [logoutSheetOpen, setLogoutSheetOpen] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [signingOut, setSigningOut] = useState(false);

  const businessId = session?.businessId ?? settings?.businessId ?? null;
  const joinCode = session?.joinCode ?? settings?.businessJoinCode ?? null;
  const businessName =
    settings?.businessName || session?.businessName || 'Usaha Saya';

  useEffect(() => {
    if (!businessId) return;
    fetchFamilyMembers(businessId)
      .then((list) => setMembers(list))
      .catch(() => {
        // Gunakan cache lokal jika offline
      });
  }, [businessId]);

  const handleCopyJoinCode = async () => {
    if (!joinCode) return;
    try {
      await navigator.clipboard.writeText(joinCode);
      setCopiedCode(true);
      showToast('Kode gabung disalin');
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      showToast(`Kode gabung: ${joinCode}`);
    }
  };

  const handleOpenLogoutSheet = async () => {
    const count = await getPendingSyncCount();
    setPendingSyncCount(count);
    setLogoutSheetOpen(true);
  };

  const handleConfirmSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      setLogoutSheetOpen(false);
      navigate('/masuk', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const handleManualSync = async () => {
    const result = await triggerSync();
    if (result.ok) {
      if (result.pushed > 0 || result.pulled > 0) {
        showToast(
          `Sinkronisasi selesai (${result.pushed} dikirim, ${result.pulled} diterima)`,
        );
      } else {
        showToast('Semua data sudah tersinkron');
      }
    } else if (result.skippedReason === 'offline') {
      showToast('Perangkat sedang offline. Data aman di HP.');
    } else if (result.error) {
      showToast(result.error);
    }
  };

  const syncStatusLabel =
    displayStatus === 'syncing'
      ? 'Menyinkronkan...'
      : displayStatus === 'offline'
        ? pendingCount > 0
          ? `Offline • ${pendingCount} menunggu`
          : 'Offline'
        : displayStatus === 'error'
          ? 'Gagal sinkronisasi'
          : pendingCount > 0
            ? `${pendingCount} menunggu`
            : 'Tersinkron';

  const syncBadgeClass =
    displayStatus === 'syncing'
      ? 'bg-primary-container text-primary'
      : displayStatus === 'offline'
        ? 'bg-warning-container text-on-warning-container'
        : displayStatus === 'error'
          ? 'bg-expense-container text-on-expense-container'
          : pendingCount > 0
            ? 'bg-primary-container text-on-primary-container'
            : 'bg-income-container text-on-income-container';

  const lastSyncText = lastSyncedAt
    ? (() => {
        const d = new Date(lastSyncedAt);
        return Number.isNaN(d.getTime())
          ? 'Belum pernah'
          : `${formatShortDate(d)}, ${formatTimeHHMM(d.getTime())}`;
      })()
    : 'Belum pernah';

  return (
    <div className="flex flex-col gap-section">
      <ToastNotice message={toastMessage} />

      {/* Ringkasan Usaha, Kode Gabung & Anggota Keluarga */}
      {joinCode && (
        <section aria-label="Kode Gabung dan Anggota Keluarga">
          <div className="bg-surface-container-lowest rounded-lg p-gutter-lg shadow-card border border-outline-variant/60 flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-md">
              <div className="min-w-0">
                <p className="font-label text-label-sm text-on-surface-variant">
                  Profil Usaha Bersama
                </p>
                <p className="font-title text-title-lg text-on-surface truncate">
                  {businessName}
                </p>
              </div>
              <Link
                to="/lainnya/anggota-keluarga"
                className="min-h-[36px] px-gutter-sm rounded-full bg-primary-container text-primary font-label text-label-sm inline-flex items-center gap-1 shrink-0"
              >
                <Users className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                <span>{Math.max(1, members.length)} Anggota</span>
              </Link>
            </div>

            <div className="bg-surface-container-low rounded-md px-gutter-md py-gutter-sm border border-outline-variant/70 flex items-center justify-between gap-gutter-md">
              <div>
                <p className="font-label text-label-sm text-on-surface-variant">
                  Kode Gabung Usaha
                </p>
                <p className="font-headline text-headline-md tracking-[0.2em] text-primary tabular-nums select-all">
                  {joinCode}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyJoinCode}
                className="min-h-[44px] px-gutter-md rounded-md bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary transition-colors duration-state-change font-label text-label-md inline-flex items-center gap-gutter-xs shrink-0"
              >
                {copiedCode ? (
                  <Check className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                )}
                <span>{copiedCode ? 'Disalin' : 'Salin'}</span>
              </button>
            </div>
          </div>
        </section>
      )}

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
            {group.id === 'data' && (
              <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-md">
                  <div className="flex items-center gap-gutter-md min-w-0">
                    {displayStatus === 'offline' ? (
                      <CloudOff
                        className="w-5 h-5 text-on-warning-container shrink-0"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    ) : (
                      <Cloud
                        className="w-5 h-5 text-primary shrink-0"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-on-surface">
                        Status Sinkronisasi
                      </p>
                      <p className="font-label text-label-sm text-on-surface-variant tabular-nums">
                        Terakhir: {lastSyncText}
                      </p>
                    </div>
                  </div>
                  <span
                    className={[
                      'px-gutter-sm py-1 rounded-full font-label text-label-sm shrink-0 tabular-nums',
                      syncBadgeClass,
                    ].join(' ')}
                  >
                    {syncStatusLabel}
                  </span>
                </div>

                {lastError && (
                  <p className="font-label text-label-sm text-expense">
                    {lastError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={!isOnline || displayStatus === 'syncing' || !isConfigured}
                  onClick={handleManualSync}
                  className="w-full min-h-[44px] rounded-md bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary disabled:opacity-50 transition-colors duration-state-change font-label text-label-md inline-flex items-center justify-center gap-gutter-xs"
                >
                  <RefreshCw
                    className={[
                      'w-4 h-4',
                      displayStatus === 'syncing' ? 'animate-spin' : '',
                    ].join(' ')}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>
                    {displayStatus === 'syncing'
                      ? 'Menyinkronkan…'
                      : 'Sinkronkan Sekarang'}
                  </span>
                </button>
              </div>
            )}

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
          onClick={handleOpenLogoutSheet}
          className="w-full min-h-[56px] bg-surface-container-lowest rounded-lg px-gutter-lg py-gutter-md shadow-card border border-outline-variant/60 hover:bg-expense-container/40 active:scale-[0.99] transition-colors duration-state-change flex items-center justify-center gap-gutter-sm text-expense"
        >
          <LogOut className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          <span className="font-title text-title-md">Keluar</span>
        </button>
      </section>

      {/* Bottom Sheet Konfirmasi Keluar / Ganti Akun */}
      <BottomSheet
        open={logoutSheetOpen}
        onClose={() => setLogoutSheetOpen(false)}
        title="Keluar atau Ganti Akun?"
        subtitle={
          session?.email
            ? `${settings?.ownerName || session.fullName} • ${session.email}`
            : 'Pilih tindakan keamanan atau keluar akun'
        }
        subtitleClassName="text-on-surface-variant font-body text-body-md"
      >
        {pendingSyncCount > 0 && (
          <div className="bg-warning-container text-on-warning-container rounded-md p-gutter-md flex items-start gap-gutter-sm">
            <AlertTriangle
              className="w-5 h-5 shrink-0 mt-0.5"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div className="flex flex-col gap-1">
              <p className="font-title text-title-md">
                Masih ada {pendingSyncCount} perubahan offline belum tersinkron
              </p>
              <p className="font-body text-body-md">
                Jika Anda keluar sekarang sebelum tersambung internet, catatan
                offline di perangkat ini dapat terhapus. Pastikan sudah
                tersinkron atau buat cadangan JSON terlebih dahulu.
              </p>
            </div>
          </div>
        )}

        <p className="font-body text-body-md text-on-surface-variant">
          Keluar akan mengembalikan Anda ke halaman masuk sehingga Anda bisa
          berpindah ke akun anggota keluarga lain.
        </p>

        <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            disabled={signingOut}
            onClick={handleConfirmSignOut}
            className="w-full min-h-[52px] rounded-md bg-expense text-on-expense hover:opacity-95 disabled:opacity-50 font-label text-label-lg shadow-sm"
          >
            {signingOut ? 'Sedang Keluar…' : 'Ya, Keluar dari Akun'}
          </button>

          <button
            type="button"
            onClick={() => {
              setLogoutSheetOpen(false);
              lockNow();
            }}
            className="w-full min-h-[48px] rounded-md bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary transition-colors duration-state-change font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs"
          >
            <Lock className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            <span>Kunci Layar Saja (PIN)</span>
          </button>

          <button
            type="button"
            onClick={() => setLogoutSheetOpen(false)}
            className="w-full min-h-[48px] rounded-md bg-surface-container text-on-surface hover:bg-surface-container-high font-label text-label-lg"
          >
            Batal
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
