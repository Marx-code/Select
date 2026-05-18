import { useState, useRef, useEffect } from 'react';
import { Bell, Cake, MessageCircle, Phone, X, Gift } from 'lucide-react';
import { getClients } from '../../utils/storage';
import { useStorageData } from '../../hooks/useStorageData';
import { isBirthday, getWhatsAppBirthdayLink } from '../../utils/helpers';

const DISCOUNT_OPTIONS = [5, 10, 15, 20, 25, 30, 50];

export default function BirthdayBell() {
  const clients = useStorageData(getClients);
  const birthdayClients = clients.filter((c) => isBirthday(c.birthDate));
  const [open, setOpen] = useState(false);
  const [discountClient, setDiscountClient] = useState(null);
  const [selectedDiscount, setSelectedDiscount] = useState(20);
  const panelRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  if (birthdayClients.length === 0) return null;

  const handleSendWhatsApp = (client) => {
    setDiscountClient(client);
    setSelectedDiscount(20);
  };

  const confirmSend = () => {
    if (!discountClient) return;
    const link = getWhatsAppBirthdayLink(discountClient.phone, discountClient.name, selectedDiscount);
    window.open(link, '_blank');
    setDiscountClient(null);
  };

  return (
    <div className="relative" ref={panelRef}>
      {/* Bell Button */}
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2.5 rounded-xl bg-white dark:bg-gray-800 shadow-lg border border-gray-200 dark:border-gray-700 hover:shadow-xl hover:scale-105 active:scale-95 transition-all"
      >
        <Bell size={20} className="text-gray-600 dark:text-gray-300" />
        <span className="absolute -top-1 -right-1 w-5 h-5 bg-pink-500 rounded-full text-[10px] font-bold text-white flex items-center justify-center animate-pulse shadow-lg shadow-pink-500/40">
          {birthdayClients.length}
        </span>
      </button>

      {/* Dropdown Panel */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 z-50 animate-scale-in overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 dark:border-gray-700 bg-gradient-to-r from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20">
            <div className="flex items-center gap-2">
              <Cake size={18} className="text-pink-500" />
              <h3 className="font-bold text-gray-900 dark:text-white text-sm">🎂 Aniversariantes do Dia</h3>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-400 transition-all"
            >
              <X size={16} />
            </button>
          </div>

          {/* Client List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700/50">
            {birthdayClients.map((client) => (
              <div key={client.id} className="px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-400 to-rose-500 flex items-center justify-center text-white text-sm shadow-lg shadow-pink-500/20 shrink-0">
                    🎂
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 dark:text-white text-sm truncate">{client.name}</p>
                    {client.phone && (
                      <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                        <Phone size={10} /> {client.phone}
                      </p>
                    )}
                  </div>
                  {client.phone && (
                    <button
                      onClick={() => handleSendWhatsApp(client)}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold text-xs shadow-md shadow-green-500/20 hover:shadow-lg hover:scale-[1.03] active:scale-[0.97] transition-all"
                    >
                      <MessageCircle size={12} /> Parabéns
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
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
                  onClick={confirmSend}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold shadow-lg shadow-green-500/30 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all text-sm flex items-center justify-center gap-2"
                >
                  <MessageCircle size={16} /> Enviar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
