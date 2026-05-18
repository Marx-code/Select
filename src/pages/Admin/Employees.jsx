import { useState } from 'react';
import { getUsers, setUsers } from '../../utils/storage';
import { generateId } from '../../utils/storage';
import { showAlert } from '../../components/UI/Alert';
import Modal from '../../components/UI/Modal';
import {
  Plus,
  Edit,
  Search,
  Users as UsersIcon,
  UserCheck,
  UserX,
  Phone,
  UserRound,
  Target,
  Shield,
} from 'lucide-react';
import { formatCurrency, isAdminRole } from '../../utils/helpers';

const emptyForm = {
  name: '',
  username: '',
  password: '',
  phone: '',
  position: '',
  role: 'employee',
  status: 'active',
  monthlyGoal: '',
};

export default function Employees() {
  const [users, setUsersState] = useState(getUsers());
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const employees = users.filter((u) => u.role === 'employee' || u.role === 'manager');
  const filtered = employees.filter(
    (e) =>
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      (e.username || '').toLowerCase().includes(search.toLowerCase()) ||
      e.position.toLowerCase().includes(search.toLowerCase())
  );

  const activeCount = employees.filter((e) => e.status === 'active').length;
  const inactiveCount = employees.filter((e) => e.status === 'inactive').length;

  const openNew = () => {
    setForm(emptyForm);
    setEditing(null);
    setShowModal(true);
  };

  const openEdit = (emp) => {
    setForm({
      name: emp.name,
      username: emp.username || emp.email || '',
      password: emp.password,
      phone: emp.phone,
      position: emp.position,
      role: emp.role,
      status: emp.status,
      monthlyGoal: emp.monthlyGoal || '',
    });
    setEditing(emp);
    setShowModal(true);
  };

  const handleSave = () => {
    if (!form.name || !form.username || !form.password) {
      showAlert('Preencha todos os campos obrigatórios.', 'error');
      return;
    }

    // Check duplicate username
    const duplicate = users.find(
      (u) => u.username === form.username && u.id !== editing?.id
    );
    if (duplicate) {
      showAlert('Usuário já está em uso.', 'error');
      return;
    }

    let updatedUsers;
    if (editing) {
      updatedUsers = users.map((u) =>
        u.id === editing.id
          ? {
              ...u,
              name: form.name,
              username: form.username,
              password: form.password,
              phone: form.phone,
              position: form.position,
              role: form.role,
              status: form.status,
              monthlyGoal: parseFloat(form.monthlyGoal) || 0,
            }
          : u
      );
      showAlert(form.role === 'manager' ? 'Gerente atualizado com sucesso!' : 'Funcionário atualizado com sucesso!', 'success');
    } else {
      const newEmployee = {
        id: generateId('usr'),
        name: form.name,
        username: form.username,
        password: form.password,
        role: form.role,
        phone: form.phone,
        position: form.position,
        status: form.status,
        monthlyGoal: parseFloat(form.monthlyGoal) || 0,
        createdAt: new Date().toISOString(),
      };
      updatedUsers = [...users, newEmployee];
      showAlert(form.role === 'manager' ? 'Gerente cadastrado com sucesso!' : 'Funcionário cadastrado com sucesso!', 'success');
    }

    setUsers(updatedUsers);
    setUsersState(updatedUsers);
    setShowModal(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Funcionários</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Gerencie a equipe da loja</p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-accent text-white font-semibold shadow-lg shadow-accent-500/30 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
          <Plus size={20} />
          Novo Funcionário
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-primary-100 dark:bg-primary-900/40">
            <UsersIcon size={22} className="text-primary-600 dark:text-primary-400" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Total</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white">{employees.length}</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-900/40">
            <UserCheck size={22} className="text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Ativos</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white">{activeCount}</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-red-100 dark:bg-red-900/40">
            <UserX size={22} className="text-red-600 dark:text-red-400" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Inativos</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white">{inactiveCount}</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Buscar funcionário..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
      </div>

      {/* Employee List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((emp) => (
          <div
            key={emp.id}
            className="glass-card p-5 hover:shadow-xl transition-all animate-slide-up group"
          >
            <div className="flex items-start gap-4">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg ${
                  emp.status === 'active' ? 'gradient-accent shadow-accent-500/30' : 'bg-gray-400 shadow-gray-400/30'
                }`}
              >
                {emp.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-gray-900 dark:text-white truncate">{emp.name}</h3>
                  {emp.role === 'manager' && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-400 flex items-center gap-1">
                      <Shield size={10} />Gerente
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      emp.status === 'active'
                        ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400'
                        : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400'
                    }`}
                  >
                    {emp.status === 'active' ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{emp.position}</p>
                <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500 dark:text-gray-400">
                  <span className="flex items-center gap-1"><UserRound size={12} />{emp.username || emp.email}</span>
                  {emp.phone && <span className="flex items-center gap-1"><Phone size={12} />{emp.phone}</span>}
                  {emp.monthlyGoal > 0 && (
                    <span className="flex items-center gap-1"><Target size={12} />Meta: {formatCurrency(emp.monthlyGoal)}</span>
                  )}
                </div>
              </div>
              <button
                onClick={() => openEdit(emp)}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-primary-500 transition-all opacity-0 group-hover:opacity-100"
              >
                <Edit size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12">
          <UsersIcon size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
          <p className="text-gray-500 dark:text-gray-400">Nenhum funcionário encontrado</p>
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editing ? 'Editar Funcionário' : 'Novo Funcionário'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Nome *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Nome completo"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Usuário *</label>
              <input
                type="text"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="nome.usuario"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Senha *</label>
              <input
                type="text"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Senha"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Telefone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="(11) 99999-9999"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Cargo</label>
              <input
                type="text"
                value={form.position}
                onChange={(e) => setForm({ ...form, position: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Vendedor(a)"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Tipo de Acesso</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="employee">Funcionário</option>
                <option value="manager">Gerente</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="active">Ativo</option>
                <option value="inactive">Inativo</option>
              </select>
            </div>
          </div>
          {form.role === 'manager' && (
            <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800">
              <p className="text-xs text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                <Shield size={14} />
                <span><strong>Gerente</strong> terá acesso completo ao sistema, igual ao Administrador.</span>
              </p>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Meta Mensal (R$)</label>
              <input
                type="number"
                value={form.monthlyGoal}
                onChange={(e) => setForm({ ...form, monthlyGoal: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="0.00"
                min="0"
                step="0.01"
              />
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <button
              onClick={() => setShowModal(false)}
              className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              className="flex-1 py-2.5 rounded-xl gradient-accent text-white font-semibold shadow-lg shadow-accent-500/30 hover:shadow-xl transition-all"
            >
              {editing ? 'Salvar Alterações' : 'Cadastrar'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
