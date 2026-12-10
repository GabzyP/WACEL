import { db } from '@/db/db';
import {
  createDefaultAssets,
  createDefaultCategories,
  DEFAULT_BUSINESS_NAME,
  DEFAULT_USER_NAME,
} from '@/db/seed';
import type {
  ActiveBusinessLines,
  AssetId,
  AssetRecord,
  CategoryIconKey,
  CategoryRecord,
  DebtRecord,
  ProductRecord,
  TransactionRecord,
  UserRole,
} from '@/db/schema';
import { isSupabaseConfigured, requireSupabase, supabase } from '@/lib/supabase';

const SESSION_STORAGE_KEY = 'wacel_auth_session_v1';
const MEMBERS_CACHE_KEY = 'wacel_family_members_v1';

export interface CachedAuthSession {
  userId: string;
  email: string;
  fullName: string;
  phone: string;
  avatarUrl?: string;
  businessId: string | null;
  businessName: string;
  joinCode: string | null;
  role: UserRole;
}

export interface FamilyMember {
  id: string;
  fullName: string;
  phone: string;
  avatarUrl?: string;
  role: UserRole;
  updatedAt?: string;
}

export interface SignUpResult {
  session: CachedAuthSession | null;
  needsEmailConfirmation: boolean;
}

interface SupabaseBusinessRow {
  id: string;
  name: string;
  address: string;
  open_hours: string;
  join_code: string;
  active_lines: ActiveBusinessLines | null;
}

interface SupabaseProfileRow {
  id: string;
  business_id: string | null;
  full_name: string;
  phone: string;
  avatar_url: string | null;
  role: UserRole;
  updated_at?: string;
}

export function deriveGreetingName(fullName: string): string {
  const clean = fullName.trim() || DEFAULT_USER_NAME;
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]} ${parts[1]}`;
  }
  return clean;
}

export function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Email atau kata sandi salah. Silakan periksa kembali.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email belum diverifikasi. Silakan cek kotak masuk email Anda.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'Email ini sudah terdaftar. Silakan masuk dengan akun tersebut.';
  }
  if (lower.includes('password should be at least')) {
    return 'Kata sandi minimal 6 karakter.';
  }
  if (lower.includes('unable to validate email') || lower.includes('invalid email')) {
    return 'Format email tidak valid.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.';
  }
  if (lower.includes('kode gabung')) {
    return message;
  }
  return message || 'Terjadi kesalahan. Silakan coba lagi.';
}

// --- Local Session Cache (Offline-First) ---

export function getCachedAuthSession(): CachedAuthSession | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedAuthSession>;
    if (!parsed || typeof parsed.userId !== 'string' || !parsed.userId) {
      return null;
    }
    return {
      userId: parsed.userId,
      email: typeof parsed.email === 'string' ? parsed.email : '',
      fullName:
        typeof parsed.fullName === 'string' && parsed.fullName.trim()
          ? parsed.fullName.trim()
          : DEFAULT_USER_NAME,
      phone: typeof parsed.phone === 'string' ? parsed.phone : '',
      avatarUrl: typeof parsed.avatarUrl === 'string' ? parsed.avatarUrl : undefined,
      businessId: typeof parsed.businessId === 'string' ? parsed.businessId : null,
      businessName:
        typeof parsed.businessName === 'string' && parsed.businessName.trim()
          ? parsed.businessName.trim()
          : DEFAULT_BUSINESS_NAME,
      joinCode: typeof parsed.joinCode === 'string' ? parsed.joinCode : null,
      role: parsed.role === 'owner' ? 'owner' : 'member',
    };
  } catch {
    return null;
  }
}

export function saveCachedAuthSession(session: CachedAuthSession): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Abaikan jika storage penuh
  }
}

export function clearCachedAuthSession(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem(MEMBERS_CACHE_KEY);
    }
  } catch {
    // Abaikan error storage
  }
}

export function getCachedFamilyMembers(): FamilyMember[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(MEMBERS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FamilyMember[]) : [];
  } catch {
    return [];
  }
}

function saveCachedFamilyMembers(members: FamilyMember[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(MEMBERS_CACHE_KEY, JSON.stringify(members));
    }
  } catch {
    // Abaikan
  }
}

/**
 * Mengambil identitas pencatat aktif untuk kolom recordedById & recordedByName
 * pada setiap transaksi baru (bekerja baik saat online maupun offline).
 */
export async function getActiveRecorder(): Promise<{
  recordedById: string | null;
  recordedByName: string;
}> {
  const cached = getCachedAuthSession();
  const settings = await db.settings.get('app');

  const recordedById = cached?.userId ?? settings?.userId ?? null;
  const recordedByName =
    settings?.greetingName?.trim() ||
    settings?.ownerName?.trim() ||
    cached?.fullName?.trim() ||
    DEFAULT_USER_NAME;

  return { recordedById, recordedByName };
}

/**
 * Menyinkronkan metadata sesi & usaha ke Dexie settings lokal + localStorage.
 */
async function syncSessionToLocalSettings(
  session: CachedAuthSession,
  businessDetails?: {
    address?: string;
    openHours?: string;
    activeLines?: ActiveBusinessLines | null;
  },
): Promise<void> {
  saveCachedAuthSession(session);

  const existing = await db.settings.get('app');
  if (!existing) return;

  await db.settings.update('app', {
    ownerName: session.fullName || DEFAULT_USER_NAME,
    greetingName: deriveGreetingName(session.fullName || DEFAULT_USER_NAME),
    phone: session.phone ?? existing.phone,
    ...(session.avatarUrl !== undefined ? { avatarUrl: session.avatarUrl } : {}),
    businessName: session.businessName || DEFAULT_BUSINESS_NAME,
    ...(businessDetails?.address !== undefined
      ? { businessAddress: businessDetails.address }
      : {}),
    ...(businessDetails?.openHours !== undefined
      ? { openHours: businessDetails.openHours }
      : {}),
    ...(businessDetails?.activeLines
      ? { activeBusinessLines: businessDetails.activeLines }
      : {}),
    userId: session.userId,
    userEmail: session.email,
    businessId: session.businessId,
    businessJoinCode: session.joinCode,
    userRole: session.role,
  });
}

/**
 * Mengambil profil + usaha milik user dari Supabase dan memperbarui cache lokal.
 */
async function hydrateUserProfileAndBusiness(
  userId: string,
  email: string,
  fallbackName?: string,
): Promise<CachedAuthSession> {
  const client = requireSupabase();

  let { data: profile, error: profileErr } = await client
    .from('profiles')
    .select('id, business_id, full_name, phone, avatar_url, role, updated_at')
    .eq('id', userId)
    .maybeSingle<SupabaseProfileRow>();

  if (profileErr) {
    throw new Error(translateAuthError(profileErr.message));
  }

  if (!profile) {
    const cleanName = fallbackName?.trim() || DEFAULT_USER_NAME;
    const { data: inserted, error: insertErr } = await client
      .from('profiles')
      .upsert(
        {
          id: userId,
          full_name: cleanName,
          phone: '',
          role: 'member',
        },
        { onConflict: 'id' },
      )
      .select('id, business_id, full_name, phone, avatar_url, role, updated_at')
      .single<SupabaseProfileRow>();

    if (insertErr) {
      throw new Error(translateAuthError(insertErr.message));
    }
    profile = inserted;
  }

  let business: SupabaseBusinessRow | null = null;
  if (profile.business_id) {
    const { data: bizData } = await client
      .from('businesses')
      .select('id, name, address, open_hours, join_code, active_lines')
      .eq('id', profile.business_id)
      .maybeSingle<SupabaseBusinessRow>();
    business = bizData ?? null;
  }

  const session: CachedAuthSession = {
    userId,
    email,
    fullName: profile.full_name?.trim() || fallbackName?.trim() || DEFAULT_USER_NAME,
    phone: profile.phone ?? '',
    avatarUrl: profile.avatar_url ?? undefined,
    businessId: profile.business_id,
    businessName: business?.name?.trim() || DEFAULT_BUSINESS_NAME,
    joinCode: business?.join_code ?? null,
    role: profile.role === 'owner' ? 'owner' : 'member',
  };

  await syncSessionToLocalSettings(session, {
    address: business?.address,
    openHours: business?.open_hours,
    activeLines: business?.active_lines,
  });

  return session;
}

/**
 * Menarik data awal usaha dari Supabase ke Dexie lokal (dipakai saat gabung usaha atau masuk di perangkat baru).
 */
export async function pullInitialBusinessData(businessId: string): Promise<void> {
  if (!supabase || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return;
  }

  const [assetsRes, categoriesRes, productsRes, txRes, debtsRes] =
    await Promise.all([
      supabase
        .from('assets')
        .select('*')
        .eq('business_id', businessId)
        .is('deleted_at', null),
      supabase
        .from('categories')
        .select('*')
        .eq('business_id', businessId)
        .is('deleted_at', null),
      supabase
        .from('products')
        .select('*')
        .eq('business_id', businessId)
        .is('deleted_at', null),
      supabase
        .from('transactions')
        .select('*')
        .eq('business_id', businessId)
        .is('deleted_at', null),
      supabase
        .from('debts')
        .select('*')
        .eq('business_id', businessId)
        .is('deleted_at', null),
    ]);

  const remoteAssets: AssetRecord[] =
    assetsRes.data && assetsRes.data.length > 0
      ? assetsRes.data.map((row) => ({
          id: row.id as AssetId,
          name: String(row.name ?? ''),
          subtitle: String(row.subtitle ?? ''),
          maskedAccount: String(row.masked_account ?? ''),
          initialBalance: Number(row.initial_balance ?? 0),
          currentBalance: Number(row.current_balance ?? 0),
          imageUrl: row.image_url ? String(row.image_url) : undefined,
          order: Number(row.sort_order ?? 1),
        }))
      : createDefaultAssets();

  const remoteCategories: CategoryRecord[] =
    categoriesRes.data && categoriesRes.data.length > 0
      ? categoriesRes.data.map((row) => ({
          id: String(row.id),
          name: String(row.name),
          type: row.type === 'kue' ? 'kue' : 'sembako',
          icon: (row.icon as CategoryIconKey) || 'tag',
          createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
        }))
      : createDefaultCategories();

  const remoteProducts: ProductRecord[] = (productsRes.data ?? []).map((row) => ({
    id: String(row.id),
    categoryId: String(row.category_id ?? (row.type === 'kue' ? 'cat-kue' : 'cat-sembako')),
    type: row.type === 'kue' ? 'kue' : 'sembako',
    name: String(row.name),
    description: String(row.description ?? ''),
    price: Number(row.price ?? 0),
    stock: row.type === 'kue' ? null : Number(row.stock ?? 0),
    minStockAlert: Number(row.min_stock_alert ?? 5),
    imageUrl: row.image_url ? String(row.image_url) : undefined,
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    updatedAt: row.updated_at ? new Date(row.updated_at).getTime() : Date.now(),
  }));

  const remoteTransactions: TransactionRecord[] = (txRes.data ?? []).map((row) => ({
    id: String(row.id),
    type: row.type,
    businessLine: row.business_line,
    timestamp: Number(row.timestamp ?? Date.now()),
    title: String(row.title ?? ''),
    items: Array.isArray(row.items) ? row.items : [],
    amount: Number(row.amount ?? 0),
    fee: Number(row.fee ?? 0),
    costAmount: Number(row.cost_amount ?? 0),
    fromAssetId: row.from_asset_id ?? null,
    toAssetId: row.to_asset_id ?? null,
    feeAssetId: row.fee_asset_id ?? null,
    brilinkService: row.brilink_service ?? undefined,
    cashDirection: row.cash_direction ?? undefined,
    cakeMeta: row.cake_meta ?? undefined,
    debtId: row.debt_id ?? undefined,
    debtPaymentId: row.debt_payment_id ?? undefined,
    assetDeltas: row.asset_deltas ?? {},
    stockDeltas: Array.isArray(row.stock_deltas) ? row.stock_deltas : [],
    incomeImpact: Number(row.income_impact ?? 0),
    expenseImpact: Number(row.expense_impact ?? 0),
    netProfitImpact: Number(row.net_profit_impact ?? 0),
    note: String(row.note ?? ''),
    imageUrl: row.image_url ? String(row.image_url) : undefined,
    recordedById: row.recorded_by_id ?? null,
    recordedByName: String(row.recorded_by_name ?? DEFAULT_USER_NAME),
    updatedAt: row.updated_at ? new Date(row.updated_at).getTime() : Date.now(),
    deletedAt: null,
  }));

  const remoteDebts: DebtRecord[] = (debtsRes.data ?? []).map((row) => ({
    id: String(row.id),
    type: row.type === 'hutang' ? 'hutang' : 'piutang',
    personName: String(row.person_name ?? ''),
    totalAmount: Number(row.total_amount ?? 0),
    paidAmount: Number(row.paid_amount ?? 0),
    status: row.status === 'lunas' ? 'lunas' : 'belum_lunas',
    dueDate: row.due_date ? String(row.due_date) : null,
    note: String(row.note ?? ''),
    payments: Array.isArray(row.payments) ? row.payments : [],
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    updatedAt: row.updated_at ? new Date(row.updated_at).getTime() : Date.now(),
  }));

  await db.transaction(
    'rw',
    [db.assets, db.categories, db.products, db.transactions, db.debts],
    async () => {
      await Promise.all([
        db.assets.clear(),
        db.categories.clear(),
        db.products.clear(),
        db.transactions.clear(),
        db.debts.clear(),
      ]);

      await Promise.all([
        db.assets.bulkPut(remoteAssets),
        db.categories.bulkPut(remoteCategories),
        db.products.bulkPut(remoteProducts),
        db.transactions.bulkPut(remoteTransactions),
        db.debts.bulkPut(remoteDebts),
      ]);
    },
  );
}

/**
 * Mengosongkan data usaha lokal menjadi keadaan bersih (3 aset saldo 0, tanpa dummy).
 */
async function resetLocalBusinessDataClean(): Promise<void> {
  await db.transaction(
    'rw',
    [db.assets, db.categories, db.products, db.transactions, db.debts, db.sync_queue],
    async () => {
      await Promise.all([
        db.assets.clear(),
        db.categories.clear(),
        db.products.clear(),
        db.transactions.clear(),
        db.debts.clear(),
        db.sync_queue.clear(),
      ]);

      await Promise.all([
        db.assets.bulkPut(createDefaultAssets()),
        db.categories.bulkPut(createDefaultCategories()),
      ]);
    },
  );
}

// --- Public Auth & Business Operations ---

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<CachedAuthSession> {
  const client = requireSupabase();
  const cleanEmail = email.trim().toLowerCase();

  const { data, error } = await client.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error || !data.user) {
    throw new Error(translateAuthError(error?.message ?? 'Gagal masuk ke akun.'));
  }

  const prevBusinessId = getCachedAuthSession()?.businessId ?? null;
  const fallbackName =
    typeof data.user.user_metadata?.full_name === 'string'
      ? data.user.user_metadata.full_name
      : undefined;

  const session = await hydrateUserProfileAndBusiness(
    data.user.id,
    data.user.email ?? cleanEmail,
    fallbackName,
  );

  // Jika pindah usaha atau perangkat lokal masih kosong, tarik data usaha dari cloud
  if (session.businessId) {
    const localTxCount = await db.transactions.count();
    const localProdCount = await db.products.count();
    if (
      (prevBusinessId && prevBusinessId !== session.businessId) ||
      (localTxCount === 0 && localProdCount === 0)
    ) {
      await pullInitialBusinessData(session.businessId).catch(() => {
        // Jika gagal tarik awal, tetap lanjut dengan aset lokal
      });
    }
  }

  return session;
}

export async function signUpWithEmail(input: {
  email: string;
  password: string;
  fullName?: string;
}): Promise<SignUpResult> {
  const client = requireSupabase();
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanName = input.fullName?.trim() || DEFAULT_USER_NAME;

  const { data, error } = await client.auth.signUp({
    email: cleanEmail,
    password: input.password,
    options: {
      data: {
        full_name: cleanName,
      },
    },
  });

  if (error) {
    throw new Error(translateAuthError(error.message));
  }

  // Jika Supabase memerlukan konfirmasi email, data.session bernilai null
  if (!data.session || !data.user) {
    return {
      session: null,
      needsEmailConfirmation: true,
    };
  }

  // Pastikan full_name tersimpan di tabel profiles
  await client
    .from('profiles')
    .upsert(
      {
        id: data.user.id,
        full_name: cleanName,
        role: 'member',
      },
      { onConflict: 'id' },
    );

  const session = await hydrateUserProfileAndBusiness(
    data.user.id,
    data.user.email ?? cleanEmail,
    cleanName,
  );

  return {
    session,
    needsEmailConfirmation: false,
  };
}

/**
 * Memperbarui sesi dari server jika online.
 * Saat offline atau gagal jaringan, mengembalikan sesi cache lokal tanpa mengeluarkan user.
 */
export async function refreshAuthSessionFromServer(): Promise<CachedAuthSession | null> {
  const cached = getCachedAuthSession();

  if (!isSupabaseConfigured || !supabase) {
    return cached;
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return cached;
  }

  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      return cached;
    }
    if (!data.session?.user) {
      // Jika online & Supabase benar-benar tidak punya sesi, bersihkan cache
      if (cached) {
        clearCachedAuthSession();
      }
      return null;
    }

    const user = data.session.user;
    const fallbackName =
      typeof user.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name
        : cached?.fullName;

    return await hydrateUserProfileAndBusiness(
      user.id,
      user.email ?? cached?.email ?? '',
      fallbackName,
    );
  } catch {
    // Offline atau gangguan jaringan -> pertahankan sesi cache lokal
    return cached;
  }
}

/**
 * Pilihan 1 Onboarding (/usaha): Buat Usaha Baru
 * Otomatis membuat baris di `businesses`, Kode Gabung 6 karakter, dan 3 aset bersaldo 0.
 */
export async function createBusinessForCurrentUser(input: {
  name: string;
  address?: string;
  openHours?: string;
}): Promise<CachedAuthSession> {
  const client = requireSupabase();
  const cleanName = input.name.trim() || DEFAULT_BUSINESS_NAME;

  const { data: biz, error } = await client.rpc('create_business_with_defaults', {
    p_name: cleanName,
    p_address: input.address?.trim() ?? '',
    p_open_hours: input.openHours?.trim() ?? '',
  });

  if (error || !biz) {
    throw new Error(
      translateAuthError(error?.message ?? 'Gagal membuat usaha baru.'),
    );
  }

  const businessRow = biz as SupabaseBusinessRow;
  const cached = getCachedAuthSession();
  const { data: userData } = await client.auth.getUser();
  const userId = userData.user?.id ?? cached?.userId;
  const email = userData.user?.email ?? cached?.email ?? '';

  if (!userId) {
    throw new Error('Sesi akun tidak ditemukan. Silakan masuk kembali.');
  }

  // Pastikan nama lengkap profil tetap terjaga
  if (cached?.fullName && cached.fullName !== DEFAULT_USER_NAME) {
    await client
      .from('profiles')
      .update({ full_name: cached.fullName })
      .eq('id', userId);
  }

  await resetLocalBusinessDataClean();

  const updatedSession: CachedAuthSession = {
    userId,
    email,
    fullName: cached?.fullName || DEFAULT_USER_NAME,
    phone: cached?.phone ?? '',
    avatarUrl: cached?.avatarUrl,
    businessId: businessRow.id,
    businessName: businessRow.name,
    joinCode: businessRow.join_code,
    role: 'owner',
  };

  await syncSessionToLocalSettings(updatedSession, {
    address: businessRow.address,
    openHours: businessRow.open_hours,
    activeLines: businessRow.active_lines,
  });

  return updatedSession;
}

/**
 * Pilihan 2 Onboarding (/usaha): Gabung Usaha Keluarga dengan Kode Gabung 6 karakter
 */
export async function joinBusinessWithCode(
  joinCode: string,
): Promise<CachedAuthSession> {
  const client = requireSupabase();
  const normalizedCode = joinCode.trim().toUpperCase();

  if (normalizedCode.length !== 6) {
    throw new Error('Kode gabung harus terdiri dari 6 karakter.');
  }

  const { data: biz, error } = await client.rpc('join_business_by_code', {
    p_join_code: normalizedCode,
  });

  if (error || !biz) {
    throw new Error(
      translateAuthError(
        error?.message ?? 'Kode gabung tidak ditemukan. Periksa kembali kode Anda.',
      ),
    );
  }

  const businessRow = biz as SupabaseBusinessRow;
  const cached = getCachedAuthSession();
  const { data: userData } = await client.auth.getUser();
  const userId = userData.user?.id ?? cached?.userId;
  const email = userData.user?.email ?? cached?.email ?? '';

  if (!userId) {
    throw new Error('Sesi akun tidak ditemukan. Silakan masuk kembali.');
  }

  if (cached?.fullName && cached.fullName !== DEFAULT_USER_NAME) {
    await client
      .from('profiles')
      .update({ full_name: cached.fullName })
      .eq('id', userId);
  }

  const updatedSession: CachedAuthSession = {
    userId,
    email,
    fullName: cached?.fullName || DEFAULT_USER_NAME,
    phone: cached?.phone ?? '',
    avatarUrl: cached?.avatarUrl,
    businessId: businessRow.id,
    businessName: businessRow.name,
    joinCode: businessRow.join_code,
    role: 'member',
  };

  await syncSessionToLocalSettings(updatedSession, {
    address: businessRow.address,
    openHours: businessRow.open_hours,
    activeLines: businessRow.active_lines,
  });

  await pullInitialBusinessData(businessRow.id).catch(() => {
    // Jika gagal tarik awal, aset default tetap tersedia
  });

  return updatedSession;
}

/**
 * Mengambil daftar anggota keluarga yang tergabung di business_id yang sama.
 */
export async function fetchFamilyMembers(
  businessId: string | null | undefined,
): Promise<FamilyMember[]> {
  const cachedMembers = getCachedFamilyMembers();
  if (!businessId || !supabase) {
    return cachedMembers;
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return cachedMembers;
  }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, phone, avatar_url, role, updated_at')
      .eq('business_id', businessId)
      .order('created_at', { ascending: true });

    if (error || !data) {
      return cachedMembers;
    }

    const members: FamilyMember[] = data.map((row) => ({
      id: String(row.id),
      fullName: String(row.full_name ?? DEFAULT_USER_NAME).trim() || DEFAULT_USER_NAME,
      phone: String(row.phone ?? ''),
      avatarUrl: row.avatar_url ? String(row.avatar_url) : undefined,
      role: row.role === 'owner' ? 'owner' : 'member',
      updatedAt: row.updated_at ? String(row.updated_at) : undefined,
    }));

    saveCachedFamilyMembers(members);
    return members;
  } catch {
    return cachedMembers;
  }
}

export async function getPendingSyncCount(): Promise<number> {
  return db.sync_queue.count();
}

/**
 * Keluar dari akun dan bersihkan data sesi & usaha lokal agar aman berganti akun.
 */
export async function signOutAccount(): Promise<void> {
  if (supabase) {
    try {
      await supabase.auth.signOut();
    } catch {
      // Tetap lanjut bersihkan sesi lokal walau sedang offline
    }
  }

  clearCachedAuthSession();
  await resetLocalBusinessDataClean();

  const existingSettings = await db.settings.get('app');
  if (existingSettings) {
    await db.settings.update('app', {
      ownerName: DEFAULT_USER_NAME,
      greetingName: DEFAULT_USER_NAME,
      phone: '',
      avatarUrl: undefined,
      businessName: DEFAULT_BUSINESS_NAME,
      businessAddress: '',
      openHours: '',
      userId: null,
      userEmail: null,
      businessId: null,
      businessJoinCode: null,
      userRole: null,
    });
  }
}
