import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Command, LogOut, Menu, Search, Settings } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import ThemeToggle from '../ui/ThemeToggle';
import useTheme from '../../hooks/useTheme';
import CommandPalette from './CommandPalette';
import { useAuth } from '../../context/AuthContext';

const routeNames = {
  '/': 'Overview',
  '/employees': 'Employees',
  '/brands': 'Brands & Processes',
  '/pods': 'Pods',
  '/rules': 'Coverage Rules',
  '/leaves': 'Leaves & Holidays',
  '/roster': 'Roster',
  '/conflicts': 'Conflicts',
  '/settings': 'Settings',
};

export default function Navbar({ onMenu, sidebarCollapsed }) {
  const { theme, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const email = user?.email || '';
  const initials = email.slice(0, 2).toUpperCase() || 'U';
  const routeLabel = useMemo(() => {
    const path = location.pathname;
    return routeNames[path] || routeNames[`/${path.split('/')[1]}`] || 'Workspace';
  }, [location.pathname]);

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen(true);
      }
      if (event.key === 'Escape') {
        setPaletteOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  async function handleSignOut() {
    setSignOutError('');
    try {
      const { error } = await signOut();
      if (error) setSignOutError(error.message);
      else setProfileOpen(false);
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : 'Unable to sign out. Please try again.');
    }
  }

  return (
    <>
    <header
      style={{ '--sidebar-width': sidebarCollapsed ? '68px' : '256px' }}
      className="fixed left-0 right-0 top-0 z-40 flex h-[68px] items-center gap-3 border-b border-border/70 bg-card/85 px-4 shadow-sm backdrop-blur-xl lg:left-[var(--sidebar-width)] lg:px-6"
    >
      <button type="button" onClick={onMenu} className="rounded-xl p-2 text-text-muted hover:bg-hover lg:hidden" aria-label="Open menu">
        <Menu size={20} />
      </button>
      <div className="hidden items-center gap-2 text-sm sm:flex">
        <span className="text-text-muted">Workspace</span><ChevronRight size={14} className="text-text-muted" />
        <span className="font-semibold">{routeLabel}</span>
      </div>
      <div className="relative ml-auto hidden w-full max-w-[340px] sm:block">
        <button type="button" onClick={() => setPaletteOpen(true)} className="flex h-10 w-full items-center gap-2 rounded-xl border border-border bg-background px-3 text-left text-sm text-text-muted transition hover:border-link/50 hover:bg-hover">
          <Search size={15} /><span className="flex-1">Search anything...</span>
          <kbd className="inline-flex items-center gap-0.5 rounded-md border border-border bg-card px-1.5 py-0.5 text-[10px]"><Command size={10}/> K</kbd>
        </button>
      </div>
      <div className="ml-auto flex items-center gap-2 sm:ml-0">
        <button type="button" onClick={() => setPaletteOpen(true)} className="grid h-9 w-9 place-items-center rounded-xl text-text-muted hover:bg-hover sm:hidden" aria-label="Search">
          <Search size={18} />
        </button>
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
        <div className="relative">
          <button type="button" onClick={() => setProfileOpen((value) => !value)} aria-expanded={profileOpen} aria-label="Open account menu" className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-hover">
            <span className="hidden max-w-36 truncate text-xs font-medium text-text-muted md:block">{email}</span>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-gradient text-xs font-bold text-white">{initials}</span>
            <ChevronDown size={14} className="hidden text-text-muted sm:block" />
          </button>
          {profileOpen && (
            <div className="absolute right-0 top-11 w-52 rounded-2xl border border-border bg-card p-2 shadow-card">
              <div className="border-b border-border px-3 py-2">
                <p className="truncate text-sm font-bold">{email}</p>
                <p className="text-xs text-text-muted">Signed in</p>
              </div>
              <button type="button" onClick={() => { navigate('/settings'); setProfileOpen(false); }} className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-text-muted hover:bg-hover hover:text-text">
                <Settings size={15} /> Settings
              </button>
              <button type="button" onClick={handleSignOut} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-text-muted hover:bg-hover hover:text-text">
                <LogOut size={15} /> Log out
              </button>
              {signOutError && <p role="alert" className="mx-2 mt-1 rounded-lg bg-danger-bg px-2 py-1.5 text-xs text-danger-text">{signOutError}</p>}
            </div>
          )}
        </div>
      </div>
    </header>
    <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}
