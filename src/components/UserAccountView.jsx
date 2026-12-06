import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  LogOut,
  Package,
  Printer,
  RotateCcw,
  ShoppingBag,
  User
} from 'lucide-react';
import { authService } from '../lib/authService';
import { dbService } from '../lib/dataService';

export function UserAccountView({
  authSession,
  orders,
  rmas,
  statusBadge,
  formatIDR,
  onNavigate,
  onProfileUpdated,
  onDataReload,
  onSelectInvoice,
  onLogout,
  notify
}) {
  const [tab, setTab] = useState('orders'); // 'orders' | 'rma' | 'profile'
  const [profileForm, setProfileForm] = useState({
    full_name: authSession.profile.full_name || '',
    phone: authSession.profile.phone || '',
    tier: authSession.profile.tier || 'Reguler',
    address: authSession.profile.address || ''
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [rmaForm, setRmaForm] = useState({
    order_code: '',
    product_name: '',
    issue_desc: ''
  });
  const [submittingRma, setSubmittingRma] = useState(false);

  useEffect(() => {
    setProfileForm({
      full_name: authSession.profile.full_name || '',
      phone: authSession.profile.phone || '',
      tier: authSession.profile.tier || 'Reguler',
      address: authSession.profile.address || ''
    });
  }, [authSession]);

  const userOrders = orders.filter((o) => {
    if (o.user_id && o.user_id === authSession.user.id) return true;
    const userPhone = (authSession.profile.phone || '').trim();
    if (userPhone && o.customer_phone === userPhone) return true;
    return false;
  });

  const userRmas = rmas.filter((r) => {
    if (r.user_id && r.user_id === authSession.user.id) return true;
    const userOrderCodes = new Set(userOrders.map((o) => o.order_code));
    return userOrderCodes.has(r.order_code);
  });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await authService.updateUserProfile(authSession.user.id, profileForm);
      onProfileUpdated(updated);
      notify('Profil akun berhasil diperbarui');
    } catch (err) {
      notify('Gagal memperbarui profil: ' + err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSubmitRma = async (e) => {
    e.preventDefault();
    setSubmittingRma(true);
    try {
      await dbService.saveRma({
        user_id: authSession.user.id,
        order_code: rmaForm.order_code.trim(),
        customer_name: authSession.profile.full_name || authSession.profile.email,
        product_name: rmaForm.product_name.trim(),
        issue_desc: rmaForm.issue_desc.trim()
      });
      setRmaForm({ order_code: '', product_name: '', issue_desc: '' });
      await onDataReload();
      notify('Klaim garansi RMA berhasil diajukan');
    } catch (err) {
      notify('Gagal mengajukan klaim RMA: ' + err.message, 'error');
    } finally {
      setSubmittingRma(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Katalog Toko
            </button>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {authSession.profile.full_name || 'Akun Pelanggan'}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span>{authSession.profile.email}</span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-800">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Terverifikasi
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 text-sm font-medium text-rose-800 hover:bg-rose-100"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Keluar
          </button>
        </div>

        <nav aria-label="Menu akun pelanggan" className="border-t border-slate-100 bg-white">
          <div className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-medium ${
                tab === 'orders'
                  ? 'border-blue-700 text-blue-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Pesanan Saya ({userOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('rma')}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-medium ${
                tab === 'rma'
                  ? 'border-blue-700 text-blue-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Klaim Garansi ({userRmas.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('profile')}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-medium ${
                tab === 'profile'
                  ? 'border-blue-700 text-blue-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="h-4 w-4" aria-hidden="true" />
              Profil & Alamat
            </button>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {tab === 'orders' && (
          <div className="space-y-4">
            {userOrders.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                <Package className="mx-auto mb-3 h-8 w-8 text-slate-400" aria-hidden="true" />
                <h2 className="text-base font-semibold text-slate-900">Belum ada pesanan tercatat</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Pesanan yang Anda buat saat masuk dengan akun ini akan muncul otomatis di sini.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Belanja Sparepart Sekarang
                </button>
              </div>
            ) : (
              userOrders.map((o) => (
                <div
                  key={o.id}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {o.order_code}
                      </span>
                      <p className="text-xs text-slate-600">
                        {new Date(o.created_at).toLocaleString('id-ID')}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        statusBadge[o.status] || 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      {o.status}
                    </span>
                  </div>
                  <div className="my-3 space-y-1 text-sm">
                    {(o.items || []).map((it, idx) => (
                      <div key={idx} className="flex justify-between text-slate-700">
                        <span>
                          {it.product_name} (x{it.qty})
                        </span>
                        <span className="font-medium text-slate-900">{formatIDR(it.subtotal)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                    <div className="text-sm font-bold text-slate-900">
                      Total: {formatIDR(o.total_amount)}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectInvoice(o)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                    >
                      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                      Lihat Nota
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'rma' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSubmitRma}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5"
            >
              <h2 className="text-base font-bold text-slate-900">Ajukan Klaim Garansi</h2>
              <div>
                <label htmlFor="user-rma-code" className="mb-1 block text-xs font-semibold text-slate-700">
                  Kode Pesanan
                </label>
                <input
                  id="user-rma-code"
                  type="text"
                  required
                  placeholder="#FWP-..."
                  value={rmaForm.order_code}
                  onChange={(e) => setRmaForm({ ...rmaForm, order_code: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="user-rma-product" className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Sparepart
                </label>
                <input
                  id="user-rma-product"
                  type="text"
                  required
                  placeholder="Contoh: LCD Samsung A55"
                  value={rmaForm.product_name}
                  onChange={(e) => setRmaForm({ ...rmaForm, product_name: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="user-rma-issue" className="mb-1 block text-xs font-semibold text-slate-700">
                  Deskripsi Keluhan
                </label>
                <textarea
                  id="user-rma-issue"
                  required
                  rows={3}
                  placeholder="Jelaskan kendala sebelum pemasangan lem"
                  value={rmaForm.issue_desc}
                  onChange={(e) => setRmaForm({ ...rmaForm, issue_desc: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submittingRma}
                className="min-h-[44px] w-full rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 disabled:bg-slate-400"
              >
                {submittingRma ? 'Mengirim...' : 'Kirim Pengajuan Garansi'}
              </button>
            </form>

            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
              <h2 className="mb-4 text-base font-bold text-slate-900">Riwayat Klaim RMA Saya</h2>
              {userRmas.length === 0 ? (
                <p className="text-sm text-slate-600">
                  Belum ada pengajuan garansi RMA dari akun Anda.
                </p>
              ) : (
                <div className="space-y-3">
                  {userRmas.map((r) => (
                    <div key={r.id} className="rounded-lg border border-slate-200 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {r.rma_code} ({r.order_code})
                        </span>
                        <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800">
                          {r.status}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900">{r.product_name}</p>
                      <p className="text-xs text-slate-600">{r.issue_desc}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-xl space-y-4 rounded-xl border border-slate-200 bg-white p-6"
          >
            <h2 className="text-base font-bold text-slate-900">Pengaturan Profil Pelanggan</h2>
            <div>
              <label htmlFor="prof-name" className="mb-1 block text-xs font-semibold text-slate-700">
                Nama Lengkap / Konter
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={profileForm.full_name}
                onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-phone" className="mb-1 block text-xs font-semibold text-slate-700">
                  Nomor WhatsApp
                </label>
                <input
                  id="prof-phone"
                  type="text"
                  required
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-tier" className="mb-1 block text-xs font-semibold text-slate-700">
                  Jenis Akun
                </label>
                <select
                  id="prof-tier"
                  value={profileForm.tier}
                  onChange={(e) => setProfileForm({ ...profileForm, tier: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="Reguler">Reguler</option>
                  <option value="Teknisi Konter">Teknisi Konter</option>
                  <option value="Grosir">Grosir</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="prof-address" className="mb-1 block text-xs font-semibold text-slate-700">
                Alamat Pengiriman Default
              </label>
              <textarea
                id="prof-address"
                rows={3}
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                className="w-full rounded-lg border border-slate-300 p-3 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="min-h-[44px] rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 disabled:bg-slate-400"
            >
              {savingProfile ? 'Menyimpan...' : 'Simpan Perubahan Profil'}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
