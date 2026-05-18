import { useState, useMemo, useRef, useEffect } from 'react';
import { getSales, getProducts, getUsers, getDiscountRequests, setDiscountRequests } from '../../utils/storage';
import { useStorageData } from '../../hooks/useStorageData';
import { formatCurrency, filterSalesByPeriod, formatDate } from '../../utils/helpers';
import { showAlert } from '../../components/UI/Alert';
import { playNotificationSound } from '../../utils/notificationSound';
import DateFilter from '../../components/UI/DateFilter';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import {
  DollarSign,
  ShoppingCart,
  TrendingUp,
  AlertTriangle,
  Trophy,
  Package,
  Users,
  Star,
  Flame,
  Percent,
  CheckCircle,
  XOctagon,
  Tag,
  User,
} from 'lucide-react';

const CHART_COLORS = ['#8b5cf6', '#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#ec4899', '#14b8a6', '#f97316'];

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-gray-800 px-4 py-2 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700">
        <p className="text-sm font-semibold text-gray-900 dark:text-white">{payload[0].name}</p>
        <p className="text-sm text-primary-600 dark:text-primary-400 font-bold">{formatCurrency(payload[0].value)}</p>
      </div>
    );
  }
  return null;
};

export default function AdminDashboard() {
  const [period, setPeriod] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const sales = useStorageData(getSales);
  const products = useStorageData(getProducts);
  const users = useStorageData(getUsers);
  const employees = users.filter((u) => u.role === 'employee');
  const discountRequests = useStorageData(getDiscountRequests);
  const pendingDiscounts = discountRequests.filter(r => r.status === 'pending');

  // Play sound when new pending requests arrive
  const prevPendingCount = useRef(pendingDiscounts.length);
  useEffect(() => {
    if (pendingDiscounts.length > prevPendingCount.current) {
      playNotificationSound();
    }
    prevPendingCount.current = pendingDiscounts.length;
  }, [pendingDiscounts.length]);

  const handleDiscountResponse = (requestId, approved) => {
    const current = getDiscountRequests();
    const updated = current.map(r =>
      r.id === requestId
        ? { ...r, status: approved ? 'approved' : 'rejected', respondedAt: new Date().toISOString() }
        : r
    );
    setDiscountRequests(updated);
    showAlert(approved ? 'Desconto aprovado!' : 'Desconto recusado.', approved ? 'success' : 'warning');
  };

  const filteredSales = useMemo(
    () => filterSalesByPeriod(sales, period, customStart, customEnd),
    [sales, period, customStart, customEnd]
  );

  const totalRevenue = filteredSales.reduce((sum, s) => sum + s.total, 0);
  const totalSalesCount = filteredSales.length;

  // Calculate total cost and profit
  const { totalCost, totalProductRevenue } = useMemo(() => {
    let cost = 0;
    let prodRevenue = 0;
    filteredSales.forEach((s) => {
      s.products.forEach((item) => {
        // Use costPrice stored in the sale item if available, otherwise look up from current product data
        const itemCost = item.costPrice != null ? item.costPrice : (products.find((p) => p.id === item.productId)?.costPrice || 0);
        cost += itemCost * item.quantity;
        prodRevenue += item.subtotal;
      });
    });
    return { totalCost: cost, totalProductRevenue: prodRevenue };
  }, [filteredSales, products]);

  const totalProfit = totalRevenue - totalCost;
  const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

  // Employee sales data
  const employeeSales = useMemo(() => {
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

  const topEmployee = employeeSales[0];

  // Sales by category
  const categorySales = useMemo(() => {
    const map = {};
    filteredSales.forEach((s) => {
      s.products.forEach((p) => {
        const prod = products.find((pr) => pr.id === p.productId);
        const cat = prod?.category || 'Outros';
        if (!map[cat]) map[cat] = 0;
        map[cat] += p.subtotal;
      });
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value: parseFloat(value.toFixed(2)) }))
      .sort((a, b) => b.value - a.value);
  }, [filteredSales, products]);

  // Sales by payment method
  const paymentData = useMemo(() => {
    const map = {};
    filteredSales.forEach((s) => {
      if (!map[s.paymentMethod]) map[s.paymentMethod] = 0;
      map[s.paymentMethod] += s.total;
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value: parseFloat(value.toFixed(2)) }))
      .sort((a, b) => b.value - a.value);
  }, [filteredSales]);

  // Sales by employee for pie chart
  const employeePieData = useMemo(() => {
    return employeeSales.map((e) => ({
      name: e.name,
      value: parseFloat(e.total.toFixed(2)),
    }));
  }, [employeeSales]);

  // Top selling products
  const topProducts = useMemo(() => {
    const map = {};
    filteredSales.forEach((s) => {
      s.products.forEach((p) => {
        if (!map[p.productId]) map[p.productId] = { name: p.name, qty: 0, revenue: 0 };
        map[p.productId].qty += p.quantity;
        map[p.productId].revenue += p.subtotal;
      });
    });
    return Object.entries(map)
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);
  }, [filteredSales]);

  // Low stock products
  const lowStockProducts = products.filter((p) => p.stock <= p.minStock);

  const statCards = [
    {
      title: 'Faturamento Bruto',
      value: formatCurrency(totalRevenue),
      icon: DollarSign,
      gradient: 'gradient-primary',
      shadowColor: 'shadow-primary-500/30',
    },
    {
      title: 'Lucro',
      value: formatCurrency(totalProfit),
      icon: TrendingUp,
      gradient: totalProfit >= 0 ? 'gradient-success' : 'gradient-danger',
      shadowColor: totalProfit >= 0 ? 'shadow-success-500/30' : 'shadow-danger-500/30',
    },
    {
      title: 'Margem de Lucro',
      value: profitMargin.toFixed(1) + '%',
      icon: Percent,
      gradient: profitMargin >= 30 ? 'gradient-success' : profitMargin >= 15 ? 'gradient-warning' : 'gradient-danger',
      shadowColor: profitMargin >= 30 ? 'shadow-success-500/30' : profitMargin >= 15 ? 'shadow-warning-500/30' : 'shadow-danger-500/30',
    },
    {
      title: 'Total de Vendas',
      value: totalSalesCount,
      icon: ShoppingCart,
      gradient: 'gradient-accent',
      shadowColor: 'shadow-accent-500/30',
    },
    {
      title: 'Ticket Médio',
      value: formatCurrency(totalSalesCount > 0 ? totalRevenue / totalSalesCount : 0),
      icon: DollarSign,
      gradient: 'gradient-warning',
      shadowColor: 'shadow-warning-500/30',
    },
    {
      title: 'Estoque Baixo',
      value: lowStockProducts.length + ' itens',
      icon: AlertTriangle,
      gradient: lowStockProducts.length > 0 ? 'gradient-danger' : 'gradient-success',
      shadowColor: lowStockProducts.length > 0 ? 'shadow-danger-500/30' : 'shadow-success-500/30',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Visão geral do seu negócio</p>
        </div>
      </div>


      {/* Pending Discount Requests */}
      {pendingDiscounts.length > 0 && (
        <div className="glass-card p-6 animate-slide-up border-2 border-amber-300 dark:border-amber-700">
          <div className="flex items-center gap-2 mb-4">
            <div className="relative">
              <Percent size={20} className="text-amber-500" />
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] font-bold text-white flex items-center justify-center">{pendingDiscounts.length}</span>
            </div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Solicitações de Desconto</h2>
          </div>
          <div className="space-y-3">
            {pendingDiscounts.map((req) => (
              <div key={req.id} className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 animate-fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-amber-200 dark:bg-amber-800 flex items-center justify-center text-amber-700 dark:text-amber-300 font-bold">
                      {req.employeeName.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-gray-900 dark:text-white text-sm">{req.employeeName}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                        <User size={10} /> Cliente: {req.clientName}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {formatDate(req.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right sm:text-center">
                    <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{req.discountPercent}%</p>
                    <p className="text-xs text-gray-500">{formatCurrency(req.discountValue)} de desconto</p>
                    <p className="text-xs text-gray-400">Total: {formatCurrency(req.cartTotal)} → {formatCurrency(req.cartTotal - req.discountValue)}</p>
                  </div>
                  <div className="flex gap-2 sm:flex-col">
                    <button
                      onClick={() => handleDiscountResponse(req.id, true)}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-white font-semibold text-sm shadow-lg shadow-emerald-500/30 hover:bg-emerald-600 hover:shadow-xl transition-all"
                    >
                      <CheckCircle size={16} /> Aprovar
                    </button>
                    <button
                      onClick={() => handleDiscountResponse(req.id, false)}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-red-500 text-white font-semibold text-sm shadow-lg shadow-red-500/30 hover:bg-red-600 hover:shadow-xl transition-all"
                    >
                      <XOctagon size={16} /> Recusar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <DateFilter period={period} setPeriod={setPeriod} customStart={customStart} setCustomStart={setCustomStart} customEnd={customEnd} setCustomEnd={setCustomEnd} />

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((card, i) => (
          <div key={i} className={`${card.gradient} rounded-2xl p-6 text-white shadow-xl ${card.shadowColor} animate-slide-up`} style={{ animationDelay: `${i * 0.1}s` }}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-white/80 text-sm font-medium">{card.title}</p>
                <p className="text-2xl lg:text-3xl font-bold mt-2">{card.value}</p>
              </div>
              <div className="p-3 bg-white/20 rounded-xl"><card.icon size={24} /></div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales by Employee Pie */}
        <div className="glass-card p-6 animate-slide-up">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Users size={20} className="text-primary-500" />
            Vendas por Vendedor
          </h2>
          {employeePieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={employeePieData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={4} dataKey="value" stroke="none">
                  {employeePieData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend formatter={(value) => <span className="text-xs text-gray-600 dark:text-gray-400">{value}</span>} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-sm text-center py-12">Sem dados no período</p>
          )}
        </div>

        {/* Sales by Category Pie */}
        <div className="glass-card p-6 animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Package size={20} className="text-emerald-500" />
            Vendas por Categoria
          </h2>
          {categorySales.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={categorySales} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={4} dataKey="value" stroke="none">
                  {categorySales.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend formatter={(value) => <span className="text-xs text-gray-600 dark:text-gray-400">{value}</span>} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-sm text-center py-12">Sem dados no período</p>
          )}
        </div>

        {/* Sales by Payment Method Pie */}
        <div className="glass-card p-6 animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <DollarSign size={20} className="text-amber-500" />
            Formas de Pagamento
          </h2>
          {paymentData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={paymentData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={4} dataKey="value" stroke="none">
                  {paymentData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend formatter={(value) => <span className="text-xs text-gray-600 dark:text-gray-400">{value}</span>} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-sm text-center py-12">Sem dados no período</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Employee */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Trophy size={20} className="text-yellow-500" />
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Melhor Vendedor</h2>
          </div>
          {topEmployee ? (
            <div className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-yellow-50 to-amber-50 dark:from-yellow-900/20 dark:to-amber-900/20 border border-yellow-200 dark:border-yellow-800/50">
              <div className="w-14 h-14 rounded-xl gradient-warning flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-warning-500/30">
                {topEmployee.name.charAt(0)}
              </div>
              <div className="flex-1">
                <p className="font-bold text-gray-900 dark:text-white">{topEmployee.name}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{topEmployee.count} vendas</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-yellow-600 dark:text-yellow-400">{formatCurrency(topEmployee.total)}</p>
              </div>
            </div>
          ) : (
            <p className="text-gray-500 dark:text-gray-400 text-sm">Nenhuma venda no período</p>
          )}
        </div>

        {/* Low Stock Alerts */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Package size={20} className="text-red-500" />
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Alertas de Estoque</h2>
          </div>
          {lowStockProducts.length > 0 ? (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {lowStockProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50">
                  <div className="flex items-center gap-3">
                    <AlertTriangle size={16} className="text-red-500 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{p.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{p.category}</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-red-600 dark:text-red-400">{p.stock} un.</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/50">
              <Star className="text-emerald-500" size={20} />
              <p className="text-sm text-emerald-700 dark:text-emerald-300">Todos os produtos com estoque adequado!</p>
            </div>
          )}
        </div>
      </div>

      {/* Top Products */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Flame size={20} className="text-orange-500" />
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Produtos Mais Vendidos</h2>
        </div>
        {topProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {topProducts.map((p, i) => (
              <div key={p.id} className={`relative p-4 rounded-xl border transition-all hover:shadow-lg ${
                i === 0 ? 'bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border-amber-200 dark:border-amber-800/50' : 'bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-700'
              }`}>
                <div className={`absolute -top-2 -left-2 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white shadow-lg ${
                  i === 0 ? 'bg-gradient-to-br from-amber-400 to-orange-500' : i === 1 ? 'bg-gray-400' : i === 2 ? 'bg-amber-700' : 'bg-gray-500'
                }`}>{i + 1}º</div>
                <p className="font-bold text-gray-900 dark:text-white text-sm mt-1 truncate">{p.name}</p>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-xl font-bold text-primary-600 dark:text-primary-400">{p.qty}</span>
                  <span className="text-xs text-gray-500">un. vendidas</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{formatCurrency(p.revenue)}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 dark:text-gray-400 text-sm">Nenhuma venda no período</p>
        )}
      </div>

      {/* Ranking */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Users size={20} className="text-primary-500" />
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Ranking de Vendedores</h2>
        </div>
        {employeeSales.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-gray-500 dark:text-gray-400">
                  <th className="pb-3 font-semibold">#</th>
                  <th className="pb-3 font-semibold">Vendedor</th>
                  <th className="pb-3 font-semibold text-center">Vendas</th>
                  <th className="pb-3 font-semibold text-right">Faturamento</th>
                  <th className="pb-3 font-semibold text-right">Meta Mensal</th>
                  <th className="pb-3 font-semibold text-right">Progresso</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {employeeSales.map((emp, i) => {
                  const empData = employees.find((e) => e.id === emp.id);
                  const goal = empData?.monthlyGoal || 0;
                  const progress = goal > 0 ? Math.min((emp.total / goal) * 100, 100) : 0;
                  return (
                    <tr key={emp.id} className="group">
                      <td className="py-3">
                        <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-bold ${i === 0 ? 'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-400' : i === 1 ? 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300' : i === 2 ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400' : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'}`}>
                          {i + 1}
                        </span>
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg gradient-accent flex items-center justify-center text-white text-sm font-bold">{emp.name.charAt(0)}</div>
                          <span className="font-medium text-gray-900 dark:text-white">{emp.name}</span>
                        </div>
                      </td>
                      <td className="py-3 text-center font-medium text-gray-700 dark:text-gray-300">{emp.count}</td>
                      <td className="py-3 text-right font-bold text-gray-900 dark:text-white">{formatCurrency(emp.total)}</td>
                      <td className="py-3 text-right text-sm text-gray-500 dark:text-gray-400">{goal > 0 ? formatCurrency(goal) : '—'}</td>
                      <td className="py-3 text-right">
                        {goal > 0 ? (
                          <div className="flex items-center gap-2 justify-end">
                            <div className="w-20 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full transition-all ${progress >= 100 ? 'bg-emerald-500' : progress >= 50 ? 'bg-primary-500' : 'bg-amber-500'}`} style={{ width: `${progress}%` }} />
                            </div>
                            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 w-10 text-right">{progress.toFixed(0)}%</span>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500 dark:text-gray-400 text-sm">Nenhuma venda no período</p>
        )}
      </div>
    </div>
  );
}
