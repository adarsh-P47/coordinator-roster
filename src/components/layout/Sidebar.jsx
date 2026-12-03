import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle, Building2, CalendarDays, CalendarOff, ChevronLeft, ChevronRight,
  ClipboardCheck, LayoutDashboard, Settings, Users, UsersRound,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import BrandLogo from '../BrandLogo';

const groups = [
  { title: 'Overview', links: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }] },
  { title: 'Planning', links: [{ to: '/roster', label: 'Roster', icon: CalendarDays }, { to: '/conflicts', label: 'Conflicts', icon: AlertTriangle }] },
  { title: 'Data', links: [{ to: '/employees', label: 'Employees', icon: Users }, { to: '/brands', label: 'Brands & Processes', icon: Building2 }, { to: '/pods', label: 'Pods', icon: UsersRound }, { to: '/rules', label: 'Coverage Rules', icon: ClipboardCheck }, { to: '/leaves', label: 'Leaves & Holidays', icon: CalendarOff }] },
  { title: 'System', links: [{ to: '/settings', label: 'Settings', icon: Settings }] },
];

function readCollapsedState() {
  try {
    return window.localStorage.getItem('sidebar-collapsed') === 'true';
  } catch {
    return false;
  }
}

export default function Sidebar({ open, onClose, onCollapsedChange }) {
  const [collapsed, setCollapsed] = useState(readCollapsedState);

  function toggleCollapsed() {
    setCollapsed((current) => {
      const next = !current;
      try {
        window.localStorage.setItem('sidebar-collapsed', String(next));
      } catch {
        console.warn('Unable to save the sidebar preference.');
      }
      onCollapsedChange?.(next);
      return next;
    });
  }

  const content = (mobile = false) => (
    <div className="flex h-full flex-col">
      <div className={`relative bg-brand-gradient px-4 py-5 ${collapsed && !mobile ? 'flex justify-center px-2' : ''}`}>
        <BrandLogo
          size={collapsed && !mobile ? 'small' : 'medium'}
          showWordmark={!collapsed || mobile}
          showTagline={!collapsed || mobile}
          inverse
        />
        {!mobile && (
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="absolute -right-3 top-7 z-10 grid h-6 w-6 place-items-center rounded-full border border-border bg-card text-text-muted shadow-card hover:text-link"
          >
            {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        )}
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-2 py-5">
        {groups.map((group) => (
          <section key={group.title}>
            {(!collapsed || mobile) && (
              <h2 className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted">{group.title}</h2>
            )}
            <div className="space-y-1">
              {group.links.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  onClick={mobile ? onClose : undefined}
                  title={collapsed && !mobile ? label : undefined}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors duration-150 ${
                      isActive ? 'bg-active text-link before:absolute before:bottom-2 before:left-0 before:top-2 before:w-[3px] before:rounded-r-full before:bg-brand-gradient' : 'text-text-muted hover:bg-hover hover:text-text'
                    } ${collapsed && !mobile ? 'justify-center px-0' : ''}`
                  }
                >
                  <Icon size={18} strokeWidth={2} />
                  {(!collapsed || mobile) && <span className="truncate">{label}</span>}
                </NavLink>
              ))}
            </div>
          </section>
        ))}
      </nav>
      {(!collapsed || mobile) && (
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-2 rounded-xl bg-hover/70 px-3 py-2">
            <span className="h-2 w-2 rounded-full bg-working-text" />
            <span className="text-xs font-semibold text-text-muted">Sample data</span>
            <span className="ml-auto rounded-full border border-border px-1.5 py-0.5 text-[9px] font-bold uppercase text-text-muted">Demo</span>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <motion.aside
        animate={{ width: collapsed ? 68 : 256 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="fixed bottom-0 left-0 top-0 z-30 hidden border-r border-border/80 bg-card lg:block"
      >
        {content()}
      </motion.aside>
      <AnimatePresence>
        {open && (
          <>
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              type="button"
              aria-label="Close menu"
              className="fixed inset-0 z-40 bg-overlay lg:hidden"
              onClick={onClose}
            />
            <motion.aside
              initial={{ x: -256 }}
              animate={{ x: 0 }}
              exit={{ x: -256 }}
              className="fixed bottom-0 left-0 top-0 z-50 w-64 border-r border-border bg-card lg:hidden"
            >
              {content(true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
