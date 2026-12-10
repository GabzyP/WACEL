import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  CakeSlice,
  CupSoda,
  Leaf,
  Pencil,
  Plus,
  ShoppingBasket,
  Tag,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { SubPageLayout } from '@/components/layout/SubPageLayout';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { db, type CategoryIconKey, type CategoryRecord, type ProductType } from '@/db';
import { useToast } from '@/lib/useToast';
import { createCategory, deleteCategory, updateCategory } from '@/services';

const ICON_MAP: Record<
  CategoryIconKey,
  { icon: LucideIcon; badgeClass: string }
> = {
  'shopping-basket': {
    icon: ShoppingBasket,
    badgeClass: 'bg-primary-container text-primary',
  },
  'cake-slice': {
    icon: CakeSlice,
    badgeClass: 'bg-warning-container text-on-warning-container',
  },
  'cup-soda': {
    icon: CupSoda,
    badgeClass: 'bg-primary-container text-primary',
  },
  leaf: {
    icon: Leaf,
    badgeClass: 'bg-income-container text-on-income-container',
  },
  tag: {
    icon: Tag,
    badgeClass: 'bg-primary-container text-primary',
  },
};

export function KelolaKategoriPage() {
  const categories = useLiveQuery(
    async () => {
      const list = await db.categories.toArray();
      return list.sort((a, b) => a.createdAt - b.createdAt);
    },
    [],
    [],
  );
  const products = useLiveQuery(() => db.products.toArray(), [], []);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [typeInput, setTypeInput] = useState<ProductType>('sembako');
  const { toastMessage, showToast } = useToast();

  const openAddSheet = () => {
    setEditingId(null);
    setNameInput('');
    setTypeInput('sembako');
    setSheetOpen(true);
  };

  const openEditSheet = (cat: CategoryRecord) => {
    setEditingId(cat.id);
    setNameInput(cat.name);
    setTypeInput(cat.type);
    setSheetOpen(true);
  };

  const handleSave = async () => {
    const trimmed = nameInput.trim();
    if (!trimmed) return;

    if (editingId) {
      await updateCategory(editingId, { name: trimmed, type: typeInput });
      showToast('Kategori diperbarui');
    } else {
      await createCategory({ name: trimmed, type: typeInput, icon: 'tag' });
      showToast('Kategori baru ditambahkan');
    }

    setSheetOpen(false);
  };

  const handleDelete = async (cat: CategoryRecord) => {
    await deleteCategory(cat.id);
    showToast(`Kategori "${cat.name}" dihapus`);
  };

  return (
    <SubPageLayout
      title="Kategori Produk"
      mainClassName="pt-gutter-lg gap-gutter-md"
      rightAction={
        <button
          type="button"
          onClick={openAddSheet}
          className="min-h-[44px] px-gutter-lg py-gutter-sm rounded-md bg-primary text-on-primary hover:bg-on-primary-container active:scale-95 transition-transform duration-state-change ease-state-change inline-flex items-center justify-center gap-gutter-xs"
        >
          <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
          <span className="font-label text-label-lg">Kategori</span>
        </button>
      }
    >
      <ToastNotice message={toastMessage} />

      <div className="flex items-center justify-between px-gutter-xs">
        <h2 className="font-label text-label-md text-on-surface-variant">
          Daftar Kategori ({categories.length})
        </h2>
      </div>

      <div className="bg-surface-container-lowest rounded-lg shadow-card border border-outline-variant/60 overflow-hidden">
        {categories.length === 0 ? (
          <div className="p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <p className="font-title text-title-md text-on-surface">
              Belum ada kategori produk
            </p>
            <p className="font-body text-body-md text-on-surface-variant">
              Tambahkan kategori untuk mengelompokkan produk di Etalase.
            </p>
            <button
              type="button"
              onClick={openAddSheet}
              className="mt-gutter-xs min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs"
            >
              <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              <span>Tambah Kategori</span>
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-outline-variant">
            {categories.map((cat) => {
              const style = ICON_MAP[cat.icon] ?? ICON_MAP.tag;
              const Icon = style.icon;
              const productCount = products.filter(
                (p) => p.categoryId === cat.id,
              ).length;

              return (
                <li
                  key={cat.id}
                  className="px-gutter-lg py-gutter-md min-h-[68px] flex items-center justify-between gap-gutter-md"
                >
                  <div className="flex items-center gap-gutter-md min-w-0">
                    <div
                      className={[
                        'w-11 h-11 rounded-md flex items-center justify-center shrink-0',
                        style.badgeClass,
                      ].join(' ')}
                    >
                      <Icon className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-on-surface truncate">
                        {cat.name}
                      </p>
                      <p className="font-label text-label-md text-on-surface-variant tabular-nums">
                        {productCount} produk
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-gutter-xs shrink-0">
                    <button
                      type="button"
                      aria-label={`Edit kategori ${cat.name}`}
                      onClick={() => openEditSheet(cat)}
                      className="w-11 h-11 rounded-md bg-surface-container text-on-surface hover:bg-primary-container hover:text-primary active:scale-95 transition-colors duration-state-change inline-flex items-center justify-center"
                    >
                      <Pencil className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus kategori ${cat.name}`}
                      onClick={() => handleDelete(cat)}
                      className="w-11 h-11 rounded-md bg-expense-container/60 text-expense hover:bg-expense-container active:scale-95 transition-colors duration-state-change inline-flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Bottom Sheet: Tambah / Edit Kategori */}
      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editingId ? 'Edit Kategori' : 'Tambah Kategori'}
      >
        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="cat-name-input"
            className="font-label text-label-md text-on-surface"
          >
            Nama Kategori
          </label>
          <input
            id="cat-name-input"
            type="text"
            value={nameInput}
            onChange={(event) => setNameInput(event.target.value)}
            placeholder="Contoh: Jajanan Pasar"
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg focus:border-primary focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">
            Grup Etalase
          </span>
          <div className="grid grid-cols-2 gap-gutter-sm">
            {(['sembako', 'kue'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTypeInput(type)}
                className={[
                  'min-h-[44px] rounded-md font-label text-label-md transition-colors duration-state-change',
                  typeInput === type
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface',
                ].join(' ')}
              >
                {type === 'sembako' ? 'Sembako' : 'Kue Pesanan'}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="w-full min-h-[52px] rounded-md bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg shadow-sm mt-gutter-xs"
        >
          Simpan Kategori
        </button>
      </BottomSheet>
    </SubPageLayout>
  );
}
