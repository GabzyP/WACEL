import { useMemo, useState, type ChangeEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ImagePlus, Pencil, Plus, Search } from 'lucide-react';
import { SubPageLayout } from '@/components/layout/SubPageLayout';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { MediaThumb } from '@/components/ui/MediaThumb';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { db, type ProductRecord, type ProductType } from '@/db';
import { formatRupiah } from '@/lib/format';
import { useToast } from '@/lib/useToast';
import { createProduct, deleteProduct, updateProduct } from '@/services';

type FilterTab = 'semua' | ProductType;

const FILTER_TABS: readonly { id: FilterTab; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'sembako', label: 'Sembako' },
  { id: 'kue', label: 'Kue' },
];

export function KelolaProdukPage() {
  const products = useLiveQuery(
    async () => {
      const list = await db.products.toArray();
      return list.sort((a, b) => a.createdAt - b.createdAt);
    },
    [],
    [],
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterTab>('semua');

  // Bottom sheet state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<ProductType>('sembako');
  const [formDesc, setFormDesc] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formStock, setFormStock] = useState('');
  const [formImage, setFormImage] = useState<string | undefined>(undefined);

  const { toastMessage, showToast } = useToast();

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredProducts = useMemo(
    () =>
      products.filter((item) => {
        const matchCat = activeFilter === 'semua' || item.type === activeFilter;
        const matchText =
          !normalizedQuery ||
          item.name.toLowerCase().includes(normalizedQuery) ||
          item.description.toLowerCase().includes(normalizedQuery);
        return matchCat && matchText;
      }),
    [products, activeFilter, normalizedQuery],
  );

  const openAddSheet = () => {
    setEditingId(null);
    setFormName('');
    setFormCategory('sembako');
    setFormDesc('');
    setFormPrice('');
    setFormStock('');
    setFormImage(undefined);
    setSheetOpen(true);
  };

  const openEditSheet = (product: ProductRecord) => {
    setEditingId(product.id);
    setFormName(product.name);
    setFormCategory(product.type);
    setFormDesc(product.description);
    setFormPrice(String(product.price));
    setFormStock(product.stock !== null ? String(product.stock) : '');
    setFormImage(product.imageUrl);
    setSheetOpen(true);
  };

  const handleImageFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!formName.trim()) return;
    const parsedPrice = Math.max(0, Number(formPrice) || 0);
    const parsedStock =
      formCategory === 'sembako' ? Math.max(0, Number(formStock) || 0) : null;

    if (editingId) {
      await updateProduct(editingId, {
        name: formName,
        type: formCategory,
        description: formDesc,
        price: parsedPrice,
        stock: parsedStock,
        imageUrl: formImage,
      });
      showToast('Produk berhasil diperbarui');
    } else {
      await createProduct({
        name: formName,
        type: formCategory,
        description: formDesc,
        price: parsedPrice,
        stock: parsedStock,
        imageUrl: formImage,
      });
      showToast('Produk baru berhasil ditambahkan');
    }

    setSheetOpen(false);
  };

  const handleDelete = async () => {
    if (!editingId) return;
    await deleteProduct(editingId);
    setSheetOpen(false);
    showToast('Produk dihapus');
  };

  return (
    <SubPageLayout
      title="Kelola Produk"
      rightAction={
        <button
          type="button"
          onClick={openAddSheet}
          className="min-h-[44px] px-gutter-lg py-gutter-sm rounded-md bg-primary text-on-primary hover:bg-on-primary-container active:scale-95 transition-transform duration-state-change ease-state-change inline-flex items-center justify-center gap-gutter-xs"
        >
          <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
          <span className="font-label text-label-lg">Produk</span>
        </button>
      }
    >
      <ToastNotice message={toastMessage} />

      {/* Search Bar */}
      <div className="relative">
        <Search
          className="w-5 h-5 text-on-surface-variant absolute left-gutter-lg top-1/2 -translate-y-1/2 pointer-events-none"
          strokeWidth={2}
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Cari produk..."
          className="w-full min-h-[48px] pl-12 pr-gutter-lg py-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-primary"
        />
      </div>

      {/* Filter Pills: Semua / Sembako / Kue */}
      <div
        role="tablist"
        aria-label="Filter kategori produk"
        className="flex items-center gap-gutter-sm"
      >
        {FILTER_TABS.map((tab) => {
          const isSelected = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={isSelected}
              onClick={() => setActiveFilter(tab.id)}
              className={[
                'min-h-[44px] px-gutter-lg py-gutter-sm rounded-full transition-colors duration-state-change shrink-0',
                isSelected
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:bg-surface-container',
              ].join(' ')}
            >
              <span className="font-label text-label-lg">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Product List */}
      <section aria-label="Daftar Produk" className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between px-gutter-xs">
          <h2 className="font-label text-label-md text-on-surface-variant">
            Daftar Produk ({filteredProducts.length})
          </h2>
        </div>

        <div className="bg-surface-container-lowest rounded-lg shadow-card border border-outline-variant/60 overflow-hidden">
          {filteredProducts.length === 0 ? (
            <div className="p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
              <p className="font-title text-title-md text-on-surface">
                {products.length === 0
                  ? 'Belum ada produk tersimpan'
                  : 'Produk tidak ditemukan'}
              </p>
              <p className="font-body text-body-md text-on-surface-variant">
                {products.length === 0
                  ? 'Tambahkan produk sembako atau kue pesanan pertama Anda.'
                  : 'Coba kata kunci atau filter kategori lain.'}
              </p>
              {products.length === 0 && (
                <button
                  type="button"
                  onClick={openAddSheet}
                  className="mt-gutter-xs min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs"
                >
                  <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                  <span>Tambah Produk</span>
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {filteredProducts.map((product) => {
                const stockClass =
                  product.stock === 0
                    ? 'text-expense'
                    : product.stock !== null && product.stock <= product.minStockAlert
                      ? 'text-warning'
                      : 'text-on-surface-variant';

                return (
                  <li
                    key={product.id}
                    className="px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md"
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      <MediaThumb
                        src={product.imageUrl}
                        alt={product.name}
                        fallbackKind={product.type}
                        className="w-14 h-14 rounded-sm border border-outline-variant/60 shrink-0"
                        iconClassName="w-6 h-6"
                      />
                      <div className="min-w-0 flex flex-col gap-gutter-xs">
                        <p className="font-title text-title-md text-on-surface leading-snug">
                          {product.name}
                        </p>
                        <div className="flex items-center gap-gutter-sm flex-wrap">
                          <span
                            className={[
                              'inline-block px-gutter-sm py-0.5 rounded-full font-label text-label-sm',
                              product.type === 'sembako'
                                ? 'bg-primary-container text-on-primary-container'
                                : 'bg-warning-container text-on-warning-container',
                            ].join(' ')}
                          >
                            {product.type === 'sembako' ? 'Sembako' : 'Kue'}
                          </span>
                          <span className="font-label text-label-md text-primary tabular-nums">
                            {formatRupiah(product.price)}
                          </span>
                          {product.type === 'sembako' &&
                            product.stock !== null && (
                              <span
                                className={[
                                  'font-label text-label-sm tabular-nums',
                                  stockClass,
                                ].join(' ')}
                              >
                                • Stok: {product.stock}
                              </span>
                            )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label={`Edit ${product.name}`}
                      onClick={() => openEditSheet(product)}
                      className="w-11 h-11 rounded-md bg-surface-container text-on-surface hover:bg-primary-container hover:text-primary active:scale-95 transition-colors duration-state-change inline-flex items-center justify-center shrink-0"
                    >
                      <Pencil className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Bottom Sheet: Tambah / Edit Produk */}
      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editingId ? 'Edit Produk' : 'Tambah Produk'}
      >
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">
            Foto Produk
          </span>
          <label className="cursor-pointer rounded-md border-2 border-dashed border-outline-variant bg-surface-container-low hover:border-primary/60 p-gutter-md flex items-center gap-gutter-md transition-colors duration-state-change">
            {formImage ? (
              <MediaThumb
                src={formImage}
                alt="Preview foto produk"
                fallbackKind={formCategory}
                className="w-14 h-14 rounded-sm shrink-0"
                iconClassName="w-6 h-6"
              />
            ) : (
              <div className="w-14 h-14 rounded-sm bg-primary-container text-primary flex items-center justify-center shrink-0">
                <ImagePlus className="w-6 h-6" strokeWidth={2} aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0">
              <p className="font-title text-title-md text-on-surface">
                Unggah Foto Produk
              </p>
              <p className="font-label text-label-sm text-on-surface-variant">
                Ketuk untuk pilih foto dari galeri
              </p>
            </div>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handleImageFile}
            />
          </label>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="prod-name-input"
            className="font-label text-label-md text-on-surface"
          >
            Nama Produk
          </label>
          <input
            id="prod-name-input"
            type="text"
            value={formName}
            onChange={(event) => setFormName(event.target.value)}
            placeholder="Contoh: Beras Pandan 5 kg"
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface focus:border-primary focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">
            Kategori
          </span>
          <div className="grid grid-cols-2 gap-gutter-sm">
            {(['sembako', 'kue'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFormCategory(cat)}
                className={[
                  'min-h-[48px] rounded-md font-label text-label-lg transition-colors duration-state-change',
                  formCategory === cat
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface',
                ].join(' ')}
              >
                {cat === 'sembako' ? 'Sembako' : 'Kue'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="prod-desc-input"
            className="font-label text-label-md text-on-surface"
          >
            Deskripsi Singkat
          </label>
          <input
            id="prod-desc-input"
            type="text"
            value={formDesc}
            onChange={(event) => setFormDesc(event.target.value)}
            placeholder="Contoh: Pulen wangi kemasan karung rapi"
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:ring-primary"
          />
        </div>

        <div
          className={[
            'grid gap-gutter-md',
            formCategory === 'sembako' ? 'grid-cols-2' : 'grid-cols-1',
          ].join(' ')}
        >
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="prod-price-input"
              className="font-label text-label-md text-on-surface"
            >
              Harga Jual (Rp)
            </label>
            <input
              id="prod-price-input"
              type="number"
              inputMode="numeric"
              min={0}
              value={formPrice}
              onChange={(event) => setFormPrice(event.target.value)}
              placeholder="74000"
              className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums text-on-surface focus:border-primary focus:ring-primary"
            />
          </div>

          {formCategory === 'sembako' && (
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="prod-stock-input"
                className="font-label text-label-md text-on-surface"
              >
                Stok Awal
              </label>
              <input
                id="prod-stock-input"
                type="number"
                inputMode="numeric"
                min={0}
                value={formStock}
                onChange={(event) => setFormStock(event.target.value)}
                placeholder="12"
                className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums text-on-surface focus:border-primary focus:ring-primary"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-gutter-md pt-gutter-xs">
          <button
            type="button"
            disabled={!editingId}
            onClick={handleDelete}
            className={[
              'min-h-[52px] rounded-md border border-expense bg-surface-container-lowest text-expense font-label text-label-lg transition-colors duration-state-change',
              editingId
                ? 'hover:bg-expense-container/40'
                : 'opacity-40 cursor-not-allowed',
            ].join(' ')}
          >
            Hapus Produk
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="min-h-[52px] rounded-md bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg shadow-sm transition-colors duration-state-change"
          >
            {editingId ? 'Simpan Perubahan' : 'Simpan Produk'}
          </button>
        </div>
      </BottomSheet>
    </SubPageLayout>
  );
}
