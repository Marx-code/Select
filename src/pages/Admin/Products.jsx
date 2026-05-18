import { useState } from 'react';
import { getProducts, setProducts, generateId } from '../../utils/storage';
import { showAlert } from '../../components/UI/Alert';
import Modal from '../../components/UI/Modal';
import { formatCurrency, productCategories } from '../../utils/helpers';
import {
  Plus,
  Edit,
  Search,
  Package,
  AlertTriangle,
  Tag,
  Layers,
  TrendingUp,
  DollarSign,
} from 'lucide-react';

const emptyForm = { name: '', category: '', costPrice: '', price: '', stock: '', minStock: '' };

export default function Products() {
  const [products, setProductsState] = useState(getProducts());
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const categories = [...new Set(products.map((p) => p.category))];

  const filtered = products.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase());
    const matchCategory = !categoryFilter || p.category === categoryFilter;
    return matchSearch && matchCategory;
  });

  const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;
  const totalValue = products.reduce((sum, p) => sum + p.price * p.stock, 0);

  const openNew = () => { setForm(emptyForm); setEditing(null); setShowModal(true); };
  const openEdit = (prod) => {
    setForm({
      name: prod.name,
      category: prod.category,
      costPrice: prod.costPrice || '',
      price: prod.price,
      stock: prod.stock,
      minStock: prod.minStock,
    });
    setEditing(prod);
    setShowModal(true);
  };

  const handleSave = () => {
    if (!form.name || !form.category || !form.price) {
      showAlert('Preencha todos os campos obrigatórios.', 'error');
      return;
    }

    let updated;
    if (editing) {
      updated = products.map((p) =>
        p.id === editing.id
          ? { ...p, name: form.name, category: form.category, costPrice: parseFloat(form.costPrice) || 0, price: parseFloat(form.price), stock: parseInt(form.stock) || 0, minStock: parseInt(form.minStock) || 0 }
          : p
      );
      showAlert('Produto atualizado com sucesso!', 'success');
    } else {
      const newProduct = {
        id: generateId('prd'),
        name: form.name,
        category: form.category,
        costPrice: parseFloat(form.costPrice) || 0,
        price: parseFloat(form.price),
        stock: parseInt(form.stock) || 0,
        minStock: parseInt(form.minStock) || 0,
        createdAt: new Date().toISOString(),
      };
      updated = [...products, newProduct];
      showAlert('Produto cadastrado com sucesso!', 'success');
    }

    setProducts(updated);
    setProductsState(updated);
    setShowModal(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Produtos</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Gerencie o catálogo da loja</p>
        </div>
        <button onClick={openNew} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-accent text-white font-semibold shadow-lg shadow-accent-500/30 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all">
          <Plus size={20} /> Novo Produto
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-primary-100 dark:bg-primary-900/40"><Package size={22} className="text-primary-600 dark:text-primary-400" /></div>
          <div><p className="text-sm text-gray-500 dark:text-gray-400">Total Produtos</p><p className="text-xl font-bold text-gray-900 dark:text-white">{products.length}</p></div>
        </div>
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-100 dark:bg-amber-900/40"><AlertTriangle size={22} className="text-amber-600 dark:text-amber-400" /></div>
          <div><p className="text-sm text-gray-500 dark:text-gray-400">Estoque Baixo</p><p className="text-xl font-bold text-amber-600 dark:text-amber-400">{lowStockCount}</p></div>
        </div>
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-900/40"><Tag size={22} className="text-emerald-600 dark:text-emerald-400" /></div>
          <div><p className="text-sm text-gray-500 dark:text-gray-400">Valor em Estoque</p><p className="text-xl font-bold text-gray-900 dark:text-white">{formatCurrency(totalValue)}</p></div>
        </div>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Buscar produto..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500" />
        </div>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500">
          <option value="">Todas categorias</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((prod) => {
          const isLow = prod.stock <= prod.minStock;
          return (
            <div key={prod.id} className={`glass-card p-5 hover:shadow-xl transition-all animate-slide-up group ${isLow ? 'ring-2 ring-red-400/50' : ''}`}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 text-xs font-semibold flex items-center gap-1">
                    <Layers size={12} />{prod.category}
                  </span>
                  {isLow && (
                    <span className="px-2 py-1 rounded-lg bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 text-xs font-semibold flex items-center gap-1 animate-pulse-slow">
                      <AlertTriangle size={12} />Baixo
                    </span>
                  )}
                </div>
                <button onClick={() => openEdit(prod)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-primary-500 transition-all opacity-0 group-hover:opacity-100">
                  <Edit size={16} />
                </button>
              </div>
              <h3 className="font-bold text-gray-900 dark:text-white mb-1">{prod.name}</h3>
              <div className="flex items-baseline gap-2 mb-1">
                <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">{formatCurrency(prod.price)}</p>
                <span className="text-xs text-gray-400 dark:text-gray-500">venda</span>
              </div>
              {prod.costPrice > 0 && (
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs text-gray-500 dark:text-gray-400">Custo: {formatCurrency(prod.costPrice)}</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 text-xs font-bold flex items-center gap-0.5">
                    <TrendingUp size={10} />
                    {((prod.price - prod.costPrice) / prod.costPrice * 100).toFixed(0)}%
                  </span>
                </div>
              )}
              {(!prod.costPrice || prod.costPrice === 0) && <div className="mb-3" />}
              <div className="flex items-center justify-between text-sm">
                <span className={`font-medium ${isLow ? 'text-red-600 dark:text-red-400' : 'text-gray-600 dark:text-gray-400'}`}>
                  Estoque: <span className="font-bold">{prod.stock}</span>
                </span>
                <span className="text-gray-400 dark:text-gray-500">Mín: {prod.minStock}</span>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12"><Package size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" /><p className="text-gray-500 dark:text-gray-400">Nenhum produto encontrado</p></div>
      )}

      {/* Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editing ? 'Editar Produto' : 'Novo Produto'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Nome *</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="Nome do produto" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Categoria *</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500">
                <option value="">Selecione</option>
                {productCategories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Preço de Compra</label>
              <div className="relative">
                <DollarSign size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input type="number" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="0.00" min="0" step="0.01" />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Preço de Venda *</label>
              <div className="relative">
                <Tag size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-400 pointer-events-none" />
                <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="0.00" min="0" step="0.01" />
              </div>
            </div>
            <div>
              {(parseFloat(form.costPrice) > 0 && parseFloat(form.price) > 0) && (
                <div className="h-full flex flex-col justify-center">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Margem de Lucro</p>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                      {(((parseFloat(form.price) - parseFloat(form.costPrice)) / parseFloat(form.costPrice)) * 100).toFixed(1)}%
                    </span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      ({formatCurrency(parseFloat(form.price) - parseFloat(form.costPrice))} por un.)
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Estoque</label>
              <input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="0" min="0" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Estoque Mínimo</label>
              <input type="number" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="0" min="0" />
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-all">Cancelar</button>
            <button onClick={handleSave} className="flex-1 py-2.5 rounded-xl gradient-accent text-white font-semibold shadow-lg shadow-accent-500/30 hover:shadow-xl transition-all">{editing ? 'Salvar' : 'Cadastrar'}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
