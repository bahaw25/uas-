import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  BarChart3,
  Settings,
  LogOut,
  Search,
  Plus,
  Pencil,
  Trash2,
  Printer,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Database,
  Store,
  ShieldCheck,
  X,
  ArrowUpRight,
  Download,
  RotateCcw,
  UserCheck,
  UserPlus,
  User
} from 'lucide-react';
import { isSupabaseConfigured } from './lib/supabaseClient';
import { dbService } from './lib/dataService';
import { authService } from './lib/authService';
import { CATEGORIES, ORDER_STATUSES } from './lib/seedData';
import {
  UserLoginView,
  UserRegisterView,
  VerifyAccountView,
  AdminLoginView
} from './components/AuthViews';
import { UserAccountView } from './components/UserAccountView';

const formatIDR = (num) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(Number(num || 0));

const STATUS_BADGE = {
  'Menunggu Pembayaran': 'bg-amber-50 text-amber-800 border-amber-200',
  Diproses: 'bg-blue-50 text-blue-800 border-blue-200',
  Dikirim: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Selesai: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Dibatalkan: 'bg-rose-50 text-rose-800 border-rose-200'
};

function normalizeRoutePath(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  const valid = new Set(['/', '/login', '/register', '/verify', '/account', '/admin', '/admin/login']);
  return valid.has(clean) ? clean : '/';
}

export default function App() {
  const [routePath, setRoutePath] = useState(() => normalizeRoutePath(window.location.pathname));
  const [authSession, setAuthSession] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState('');
  const [pendingDemoCode, setPendingDemoCode] = useState('');
  const [verificationNotice, setVerificationNotice] = useState(null);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState('local');
  const [toast, setToast] = useState(null);

  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [rmas, setRmas] = useState([]);
  const [settings, setSettings] = useState({
    store_name: 'FW Parts',
    tagline: 'Solusi Lengkap Kebutuhan Sparepart HP Anda',
    whatsapp: '0812-8890-1122',
    address: 'Jl. Raya Serpong No. 88, Tangerang Selatan, Banten',
    low_stock_threshold: 5
  });

  // Filter & Pencarian Produk
  const [productQuery, setProductQuery] = useState('');
  const [productCategory, setProductCategory] = useState('Semua');
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({
    sku: '',
    name: '',
    category: CATEGORIES[0],
    brand: '',
    buy_price: '',
    sell_price: '',
    stock: '',
    min_stock: 5
  });

  // Filter & POS Transaksi
  const [orderStatusFilter, setOrderStatusFilter] = useState('Semua');
  const [orderSearch, setOrderSearch] = useState('');
  const [posCustomerName, setPosCustomerName] = useState('Pelanggan Konter Umum');
  const [posCustomerPhone, setPosCustomerPhone] = useState('081200000000');
  const [posDiscount, setPosDiscount] = useState(0);
  const [posShipping, setPosShipping] = useState(0);
  const [posCart, setPosCart] = useState([]);
  const [posSearch, setPosSearch] = useState('');
  const [invoiceOrder, setInvoiceOrder] = useState(null);

  // Pelanggan & RMA
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [customerForm, setCustomerForm] = useState({
    name: '',
    phone: '',
    email: '',
    tier: 'Teknisi Konter',
    address: ''
  });
  const [rmaForm, setRmaForm] = useState({
    order_code: '',
    customer_name: '',
    product_name: '',
    issue_desc: ''
  });

  // Storefront Katalog Pelanggan
  const [storeQuery, setStoreQuery] = useState('');
  const [storeCat, setStoreCat] = useState('Semua');
  const [storeCart, setStoreCart] = useState([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutForm, setCheckoutForm] = useState({
    customer_name: '',
    customer_phone: '',
    shipping_address: ''
  });
  const [trackCode, setTrackCode] = useState('');
  const [trackedOrder, setTrackedOrder] = useState(null);

  const notify = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await dbService.fetchAll();
      setDataSource(res.source);
      setProducts(res.products);
      setCustomers(res.customers);
      setOrders(res.orders);
      setRmas(res.rmas);
      setSettings(res.settings);
    } catch (err) {
      notify('Gagal memuat database: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const navigate = (nextPath) => {
    const normalized = normalizeRoutePath(nextPath);
    if (window.location.pathname !== normalized) {
      window.history.pushState({}, '', normalized);
    }
    setRoutePath(normalized);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  useEffect(() => {
    const onPopState = () => {
      setRoutePath(normalizeRoutePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setCheckoutOpen(false);
        setProductModalOpen(false);
        setCustomerModalOpen(false);
        setInvoiceOrder(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    loadData();

    async function initAuth() {
      try {
        const redirectResult = await authService.handleVerificationRedirect();
        if (!active) return;
        if (redirectResult) {
          setVerificationNotice(redirectResult);
          if (redirectResult.status === 'verified' && redirectResult.session) {
            setAuthSession(redirectResult.session);
            if (window.location.pathname !== '/verify') {
              window.history.replaceState({}, '', '/verify');
            }
            setRoutePath('/verify');
          } else if (redirectResult.status === 'error') {
            setRoutePath('/verify');
          }
        } else {
          const current = await authService.getCurrentSession();
          if (active) setAuthSession(current);
        }
      } finally {
        if (active) setAuthChecking(false);
      }
    }

    initAuth();
    const unsubscribe = authService.subscribe((nextAuth) => {
      if (active) setAuthSession(nextAuth);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (authSession?.role === 'user' && checkoutOpen) {
      setCheckoutForm((prev) => ({
        customer_name: prev.customer_name || authSession.profile.full_name || '',
        customer_phone: prev.customer_phone || authSession.profile.phone || '',
        shipping_address: prev.shipping_address || authSession.profile.address || ''
      }));
    }
  }, [authSession, checkoutOpen]);

  const handleLogout = async () => {
    const prevRole = authSession?.role;
    await authService.logout();
    setAuthSession(null);
    notify('Anda telah keluar dari akun');
    if (prevRole === 'admin') {
      navigate('/admin/login');
    } else {
      navigate('/');
    }
  };

  // Metrik KPI Dashboard
  const stats = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'Dibatalkan');
    const totalRevenue = activeOrders.reduce((acc, o) => acc + Number(o.total_amount || 0), 0);
    const totalCost = activeOrders.reduce((acc, o) => {
      const itemCost = (o.items || []).reduce(
        (sum, it) => sum + Number(it.buy_price || 0) * Number(it.qty || 0),
        0
      );
      return acc + itemCost;
    }, 0);
    const netProfit = totalRevenue - totalCost;
    const lowStockProducts = products.filter(
      (p) => Number(p.stock) <= Number(p.min_stock || settings.low_stock_threshold)
    );
    const pendingOrders = orders.filter(
      (o) => o.status === 'Menunggu Pembayaran' || o.status === 'Diproses'
    );

    return {
      totalProducts: products.length,
      totalOrders: orders.length,
      totalCustomers: customers.length,
      totalRevenue,
      netProfit,
      lowStockProducts,
      pendingOrders
    };
  }, [products, orders, customers, settings.low_stock_threshold]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat = productCategory === 'Semua' || p.category === productCategory;
      const q = productQuery.toLowerCase();
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [products, productCategory, productQuery]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchStatus = orderStatusFilter === 'Semua' || o.status === orderStatusFilter;
      const q = orderSearch.toLowerCase();
      const matchQ =
        !q ||
        o.order_code.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.includes(q);
      return matchStatus && matchQ;
    });
  }, [orders, orderStatusFilter, orderSearch]);

  const openAddProduct = () => {
    setEditingProduct(null);
    setProductForm({
      sku: 'PRT-' + Math.floor(1000 + Math.random() * 9000),
      name: '',
      category: CATEGORIES[0],
      brand: '',
      buy_price: '',
      sell_price: '',
      stock: 10,
      min_stock: 5
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (prod) => {
    setEditingProduct(prod);
    setProductForm({
      sku: prod.sku,
      name: prod.name,
      category: prod.category,
      brand: prod.brand || '',
      buy_price: prod.buy_price,
      sell_price: prod.sell_price,
      stock: prod.stock,
      min_stock: prod.min_stock || 5
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      await dbService.saveProduct(
        {
          ...productForm,
          buy_price: Number(productForm.buy_price),
          sell_price: Number(productForm.sell_price),
          stock: Number(productForm.stock),
          min_stock: Number(productForm.min_stock)
        },
        editingProduct?.id || null
      );
      setProductModalOpen(false);
      await loadData();
      notify(editingProduct ? 'Data sparepart diperbarui' : 'Sparepart baru ditambahkan');
    } catch (err) {
      notify('Gagal menyimpan produk: ' + err.message, 'error');
    }
  };

  const handleDeleteProduct = async (prod) => {
    if (!window.confirm(`Hapus sparepart "${prod.name}" dari database?`)) return;
    try {
      await dbService.deleteProduct(prod.id);
      await loadData();
      notify('Produk dihapus dari inventaris');
    } catch (err) {
      notify('Gagal menghapus produk: ' + err.message, 'error');
    }
  };

  const handleQuickRestock = async (prod) => {
    try {
      await dbService.restockProduct(prod.id, 10);
      await loadData();
      notify(`Stok ${prod.sku} ditambah +10 unit`);
    } catch (err) {
      notify('Gagal restock: ' + err.message, 'error');
    }
  };

  // Logika POS Kasir
  const addToPosCart = (prod) => {
    if (prod.stock <= 0) {
      notify('Stok sparepart habis', 'error');
      return;
    }
    setPosCart((prev) => {
      const existing = prev.find((it) => it.product_id === prod.id);
      if (existing) {
        if (existing.qty >= prod.stock) {
          notify('Jumlah melebihi stok tersedia', 'error');
          return prev;
        }
        return prev.map((it) =>
          it.product_id === prod.id
            ? { ...it, qty: it.qty + 1, subtotal: (it.qty + 1) * it.unit_price }
            : it
        );
      }
      return [
        ...prev,
        {
          product_id: prod.id,
          sku: prod.sku,
          product_name: prod.name,
          qty: 1,
          unit_price: Number(prod.sell_price),
          buy_price: Number(prod.buy_price),
          subtotal: Number(prod.sell_price)
        }
      ];
    });
  };

  const posSubtotal = posCart.reduce((acc, it) => acc + it.subtotal, 0);
  const posGrandTotal = Math.max(0, posSubtotal - Number(posDiscount || 0) + Number(posShipping || 0));

  const handleCreatePosOrder = async (e) => {
    e.preventDefault();
    if (posCart.length === 0) {
      notify('Pilih minimal satu sparepart ke keranjang POS', 'error');
      return;
    }
    try {
      const created = await dbService.createOrder(
        {
          customer_name: posCustomerName || 'Pelanggan Konter Umum',
          customer_phone: posCustomerPhone || '-',
          channel: 'POS Kasir',
          status: 'Selesai',
          discount: Number(posDiscount || 0),
          shipping_cost: Number(posShipping || 0),
          total_amount: posGrandTotal
        },
        posCart
      );
      setPosCart([]);
      setPosDiscount(0);
      setPosShipping(0);
      await loadData();
      setInvoiceOrder(created);
      notify(`Transaksi ${created.order_code} tersimpan`);
    } catch (err) {
      notify('Gagal menyimpan transaksi: ' + err.message, 'error');
    }
  };

  const handleStatusChange = async (order, nextStatus) => {
    try {
      await dbService.updateOrderStatus(order, nextStatus);
      await loadData();
      notify(`Status ${order.order_code} diubah menjadi ${nextStatus}`);
    } catch (err) {
      notify('Gagal memperbarui status: ' + err.message, 'error');
    }
  };

  const exportCsvReport = () => {
    const headers = ['Kode Pesanan', 'Tanggal', 'Pelanggan', 'Telepon', 'Kanal', 'Status', 'Total'];
    const rows = orders.map((o) => [
      o.order_code,
      new Date(o.created_at).toLocaleDateString('id-ID'),
      `"${o.customer_name}"`,
      o.customer_phone,
      o.channel,
      o.status,
      o.total_amount
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-penjualan-fwparts-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    notify('Laporan CSV berhasil diunduh');
  };

  // Checkout Toko Online Pelanggan
  const handleStoreCheckout = async (e) => {
    e.preventDefault();
    if (storeCart.length === 0) return;
    const subtotal = storeCart.reduce((acc, it) => acc + it.subtotal, 0);
    try {
      const created = await dbService.createOrder(
        {
          user_id: authSession?.role === 'user' ? authSession.user.id : null,
          customer_name: checkoutForm.customer_name,
          customer_phone: checkoutForm.customer_phone,
          shipping_address: checkoutForm.shipping_address,
          channel: 'Toko Online',
          status: 'Menunggu Pembayaran',
          discount: 0,
          shipping_cost: 15000,
          total_amount: subtotal + 15000
        },
        storeCart
      );
      setStoreCart([]);
      setCheckoutOpen(false);
      setTrackedOrder(created);
      await loadData();
      notify(`Pesanan ${created.order_code} berhasil dikirim ke admin`);
    } catch (err) {
      notify('Gagal membuat pesanan: ' + err.message, 'error');
    }
  };

  const toastElement = toast ? (
    <div
      role="status"
      className={`no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium shadow-sm ${
        toast.type === 'error'
          ? 'border-rose-200 bg-rose-50 text-rose-900'
          : 'border-emerald-200 bg-emerald-50 text-emerald-900'
      }`}
    >
      {toast.type === 'error' ? (
        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
      )}
      {toast.msg}
    </div>
  ) : null;

  const invoiceModalElement = invoiceOrder ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Faktur Transaksi"
        className="w-full max-w-md rounded-xl bg-white p-6"
      >
        <div className="border-b border-slate-200 pb-4 text-center">
          <h3 className="text-lg font-bold text-slate-900">{settings.store_name}</h3>
          <p className="text-xs text-slate-600">{settings.address}</p>
          <p className="text-xs text-slate-600">WA: {settings.whatsapp}</p>
        </div>
        <div className="my-4 space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-600">No. Nota:</span>
            <span className="font-mono font-bold text-slate-900">{invoiceOrder.order_code}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Tanggal:</span>
            <span className="text-slate-900">
              {new Date(invoiceOrder.created_at).toLocaleString('id-ID')}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Pelanggan:</span>
            <span className="font-semibold text-slate-900">{invoiceOrder.customer_name}</span>
          </div>
        </div>
        <div className="border-y border-slate-200 py-3">
          {(invoiceOrder.items || []).map((it, idx) => (
            <div key={idx} className="mb-1.5 flex justify-between text-xs">
              <span>
                {it.product_name} ({it.qty}x)
              </span>
              <span className="font-semibold">{formatIDR(it.subtotal)}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-between text-sm font-bold">
          <span>Total Bayar</span>
          <span>{formatIDR(invoiceOrder.total_amount)}</span>
        </div>
        <div className="no-print mt-6 flex gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Cetak Nota
          </button>
          <button
            type="button"
            onClick={() => setInvoiceOrder(null)}
            className="min-h-[44px] rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-800 hover:bg-slate-100"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  ) : null;

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-sm font-medium text-slate-700">
        Memuat sesi akun FW Parts...
      </div>
    );
  }

  // =========================================================================
  // TAMPILAN AUTENTIKASI TERPISAH (USER LOGIN, REGISTER, VERIFIKASI, ADMIN)
  // =========================================================================
  if (routePath === '/login') {
    if (authSession?.role === 'user') {
      return (
        <>
          <UserAccountView
            authSession={authSession}
            orders={orders}
            rmas={rmas}
            statusBadge={STATUS_BADGE}
            formatIDR={formatIDR}
            onNavigate={navigate}
            onProfileUpdated={setAuthSession}
            onDataReload={loadData}
            onSelectInvoice={setInvoiceOrder}
            onLogout={handleLogout}
            notify={notify}
          />
          {invoiceModalElement}
          {toastElement}
        </>
      );
    }

    return (
      <>
        <UserLoginView
          onNavigate={navigate}
          onLoginSuccess={(sessionData) => {
            setAuthSession(sessionData);
            navigate('/account');
          }}
          onNeedsVerification={(unverified) => {
            setPendingVerifyEmail(unverified);
            setPendingDemoCode(authService.getLocalPendingVerificationCode(unverified) || '');
            setVerificationNotice(null);
            navigate('/verify');
          }}
          currentAuth={authSession}
          onLogout={handleLogout}
          notify={notify}
        />
        {toastElement}
      </>
    );
  }

  if (routePath === '/register') {
    return (
      <>
        <UserRegisterView
          onNavigate={navigate}
          onRegistered={({ email, demoCode, autoVerifiedSession }) => {
            if (autoVerifiedSession) {
              setAuthSession(autoVerifiedSession);
              navigate('/account');
              return;
            }
            setPendingVerifyEmail(email);
            setPendingDemoCode(demoCode || '');
            setVerificationNotice(null);
            navigate('/verify');
          }}
          notify={notify}
        />
        {toastElement}
      </>
    );
  }

  if (routePath === '/verify') {
    return (
      <>
        <VerifyAccountView
          pendingEmail={pendingVerifyEmail}
          initialDemoCode={pendingDemoCode}
          verificationNotice={verificationNotice}
          onNavigate={(target) => {
            setVerificationNotice(null);
            navigate(target);
          }}
          onVerifiedSuccess={(verifiedSession) => {
            setVerificationNotice(null);
            if (verifiedSession) {
              setAuthSession(verifiedSession);
              navigate('/account');
            } else {
              navigate('/login');
            }
          }}
          notify={notify}
        />
        {toastElement}
      </>
    );
  }

  if (routePath === '/account') {
    if (!authSession || authSession.role !== 'user') {
      return (
        <>
          <UserLoginView
            onNavigate={navigate}
            onLoginSuccess={(sessionData) => {
              setAuthSession(sessionData);
              navigate('/account');
            }}
            onNeedsVerification={(unverified) => {
              setPendingVerifyEmail(unverified);
              setPendingDemoCode(authService.getLocalPendingVerificationCode(unverified) || '');
              setVerificationNotice(null);
              navigate('/verify');
            }}
            currentAuth={authSession}
            onLogout={handleLogout}
            notify={notify}
          />
          {toastElement}
        </>
      );
    }

    return (
      <>
        <UserAccountView
          authSession={authSession}
          orders={orders}
          rmas={rmas}
          statusBadge={STATUS_BADGE}
          formatIDR={formatIDR}
          onNavigate={navigate}
          onProfileUpdated={setAuthSession}
          onDataReload={loadData}
          onSelectInvoice={setInvoiceOrder}
          onLogout={handleLogout}
          notify={notify}
        />
        {invoiceModalElement}
        {toastElement}
      </>
    );
  }

  if (routePath === '/admin/login' || (routePath === '/admin' && authSession?.role !== 'admin')) {
    if (routePath === '/admin/login' && authSession?.role === 'admin') {
      // Sudah login admin: langsung buka panel admin
    } else {
      return (
        <>
          <AdminLoginView
            onNavigate={navigate}
            onAdminLoginSuccess={(sessionData) => {
              setAuthSession(sessionData);
              navigate('/admin');
            }}
            currentAuth={authSession}
            onLogout={handleLogout}
            notify={notify}
          />
          {toastElement}
        </>
      );
    }
  }

  // =========================================================================
  // TAMPILAN 1: STOREFRONT KATALOG PELANGGAN & TEKNISI
  // =========================================================================
  if (routePath !== '/admin' && routePath !== '/admin/login') {
    const visibleStoreProducts = products.filter((p) => {
      const matchCat = storeCat === 'Semua' || p.category === storeCat;
      const q = storeQuery.toLowerCase();
      const matchQ =
        !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
      return matchCat && matchQ;
    });

    const storeTotal = storeCart.reduce((acc, it) => acc + it.subtotal, 0);

    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        {toastElement}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                {settings.store_name}
              </span>
              <p className="text-xs text-slate-600">{settings.tagline}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setCheckoutOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
              >
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                Keranjang ({storeCart.reduce((a, b) => a + b.qty, 0)})
              </button>

              {authSession?.role === 'user' ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('/account')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-semibold text-blue-900 hover:bg-blue-100"
                  >
                    <User className="h-4 w-4" aria-hidden="true" />
                    {authSession.profile.full_name || 'Akun Saya'}
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Keluar
                  </button>
                </>
              ) : authSession?.role === 'admin' ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('/admin')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Panel Admin
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800 hover:bg-rose-100"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Keluar
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
                  >
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    Masuk User
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/register')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-100"
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    Buat Akun
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/admin/login')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Admin
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          {/* Bar Lacak Pesanan */}
          <div className="mb-8 rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Lacak Status Pesanan</h2>
                <p className="text-sm text-slate-600">
                  Masukkan kode pesanan (contoh: #FWP-20261203-1032) untuk melihat progres pengiriman.
                </p>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                  placeholder="Kode pesanan #FWP-..."
                  className="min-h-[44px] w-64 rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none"
                />
                <button
                  onClick={() => {
                    const found = orders.find(
                      (o) => o.order_code.toLowerCase() === trackCode.trim().toLowerCase()
                    );
                    if (!found) notify('Kode pesanan tidak ditemukan', 'error');
                    setTrackedOrder(found || null);
                  }}
                  className="min-h-[44px] rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800"
                >
                  Periksa Status
                </button>
              </div>
            </div>
            {trackedOrder && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                <div>
                  <span className="font-semibold text-slate-900">{trackedOrder.order_code}</span>{' '}
                  <span className="text-slate-600">({trackedOrder.customer_name})</span>
                  <p className="text-xs text-slate-600">
                    Total: {formatIDR(trackedOrder.total_amount)}
                  </p>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    STATUS_BADGE[trackedOrder.status] || 'bg-slate-100 text-slate-800'
                  }`}
                >
                  {trackedOrder.status}
                </span>
              </div>
            )}
          </div>

          {/* Filter Katalog */}
          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row">
            <div className="flex flex-wrap gap-2">
              {['Semua', ...CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setStoreCat(cat)}
                  className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-sm font-medium ${
                    storeCat === cat
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="relative w-full md:w-72">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={storeQuery}
                onChange={(e) => setStoreQuery(e.target.value)}
                placeholder="Cari tipe HP atau SKU..."
                className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Grid Katalog */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {visibleStoreProducts.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-600">{p.sku}</span>
                    <span
                      className={`font-medium ${
                        p.stock > 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {p.stock > 0 ? `Stok: ${p.stock}` : 'Habis'}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{p.name}</h3>
                  <p className="mt-1 text-xs text-slate-600">
                    {p.category} • Merek {p.brand}
                  </p>
                </div>
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <div className="mb-3 text-lg font-bold text-slate-900">
                    {formatIDR(p.sell_price)}
                  </div>
                  <button
                    disabled={p.stock <= 0}
                    onClick={() => {
                      setStoreCart((prev) => {
                        const ex = prev.find((it) => it.product_id === p.id);
                        if (ex) {
                          return prev.map((it) =>
                            it.product_id === p.id
                              ? {
                                  ...it,
                                  qty: Math.min(p.stock, it.qty + 1),
                                  subtotal: Math.min(p.stock, it.qty + 1) * it.unit_price
                                }
                              : it
                          );
                        }
                        return [
                          ...prev,
                          {
                            product_id: p.id,
                            sku: p.sku,
                            product_name: p.name,
                            qty: 1,
                            unit_price: Number(p.sell_price),
                            buy_price: Number(p.buy_price),
                            subtotal: Number(p.sell_price)
                          }
                        ];
                      });
                      notify(`${p.name} masuk ke keranjang`);
                    }}
                    className="min-h-[44px] w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {p.stock > 0 ? 'Tambah ke Keranjang' : 'Stok Kosong'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </main>

        {/* Modal Checkout Pelanggan */}
        {checkoutOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="w-full max-w-lg rounded-xl bg-white p-6">
              <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-lg font-bold text-slate-900">Checkout Pesanan Sparepart</h3>
                <button
                  onClick={() => setCheckoutOpen(false)}
                  className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {storeCart.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-600">
                  Keranjang belanja masih kosong.
                </p>
              ) : (
                <form onSubmit={handleStoreCheckout} className="space-y-4">
                  {!authSession && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
                      <span>Masuk ke akun user agar riwayat pesanan tersimpan otomatis.</span>
                      <button
                        type="button"
                        onClick={() => {
                          setCheckoutOpen(false);
                          navigate('/login');
                        }}
                        className="font-semibold text-blue-700 underline"
                      >
                        Masuk User
                      </button>
                    </div>
                  )}
                  <div className="max-h-44 space-y-2 overflow-y-auto border-b border-slate-200 pb-3">
                    {storeCart.map((it) => (
                      <div key={it.product_id} className="flex justify-between text-sm">
                        <span>
                          {it.product_name} (x{it.qty})
                        </span>
                        <span className="font-semibold">{formatIDR(it.subtotal)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between text-sm font-semibold">
                    <span>Total + Ongkir Reguler (Rp 15.000)</span>
                    <span>{formatIDR(storeTotal + 15000)}</span>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Nama Penerima / Nama Konter
                    </label>
                    <input
                      required
                      type="text"
                      value={checkoutForm.customer_name}
                      onChange={(e) =>
                        setCheckoutForm({ ...checkoutForm, customer_name: e.target.value })
                      }
                      className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Nomor WhatsApp Aktif
                    </label>
                    <input
                      required
                      type="text"
                      value={checkoutForm.customer_phone}
                      onChange={(e) =>
                        setCheckoutForm({ ...checkoutForm, customer_phone: e.target.value })
                      }
                      className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Alamat Pengiriman Lengkap
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={checkoutForm.shipping_address}
                      onChange={(e) =>
                        setCheckoutForm({ ...checkoutForm, shipping_address: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[44px] w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                  >
                    Kirim Pesanan Sekarang
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // TAMPILAN 3: DASHBOARD ADMIN COMMAND CENTER
  // =========================================================================
  const navItems = [
    { id: 'dashboard', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'products', label: 'Inventaris Produk', icon: Package },
    { id: 'orders', label: 'Kasir POS & Transaksi', icon: ShoppingCart },
    { id: 'customers', label: 'Pelanggan & Teknisi', icon: Users },
    { id: 'rma', label: 'Retur & Garansi', icon: RotateCcw },
    { id: 'reports', label: 'Laporan & Pengaturan', icon: BarChart3 }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {toastElement}

      {/* Top Operational Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 font-bold">
              FW
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight">{settings.store_name} Admin</span>
                <span
                  className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                    dataSource === 'supabase'
                      ? 'bg-emerald-900/80 text-emerald-200'
                      : 'bg-amber-900/80 text-amber-200'
                  }`}
                >
                  {dataSource === 'supabase' ? 'Supabase Live' : 'Local Fallback'}
                </span>
              </div>
              <p className="text-xs text-slate-300">{settings.tagline}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
            >
              <Store className="h-3.5 w-3.5" aria-hidden="true" />
              Lihat Toko Online
            </button>
            <button
              onClick={loadData}
              title="Sinkronkan Database"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Sinkron
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>

        {/* Sub-Tab Navigasi */}
        <nav className="border-t border-slate-800 bg-slate-900/95">
          <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'border-blue-500 text-white'
                      : 'border-transparent text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* ===============================================================
            TAB 1: RINGKASAN OPERASIONAL
           =============================================================== */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* 4 Kartu KPI */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Total Omzet Aktif
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {formatIDR(stats.totalRevenue)}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Dari {stats.totalOrders} transaksi tercatat
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Estimasi Laba Bersih
                </p>
                <p className="mt-2 text-2xl font-bold text-emerald-700">
                  {formatIDR(stats.netProfit)}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Margin rata-rata{' '}
                  {stats.totalRevenue > 0
                    ? Math.round((stats.netProfit / stats.totalRevenue) * 100)
                    : 0}
                  %
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Antrean Pesanan
                </p>
                <p className="mt-2 text-2xl font-bold text-blue-700">
                  {stats.pendingOrders.length} Pesanan
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Perlu verifikasi pembayaran atau pengemasan
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Peringatan Stok Kritis
                </p>
                <p className="mt-2 text-2xl font-bold text-amber-700">
                  {stats.lowStockProducts.length} SKU
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Total {stats.totalProducts} jenis sparepart aktif
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Pesanan Terbaru */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">Transaksi Terbaru</h2>
                  <button
                    onClick={() => setActiveTab('orders')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                  >
                    Buka Buku Kasir <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <th className="py-2.5">Kode</th>
                        <th className="py-2.5">Pelanggan</th>
                        <th className="py-2.5">Total</th>
                        <th className="py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orders.slice(0, 6).map((o) => (
                        <tr key={o.id}>
                          <td className="py-3 font-mono text-xs font-semibold text-slate-900">
                            {o.order_code}
                          </td>
                          <td className="py-3">
                            <div className="font-medium text-slate-900">{o.customer_name}</div>
                            <div className="text-xs text-slate-500">{o.channel}</div>
                          </td>
                          <td className="py-3 font-semibold text-slate-900">
                            {formatIDR(o.total_amount)}
                          </td>
                          <td className="py-3">
                            <span
                              className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                STATUS_BADGE[o.status] || 'bg-slate-100 text-slate-800'
                              }`}
                            >
                              {o.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Stok Kritis & Restock Cepat */}
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="mb-4 text-base font-bold text-slate-900">Perlu Restock Segera</h2>
                {stats.lowStockProducts.length === 0 ? (
                  <p className="text-sm text-slate-600">Seluruh stok sparepart dalam batas aman.</p>
                ) : (
                  <div className="space-y-3">
                    {stats.lowStockProducts.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/50 p-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                          <p className="text-xs text-slate-600">
                            {p.sku} • Sisa <strong className="text-rose-700">{p.stock} unit</strong>
                          </p>
                        </div>
                        <button
                          onClick={() => handleQuickRestock(p)}
                          className="min-h-[36px] shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                        >
                          +10 Stok
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===============================================================
            TAB 2: INVENTARIS & CRUD PRODUK
           =============================================================== */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
              <div className="flex flex-1 flex-wrap gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    value={productQuery}
                    onChange={(e) => setProductQuery(e.target.value)}
                    placeholder="Cari nama sparepart atau SKU..."
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm"
                  />
                </div>
                <select
                  value={productCategory}
                  onChange={(e) => setProductCategory(e.target.value)}
                  className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="Semua">Semua Kategori</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={openAddProduct}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                <Plus className="h-4 w-4" />
                Tambah Sparepart
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-3">SKU</th>
                      <th className="px-4 py-3">Nama Sparepart</th>
                      <th className="px-4 py-3">Kategori</th>
                      <th className="px-4 py-3">Harga Modal</th>
                      <th className="px-4 py-3">Harga Jual</th>
                      <th className="px-4 py-3">Stok</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredProducts.map((p) => {
                      const low = Number(p.stock) <= Number(p.min_stock || 5);
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                            {p.sku}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">{p.name}</div>
                            <div className="text-xs text-slate-500">Merek: {p.brand || '-'}</div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700">{p.category}</td>
                          <td className="px-4 py-3 text-slate-600">{formatIDR(p.buy_price)}</td>
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {formatIDR(p.sell_price)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                low
                                  ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              }`}
                            >
                              {p.stock} unit
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => handleQuickRestock(p)}
                                title="Tambah +10 Stok"
                                className="min-h-[36px] rounded border border-slate-200 px-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                              >
                                +10
                              </button>
                              <button
                                onClick={() => openEditProduct(p)}
                                title="Edit Produk"
                                className="min-h-[36px] rounded p-2 text-slate-700 hover:bg-slate-100"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(p)}
                                title="Hapus Produk"
                                className="min-h-[36px] rounded p-2 text-rose-700 hover:bg-rose-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===============================================================
            TAB 3: KASIR POS & BUKU TRANSAKSI
           =============================================================== */}
        {activeTab === 'orders' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Terminal POS Kasir */}
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
              <h2 className="text-base font-bold text-slate-900">Terminal Kasir POS</h2>
              <input
                type="text"
                value={posSearch}
                onChange={(e) => setPosSearch(e.target.value)}
                placeholder="Pilih sparepart (ketik nama/SKU)..."
                className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
              <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2">
                {products
                  .filter(
                    (p) =>
                      p.name.toLowerCase().includes(posSearch.toLowerCase()) ||
                      p.sku.toLowerCase().includes(posSearch.toLowerCase())
                  )
                  .map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => addToPosCart(p)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-slate-100"
                    >
                      <div>
                        <span className="font-semibold text-slate-900">{p.name}</span>
                        <span className="ml-2 text-slate-500">({p.stock} sisa)</span>
                      </div>
                      <span className="font-semibold text-blue-700">
                        {formatIDR(p.sell_price)}
                      </span>
                    </button>
                  ))}
              </div>

              <form onSubmit={handleCreatePosOrder} className="space-y-3 border-t border-slate-200 pt-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Nama Pelanggan
                    </label>
                    <input
                      type="text"
                      value={posCustomerName}
                      onChange={(e) => setPosCustomerName(e.target.value)}
                      className="min-h-[40px] w-full rounded-lg border border-slate-300 px-2.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      No. WhatsApp
                    </label>
                    <input
                      type="text"
                      value={posCustomerPhone}
                      onChange={(e) => setPosCustomerPhone(e.target.value)}
                      className="min-h-[40px] w-full rounded-lg border border-slate-300 px-2.5 text-xs"
                    />
                  </div>
                </div>

                {/* Daftar Item POS */}
                <div className="space-y-2 rounded-lg bg-slate-50 p-3">
                  {posCart.length === 0 ? (
                    <p className="text-center text-xs text-slate-500">
                      Klik item di atas untuk menambahkan ke nota
                    </p>
                  ) : (
                    posCart.map((it) => (
                      <div
                        key={it.product_id}
                        className="flex items-center justify-between text-xs"
                      >
                        <div className="pr-2">
                          <div className="font-semibold text-slate-900">{it.product_name}</div>
                          <div className="text-slate-500">
                            {it.qty} x {formatIDR(it.unit_price)}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{formatIDR(it.subtotal)}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setPosCart((prev) =>
                                prev.filter((x) => x.product_id !== it.product_id)
                              )
                            }
                            className="text-rose-700 hover:underline"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Diskon (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={posDiscount}
                      onChange={(e) => setPosDiscount(e.target.value)}
                      className="min-h-[40px] w-full rounded-lg border border-slate-300 px-2.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Ongkir (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={posShipping}
                      onChange={(e) => setPosShipping(e.target.value)}
                      className="min-h-[40px] w-full rounded-lg border border-slate-300 px-2.5 text-xs"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-sm font-bold">
                  <span>Total Tagihan</span>
                  <span className="text-blue-700">{formatIDR(posGrandTotal)}</span>
                </div>

                <button
                  type="submit"
                  className="min-h-[44px] w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Simpan Transaksi & Cetak Nota
                </button>
              </form>
            </div>

            {/* Buku Besar Transaksi */}
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-slate-900">Daftar Semua Pesanan</h2>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Cari kode / nama..."
                    className="min-h-[40px] rounded-lg border border-slate-300 px-3 text-xs"
                  />
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs"
                  >
                    <option value="Semua">Semua Status</option>
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5">Kode & Waktu</th>
                      <th className="px-3 py-2.5">Pelanggan</th>
                      <th className="px-3 py-2.5">Total</th>
                      <th className="px-3 py-2.5">Ubah Status</th>
                      <th className="px-3 py-2.5 text-right">Faktur</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((o) => (
                      <tr key={o.id}>
                        <td className="px-3 py-3">
                          <div className="font-mono font-semibold text-slate-900">
                            {o.order_code}
                          </div>
                          <div className="text-slate-500">
                            {new Date(o.created_at).toLocaleDateString('id-ID')} • {o.channel}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-semibold text-slate-900">{o.customer_name}</div>
                          <div className="text-slate-500">{o.customer_phone}</div>
                        </td>
                        <td className="px-3 py-3 font-semibold text-slate-900">
                          {formatIDR(o.total_amount)}
                        </td>
                        <td className="px-3 py-3">
                          <select
                            value={o.status}
                            onChange={(e) => handleStatusChange(o, e.target.value)}
                            className="min-h-[36px] rounded border border-slate-300 bg-white px-2 text-xs font-medium"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-3 text-right">
                          <button
                            onClick={() => setInvoiceOrder(o)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded border border-slate-300 px-2.5 py-1 font-medium text-slate-800 hover:bg-slate-100"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Nota
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===============================================================
            TAB 4: PELANGGAN & TEKNISI
           =============================================================== */}
        {activeTab === 'customers' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Database Pelanggan & Mitra Teknisi
                </h2>
                <p className="text-xs text-slate-600">
                  Kelola daftar pelanggan reguler, teknisi konter, dan pembeli grosir.
                </p>
              </div>
              <button
                onClick={() => setCustomerModalOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                <Plus className="h-4 w-4" />
                Tambah Pelanggan
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Nama</th>
                    <th className="px-4 py-3">WhatsApp</th>
                    <th className="px-4 py-3">Kategori Mitra</th>
                    <th className="px-4 py-3">Alamat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{c.name}</td>
                      <td className="px-4 py-3 text-slate-700">{c.phone}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800">
                          {c.tier}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{c.address || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ===============================================================
            TAB 5: RETUR & GARANSI RMA
           =============================================================== */}
        {activeTab === 'rma' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await dbService.saveRma(rmaForm);
                setRmaForm({
                  order_code: '',
                  customer_name: '',
                  product_name: '',
                  issue_desc: ''
                });
                await loadData();
                notify('Tiket klaim garansi RMA dicatat');
              }}
              className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4"
            >
              <h2 className="text-base font-bold text-slate-900">Catat Klaim Garansi RMA</h2>
              <input
                required
                placeholder="Kode Pesanan (#FWP-...)"
                value={rmaForm.order_code}
                onChange={(e) => setRmaForm({ ...rmaForm, order_code: e.target.value })}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
              <input
                required
                placeholder="Nama Pelanggan / Konter"
                value={rmaForm.customer_name}
                onChange={(e) => setRmaForm({ ...rmaForm, customer_name: e.target.value })}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
              <input
                required
                placeholder="Nama Sparepart"
                value={rmaForm.product_name}
                onChange={(e) => setRmaForm({ ...rmaForm, product_name: e.target.value })}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
              <textarea
                required
                rows={3}
                placeholder="Keluhan kerusakan (segel utuh / belum dilem)"
                value={rmaForm.issue_desc}
                onChange={(e) => setRmaForm({ ...rmaForm, issue_desc: e.target.value })}
                className="w-full rounded-lg border border-slate-300 p-3 text-sm"
              />
              <button
                type="submit"
                className="min-h-[44px] w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Simpan Tiket RMA
              </button>
            </form>

            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8">
              <h2 className="mb-4 text-base font-bold text-slate-900">Daftar Klaim Garansi</h2>
              <div className="space-y-3">
                {rmas.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {r.rma_code}
                        </span>
                        <span className="text-xs text-slate-500">({r.order_code})</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {r.product_name} — {r.customer_name}
                      </p>
                      <p className="text-xs text-slate-600">{r.issue_desc}</p>
                    </div>
                    <select
                      value={r.status}
                      onChange={async (e) => {
                        await dbService.updateRmaStatus(r.id, e.target.value);
                        await loadData();
                        notify('Status RMA diperbarui');
                      }}
                      className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium"
                    >
                      <option value="Menunggu Pemeriksaan">Menunggu Pemeriksaan</option>
                      <option value="Disetujui (Tukar Baru)">Disetujui (Tukar Baru)</option>
                      <option value="Ditolak">Ditolak</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ===============================================================
            TAB 6: LAPORAN & PENGATURAN SUPABASE
           =============================================================== */}
        {activeTab === 'reports' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-bold text-slate-900">Ekspor Laporan Penjualan</h2>
              <p className="text-sm text-slate-600">
                Unduh seluruh riwayat transaksi dalam format CSV untuk pembukuan Excel atau audit
                pajak.
              </p>
              <button
                onClick={exportCsvReport}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <Download className="h-4 w-4" />
                Unduh Laporan CSV ({orders.length} Transaksi)
              </button>

              <div className="border-t border-slate-200 pt-4">
                <h3 className="text-sm font-bold text-slate-900">Status Koneksi Database</h3>
                <div className="mt-2 flex items-center gap-2 text-xs text-slate-700">
                  <Database className="h-4 w-4 text-blue-700" />
                  <span>
                    Sumber aktif:{' '}
                    <strong>
                      {dataSource === 'supabase'
                        ? 'Supabase PostgreSQL Production'
                        : 'Penyimpanan Browser (Isi VITE_SUPABASE_URL di Vercel untuk aktivasi penuh)'}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await dbService.saveSettings(settings);
                notify('Pengaturan toko disimpan');
              }}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
            >
              <div className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-slate-700" />
                <h2 className="text-base font-bold text-slate-900">Identitas Toko & Faktur</h2>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Nama Toko</label>
                <input
                  type="text"
                  value={settings.store_name}
                  onChange={(e) => setSettings({ ...settings, store_name: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Slogan</label>
                <input
                  type="text"
                  value={settings.tagline}
                  onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nomor WhatsApp Admin
                </label>
                <input
                  type="text"
                  value={settings.whatsapp}
                  onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Alamat Toko</label>
                <input
                  type="text"
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Simpan Pengaturan
              </button>
            </form>
          </div>
        )}
      </main>

      {/* =================================================================
          MODAL TAMBAH / EDIT PRODUK
         ================================================================= */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingProduct ? 'Edit Data Sparepart' : 'Tambah Sparepart Baru'}
              </h3>
              <button
                onClick={() => setProductModalOpen(false)}
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Kode SKU</label>
                  <input
                    required
                    type="text"
                    value={productForm.sku}
                    onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Kategori</label>
                  <select
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nama Sparepart
                </label>
                <input
                  required
                  type="text"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Merek HP</label>
                  <input
                    type="text"
                    value={productForm.brand}
                    onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })}
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Stok Awal</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Min. Stok</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={productForm.min_stock}
                    onChange={(e) => setProductForm({ ...productForm, min_stock: e.target.value })}
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Harga Modal (Rp)
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={productForm.buy_price}
                    onChange={(e) => setProductForm({ ...productForm, buy_price: e.target.value })}
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Harga Jual (Rp)
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={productForm.sell_price}
                    onChange={(e) => setProductForm({ ...productForm, sell_price: e.target.value })}
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="min-h-[44px] rounded-lg border border-slate-300 px-4 text-sm font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Simpan Sparepart
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================
          MODAL TAMBAH PELANGGAN
         ================================================================= */}
      {customerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Tambah Pelanggan / Teknisi</h3>
              <button
                onClick={() => setCustomerModalOpen(false)}
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await dbService.saveCustomer(customerForm);
                setCustomerModalOpen(false);
                setCustomerForm({
                  name: '',
                  phone: '',
                  email: '',
                  tier: 'Teknisi Konter',
                  address: ''
                });
                await loadData();
                notify('Data pelanggan ditambahkan');
              }}
              className="space-y-3"
            >
              <input
                required
                placeholder="Nama Lengkap / Nama Konter"
                value={customerForm.name}
                onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
              <input
                required
                placeholder="Nomor WhatsApp"
                value={customerForm.phone}
                onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
              <select
                value={customerForm.tier}
                onChange={(e) => setCustomerForm({ ...customerForm, tier: e.target.value })}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="Reguler">Reguler</option>
                <option value="Teknisi Konter">Teknisi Konter</option>
                <option value="Grosir">Grosir</option>
              </select>
              <textarea
                rows={2}
                placeholder="Alamat"
                value={customerForm.address}
                onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
                className="w-full rounded-lg border border-slate-300 p-3 text-sm"
              />
              <button
                type="submit"
                className="min-h-[44px] w-full rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Simpan Pelanggan
              </button>
            </form>
          </div>
        </div>
      )}

      {invoiceModalElement}
    </div>
  );
}
