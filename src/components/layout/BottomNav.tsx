import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  LayoutGrid,
  Store,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

interface NavTabItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const NAV_TABS: readonly NavTabItem[] = [
  { to: '/', label: 'Ringkasan', icon: LayoutDashboard, end: true },
  { to: '/etalase', label: 'Etalase', icon: Store },
  { to: '/aset', label: 'Aset', icon: Wallet },
  { to: '/lainnya', label: 'Lainnya', icon: LayoutGrid },
] as const;

export function BottomNav() {
  return (
    <nav
      aria-label="Navigasi Utama"
      className="shrink-0 z-30 bg-surface-container-lowest border-t border-outline-variant shadow-bottom-nav pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4 h-[76px] px-gutter-sm">
        {NAV_TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              [
                'flex flex-col items-center justify-center gap-gutter-xs transition-colors duration-state-change ease-state-change',
                isActive
                  ? 'text-primary'
                  : 'text-on-surface-variant hover:text-primary',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className={[
                    'px-gutter-lg py-gutter-xs rounded-full transition-colors duration-state-change ease-state-change',
                    isActive ? 'bg-primary-container' : 'bg-transparent',
                  ].join(' ')}
                >
                  <Icon className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
                </div>
                <span className="font-label text-label-sm">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
