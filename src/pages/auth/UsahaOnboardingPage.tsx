import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Loader2,
  LogOut,
  Store,
  Users,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { useToast } from '@/lib/useToast';

type OnboardingMode = 'buat' | 'gabung';

export function UsahaOnboardingPage() {
  const navigate = useNavigate();
  const { session, createBusiness, joinBusiness, signOut } = useAuth();
  const { toastMessage, showToast } = useToast();

  const [mode, setMode] = useState<OnboardingMode>('buat');
  const [businessName, setBusinessName] = useState('');
  const [address, setAddress] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // State setelah berhasil membuat usaha baru (tampilkan Kode Gabung 6 karakter)
  const [createdInfo, setCreatedInfo] = useState<{
    businessName: string;
    joinCode: string;
  } | null>(null);
  const [holdForCodeScreen, setHoldForCodeScreen] = useState(false);
  const [copied, setCopied] = useState(false);

  if (session?.businessId && !createdInfo && !holdForCodeScreen) {
    return <Navigate to="/" replace />;
  }

  const handleCreateSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorText(null);

    const cleanName = businessName.trim();
    if (!cleanName) {
      setErrorText('Masukkan nama usaha Anda terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    setHoldForCodeScreen(true);
    try {
      const updated = await createBusiness({
        name: cleanName,
        address: address.trim(),
      });

      if (updated.joinCode) {
        setCreatedInfo({
          businessName: updated.businessName,
          joinCode: updated.joinCode,
        });
      } else {
        setHoldForCodeScreen(false);
        navigate('/', { replace: true });
      }
    } catch (err) {
      setHoldForCodeScreen(false);
      setErrorText(
        err instanceof Error ? err.message : 'Gagal membuat usaha baru.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorText(null);

    const normalized = joinCodeInput.trim().toUpperCase();
    if (normalized.length !== 6) {
      setErrorText('Kode gabung harus terdiri dari tepat 6 huruf/angka.');
      return;
    }

    setSubmitting(true);
    try {
      await joinBusiness(normalized);
      navigate('/', { replace: true });
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : 'Gagal bergabung ke usaha.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!createdInfo?.joinCode) return;
    try {
      await navigator.clipboard.writeText(createdInfo.joinCode);
      setCopied(true);
      showToast('Kode gabung berhasil disalin');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(`Kode gabung Anda: ${createdInfo.joinCode}`);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/masuk', { replace: true });
  };

  return (
    <div className="min-h-[100dvh] w-full bg-surface-container flex justify-center">
      <div className="w-full max-w-[430px] min-h-[100dvh] bg-surface flex flex-col justify-between px-page-margin py-gutter-xl sm:border-x sm:border-outline-variant/80 sm:shadow-[0_0_40px_rgba(15,23,42,0.06)]">
        <ToastNotice message={toastMessage} />

        <div className="flex flex-col gap-section my-auto py-gutter-md">
          {createdInfo ? (
            /* Tampilan Sukses Buat Usaha + Kode Gabung 6 Karakter */
            <div className="bg-surface-container-lowest rounded-lg p-gutter-xl shadow-card border border-outline-variant/60 flex flex-col items-center text-center gap-gutter-lg">
              <div className="w-16 h-16 rounded-full bg-income-container text-on-income-container flex items-center justify-center">
                <Check className="w-8 h-8" strokeWidth={2.5} aria-hidden="true" />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-on-surface">
                  Usaha Siap Dipakai!
                </h1>
                <p className="font-body text-body-md text-on-surface-variant">
                  <strong>{createdInfo.businessName}</strong> sudah dibuat dengan
                  3 aset awal (Cash, BRI, JOLONA) bersaldo Rp 0.
                </p>
              </div>

              <div className="w-full bg-primary-container/60 border border-primary/30 rounded-lg p-gutter-lg flex flex-col items-center gap-gutter-sm">
                <span className="font-label text-label-md text-on-primary-container">
                  Kode Gabung Keluarga
                </span>
                <p className="font-display text-display-lg tracking-[0.22em] text-primary select-all tabular-nums">
                  {createdInfo.joinCode}
                </p>
                <p className="font-body text-label-md text-on-surface-variant">
                  Bagikan 6 karakter ini ke anggota keluarga lain agar semua
                  catatan usaha tersinkron di HP masing-masing.
                </p>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="mt-gutter-xs min-h-[44px] px-gutter-lg rounded-md bg-surface-container-lowest text-primary border border-primary/30 hover:bg-primary-container font-label text-label-lg inline-flex items-center gap-gutter-xs"
                >
                  {copied ? (
                    <Check className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Copy className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                  )}
                  <span>{copied ? 'Kode Disalin' : 'Salin Kode Gabung'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => navigate('/', { replace: true })}
                className="w-full min-h-[52px] rounded-md bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg shadow-sm inline-flex items-center justify-center gap-gutter-sm"
              >
                <span>Mulai Pakai WACEL</span>
                <ArrowRight className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <>
              {/* Header Onboarding */}
              <header className="flex flex-col gap-gutter-xs">
                <p className="font-label text-label-md text-primary">
                  Halo, {session?.fullName || 'Pengguna'}
                </p>
                <h1 className="font-headline text-headline-lg text-on-surface">
                  Hubungkan ke Profil Usaha
                </h1>
                <p className="font-body text-body-md text-on-surface-variant">
                  Buat usaha baru untuk pertama kali, atau gabung ke usaha
                  keluarga yang sudah ada menggunakan Kode Gabung.
                </p>
              </header>

              {/* 2 Pilihan Mode */}
              <div className="grid grid-cols-2 gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => {
                    setMode('buat');
                    setErrorText(null);
                  }}
                  className={[
                    'rounded-lg p-gutter-md text-left flex flex-col gap-gutter-sm transition-colors duration-state-change',
                    mode === 'buat'
                      ? 'bg-primary-container/70 border-2 border-primary'
                      : 'bg-surface-container-lowest border border-outline-variant shadow-card',
                  ].join(' ')}
                >
                  <div
                    className={[
                      'w-10 h-10 rounded-md flex items-center justify-center',
                      mode === 'buat'
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-on-surface-variant',
                    ].join(' ')}
                  >
                    <Store className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-title text-title-md text-on-surface">
                      Buat Usaha Baru
                    </p>
                    <p className="font-label text-label-sm text-on-surface-variant mt-0.5">
                      Dapat kode gabung 6 karakter
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('gabung');
                    setErrorText(null);
                  }}
                  className={[
                    'rounded-lg p-gutter-md text-left flex flex-col gap-gutter-sm transition-colors duration-state-change',
                    mode === 'gabung'
                      ? 'bg-primary-container/70 border-2 border-primary'
                      : 'bg-surface-container-lowest border border-outline-variant shadow-card',
                  ].join(' ')}
                >
                  <div
                    className={[
                      'w-10 h-10 rounded-md flex items-center justify-center',
                      mode === 'gabung'
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-on-surface-variant',
                    ].join(' ')}
                  >
                    <Users className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-title text-title-md text-on-surface">
                      Gabung Usaha Keluarga
                    </p>
                    <p className="font-label text-label-sm text-on-surface-variant mt-0.5">
                      Masukkan kode dari pemilik
                    </p>
                  </div>
                </button>
              </div>

              {/* Form Card */}
              <div className="bg-surface-container-lowest rounded-lg p-gutter-xl shadow-card border border-outline-variant/60 flex flex-col gap-gutter-md">
                {errorText && (
                  <div className="bg-expense-container text-on-expense-container rounded-md p-gutter-md flex items-start gap-gutter-sm">
                    <AlertCircle
                      className="w-5 h-5 shrink-0 mt-0.5"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <p className="font-body text-body-md">{errorText}</p>
                  </div>
                )}

                {mode === 'buat' ? (
                  <form
                    onSubmit={handleCreateSubmit}
                    className="flex flex-col gap-gutter-md"
                  >
                    <div className="flex flex-col gap-gutter-xs">
                      <label
                        htmlFor="onboarding-business-name"
                        className="font-label text-label-md text-on-surface"
                      >
                        Nama Usaha <span className="text-expense">*</span>
                      </label>
                      <input
                        id="onboarding-business-name"
                        type="text"
                        required
                        value={businessName}
                        onChange={(event) => setBusinessName(event.target.value)}
                        placeholder="Contoh: Warung Berkah"
                        className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-primary"
                      />
                    </div>

                    <div className="flex flex-col gap-gutter-xs">
                      <label
                        htmlFor="onboarding-business-address"
                        className="font-label text-label-md text-on-surface"
                      >
                        Alamat Warung (Opsional)
                      </label>
                      <input
                        id="onboarding-business-address"
                        type="text"
                        value={address}
                        onChange={(event) => setAddress(event.target.value)}
                        placeholder="Contoh: Jl. Merdeka No. 10"
                        className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-primary"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full min-h-[52px] mt-gutter-xs rounded-md bg-primary text-on-primary hover:bg-on-primary-container disabled:opacity-50 font-label text-label-lg shadow-sm inline-flex items-center justify-center gap-gutter-sm"
                    >
                      {submitting && (
                        <Loader2
                          className="w-5 h-5 animate-spin"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {submitting ? 'Membuat Usaha…' : 'Buat Usaha Baru'}
                      </span>
                    </button>
                  </form>
                ) : (
                  <form
                    onSubmit={handleJoinSubmit}
                    className="flex flex-col gap-gutter-md"
                  >
                    <div className="flex flex-col gap-gutter-xs">
                      <label
                        htmlFor="onboarding-join-code"
                        className="font-label text-label-md text-on-surface"
                      >
                        Kode Gabung Usaha (6 Karakter){' '}
                        <span className="text-expense">*</span>
                      </label>
                      <input
                        id="onboarding-join-code"
                        type="text"
                        required
                        maxLength={6}
                        autoCapitalize="characters"
                        value={joinCodeInput}
                        onChange={(event) =>
                          setJoinCodeInput(
                            event.target.value
                              .toUpperCase()
                              .replace(/[^A-Z0-9]/g, '')
                              .slice(0, 6),
                          )
                        }
                        placeholder="ABC123"
                        className="w-full min-h-[56px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant font-headline text-headline-lg tracking-[0.25em] text-center uppercase text-on-surface placeholder:text-on-surface-variant/50 focus:border-primary focus:ring-primary tabular-nums"
                      />
                      <p className="font-label text-label-sm text-on-surface-variant">
                        Minta Kode Gabung 6 karakter dari anggota keluarga di
                        menu <strong>Lainnya → Anggota Keluarga</strong>.
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full min-h-[52px] mt-gutter-xs rounded-md bg-primary text-on-primary hover:bg-on-primary-container disabled:opacity-50 font-label text-label-lg shadow-sm inline-flex items-center justify-center gap-gutter-sm"
                    >
                      {submitting && (
                        <Loader2
                          className="w-5 h-5 animate-spin"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {submitting
                          ? 'Menghubungkan…'
                          : 'Gabung ke Usaha Keluarga'}
                      </span>
                    </button>
                  </form>
                )}
              </div>
            </>
          )}
        </div>

        {/* Keluar / Ganti Akun */}
        {!createdInfo && (
          <div className="flex items-center justify-between pt-gutter-md border-t border-outline-variant/70">
            <span className="font-label text-label-sm text-on-surface-variant truncate max-w-[230px]">
              {session?.email || 'Akun aktif'}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[44px] px-gutter-sm text-expense font-label text-label-md inline-flex items-center gap-gutter-xs hover:underline shrink-0"
            >
              <LogOut className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              <span>Ganti Akun</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
