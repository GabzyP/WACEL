import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Lock } from 'lucide-react';
import { db } from '@/db';
import { verifyPin } from '@/services';

interface AppSecurityContextValue {
  isLocked: boolean;
  lockNow: () => void;
}

const AppSecurityContext = createContext<AppSecurityContextValue>({
  isLocked: false,
  lockNow: () => {},
});

export function useAppSecurity() {
  return useContext(AppSecurityContext);
}

export function AppRuntimeProvider({ children }: { children: ReactNode }) {
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const [isLocked, setIsLocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const lockNow = useCallback(() => {
    setPinInput('');
    setPinError(null);
    setIsLocked(true);
  }, []);

  // Sinkronisasi global Mode Gelap & Ukuran Teks ke elemen <html>
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('dark', Boolean(settings?.darkMode));
    html.classList.toggle('text-size-large', settings?.textSize === 'besar');
  }, [settings?.darkMode, settings?.textSize]);

  // Timer Keluar Otomatis (Auto-Lock)
  useEffect(() => {
    const minutes = settings?.autoLockMinutes ?? null;
    if (!minutes || isLocked) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    const durationMs = minutes * 60 * 1000;

    const resetTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        lockNow();
      }, durationMs);
    };

    const events = ['pointerdown', 'keydown', 'touchstart', 'scroll'] as const;
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [settings?.autoLockMinutes, isLocked, lockNow]);

  const handleUnlock = async (event: FormEvent) => {
    event.preventDefault();
    if (pinInput.length < 6) {
      setPinError('Masukkan 6 angka PIN Anda.');
      return;
    }

    const ok = await verifyPin(pinInput);
    if (!ok) {
      setPinError('PIN salah. Silakan coba lagi.');
      setPinInput('');
      return;
    }

    setPinError(null);
    setPinInput('');
    setIsLocked(false);
  };

  return (
    <AppSecurityContext.Provider value={{ isLocked, lockNow }}>
      {children}

      {isLocked && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kunci Layar WACEL"
          className="fixed inset-0 z-50 bg-surface flex items-center justify-center p-page-margin"
        >
          <form
            onSubmit={handleUnlock}
            className="w-full max-w-[398px] bg-surface-container-lowest rounded-lg p-gutter-xl shadow-card border border-outline-variant/60 flex flex-col items-center gap-gutter-lg"
          >
            <div className="w-14 h-14 rounded-full bg-primary-container text-primary flex items-center justify-center">
              <Lock className="w-7 h-7" strokeWidth={2} aria-hidden="true" />
            </div>

            <div className="text-center flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-md text-on-surface">
                WACEL Terkunci
              </h1>
              <p className="font-body text-body-md text-on-surface-variant">
                Masukkan 6 angka PIN untuk membuka catatan usaha Anda.
              </p>
            </div>

            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              value={pinInput}
              onChange={(event) => {
                setPinInput(event.target.value.replace(/\D/g, '').slice(0, 6));
                if (pinError) setPinError(null);
              }}
              placeholder="••••••"
              aria-label="Masukkan 6 angka PIN"
              className="w-full min-h-[52px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-headline-md tracking-widest text-center tabular-nums text-on-surface focus:border-primary focus:ring-primary"
            />

            {pinError && (
              <p className="font-label text-label-md text-expense text-center">
                {pinError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[52px] rounded-md bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg shadow-sm"
            >
              Buka WACEL
            </button>
          </form>
        </div>
      )}
    </AppSecurityContext.Provider>
  );
}
