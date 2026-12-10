/**
 * Hash PIN lokal deterministik yang bekerja 100% offline,
 * termasuk saat diakses lewat HTTP jaringan lokal (tanpa WebCrypto HTTPS).
 */
export async function hashPinLocal(pin: string): Promise<string> {
  const salted = `wacel-pin-v1:${pin.trim()}`;

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(salted);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  // Fallback deterministik FNV-1a 64-bit split untuk environment non-HTTPS
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < salted.length; i += 1) {
    const code = salted.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `fnv:${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0)
    .toString(16)
    .padStart(8, '0')}`;
}
