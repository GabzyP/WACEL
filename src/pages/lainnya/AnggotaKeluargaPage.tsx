import { useCallback, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Copy, RefreshCw, Shield, Users } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { SubPageLayout } from '@/components/layout/SubPageLayout';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { db } from '@/db';
import { getAvatarInitial } from '@/lib/format';
import { useToast } from '@/lib/useToast';
import {
  fetchFamilyMembers,
  getCachedFamilyMembers,
  type FamilyMember,
} from '@/services';

export function AnggotaKeluargaPage() {
  const { session } = useAuth();
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const { toastMessage, showToast } = useToast();

  const businessId = session?.businessId ?? settings?.businessId ?? null;
  const joinCode = session?.joinCode ?? settings?.businessJoinCode ?? null;
  const businessName =
    settings?.businessName || session?.businessName || 'Usaha Saya';

  const [members, setMembers] = useState<FamilyMember[]>(() =>
    getCachedFamilyMembers(),
  );
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadMembers = useCallback(async () => {
    if (!businessId) return;
    setLoading(true);
    try {
      const list = await fetchFamilyMembers(businessId);
      setMembers(list);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const handleCopyCode = async () => {
    if (!joinCode) return;
    try {
      await navigator.clipboard.writeText(joinCode);
      setCopied(true);
      showToast('Kode gabung disalin ke papan klip');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(`Kode gabung usaha: ${joinCode}`);
    }
  };

  // Fallback tampilkan diri sendiri jika belum sempat mengambil dari server (misal sedang offline)
  const displayMembers: FamilyMember[] =
    members.length > 0
      ? members
      : session
        ? [
            {
              id: session.userId,
              fullName: settings?.ownerName || session.fullName || 'Pengguna',
              phone: settings?.phone || session.phone || '',
              avatarUrl: settings?.avatarUrl || session.avatarUrl,
              role: session.role,
            },
          ]
        : [];

  return (
    <SubPageLayout
      title="Anggota Keluarga"
      rightAction={
        <button
          type="button"
          onClick={loadMembers}
          disabled={loading}
          aria-label="Muat ulang anggota keluarga"
          className="w-11 h-11 rounded-full bg-surface-container text-primary hover:bg-primary-container active:scale-95 transition-transform duration-state-change inline-flex items-center justify-center disabled:opacity-50"
        >
          <RefreshCw
            className={['w-5 h-5', loading ? 'animate-spin' : ''].join(' ')}
            strokeWidth={2}
            aria-hidden="true"
          />
        </button>
      }
    >
      <ToastNotice message={toastMessage} />

      {/* Kode Gabung Usaha Card */}
      <section aria-label="Kode Gabung Usaha">
        <div className="bg-primary text-on-primary rounded-lg p-gutter-xl shadow-hero-primary flex flex-col gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-md">
            <div>
              <p className="font-label text-label-md text-primary-container">
                Kode Gabung Usaha
              </p>
              <p className="font-title text-title-md text-on-primary mt-0.5">
                {businessName}
              </p>
            </div>
            <div className="w-10 h-10 rounded-md bg-on-primary/15 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
            </div>
          </div>

          <div className="bg-on-primary/10 rounded-md px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
            <span className="font-display text-headline-lg tracking-[0.22em] tabular-nums select-all">
              {joinCode || '------'}
            </span>
            <button
              type="button"
              disabled={!joinCode}
              onClick={handleCopyCode}
              className="min-h-[44px] px-gutter-md rounded-md bg-surface-container-lowest text-primary hover:bg-primary-container disabled:opacity-50 font-label text-label-md inline-flex items-center gap-gutter-xs shrink-0"
            >
              {copied ? (
                <Check className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              )}
              <span>{copied ? 'Disalin' : 'Salin'}</span>
            </button>
          </div>

          <p className="font-body text-label-md text-primary-container">
            Bagikan kode ini ke anggota keluarga lain agar bisa bergabung ke
            profil usaha yang sama saat masuk di HP mereka.
          </p>
        </div>
      </section>

      {/* Daftar Anggota Keluarga */}
      <section
        aria-label="Daftar Anggota Tergabung"
        className="flex flex-col gap-gutter-sm"
      >
        <div className="flex items-center justify-between px-gutter-xs">
          <h2 className="font-label text-label-md text-on-surface-variant">
            Anggota Tergabung ({displayMembers.length})
          </h2>
        </div>

        <div className="bg-surface-container-lowest rounded-lg shadow-card border border-outline-variant/60 overflow-hidden">
          {displayMembers.length === 0 ? (
            <div className="p-gutter-xl text-center flex flex-col items-center gap-gutter-xs">
              <p className="font-title text-title-md text-on-surface">
                Belum terhubung ke usaha cloud
              </p>
              <p className="font-body text-body-md text-on-surface-variant">
                Masuk dengan akun keluarga untuk melihat semua anggota yang
                tergabung.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {displayMembers.map((member) => {
                const isMe = member.id === session?.userId;
                const isOwner = member.role === 'owner';

                return (
                  <li
                    key={member.id}
                    className="px-gutter-lg py-gutter-md min-h-[68px] flex items-center justify-between gap-gutter-md"
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      {member.avatarUrl ? (
                        <img
                          src={member.avatarUrl}
                          alt={member.fullName}
                          className="w-11 h-11 rounded-full object-cover border border-outline-variant/60 shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-primary-container text-primary flex items-center justify-center font-headline text-headline-md shrink-0 select-none">
                          {getAvatarInitial(member.fullName)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-title text-title-md text-on-surface truncate">
                          {member.fullName}
                          {isMe && (
                            <span className="font-label text-label-sm text-primary ml-1.5">
                              (Saya)
                            </span>
                          )}
                        </p>
                        <p className="font-body text-body-md text-on-surface-variant truncate tabular-nums">
                          {member.phone || 'Nomor HP belum diisi'}
                        </p>
                      </div>
                    </div>

                    <span
                      className={[
                        'inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full font-label text-label-sm shrink-0',
                        isOwner
                          ? 'bg-primary-container text-primary'
                          : 'bg-surface-container text-on-surface-variant',
                      ].join(' ')}
                    >
                      {isOwner && (
                        <Shield className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                      )}
                      <span>{isOwner ? 'Pemilik' : 'Anggota'}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </SubPageLayout>
  );
}
