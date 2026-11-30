import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import {
  LayoutDashboard, Car, ShoppingBag, BadgeIndianRupee, Database, Users,
  MessagesSquare, Image, Quote, HelpCircle, Search, Mail, Scale, Settings, UserCog,
} from 'lucide-react';
import { DashboardSidebar, type SidebarNavItem } from '@/components/layout/DashboardSidebar';
import { DashboardTopbar } from '@/components/layout/DashboardTopbar';
import { BottomTabBar } from '@/components/layout/BottomTabBar';
import { ScrollToTop } from '@/components/common/ScrollToTop';
import { useAdminSocket } from '@/hooks/useAdminSocket';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/constants/routes';

const mainNavItems: SidebarNavItem[] = [
  { to: ROUTES.admin.dashboard, icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: ROUTES.admin.vehicles, icon: Car, label: 'Vehicles' },
  { to: ROUTES.admin.buyRequests, icon: ShoppingBag, label: 'Buy Requests' },
  { to: ROUTES.admin.sellRequests, icon: BadgeIndianRupee, label: 'Sell Requests' },
  { to: ROUTES.admin.masterData, icon: Database, label: 'Master Data' },
  { to: ROUTES.admin.users, icon: Users, label: 'Users' },
  { to: ROUTES.admin.chat, icon: MessagesSquare, label: 'Chat' },
];

const bottomNavItems: SidebarNavItem[] = [
  { to: ROUTES.account.profile, icon: UserCog, label: 'My Profile' },
  { to: ROUTES.admin.banners, icon: Image, label: 'Banners' },
  { to: ROUTES.admin.testimonials, icon: Quote, label: 'Testimonials' },
  { to: ROUTES.admin.faq, icon: HelpCircle, label: 'FAQ' },
  { to: ROUTES.admin.seo, icon: Search, label: 'SEO' },
  { to: ROUTES.admin.contacts, icon: Mail, label: 'Contacts' },
  { to: ROUTES.admin.legal, icon: Scale, label: 'Legal pages' },
  { to: ROUTES.admin.settings, icon: Settings, label: 'Settings' },
];

/**
 * Admin / staff dashboard shell. Access is enforced by StaffGuard in the route
 * tree; the sidebar only exposes admin-only modules to super admins.
 */
export function AdminLayout() {
  const { isAdmin } = useAuth();
  useAdminSocket(isAdmin);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const visibleMainNav = isAdmin ? mainNavItems : mainNavItems.slice(0, 2);
  const visibleBottomNav = isAdmin
    ? bottomNavItems
    : bottomNavItems.filter((item) => item.to === ROUTES.account.profile);

  return (
    <div className="flex h-screen min-h-0 overflow-hidden bg-muted/20">
      <ScrollToTop />
      <DashboardSidebar
        brand="Veloz Auto"
        brandTo={ROUTES.admin.dashboard}
        mainNavItems={visibleMainNav}
        bottomNavItems={visibleBottomNav}
      />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <DashboardTopbar settingsRoute={ROUTES.admin.settings} showAccountLink />
        <main className="min-h-0 flex-1 overflow-y-auto p-4 pb-20 scrollbar-thin md:p-6 md:pb-6">
          <Outlet />
        </main>
      </div>
      <BottomTabBar />
    </div>
  );
}

export default AdminLayout;
