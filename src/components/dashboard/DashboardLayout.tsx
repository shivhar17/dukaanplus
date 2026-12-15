import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  Calendar,
  CreditCard,
  Crown,
  ExternalLink,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Package,
  Palette,
  RefreshCw,
  Scissors,
  ShoppingBag,
  ShoppingBasket,
  Sparkles,
  Truck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { Logo } from '../Logo';
import { useApp } from '../../context/AppContext';
import type { BusinessCategory } from '../../types';
import {
  PREMIUM_PRICE_INR,
  getShareableStorePath,
  isPremiumPlan,
} from '../../utils/helpers';

export interface NavTab {
  id: string;
  label: string;
  icon: React.FC<{ size?: number }>;
  premiumOnly?: boolean;
}

interface DashboardLayoutProps {
  activeTab: string;
  onTabChange: (tabId: string) => void;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  activeTab,
  onTabChange,
  children,
}) => {
  const { activeBusiness, logout, loginDemo, resetDemoData, isFirestoreReady, cloudSyncError } =
    useApp();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!activeBusiness) return null;

  const { profile } = activeBusiness;
  const isPremium = isPremiumPlan(profile);

  const categoryTabs: Record<BusinessCategory, NavTab[]> = {
    grocery: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'products', label: 'Products & Stock', icon: Package },
      { id: 'orders', label: 'Orders', icon: ShoppingBag },
      { id: 'suppliers', label: 'Categories & Suppliers', icon: Truck },
    ],
    salon: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'appointments', label: 'Appointments & Queue', icon: Calendar },
      { id: 'services', label: 'Services', icon: Sparkles },
      { id: 'staff', label: 'Staff & Hours', icon: Scissors },
    ],
    repair: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'repairs', label: 'Repair Jobs', icon: Wrench },
      { id: 'repair-services', label: 'Repair Services', icon: Package },
    ],
  };

  const sharedTabs: NavTab[] = [
    { id: 'customers', label: 'Customers', icon: Users, premiumOnly: true },
    { id: 'payments', label: 'Billing & Payments', icon: CreditCard },
    { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3, premiumOnly: true },
    { id: 'storefront', label: 'Storefront & QR', icon: Palette },
    { id: 'subscription', label: 'Subscription & Plan', icon: Crown },
    { id: 'ai', label: 'DukaanPlus AI', icon: Bot },
  ];

  const allTabs = [...categoryTabs[profile.category], ...sharedTabs];

  const categoryBadge =
    profile.category === 'grocery'
      ? { label: 'Grocery Store', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: ShoppingBasket }
      : profile.category === 'salon'
      ? { label: 'Salon & Parlour', cls: 'bg-blue-50 text-blue-700 border-blue-200', icon: Scissors }
      : { label: 'Repair Shop', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200', icon: Wrench };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
        <Link to="/" className="flex items-center">
          <Logo size="sm" />
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg"
        >
          <X size={18} />
        </button>
      </div>

      <div className="p-4 border-b border-slate-100">
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
          <p className="font-bold text-sm text-slate-900 truncate">{profile.name}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${categoryBadge.cls}`}
            >
              <categoryBadge.icon size={11} /> {categoryBadge.label}
            </span>
            <button
              type="button"
              onClick={() => {
                onTabChange('subscription');
                setMobileOpen(false);
              }}
              className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border cursor-pointer ${
                isPremium
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-slate-200/70 text-slate-700 border-slate-300 hover:bg-blue-50 hover:text-blue-700'
              }`}
            >
              <Crown size={10} />
              {isPremium ? `Premium ₹${PREMIUM_PRICE_INR}/mo` : 'Freemium ₹0/mo'}
            </button>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {allTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                onTabChange(tab.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-blue-50 text-blue-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <tab.icon size={18} />
                <span className="truncate">{tab.label}</span>
              </span>
              {tab.premiumOnly && (
                <span
                  className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
                    isPremium
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {!isPremium && <Lock size={9} />}
                  PRO
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Quick Demo Switcher for Presentations */}
      <div className="p-3 border-t border-slate-200 space-y-2">
        <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Demo Switcher
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {(['grocery', 'salon', 'repair'] as BusinessCategory[]).map((cat) => (
            <button
              key={cat}
              onClick={() => {
                loginDemo(cat);
                onTabChange('overview');
              }}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold capitalize border transition-colors cursor-pointer ${
                profile.category === cat
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 pt-1">
          <button
            onClick={resetDemoData}
            title="Reset sample data"
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer"
          >
            <RefreshCw size={13} /> Reset Demo
          </button>
          <button
            onClick={handleLogout}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-medium text-red-600 hover:bg-red-50 border border-red-200 cursor-pointer"
          >
            <LogOut size={13} /> Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-white border-r border-slate-200 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full shadow-xl z-10">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu size={20} />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              {allTabs.find((t) => t.id === activeTab)?.label || 'Dashboard'}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onTabChange('subscription')}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                isPremium
                  ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                  : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
              }`}
            >
              <Crown size={14} className="text-amber-600" />
              {isPremium ? `Premium (₹${PREMIUM_PRICE_INR}/mo)` : `Upgrade • ₹${PREMIUM_PRICE_INR}/mo`}
            </button>
            <Link
              to={getShareableStorePath(activeBusiness, isFirestoreReady)}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs sm:text-sm font-semibold transition-colors"
            >
              <ExternalLink size={15} /> View Public Store
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {cloudSyncError && (
            <div className="mb-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
              <strong>Cloud Firestore Notice:</strong> Firestore Database is not enabled or accessible
              yet ({cloudSyncError}). Open Firebase Console → <strong>Firestore Database → Create
              database (Test mode)</strong> for clean short URLs and live cross-device sync. Meanwhile,
              your <strong>View Public Store</strong>, <strong>Copy Share Link</strong>, and{' '}
              <strong>QR Code</strong> include an automatic mobile fallback link.
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
};
