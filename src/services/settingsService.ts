import { db } from '@/db/db';
import { hashPinLocal } from '@/db/pinHash';
import { DEFAULT_BUSINESS_NAME, DEFAULT_USER_NAME } from '@/db/seed';
import { enqueueSyncOperation } from '@/db/syncQueue';
import type { ActiveBusinessLines, AppSettings } from '@/db/schema';
import {
  deriveGreetingName,
  getCachedAuthSession,
  saveCachedAuthSession,
} from '@/services/authService';

export async function getSettings(): Promise<AppSettings | undefined> {
  return db.settings.get('app');
}

export async function updateProfileSettings(input: {
  ownerName: string;
  greetingName?: string;
  phone: string;
  avatarUrl?: string;
}): Promise<void> {
  const ownerName = input.ownerName.trim() || DEFAULT_USER_NAME;
  const derivedGreeting =
    input.greetingName?.trim() || deriveGreetingName(ownerName);
  const phone = input.phone.trim();

  const cached = getCachedAuthSession();

  await db.transaction('rw', [db.settings, db.sync_queue], async () => {
    await db.settings.update('app', {
      ownerName,
      greetingName: derivedGreeting,
      phone,
      ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
    });

    const settings = await db.settings.get('app');
    const userId = cached?.userId ?? settings?.userId;
    if (userId) {
      await enqueueSyncOperation({
        table: 'profiles',
        recordId: userId,
        operation: 'upsert',
        payload: {
          id: userId,
          full_name: ownerName,
          phone,
          ...(input.avatarUrl !== undefined
            ? { avatar_url: input.avatarUrl }
            : {}),
        },
      });
    }
  });

  if (cached) {
    saveCachedAuthSession({
      ...cached,
      fullName: ownerName,
      phone,
      ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
    });
  }
}

export async function updateBusinessSettings(input: {
  businessName: string;
  businessAddress: string;
  openHours: string;
  activeBusinessLines: ActiveBusinessLines;
}): Promise<void> {
  const businessName = input.businessName.trim() || DEFAULT_BUSINESS_NAME;
  const businessAddress = input.businessAddress.trim();
  const openHours = input.openHours.trim();

  const cached = getCachedAuthSession();

  await db.transaction('rw', [db.settings, db.sync_queue], async () => {
    await db.settings.update('app', {
      businessName,
      businessAddress,
      openHours,
      activeBusinessLines: input.activeBusinessLines,
    });

    const settings = await db.settings.get('app');
    const businessId = cached?.businessId ?? settings?.businessId;
    if (businessId) {
      await enqueueSyncOperation({
        table: 'businesses',
        recordId: businessId,
        operation: 'upsert',
        payload: {
          id: businessId,
          name: businessName,
          address: businessAddress,
          open_hours: openHours,
          active_lines: input.activeBusinessLines,
        },
      });
    }
  });

  if (cached) {
    saveCachedAuthSession({
      ...cached,
      businessName,
    });
  }
}

export async function updateDisplaySettings(input: {
  textSize?: 'normal' | 'besar';
  darkMode?: boolean;
}): Promise<void> {
  await db.settings.update('app', input);
}

export async function updateAutoLockMinutes(
  minutes: 5 | 15 | 30 | null,
): Promise<void> {
  await db.settings.update('app', { autoLockMinutes: minutes });
}

export async function verifyPin(pin: string): Promise<boolean> {
  const settings = await db.settings.get('app');
  if (!settings?.pinHash) return true;
  const candidateHash = await hashPinLocal(pin);
  return candidateHash === settings.pinHash;
}

export async function changePin(
  currentPin: string,
  newPin: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!/^\d{6}$/.test(newPin)) {
    return { ok: false, error: 'PIN baru harus terdiri dari 6 angka.' };
  }

  const valid = await verifyPin(currentPin);
  if (!valid) {
    return { ok: false, error: 'PIN saat ini tidak sesuai.' };
  }

  const nextHash = await hashPinLocal(newPin);
  await db.settings.update('app', { pinHash: nextHash });
  return { ok: true };
}
