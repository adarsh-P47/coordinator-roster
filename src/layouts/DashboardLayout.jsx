import { useState } from 'react';
import { motion } from 'framer-motion';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Sidebar from '../components/layout/Sidebar';
import Footer from '../components/layout/Footer';
import RosterChatbot from '../components/RosterChatbot';
import { ToastViewport } from '../components/ui/Toast';

function getSidebarCollapsed() {
  try {
    return window.localStorage.getItem('sidebar-collapsed') === 'true';
  } catch {
    return false;
  }
}

export default function DashboardLayout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(getSidebarCollapsed);
  const location = useLocation();

  return (
    <div style={{ '--sidebar-width': sidebarCollapsed ? '68px' : '256px' }} className="min-h-screen bg-background">
      <Navbar onMenu={() => setMenuOpen(true)} sidebarCollapsed={sidebarCollapsed} />
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} onCollapsedChange={setSidebarCollapsed} />
      <main className="min-h-[calc(100vh-68px)] pt-[68px] transition-[margin] duration-200 lg:ml-[var(--sidebar-width)]">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="mx-auto min-h-[calc(100vh-125px)] w-full max-w-[1680px] px-4 py-6 sm:px-6 lg:px-8"
        >
          {children || <Outlet />}
        </motion.div>
        <Footer />
      </main>
      <ToastViewport />
      <RosterChatbot />
    </div>
  );
}
