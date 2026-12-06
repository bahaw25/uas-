import { supabase, isSupabaseConfigured } from './supabaseClient';
import {
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS,
  INITIAL_ORDERS,
  INITIAL_RMAS,
  INITIAL_SETTINGS
} from './seedData';

const STORAGE_KEY = 'fwparts_vercel_fallback_v1';

function readLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Abaikan error storage browser
  }
  const initial = {
    products: INITIAL_PRODUCTS,
    customers: INITIAL_CUSTOMERS,
    orders: INITIAL_ORDERS,
    rmas: INITIAL_RMAS,
    settings: INITIAL_SETTINGS
  };
  writeLocal(initial);
  return initial;
}

function writeLocal(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Abaikan kuota penuh
  }
}

export const dbService = {
  async fetchAll() {
    if (!isSupabaseConfigured) {
      return { source: 'local', ...readLocal() };
    }

    const [prodRes, custRes, ordRes, rmaRes, setRes] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('customers').select('*').order('created_at', { ascending: false }),
      supabase
        .from('orders')
        .select('*, order_items(*)')
        .order('created_at', { ascending: false }),
      supabase.from('rma_claims').select('*').order('created_at', { ascending: false }),
      supabase.from('store_settings').select('*').eq('id', 1).maybeSingle()
    ]);

    if (prodRes.error) throw prodRes.error;

    const formattedOrders = (ordRes.data || []).map((o) => ({
      ...o,
      items: o.order_items || []
    }));

    return {
      source: 'supabase',
      products: prodRes.data || [],
      customers: custRes.data || [],
      orders: formattedOrders,
      rmas: rmaRes.data || [],
      settings: setRes.data || INITIAL_SETTINGS
    };
  },

  async saveProduct(payload, editingId = null) {
    if (!isSupabaseConfigured) {
      const db = readLocal();
      if (editingId) {
        db.products = db.products.map((p) =>
          p.id === editingId ? { ...p, ...payload } : p
        );
      } else {
        db.products.unshift({
          ...payload,
          id: 'prod-' + Date.now(),
          sold_count: 0
        });
      }
      writeLocal(db);
      return;
    }

    if (editingId) {
      const { error } = await supabase
        .from('products')
        .update({ ...payload, updated_at: new Date().toISOString() })
        .eq('id', editingId);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('products').insert([payload]);
      if (error) throw error;
    }
  },

  async deleteProduct(id) {
    if (!isSupabaseConfigured) {
      const db = readLocal();
      db.products = db.products.filter((p) => p.id !== id);
      writeLocal(db);
      return;
    }
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw error;
  },

  async restockProduct(id, addQty) {
    if (!isSupabaseConfigured) {
      const db = readLocal();
      db.products = db.products.map((p) =>
        p.id === id ? { ...p, stock: Number(p.stock) + Number(addQty) } : p
      );
      writeLocal(db);
      return;
    }
    const { data: current, error: fetchErr } = await supabase
      .from('products')
      .select('stock')
      .eq('id', id)
      .single();
    if (fetchErr) throw fetchErr;

    const { error } = await supabase
      .from('products')
      .update({ stock: Number(current.stock) + Number(addQty), updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw error;
  },

  async createOrder(orderPayload, items) {
    const code =
      '#FWP-' +
      new Date().toISOString().slice(0, 10).replace(/-/g, '') +
      '-' +
      Math.floor(1000 + Math.random() * 9000);

    if (!isSupabaseConfigured) {
      const db = readLocal();
      const newOrder = {
        ...orderPayload,
        id: 'ord-' + Date.now(),
        order_code: code,
        created_at: new Date().toISOString(),
        items
      };
      db.orders.unshift(newOrder);

      for (const item of items) {
        db.products = db.products.map((p) =>
          p.id === item.product_id
            ? {
                ...p,
                stock: Math.max(0, Number(p.stock) - Number(item.qty)),
                sold_count: Number(p.sold_count || 0) + Number(item.qty)
              }
            : p
        );
      }
      writeLocal(db);
      return newOrder;
    }

    const payloadToInsert = {
      order_code: code,
      customer_name: orderPayload.customer_name,
      customer_phone: orderPayload.customer_phone,
      shipping_address: orderPayload.shipping_address || '',
      channel: orderPayload.channel || 'POS Kasir',
      status: orderPayload.status || 'Diproses',
      discount: orderPayload.discount || 0,
      shipping_cost: orderPayload.shipping_cost || 0,
      total_amount: orderPayload.total_amount,
      notes: orderPayload.notes || ''
    };
    if (orderPayload.user_id) {
      payloadToInsert.user_id = orderPayload.user_id;
    }

    let { data: createdOrder, error: ordErr } = await supabase
      .from('orders')
      .insert([payloadToInsert])
      .select()
      .single();

    // Kompatibilitas mundur jika kolom user_id belum ditambahkan di tabel orders
    if (ordErr && payloadToInsert.user_id && (ordErr.message || '').toLowerCase().includes('user_id')) {
      delete payloadToInsert.user_id;
      const retry = await supabase.from('orders').insert([payloadToInsert]).select().single();
      createdOrder = retry.data;
      ordErr = retry.error;
    }

    if (ordErr) throw ordErr;

    const itemRows = items.map((it) => ({
      order_id: createdOrder.id,
      product_id: it.product_id,
      sku: it.sku,
      product_name: it.product_name,
      qty: it.qty,
      unit_price: it.unit_price,
      buy_price: it.buy_price || 0,
      subtotal: it.subtotal
    }));

    const { error: itemsErr } = await supabase.from('order_items').insert(itemRows);
    if (itemsErr) throw itemsErr;

    for (const it of items) {
      await supabase.rpc('decrement_product_stock', {
        p_id: it.product_id,
        p_qty: it.qty
      });
    }

    return { ...createdOrder, items };
  },

  async updateOrderStatus(order, newStatus) {
    const wasCancelled = order.status === 'Dibatalkan';
    const willCancel = newStatus === 'Dibatalkan';

    if (!isSupabaseConfigured) {
      const db = readLocal();
      db.orders = db.orders.map((o) =>
        o.id === order.id ? { ...o, status: newStatus } : o
      );

      if (!wasCancelled && willCancel && Array.isArray(order.items)) {
        for (const it of order.items) {
          db.products = db.products.map((p) =>
            p.id === it.product_id
              ? { ...p, stock: Number(p.stock) + Number(it.qty) }
              : p
          );
        }
      }
      writeLocal(db);
      return;
    }

    const { error } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', order.id);
    if (error) throw error;

    if (!wasCancelled && willCancel && Array.isArray(order.items)) {
      for (const it of order.items) {
        if (it.product_id) {
          await this.restockProduct(it.product_id, it.qty);
        }
      }
    }
  },

  async saveCustomer(payload) {
    if (!isSupabaseConfigured) {
      const db = readLocal();
      db.customers.unshift({ ...payload, id: 'cust-' + Date.now() });
      writeLocal(db);
      return;
    }
    const { error } = await supabase.from('customers').insert([payload]);
    if (error) throw error;
  },

  async saveRma(payload) {
    const rmaCode = 'RMA-' + new Date().toISOString().slice(0, 7).replace('-', '') + '-' + Math.floor(100 + Math.random() * 900);
    if (!isSupabaseConfigured) {
      const db = readLocal();
      db.rmas.unshift({
        ...payload,
        id: 'rma-' + Date.now(),
        rma_code: rmaCode,
        created_at: new Date().toISOString()
      });
      writeLocal(db);
      return;
    }
    const rmaPayload = { ...payload, rma_code: rmaCode };
    let { error } = await supabase.from('rma_claims').insert([rmaPayload]);
    if (error && rmaPayload.user_id && (error.message || '').toLowerCase().includes('user_id')) {
      const { user_id, ...fallbackPayload } = rmaPayload;
      const retry = await supabase.from('rma_claims').insert([fallbackPayload]);
      error = retry.error;
    }
    if (error) throw error;
  },

  async updateRmaStatus(id, status) {
    if (!isSupabaseConfigured) {
      const db = readLocal();
      db.rmas = db.rmas.map((r) => (r.id === id ? { ...r, status } : r));
      writeLocal(db);
      return;
    }
    const { error } = await supabase
      .from('rma_claims')
      .update({ status })
      .eq('id', id);
    if (error) throw error;
  },

  async saveSettings(payload) {
    if (!isSupabaseConfigured) {
      const db = readLocal();
      db.settings = { ...db.settings, ...payload };
      writeLocal(db);
      return;
    }
    const { error } = await supabase
      .from('store_settings')
      .upsert({ id: 1, ...payload, updated_at: new Date().toISOString() });
    if (error) throw error;
  }
};
