import { supabase, isSupabaseConfigured } from './supabaseClient';

const LOCAL_USERS_KEY = 'fwparts_local_users_v1';
const LOCAL_SESSION_KEY = 'fwparts_local_session_v1';

export class AuthActionError extends Error {
  constructor(code, message, email = '') {
    super(message);
    this.name = 'AuthActionError';
    this.code = code;
    this.email = email;
  }
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function generateOtpCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function readLocalUsers() {
  try {
    const raw = localStorage.getItem(LOCAL_USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Abaikan error storage
  }
  const initial = [
    {
      id: 'local-admin-1',
      email: 'admin@fwparts.id',
      password: 'admin123',
      full_name: 'Administrator FW Parts',
      phone: '0812-8890-1122',
      address: 'Jl. Raya Serpong No. 88, Tangerang Selatan',
      tier: 'Grosir',
      role: 'admin',
      verified: true,
      verificationCode: null,
      created_at: new Date().toISOString()
    }
  ];
  writeLocalUsers(initial);
  return initial;
}

function writeLocalUsers(users) {
  try {
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  } catch {
    // Abaikan error kuota storage
  }
}

function readLocalSession() {
  try {
    const raw = localStorage.getItem(LOCAL_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLocalSession(sessionData) {
  try {
    if (sessionData) {
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(sessionData));
    } else {
      localStorage.removeItem(LOCAL_SESSION_KEY);
    }
  } catch {
    // Abaikan error storage
  }
}

function toSessionShape(userRecord) {
  return {
    user: {
      id: userRecord.id,
      email: userRecord.email,
      email_confirmed_at: userRecord.verified ? userRecord.verified_at || new Date().toISOString() : null
    },
    profile: {
      id: userRecord.id,
      email: userRecord.email,
      full_name: userRecord.full_name || '',
      phone: userRecord.phone || '',
      address: userRecord.address || '',
      tier: userRecord.tier || 'Reguler',
      role: userRecord.role,
      is_verified: Boolean(userRecord.verified)
    },
    role: userRecord.role,
    isVerified: Boolean(userRecord.verified)
  };
}

async function resolveSupabaseProfile(user) {
  if (!user) return null;

  const isVerified = Boolean(user.email_confirmed_at || user.confirmed_at);
  const meta = user.user_metadata || {};
  const appMeta = user.app_metadata || {};

  let profileRow = null;
  let profilesTableMissing = false;

  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, phone, address, tier, role, is_verified')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    const msg = (error.message || '').toLowerCase();
    if (error.code === '42P01' || error.code === 'PGRST205' || msg.includes('profiles')) {
      profilesTableMissing = true;
    }
  } else {
    profileRow = data;
  }

  let resolvedRole = 'user';
  if (profileRow?.role) {
    resolvedRole = profileRow.role;
  } else if (appMeta.role === 'admin' || normalizeEmail(user.email) === 'admin@fwparts.id') {
    resolvedRole = 'admin';
  } else if (profilesTableMissing && meta.account_type !== 'customer') {
    // Kompatibilitas mundur jika admin dibuat sebelum schema.sql versi terbaru dijalankan
    resolvedRole = 'admin';
  }

  // Pastikan status verifikasi di tabel profiles tersinkronisasi
  if (profileRow && isVerified && !profileRow.is_verified) {
    await supabase
      .from('profiles')
      .update({ is_verified: true, updated_at: new Date().toISOString() })
      .eq('id', user.id);
    profileRow.is_verified = true;
  }

  const profile = {
    id: user.id,
    email: profileRow?.email || user.email || '',
    full_name: profileRow?.full_name || meta.full_name || '',
    phone: profileRow?.phone || meta.phone || '',
    address: profileRow?.address || meta.address || '',
    tier: profileRow?.tier || meta.tier || 'Reguler',
    role: resolvedRole,
    is_verified: isVerified || Boolean(profileRow?.is_verified)
  };

  return {
    user,
    profile,
    role: resolvedRole,
    isVerified: profile.is_verified
  };
}

export const authService = {
  async getCurrentSession() {
    if (!isSupabaseConfigured) {
      const local = readLocalSession();
      if (!local?.user?.id) return null;
      const users = readLocalUsers();
      const current = users.find((u) => u.id === local.user.id);
      if (!current || !current.verified) {
        writeLocalSession(null);
        return null;
      }
      return toSessionShape(current);
    }

    const { data, error } = await supabase.auth.getSession();
    if (error || !data?.session?.user) return null;
    return resolveSupabaseProfile(data.session.user);
  },

  subscribe(callback) {
    if (!isSupabaseConfigured) {
      return () => {};
    }
    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!nextSession?.user) {
        callback(null);
        return;
      }
      const resolved = await resolveSupabaseProfile(nextSession.user);
      callback(resolved);
    });
    return () => listener.subscription.unsubscribe();
  },

  async handleVerificationRedirect() {
    if (!isSupabaseConfigured) return null;

    const url = new URL(window.location.href);
    const searchParams = url.searchParams;
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));

    const errDesc =
      searchParams.get('error_description') || hashParams.get('error_description');
    if (errDesc) {
      window.history.replaceState({}, '', url.pathname);
      return { status: 'error', message: decodeURIComponent(errDesc.replace(/\+/g, ' ')) };
    }

    const code = searchParams.get('code');
    if (code) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      window.history.replaceState({}, '', url.pathname);
      if (error) {
        return { status: 'error', message: 'Link verifikasi tidak valid atau sudah kedaluwarsa.' };
      }
      const resolved = await resolveSupabaseProfile(data?.session?.user);
      return { status: 'verified', session: resolved };
    }

    const tokenHash = searchParams.get('token_hash');
    const type = searchParams.get('type');
    if (tokenHash && type) {
      const { data, error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type
      });
      window.history.replaceState({}, '', url.pathname);
      if (error) {
        return { status: 'error', message: 'Token verifikasi tidak valid atau sudah kedaluwarsa.' };
      }
      const resolved = await resolveSupabaseProfile(data?.session?.user || data?.user);
      return { status: 'verified', session: resolved };
    }

    if (hashParams.get('access_token')) {
      const { data } = await supabase.auth.getSession();
      window.history.replaceState({}, '', url.pathname);
      if (data?.session?.user) {
        const resolved = await resolveSupabaseProfile(data.session.user);
        return { status: 'verified', session: resolved };
      }
    }

    return null;
  },

  async registerUser({ fullName, email, phone, tier, address, password }) {
    const cleanEmail = normalizeEmail(email);
    const cleanName = String(fullName || '').trim();
    const cleanPhone = String(phone || '').trim();
    const cleanAddress = String(address || '').trim();

    if (!cleanName || !cleanEmail || !cleanPhone) {
      throw new Error('Nama lengkap, email, dan nomor WhatsApp wajib diisi.');
    }
    if (!password || password.length < 6) {
      throw new Error('Kata sandi minimal harus 6 karakter.');
    }

    if (!isSupabaseConfigured) {
      const users = readLocalUsers();
      const exists = users.find((u) => normalizeEmail(u.email) === cleanEmail);
      if (exists) {
        if (!exists.verified && exists.role === 'user') {
          const freshCode = generateOtpCode();
          const updated = users.map((u) =>
            u.id === exists.id
              ? {
                  ...u,
                  full_name: cleanName,
                  phone: cleanPhone,
                  address: cleanAddress,
                  tier: tier || 'Reguler',
                  password,
                  verificationCode: freshCode
                }
              : u
          );
          writeLocalUsers(updated);
          return {
            needsVerification: true,
            email: cleanEmail,
            mode: 'local',
            demoCode: freshCode
          };
        }
        throw new Error('Email ini sudah terdaftar. Silakan masuk melalui Login User.');
      }

      const demoCode = generateOtpCode();
      const newUser = {
        id: 'local-user-' + Date.now(),
        email: cleanEmail,
        password,
        full_name: cleanName,
        phone: cleanPhone,
        address: cleanAddress,
        tier: tier || 'Reguler',
        role: 'user',
        verified: false,
        verificationCode: demoCode,
        created_at: new Date().toISOString()
      };
      writeLocalUsers([newUser, ...users]);

      return {
        needsVerification: true,
        email: cleanEmail,
        mode: 'local',
        demoCode
      };
    }

    const redirectUrl = `${window.location.origin}/verify`;
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: cleanName,
          phone: cleanPhone,
          address: cleanAddress,
          tier: tier || 'Reguler',
          role: 'user',
          account_type: 'customer'
        }
      }
    });

    if (error) {
      if (error.message.toLowerCase().includes('already registered')) {
        throw new Error('Email ini sudah terdaftar. Silakan masuk melalui Login User.');
      }
      throw error;
    }

    if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('Email ini sudah terdaftar. Silakan masuk melalui Login User.');
    }

    // Jika Supabase mengembalikan session langsung (Confirm Email tidak aktif), tetap cek email_confirmed_at
    const confirmed = Boolean(data?.user?.email_confirmed_at);
    if (data?.session && confirmed) {
      const resolved = await resolveSupabaseProfile(data.user);
      return {
        needsVerification: false,
        email: cleanEmail,
        mode: 'supabase',
        session: resolved
      };
    }

    return {
      needsVerification: true,
      email: cleanEmail,
      mode: 'supabase'
    };
  },

  async verifyUserCode({ email, code }) {
    const cleanEmail = normalizeEmail(email);
    const cleanCode = String(code || '').trim();

    if (!cleanEmail || !cleanCode) {
      throw new Error('Masukkan email dan kode verifikasi.');
    }

    if (!isSupabaseConfigured) {
      const users = readLocalUsers();
      const target = users.find((u) => normalizeEmail(u.email) === cleanEmail);
      if (!target) {
        throw new Error('Akun dengan email tersebut tidak ditemukan.');
      }
      if (target.verified) {
        const sessionObj = toSessionShape(target);
        writeLocalSession(sessionObj);
        return sessionObj;
      }
      if (target.verificationCode !== cleanCode) {
        throw new Error('Kode verifikasi salah. Periksa kembali kode 6 digit Anda.');
      }
      const verifiedUser = {
        ...target,
        verified: true,
        verified_at: new Date().toISOString(),
        verificationCode: null
      };
      writeLocalUsers(users.map((u) => (u.id === target.id ? verifiedUser : u)));
      const sessionObj = toSessionShape(verifiedUser);
      writeLocalSession(sessionObj);
      return sessionObj;
    }

    const { data, error } = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token: cleanCode,
      type: 'signup'
    });

    if (error) {
      throw new Error('Kode verifikasi tidak valid atau sudah kedaluwarsa.');
    }

    if (!data?.user) {
      throw new Error('Verifikasi gagal memproses akun. Coba klik link di email Anda.');
    }

    return resolveSupabaseProfile(data.user);
  },

  async resendVerification({ email }) {
    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail) {
      throw new Error('Alamat email tidak ditemukan.');
    }

    if (!isSupabaseConfigured) {
      const users = readLocalUsers();
      const target = users.find((u) => normalizeEmail(u.email) === cleanEmail);
      if (!target) {
        throw new Error('Akun dengan email tersebut tidak ditemukan.');
      }
      if (target.verified) {
        throw new Error('Akun ini sudah terverifikasi. Silakan langsung masuk.');
      }
      const freshCode = generateOtpCode();
      writeLocalUsers(
        users.map((u) =>
          u.id === target.id ? { ...u, verificationCode: freshCode } : u
        )
      );
      return { mode: 'local', demoCode: freshCode };
    }

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: cleanEmail,
      options: {
        emailRedirectTo: `${window.location.origin}/verify`
      }
    });
    if (error) throw error;
    return { mode: 'supabase' };
  },

  async loginUser({ email, password }) {
    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail || !password) {
      throw new Error('Email dan kata sandi wajib diisi.');
    }

    if (!isSupabaseConfigured) {
      const users = readLocalUsers();
      const found = users.find((u) => normalizeEmail(u.email) === cleanEmail);
      if (!found || found.password !== password) {
        throw new Error('Email atau kata sandi salah.');
      }
      if (found.role === 'admin') {
        throw new Error('Akun ini adalah akun Admin. Silakan masuk melalui Portal Login Admin.');
      }
      if (!found.verified) {
        throw new AuthActionError(
          'EMAIL_NOT_VERIFIED',
          'Akun Anda belum diverifikasi. Masukkan kode verifikasi terlebih dahulu.',
          cleanEmail
        );
      }
      const sessionObj = toSessionShape(found);
      writeLocalSession(sessionObj);
      return sessionObj;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password
    });

    if (error) {
      const msg = (error.message || '').toLowerCase();
      if (msg.includes('email not confirmed')) {
        throw new AuthActionError(
          'EMAIL_NOT_VERIFIED',
          'Email akun Anda belum terverifikasi. Periksa kotak masuk atau verifikasi sekarang.',
          cleanEmail
        );
      }
      if (msg.includes('invalid login credentials')) {
        throw new Error('Email atau kata sandi salah.');
      }
      throw error;
    }

    if (!data?.user?.email_confirmed_at && !data?.user?.confirmed_at) {
      await supabase.auth.signOut();
      throw new AuthActionError(
        'EMAIL_NOT_VERIFIED',
        'Email akun Anda belum terverifikasi.',
        cleanEmail
      );
    }

    const resolved = await resolveSupabaseProfile(data.user);
    if (resolved.role === 'admin') {
      await supabase.auth.signOut();
      throw new Error('Akun ini terdaftar sebagai Admin. Silakan masuk melalui Portal Login Admin.');
    }

    return resolved;
  },

  async loginAdmin({ email, password }) {
    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail || !password) {
      throw new Error('Email dan kata sandi administrator wajib diisi.');
    }

    if (!isSupabaseConfigured) {
      const users = readLocalUsers();
      const found = users.find((u) => normalizeEmail(u.email) === cleanEmail);
      if (!found || found.password !== password) {
        throw new Error('Email atau kata sandi admin salah. Default lokal: admin@fwparts.id / admin123.');
      }
      if (found.role !== 'admin') {
        throw new Error('Akses ditolak. Akun ini adalah akun Pelanggan/User, bukan Administrator.');
      }
      const sessionObj = toSessionShape(found);
      writeLocalSession(sessionObj);
      return sessionObj;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password
    });

    if (error) {
      const msg = (error.message || '').toLowerCase();
      if (msg.includes('invalid login credentials')) {
        throw new Error('Email atau kata sandi administrator salah.');
      }
      if (msg.includes('email not confirmed')) {
        throw new Error('Akun admin belum diverifikasi di Supabase Auth.');
      }
      throw error;
    }

    const resolved = await resolveSupabaseProfile(data.user);
    if (resolved.role !== 'admin') {
      await supabase.auth.signOut();
      throw new Error('Akses ditolak. Akun ini adalah akun Pelanggan/User, bukan Administrator.');
    }

    return resolved;
  },

  async updateUserProfile(userId, updates) {
    const payload = {
      full_name: String(updates.full_name || '').trim(),
      phone: String(updates.phone || '').trim(),
      address: String(updates.address || '').trim(),
      tier: updates.tier || 'Reguler'
    };

    if (!isSupabaseConfigured) {
      const users = readLocalUsers();
      let updatedUser = null;
      const nextUsers = users.map((u) => {
        if (u.id === userId) {
          updatedUser = { ...u, ...payload };
          return updatedUser;
        }
        return u;
      });
      writeLocalUsers(nextUsers);
      if (!updatedUser) throw new Error('Profil tidak ditemukan.');
      const sessionObj = toSessionShape(updatedUser);
      writeLocalSession(sessionObj);
      return sessionObj;
    }

    const { error } = await supabase
      .from('profiles')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', userId);
    if (error) throw error;

    await supabase.auth.updateUser({
      data: payload
    });

    const { data } = await supabase.auth.getUser();
    return resolveSupabaseProfile(data.user);
  },

  async logout() {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    writeLocalSession(null);
  },

  getLocalPendingVerificationCode(email) {
    if (isSupabaseConfigured) return null;
    const cleanEmail = normalizeEmail(email);
    const users = readLocalUsers();
    const found = users.find((u) => normalizeEmail(u.email) === cleanEmail && !u.verified);
    return found?.verificationCode || null;
  }
};
