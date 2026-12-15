import React, { useState } from 'react';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Crown,
  Info,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  PREMIUM_PRICE_INR,
  formatINR,
  getEffectiveSubscription,
} from '../../utils/helpers';

export const SubscriptionPanel: React.FC = () => {
  const { activeBusiness, updateSubscriptionPlan } = useApp();
  const [payMethod, setPayMethod] = useState<'UPI' | 'Cash'>('UPI');
  const [feedback, setFeedback] = useState('');

  if (!activeBusiness) return null;
  const { profile } = activeBusiness;
  const sub = getEffectiveSubscription(profile);
  const isPremium = sub.plan === 'premium';

  const handleActivatePremium = () => {
    updateSubscriptionPlan(
      profile.id,
      'premium',
      payMethod,
      `Monthly Premium subscription (₹${PREMIUM_PRICE_INR}/mo) via ${payMethod}`
    );
    setFeedback(
      `Premium Plan (₹${PREMIUM_PRICE_INR}/month) is now active! Customer Management and Analytics & Reports are unlocked.`
    );
  };

  const handleSwitchFreemium = () => {
    updateSubscriptionPlan(
      profile.id,
      'freemium',
      'Free',
      'Switched to Freemium (₹0/month) plan'
    );
    setFeedback(
      'Switched to Freemium (₹0/month). Customer Management and Analytics & Reports are now locked behind Premium.'
    );
  };

  return (
    <div className="space-y-6">
      {/* Current Subscription Status Card */}
      <div
        className={`rounded-2xl border p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          isPremium
            ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-700 shadow-sm'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full ${
                isPremium
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-700 border border-slate-200'
              }`}
            >
              {isPremium ? <Crown size={13} /> : <ShieldCheck size={13} />}
              {isPremium ? 'Active Plan: Premium' : 'Active Plan: Freemium'}
            </span>
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                isPremium ? 'bg-emerald-400/25 text-emerald-100' : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              Monthly Billing
            </span>
          </div>

          <h2 className="text-2xl font-extrabold">
            {isPremium
              ? `DukaanPlus Premium — ₹${PREMIUM_PRICE_INR}/month`
              : 'DukaanPlus Freemium — ₹0/month'}
          </h2>
          <p className={`text-xs ${isPremium ? 'text-blue-100' : 'text-slate-500'}`}>
            Started: {sub.startedAt} • Next renewal: {sub.renewsAt} • Mode:{' '}
            {sub.paymentMethod || 'Free'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isPremium ? (
            <button
              type="button"
              onClick={handleSwitchFreemium}
              className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/30 text-xs font-semibold transition-colors cursor-pointer"
            >
              Switch to Freemium (Demo)
            </button>
          ) : (
            <button
              type="button"
              onClick={handleActivatePremium}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Sparkles size={16} /> Upgrade to Premium (₹{PREMIUM_PRICE_INR}/mo)
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 size={17} className="text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Honest Gateway Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900">
        <Info size={18} className="text-amber-600 shrink-0 mt-0.5" />
        <div>
          <strong>Manual &amp; Demo Plan Billing:</strong> Automated online payment gateways
          (Razorpay / Stripe) are not configured in this build. You can record a monthly{' '}
          <strong>UPI / Cash</strong> activation or switch between <strong>Freemium (₹0/mo)</strong>{' '}
          and <strong>Premium (₹299/mo)</strong> below to demonstrate Premium gating for Customers
          and Analytics.
        </div>
      </div>

      {/* Plan Comparison Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Freemium Plan Card */}
        <div
          className={`bg-white rounded-2xl border-2 p-6 flex flex-col justify-between transition-all ${
            !isPremium ? 'border-blue-500 shadow-sm' : 'border-slate-200'
          }`}
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Starter Tier
              </span>
              {!isPremium && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  Current Plan
                </span>
              )}
            </div>
            <h3 className="text-xl font-bold text-slate-900 mt-2">Freemium</h3>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-3xl font-extrabold text-slate-900">₹0</span>
              <span className="text-sm text-slate-500">/ month</span>
            </div>
            <p className="text-xs text-slate-600 mt-2">
              Essential digital operations for small shops starting online.
            </p>

            <ul className="mt-5 space-y-2.5 text-sm">
              {[
                'Category Dashboard (Grocery / Salon / Repair)',
                'Orders, Appointments & Repair Tracking',
                'Billing, Cash/UPI Records & PDF Invoices',
                'Public Storefront (/store/name) & QR Code',
                'WhatsApp Click-to-Chat Customer Updates',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2 text-slate-700">
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
              <li className="flex items-start gap-2 text-slate-400">
                <Lock size={16} className="text-slate-400 shrink-0 mt-0.5" />
                <span>Customer Management &amp; Visit History (Premium Only)</span>
              </li>
              <li className="flex items-start gap-2 text-slate-400">
                <Lock size={16} className="text-slate-400 shrink-0 mt-0.5" />
                <span>Analytics, Revenue Charts &amp; Top Reports (Premium Only)</span>
              </li>
            </ul>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            {!isPremium ? (
              <div className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-700 text-center text-sm font-semibold">
                Active on Freemium
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSwitchFreemium}
                className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
              >
                Downgrade to Freemium (₹0/mo)
              </button>
            )}
          </div>
        </div>

        {/* Premium Plan Card */}
        <div
          className={`bg-white rounded-2xl border-2 p-6 flex flex-col justify-between transition-all ${
            isPremium ? 'border-blue-600 shadow-md' : 'border-blue-200 shadow-sm'
          }`}
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-blue-600">
                <Crown size={13} /> Recommended Growth Plan
              </span>
              {isPremium ? (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Current Plan
                </span>
              ) : (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  Unlocks Customers &amp; Analytics
                </span>
              )}
            </div>
            <h3 className="text-xl font-bold text-slate-900 mt-2">Premium</h3>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-3xl font-extrabold text-blue-600">₹{PREMIUM_PRICE_INR}</span>
              <span className="text-sm text-slate-500">/ month</span>
            </div>
            <p className="text-xs text-slate-600 mt-2">
              Complete business intelligence, customer CRM, and revenue analytics.
            </p>

            <ul className="mt-5 space-y-2.5 text-sm">
              <li className="flex items-start gap-2 text-slate-700">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>Everything included in Freemium</span>
              </li>
              <li className="flex items-start gap-2 text-slate-900 font-medium">
                <Users size={16} className="text-blue-600 shrink-0 mt-0.5" />
                <span>Full Customer Management (USR-XXXX IDs, spending &amp; history)</span>
              </li>
              <li className="flex items-start gap-2 text-slate-900 font-medium">
                <BarChart3 size={16} className="text-blue-600 shrink-0 mt-0.5" />
                <span>Revenue Analytics &amp; Reports (Daily/Weekly/Monthly charts)</span>
              </li>
              <li className="flex items-start gap-2 text-slate-700">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>Top-Selling Products &amp; Services Performance</span>
              </li>
              <li className="flex items-start gap-2 text-slate-700">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>Customer &amp; Analytics Insights inside DukaanPlus AI</span>
              </li>
            </ul>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 space-y-3">
            {!isPremium && (
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-600">Activation Method:</span>
                <div className="flex gap-1.5">
                  {(['UPI', 'Cash'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPayMethod(m)}
                      className={`px-3 py-1 rounded-lg font-semibold border cursor-pointer ${
                        payMethod === m
                          ? 'bg-blue-50 text-blue-700 border-blue-300'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isPremium ? (
              <div className="w-full py-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-center text-sm font-semibold">
                Premium Active (₹{PREMIUM_PRICE_INR}/month)
              </div>
            ) : (
              <button
                type="button"
                onClick={handleActivatePremium}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Activate Premium — ₹{PREMIUM_PRICE_INR}/month
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Subscription Activity Log */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
          <Calendar size={16} className="text-blue-600" /> Subscription Billing History
        </h3>
        {!sub.history || sub.history.length === 0 ? (
          <p className="text-xs text-slate-500">
            Active on Freemium (₹0/month). Plan changes and monthly activations appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-semibold">Date</th>
                  <th className="py-2 pr-4 font-semibold">Plan</th>
                  <th className="py-2 pr-4 font-semibold">Method</th>
                  <th className="py-2 pr-4 font-semibold">Amount</th>
                  <th className="py-2 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sub.history.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-4 text-slate-600">{item.date}</td>
                    <td className="py-2.5 pr-4 font-semibold capitalize text-slate-900">
                      {item.plan}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600">{item.method}</td>
                    <td className="py-2.5 pr-4 font-bold text-slate-900">
                      {formatINR(item.amount)}/mo
                    </td>
                    <td className="py-2.5 text-slate-600">{item.note || 'Monthly cycle'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
