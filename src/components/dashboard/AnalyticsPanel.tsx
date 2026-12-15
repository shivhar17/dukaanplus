import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatINR, getDaysAgoISO, getTodayISO, isPremiumPlan } from '../../utils/helpers';
import { PremiumFeatureGate } from './PremiumFeatureGate';

interface AnalyticsPanelProps {
  onOpenSubscriptionTab?: () => void;
}

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({ onOpenSubscriptionTab }) => {
  const { activeBusiness } = useApp();

  if (!activeBusiness) return null;
  const { profile, payments, orders, products, appointments, repairs } = activeBusiness;

  if (!isPremiumPlan(profile)) {
    return (
      <PremiumFeatureGate
        featureType="analytics"
        featureName="Analytics & Revenue Reports"
        description="Unlock daily, weekly, and total revenue tracking, 7-day Paid vs Pending collection charts, and top-selling product or service breakdowns on the DukaanPlus Premium plan."
        onOpenSubscriptionTab={onOpenSubscriptionTab}
      />
    );
  }

  const today = getTodayISO();
  const last7Days = Array.from({ length: 7 }, (_, i) => getDaysAgoISO(6 - i));

  const dailyRevenue = payments
    .filter((p) => p.status === 'Paid' && p.date === today)
    .reduce((s, p) => s + p.amount, 0);

  const dailyTotalBilled = payments
    .filter((p) => p.date === today)
    .reduce((s, p) => s + p.amount, 0);

  const weeklyRevenue = payments
    .filter((p) => p.status === 'Paid' && last7Days.includes(p.date))
    .reduce((s, p) => s + p.amount, 0);

  const monthlyRevenue = payments
    .filter((p) => p.status === 'Paid')
    .reduce((s, p) => s + p.amount, 0);

  const pendingPayments = payments
    .filter((p) => p.status === 'Pending')
    .reduce((s, p) => s + p.amount, 0);

  const completedCount = payments.filter((p) => p.status === 'Paid').length;

  const totalRequests =
    profile.category === 'grocery'
      ? orders.length
      : profile.category === 'salon'
      ? appointments.length
      : repairs.length;

  // Chart data from actual payments grouped by last 7 days
  const chartData = last7Days.map((d) => {
    const paid = payments
      .filter((p) => p.date === d && p.status === 'Paid')
      .reduce((sum, p) => sum + p.amount, 0);
    const pending = payments
      .filter((p) => p.date === d && p.status === 'Pending')
      .reduce((sum, p) => sum + p.amount, 0);
    return {
      day: d.slice(5), // MM-DD
      paid,
      pending,
    };
  });

  // Top-selling items / services tailored per category
  const topItems: { name: string; count: number; revenue: number }[] = [];
  if (profile.category === 'grocery') {
    const map = new Map<string, { count: number; revenue: number }>();
    orders.forEach((o) => {
      o.items.forEach((it) => {
        const curr = map.get(it.name) || { count: 0, revenue: 0 };
        map.set(it.name, { count: curr.count + it.qty, revenue: curr.revenue + it.qty * it.price });
      });
    });
    map.forEach((v, k) => topItems.push({ name: k, ...v }));
  } else if (profile.category === 'salon') {
    const map = new Map<string, { count: number; revenue: number }>();
    appointments.forEach((a) => {
      const curr = map.get(a.serviceName) || { count: 0, revenue: 0 };
      map.set(a.serviceName, { count: curr.count + 1, revenue: curr.revenue + a.servicePrice });
    });
    map.forEach((v, k) => topItems.push({ name: k, ...v }));
  } else {
    const map = new Map<string, { count: number; revenue: number }>();
    repairs.forEach((r) => {
      const curr = map.get(r.deviceName) || { count: 0, revenue: 0 };
      map.set(r.deviceName, {
        count: curr.count + 1,
        revenue: curr.revenue + (r.finalCost ?? r.estimatedCost),
      });
    });
    map.forEach((v, k) => topItems.push({ name: k, ...v }));
  }
  topItems.sort((a, b) => b.revenue - a.revenue);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500">Today&apos;s Paid / Billed</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{formatINR(dailyRevenue)}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Total billed: {formatINR(dailyTotalBilled)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500">Weekly Revenue</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{formatINR(weeklyRevenue)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500">Total Revenue</p>
          <p className="text-xl font-bold text-emerald-700 mt-1">{formatINR(monthlyRevenue)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500">
            {profile.category === 'grocery'
              ? 'Total Orders'
              : profile.category === 'salon'
              ? 'Total Bookings'
              : 'Repair Requests'}
          </p>
          <p className="text-xl font-bold text-slate-900 mt-1">{totalRequests}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500">Completed Txns</p>
          <p className="text-xl font-bold text-blue-700 mt-1">{completedCount}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500">Pending Dues</p>
          <p className="text-xl font-bold text-amber-600 mt-1">{formatINR(pendingPayments)}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 size={18} className="text-blue-600" />
            <h3 className="font-bold text-slate-900">7-Day Revenue Performance</h3>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  formatter={(val: number, name: string) => [
                    `₹${val.toLocaleString('en-IN')}`,
                    name === 'paid' ? 'Paid Revenue' : 'Pending Collection',
                  ]}
                />
                <Bar dataKey="paid" stackId="a" fill="#2563eb" radius={[0, 0, 0, 0]} />
                <Bar dataKey="pending" stackId="a" fill="#f59e0b" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h3 className="font-bold text-slate-900">
            {profile.category === 'grocery'
              ? 'Top-Selling Products'
              : profile.category === 'salon'
              ? 'Most Popular Services'
              : 'Top Repaired Devices'}
          </h3>
          {topItems.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No transactions recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {topItems.slice(0, 5).map((item) => (
                <div
                  key={item.name}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between"
                >
                  <div>
                    <p className="font-semibold text-xs sm:text-sm text-slate-900">{item.name}</p>
                    <p className="text-[11px] text-slate-500">{item.count} units / bookings</p>
                  </div>
                  <span className="font-bold text-sm text-blue-700">{formatINR(item.revenue)}</span>
                </div>
              ))}
            </div>
          )}

          {profile.category === 'grocery' && (
            <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
              Total Active Catalog SKUs: <strong>{products.length}</strong>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
