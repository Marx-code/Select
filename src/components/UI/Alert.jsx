import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { playAlertSound } from '../../utils/notificationSound';

const icons = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const styles = {
  success: 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200',
  error: 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200',
  warning: 'bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200',
  info: 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200',
};

const iconColors = {
  success: 'text-emerald-500',
  error: 'text-red-500',
  warning: 'text-amber-500',
  info: 'text-blue-500',
};

let alertIdCounter = 0;
let globalSetAlerts = null;

export function showAlert(message, type = 'success') {
  if (globalSetAlerts) {
    const id = ++alertIdCounter;
    globalSetAlerts((prev) => [...prev, { id, message, type }]);
    playAlertSound(type);
    setTimeout(() => {
      globalSetAlerts((prev) => prev.filter((a) => a.id !== id));
    }, 4000);
  }
}

export function AlertContainer() {
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    globalSetAlerts = setAlerts;
    return () => { globalSetAlerts = null; };
  }, []);

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-3 max-w-sm w-full">
      {alerts.map((alert) => {
        const Icon = icons[alert.type];
        return (
          <div
            key={alert.id}
            className={`flex items-start gap-3 p-4 rounded-xl border shadow-lg animate-slide-in-right ${styles[alert.type]}`}
          >
            <Icon size={20} className={`shrink-0 mt-0.5 ${iconColors[alert.type]}`} />
            <p className="flex-1 text-sm font-medium">{alert.message}</p>
            <button
              onClick={() => setAlerts((prev) => prev.filter((a) => a.id !== alert.id))}
              className="shrink-0 hover:opacity-70 transition-opacity"
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
