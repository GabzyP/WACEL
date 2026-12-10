import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Camera } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { SubPageLayout } from '@/components/layout/SubPageLayout';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { db } from '@/db';
import { getAvatarInitial } from '@/lib/format';
import { useToast } from '@/lib/useToast';
import { updateProfileSettings } from '@/services';

export function ProfilSayaPage() {
  const { syncLocalSessionPatch } = useAuth();
  const settings = useLiveQuery(() => db.settings.get('app'), []);

  const [fullName, setFullName] = useState('Pengguna');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [initialized, setInitialized] = useState(false);
  const { toastMessage, showToast } = useToast();

  useEffect(() => {
    if (settings && !initialized) {
      setFullName(settings.ownerName);
      setPhone(settings.phone);
      setAvatarUrl(settings.avatarUrl);
      setInitialized(true);
    }
  }, [settings, initialized]);

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const cleanName = fullName.trim() || 'Pengguna';
    await updateProfileSettings({
      ownerName: cleanName,
      phone,
      avatarUrl,
    });
    syncLocalSessionPatch({
      fullName: cleanName,
      phone: phone.trim(),
      ...(avatarUrl !== undefined ? { avatarUrl } : {}),
    });
    showToast('Profil saya berhasil disimpan');
  };

  return (
    <SubPageLayout title="Profil Saya" mainClassName="pt-section gap-section">
      <ToastNotice message={toastMessage} />

      {/* Centered Circular Avatar with Camera Badge */}
      <section
        aria-label="Foto Profil"
        className="flex flex-col items-center gap-gutter-sm"
      >
        <div className="relative inline-block">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={fullName}
              className="w-24 h-24 rounded-full object-cover shadow-hero-primary border-2 border-primary"
            />
          ) : (
            <div className="w-24 h-24 rounded-full bg-primary text-on-primary flex items-center justify-center font-display text-display-lg shadow-hero-primary select-none">
              {getAvatarInitial(fullName)}
            </div>
          )}
          <label
            aria-label="Ubah foto profil"
            className="cursor-pointer absolute bottom-0 right-0 w-9 h-9 rounded-full bg-surface-container-lowest text-primary border border-outline-variant shadow-sm hover:bg-primary-container active:scale-95 transition-transform duration-state-change inline-flex items-center justify-center"
          >
            <Camera className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="sr-only"
            />
          </label>
        </div>
        <p className="font-label text-label-md text-on-surface-variant">
          Ketuk ikon kamera untuk ganti foto
        </p>
      </section>

      {/* Form Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-surface-container-lowest rounded-lg p-gutter-xl shadow-card border border-outline-variant/60 flex flex-col gap-gutter-lg"
      >
        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="nama-lengkap"
            className="font-label text-label-md text-on-surface"
          >
            Nama Lengkap
          </label>
          <input
            id="nama-lengkap"
            type="text"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="Masukkan nama Anda"
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface focus:border-primary focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="nomor-hp"
            className="font-label text-label-md text-on-surface"
          >
            Nomor HP
          </label>
          <input
            id="nomor-hp"
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="Contoh: 0812-3456-7890"
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg tabular-nums text-on-surface focus:border-primary focus:ring-primary"
          />
        </div>

        <button
          type="submit"
          className="w-full min-h-[52px] px-gutter-xl rounded-md bg-primary text-on-primary hover:bg-on-primary-container active:scale-[0.99] transition-transform duration-state-change ease-state-change font-label text-label-lg shadow-sm mt-gutter-xs"
        >
          Simpan Profil
        </button>
      </form>
    </SubPageLayout>
  );
}
