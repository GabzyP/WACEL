import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, ensureDatabaseSeeded } from '@/db';
import { resetSeedPromiseForTest } from '@/db/seed';
import {
  applyDirectQuantityInput,
  applyStepperStep,
  deriveActiveMode,
  getStepperControlState,
} from '@/lib/etalaseStepper';
import { getAvatarInitial } from '@/lib/format';
import {
  calculateTodaySummary,
  calculateTotalAssets,
  createCategory,
  createDebt,
  createProduct,
  deleteCategory,
  deleteDebt,
  deleteProduct,
  deleteTransaction,
  editTransaction,
  exportBackupJson,
  recordAssetTransfer,
  recordBrilinkTransaction,
  recordCakeOrder,
  recordDebtPayment,
  recordPulsaSale,
  recordSembakoStockIn,
  recordSembakoStockOut,
  restoreBackupJson,
  updateAssetConfig,
  updateBusinessSettings,
  updateProfileSettings,
} from '@/services';

async function resetWithCleanFixtures() {
  await db.transaction(
    'rw',
    [
      db.settings,
      db.assets,
      db.categories,
      db.products,
      db.transactions,
      db.debts,
      db.sync_queue,
    ],
    async () => {
      await Promise.all([
        db.settings.clear(),
        db.assets.clear(),
        db.categories.clear(),
        db.products.clear(),
        db.transactions.clear(),
        db.debts.clear(),
        db.sync_queue.clear(),
      ]);

      await db.settings.put({
        id: 'app',
        ownerName: 'Pengguna',
        greetingName: 'Pengguna',
        phone: '',
        businessName: 'Usaha Saya',
        businessAddress: '',
        openHours: '',
        activeBusinessLines: {
          sembako: true,
          kue: true,
          pulsa: true,
          brilink: true,
        },
        pinHash: 'hash-test',
        textSize: 'normal',
        darkMode: false,
        autoLockMinutes: 15,
        lastBackupAt: null,
        seeded: true,
      });

      await db.assets.bulkPut([
        {
          id: 'cash',
          name: 'Cash',
          subtitle: 'Uang tunai di laci',
          maskedAccount: '',
          initialBalance: 3000000,
          currentBalance: 3000000,
          order: 1,
        },
        {
          id: 'bri',
          name: 'BRI',
          subtitle: 'BRI ••••1234',
          maskedAccount: 'BRI ••••1234',
          initialBalance: 10000000,
          currentBalance: 10000000,
          order: 2,
        },
        {
          id: 'jolona',
          name: 'JOLONA',
          subtitle: 'Saldo aplikasi pulsa',
          maskedAccount: '',
          initialBalance: 2000000,
          currentBalance: 2000000,
          order: 3,
        },
      ]);

      await db.products.bulkPut([
        {
          id: 'prod-beras',
          categoryId: 'cat-sembako',
          type: 'sembako',
          name: 'Beras Pandan 5 kg',
          description: 'Pulen wangi',
          price: 74000,
          stock: 10,
          minStockAlert: 5,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
        {
          id: 'prod-telur',
          categoryId: 'cat-sembako',
          type: 'sembako',
          name: 'Telur Ayam 1 kg',
          description: 'Segar',
          price: 28000,
          stock: 20,
          minStockAlert: 5,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
        {
          id: 'prod-bolu',
          categoryId: 'cat-kue',
          type: 'kue',
          name: 'Bolu Pandan Keju',
          description: 'Made to order',
          price: 75000,
          stock: null,
          minStockAlert: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      ]);
    },
  );
}

describe('WACEL Core Financial Logic & Atomic Rollback', () => {
  beforeEach(async () => {
    await resetWithCleanFixtures();
  });

  it('memotong stok & menambah saldo aset saat Stok Keluar multi-item, lalu rollback akurat saat dihapus', async () => {
    const tx = await recordSembakoStockOut({
      items: [
        {
          productId: 'prod-beras',
          productName: 'Beras Pandan 5 kg',
          quantity: 2,
          unitPrice: 74000,
        },
        {
          productId: 'prod-telur',
          productName: 'Telur Ayam 1 kg',
          quantity: 1,
          unitPrice: 28000,
        },
      ],
      assetId: 'cash',
    });

    expect((await db.products.get('prod-beras'))?.stock).toBe(8);
    expect((await db.products.get('prod-telur'))?.stock).toBe(19);
    expect((await db.assets.get('cash'))?.currentBalance).toBe(3176000);

    // Edit nominal menjadi 180000
    await editTransaction(tx.id, { amount: 180000 });
    expect((await db.assets.get('cash'))?.currentBalance).toBe(3180000);

    // Hapus transaksi -> rollback stok & saldo Cash ke semula
    await deleteTransaction(tx.id);
    expect((await db.products.get('prod-beras'))?.stock).toBe(10);
    expect((await db.products.get('prod-telur'))?.stock).toBe(20);
    expect((await db.assets.get('cash'))?.currentBalance).toBe(3000000);
  });

  it('menambah stok & memotong aset sesuai nominal struk manual saat Stok Masuk', async () => {
    await recordSembakoStockIn({
      items: [
        {
          productId: 'prod-beras',
          productName: 'Beras Pandan 5 kg',
          quantity: 5,
          unitPrice: 74000,
        },
      ],
      totalReceiptAmount: 325000,
      assetId: 'cash',
      note: 'Struk Agen Makmur',
    });

    expect((await db.products.get('prod-beras'))?.stock).toBe(15);
    expect((await db.assets.get('cash'))?.currentBalance).toBe(2675000);

    const summary = calculateTodaySummary(await db.transactions.toArray());
    expect(summary.netProfit).toBe(-325000);
    expect(summary.expenseToday).toBe(325000);
  });

  it('mencatat Pesanan Kue (DP/Lunas) tanpa mengubah stok kue (tetap null)', async () => {
    await recordCakeOrder({
      productId: 'prod-bolu',
      productName: 'Bolu Pandan Keju',
      customerName: 'Ibu Dewi',
      quantity: 2,
      pickupDate: '2026-12-12',
      totalPrice: 150000,
      dpAmount: 50000,
      receiverAssetId: 'bri',
    });

    expect((await db.products.get('prod-bolu'))?.stock).toBeNull();
    expect((await db.assets.get('bri'))?.currentBalance).toBe(10050000);
    const summary = calculateTodaySummary(await db.transactions.toArray());
    expect(summary.netProfit).toBe(50000);
  });

  it('menghitung BRILink Tarik Tunai & Transfer otomatis (pindah BRI<->Cash + Fee sebagai laba)', async () => {
    // Tarik Tunai 500rb, Fee 5rb masuk Cash: BRI +500rb, Cash -495rb, Laba +5rb
    await recordBrilinkTransaction({
      service: 'Tarik Tunai',
      nominal: 500000,
      fee: 5000,
      feeAssetId: 'cash',
      note: 'Ibu Rina',
    });

    expect((await db.assets.get('bri'))?.currentBalance).toBe(10500000);
    expect((await db.assets.get('cash'))?.currentBalance).toBe(2505000);

    // Transfer 700rb, Fee 10rb masuk Cash: BRI -700rb, Cash +710rb, Laba +10rb
    await recordBrilinkTransaction({
      service: 'Transfer',
      nominal: 700000,
      fee: 10000,
      feeAssetId: 'cash',
      note: 'Pak Hendra',
    });

    expect((await db.assets.get('bri'))?.currentBalance).toBe(9800000);
    expect((await db.assets.get('cash'))?.currentBalance).toBe(3215000);

    const summary = calculateTodaySummary(await db.transactions.toArray());
    expect(summary.netProfit).toBe(15000);
    expect(summary.incomeToday).toBe(15000);
    expect(summary.expenseToday).toBe(0);
  });

  it('menghitung Penjualan Pulsa JOLONA: JOLONA -modal, Cash +jual, Laba = jual - modal', async () => {
    await recordPulsaSale({
      buyer: 'Bu Rina',
      costAmount: 50250,
      sellPrice: 52500,
      receiverAssetId: 'cash',
    });

    expect((await db.assets.get('jolona'))?.currentBalance).toBe(1949750);
    expect((await db.assets.get('cash'))?.currentBalance).toBe(3052500);

    const summary = calculateTodaySummary(await db.transactions.toArray());
    expect(summary.netProfit).toBe(2250);
  });

  it('memastikan Pindahkan Saldo bersifat netral terhadap Laba/Rugi Bersih Hari Ini', async () => {
    await recordAssetTransfer({
      fromAssetId: 'bri',
      toAssetId: 'jolona',
      nominal: 500000,
    });

    expect((await db.assets.get('bri'))?.currentBalance).toBe(9500000);
    expect((await db.assets.get('jolona'))?.currentBalance).toBe(2500000);
    expect(calculateTotalAssets(await db.assets.toArray())).toBe(15000000);

    const summary = calculateTodaySummary(await db.transactions.toArray());
    expect(summary.netProfit).toBe(0);
    expect(summary.incomeToday).toBe(0);
    expect(summary.expenseToday).toBe(0);
  });

  it('mencatat & rollback pembayaran Piutang serta menghitung ulang saat Saldo Awal diubah', async () => {
    const debt = await createDebt({
      type: 'piutang',
      personName: 'Pak Agus',
      totalAmount: 175000,
      note: 'Kasbon beras',
    });

    const { transaction } = await recordDebtPayment({
      debtId: debt.id,
      amount: 175000,
      assetId: 'cash',
    });

    expect((await db.debts.get(debt.id))?.status).toBe('lunas');
    expect((await db.assets.get('cash'))?.currentBalance).toBe(3175000);

    // Ubah saldo awal Cash dari 3.000.000 -> 4.000.000 -> currentBalance harus jadi 4.175.000
    await updateAssetConfig('cash', { initialBalance: 4000000 });
    expect((await db.assets.get('cash'))?.currentBalance).toBe(4175000);

    // Hapus transaksi bayar kasbon -> status piutang kembali belum_lunas & Cash kembali 4.000.000
    await deleteTransaction(transaction.id);
    expect((await db.debts.get(debt.id))?.status).toBe('belum_lunas');
    expect((await db.debts.get(debt.id))?.paidAmount).toBe(0);
    expect((await db.assets.get('cash'))?.currentBalance).toBe(4000000);
  });

  it('mengekspor dan memulihkan cadangan JSON secara penuh & atomik', async () => {
    await recordPulsaSale({
      buyer: 'Pak Budi',
      costAmount: 20000,
      sellPrice: 22000,
      receiverAssetId: 'cash',
    });

    const backupJson = await exportBackupJson();

    // Hapus semua data lalu restore
    await db.transactions.clear();
    await db.assets.clear();
    expect(await db.transactions.count()).toBe(0);

    await restoreBackupJson(backupJson);
    expect(await db.transactions.count()).toBe(1);
    expect((await db.assets.get('cash'))?.currentBalance).toBe(3022000);
    expect((await db.assets.get('jolona'))?.currentBalance).toBe(1980000);
  });

  it('dapat membaca products dan categories terurut berdasarkan createdAt tanpa error indeks', async () => {
    const productsByCreatedAt = await db.products.orderBy('createdAt').toArray();
    expect(productsByCreatedAt.length).toBe(3);

    await db.categories.put({
      id: 'cat-sembako',
      name: 'Sembako',
      type: 'sembako',
      icon: 'shopping-basket',
      createdAt: Date.now(),
    });
    const categoriesByCreatedAt = await db.categories
      .orderBy('createdAt')
      .toArray();
    expect(categoriesByCreatedAt.length).toBe(1);
  });

  it('menginisialisasi database baru dalam keadaan bersih tanpa data dummy (saldo 0 & Pengguna)', async () => {
    await db.transaction(
      'rw',
      [
        db.settings,
        db.assets,
        db.categories,
        db.products,
        db.transactions,
        db.debts,
      ],
      async () => {
        await Promise.all([
          db.settings.clear(),
          db.assets.clear(),
          db.categories.clear(),
          db.products.clear(),
          db.transactions.clear(),
          db.debts.clear(),
        ]);
      },
    );

    resetSeedPromiseForTest();
    await ensureDatabaseSeeded();

    const settings = await db.settings.get('app');
    expect(settings?.ownerName).toBe('Pengguna');
    expect(settings?.greetingName).toBe('Pengguna');
    expect(settings?.businessName).toBe('Usaha Saya');
    expect(getAvatarInitial(settings?.greetingName ?? '')).toBe('P');

    const assets = await db.assets.orderBy('order').toArray();
    expect(assets.map((a) => a.id)).toEqual(['cash', 'bri', 'jolona']);
    for (const asset of assets) {
      expect(asset.initialBalance).toBe(0);
      expect(asset.currentBalance).toBe(0);
    }

    expect(await db.products.count()).toBe(0);
    expect(await db.transactions.count()).toBe(0);
    expect(await db.debts.count()).toBe(0);
  });

  it('menyimpan recordedById dan recordedByName pada transaksi sesuai profil pengguna aktif', async () => {
    await db.settings.update('app', {
      userId: 'user-family-1',
    });
    await updateProfileSettings({
      ownerName: 'Kakak Rina',
      phone: '081200001111',
    });

    const tx = await recordPulsaSale({
      buyer: 'Pelanggan',
      costAmount: 10000,
      sellPrice: 12000,
      receiverAssetId: 'cash',
    });

    expect(tx.recordedById).toBe('user-family-1');
    expect(tx.recordedByName).toBe('Kakak Rina');

    const stored = await db.transactions.get(tx.id);
    expect(stored?.recordedById).toBe('user-family-1');
    expect(stored?.recordedByName).toBe('Kakak Rina');
  });

  it('mencatat seluruh operasi lokal (create, update, delete) ke sync_queue untuk businesses, assets, categories, products, transactions, dan debts', async () => {
    await db.settings.update('app', {
      userId: 'user-1',
      businessId: 'biz-1',
    });

    await updateBusinessSettings({
      businessName: 'Warung Keluarga',
      businessAddress: 'Jl. Utama 1',
      openHours: '07.00 - 20.00',
      activeBusinessLines: {
        sembako: true,
        kue: true,
        pulsa: true,
        brilink: true,
      },
    });
    await updateAssetConfig('cash', { initialBalance: 3500000 });

    const cat = await createCategory({ name: 'Jajanan', type: 'sembako' });
    await deleteCategory(cat.id);

    const prod = await createProduct({
      name: 'Gula Pasir 1 kg',
      type: 'sembako',
      description: 'Manis',
      price: 17000,
      stock: 10,
    });
    await deleteProduct(prod.id);

    const tx = await recordAssetTransfer({
      fromAssetId: 'bri',
      toAssetId: 'cash',
      nominal: 100000,
    });
    await deleteTransaction(tx.id);

    const debt = await createDebt({
      type: 'piutang',
      personName: 'Pelanggan A',
      totalAmount: 50000,
    });
    await deleteDebt(debt.id);

    const queue = await db.sync_queue.orderBy('id').toArray();
    const ops = queue.map((q) => `${q.table}:${q.operation}`);

    expect(ops).toContain('businesses:upsert');
    expect(ops).toContain('assets:upsert');
    expect(ops).toContain('categories:upsert');
    expect(ops).toContain('categories:delete');
    expect(ops).toContain('products:upsert');
    expect(ops).toContain('products:delete');
    expect(ops).toContain('transactions:upsert');
    expect(ops).toContain('transactions:delete');
    expect(ops).toContain('debts:upsert');
    expect(ops).toContain('debts:delete');
  });

  it('menjaga mode Stok Masuk & Stok Keluar Etalase tanpa bug perpindahan mode lintas 0 serta mendukung input langsung', () => {
    // 1. Mode netral (null): stok 0 -> tombol '-' nonaktif, '+' aktif memulai mode 'in'
    let deltas: Record<string, number> = {};
    expect(deriveActiveMode(deltas)).toBeNull();
    expect(getStepperControlState(0, 0, null).isMinusDisabled).toBe(true);
    expect(getStepperControlState(0, 0, null).isPlusDisabled).toBe(false);

    // Tambah stok masuk untuk barang Habis (stok 0) sebanyak 2 -> activeMode 'in'
    deltas = applyStepperStep(deltas, 'prod-habis', 0, 1);
    deltas = applyStepperStep(deltas, 'prod-habis', 0, 1);
    expect(deltas['prod-habis']).toBe(2);
    expect(deriveActiveMode(deltas)).toBe('in');

    // Tombol '-' tetap aktif meski stok 0 karena delta > 0, lalu berhenti di 0 (tidak lewat negatif)
    expect(getStepperControlState(2, 0, 'in').isMinusDisabled).toBe(false);
    deltas = applyStepperStep(deltas, 'prod-habis', 0, -1);
    expect(deltas['prod-habis']).toBe(1);
    expect(deriveActiveMode(deltas)).toBe('in');
    deltas = applyStepperStep(deltas, 'prod-habis', 0, -1);
    expect(deltas['prod-habis']).toBeUndefined();
    expect(deriveActiveMode(deltas)).toBeNull();

    // 2. Mode 'out': kurangi stok barang berstok 3 hingga batas -3, lalu klik '+' hanya kembali ke 0
    deltas = applyStepperStep(deltas, 'prod-a', 3, -1);
    deltas = applyStepperStep(deltas, 'prod-a', 3, -1);
    deltas = applyStepperStep(deltas, 'prod-a', 3, -1);
    deltas = applyStepperStep(deltas, 'prod-a', 3, -1); // clamped di -3
    expect(deltas['prod-a']).toBe(-3);
    expect(deriveActiveMode(deltas)).toBe('out');
    expect(getStepperControlState(-3, 3, 'out').isMinusDisabled).toBe(true);
    expect(getStepperControlState(-3, 3, 'out').isPlusDisabled).toBe(false);

    // Produk lain di mode 'out' yang masih 0 tidak boleh klik '+' (mencegah pindah mode)
    expect(getStepperControlState(0, 5, 'out').isPlusDisabled).toBe(true);
    deltas = applyStepperStep(deltas, 'prod-b', 5, 1);
    expect(deltas['prod-b']).toBeUndefined();

    // Input langsung N di mode 'out' ter-clamp ke -min(N, stokTersedia)
    deltas = applyDirectQuantityInput(deltas, 'prod-b', 5, 12, 'out');
    expect(deltas['prod-b']).toBe(-5);
    expect(deriveActiveMode(deltas)).toBe('out');

    // Input langsung N di mode netral memulai mode 'in' (+N)
    deltas = {};
    deltas = applyDirectQuantityInput(deltas, 'prod-habis', 0, 15, null);
    expect(deltas['prod-habis']).toBe(15);
    expect(deriveActiveMode(deltas)).toBe('in');
  });
});
