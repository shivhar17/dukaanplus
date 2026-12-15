import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Coffee,
  Crown,
  Lock,
  Scissors,
  Shirt,
  ShoppingBasket,
  Store,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { useApp } from '../context/AppContext';
import type { BusinessCategory, SubscriptionPlan } from '../types';
import { PREMIUM_PRICE_INR } from '../utils/helpers';

const ACTIVE_CATEGORIES: {
  id: BusinessCategory;
  title: string;
  description: string;
  icon: React.FC<{ size?: number }>;
  badgeColor: string;
  iconBg: string;
  highlights: string[];
}[] = [
  {
    id: 'grocery',
    title: 'Grocery Stores',
    description: 'Manage products, inventory, orders, customers, and daily sales.',
    icon: ShoppingBasket,
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconBg: 'bg-emerald-100 text-emerald-700',
    highlights: ['Product & stock alerts', 'Auto inventory update', 'Online order storefront'],
  },
  {
    id: 'salon',
    title: 'Salons & Beauty Parlours',
    description: 'Manage appointments, services, staff, customers, and payments.',
    icon: Scissors,
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    iconBg: 'bg-blue-100 text-blue-700',
    highlights: ['Online slot booking', 'Overlap prevention', 'Smart queue delay alerts'],
  },
  {
    id: 'repair',
    title: 'Repair Shops',
    description: 'Manage repair requests, service status, customers, job records, and payments.',
    icon: Wrench,
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    iconBg: 'bg-indigo-100 text-indigo-700',
    highlights: ['Unique Repair IDs', '7-stage status tracker', 'Public tracking page'],
  },
];

const COMING_SOON_CATEGORIES = [
  { name: 'Restaurants', icon: UtensilsCrossed, note: 'Table orders & kitchen tickets' },
  { name: 'Clothing Stores', icon: Shirt, note: 'Sizes, variants & seasonal stock' },
  { name: 'Coaching Classes', icon: BookOpen, note: 'Batches, attendance & fees' },
  { name: 'Cafes', icon: Coffee, note: 'Quick counter billing & menu' },
  { name: 'Other Local Businesses', icon: Store, note: 'Custom workflows coming soon' },
];

export const BusinessSelectionPage: React.FC = () => {
  const { currentUser, registerBusiness } = useApp();
  const navigate = useNavigate();

  const [selectedCategory, setSelectedCategory] = useState<BusinessCategory | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Pune');
  const [openingHours, setOpeningHours] = useState('9:00 AM - 9:00 PM');
  const [upiId, setUpiId] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>('freemium');

  const handleCreateBusiness = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategory) return;
    registerBusiness({
      name,
      category: selectedCategory,
      description:
        description ||
        `Welcome to ${name}. Explore our catalog and book or order easily online via DukaanPlus.`,
      phone,
      email,
      address,
      city,
      openingHours,
      upiId,
      plan: selectedPlan,
    });
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 px-6 h-16 flex items-center justify-between">
        <Link to="/">
          <Logo />
        </Link>
        <Link
          to="/auth"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft size={16} /> Back to Login
        </Link>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {!selectedCategory ? (
          <>
            <div className="text-center max-w-2xl mx-auto">
              <span className="inline-block text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                Step 1 of 2 — Business Category
              </span>
              <h1 className="text-3xl font-bold text-slate-900 mt-3">
                Select Your Business Category
              </h1>
              <p className="text-sm text-slate-600 mt-2">
                Choose from our three currently supported categories to unlock a tailored dashboard
                and public storefront.
              </p>
            </div>

            {/* Active Supported Categories */}
            <div className="grid md:grid-cols-3 gap-6">
              {ACTIVE_CATEGORIES.map((cat) => (
                <div
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className="bg-white rounded-2xl border-2 border-slate-200 hover:border-blue-500 p-6 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className={`w-12 h-12 rounded-xl ${cat.iconBg} flex items-center justify-center`}>
                        <cat.icon size={24} />
                      </div>
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${cat.badgeColor}`}>
                        Active &amp; Ready
                      </span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900">{cat.title}</h2>
                    <p className="text-sm text-slate-600 mt-2">{cat.description}</p>
                    <ul className="mt-4 space-y-1.5">
                      {cat.highlights.map((h) => (
                        <li key={h} className="text-xs text-slate-600 flex items-center gap-1.5">
                          <CheckCircle2 size={14} className="text-emerald-600 shrink-0" /> {h}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-sm font-semibold text-blue-600 group-hover:translate-x-0.5 transition-transform">
                    Select {cat.title} <ArrowRight size={16} />
                  </div>
                </div>
              ))}
            </div>

            {/* More Businesses Coming Soon */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">More Businesses Coming Soon</h2>
                  <p className="text-sm text-slate-500 mt-1">
                    These categories are planned for future updates and cannot be registered yet.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 self-start">
                  <Clock size={14} /> Disabled Until Launch
                </span>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {COMING_SOON_CATEGORIES.map((item) => (
                  <div
                    key={item.name}
                    aria-disabled="true"
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 opacity-75 cursor-not-allowed select-none flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-9 h-9 rounded-lg bg-slate-200/80 text-slate-500 flex items-center justify-center">
                          <item.icon size={18} />
                        </div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          <Lock size={10} /> Coming Soon
                        </span>
                      </div>
                      <h3 className="font-bold text-sm text-slate-700">{item.name}</h3>
                      <p className="text-xs text-slate-500 mt-1">{item.note}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          /* Step 2: Business Profile Setup */
          <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
            <button
              type="button"
              onClick={() => setSelectedCategory(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-600 mb-4 cursor-pointer"
            >
              <ArrowLeft size={14} /> Change Category
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                {selectedCategory === 'grocery' && <ShoppingBasket size={22} />}
                {selectedCategory === 'salon' && <Scissors size={22} />}
                {selectedCategory === 'repair' && <Wrench size={22} />}
              </div>
              <div>
                <span className="text-xs font-bold uppercase text-blue-600">
                  Step 2 of 2 — Business Setup
                </span>
                <h1 className="text-2xl font-bold text-slate-900">
                  Set Up Your{' '}
                  {selectedCategory === 'grocery'
                    ? 'Grocery Store'
                    : selectedCategory === 'salon'
                    ? 'Salon & Beauty Parlour'
                    : 'Repair Shop'}
                </h1>
              </div>
            </div>

            <form onSubmit={handleCreateBusiness} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Business / Shop Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={
                      selectedCategory === 'grocery'
                        ? 'e.g. Patel Kirana Store'
                        : selectedCategory === 'salon'
                        ? 'e.g. Royal Look Salon'
                        : 'e.g. Metro Mobile Repair'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    WhatsApp / Mobile Number *
                  </label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Shop Address *
                  </label>
                  <input
                    required
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Shop No, Street, Landmark"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                  <input
                    required
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Pune"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Opening Hours
                  </label>
                  <input
                    type="text"
                    value={openingHours}
                    onChange={(e) => setOpeningHours(e.target.value)}
                    placeholder="9:00 AM - 9:00 PM"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    UPI ID (Optional, for invoices)
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. myshop@okicici"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Short Business Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Briefly describe what your shop offers to customers..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Choose Monthly Plan
                </label>
                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedPlan('freemium')}
                    className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                      selectedPlan === 'freemium'
                        ? 'border-blue-600 bg-blue-50/40'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900">Freemium</span>
                      <span className="text-xs font-extrabold text-slate-700">₹0/mo</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">
                      Core shop dashboard, orders/bookings/repairs, storefront &amp; QR code.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPlan('premium')}
                    className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                      selectedPlan === 'premium'
                        ? 'border-blue-600 bg-blue-50/40'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900 inline-flex items-center gap-1">
                        <Crown size={13} className="text-amber-600" /> Premium
                      </span>
                      <span className="text-xs font-extrabold text-blue-600">
                        ₹{PREMIUM_PRICE_INR}/mo
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">
                      Includes full Customer Management &amp; Revenue Analytics Reports.
                    </p>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Create Business &amp; Open Dashboard
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};
