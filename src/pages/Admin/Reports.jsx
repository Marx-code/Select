import { useState, useMemo } from 'react';
import { getSales, getUsers } from '../../utils/storage';
import { useStorageData } from '../../hooks/useStorageData';
import { formatCurrency, formatDate, filterSalesByPeriod } from '../../utils/helpers';
import DateFilter from '../../components/UI/DateFilter';
import Modal from '../../components/UI/Modal';
import {
  DollarSign,
  FileText,
  Users,
  ShoppingBag,
  Eye,
  CreditCard,
  User,
  Calendar,
  Package,
  TrendingUp,
} from 'lucide-react';

export default function Reports() {
  const [period, setPeriod] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [selectedSale, setSelectedSale] = useState(null);

  const sales = useStorageData(getSales);
  const users = useStorageData(getUsers);
  const employees = users.filter((u) => u.role === 'employee');

  const filteredSales = useMemo(
    () => filterSalesByPeriod(sales, period, customStart, customEnd),
    [sales, period, customStart, customEnd]
  );

  const totalRevenue = filteredSales.reduce((sum, s) => sum + s.total, 0);

  // Employee report
  const employeeReport = useMemo(() => {
    const map = {};
    filteredSales.forEach((s) => {
      if (!map[s.employeeId]) {
        map[s.employeeId] = { name: s.employeeName, count: 0, total: 0 };
      }
      map[s.employeeId].count++;
      map[s.employeeId].total += s.total;
    });
    return Object.entries(map)
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.total - a.total);
  }, [filteredSales]);

  // All sales sorted by date (including cancelled for history)
  const allSalesFiltered = useMemo(() => {
    const now = new Date();
    let result = sales;

    switch (period) {
      case 'today': result = sales.filter((s) => new Date(s.date).toDateString() === now.toDateString()); break;
      case '15days': { const d = new Date(); d.setDate(d.getDate() - 15); result = sales.filter((s) => new Date(s.date) >= d); break; }
      case '30days': { const d = new Date(); d.setDate(d.getDate() - 30); result = sales.filter((s) => new Date(s.date) >= d); break; }
      case 'month': result = sales.filter((s) => { const d = new Date(s.date); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }); break;
      case 'year': result = sales.filter((s) => new Date(s.date).getFullYear() === now.getFullYear()); break;
      case 'custom':
        if (customStart && customEnd) {
          const start = new Date(customStart); start.setHours(0,0,0,0);
          const end = new Date(customEnd); end.setHours(23,59,59,999);
          result = sales.filter((s) => { const d = new Date(s.date); return d >= start && d <= end; });
        }
        break;
      default: break;
    }
    return result.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [sales, period, customStart, customEnd]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Relatórios</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Análise detalhada de desempenho</p>
      </div>

      <DateFilter period={period} setPeriod={setPeriod} customStart={customStart} setCustomStart={setCustomStart} customEnd={customEnd} setCustomEnd={setCustomEnd} />

      {/* Summary stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-900/40"><DollarSign size={24} className="text-emerald-600 dark:text-emerald-400" /></div>
          <div><p className="text-sm text-gray-500 dark:text-gray-400">Faturamento Bruto</p><p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(totalRevenue)}</p></div>
        </div>
        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-primary-100 dark:bg-primary-900/40"><ShoppingBag size={24} className="text-primary-600 dark:text-primary-400" /></div>
          <div><p className="text-sm text-gray-500 dark:text-gray-400">Total de Vendas</p><p className="text-2xl font-bold text-gray-900 dark:text-white">{filteredSales.length}</p></div>
        </div>
        <div className="glass-card p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-accent-100 dark:bg-accent-500/20"><TrendingUp size={24} className="text-accent-600 dark:text-accent-400" /></div>
          <div><p className="text-sm text-gray-500 dark:text-gray-400">Ticket Médio</p><p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(filteredSales.length > 0 ? totalRevenue / filteredSales.length : 0)}</p></div>
        </div>
      </div>

      {/* Employee Report */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Users size={20} className="text-primary-500" />
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Relatório por Funcionário</h2>
        </div>
        {employeeReport.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700">
                  <th className="pb-3 font-semibold">Funcionário</th>
                  <th className="pb-3 font-semibold text-center">Qtd. Vendas</th>
                  <th className="pb-3 font-semibold text-right">Valor Total</th>
                  <th className="pb-3 font-semibold text-right">% do Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {employeeReport.map((emp) => (
                  <tr key={emp.id}>
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg gradient-accent flex items-center justify-center text-white text-sm font-bold">{emp.name.charAt(0)}</div>
                        <span className="font-medium text-gray-900 dark:text-white">{emp.name}</span>
                      </div>
                    </td>
                    <td className="py-3 text-center font-medium text-gray-700 dark:text-gray-300">{emp.count}</td>
                    <td className="py-3 text-right font-bold text-gray-900 dark:text-white">{formatCurrency(emp.total)}</td>
                    <td className="py-3 text-right">
                      <span className="px-2 py-1 rounded-lg bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 text-sm font-medium">
                        {totalRevenue > 0 ? ((emp.total / totalRevenue) * 100).toFixed(1) : 0}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500 dark:text-gray-400 text-sm">Nenhuma venda no período</p>
        )}
      </div>

      {/* Sales History */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <FileText size={20} className="text-primary-500" />
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Histórico de Vendas</h2>
          <span className="ml-auto text-sm text-gray-500 dark:text-gray-400">{allSalesFiltered.length} registros</span>
        </div>
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {allSalesFiltered.map((sale) => (
            <div key={sale.id} onClick={() => setSelectedSale(sale)}
              className={`flex items-center gap-4 p-4 rounded-xl cursor-pointer transition-all hover:shadow-md ${sale.status === 'Cancelada' ? 'bg-red-50 dark:bg-red-900/10 opacity-60' : 'bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 ${sale.status === 'Cancelada' ? 'bg-gray-400' : 'gradient-success'}`}>
                <ShoppingBag size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-gray-900 dark:text-white text-sm truncate">{sale.client}</p>
                  {sale.status === 'Cancelada' && <span className="px-1.5 py-0.5 rounded text-xs bg-red-200 dark:bg-red-800 text-red-700 dark:text-red-300">Cancelada</span>}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">{sale.employeeName} • {formatDate(sale.date)}</p>
              </div>
              <span className={`font-bold ${sale.status === 'Cancelada' ? 'text-gray-400 line-through' : 'text-emerald-600 dark:text-emerald-400'}`}>{formatCurrency(sale.total)}</span>
              <Eye size={16} className="text-gray-400 shrink-0" />
            </div>
          ))}
        </div>
        {allSalesFiltered.length === 0 && <p className="text-gray-500 dark:text-gray-400 text-sm text-center py-8">Nenhuma venda no período</p>}
      </div>

      {/* Sale detail modal */}
      <Modal isOpen={!!selectedSale} onClose={() => setSelectedSale(null)} title="Detalhes da Venda" size="lg">
        {selectedSale && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50"><p className="text-xs text-gray-500">ID</p><p className="font-mono text-sm font-medium text-gray-900 dark:text-white">{selectedSale.id}</p></div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50"><p className="text-xs text-gray-500">Status</p><p className={`text-sm font-bold ${selectedSale.status === 'Ativa' ? 'text-emerald-600' : 'text-red-600'}`}>{selectedSale.status}</p></div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50"><p className="text-xs text-gray-500">Cliente</p><p className="text-sm font-medium text-gray-900 dark:text-white">{selectedSale.client}</p></div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50"><p className="text-xs text-gray-500">Vendedor</p><p className="text-sm font-medium text-gray-900 dark:text-white">{selectedSale.employeeName}</p></div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50"><p className="text-xs text-gray-500">Data</p><p className="text-sm font-medium text-gray-900 dark:text-white">{formatDate(selectedSale.date)}</p></div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50"><p className="text-xs text-gray-500">Pagamento</p><p className="text-sm font-medium text-gray-900 dark:text-white">{selectedSale.paymentMethod}</p></div>
            </div>
            <div className="space-y-2">
              {selectedSale.products.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                  <div><p className="font-medium text-gray-900 dark:text-white text-sm">{item.name}</p><p className="text-xs text-gray-500">{item.quantity}x {formatCurrency(item.unitPrice)}</p></div>
                  <p className="font-bold text-gray-900 dark:text-white">{formatCurrency(item.subtotal)}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between p-4 rounded-xl bg-primary-50 dark:bg-primary-900/30 border border-primary-200 dark:border-primary-800">
              <span className="font-bold text-gray-900 dark:text-white">Total</span>
              <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">{formatCurrency(selectedSale.total)}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
