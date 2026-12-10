export type EtalaseCartMode = 'in' | 'out' | null;

/**
 * Menentukan mode aktif keranjang Etalase dari peta delta bertanda:
 * - 'in'  jika ada minimal 1 produk dengan delta > 0 (Stok Masuk)
 * - 'out' jika ada minimal 1 produk dengan delta < 0 (Stok Keluar)
 * - null  jika semua produk bernilai 0 (netral)
 */
export function deriveActiveMode(
  deltas: Readonly<Record<string, number>>,
): EtalaseCartMode {
  for (const value of Object.values(deltas)) {
    if (value > 0) return 'in';
    if (value < 0) return 'out';
  }
  return null;
}

/**
 * Menghitung status aktif/nonaktif kontrol -, input, dan + pada satu kartu produk Sembako.
 */
export function getStepperControlState(
  currentDelta: number,
  availableStock: number,
  activeMode: EtalaseCartMode,
): {
  isMinusDisabled: boolean;
  isPlusDisabled: boolean;
  isInputDisabled: boolean;
} {
  const safeStock = Math.max(0, availableStock);

  if (activeMode === 'in') {
    return {
      // Di mode Stok Masuk, tombol '-' tetap aktif selama delta > 0 (meski stok 0), dan berhenti di 0
      isMinusDisabled: currentDelta <= 0,
      isPlusDisabled: false,
      isInputDisabled: false,
    };
  }

  if (activeMode === 'out') {
    return {
      // Di mode Stok Keluar, '-' dibatasi sampai -safeStock, dan '+' berhenti di 0
      isMinusDisabled: safeStock <= 0 || currentDelta <= -safeStock,
      isPlusDisabled: currentDelta >= 0,
      isInputDisabled: safeStock <= 0,
    };
  }

  // Mode netral (null)
  return {
    isMinusDisabled: safeStock <= 0,
    isPlusDisabled: false,
    isInputDisabled: false,
  };
}

/**
 * Menerapkan klik tombol '-' (-1) atau '+' (+1) tanpa pernah melompat lintas mode.
 */
export function applyStepperStep(
  prev: Readonly<Record<string, number>>,
  productId: string,
  availableStock: number,
  step: -1 | 1,
): Record<string, number> {
  const safeStock = Math.max(0, availableStock);
  const mode = deriveActiveMode(prev);
  const current = prev[productId] ?? 0;
  let next = current;

  if (mode === 'in') {
    next = step > 0 ? current + 1 : Math.max(0, current - 1);
  } else if (mode === 'out') {
    if (step < 0) {
      if (safeStock <= 0) return { ...prev };
      next = Math.max(-safeStock, current - 1);
    } else {
      next = Math.min(0, current + 1);
    }
  } else {
    // mode === null
    if (step > 0) {
      next = 1;
    } else {
      if (safeStock <= 0) return { ...prev };
      next = -1;
    }
  }

  const updated: Record<string, number> = { ...prev };
  if (next === 0) {
    delete updated[productId];
  } else {
    updated[productId] = next;
  }
  return updated;
}

/**
 * Menerapkan input angka langsung N (>= 0) dari kotak angka di tengah stepper:
 * - Jika mode aktif 'out' (atau sedang mengedit item dalam mode 'out'), delta = -min(N, stokTersedia)
 * - Jika mode aktif 'in' atau null, delta = +N
 */
export function applyDirectQuantityInput(
  prev: Readonly<Record<string, number>>,
  productId: string,
  availableStock: number,
  rawQty: number,
  preferredMode: EtalaseCartMode = null,
): Record<string, number> {
  const safeStock = Math.max(0, availableStock);
  const safeN = Number.isFinite(rawQty) ? Math.max(0, Math.floor(rawQty)) : 0;
  const currentMode = deriveActiveMode(prev);
  const effectiveMode = currentMode ?? preferredMode;

  let nextDelta = 0;
  if (safeN > 0) {
    if (effectiveMode === 'out') {
      const clamped = Math.min(safeN, safeStock);
      nextDelta = clamped > 0 ? -clamped : 0;
    } else {
      nextDelta = safeN;
    }
  }

  const updated: Record<string, number> = { ...prev };
  if (nextDelta === 0) {
    delete updated[productId];
  } else {
    updated[productId] = nextDelta;
  }
  return updated;
}
