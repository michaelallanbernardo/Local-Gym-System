import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import gymLogo from '../../assets/aquino-fitness-gym-logo-v2.png';

const nav = [
  { to: '/', label: 'Dashboard' },
  { to: '/check-in', label: 'Check In' },
  { to: '/customers', label: 'Customers' },
  { to: '/memberships', label: 'Plans' },
  { to: '/payments', label: 'Payments' },
  { to: '/cashier', label: 'Cashier' },
  { to: '/inventory', label: 'Inventory' },
  { to: '/loyalty', label: 'Loyalty' },
  { to: '/instructors', label: 'Instructors' },
  { to: '/reports', label: 'Reports' },
  { to: '/settings', label: 'Settings' }
];

function SidebarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="sidebar-item-icon">
      <rect
        x="4.5"
        y="4.5"
        width="15"
        height="15"
        rx="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path d="M8 12h8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function AppShell() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className="app-shell min-h-screen">
      {mobileSidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar overlay"
          className="sidebar-overlay"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}
      <aside className={`app-sidebar p-4 ${mobileSidebarOpen ? 'mobile-open' : ''}`}>
        <button
          type="button"
          className="sidebar-edge-toggle"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Close sidebar menu"
        >
          x
        </button>

        <div className="sidebar-brand">
          <img
            src={gymLogo}
            alt="Aquino's Fitness Gym Logo"
            className="h-14 w-14 rounded-full border-4 border-red-500 object-contain sidebar-logo-img"
          />
          <h1 className="text-base font-bold">Aquino Fitness Gym</h1>
        </div>

        <nav className="sidebar-nav-list">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileSidebarOpen(false)}
              className={({ isActive }) =>
                `sidebar-nav-btn sidebar-nav-item rounded-xl px-3.5 py-2.5 text-sm transition ${
                  isActive ? 'sidebar-nav-btn-active font-semibold' : ''
                }`
              }
            >
              <SidebarIcon />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="app-main">
        <header className="app-header">
          <button
            type="button"
            className="btn-secondary sidebar-mobile-toggle"
            onClick={() => setMobileSidebarOpen((prev) => !prev)}
            aria-label={mobileSidebarOpen ? 'Close sidebar menu' : 'Open sidebar menu'}
            aria-expanded={mobileSidebarOpen}
          >
            {mobileSidebarOpen ? '<' : 'Menu'}
          </button>
          <p className="text-sm font-semibold text-slate-700">Aquino Fitness Gym System</p>
        </header>
        <div className="app-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
