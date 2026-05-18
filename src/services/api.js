// ============================================
// Supabase API Service Layer
// Substitui todas as operações de localStorage
// ============================================
import { supabase } from '../lib/supabase';

// ============================================
// AUTH (Supabase Auth)
// ============================================
export const auth = {
  // Login com email/senha
  async login(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },

  // Cadastrar novo usuário (admin cria funcionários)
  async signUp(email, password, metadata = {}) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: metadata },
    });
    if (error) throw error;
    return data;
  },

  // Logout
  async logout() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  // Sessão atual
  async getSession() {
    const { data: { session } } = await supabase.auth.getSession();
    return session;
  },

  // Usuário atual
  async getUser() {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  },

  // Listener de mudança de auth
  onAuthStateChange(callback) {
    return supabase.auth.onAuthStateChange(callback);
  },
};

// ============================================
// PROFILES (users/employees)
// ============================================
export const profilesApi = {
  async getAll() {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) throw error;
    return data;
  },

  async getById(id) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data;
  },

  async update(id, updates) {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  // Criar funcionário: signup via Supabase Auth + profile auto-criado pelo trigger
  async createEmployee(email, password, metadata) {
    // Admin cria o usuário via Auth
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: metadata,
    });

    // Se admin.createUser não funcionar (anon key), usa signUp normal
    if (error) {
      // Fallback: signup com auto-confirmação desligada
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: metadata },
      });
      if (signUpError) throw signUpError;
      return signUpData;
    }

    return data;
  },
};

// ============================================
// CLIENTS
// ============================================
export const clientsApi = {
  async getAll() {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .order('name', { ascending: true });
    if (error) throw error;
    return data;
  },

  async getById(id) {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data;
  },

  async create(client) {
    const { data, error } = await supabase
      .from('clients')
      .insert(client)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id, updates) {
    const { data, error } = await supabase
      .from('clients')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id) {
    const { error } = await supabase
      .from('clients')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },
};

// ============================================
// PRODUCTS
// ============================================
export const productsApi = {
  async getAll() {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) throw error;
    return data;
  },

  async getById(id) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data;
  },

  async create(product) {
    const { data, error } = await supabase
      .from('products')
      .insert(product)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id, updates) {
    const { data, error } = await supabase
      .from('products')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id) {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  // Deduzir estoque
  async deductStock(productId, quantity) {
    const { error } = await supabase.rpc('deduct_stock', {
      p_product_id: productId,
      p_quantity: quantity,
    });
    if (error) throw error;
  },

  // Restaurar estoque
  async restoreStock(productId, quantity) {
    const { error } = await supabase.rpc('restore_stock', {
      p_product_id: productId,
      p_quantity: quantity,
    });
    if (error) throw error;
  },
};

// ============================================
// SALES
// ============================================
export const salesApi = {
  async getAll() {
    const { data, error } = await supabase
      .from('sales')
      .select(`
        *,
        items:sale_items(*)
      `)
      .order('created_at', { ascending: false });
    if (error) throw error;
    // Mapear items para "products" para compatibilidade com o frontend
    return data.map(sale => ({
      ...sale,
      products: sale.items || [],
    }));
  },

  async getByEmployeeId(employeeId) {
    const { data, error } = await supabase
      .from('sales')
      .select(`
        *,
        items:sale_items(*)
      `)
      .eq('employee_id', employeeId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data.map(sale => ({
      ...sale,
      products: sale.items || [],
    }));
  },

  async create(sale, items) {
    // 1. Inserir a venda
    const { data: saleData, error: saleError } = await supabase
      .from('sales')
      .insert({
        client_name: sale.client_name,
        client_id: sale.client_id || null,
        employee_id: sale.employee_id,
        employee_name: sale.employee_name,
        total: sale.total,
        discount_percent: sale.discount_percent || 0,
        discount_value: sale.discount_value || 0,
        date: sale.date,
        payment_method: sale.payment_method,
        delivery_type: sale.delivery_type || 'pickup',
        delivery_fee: sale.delivery_fee || 0,
        status: 'Ativa',
      })
      .select()
      .single();
    if (saleError) throw saleError;

    // 2. Inserir os itens da venda
    const saleItems = items.map(item => ({
      sale_id: saleData.id,
      product_id: item.productId || item.product_id,
      name: item.name,
      quantity: item.quantity,
      cost_price: item.costPrice || item.cost_price || 0,
      unit_price: item.unitPrice || item.unit_price,
      subtotal: item.subtotal,
    }));

    const { error: itemsError } = await supabase
      .from('sale_items')
      .insert(saleItems);
    if (itemsError) throw itemsError;

    // 3. Deduzir estoque de cada produto
    for (const item of items) {
      await productsApi.deductStock(
        item.productId || item.product_id,
        item.quantity
      );
    }

    return { ...saleData, products: saleItems };
  },

  async update(id, sale, newItems, oldItems) {
    // 1. Restaurar estoque antigo
    if (oldItems) {
      for (const item of oldItems) {
        await productsApi.restoreStock(
          item.productId || item.product_id,
          item.quantity
        );
      }
    }

    // 2. Atualizar a venda
    const { data: saleData, error: saleError } = await supabase
      .from('sales')
      .update({
        client_name: sale.client_name,
        client_id: sale.client_id || null,
        employee_id: sale.employee_id,
        employee_name: sale.employee_name,
        total: sale.total,
        discount_percent: sale.discount_percent || 0,
        discount_value: sale.discount_value || 0,
        date: sale.date,
        payment_method: sale.payment_method,
        delivery_type: sale.delivery_type || 'pickup',
        delivery_fee: sale.delivery_fee || 0,
      })
      .eq('id', id)
      .select()
      .single();
    if (saleError) throw saleError;

    // 3. Deletar itens antigos e inserir novos
    await supabase.from('sale_items').delete().eq('sale_id', id);

    const saleItems = newItems.map(item => ({
      sale_id: id,
      product_id: item.productId || item.product_id,
      name: item.name,
      quantity: item.quantity,
      cost_price: item.costPrice || item.cost_price || 0,
      unit_price: item.unitPrice || item.unit_price,
      subtotal: item.subtotal,
    }));

    const { error: itemsError } = await supabase
      .from('sale_items')
      .insert(saleItems);
    if (itemsError) throw itemsError;

    // 4. Deduzir estoque novo
    for (const item of newItems) {
      await productsApi.deductStock(
        item.productId || item.product_id,
        item.quantity
      );
    }

    return { ...saleData, products: saleItems };
  },

  async cancel(id, items) {
    // 1. Restaurar estoque
    for (const item of items) {
      await productsApi.restoreStock(
        item.productId || item.product_id,
        item.quantity
      );
    }

    // 2. Marcar como cancelada
    const { data, error } = await supabase
      .from('sales')
      .update({ status: 'Cancelada' })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};

// ============================================
// EXPENSES
// ============================================
export const expensesApi = {
  async getAll() {
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .order('date', { ascending: false });
    if (error) throw error;
    return data;
  },

  async create(expense) {
    const { data, error } = await supabase
      .from('expenses')
      .insert(expense)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id, updates) {
    const { data, error } = await supabase
      .from('expenses')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id) {
    const { error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },
};

// ============================================
// DISCOUNT REQUESTS
// ============================================
export const discountRequestsApi = {
  async getAll() {
    const { data, error } = await supabase
      .from('discount_requests')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },

  async getByEmployeeId(employeeId) {
    const { data, error } = await supabase
      .from('discount_requests')
      .select('*')
      .eq('employee_id', employeeId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },

  async create(request) {
    const { data, error } = await supabase
      .from('discount_requests')
      .insert(request)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async respond(id, approved) {
    const { data, error } = await supabase
      .from('discount_requests')
      .update({
        status: approved ? 'approved' : 'rejected',
        responded_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id) {
    const { error } = await supabase
      .from('discount_requests')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },
};

// ============================================
// REALTIME SUBSCRIPTIONS
// Substitui o mecanismo de CustomEvent do localStorage
// ============================================
export const realtime = {
  // Inscrever em mudanças de uma tabela
  subscribe(table, callback) {
    const channel = supabase
      .channel(`public:${table}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        (payload) => callback(payload)
      )
      .subscribe();

    // Retorna função para cancelar inscrição
    return () => supabase.removeChannel(channel);
  },

  // Inscrever em múltiplas tabelas
  subscribeMultiple(tables, callback) {
    const unsubscribes = tables.map(table =>
      this.subscribe(table, callback)
    );
    return () => unsubscribes.forEach(unsub => unsub());
  },
};
