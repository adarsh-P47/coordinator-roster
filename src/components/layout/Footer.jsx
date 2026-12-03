import { APP_NAME } from '../../data/constants';
import Logo from '../ui/Logo';

export default function Footer() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-6 py-4 text-xs text-text-muted">
      <Logo size="small" />
      <span>© 2026 {APP_NAME}</span>
    </footer>
  );
}
