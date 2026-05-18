// Helper utilities

// Checks if a role has admin-level access (admin or manager)
export const isAdminRole = (role) => role === 'admin' || role === 'manager';

export const formatCurrency = (value) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

export const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const formatDateTime = (dateString) => {
  return new Date(dateString).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const isToday = (dateString) => {
  const date = new Date(dateString);
  const today = new Date();
  return date.toDateString() === today.toDateString();
};

// Check if today is the client's birthday (same day and month, any year)
export const isBirthday = (dateString) => {
  if (!dateString) return false;
  const date = new Date(dateString + 'T00:00:00');
  const today = new Date();
  return date.getDate() === today.getDate() && date.getMonth() === today.getMonth();
};

// Generate WhatsApp birthday message link with configurable discount
export const getWhatsAppBirthdayLink = (phone, clientName, discount = 20) => {
  // Clean phone number: remove all non-digits
  const cleanPhone = phone.replace(/\D/g, '');
  // Add Brazil country code if not present
  const fullPhone = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
  const firstName = clientName.split(' ')[0];
  const message = encodeURIComponent(
    `Olá ${firstName}! 🎂🎉\n\n` +
    `A equipe Empire Select deseja um Feliz Aniversário!\n\n` +
    `Para comemorar essa data especial, preparamos um desconto exclusivo de *${discount}%* em qualquer produto da nossa loja!\n\n` +
    `Venha nos visitar e aproveite! 🛍️`
  );
  return `https://wa.me/${fullPhone}?text=${message}`;
};

export const isInDateRange = (dateString, startDate, endDate) => {
  const date = new Date(dateString);
  const start = new Date(startDate);
  const end = new Date(endDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);
  return date >= start && date <= end;
};

export const getDaysAgo = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(0, 0, 0, 0);
  return date;
};

export const getStartOfMonth = (date = new Date()) => {
  return new Date(date.getFullYear(), date.getMonth(), 1);
};

export const getStartOfYear = (date = new Date()) => {
  return new Date(date.getFullYear(), 0, 1);
};

export const filterSalesByPeriod = (sales, period, customStart, customEnd) => {
  const now = new Date();
  const activeSales = sales.filter((s) => s.status === 'Ativa');

  switch (period) {
    case 'today':
      return activeSales.filter((s) => isToday(s.date));
    case '15days':
      return activeSales.filter((s) => new Date(s.date) >= getDaysAgo(15));
    case '30days':
      return activeSales.filter((s) => new Date(s.date) >= getDaysAgo(30));
    case 'month':
      return activeSales.filter((s) => new Date(s.date) >= getStartOfMonth(now));
    case 'year':
      return activeSales.filter((s) => new Date(s.date) >= getStartOfYear(now));
    case 'custom':
      if (customStart && customEnd) {
        return activeSales.filter((s) => isInDateRange(s.date, customStart, customEnd));
      }
      return activeSales;
    case 'all':
    default:
      return activeSales;
  }
};

export const playSuccessSound = () => {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
    oscillator.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.1); // E5
    oscillator.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.2); // G5

    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);

    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + 0.4);
  } catch (e) {
    // Audio not supported
  }
};

export const paymentMethods = [
  'Cartão de Crédito',
  'Cartão de Débito',
  'PIX',
  'Dinheiro',
  'Boleto',
];

export const productCategories = [
  'Camisetas',
  'Camisas',
  'Calças',
  'Vestidos',
  'Saias',
  'Shorts',
  'Blazers',
  'Jaquetas',
  'Acessórios',
  'Calçados',
];

export const expenseCategories = [
  'Aluguel',
  'Energia Elétrica',
  'Água',
  'Internet',
  'Telefone',
  'Salários',
  'Fornecedores',
  'Marketing',
  'Manutenção',
  'Material de Escritório',
  'Transporte',
  'Impostos',
  'Seguros',
  'Limpeza',
  'Outros',
];
