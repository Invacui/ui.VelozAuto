import { useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Building2, LayoutDashboard, ShoppingBag, Car, MessagesSquare, UserCog,
} from 'lucide-react';
import { DashboardSidebar, type SidebarNavItem } from '@/components/layout/DashboardSidebar';
import { DashboardTopbar } from '@/components/layout/DashboardTopbar';
import { BottomTabBar } from '@/components/layout/BottomTabBar';
import { PhoneVerificationDialog } from '@/components/auth/PhoneVerificationDialog';
import { PhoneOnboardingDialog } from '@/components/auth/PhoneOnboardingDialog';
import { ScrollToTop } from '@/components/common/ScrollToTop';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

const mainNavItems: SidebarNavItem[] = [
  { to: ROUTES.account.overview, icon: LayoutDashboard, label: 'Overview', end: true },
  { to: ROUTES.account.buyRequests, icon: ShoppingBag, label: 'My Buy Requests' },
  { to: ROUTES.account.sellRequests, icon: Car, label: 'My Sell Requests' },
  { to: ROUTES.account.chats, icon: MessagesSquare, label: 'Chats' },
];

const staffNavItems: SidebarNavItem[] = [
  { to: ROUTES.admin.root, icon: Building2, label: 'Staff Dashboard' },
  { to: ROUTES.admin.vehicles, icon: Car, label: 'My Vehicles' },
];

const bottomNavItems: SidebarNavItem[] = [
  { to: ROUTES.account.profile, icon: UserCog, label: 'Profile' },
];

/** Logged-in user shell using the same dashboard layout as the admin area. */
export function AccountLayout() {
  const { isStaff } = useAuth();
  const visibleMainNav = isStaff
    ? [mainNavItems[0], ...staffNavItems, ...mainNavItems.slice(1)]
    : mainNavItems;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <div className="flex h-screen min-h-0 overflow-hidden bg-muted/20">
      <ScrollToTop />
      <DashboardSidebar
        brand="My Dashboard"
        brandTo={ROUTES.account.overview}
        mainNavItems={visibleMainNav}
        bottomNavItems={bottomNavItems}
      />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <DashboardTopbar settingsRoute={ROUTES.account.profile} showStaffLinks />
        <main className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4 pb-20 scrollbar-thin md:p-6 md:pb-6">
          <AccountTabs />
          <Outlet />
        </main>
      </div>
      <BottomTabBar />
      <PhoneVerificationDialog />
      <PhoneOnboardingDialog />
    </div>
  );
}

export function AccountTabs() {
  const { isStaff } = useAuth();
  const tabs = isStaff
    ? [mainNavItems[0], ...staffNavItems, ...mainNavItems.slice(1), ...bottomNavItems]
    : [...mainNavItems, ...bottomNavItems];

  return (
    <nav className="flex gap-1 overflow-x-auto border-b pb-px scrollbar-thin">
      {tabs.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cn(
              'flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )
          }
        >
          <Icon className="h-4 w-4" /> {label}
        </NavLink>
      ))}
    </nav>
  );
}

export default AccountLayout;
