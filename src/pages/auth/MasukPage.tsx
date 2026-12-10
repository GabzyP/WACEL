import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';

export function MasukPage() {
  const navigate = useNavigate();
  const { signIn, isConfigured } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorText(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorText('Masukkan alamat email Anda.');
      return;
    }
    if (password.length < 6) {
      setErrorText('Kata sandi minimal terdiri dari 6 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      const session = await signIn(cleanEmail, password);
      if (session.businessId) {
        navigate('/', { replace: true });
      } else {
        navigate('/usaha', { replace: true });
      }
    } catch (err) {
      setErrorText(
        err instanceof Error
          ? err.message
          : 'Gagal masuk ke akun. Silakan coba lagi.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-surface-container flex justify-center">
      <div className="w-full max-w-[430px] min-h-[100dvh] bg-surface flex flex-col justify-between px-page-margin py-gutter-xl sm:border-x sm:border-outline-variant/80 sm:shadow-[0_0_40px_rgba(15,23,42,0.06)]">
        <div className="flex flex-col gap-section my-auto py-gutter-lg">
          {/* Brand Header */}
          <header className="flex flex-col items-center text-center gap-gutter-sm">
            <img
              src="/logo.png"
              alt="Logo WACEL"
              className="w-24 h-24 object-contain select-none"
            />
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-display text-headline-lg text-on-surface">
                WACEL
              </h1>
              <p className="font-body text-body-md text-on-surface-variant max-w-[300px]">
                Catat warung sembako, kue pesanan, pulsa, dan BRILink bersama
                keluarga.
              </p>
            </div>
          </header>

          {!isConfigured && (
            <div className="bg-warning-container text-on-warning-container rounded-md p-gutter-md flex items-start gap-gutter-sm">
              <AlertCircle
                className="w-5 h-5 shrink-0 mt-0.5"
                strokeWidth={2}
                aria-hidden="true"
              />
              <p className="font-label text-label-md">
                Konfigurasi Supabase belum diisi di file <code>.env</code>.
                Tambahkan <code>VITE_SUPABASE_URL</code> dan{' '}
                <code>VITE_SUPABASE_ANON_KEY</code> untuk mengaktifkan login
                akun keluarga.
              </p>
            </div>
          )}

          {/* Form Masuk */}
          <div className="bg-surface-container-lowest rounded-lg p-gutter-xl shadow-card border border-outline-variant/60 flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md text-on-surface">
                Masuk
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Gunakan email dan kata sandi akun Anda.
              </p>
            </div>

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

            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="auth-email"
                  className="font-label text-label-md text-on-surface"
                >
                  Email
                </label>
                <div className="relative">
                  <Mail
                    className="w-5 h-5 text-on-surface-variant absolute left-gutter-md top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="nama@email.com"
                    className="w-full min-h-[48px] pl-11 pr-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-primary"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="auth-password"
                  className="font-label text-label-md text-on-surface"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock
                    className="w-5 h-5 text-on-surface-variant absolute left-gutter-md top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full min-h-[48px] pl-11 pr-12 rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-primary"
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? 'Sembunyikan kata sandi'
                        : 'Tampilkan kata sandi'
                    }
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="w-11 h-11 absolute right-1 top-1/2 -translate-y-1/2 rounded-sm text-on-surface-variant hover:text-on-surface inline-flex items-center justify-center"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <Eye className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !isConfigured}
                className="w-full min-h-[52px] mt-gutter-xs rounded-md bg-primary text-on-primary hover:bg-on-primary-container disabled:opacity-50 active:scale-[0.99] transition-transform duration-state-change font-label text-label-lg shadow-sm inline-flex items-center justify-center gap-gutter-sm"
              >
                {submitting && (
                  <Loader2
                    className="w-5 h-5 animate-spin"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                )}
                <span>{submitting ? 'Sedang Masuk…' : 'Masuk ke WACEL'}</span>
              </button>

              <p className="text-center font-label text-label-sm text-on-surface-variant pt-gutter-xs">
                Akun anggota keluarga dibuat oleh admin.
              </p>
            </form>
          </div>
        </div>

        <p className="text-center font-label text-label-sm text-on-surface-variant pb-gutter-sm">
          Tetap bisa dipakai offline di HP setelah masuk.
        </p>
      </div>
    </div>
  );
}
