import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, Car, ShoppingBag, MessagesSquare, MoreHorizontal, UserCog } from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

interface TabItem {
  to: string;
  icon: typeof LayoutDashboard;
  label: string;
  match: (pathname: string) => boolean;
}

const userTabs: TabItem[] = [
  { to: ROUTES.account.overview, icon: LayoutDashboard, label: 'Home', match: (p) => p === ROUTES.account.overview },
  {
    to: ROUTES.account.buyRequests,
    icon: ShoppingBag,
    label: 'Buy',
    match: (p) => p.startsWith(ROUTES.account.buyRequests),
  },
  {
    to: ROUTES.account.sellRequests,
    icon: Car,
    label: 'Sell',
    match: (p) => p.startsWith(ROUTES.account.sellRequests),
  },
  {
    to: ROUTES.account.chats,
    icon: MessagesSquare,
    label: 'Chat',
    match: (p) => p.startsWith(ROUTES.account.chats),
  },
  {
    to: ROUTES.account.profile,
    icon: MoreHorizontal,
    label: 'More',
    match: (p) => p.startsWith(ROUTES.account.profile),
  },
];

const adminTabs: TabItem[] = [
  { to: ROUTES.admin.root, icon: LayoutDashboard, label: 'Home', match: (p) => p === ROUTES.admin.root },
  {
    to: ROUTES.admin.vehicles,
    icon: Car,
    label: 'Vehicles',
    match: (p) => p.startsWith(ROUTES.admin.vehicles),
  },
  {
    to: ROUTES.admin.buyRequests,
    icon: ShoppingBag,
    label: 'Requests',
    match: (p) => p.startsWith(ROUTES.admin.buyRequests) || p.startsWith(ROUTES.admin.sellRequests),
  },
  { to: ROUTES.admin.chat, icon: MessagesSquare, label: 'Chat', match: (p) => p.startsWith(ROUTES.admin.chat) },
  {
    to: ROUTES.admin.masterData,
    icon: MoreHorizontal,
    label: 'More',
    match: (p) =>
      [
        ROUTES.admin.masterData,
        ROUTES.admin.users,
        ROUTES.admin.banners,
        ROUTES.admin.testimonials,
        ROUTES.admin.faq,
        ROUTES.admin.seo,
        ROUTES.admin.contacts,
        ROUTES.admin.legal,
        ROUTES.admin.settings,
      ].some((x) => p.startsWith(x)),
  },
];

const employeeTabs: TabItem[] = [
  { to: ROUTES.admin.root, icon: LayoutDashboard, label: 'Dashboard', match: (p) => p === ROUTES.admin.root },
  {
    to: ROUTES.admin.vehicles,
    icon: Car,
    label: 'Vehicles',
    match: (p) => p.startsWith(ROUTES.admin.vehicles),
  },
  {
    to: ROUTES.account.overview,
    icon: LayoutDashboard,
    label: 'My Home',
    match: (p) => p === ROUTES.account.overview,
  },
  {
    to: ROUTES.account.profile,
    icon: UserCog,
    label: 'Profile',
    match: (p) => p.startsWith(ROUTES.account.profile),
  },
];

/** Mobile bottom navigation for the user, employee and admin dashboards. */
export function BottomTabBar() {
  const { pathname } = useLocation();
  const { isAdmin, canManageListings } = useAuth();
  const tabs = pathname.startsWith(ROUTES.account.root)
    ? userTabs
    : canManageListings && !isAdmin
      ? employeeTabs
      : adminTabs;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-around border-t bg-card py-2 md:hidden">
      {tabs.map((tab) => {
        const active = tab.match(pathname);
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={cn(
              'flex flex-col items-center gap-0.5 px-3 py-1 transition active:scale-95',
              active ? 'text-primary' : 'text-muted-foreground',
            )}
          >
            <tab.icon className="h-5 w-5" />
            <span className="text-[10px] font-medium">{tab.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

export default BottomTabBar;
