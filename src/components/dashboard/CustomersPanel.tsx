import React, { useState } from 'react';
import { MessageCircle, Plus, Search, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  buildWhatsAppLink,
  formatINR,
  getShareableStoreUrl,
  getTodayISO,
  isPremiumPlan,
} from '../../utils/helpers';
import { PremiumFeatureGate } from './PremiumFeatureGate';

interface CustomersPanelProps {
  onOpenSubscriptionTab?: () => void;
}

export const CustomersPanel: React.FC<CustomersPanelProps> = ({ onOpenSubscriptionTab }) => {
  const { activeBusiness, addCustomer, isFirestoreReady } = useApp();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  if (!activeBusiness) return null;
  const { profile, customers } = activeBusiness;

  if (!isPremiumPlan(profile)) {
    return (
      <PremiumFeatureGate
        featureType="customers"
        featureName="Customer Management & History"
        description="Access your full customer directory, persistent USR-XXXX customer IDs, visit counts, total spending, service/order history, and direct WhatsApp customer outreach on the DukaanPlus Premium plan."
        onOpenSubscriptionTab={onOpenSubscriptionTab}
      />
    );
  }

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search) ||
      (c.customerCode && c.customerCode.toLowerCase().includes(search.toLowerCase()))
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addCustomer(profile.id, {
      name,
      phone,
      email: email.trim() || undefined,
      address: address.trim() || undefined,
      totalSpent: 0,
      visitsCount: 0,
      lastVisit: getTodayISO(),
      historySummary: ['Added manually'],
    });
    setName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setShowAdd(false);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Users size={20} className="text-blue-600" /> Customer Management
          </h2>
          <p className="text-xs text-slate-500">
            View customer spending, last visit, and{' '}
            {profile.category === 'grocery'
              ? 'order history'
              : profile.category === 'salon'
              ? 'appointment history'
              : 'repair records'}
            .
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer self-start"
        >
          <Plus size={16} /> Add Customer
        </button>
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer by ID (USR-1001), name, or mobile..."
          className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm"
        />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((c) => (
          <div
            key={c.id}
            className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-900">{c.name}</h3>
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                    {c.customerCode}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Ph: {c.phone} {c.email ? `• ${c.email}` : ''}
                </p>
                {c.address && <p className="text-xs text-slate-500 mt-0.5">{c.address}</p>}
              </div>
              <div className="text-right">
                <p className="font-bold text-emerald-700 text-sm">{formatINR(c.totalSpent)}</p>
                <p className="text-[11px] text-slate-500">
                  {c.visitsCount} visits • Last: {c.lastVisit}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200/70">
              <p className="text-[11px] font-semibold text-slate-500 mb-1">Recent History:</p>
              <div className="flex flex-wrap gap-1.5">
                {c.historySummary.slice(0, 3).map((item, idx) => (
                  <span
                    key={idx}
                    className="text-[11px] px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-700"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-1 flex justify-end">
              <a
                href={buildWhatsAppLink(
                  c.phone,
                  `Hello ${c.name}, thank you for visiting ${profile.name}! Visit our online store anytime: ${getShareableStoreUrl(activeBusiness, isFirestoreReady)}`
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 text-xs font-semibold"
              >
                <MessageCircle size={13} /> Contact on WhatsApp
              </a>
            </div>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Add New Customer</h3>
            <form onSubmit={handleAdd} className="space-y-3">
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Customer Name *"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile Number *"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email (optional)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Address (optional)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
