import { useState } from 'react';
import { getClients, setClients, generateId } from '../../utils/storage';
import { isBirthday, getWhatsAppBirthdayLink, formatDate } from '../../utils/helpers';
import { showAlert } from '../../components/UI/Alert';
import Modal from '../../components/UI/Modal';
import {
  Plus,
  Edit,
  Search,
  UserRound,
  Phone,
  Mail,
  FileText,
  CreditCard,
  MapPin,
  Cake,
  MessageCircle,
  Gift,
  X,
} from 'lucide-react';

const emptyForm = {
  name: '',
  phone: '',
  email: '',
  cpf: '',
  birthDate: '',
  address: '',
  neighborhood: '',
  addressNumber: '',
  notes: '',
};

const DISCOUNT_OPTIONS = [5, 10, 15, 20, 25, 30, 50];

export default function ClientsPage() {
  const [clients, setClientsState] = useState(getClients());
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // Discount selector state
  const [discountClient, setDiscountClient] = useState(null);
  const [selectedDiscount, setSelectedDiscount] = useState(20);

  const filtered = clients
    .filter(
      (c) =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.phone.includes(search) ||
        c.email.toLowerCase().includes(search.toLowerCase()) ||
        c.cpf.includes(search)
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  // Count birthday clients
  const birthdayClients = clients.filter((c) => isBirthday(c.birthDate));

  const openNew = () => {
    setForm(emptyForm);
    setEditing(null);
    setShowModal(true);
  };

  const openEdit = (client) => {
    setForm({
      name: client.name,
      phone: client.phone,
      email: client.email,
      cpf: client.cpf,
      birthDate: client.birthDate || '',
      address: client.address || '',
      neighborhood: client.neighborhood || '',
      addressNumber: client.addressNumber || '',
      notes: client.notes,
    });
    setEditing(client);
    setShowModal(true);
  };

  const handleSave = () => {
    if (!form.name) {
      showAlert('O nome do cliente é obrigatório.', 'error');
      return;
    }

    let updated;
    if (editing) {
      updated = clients.map((c) =>
        c.id === editing.id
          ? { ...c, ...form }
          : c
      );
      showAlert('Cliente atualizado com sucesso!', 'success');
    } else {
      const newClient = {
        id: generateId('cli'),
        ...form,
        createdAt: new Date().toISOString(),
      };
      updated = [...clients, newClient];
      showAlert('Cliente cadastrado com sucesso!', 'success');
    }

    setClients(updated);
    setClientsState(updated);
    setShowModal(false);
  };

  const handleWhatsAppBirthday = (client) => {
    if (!client.phone) {
      showAlert('Este cliente não possui telefone cadastrado.', 'error');
      return;
    }
    setDiscountClient(client);
    setSelectedDiscount(20);
  };

  const confirmSendWhatsApp = () => {
    if (!discountClient) return;
    const link = getWhatsAppBirthdayLink(discountClient.phone, discountClient.name, selectedDiscount);
    window.open(link, '_blank');
    setDiscountClient(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Clientes</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Gerencie a base de clientes</p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-accent text-white font-semibold shadow-lg shadow-accent-500/30 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
          <Plus size={20} />
          Novo Cliente
        </button>
      </div>

      {/* Stats */}
      <div className="flex flex-wrap gap-4">
        <div className="glass-card p-4 flex items-center gap-4 flex-1 min-w-[200px]">
          <div className="p-3 rounded-xl bg-primary-100 dark:bg-primary-900/40">
            <UserRound size={22} className="text-primary-600 dark:text-primary-400" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Total de Clientes</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white">{clients.length}</p>
          </div>
        </div>
        {birthdayClients.length > 0 && (
          <div className="glass-card p-4 flex items-center gap-4 flex-1 min-w-[200px] border-2 border-pink-300 dark:border-pink-700 animate-slide-up">
            <div className="p-3 rounded-xl bg-pink-100 dark:bg-pink-900/40">
              <Cake size={22} className="text-pink-600 dark:text-pink-400" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Aniversariantes Hoje</p>
              <p className="text-xl font-bold text-pink-600 dark:text-pink-400">{birthdayClients.length}</p>
            </div>
          </div>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Buscar por nome, telefone, email ou CPF..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
      </div>

      {/* Client List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((client) => {
          const hasBirthday = isBirthday(client.birthDate);
          return (
            <div
              key={client.id}
              className={`glass-card p-5 hover:shadow-xl transition-all animate-slide-up group ${hasBirthday ? 'border-2 border-pink-300 dark:border-pink-700 ring-2 ring-pink-200 dark:ring-pink-800/50' : ''}`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg ${hasBirthday ? 'bg-gradient-to-br from-pink-500 to-rose-500 shadow-pink-500/30' : 'gradient-accent shadow-accent-500/30'}`}>
                    {hasBirthday ? '🎂' : client.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white">{client.name}</h3>
                    {hasBirthday && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-pink-600 dark:text-pink-400 bg-pink-100 dark:bg-pink-900/40 px-2 py-0.5 rounded-full mt-0.5">
                        <Gift size={10} /> Aniversariante!
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => openEdit(client)}
                  className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-primary-500 transition-all opacity-0 group-hover:opacity-100"
                >
                  <Edit size={16} />
                </button>
              </div>
              <div className="space-y-1.5 text-xs text-gray-500 dark:text-gray-400">
                {client.phone && (
                  <span className="flex items-center gap-1.5"><Phone size={12} />{client.phone}</span>
                )}
                {client.email && (
                  <span className="flex items-center gap-1.5"><Mail size={12} />{client.email}</span>
                )}
                {client.cpf && (
                  <span className="flex items-center gap-1.5"><CreditCard size={12} />{client.cpf}</span>
                )}
                {client.birthDate && (
                  <span className="flex items-center gap-1.5"><Cake size={12} />{formatDate(client.birthDate + 'T00:00:00')}</span>
                )}
                {(client.address || client.neighborhood) && (
                  <span className="flex items-center gap-1.5">
                    <MapPin size={12} />
                    {[client.address, client.addressNumber, client.neighborhood].filter(Boolean).join(', ')}
                  </span>
                )}
                {client.notes && (
                  <span className="flex items-center gap-1.5"><FileText size={12} />{client.notes}</span>
                )}
              </div>

              {/* WhatsApp Birthday Button — only shown on birthday */}
              {hasBirthday && client.phone && (
                <button
                  onClick={() => handleWhatsAppBirthday(client)}
                  className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold text-sm shadow-lg shadow-green-500/30 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  <MessageCircle size={16} />
                  Enviar Parabéns via WhatsApp
                </button>
              )}
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12">
          <UserRound size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
          <p className="text-gray-500 dark:text-gray-400">Nenhum cliente encontrado</p>
        </div>
      )}

      {/* Discount Selector Modal */}
      {discountClient && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDiscountClient(null)} />
          <div className="relative w-full max-w-sm bg-white dark:bg-gray-800 rounded-2xl shadow-2xl animate-scale-in overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Gift size={18} className="text-pink-500" /> Enviar Parabéns
                </h3>
                <button
                  onClick={() => setDiscountClient(null)}
                  className="p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-400 transition-all"
                >
                  <X size={18} />
                </button>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Escolha o desconto para <strong>{discountClient.name}</strong>
              </p>
            </div>

            {/* Discount Options */}
            <div className="p-6">
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Desconto:</p>
              <div className="grid grid-cols-4 gap-2 mb-5">
                {DISCOUNT_OPTIONS.map((d) => (
                  <button
                    key={d}
                    onClick={() => setSelectedDiscount(d)}
                    className={`py-2.5 rounded-xl text-sm font-bold transition-all ${
                      selectedDiscount === d
                        ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-lg shadow-pink-500/30 scale-105'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    {d}%
                  </button>
                ))}
              </div>

              {/* Preview */}
              <div className="p-3 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/50 mb-5">
                <p className="text-xs text-green-700 dark:text-green-400 font-medium">📱 Pré-visualização:</p>
                <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">
                  "Olá {discountClient.name.split(' ')[0]}! 🎂🎉 A equipe Empire Select deseja um Feliz Aniversário! Desconto exclusivo de <strong>{selectedDiscount}%</strong>..."
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => setDiscountClient(null)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-all text-sm"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmSendWhatsApp}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold shadow-lg shadow-green-500/30 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all text-sm flex items-center justify-center gap-2"
                >
                  <MessageCircle size={16} /> Enviar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Client Form Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editing ? 'Editar Cliente' : 'Novo Cliente'}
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
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="email@cliente.com"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">CPF</label>
              <input
                type="text"
                value={form.cpf}
                onChange={(e) => setForm({ ...form, cpf: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="000.000.000-00"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                <span className="flex items-center gap-1.5"><Cake size={14} /> Data de Nascimento</span>
              </label>
              <input
                type="date"
                value={form.birthDate}
                onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Endereço</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Rua, Avenida..."
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Número</label>
              <input
                type="text"
                value={form.addressNumber}
                onChange={(e) => setForm({ ...form, addressNumber: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Nº"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Bairro</label>
            <input
              type="text"
              value={form.neighborhood}
              onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Bairro"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Observações</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={3}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              placeholder="Observações sobre o cliente..."
            />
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
