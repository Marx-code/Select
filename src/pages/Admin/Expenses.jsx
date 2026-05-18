import { useState } from 'react';
import { getExpenses, setExpenses, generateId } from '../../utils/storage';
import { showAlert } from '../../components/UI/Alert';
import Modal from '../../components/UI/Modal';
import { formatCurrency, formatDate, expenseCategories } from '../../utils/helpers';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Receipt,
  DollarSign,
  Calendar,
  Tag,
  TrendingDown,
  Layers,
  Calculator,
  X,
} from 'lucide-react';

const emptyForm = { description: '', value: '', date: new Date().toISOString().split('T')[0], category: '' };

export default function Expenses() {
  const [expenses, setExpensesState] = useState(getExpenses());
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const categories = [...new Set(expenses.map((e) => e.category))];

  const filtered = expenses
    .filter((e) => {
      const matchSearch =
        e.description.toLowerCase().includes(search.toLowerCase()) ||
        e.category.toLowerCase().includes(search.toLowerCase());
      const matchCategory = !categoryFilter || e.category === categoryFilter;
      return matchSearch && matchCategory;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  // Stats
  const totalExpenses = expenses.length;
  const totalValue = expenses.reduce((sum, e) => sum + e.value, 0);
  const avgExpense = totalExpenses > 0 ? totalValue / totalExpenses : 0;

  const openNew = () => {
    setForm({ ...emptyForm, date: new Date().toISOString().split('T')[0] });
    setEditing(null);
    setShowModal(true);
  };

  const openEdit = (expense) => {
    setForm({
      description: expense.description,
      value: expense.value,
      date: expense.date.split('T')[0],
      category: expense.category,
    });
    setEditing(expense);
    setShowModal(true);
  };

  const handleSave = () => {
    if (!form.description || !form.value || !form.date || !form.category) {
      showAlert('Preencha todos os campos.', 'error');
      return;
    }

    let updated;
    if (editing) {
      updated = expenses.map((e) =>
        e.id === editing.id
          ? {
              ...e,
              description: form.description,
              value: parseFloat(form.value),
              date: new Date(form.date + 'T12:00:00').toISOString(),
              category: form.category,
            }
          : e
      );
      showAlert('Despesa atualizada com sucesso!', 'success');
    } else {
      const newExpense = {
        id: generateId('exp'),
        description: form.description,
        value: parseFloat(form.value),
        date: new Date(form.date + 'T12:00:00').toISOString(),
        category: form.category,
        createdAt: new Date().toISOString(),
      };
      updated = [...expenses, newExpense];
      showAlert('Despesa cadastrada com sucesso!', 'success');
    }

    setExpenses(updated);
    setExpensesState(updated);
    setShowModal(false);
    setForm(emptyForm);
    setEditing(null);
  };

  const handleDelete = (id) => {
    const updated = expenses.filter((e) => e.id !== id);
    setExpenses(updated);
    setExpensesState(updated);
    setDeleteConfirm(null);
    showAlert('Despesa excluída.', 'success');
  };

  // Category color mapping
  const getCategoryColor = (category) => {
    const colors = {
      'Aluguel': 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300',
      'Energia Elétrica': 'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-300',
      'Água': 'bg-cyan-100 dark:bg-cyan-900/40 text-cyan-700 dark:text-cyan-300',
      'Internet': 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300',
      'Telefone': 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300',
      'Salários': 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300',
      'Fornecedores': 'bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300',
      'Marketing': 'bg-pink-100 dark:bg-pink-900/40 text-pink-700 dark:text-pink-300',
      'Manutenção': 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300',
      'Material de Escritório': 'bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300',
      'Transporte': 'bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300',
      'Impostos': 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300',
      'Seguros': 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300',
      'Limpeza': 'bg-lime-100 dark:bg-lime-900/40 text-lime-700 dark:text-lime-300',
    };
    return colors[category] || 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Despesas</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Controle os gastos da loja</p>
        </div>
        <button onClick={openNew} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-accent text-white font-semibold shadow-lg shadow-accent-500/30 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all">
          <Plus size={20} /> Nova Despesa
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-red-100 dark:bg-red-900/40"><Receipt size={22} className="text-red-600 dark:text-red-400" /></div>
          <div><p className="text-sm text-gray-500 dark:text-gray-400">Total de Despesas</p><p className="text-xl font-bold text-gray-900 dark:text-white">{totalExpenses}</p></div>
        </div>
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-orange-100 dark:bg-orange-900/40"><DollarSign size={22} className="text-orange-600 dark:text-orange-400" /></div>
          <div><p className="text-sm text-gray-500 dark:text-gray-400">Valor em Despesas</p><p className="text-xl font-bold text-red-600 dark:text-red-400">{formatCurrency(totalValue)}</p></div>
        </div>
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-100 dark:bg-amber-900/40"><Calculator size={22} className="text-amber-600 dark:text-amber-400" /></div>
          <div><p className="text-sm text-gray-500 dark:text-gray-400">Média por Despesa</p><p className="text-xl font-bold text-gray-900 dark:text-white">{formatCurrency(avgExpense)}</p></div>
        </div>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar despesa por descrição ou categoria..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all">
              <X size={14} />
            </button>
          )}
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="">Todas categorias</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Expenses List */}
      <div className="space-y-3">
        {filtered.map((expense) => (
          <div key={expense.id} className="glass-card p-4 sm:p-5 hover:shadow-xl transition-all animate-slide-up group">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-11 h-11 rounded-xl gradient-danger flex items-center justify-center text-white shrink-0 shadow-lg">
                  <TrendingDown size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-gray-900 dark:text-white truncate">{expense.description}</h3>
                  <div className="flex flex-wrap gap-2 mt-1">
                    <span className={`px-2 py-0.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${getCategoryColor(expense.category)}`}>
                      <Layers size={10} />{expense.category}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                      <Calendar size={12} />{formatDate(expense.date)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 sm:gap-3">
                <span className="text-lg font-bold text-red-600 dark:text-red-400">
                  -{formatCurrency(expense.value)}
                </span>
                <button onClick={() => openEdit(expense)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-blue-500 transition-all opacity-0 group-hover:opacity-100" title="Editar">
                  <Edit size={18} />
                </button>
                <button onClick={() => setDeleteConfirm(expense.id)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100" title="Excluir">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>

            {/* Delete confirmation inline */}
            {deleteConfirm === expense.id && (
              <div className="mt-3 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 flex items-center justify-between animate-fade-in">
                <p className="text-sm text-red-700 dark:text-red-300 font-medium">Excluir esta despesa?</p>
                <div className="flex gap-2">
                  <button onClick={() => setDeleteConfirm(null)} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-all">
                    Cancelar
                  </button>
                  <button onClick={() => handleDelete(expense.id)} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-500/30 transition-all">
                    Confirmar
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12">
          <Receipt size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
          <p className="text-gray-500 dark:text-gray-400">Nenhuma despesa encontrada</p>
        </div>
      )}

      {/* New/Edit Expense Modal */}
      <Modal isOpen={showModal} onClose={() => { setShowModal(false); setEditing(null); setForm(emptyForm); }} title={editing ? 'Editar Despesa' : 'Nova Despesa'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Descrição *</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Ex: Conta de luz do mês"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Valor *</label>
              <div className="relative">
                <DollarSign size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-red-400 pointer-events-none" />
                <input
                  type="number"
                  value={form.value}
                  onChange={(e) => setForm({ ...form, value: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Data *</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Categoria *</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Selecione uma categoria</option>
              {expenseCategories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="flex gap-3 pt-4">
            <button onClick={() => { setShowModal(false); setEditing(null); setForm(emptyForm); }} className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-all">
              Cancelar
            </button>
            <button onClick={handleSave} className="flex-1 py-2.5 rounded-xl gradient-accent text-white font-semibold shadow-lg shadow-accent-500/30 hover:shadow-xl transition-all">
              {editing ? 'Salvar' : 'Cadastrar'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
