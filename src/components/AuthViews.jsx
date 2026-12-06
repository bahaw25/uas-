import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Store,
  UserCheck,
  MailCheck,
  KeyRound,
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
  RefreshCw,
  UserPlus
} from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { authService, AuthActionError } from '../lib/authService';

export function UserLoginView({
  onNavigate,
  onLoginSuccess,
  onNeedsVerification,
  currentAuth,
  onLogout,
  notify
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setUnverifiedEmail('');
    setLoading(true);
    try {
      const sessionData = await authService.loginUser({ email, password });
      notify('Berhasil masuk sebagai pelanggan');
      onLoginSuccess(sessionData);
    } catch (err) {
      if (err instanceof AuthActionError && err.code === 'EMAIL_NOT_VERIFIED') {
        setUnverifiedEmail(err.email || email);
      }
      setError(err.message || 'Gagal masuk ke akun pelanggan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto w-full max-w-md">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="mb-6 inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-slate-700 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Katalog Sparepart
        </button>

        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="mb-6">
            <span className="inline-block rounded bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">
              Portal Pelanggan & Teknisi
            </span>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">Masuk Akun User</h1>
            <p className="mt-1 text-sm text-slate-600">
              Masuk dengan akun terverifikasi untuk memantau pesanan dan klaim garansi.
            </p>
          </div>

          {currentAuth?.role === 'admin' && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p className="font-semibold">Anda sedang login sebagai Admin ({currentAuth.profile.email}).</p>
              <p className="mt-1">Keluar terlebih dahulu jika ingin masuk menggunakan akun Pelanggan/User.</p>
              <button
                type="button"
                onClick={onLogout}
                className="mt-2 inline-flex min-h-[36px] items-center rounded-md bg-amber-800 px-3 text-xs font-semibold text-white hover:bg-amber-900"
              >
                Keluar dari Akun Admin
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
                <div>
                  <p>{error}</p>
                  {unverifiedEmail && (
                    <button
                      type="button"
                      onClick={() => onNeedsVerification(unverifiedEmail)}
                      className="mt-2 inline-flex min-h-[36px] items-center rounded-md bg-rose-700 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-800"
                    >
                      Verifikasi Akun Sekarang
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="user-login-email" className="mb-1 block text-xs font-semibold text-slate-700">
                Email Pelanggan
              </label>
              <input
                id="user-login-email"
                type="email"
                required
                autoComplete="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <div>
              <label htmlFor="user-login-password" className="mb-1 block text-xs font-semibold text-slate-700">
                Kata Sandi
              </label>
              <input
                id="user-login-password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:bg-slate-400"
            >
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              {loading ? 'Memeriksa Akun...' : 'Masuk sebagai Pelanggan'}
            </button>
          </form>

          <div className="mt-6 space-y-3 border-t border-slate-200 pt-4 text-center">
            <p className="text-xs text-slate-600">
              Belum punya akun?{' '}
              <button
                type="button"
                onClick={() => onNavigate('/register')}
                className="font-semibold text-blue-700 hover:underline"
              >
                Buat Akun Baru
              </button>
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onNavigate('/admin/login')}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Portal Login Khusus Admin
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function UserRegisterView({ onNavigate, onRegistered, notify }) {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    tier: 'Reguler',
    address: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Kata sandi minimal harus 6 karakter.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Konfirmasi kata sandi tidak sama.');
      return;
    }

    setLoading(true);
    try {
      const result = await authService.registerUser(form);
      if (result.needsVerification) {
        notify('Akun dibuat. Silakan selesaikan verifikasi email.');
        onRegistered({
          email: result.email,
          demoCode: result.demoCode || ''
        });
      } else if (result.session) {
        notify('Akun berhasil dibuat dan aktif.');
        onRegistered({
          email: result.email,
          autoVerifiedSession: result.session
        });
      }
    } catch (err) {
      setError(err.message || 'Gagal membuat akun baru.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto w-full max-w-lg">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="mb-6 inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-slate-700 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Katalog Sparepart
        </button>

        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="mb-6">
            <span className="inline-block rounded bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              Pendaftaran Akun Baru (Wajib Verifikasi)
            </span>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">Buat Akun Pelanggan</h1>
            <p className="mt-1 text-sm text-slate-600">
              Setelah mendaftar, Anda wajib memverifikasi akun melalui email atau kode verifikasi sebelum dapat masuk.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-fullname" className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Lengkap / Nama Konter
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  placeholder="Contoh: Raka Pratama"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label htmlFor="reg-phone" className="mb-1 block text-xs font-semibold text-slate-700">
                  Nomor WhatsApp
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  placeholder="0812xxxxxxxx"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-email" className="mb-1 block text-xs font-semibold text-slate-700">
                  Email Aktif (Untuk Verifikasi)
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="nama@email.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label htmlFor="reg-tier" className="mb-1 block text-xs font-semibold text-slate-700">
                  Jenis Akun
                </label>
                <select
                  id="reg-tier"
                  value={form.tier}
                  onChange={(e) => setForm({ ...form, tier: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                >
                  <option value="Reguler">Pelanggan Reguler</option>
                  <option value="Teknisi Konter">Teknisi Konter</option>
                  <option value="Grosir">Mitra Grosir</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="reg-address" className="mb-1 block text-xs font-semibold text-slate-700">
                Alamat Pengiriman
              </label>
              <textarea
                id="reg-address"
                rows={2}
                placeholder="Nama jalan, nomor rumah/toko, kecamatan, kota"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-password" className="mb-1 block text-xs font-semibold text-slate-700">
                  Kata Sandi (Min. 6 Karakter)
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="Minimal 6 karakter"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label htmlFor="reg-confirm" className="mb-1 block text-xs font-semibold text-slate-700">
                  Ulangi Kata Sandi
                </label>
                <input
                  id="reg-confirm"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="Ketik ulang kata sandi"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:bg-slate-400"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              {loading ? 'Mendaftarkan Akun...' : 'Daftar & Kirim Verifikasi'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-4 text-center text-xs text-slate-600">
            Sudah punya akun terverifikasi?{' '}
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="font-semibold text-blue-700 hover:underline"
            >
              Masuk di Login User
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function VerifyAccountView({
  pendingEmail,
  initialDemoCode,
  verificationNotice,
  onNavigate,
  onVerifiedSuccess,
  notify
}) {
  const [email, setEmail] = useState(pendingEmail || '');
  const [code, setCode] = useState('');
  const [demoCode, setDemoCode] = useState(initialDemoCode || '');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (pendingEmail) setEmail(pendingEmail);
  }, [pendingEmail]);

  useEffect(() => {
    if (initialDemoCode) {
      setDemoCode(initialDemoCode);
    } else if (!isSupabaseConfigured && email) {
      const storedCode = authService.getLocalPendingVerificationCode(email);
      if (storedCode) setDemoCode(storedCode);
    }
  }, [initialDemoCode, email]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const verifiedSession = await authService.verifyUserCode({ email, code });
      notify('Akun berhasil diverifikasi dan siap digunakan.');
      onVerifiedSuccess(verifiedSession);
    } catch (err) {
      setError(err.message || 'Kode verifikasi gagal diperiksa.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setError('');
    setInfo('');
    setResending(true);
    try {
      const res = await authService.resendVerification({ email });
      if (res.mode === 'local' && res.demoCode) {
        setDemoCode(res.demoCode);
        setInfo('Kode verifikasi baru telah dibuat untuk mode lokal.');
      } else {
        setInfo('Email verifikasi baru telah dikirim. Periksa kotak masuk atau folder spam Anda.');
      }
      setCooldown(60);
      notify('Verifikasi dikirim ulang');
    } catch (err) {
      setError(err.message || 'Gagal mengirim ulang verifikasi.');
    } finally {
      setResending(false);
    }
  };

  const handleCheckLinkStatus = async () => {
    setError('');
    setLoading(true);
    try {
      const current = await authService.getCurrentSession();
      if (current && current.isVerified) {
        notify('Email Anda sudah terverifikasi.');
        onVerifiedSuccess(current);
      } else {
        setError('Status akun belum terverifikasi. Silakan klik link di email Anda atau masukkan kode 6 digit.');
      }
    } catch (err) {
      setError(err.message || 'Gagal memeriksa status verifikasi.');
    } finally {
      setLoading(false);
    }
  };

  if (verificationNotice?.status === 'verified') {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-12 text-slate-900">
        <div className="mx-auto w-full max-w-md rounded-xl border border-emerald-200 bg-white p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Email Berhasil Diverifikasi</h1>
          <p className="mt-2 text-sm text-slate-600">
            Akun pelanggan Anda telah aktif dan siap digunakan untuk berbelanja serta melacak pesanan di FW Parts.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/account')}
              className="min-h-[44px] w-full rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Buka Akun Saya
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 hover:bg-slate-100"
            >
              Belanja di Katalog
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto w-full max-w-md">
        <button
          type="button"
          onClick={() => onNavigate('/login')}
          className="mb-6 inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-slate-700 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Login User
        </button>

        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="mb-5">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <MailCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Verifikasi Akun Anda</h1>
            <p className="mt-1 text-sm text-slate-600">
              {isSupabaseConfigured
                ? 'Kami telah mengirim tautan dan/atau kode verifikasi ke email Anda. Klik link di email atau masukkan kode 6 digit di bawah ini.'
                : 'Mode Preview Lokal aktif. Masukkan kode verifikasi 6 digit di bawah untuk mengaktifkan akun Anda.'}
            </p>
          </div>

          {!isSupabaseConfigured && demoCode && (
            <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-3.5 text-xs text-blue-900">
              <p className="font-semibold">Simulasi Kotak Masuk Email (Mode Preview Lokal)</p>
              <p className="mt-1">
                Karena proyek belum dihubungkan ke server email Supabase, gunakan kode verifikasi ini:
              </p>
              <p className="mt-2 font-mono text-lg font-bold tracking-widest text-blue-800">
                {demoCode}
              </p>
            </div>
          )}

          {verificationNotice?.status === 'error' && (
            <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
              {verificationNotice.message}
            </div>
          )}

          {error && (
            <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
              {error}
            </div>
          )}

          {info && (
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              {info}
            </div>
          )}

          <form onSubmit={handleVerifyCode} className="space-y-4">
            <div>
              <label htmlFor="verify-email" className="mb-1 block text-xs font-semibold text-slate-700">
                Email yang Didaftarkan
              </label>
              <input
                id="verify-email"
                type="email"
                required
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="verify-code" className="mb-1 block text-xs font-semibold text-slate-700">
                Kode Verifikasi (6 Digit)
              </label>
              <input
                id="verify-code"
                type="text"
                inputMode="numeric"
                required
                maxLength={8}
                placeholder="Masukkan 6 digit kode"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 font-mono text-base tracking-widest text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:bg-slate-400"
            >
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              {loading ? 'Memverifikasi...' : 'Verifikasi Akun Sekarang'}
            </button>
          </form>

          <div className="mt-4 space-y-2 border-t border-slate-200 pt-4">
            {isSupabaseConfigured && (
              <button
                type="button"
                onClick={handleCheckLinkStatus}
                disabled={loading}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                Saya Sudah Klik Link di Email
              </button>
            )}

            <button
              type="button"
              onClick={handleResend}
              disabled={resending || cooldown > 0}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:text-slate-400"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} aria-hidden="true" />
              {cooldown > 0
                ? `Kirim Ulang Verifikasi (${cooldown}d)`
                : resending
                ? 'Mengirim Ulang...'
                : 'Kirim Ulang Kode / Email Verifikasi'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminLoginView({
  onNavigate,
  onAdminLoginSuccess,
  currentAuth,
  onLogout,
  notify
}) {
  const [email, setEmail] = useState(isSupabaseConfigured ? '' : 'admin@fwparts.id');
  const [password, setPassword] = useState(isSupabaseConfigured ? '' : 'admin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const sessionData = await authService.loginAdmin({ email, password });
      notify('Berhasil masuk ke Panel Admin FW Parts');
      onAdminLoginSuccess(sessionData);
    } catch (err) {
      setError(err.message || 'Gagal masuk ke panel admin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-slate-800 bg-white p-6 sm:p-8">
        <div className="mb-6">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-block rounded bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white">
              Portal Khusus Administrator
            </span>
            <span className="text-xs font-medium text-slate-600">
              {isSupabaseConfigured ? 'Supabase Cloud' : 'Preview Lokal'}
            </span>
          </div>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">Login Admin FW Parts</h1>
          <p className="mt-1 text-sm text-slate-600">
            Halaman terpisah untuk pengelola dan kasir toko. Akun pelanggan tidak dapat masuk di sini.
          </p>
        </div>

        {currentAuth?.role === 'user' && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <p className="font-semibold">
              Anda sedang masuk sebagai Pelanggan ({currentAuth.profile.email}).
            </p>
            <p className="mt-1">
              Akun pelanggan terpisah dari akses Admin. Keluar terlebih dahulu jika Anda memiliki akun Administrator.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onLogout}
                className="min-h-[36px] rounded-md bg-amber-800 px-3 text-xs font-semibold text-white hover:bg-amber-900"
              >
                Keluar Akun User
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/account')}
                className="min-h-[36px] rounded-md border border-amber-300 bg-white px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                Ke Akun Saya
              </button>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="mb-1 block text-xs font-semibold text-slate-700">
              Email Administrator
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              placeholder="admin@fwparts.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="admin-password" className="mb-1 block text-xs font-semibold text-slate-700">
              Kata Sandi Administrator
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Masukkan kata sandi admin"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:bg-slate-400"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {loading ? 'Memverifikasi Akses...' : 'Masuk ke Dashboard Admin'}
          </button>
        </form>

        <div className="mt-6 flex flex-col gap-2 border-t border-slate-200 pt-4 text-center">
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline"
          >
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            Masuk sebagai Pelanggan / User
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <Store className="h-4 w-4" aria-hidden="true" />
            Buka Katalog Storefront
          </button>
        </div>
      </div>
    </div>
  );
}
