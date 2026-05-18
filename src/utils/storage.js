// LocalStorage utility helpers
export const storage = {
  get(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      window.dispatchEvent(new CustomEvent('data-updated', { detail: key }));
      return true;
    } catch {
      return false;
    }
  },

  remove(key) {
    localStorage.removeItem(key);
  },
};

// Get all users
export const getUsers = () => storage.get('users') || [];
export const setUsers = (users) => storage.set('users', users);

// Get all clients
export const getClients = () => storage.get('clients') || [];
export const setClients = (clients) => storage.set('clients', clients);

// Get all products
export const getProducts = () => storage.get('products') || [];
export const setProducts = (products) => storage.set('products', products);

// Get all sales
export const getSales = () => storage.get('sales') || [];
export const setSales = (sales) => storage.set('sales', sales);

// Discount requests
export const getDiscountRequests = () => storage.get('discountRequests') || [];
export const setDiscountRequests = (requests) => storage.set('discountRequests', requests);

// Expenses
export const getExpenses = () => storage.get('expenses') || [];
export const setExpenses = (expenses) => storage.set('expenses', expenses);

// Session management
export const getSession = () => storage.get('session');
export const setSession = (session) => storage.set('session', session);
export const clearSession = () => storage.remove('session');

// Generate unique ID
export const generateId = (prefix = 'id') => {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};


