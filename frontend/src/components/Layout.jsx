import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Database,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

const PAGE_TITLES = {
  '/dashboard': 'Admin Dashboard',
  '/users': 'User Management',
  '/products': 'Product Catalog',
  '/orders': 'Order Management',
};

function getInitials(name) {
  if (!name) return 'U';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dbHealth, setDbHealth] = useState('checking');

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    async function checkHealth() {
      try {
        const res = await api.get('/health');
        if (active) {
          setDbHealth(res.data?.database === 'connected' ? 'connected' : 'disconnected');
        }
      } catch {
        if (active) {
          setDbHealth('disconnected');
        }
      }
    }
    checkHealth();
    return () => {
      active = false;
    };
  }, []);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const pageTitle = PAGE_TITLES[location.pathname] || 'CloudOps Console';

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand">
            <div className="brand-icon">
              <Database size={18} />
            </div>
            <div>
              <div className="brand-title">CloudOps RDS</div>
              <div className="brand-subtitle">MySQL Console</div>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <div className="nav-section-label">Operations</div>
          <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/users" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Users size={18} />
            <span>Users</span>
          </NavLink>
          <NavLink to="/products" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Package size={18} />
            <span>Products</span>
          </NavLink>
          <NavLink to="/orders" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <ShoppingCart size={18} />
            <span>Orders</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="user-avatar">{getInitials(user?.name)}</div>
            <div className="user-chip-info">
              <div className="user-chip-name">{user?.name || 'Operator'}</div>
              <div className="user-chip-role">{user?.role || 'staff'}</div>
            </div>
          </div>
          <button type="button" className="logout-btn" onClick={handleLogout}>
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle-btn"
              aria-label="Open navigation menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={20} />
            </button>
            <h1 className="topbar-title">{pageTitle}</h1>
          </div>

          <div className="topbar-right">
            <div
              className={`db-status-pill ${dbHealth}`}
              title="Live connection check against Express /api/health and AWS RDS MySQL"
            >
              <span className="status-dot" />
              <span className="db-status-label">
                {dbHealth === 'connected'
                  ? 'RDS MySQL Connected'
                  : dbHealth === 'disconnected'
                    ? 'RDS Disconnected'
                    : 'Checking RDS...'}
              </span>
            </div>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
