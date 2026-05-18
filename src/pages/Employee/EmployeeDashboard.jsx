import { useState, useMemo, useRef, useEffect } from 'react';
import { getSales, getDiscountRequests, setDiscountRequests } from '../../utils/storage';
import { useStorageData } from '../../hooks/useStorageData';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, filterSalesByPeriod } from '../../utils/helpers';
import { useNavigate } from 'react-router-dom';
import DateFilter from '../../components/UI/DateFilter';
import { playSuccessSound, playErrorSound, playNotificationSound } from '../../utils/notificationSound';
import {
  DollarSign,
  ShoppingCart,
  TrendingUp,
  Target,
  CheckCircle,
  XOctagon,
  Percent,
  Clock,
  Tag,
  X,
} from 'lucide-react';

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [period, setPeriod] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const sales = useStorageData(getSales);
  const discountRequests = useStorageData(getDiscountRequests);

  // My notifications
  const myApproved = discountRequests.filter(r => r.employeeId === user.id && r.status === 'approved');
  const myRejected = discountRequests.filter(r => r.employeeId === user.id && r.status === 'rejected');
  const myPending = discountRequests.filter(r => r.employeeId === user.id && r.status === 'pending');
  const hasNotifications = myApproved.length > 0 || myRejected.length > 0 || myPending.length > 0;

  // Play sounds when notification status changes
  const prevApprovedCount = useRef(myApproved.length);
  const prevRejectedCount = useRef(myRejected.length);
  useEffect(() => {
    if (myApproved.length > prevApprovedCount.current) {
      playSuccessSound();
    }
    prevApprovedCount.current = myApproved.length;
  }, [myApproved.length]);
  useEffect(() => {
    if (myRejected.length > prevRejectedCount.current) {
      playErrorSound();
    }
    prevRejectedCount.current = myRejected.length;
  }, [myRejected.length]);

  const dismissRequest = (requestId) => {
    const current = getDiscountRequests().filter(r => r.id !== requestId);
    setDiscountRequests(current);
  };
  const mySales = sales.filter((s) => s.employeeId === user.id);

  const filteredSales = useMemo(
    () => filterSalesByPeriod(mySales, period, customStart, customEnd),
    [mySales, period, customStart, customEnd]
  );

  const totalRevenue = filteredSales.reduce((sum, s) => sum + s.total, 0);
  const totalCount = filteredSales.length;
  const avgTicket = totalCount > 0 ? totalRevenue / totalCount : 0;
  const goalProgress = user.monthlyGoal > 0 ? Math.min((totalRevenue / user.monthlyGoal) * 100, 100) : 0;

  const statCards = [
    {
      title: 'Total em Vendas',
      value: formatCurrency(totalRevenue),
      icon: DollarSign,
      gradient: 'gradient-primary',
      shadow: 'shadow-primary-500/30',
    },
    {
      title: 'Quantidade de Vendas',
      value: totalCount,
      icon: ShoppingCart,
      gradient: 'gradient-success',
      shadow: 'shadow-success-500/30',
    },
    {
      title: 'Ticket Médio',
      value: formatCurrency(avgTicket),
      icon: TrendingUp,
      gradient: 'gradient-accent',
      shadow: 'shadow-accent-500/30',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
          Olá, {user.name.split(' ')[0]}! 👋
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Acompanhe seu desempenho</p>
      </div>

      {/* Discount Notifications */}
      {hasNotifications && (
        <div className="space-y-3 animate-fade-in">
          {myApproved.map((req) => (
            <div key={req.id} className="glass-card p-4 border-2 border-emerald-300 dark:border-emerald-700 animate-slide-up">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                  <CheckCircle size={20} className="text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-emerald-700 dark:text-emerald-400 text-sm">✅ Desconto Aprovado!</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{req.clientName} — {req.discountPercent}% ({formatCurrency(req.discountValue)})</p>
                </div>
                <button
                  onClick={() => navigate('/employee/sales')}
                  className="px-4 py-2 rounded-xl gradient-success text-white font-semibold text-sm shadow-lg shadow-success-500/30 hover:shadow-xl transition-all flex items-center gap-1.5"
                >
                  <ShoppingCart size={14} /> Finalizar
                </button>
              </div>
            </div>
          ))}
          {myPending.map((req) => (
            <div key={req.id} className="glass-card p-4 border-2 border-amber-300 dark:border-amber-700 opacity-80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center">
                  <Clock size={20} className="text-amber-600 dark:text-amber-400 animate-pulse" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-amber-700 dark:text-amber-400 text-sm">Aguardando Aprovação</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{req.clientName} — {req.discountPercent}% ({formatCurrency(req.discountValue)})</p>
                </div>
              </div>
            </div>
          ))}
          {myRejected.map((req) => (
            <div key={req.id} className="glass-card p-4 border-2 border-red-300 dark:border-red-700 opacity-80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/40 flex items-center justify-center">
                  <XOctagon size={20} className="text-red-600 dark:text-red-400" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-red-700 dark:text-red-400 text-sm">Desconto Recusado</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{req.clientName} — {req.discountPercent}%</p>
                </div>
                <button onClick={() => dismissRequest(req.id)} className="p-2 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 text-red-400 hover:text-red-600 transition-all">
                  <X size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <DateFilter period={period} setPeriod={setPeriod} customStart={customStart} setCustomStart={setCustomStart} customEnd={customEnd} setCustomEnd={setCustomEnd} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {statCards.map((card, i) => (
          <div key={i} className={`${card.gradient} rounded-2xl p-6 text-white shadow-xl ${card.shadow} animate-slide-up`} style={{ animationDelay: `${i * 0.1}s` }}>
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

      {/* Monthly Goal */}
      {user.monthlyGoal > 0 && (
        <div className="glass-card p-6 animate-slide-up">
          <div className="flex items-center gap-2 mb-4">
            <Target size={20} className="text-primary-500" />
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Meta Mensal</h2>
          </div>
          <div className="flex items-end justify-between mb-3">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Progresso</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {formatCurrency(totalRevenue)} <span className="text-sm text-gray-400 font-normal">de {formatCurrency(user.monthlyGoal)}</span>
              </p>
            </div>
            <span className={`text-3xl font-bold ${goalProgress >= 100 ? 'text-emerald-500' : goalProgress >= 50 ? 'text-primary-500' : 'text-amber-500'}`}>
              {goalProgress.toFixed(0)}%
            </span>
          </div>
          <div className="w-full h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-1000 ${goalProgress >= 100 ? 'bg-gradient-to-r from-emerald-400 to-emerald-600' : goalProgress >= 50 ? 'bg-gradient-to-r from-primary-400 to-primary-600' : 'bg-gradient-to-r from-amber-400 to-amber-600'}`}
              style={{ width: `${goalProgress}%` }}
            />
          </div>
          {goalProgress >= 100 && (
            <p className="mt-2 text-emerald-600 dark:text-emerald-400 font-semibold text-sm">🎉 Parabéns! Meta atingida!</p>
          )}
        </div>
      )}
    </div>
  );
}
