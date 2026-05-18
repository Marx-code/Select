import { useState } from 'react';
import { getSales, setSales, getProducts, setProducts, getUsers, getClients, generateId, getDiscountRequests, setDiscountRequests } from '../../utils/storage';
import { useAuth } from '../../context/AuthContext';
import { showAlert } from '../../components/UI/Alert';
import Modal from '../../components/UI/Modal';
import Receipt, { printReceipt } from '../../components/UI/Receipt';
import { formatCurrency, formatDate, paymentMethods, playSuccessSound } from '../../utils/helpers';
import {
  Plus, Search, ShoppingCart, Eye, Edit, XCircle, ChevronDown, ChevronUp, Trash2, ShoppingBag, CreditCard, User, Calendar, Package, Printer, Store, Truck, Percent, Clock, CheckCircle, XOctagon, Send, Tag,
} from 'lucide-react';

export default function SalesPage({ employeeOnly = false }) {
  const { user } = useAuth();
  const [sales, setSalesState] = useState(getSales());
  const [products, setProductsState] = useState(getProducts());
  const [search, setSearch] = useState('');
  const [clientSearch, setClientSearch] = useState('');
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [showSaleModal, setShowSaleModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [selectedSale, setSelectedSale] = useState(null);
  const [editingSale, setEditingSale] = useState(null);

  // Sale form state
  const [clientId, setClientId] = useState('');
  const [clientName, setClientName] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [saleDate, setSaleDate] = useState(new Date().toISOString().split('T')[0]);
  const [cartItems, setCartItems] = useState([]);
  const [showSummary, setShowSummary] = useState(false);
  const [deliveryType, setDeliveryType] = useState('pickup'); // 'pickup' or 'delivery'
  const [deliveryFee, setDeliveryFee] = useState('');
  const [discountPercent, setDiscountPercent] = useState('');
  const [discountRequests, setDiscountRequestsState] = useState(getDiscountRequests());
  const [approvedRequestId, setApprovedRequestId] = useState(null); // Track if using an approved request

  const employees = getUsers().filter((u) => u.role === 'employee' && u.status === 'active');
  const clients = getClients();

  const displayedSales = employeeOnly
    ? sales.filter((s) => s.employeeId === user.id)
    : sales;

  const filtered = displayedSales.filter(
    (s) =>
      s.client.toLowerCase().includes(search.toLowerCase()) ||
      s.employeeName.toLowerCase().includes(search.toLowerCase()) ||
      s.id.toLowerCase().includes(search.toLowerCase())
  ).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const resetForm = () => {
    setClientId('');
    setClientName('');
    setClientSearch('');
    setShowClientDropdown(false);
    setProductSearch('');
    setSelectedEmployee(employeeOnly ? user.id : '');
    setPaymentMethod('');
    setSaleDate(new Date().toISOString().split('T')[0]);
    setCartItems([]);
    setShowSummary(false);
    setEditingSale(null);
    setDeliveryType('pickup');
    setDeliveryFee('');
    setDiscountPercent('');
    setApprovedRequestId(null);
  };

  const openNewSale = () => {
    resetForm();
    if (employeeOnly) setSelectedEmployee(user.id);
    setShowSaleModal(true);
  };

  const openEditSale = (sale) => {
    setClientId(sale.clientId || '');
    setClientName(sale.client);
    setClientSearch(sale.client);
    setSelectedEmployee(sale.employeeId);
    setPaymentMethod(sale.paymentMethod);
    setSaleDate(sale.date.split('T')[0]);
    setCartItems(sale.products.map((p) => ({ ...p })));
    setEditingSale(sale);
    setShowSummary(false);
    setDeliveryType(sale.deliveryType || 'pickup');
    setDeliveryFee(sale.deliveryFee ? String(sale.deliveryFee) : '');
    setDiscountPercent(sale.discountPercent ? String(sale.discountPercent) : '');
    setShowSaleModal(true);
  };

  const addToCart = (product) => {
    const existing = cartItems.find((i) => i.productId === product.id);
    if (existing) {
      showAlert('Produto já adicionado. Altere a quantidade.', 'warning');
      return;
    }
    setCartItems([...cartItems, {
      productId: product.id,
      name: product.name,
      quantity: 1,
      costPrice: product.costPrice || 0,
      unitPrice: product.price,
      subtotal: product.price,
    }]);
  };

  const updateCartQuantity = (productId, quantity) => {
    const currentProducts = getProducts();
    const prod = currentProducts.find((p) => p.id === productId);
    if (!prod) return;

    let availableStock = prod.stock;
    if (editingSale) {
      const oldItem = editingSale.products.find((p) => p.productId === productId);
      if (oldItem) availableStock += oldItem.quantity;
    }

    if (quantity > availableStock) {
      showAlert(`Estoque insuficiente. Disponível: ${availableStock}`, 'error');
      return;
    }

    if (quantity <= 0) {
      setCartItems(cartItems.filter((i) => i.productId !== productId));
      return;
    }

    setCartItems(cartItems.map((i) =>
      i.productId === productId
        ? { ...i, quantity, subtotal: i.unitPrice * quantity }
        : i
    ));
  };

  const removeFromCart = (productId) => {
    setCartItems(cartItems.filter((i) => i.productId !== productId));
  };

  const cartSubtotal = cartItems.reduce((sum, i) => sum + i.subtotal, 0);
  const parsedDeliveryFee = deliveryType === 'delivery' ? (parseFloat(deliveryFee) || 0) : 0;
  const parsedDiscountPercent = parseFloat(discountPercent) || 0;
  const discountValue = parsedDiscountPercent > 0 ? (cartSubtotal * parsedDiscountPercent) / 100 : 0;
  const cartTotal = cartSubtotal + parsedDeliveryFee - discountValue;

  // Max discount employee can apply without approval
  const MAX_EMPLOYEE_DISCOUNT = 5;
  const needsApproval = employeeOnly && parsedDiscountPercent > MAX_EMPLOYEE_DISCOUNT;
  const canApplyDiscount = !employeeOnly || parsedDiscountPercent <= MAX_EMPLOYEE_DISCOUNT || approvedRequestId;

  // Refresh discount requests
  const refreshDiscountRequests = () => {
    setDiscountRequestsState(getDiscountRequests());
  };

  // Create a discount request for admin approval
  const handleRequestDiscount = () => {
    const finalClientName = clientId ? (clients.find(c => c.id === clientId)?.name || clientName) : clientName;
    if (!finalClientName || !selectedEmployee || !paymentMethod || cartItems.length === 0) {
      showAlert('Preencha todos os campos e adicione produtos.', 'error');
      return;
    }

    const request = {
      id: generateId('disc'),
      employeeId: user.id,
      employeeName: user.name,
      clientName: finalClientName,
      clientId: clientId || null,
      cartTotal: cartSubtotal,
      discountPercent: parsedDiscountPercent,
      discountValue: discountValue,
      status: 'pending',
      createdAt: new Date().toISOString(),
      respondedAt: null,
      saleData: {
        clientId: clientId || null,
        clientName: finalClientName,
        employeeId: selectedEmployee,
        cartItems: [...cartItems],
        paymentMethod,
        deliveryType,
        deliveryFee: parsedDeliveryFee,
        saleDate,
      },
    };

    const current = getDiscountRequests();
    setDiscountRequests([...current, request]);
    setDiscountRequestsState([...current, request]);
    setShowSaleModal(false);
    resetForm();
    showAlert('Solicitação de desconto enviada ao administrador!', 'success');
  };

  // Use an approved discount request to create the sale
  const handleUseApprovedRequest = (request) => {
    const sd = request.saleData;
    setClientId(sd.clientId || '');
    setClientName(sd.clientName);
    setClientSearch(sd.clientName);
    setSelectedEmployee(sd.employeeId);
    setPaymentMethod(sd.paymentMethod);
    setSaleDate(sd.saleDate);
    setCartItems(sd.cartItems.map((p) => ({ ...p })));
    setDeliveryType(sd.deliveryType || 'pickup');
    setDeliveryFee(sd.deliveryFee ? String(sd.deliveryFee) : '');
    setDiscountPercent(String(request.discountPercent));
    setApprovedRequestId(request.id);
    setEditingSale(null);
    setShowSummary(false);
    setShowSaleModal(true);
  };

  // Pending/approved requests for this employee
  const myPendingRequests = discountRequests.filter(r => r.employeeId === user.id && r.status === 'pending');
  const myApprovedRequests = discountRequests.filter(r => r.employeeId === user.id && r.status === 'approved');
  const myRejectedRequests = discountRequests.filter(r => r.employeeId === user.id && r.status === 'rejected');

  // Dismiss rejected request
  const dismissRequest = (requestId) => {
    const current = getDiscountRequests().filter(r => r.id !== requestId);
    setDiscountRequests(current);
    setDiscountRequestsState(current);
  };

  const handleSaveSale = () => {
    const finalClientName = clientId ? (clients.find(c => c.id === clientId)?.name || clientName) : clientName;
    if (!finalClientName || !selectedEmployee || !paymentMethod || cartItems.length === 0) {
      showAlert('Preencha todos os campos e adicione produtos.', 'error');
      return;
    }

    const emp = getUsers().find((u) => u.id === selectedEmployee);
    let currentProducts = getProducts();

    if (editingSale) {
      // Restore old stock
      editingSale.products.forEach((item) => {
        currentProducts = currentProducts.map((p) =>
          p.id === item.productId ? { ...p, stock: p.stock + item.quantity } : p
        );
      });
    }

    // Validate and deduct stock
    for (const item of cartItems) {
      const prod = currentProducts.find((p) => p.id === item.productId);
      if (!prod || prod.stock < item.quantity) {
        showAlert(`Estoque insuficiente para "${item.name}".`, 'error');
        return;
      }
    }

    cartItems.forEach((item) => {
      currentProducts = currentProducts.map((p) =>
        p.id === item.productId ? { ...p, stock: p.stock - item.quantity } : p
      );
    });

    let updatedSales;
    if (editingSale) {
      updatedSales = sales.map((s) =>
        s.id === editingSale.id
          ? {
              ...s,
              client: finalClientName,
              clientId: clientId || null,
              employeeId: selectedEmployee,
              employeeName: emp?.name || '',
              products: cartItems,
              total: cartTotal,
              discountPercent: parsedDiscountPercent,
              discountValue: discountValue,
              date: new Date(saleDate + 'T12:00:00').toISOString(),
              paymentMethod,
              deliveryType,
              deliveryFee: parsedDeliveryFee,
            }
          : s
      );
      showAlert('Venda atualizada com sucesso!', 'success');
    } else {
      const newSale = {
        id: generateId('sale'),
        client: finalClientName,
        clientId: clientId || null,
        employeeId: selectedEmployee,
        employeeName: emp?.name || '',
        products: cartItems,
        total: cartTotal,
        discountPercent: parsedDiscountPercent,
        discountValue: discountValue,
        date: new Date(saleDate + 'T12:00:00').toISOString(),
        paymentMethod,
        deliveryType,
        deliveryFee: parsedDeliveryFee,
        status: 'Ativa',
        createdAt: new Date().toISOString(),
      };
      updatedSales = [...sales, newSale];
      showAlert('Venda registrada com sucesso!', 'success');
      playSuccessSound();

      // After saving, show receipt for printing
      // Remove the approved request if used
      if (approvedRequestId) {
        const current = getDiscountRequests().filter(r => r.id !== approvedRequestId);
        setDiscountRequests(current);
        setDiscountRequestsState(current);
      }

      setTimeout(() => {
        setSelectedSale(newSale);
        setShowReceiptModal(true);
      }, 300);
    }

    setProducts(currentProducts);
    setProductsState(currentProducts);
    setSales(updatedSales);
    setSalesState(updatedSales);
    setShowSaleModal(false);
    resetForm();
  };

  const handleCancelSale = (sale) => {
    if (!confirm('Deseja cancelar esta venda? Os produtos serão devolvidos ao estoque.')) return;

    // Restore stock
    let currentProducts = getProducts();
    sale.products.forEach((item) => {
      currentProducts = currentProducts.map((p) =>
        p.id === item.productId ? { ...p, stock: p.stock + item.quantity } : p
      );
    });

    const updatedSales = sales.map((s) =>
      s.id === sale.id ? { ...s, status: 'Cancelada' } : s
    );

    setProducts(currentProducts);
    setProductsState(currentProducts);
    setSales(updatedSales);
    setSalesState(updatedSales);
    showAlert('Venda cancelada. Estoque restaurado.', 'success');
    setShowDetailModal(false);
  };

  const viewDetail = (sale) => {
    setSelectedSale(sale);
    setShowDetailModal(true);
  };

  const availableProducts = getProducts().filter((p) => {
    let stock = p.stock;
    if (editingSale) {
      const oldItem = editingSale.products.find((i) => i.productId === p.id);
      if (oldItem) stock += oldItem.quantity;
    }
    return stock > 0;
  });

  // Filtered lists for search
  const filteredClients = clients.filter((c) => {
    if (!clientSearch.trim()) return true;
    const q = clientSearch.toLowerCase();
    return c.name.toLowerCase().includes(q) || (c.phone && c.phone.includes(q)) || (c.email && c.email.toLowerCase().includes(q));
  });

  const filteredProducts = availableProducts.filter((p) => {
    if (!productSearch.trim()) return true;
    const q = productSearch.toLowerCase();
    return p.name.toLowerCase().includes(q) || (p.category && p.category.toLowerCase().includes(q));
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Vendas</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            {employeeOnly ? 'Suas vendas realizadas' : 'Gestão de vendas da loja'}
          </p>
        </div>
        <button onClick={openNewSale} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-accent text-white font-semibold shadow-lg shadow-accent-500/30 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all">
          <Plus size={20} /> Nova Venda
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="Buscar por cliente, vendedor ou ID..." value={search} onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500" />
      </div>

      {/* Sales list */}
      <div className="space-y-3">
        {filtered.map((sale) => (
          <div key={sale.id} className={`glass-card p-4 sm:p-5 hover:shadow-xl transition-all animate-slide-up ${sale.status === 'Cancelada' ? 'opacity-60' : ''}`}>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0 ${sale.status === 'Cancelada' ? 'bg-gray-400' : 'gradient-success'} shadow-lg`}>
                  <ShoppingBag size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-gray-900 dark:text-white">{sale.client}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${sale.status === 'Ativa' ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400' : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400'}`}>
                      {sale.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-gray-500 dark:text-gray-400 mt-1">
                    <span className="flex items-center gap-1"><User size={12} />{sale.employeeName}</span>
                    <span className="flex items-center gap-1"><Calendar size={12} />{formatDate(sale.date)}</span>
                    <span className="flex items-center gap-1"><CreditCard size={12} />{sale.paymentMethod}</span>
                    <span className="flex items-center gap-1"><Package size={12} />{sale.products.length} {sale.products.length === 1 ? 'item' : 'itens'}</span>
                    <span className="flex items-center gap-1">
                      {sale.deliveryType === 'delivery' ? <Truck size={12} /> : <Store size={12} />}
                      {sale.deliveryType === 'delivery' ? 'Delivery' : 'Retirada'}
                      {sale.deliveryType === 'delivery' && sale.deliveryFee > 0 && ` (${formatCurrency(sale.deliveryFee)})`}
                    </span>
                    {sale.discountPercent > 0 && (
                      <span className="flex items-center gap-1 text-orange-600 dark:text-orange-400 font-semibold">
                        <Tag size={12} />{sale.discountPercent}% desc.
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 sm:gap-3">
                <span className={`text-lg font-bold ${sale.status === 'Cancelada' ? 'text-gray-400 line-through' : 'text-emerald-600 dark:text-emerald-400'}`}>
                  {formatCurrency(sale.total)}
                </span>
                <button onClick={() => viewDetail(sale)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-primary-500 transition-all" title="Ver detalhes">
                  <Eye size={18} />
                </button>
                {sale.status === 'Ativa' && (employeeOnly || !employeeOnly) && (
                  <>
                    <button onClick={() => openEditSale(sale)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-blue-500 transition-all" title="Editar">
                      <Edit size={18} />
                    </button>
                    <button onClick={() => handleCancelSale(sale)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-red-500 transition-all" title="Cancelar">
                      <XCircle size={18} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12"><ShoppingCart size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" /><p className="text-gray-500 dark:text-gray-400">Nenhuma venda encontrada</p></div>
      )}

      {/* Discount Requests Panel - Employee Only */}
      {employeeOnly && (myApprovedRequests.length > 0 || myPendingRequests.length > 0 || myRejectedRequests.length > 0) && (
        <div className="space-y-3 animate-fade-in">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Percent size={20} className="text-orange-500" />
            Solicitações de Desconto
          </h2>

          {/* Approved */}
          {myApprovedRequests.map((req) => (
            <div key={req.id} className="glass-card p-4 border-2 border-emerald-300 dark:border-emerald-700 animate-slide-up">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                  <CheckCircle size={20} className="text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-emerald-700 dark:text-emerald-400 text-sm">Desconto Aprovado!</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{req.clientName} — {req.discountPercent}% ({formatCurrency(req.discountValue)})</p>
                </div>
                <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(req.cartTotal - req.discountValue)}</span>
              </div>
              <button
                onClick={() => handleUseApprovedRequest(req)}
                className="w-full py-2.5 rounded-xl gradient-success text-white font-bold shadow-lg shadow-success-500/30 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <ShoppingCart size={18} /> Finalizar Venda com Desconto
              </button>
            </div>
          ))}

          {/* Pending */}
          {myPendingRequests.map((req) => (
            <div key={req.id} className="glass-card p-4 border-2 border-amber-300 dark:border-amber-700 opacity-80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center">
                  <Clock size={20} className="text-amber-600 dark:text-amber-400 animate-pulse" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-amber-700 dark:text-amber-400 text-sm">Aguardando Aprovação</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{req.clientName} — {req.discountPercent}% ({formatCurrency(req.discountValue)})</p>
                </div>
                <span className="text-sm font-bold text-gray-500 dark:text-gray-400">{formatCurrency(req.cartTotal)}</span>
              </div>
            </div>
          ))}

          {/* Rejected */}
          {myRejectedRequests.map((req) => (
            <div key={req.id} className="glass-card p-4 border-2 border-red-300 dark:border-red-700 opacity-70">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/40 flex items-center justify-center">
                  <XOctagon size={20} className="text-red-600 dark:text-red-400" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-red-700 dark:text-red-400 text-sm">Desconto Recusado</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{req.clientName} — {req.discountPercent}%</p>
                </div>
                <button onClick={() => dismissRequest(req.id)} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-all">
                  Dispensar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sale Detail Modal */}
      <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} title="Detalhes da Venda" size="lg">
        {selectedSale && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                <p className="text-xs text-gray-500 dark:text-gray-400">ID</p>
                <p className="font-mono text-sm font-medium text-gray-900 dark:text-white">{selectedSale.id}</p>
              </div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                <p className="text-xs text-gray-500 dark:text-gray-400">Status</p>
                <p className={`text-sm font-bold ${selectedSale.status === 'Ativa' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>{selectedSale.status}</p>
              </div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                <p className="text-xs text-gray-500 dark:text-gray-400">Cliente</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedSale.client}</p>
              </div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                <p className="text-xs text-gray-500 dark:text-gray-400">Vendedor</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedSale.employeeName}</p>
              </div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                <p className="text-xs text-gray-500 dark:text-gray-400">Data</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{formatDate(selectedSale.date)}</p>
              </div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                <p className="text-xs text-gray-500 dark:text-gray-400">Pagamento</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedSale.paymentMethod}</p>
              </div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                <p className="text-xs text-gray-500 dark:text-gray-400">Entrega</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white flex items-center gap-1.5">
                  {selectedSale.deliveryType === 'delivery' ? <Truck size={14} className="text-blue-500" /> : <Store size={14} className="text-emerald-500" />}
                  {selectedSale.deliveryType === 'delivery' ? 'Delivery' : 'Retirada na Loja'}
                </p>
              </div>
              {selectedSale.deliveryType === 'delivery' && selectedSale.deliveryFee > 0 && (
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Taxa de Entrega</p>
                  <p className="text-sm font-bold text-blue-600 dark:text-blue-400">{formatCurrency(selectedSale.deliveryFee)}</p>
                </div>
              )}
              {selectedSale.discountPercent > 0 && (
                <div className="p-3 rounded-xl bg-orange-50 dark:bg-orange-900/20">
                  <p className="text-xs text-orange-500 dark:text-orange-400">Desconto</p>
                  <p className="text-sm font-bold text-orange-600 dark:text-orange-400">{selectedSale.discountPercent}% ({formatCurrency(selectedSale.discountValue)})</p>
                </div>
              )}
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white mb-2">Produtos</h3>
              <div className="space-y-2">
                {selectedSale.products.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white text-sm">{item.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{item.quantity}x {formatCurrency(item.unitPrice)}</p>
                    </div>
                    <p className="font-bold text-gray-900 dark:text-white">{formatCurrency(item.subtotal)}</p>
                  </div>
                ))}
              </div>
            </div>
            {(selectedSale.discountValue > 0 || (selectedSale.deliveryType === 'delivery' && selectedSale.deliveryFee > 0)) && (
              <div className="flex items-center justify-between px-4 py-2 rounded-xl bg-gray-50 dark:bg-gray-700/30 border border-gray-200 dark:border-gray-700">
                <span className="text-sm text-gray-600 dark:text-gray-300">Subtotal Produtos</span>
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">{formatCurrency(selectedSale.total + (selectedSale.discountValue || 0) - (selectedSale.deliveryFee || 0))}</span>
              </div>
            )}
            {selectedSale.discountValue > 0 && (
              <div className="flex items-center justify-between px-4 py-2 rounded-xl bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800">
                <span className="text-sm text-gray-600 dark:text-gray-300 flex items-center gap-1"><Tag size={14} /> Desconto ({selectedSale.discountPercent}%)</span>
                <span className="text-sm font-semibold text-orange-600 dark:text-orange-400">-{formatCurrency(selectedSale.discountValue)}</span>
              </div>
            )}
            {selectedSale.deliveryType === 'delivery' && selectedSale.deliveryFee > 0 && (
              <div className="flex items-center justify-between px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                <span className="text-sm text-gray-600 dark:text-gray-300 flex items-center gap-1"><Truck size={14} /> Taxa de Entrega</span>
                <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">{formatCurrency(selectedSale.deliveryFee)}</span>
              </div>
            )}
            <div className="flex items-center justify-between p-4 rounded-xl bg-primary-50 dark:bg-primary-900/30 border border-primary-200 dark:border-primary-800">
              <span className="font-bold text-gray-900 dark:text-white">Total</span>
              <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">{formatCurrency(selectedSale.total)}</span>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  setTimeout(() => setShowReceiptModal(true), 200);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl gradient-accent text-white font-semibold shadow-lg shadow-accent-500/30 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                <Printer size={18} /> Imprimir Cupom
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* New/Edit Sale Modal */}
      <Modal isOpen={showSaleModal} onClose={() => { setShowSaleModal(false); resetForm(); }} title={editingSale ? 'Editar Venda' : 'Nova Venda'} size="xl">
        <div className="space-y-5">
          {!showSummary ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Cliente *</label>
                  <div className="relative">
                    <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10" />
                    <input
                      type="text"
                      placeholder="Buscar cliente por nome ou telefone..."
                      value={clientSearch}
                      onChange={(e) => {
                        setClientSearch(e.target.value);
                        setShowClientDropdown(true);
                        if (!e.target.value.trim()) { setClientId(''); setClientName(''); }
                      }}
                      onFocus={() => setShowClientDropdown(true)}
                      className="w-full pl-11 pr-10 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                    />
                    {clientSearch && (
                      <button
                        type="button"
                        onClick={() => { setClientSearch(''); setClientId(''); setClientName(''); setShowClientDropdown(false); }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600 transition-all"
                      >
                        <XCircle size={16} />
                      </button>
                    )}
                  </div>
                  {showClientDropdown && (
                    <div className="absolute z-50 left-0 right-0 mt-1 max-h-48 overflow-y-auto rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 shadow-2xl animate-fade-in">
                      {filteredClients.length > 0 ? (
                        filteredClients.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setClientId(c.id);
                              setClientName(c.name);
                              setClientSearch(c.name);
                              setShowClientDropdown(false);
                            }}
                            className={`w-full text-left px-4 py-2.5 flex items-center gap-3 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors border-b border-gray-100 dark:border-gray-700 last:border-0 ${
                              clientId === c.id ? 'bg-primary-50 dark:bg-primary-900/30' : ''
                            }`}
                          >
                            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center text-white text-xs font-bold shrink-0">
                              {c.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{c.name}</p>
                              {c.phone && <p className="text-xs text-gray-500 dark:text-gray-400">{c.phone}</p>}
                            </div>
                            {clientId === c.id && <CheckCircle size={16} className="text-primary-500 shrink-0" />}
                          </button>
                        ))
                      ) : (
                        <div className="px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
                          <Search size={20} className="mx-auto mb-2 text-gray-300 dark:text-gray-600" />
                          Nenhum cliente encontrado
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Vendedor *</label>
                  {employeeOnly ? (
                    <input type="text" value={user.name} disabled
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-600 text-gray-900 dark:text-white" />
                  ) : (
                    <select value={selectedEmployee} onChange={(e) => setSelectedEmployee(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500">
                      <option value="">Selecione</option>
                      {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                    </select>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Data *</label>
                  <input type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Pagamento *</label>
                  <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500">
                    <option value="">Selecione</option>
                    {paymentMethods.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>

                {/* Delivery Type Toggle */}
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Tipo de Entrega *</label>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => { setDeliveryType('pickup'); setDeliveryFee(''); }}
                      className={`flex-1 flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl border-2 font-semibold transition-all duration-200 ${
                        deliveryType === 'pickup'
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 shadow-md shadow-emerald-500/20'
                          : 'border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-500'
                      }`}
                    >
                      <Store size={20} />
                      <span>Retirada na Loja</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryType('delivery')}
                      className={`flex-1 flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl border-2 font-semibold transition-all duration-200 ${
                        deliveryType === 'delivery'
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 shadow-md shadow-blue-500/20'
                          : 'border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-500'
                      }`}
                    >
                      <Truck size={20} />
                      <span>Delivery</span>
                    </button>
                  </div>
                </div>

                {/* Delivery Fee - only shown when delivery is selected */}
                {deliveryType === 'delivery' && (
                  <div className="sm:col-span-2 animate-fade-in">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Taxa de Entrega (R$)</label>
                    <div className="relative">
                      <Truck size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-400" />
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0,00"
                        value={deliveryFee}
                        onChange={(e) => setDeliveryFee(e.target.value)}
                        className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-blue-300 dark:border-blue-600 bg-blue-50 dark:bg-blue-900/20 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      />
                    </div>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Deixe em branco ou 0 se não houver taxa</p>
                  </div>
                )}
              </div>

              {/* Discount */}
              {cartItems.length > 0 && (
                <div className="animate-fade-in">
                  <h3 className="font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                    <Percent size={16} className="text-orange-500" />
                    Desconto
                  </h3>
                  <div className="relative">
                    <Tag size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-orange-400" />
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      placeholder="0"
                      value={discountPercent}
                      onChange={(e) => {
                        const val = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                        setDiscountPercent(e.target.value === '' ? '' : String(val));
                      }}
                      className={`w-full pl-11 pr-16 py-2.5 rounded-xl border text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-all ${
                        needsApproval
                          ? 'border-amber-400 dark:border-amber-600 bg-amber-50 dark:bg-amber-900/20 focus:ring-amber-500'
                          : 'border-orange-300 dark:border-orange-600 bg-orange-50 dark:bg-orange-900/20 focus:ring-orange-500'
                      }`}
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-400">%</span>
                  </div>
                  {parsedDiscountPercent > 0 && (
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-orange-600 dark:text-orange-400 font-medium">Desconto de {parsedDiscountPercent}%</span>
                        <span className="font-bold text-orange-600 dark:text-orange-400">-{formatCurrency(discountValue)}</span>
                      </div>
                      {needsApproval && !approvedRequestId && (
                        <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                          <Clock size={12} />
                          Desconto acima de {MAX_EMPLOYEE_DISCOUNT}% requer aprovação do administrador
                        </p>
                      )}
                      {approvedRequestId && (
                        <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <CheckCircle size={12} />
                          Desconto aprovado pelo administrador
                        </p>
                      )}
                    </div>
                  )}
                  {employeeOnly && (
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Até {MAX_EMPLOYEE_DISCOUNT}% sem aprovação</p>
                  )}
                </div>
              )}

              {/* Product selector */}
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white mb-2">Adicionar Produtos</h3>
                <div className="relative mb-3">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Buscar produto por nome ou categoria..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-white text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white dark:focus:bg-gray-700 transition-all"
                  />
                  {productSearch && (
                    <button
                      type="button"
                      onClick={() => setProductSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
                    >
                      <XCircle size={14} />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-1">
                  {filteredProducts.length > 0 ? (
                    filteredProducts.map((p) => {
                      const inCart = cartItems.find((i) => i.productId === p.id);
                      return (
                        <button key={p.id} onClick={() => addToCart(p)} disabled={!!inCart}
                          className={`flex items-center gap-2 p-3 rounded-xl border text-left transition-all ${inCart ? 'border-primary-300 dark:border-primary-700 bg-primary-50 dark:bg-primary-900/30 opacity-60' : 'border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20'}`}>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{p.name}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{formatCurrency(p.price)} • Est: {p.stock}{p.category ? ` • ${p.category}` : ''}</p>
                          </div>
                          {!inCart && <Plus size={16} className="text-primary-500 shrink-0" />}
                        </button>
                      );
                    })
                  ) : (
                    <div className="col-span-full text-center py-6">
                      <Package size={24} className="mx-auto mb-2 text-gray-300 dark:text-gray-600" />
                      <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum produto encontrado</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Cart */}
              {cartItems.length > 0 && (
                <div className="animate-fade-in">
                  <h3 className="font-bold text-gray-900 dark:text-white mb-2">Carrinho ({cartItems.length} itens)</h3>
                  <div className="space-y-2">
                    {cartItems.map((item) => (
                      <div key={item.productId} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 animate-slide-up">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 dark:text-white text-sm truncate">{item.name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{formatCurrency(item.unitPrice)} un.</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                            className="p-1 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                            <ChevronDown size={16} />
                          </button>
                          <span className="w-8 text-center font-bold text-gray-900 dark:text-white">{item.quantity}</span>
                          <button onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                            className="p-1 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                            <ChevronUp size={16} />
                          </button>
                        </div>
                        <p className="font-bold text-gray-900 dark:text-white w-24 text-right">{formatCurrency(item.subtotal)}</p>
                        <button onClick={() => removeFromCart(item.productId)} className="p-1 text-red-400 hover:text-red-600 transition-colors">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                  {deliveryType === 'delivery' && parsedDeliveryFee > 0 && (
                    <div className="flex items-center justify-between px-4 py-2 mt-2 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 animate-fade-in">
                      <span className="text-sm text-gray-600 dark:text-gray-300 flex items-center gap-1.5"><Truck size={14} /> Taxa de Entrega</span>
                      <span className="text-sm font-bold text-blue-600 dark:text-blue-400">{formatCurrency(parsedDeliveryFee)}</span>
                    </div>
                  )}
                  {discountValue > 0 && (
                    <div className="flex items-center justify-between px-4 py-2 mt-2 rounded-xl bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 animate-fade-in">
                      <span className="text-sm text-gray-600 dark:text-gray-300 flex items-center gap-1.5"><Tag size={14} /> Desconto ({parsedDiscountPercent}%)</span>
                      <span className="text-sm font-bold text-orange-600 dark:text-orange-400">-{formatCurrency(discountValue)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between p-4 mt-3 rounded-xl bg-primary-50 dark:bg-primary-900/30 border border-primary-200 dark:border-primary-800">
                    <span className="font-bold text-gray-900 dark:text-white">Total</span>
                    <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">{formatCurrency(cartTotal)}</span>
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button onClick={() => { setShowSaleModal(false); resetForm(); }}
                  className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-all">
                  Cancelar
                </button>
                {needsApproval && !approvedRequestId ? (
                  <button onClick={handleRequestDiscount}
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold shadow-lg shadow-amber-500/30 hover:shadow-xl transition-all flex items-center justify-center gap-2">
                    <Send size={18} /> Solicitar Desconto
                  </button>
                ) : (
                  <button onClick={() => {
                    const fn = clientId ? (clients.find(c => c.id === clientId)?.name || clientName) : clientName;
                    if (!fn || !selectedEmployee || !paymentMethod || cartItems.length === 0) {
                      showAlert('Preencha todos os campos e adicione produtos.', 'error'); return;
                    }
                    setShowSummary(true);
                  }}
                    className="flex-1 py-2.5 rounded-xl gradient-accent text-white font-semibold shadow-lg shadow-accent-500/30 hover:shadow-xl transition-all">
                    Revisar Venda
                  </button>
                )}
              </div>
            </>
          ) : (
            /* Summary */
            <div className="animate-fade-in space-y-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Resumo da Venda</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50"><p className="text-xs text-gray-500">Cliente</p><p className="font-medium text-gray-900 dark:text-white">{clientId ? (clients.find(c => c.id === clientId)?.name || clientName) : clientName}</p></div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50"><p className="text-xs text-gray-500">Vendedor</p><p className="font-medium text-gray-900 dark:text-white">{employees.find((e) => e.id === selectedEmployee)?.name || user.name}</p></div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50"><p className="text-xs text-gray-500">Data</p><p className="font-medium text-gray-900 dark:text-white">{formatDate(saleDate)}</p></div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50"><p className="text-xs text-gray-500">Pagamento</p><p className="font-medium text-gray-900 dark:text-white">{paymentMethod}</p></div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                  <p className="text-xs text-gray-500">Entrega</p>
                  <p className="font-medium text-gray-900 dark:text-white flex items-center gap-1.5">
                    {deliveryType === 'delivery' ? <Truck size={14} className="text-blue-500" /> : <Store size={14} className="text-emerald-500" />}
                    {deliveryType === 'delivery' ? 'Delivery' : 'Retirada na Loja'}
                  </p>
                </div>
                {deliveryType === 'delivery' && parsedDeliveryFee > 0 && (
                  <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20">
                    <p className="text-xs text-blue-500">Taxa de Entrega</p>
                    <p className="font-bold text-blue-600 dark:text-blue-400">{formatCurrency(parsedDeliveryFee)}</p>
                  </div>
                )}
                {parsedDiscountPercent > 0 && (
                  <div className="p-3 rounded-xl bg-orange-50 dark:bg-orange-900/20">
                    <p className="text-xs text-orange-500">Desconto</p>
                    <p className="font-bold text-orange-600 dark:text-orange-400">{parsedDiscountPercent}% (-{formatCurrency(discountValue)})</p>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                {cartItems.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                    <div><p className="font-medium text-gray-900 dark:text-white text-sm">{item.name}</p><p className="text-xs text-gray-500">{item.quantity}x {formatCurrency(item.unitPrice)}</p></div>
                    <p className="font-bold text-gray-900 dark:text-white">{formatCurrency(item.subtotal)}</p>
                  </div>
                ))}
              </div>
              {(discountValue > 0 || (deliveryType === 'delivery' && parsedDeliveryFee > 0)) && (
                <div className="flex items-center justify-between px-4 py-2 rounded-xl bg-gray-50 dark:bg-gray-700/30 border border-gray-200 dark:border-gray-700">
                  <span className="text-sm text-gray-600 dark:text-gray-300">Subtotal Produtos</span>
                  <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">{formatCurrency(cartSubtotal)}</span>
                </div>
              )}
              {discountValue > 0 && (
                <div className="flex items-center justify-between px-4 py-2 rounded-xl bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800">
                  <span className="text-sm text-gray-600 dark:text-gray-300 flex items-center gap-1"><Tag size={14} /> Desconto ({parsedDiscountPercent}%)</span>
                  <span className="text-sm font-semibold text-orange-600 dark:text-orange-400">-{formatCurrency(discountValue)}</span>
                </div>
              )}
              {deliveryType === 'delivery' && parsedDeliveryFee > 0 && (
                <div className="flex items-center justify-between px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                  <span className="text-sm text-gray-600 dark:text-gray-300 flex items-center gap-1"><Truck size={14} /> Taxa de Entrega</span>
                  <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">{formatCurrency(parsedDeliveryFee)}</span>
                </div>
              )}
              <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800">
                <span className="text-lg font-bold text-gray-900 dark:text-white">Total</span>
                <span className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(cartTotal)}</span>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowSummary(false)} className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-all">Voltar</button>
                <button onClick={handleSaveSale} className="flex-1 py-3 rounded-xl gradient-success text-white font-bold shadow-lg shadow-success-500/30 hover:shadow-xl transition-all text-lg">
                  {editingSale ? '✓ Salvar Alterações' : '✓ Confirmar Venda'}
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Receipt Preview Modal */}
      <Modal isOpen={showReceiptModal} onClose={() => setShowReceiptModal(false)} title="Cupom da Venda" size="md">
        {selectedSale && (
          <div className="space-y-4">
            <Receipt sale={selectedSale} />
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowReceiptModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
              >
                Fechar
              </button>
              <button
                onClick={() => printReceipt(selectedSale)}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl gradient-success text-white font-bold shadow-lg shadow-success-500/30 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                <Printer size={18} /> Imprimir
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
