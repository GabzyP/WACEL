import { useState } from 'react';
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
import { useToast } from '@/lib/useToast';

interface CategoryItem {
  id: string;
  name: string;
  productCount: number;
  icon: LucideIcon;
  badgeClass: string;
}

const INITIAL_CATEGORIES: CategoryItem[] = [
  {
    id: 'cat-1',
    name: 'Sembako',
    productCount: 4,
    icon: ShoppingBasket,
    badgeClass: 'bg-primary-container text-primary',
  },
  {
    id: 'cat-2',
    name: 'Kue Pesanan',
    productCount: 2,
    icon: CakeSlice,
    badgeClass: 'bg-warning-container text-on-warning-container',
  },
  {
    id: 'cat-3',
    name: 'Minuman & Es',
    productCount: 5,
    icon: CupSoda,
    badgeClass: 'bg-primary-container text-primary',
  },
  {
    id: 'cat-4',
    name: 'Bumbu Dapur',
    productCount: 3,
    icon: Leaf,
    badgeClass: 'bg-income-container text-on-income-container',
  },
];

export function KelolaKategoriPage() {
  const [categories, setCategories] =
    useState<CategoryItem[]>(INITIAL_CATEGORIES);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const { toastMessage, showToast } = useToast();

  const openAddSheet = () => {
    setEditingId(null);
    setNameInput('');
    setSheetOpen(true);
  };

  const openEditSheet = (cat: CategoryItem) => {
    setEditingId(cat.id);
    setNameInput(cat.name);
    setSheetOpen(true);
  };

  const handleSave = () => {
    const trimmed = nameInput.trim();
    if (!trimmed) return;

    if (editingId) {
      setCategories((prev) =>
        prev.map((cat) =>
          cat.id === editingId ? { ...cat, name: trimmed } : cat,
        ),
      );
      showToast('Kategori diperbarui (simulasi)');
    } else {
      setCategories((prev) => [
        ...prev,
        {
          id: `cat-${Date.now()}`,
          name: trimmed,
          productCount: 0,
          icon: Tag,
          badgeClass: 'bg-primary-container text-primary',
        },
      ]);
      showToast('Kategori baru ditambahkan (simulasi)');
    }

    setSheetOpen(false);
  };

  const handleDelete = (cat: CategoryItem) => {
    setCategories((prev) => prev.filter((item) => item.id !== cat.id));
    showToast(`Kategori "${cat.name}" dihapus (simulasi)`);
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
        <ul className="divide-y divide-outline-variant">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <li
                key={cat.id}
                className="px-gutter-lg py-gutter-md min-h-[68px] flex items-center justify-between gap-gutter-md"
              >
                <div className="flex items-center gap-gutter-md min-w-0">
                  <div
                    className={[
                      'w-11 h-11 rounded-md flex items-center justify-center shrink-0',
                      cat.badgeClass,
                    ].join(' ')}
                  >
                    <Icon className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-title text-title-md text-on-surface truncate">
                      {cat.name}
                    </p>
                    <p className="font-label text-label-md text-on-surface-variant tabular-nums">
                      {cat.productCount} produk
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
