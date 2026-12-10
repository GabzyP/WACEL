import { db } from '@/db/db';
import { hashPinLocal } from '@/db/pinHash';
import type { ActiveBusinessLines, AppSettings } from '@/db/schema';

export async function getSettings(): Promise<AppSettings | undefined> {
  return db.settings.get('app');
}

export async function updateProfileSettings(input: {
  ownerName: string;
  greetingName?: string;
  phone: string;
  avatarUrl?: string;
}): Promise<void> {
  const ownerName = input.ownerName.trim() || 'Pengguna';
  const parts = ownerName.split(/\s+/).filter(Boolean);
  const derivedGreeting =
    input.greetingName?.trim() ||
    (parts.length >= 2 ? `${parts[0]} ${parts[1]}` : ownerName || 'Pengguna');

  await db.settings.update('app', {
    ownerName,
    greetingName: derivedGreeting,
    phone: input.phone.trim(),
    ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
  });
}

export async function updateBusinessSettings(input: {
  businessName: string;
  businessAddress: string;
  openHours: string;
  activeBusinessLines: ActiveBusinessLines;
}): Promise<void> {
  await db.settings.update('app', {
    businessName: input.businessName.trim() || 'Usaha Saya',
    businessAddress: input.businessAddress.trim(),
    openHours: input.openHours.trim(),
    activeBusinessLines: input.activeBusinessLines,
  });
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
