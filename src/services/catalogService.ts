import { db } from '@/db/db';
import type {
  CategoryIconKey,
  CategoryRecord,
  ProductRecord,
  ProductType,
} from '@/db/schema';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// --- Categories CRUD ---

export async function getAllCategories(): Promise<CategoryRecord[]> {
  return db.categories.orderBy('name').toArray();
}

export async function createCategory(input: {
  name: string;
  type: ProductType;
  icon?: CategoryIconKey;
}): Promise<CategoryRecord> {
  const record: CategoryRecord = {
    id: makeId('cat'),
    name: input.name.trim(),
    type: input.type,
    icon:
      input.icon ?? (input.type === 'kue' ? 'cake-slice' : 'shopping-basket'),
    createdAt: Date.now(),
  };

  await db.categories.put(record);
  return record;
}

export async function updateCategory(
  id: string,
  input: { name?: string; type?: ProductType; icon?: CategoryIconKey },
): Promise<void> {
  await db.categories.update(id, {
    ...(input.name !== undefined ? { name: input.name.trim() } : {}),
    ...(input.type !== undefined ? { type: input.type } : {}),
    ...(input.icon !== undefined ? { icon: input.icon } : {}),
  });
}

export async function deleteCategory(id: string): Promise<void> {
  await db.categories.delete(id);
}

// --- Products CRUD ---

export async function getAllProducts(): Promise<ProductRecord[]> {
  return db.products.orderBy('name').toArray();
}

export async function createProduct(input: {
  name: string;
  type: ProductType;
  categoryId?: string;
  description: string;
  price: number;
  stock?: number | null;
  minStockAlert?: number;
  imageUrl?: string;
}): Promise<ProductRecord> {
  const now = Date.now();
  const isSembako = input.type === 'sembako';

  const record: ProductRecord = {
    id: makeId('prod'),
    categoryId:
      input.categoryId ?? (isSembako ? 'cat-sembako' : 'cat-kue'),
    type: input.type,
    name: input.name.trim(),
    description: input.description.trim(),
    price: Math.max(0, Math.round(input.price)),
    // Aturan WACEL: Kue Pesanan tidak memiliki stok (null)
    stock: isSembako ? Math.max(0, Math.round(input.stock ?? 0)) : null,
    minStockAlert: isSembako ? Math.max(0, Math.round(input.minStockAlert ?? 5)) : 0,
    imageUrl: input.imageUrl,
    createdAt: now,
    updatedAt: now,
  };

  await db.products.put(record);
  return record;
}

export async function updateProduct(
  id: string,
  input: {
    name?: string;
    type?: ProductType;
    categoryId?: string;
    description?: string;
    price?: number;
    stock?: number | null;
    minStockAlert?: number;
    imageUrl?: string;
  },
): Promise<void> {
  const existing = await db.products.get(id);
  if (!existing) return;

  const nextType = input.type ?? existing.type;
  const isSembako = nextType === 'sembako';

  await db.products.update(id, {
    ...(input.name !== undefined ? { name: input.name.trim() } : {}),
    type: nextType,
    categoryId:
      input.categoryId ??
      (nextType !== existing.type
        ? isSembako
          ? 'cat-sembako'
          : 'cat-kue'
        : existing.categoryId),
    ...(input.description !== undefined
      ? { description: input.description.trim() }
      : {}),
    ...(input.price !== undefined
      ? { price: Math.max(0, Math.round(input.price)) }
      : {}),
    stock: isSembako
      ? Math.max(0, Math.round(input.stock ?? existing.stock ?? 0))
      : null,
    minStockAlert: isSembako
      ? Math.max(0, Math.round(input.minStockAlert ?? existing.minStockAlert))
      : 0,
    ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
    updatedAt: Date.now(),
  });
}

export async function deleteProduct(id: string): Promise<void> {
  await db.products.delete(id);
}
