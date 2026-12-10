import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  clearCachedAuthSession,
  createBusinessForCurrentUser,
  getCachedAuthSession,
  joinBusinessWithCode,
  refreshAuthSessionFromServer,
  signInWithEmail,
  signOutAccount,
  signUpWithEmail,
  type CachedAuthSession,
  type SignUpResult,
} from '@/services/authService';

interface AuthContextValue {
  session: CachedAuthSession | null;
  isHydrating: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<CachedAuthSession>;
  signUp: (input: {
    email: string;
    password: string;
    fullName?: string;
  }) => Promise<SignUpResult>;
  createBusiness: (input: {
    name: string;
    address?: string;
    openHours?: string;
  }) => Promise<CachedAuthSession>;
  joinBusiness: (joinCode: string) => Promise<CachedAuthSession>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<CachedAuthSession | null>;
  syncLocalSessionPatch: (patch: Partial<CachedAuthSession>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Baca cache lokal secara sinkron agar pengguna yang sudah login tetap masuk saat offline
  const [session, setSession] = useState<CachedAuthSession | null>(() =>
    getCachedAuthSession(),
  );
  const [isHydrating, setIsHydrating] = useState<boolean>(
    () => isSupabaseConfigured && getCachedAuthSession() === null,
  );

  const refreshSession = useCallback(async () => {
    const refreshed = await refreshAuthSessionFromServer();
    setSession(refreshed);
    return refreshed;
  }, []);

  useEffect(() => {
    let active = true;

    async function boot() {
      if (!isSupabaseConfigured) {
        if (active) setIsHydrating(false);
        return;
      }

      try {
        const refreshed = await refreshAuthSessionFromServer();
        if (active) {
          setSession(refreshed);
        }
      } finally {
        if (active) {
          setIsHydrating(false);
        }
      }
    }

    boot();

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (!active) return;

      if (event === 'SIGNED_OUT') {
        clearCachedAuthSession();
        setSession(null);
        return;
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        refreshAuthSessionFromServer()
          .then((updated) => {
            if (active && updated) {
              setSession(updated);
            }
          })
          .catch(() => {
            // Abaikan error jaringan agar sesi offline tetap aman
          });
      }
    });

    const handleOnline = () => {
      refreshAuthSessionFromServer()
        .then((updated) => {
          if (active && updated) {
            setSession(updated);
          }
        })
        .catch(() => {
          // Abaikan
        });
    };

    window.addEventListener('online', handleOnline);

    return () => {
      active = false;
      listener.subscription.unsubscribe();
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const next = await signInWithEmail(email, password);
    setSession(next);
    return next;
  }, []);

  const signUp = useCallback(
    async (input: { email: string; password: string; fullName?: string }) => {
      const result = await signUpWithEmail(input);
      if (result.session) {
        setSession(result.session);
      }
      return result;
    },
    [],
  );

  const createBusiness = useCallback(
    async (input: { name: string; address?: string; openHours?: string }) => {
      const updated = await createBusinessForCurrentUser(input);
      setSession(updated);
      return updated;
    },
    [],
  );

  const joinBusiness = useCallback(async (joinCode: string) => {
    const updated = await joinBusinessWithCode(joinCode);
    setSession(updated);
    return updated;
  }, []);

  const signOut = useCallback(async () => {
    await signOutAccount();
    setSession(null);
  }, []);

  const syncLocalSessionPatch = useCallback(
    (patch: Partial<CachedAuthSession>) => {
      setSession((prev) => (prev ? { ...prev, ...patch } : prev));
    },
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isHydrating,
      isConfigured: isSupabaseConfigured,
      signIn,
      signUp,
      createBusiness,
      joinBusiness,
      signOut,
      refreshSession,
      syncLocalSessionPatch,
    }),
    [
      session,
      isHydrating,
      signIn,
      signUp,
      createBusiness,
      joinBusiness,
      signOut,
      refreshSession,
      syncLocalSessionPatch,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return ctx;
}
