import { useState } from 'react';
import { AlertTriangle, Info, Pencil } from 'lucide-react';
import { SubPageLayout } from '@/components/layout/SubPageLayout';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { MediaThumb } from '@/components/ui/MediaThumb';
import { ToastNotice } from '@/components/ui/ToastNotice';
import { ASSET_CARDS_MOCK, type AssetId } from '@/data/mockData';
import { formatRupiah } from '@/lib/format';
import { useToast } from '@/lib/useToast';

interface ManagedAsset {
  id: AssetId;
  name: string;
  subtitle: string;
  maskedAccount: string;
  hasMaskedAccount: boolean;
  initialBalance: number;
  imageUrl: string;
}

const INITIAL_ASSETS: ManagedAsset[] = [
  {
    id: 'cash',
    name: 'Cash',
    subtitle: 'Uang tunai di laci',
    maskedAccount: '',
    hasMaskedAccount: false,
    initialBalance: 3040000,
    imageUrl: ASSET_CARDS_MOCK[0].imageUrl,
  },
  {
    id: 'bri',
    name: 'BRI',
    subtitle: 'BRI ••••1234',
    maskedAccount: 'BRI ••••1234',
    hasMaskedAccount: true,
    initialBalance: 13200000,
    imageUrl: ASSET_CARDS_MOCK[1].imageUrl,
  },
  {
    id: 'jolona',
    name: 'JOLONA',
    subtitle: 'Saldo aplikasi pulsa',
    maskedAccount: '',
    hasMaskedAccount: false,
    initialBalance: 2225000,
    imageUrl: ASSET_CARDS_MOCK[2].imageUrl,
  },
];

export function KelolaAsetPage() {
  const [assets, setAssets] = useState<ManagedAsset[]>(INITIAL_ASSETS);
  const [editingAsset, setEditingAsset] = useState<ManagedAsset | null>(null);
  const [formName, setFormName] = useState('');
  const [formMasked, setFormMasked] = useState('');
  const [formInitial, setFormInitial] = useState('');
  const { toastMessage, showToast } = useToast();

  const openEdit = (asset: ManagedAsset) => {
    setEditingAsset(asset);
    setFormName(asset.name);
    setFormMasked(asset.maskedAccount);
    setFormInitial(String(asset.initialBalance));
  };

  const handleSave = () => {
    if (!editingAsset) return;
    const parsedInitial = Math.max(0, Number(formInitial) || 0);
    setAssets((prev) =>
      prev.map((item) =>
        item.id === editingAsset.id
          ? {
              ...item,
              name: formName.trim() || item.name,
              maskedAccount: item.hasMaskedAccount
                ? formMasked.trim() || item.maskedAccount
                : '',
              subtitle: item.hasMaskedAccount
                ? formMasked.trim() || item.maskedAccount
                : item.subtitle,
              initialBalance: parsedInitial,
            }
          : item,
      ),
    );
    setEditingAsset(null);
    showToast('Pengaturan aset disimpan (simulasi)');
  };

  return (
    <SubPageLayout title="Kelola Aset">
      <ToastNotice message={toastMessage} />

      {/* Helper Warning */}
      <div className="bg-warning-container rounded-md px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
        <AlertTriangle
          className="w-4 h-4 text-on-warning-container shrink-0 mt-0.5"
          strokeWidth={2}
          aria-hidden="true"
        />
        <p className="font-label text-label-md text-on-warning-container">
          Mengubah Saldo Awal akan menghitung ulang Total Semua Aset secara
          otomatis.
        </p>
      </div>

      {/* Exact 3 Asset Cards: Cash, BRI ••••1234, JOLONA */}
      <section aria-label="Daftar Aset" className="flex flex-col gap-gutter-md">
        {assets.map((asset) => (
          <article
            key={asset.id}
            className="bg-surface-container-lowest rounded-lg p-gutter-lg shadow-card border border-outline-variant/60 flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md min-w-0">
                <MediaThumb
                  src={asset.imageUrl}
                  alt={asset.name}
                  fallbackKind={asset.id}
                  className="w-11 h-11 rounded-md border border-outline-variant/60 shrink-0"
                  iconClassName="w-5 h-5"
                />
                <div className="min-w-0">
                  <h2 className="font-title text-title-lg text-on-surface">
                    {asset.name}
                  </h2>
                  <p className="font-label text-label-md text-on-surface-variant tabular-nums">
                    {asset.subtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openEdit(asset)}
                className="min-h-[44px] px-gutter-md rounded-md bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary transition-colors duration-state-change font-label text-label-md inline-flex items-center gap-gutter-xs shrink-0"
              >
                <Pencil className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                <span>Edit</span>
              </button>
            </div>

            <div className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-variant">
                Saldo Awal
              </span>
              <span className="font-title text-title-md text-on-surface tabular-nums">
                {formatRupiah(asset.initialBalance)}
              </span>
            </div>
          </article>
        ))}
      </section>

      {/* Bottom Sheet: Edit Aset */}
      <BottomSheet
        open={editingAsset !== null}
        onClose={() => setEditingAsset(null)}
        title="Edit Aset"
      >
        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="aset-name-input"
            className="font-label text-label-md text-on-surface"
          >
            Nama Tampilan Aset
          </label>
          <input
            id="aset-name-input"
            type="text"
            value={formName}
            onChange={(event) => setFormName(event.target.value)}
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg focus:border-primary focus:ring-primary"
          />
        </div>

        {editingAsset?.hasMaskedAccount && (
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="aset-masked-input"
              className="font-label text-label-md text-on-surface"
            >
              Label Nomor Rekening
            </label>
            <input
              id="aset-masked-input"
              type="text"
              value={formMasked}
              onChange={(event) => setFormMasked(event.target.value)}
              placeholder="BRI ••••1234"
              className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg tabular-nums focus:border-primary focus:ring-primary"
            />
          </div>
        )}

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="aset-initial-input"
            className="font-label text-label-md text-on-surface"
          >
            Saldo Awal (Rp)
          </label>
          <input
            id="aset-initial-input"
            type="number"
            inputMode="numeric"
            min={0}
            value={formInitial}
            onChange={(event) => setFormInitial(event.target.value)}
            className="w-full min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-title-md tabular-nums focus:border-primary focus:ring-primary"
          />
        </div>

        <div className="bg-warning-container rounded-md px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
          <Info
            className="w-4 h-4 text-on-warning-container shrink-0 mt-0.5"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p className="font-label text-label-sm text-on-warning-container">
            Mengubah saldo awal akan menghitung ulang Total Semua Aset.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="w-full min-h-[52px] rounded-md bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-lg shadow-sm mt-gutter-xs"
        >
          Simpan Perubahan
        </button>
      </BottomSheet>
    </SubPageLayout>
  );
}
