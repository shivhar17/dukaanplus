import React from 'react';
import { BarChart3, CheckCircle2, Crown, Lock, Sparkles, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PREMIUM_PRICE_INR } from '../../utils/helpers';

interface PremiumFeatureGateProps {
  featureName: string;
  description: string;
  featureType: 'customers' | 'analytics';
  onOpenSubscriptionTab?: () => void;
}

export const PremiumFeatureGate: React.FC<PremiumFeatureGateProps> = ({
  featureName,
  description,
  featureType,
  onOpenSubscriptionTab,
}) => {
  const { activeBusiness, updateSubscriptionPlan } = useApp();

  if (!activeBusiness) return null;
  const { profile } = activeBusiness;

  const FeatureIcon = featureType === 'customers' ? Users : BarChart3;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-sm">
      <div className="max-w-2xl mx-auto text-center space-y-5">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
          <Crown size={14} className="text-amber-600" />
          Premium Feature • ₹{PREMIUM_PRICE_INR}/month
        </div>

        <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center mx-auto relative">
          <FeatureIcon size={26} />
          <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-sm">
            <Lock size={12} />
          </span>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-slate-900">{featureName} is a Premium Feature</h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">{description}</p>
        </div>

        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 text-left space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Current Plan: Freemium (₹0/month)
              </p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">
                Upgrade {profile.name} to DukaanPlus Premium
              </p>
            </div>
            <span className="text-xl font-extrabold text-blue-600">
              ₹{PREMIUM_PRICE_INR}
              <span className="text-xs font-medium text-slate-500">/month</span>
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
            <div className="flex items-start gap-2">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
              <span>Full Customer Directory &amp; Persistent USR-XXXX IDs</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
              <span>Daily, Weekly &amp; Total Revenue Analytics Charts</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
              <span>Customer Visit History, Total Spend &amp; WhatsApp Outreach</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
              <span>Top-Selling Items &amp; Customer Insights in DukaanPlus AI</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() =>
              updateSubscriptionPlan(
                profile.id,
                'premium',
                'UPI',
                `Activated Premium (₹${PREMIUM_PRICE_INR}/month) for presentation / UPI`
              )
            }
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Sparkles size={16} /> Upgrade to Premium (₹{PREMIUM_PRICE_INR}/mo)
          </button>

          {onOpenSubscriptionTab && (
            <button
              type="button"
              onClick={onOpenSubscriptionTab}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-sm font-semibold transition-colors cursor-pointer"
            >
              Compare Plans &amp; Billing
            </button>
          )}
        </div>

        <p className="text-[11px] text-slate-500">
          Note: Automated online payment gateway is not connected. Clicking Upgrade activates the
          monthly Premium plan using manual UPI / Demo Mode for evaluation.
        </p>
      </div>
    </div>
  );
};
