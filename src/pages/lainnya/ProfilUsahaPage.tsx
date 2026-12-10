import { useEffect, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  CakeSlice,
  Check,
  Copy,
  Landmark,
  ShoppingBasket,
  Smartphone,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { SubPageLayout } from '@/components/layout/SubPageLayout';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { db, type ActiveBusinessLines } from '@/db';
import { useToast } from '@/lib/useToast';
import { updateBusinessSettings } from '@/services';

interface BusinessLineItem {
  id: keyof ActiveBusinessLines;
  label: string;
  icon: LucideIcon;
}

const BUSINESS_LINES: readonly BusinessLineItem[] = [
  { id: 'sembako', label: 'Warung Sembako', icon: ShoppingBasket },
  { id: 'kue', label: 'Kue Pesanan', icon: CakeSlice },
  { id: 'pulsa', label: 'Penjualan Pulsa', icon: Smartphone },
  { id: 'brilink', label: 'Agen BRILink', icon: Landmark },
];

export function ProfilUsahaPage() {
  const { session, syncLocalSessionPatch } = useAuth();
  const settings = useLiveQuery(() => db.settings.get('app'), []);

  const [businessName, setBusinessName] = useState('Usaha Saya');
  const [address, setAddress] = useState('');
  const [openHours, setOpenHours] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [activeLines, setActiveLines] = useState<ActiveBusinessLines>({
    sembako: true,
    kue: true,
    pulsa: true,
    brilink: true,
  });
  const [initialized, setInitialized] = useState(false);
  const { toastMessage, showToast } = useToast();

  const joinCode = session?.joinCode ?? settings?.businessJoinCode ?? null;

  const handleCopyCode = async () => {
    if (!joinCode) return;
    try {
      await navigator.clipboard.writeText(joinCode);
      setCopiedCode(true);
      showToast('Kode gabung usaha disalin');
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      showToast(`Kode gabung usaha: ${joinCode}`);
    }
  };

  useEffect(() => {
    if (settings && !initialized) {
      setBusinessName(settings.businessName);
      setAddress(settings.businessAddress);
      setOpenHours(settings.openHours);
      setActiveLines(settings.activeBusinessLines);
      setInitialized(true);
    }
  }, [settings, initialized]);

  const handleToggleLine = (id: keyof ActiveBusinessLines) => {
    setActiveLines((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const cleanName = businessName.trim() || 'Usaha Saya';
    await updateBusinessSettings({
      businessName: cleanName,
      businessAddress: address,
      openHours,
      activeBusinessLines: activeLines,
    });
    syncLocalSessionPatch({ businessName: cleanName });
    showToast('Profil usaha berhasil disimpan');
  };

  return (
    <SubPageLayout title="Profil Usaha">
      <ToastNotice message={toastMessage} />

      {joinCode && (
        <section
          aria-label="Kode Gabung Usaha"
          className="bg-primary-container/60 border border-primary/30 rounded-lg px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md"
        >
          <div>
            <p className="font-label text-label-sm text-on-primary-container">
              Kode Gabung Keluarga
            </p>
            <p className="font-headline text-headline-md tracking-[0.2em] text-primary tabular-nums select-all">
              {joinCode}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="min-h-[44px] px-gutter-md rounded-md bg-surface-container-lowest text-primary border border-primary/30 hover:bg-primary hover:text-on-primary transition-colors duration-state-change font-label text-label-md inline-flex items-center gap-gutter-xs shrink-0"
          >
            {copiedCode ? (
              <Check className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            )}
            <span>{copiedCode ? 'Disalin' : 'Salin'}</span>
          </button>
        </section>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
        {/* Business Identity Card */}
        <section className="bg-surface-container-lowest rounded-lg p-gutter-xl shadow-card border border-outline-variant/60 flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="nama-usaha"
              className="font-label text-label-md text-on-surface"
            >
              Nama Usaha Utama
            </label>
            <input
              id="nama-usaha"
              type="text"
              value={businessName}
              onChange={(event) => setBusinessName(event.target.value)}
              placeholder="Contoh: Warung Berkah"
              className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface focus:border-primary focus:ring-primary"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="alamat-warung"
              className="font-label text-label-md text-on-surface"
            >
              Alamat Warung
            </label>
            <input
              id="alamat-warung"
              type="text"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Alamat warung atau toko Anda"
              className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-primary"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="jam-buka"
              className="font-label text-label-md text-on-surface"
            >
              Jam Buka
            </label>
            <input
              id="jam-buka"
              type="text"
              value={openHours}
              onChange={(event) => setOpenHours(event.target.value)}
              placeholder="Contoh: 06.00 - 21.00"
              className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg tabular-nums text-on-surface focus:border-primary focus:ring-primary"
            />
          </div>
        </section>

        {/* 4 Active Businesses Toggles */}
        <section
          aria-label="Usaha Aktif"
          className="flex flex-col gap-gutter-sm"
        >
          <h2 className="font-label text-label-md text-on-surface-variant px-gutter-xs">
            Usaha yang Dijalankan
          </h2>

          <div className="bg-surface-container-lowest rounded-lg shadow-card border border-outline-variant/60 overflow-hidden">
            <ul className="divide-y divide-outline-variant">
              {BUSINESS_LINES.map(({ id, label, icon: Icon }) => (
                <li
                  key={id}
                  className="px-gutter-lg py-gutter-md min-h-[56px] flex items-center justify-between gap-gutter-md"
                >
                  <label
                    htmlFor={`usaha-${id}`}
                    className="flex items-center gap-gutter-md flex-1 cursor-pointer"
                  >
                    <Icon
                      className="w-5 h-5 text-primary shrink-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span className="font-title text-title-md text-on-surface">
                      {label}
                    </span>
                  </label>
                  <input
                    id={`usaha-${id}`}
                    type="checkbox"
                    checked={Boolean(activeLines[id])}
                    onChange={() => handleToggleLine(id)}
                    aria-label={`Aktifkan ${label}`}
                    className="w-5 h-5 rounded text-primary border-outline-variant focus:ring-primary"
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>

        <button
          type="submit"
          className="w-full min-h-[52px] px-gutter-xl rounded-md bg-primary text-on-primary hover:bg-on-primary-container active:scale-[0.99] transition-transform duration-state-change ease-state-change font-label text-label-lg shadow-sm"
        >
          Simpan Perubahan
        </button>
      </form>
    </SubPageLayout>
  );
}
