import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown, Download, LayoutGrid, LogIn, LogOut, Menu, ReceiptText,
  Repeat, Search, Settings, ShieldCheck, Target, UserRound, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import { demoOnly } from '../api/demo';
import { decodeJwtPayload, formatRelativeTime, formatRemainingTime } from '../utils/format';
import Brand from './Brand';

const workspaceLinks = [
  { to: '/', label: 'Dashboard', icon: LayoutGrid },
  { to: '/expenses', label: 'Expenses', icon: ReceiptText },
  { to: '/budgets', label: 'Budgets', icon: Target },
  { to: '/recurring', label: 'Recurring', icon: Repeat },
];
const adminLink = { to: '/admin', label: 'Team admin', icon: ShieldCheck };
const settingsLink = { to: '/settings', label: 'Settings', icon: Settings };

function AccountMenu({ user, open, onToggle, onClose, onSignOut }) {
  const initials = user.name?.trim().split(/\s+/).slice(0, 2)
    .map((part) => part[0]).join('').toUpperCase();

  return (
    <div className="relative">
      <button type="button" onClick={onToggle} aria-expanded={open} aria-label="Account options" className="account-trigger">
        <span className="account-avatar">{initials || <UserRound size={16} />}</span>
        <span className="hidden max-w-36 truncate text-sm font-bold sm:block">{user.name}</span>
        <ChevronDown size={14} className="hidden text-stone-500 sm:block" />
      </button>
      {open && (
        <div className="account-menu">
          <div className="border-b border-stone-100 px-4 pb-3 pt-1">
            <p className="truncate text-sm font-bold">{user.name}</p>
            <p className="truncate text-xs text-stone-600">{user.email || user.teamName}</p>
            {user.isDemo ? (
              <p className="mt-2 text-xs text-stone-600">Sample data resets on sign-out.</p>
            ) : <AccountDetails user={user} />}
          </div>
          <NavLink to="/settings" onClick={onClose} className="account-action">
            <Settings size={16} /> Profile &amp; settings
          </NavLink>
          {!demoOnly && (
            <button type="button" onClick={onSignOut} className="account-action">
              <LogIn size={16} /> Switch account
            </button>
          )}
          <button type="button" onClick={onSignOut} className="account-action text-rose-700 hover:bg-rose-50">
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function AccountDetails({ user }) {
  const [now, setNow] = useState(Date.now);
  const token = decodeJwtPayload(localStorage.getItem('expenselens_token'));

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="mt-2 space-y-0.5 text-xs text-stone-600">
      <p><span className="capitalize">{user.role}</span> · {user.loginCount ?? '—'} logins</p>
      <p>Last login {formatRelativeTime(user.lastLoginAt, now)}</p>
      {token?.exp && <p>Session left {formatRemainingTime(token.exp * 1000 - now)}</p>}
    </div>
  );
}

function Navigation({ isAdmin, onNavigate }) {
  const accountLinks = isAdmin ? [adminLink, settingsLink] : [settingsLink];

  return (
    <nav aria-label="Main navigation" className="space-y-7">
      {[
        { label: 'Workspace', links: workspaceLinks },
        { label: 'Management', links: accountLinks },
      ].map(({ label, links }) => (
        <div key={label}>
          <p className="nav-heading">{label}</p>
          <div className="space-y-1">
            {links.map(({ to, label: name, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === '/'} onClick={onNavigate} className="workspace-link">
                <Icon size={18} strokeWidth={1.8} /> {name}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [installPrompt, setInstallPrompt] = useState(null);
  const [serverOnline, setServerOnline] = useState(null);
  const page = [...workspaceLinks, adminLink, settingsLink].find((link) => link.to === pathname);

  useEffect(() => {
    if (user.isDemo) return;
    let cancelled = false;
    const checkHealth = async () => {
      try {
        await api.get('/health');
        if (!cancelled) setServerOnline(true);
      } catch {
        if (!cancelled) setServerOnline(false);
      }
    };
    checkHealth();
    const timer = setInterval(checkHealth, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [user.isDemo]);

  useEffect(() => {
    const onBeforeInstall = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setAccountOpen(false);
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, []);

  const handleInstallApp = async () => {
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/auth');
  };

  const handleSearch = (event) => {
    event.preventDefault();
    navigate('/expenses?q=' + encodeURIComponent(searchTerm.trim()));
    setMobileOpen(false);
    setAccountOpen(false);
  };

  const search = (
    <form onSubmit={handleSearch} role="search" className="workspace-search">
      <Search size={17} aria-hidden="true" />
      <input type="search" placeholder="Search expenses…" aria-label="Search expenses"
        value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
    </form>
  );

  return (
    <div className="workspace-shell">
      <aside className="workspace-sidebar">
        <NavLink to="/" className="sidebar-brand"><Brand /></NavLink>
        <Navigation isAdmin={user?.role === 'admin'} />
        <div className="sidebar-footer">
          {installPrompt && (
            <button type="button" onClick={handleInstallApp} className="workspace-link w-full">
              <Download size={17} /> Install app
            </button>
          )}
          <div className="sidebar-status">
            {user.isDemo ? 'Member demo · Sample data' : (
              <>
                <span aria-hidden="true" className={serverOnline === null ? 'status-checking' : serverOnline ? 'status-online' : 'status-offline'} />
                {serverOnline === null ? 'Checking connection' : serverOnline ? 'Connected to server' : 'Server offline'}
              </>
            )}
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="workspace-header">
          <NavLink to="/" onClick={() => setMobileOpen(false)} className="lg:hidden"><Brand /></NavLink>
          <div className="hidden items-center gap-2.5 text-sm text-stone-600 lg:flex">
            {page?.icon && <page.icon size={17} className="text-brand-600" />}
            <span>{page?.label}</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden md:block">{search}</div>
            {user && (
              <AccountMenu user={user} open={accountOpen}
                onToggle={() => { setAccountOpen(!accountOpen); setMobileOpen(false); }}
                onClose={() => setAccountOpen(false)} onSignOut={handleSignOut} />
            )}
            <button type="button" aria-label="Toggle navigation" aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              onClick={() => { setMobileOpen(!mobileOpen); setAccountOpen(false); }}
              className="mobile-toggle">
              {mobileOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </header>
        {accountOpen && <div className="fixed inset-0 z-20" onClick={() => setAccountOpen(false)} aria-hidden="true" />}
        {mobileOpen && (
          <div id="mobile-navigation" className="mobile-navigation">
            <div className="mb-5 md:hidden">{search}</div>
            <Navigation isAdmin={user?.role === 'admin'} onNavigate={() => setMobileOpen(false)} />
            {installPrompt && (
              <button type="button" onClick={handleInstallApp} className="workspace-link mt-3 w-full">
                <Download size={17} /> Install app
              </button>
            )}
          </div>
        )}

        <main className="workspace-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
