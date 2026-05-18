import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AlertContainer } from './components/UI/Alert';
import { initializeData } from './data/initialData';
import { isAdminRole } from './utils/helpers';
import Loading from './components/UI/Loading';
import AdminLayout from './components/Layout/AdminLayout';
import EmployeeLayout from './components/Layout/EmployeeLayout';
import LoginPage from './pages/LoginPage';
import AdminDashboard from './pages/Admin/Dashboard';
import Employees from './pages/Admin/Employees';
import Products from './pages/Admin/Products';
import SalesPage from './pages/Sales/SalesPage';
import Reports from './pages/Admin/Reports';
import Expenses from './pages/Admin/Expenses';
import EmployeeDashboard from './pages/Employee/EmployeeDashboard';
import ClientsPage from './pages/Clients/ClientsPage';

initializeData();

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (role === 'admin' && !isAdminRole(user.role)) return <Navigate to="/employee" replace />;
  if (role === 'employee' && isAdminRole(user.role)) return <Navigate to="/admin" replace />;
  return children;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (user) return <Navigate to={isAdminRole(user.role) ? '/admin' : '/employee'} replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/admin" element={<ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="employees" element={<Employees />} />
        <Route path="clients" element={<ClientsPage />} />
        <Route path="products" element={<Products />} />
        <Route path="sales" element={<SalesPage />} />
        <Route path="expenses" element={<Expenses />} />
        <Route path="reports" element={<Reports />} />
      </Route>
      <Route path="/employee" element={<ProtectedRoute role="employee"><EmployeeLayout /></ProtectedRoute>}>
        <Route index element={<EmployeeDashboard />} />
        <Route path="clients" element={<ClientsPage />} />
        <Route path="sales" element={<SalesPage employeeOnly />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <AlertContainer />
          <AppRoutes />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
