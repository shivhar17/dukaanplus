import React, { useState } from 'react';
import { Bot, Crown, Info, Send, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  PREMIUM_PRICE_INR,
  formatINR,
  getTodayISO,
  getTomorrowISO,
  isPremiumPlan,
} from '../../utils/helpers';

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

interface DukaanPlusAIPanelProps {
  onOpenSubscriptionTab?: () => void;
}

export const DukaanPlusAIPanel: React.FC<DukaanPlusAIPanelProps> = ({
  onOpenSubscriptionTab,
}) => {
  const { activeBusiness } = useApp();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: 'Namaste! I am DukaanPlus AI. Ask me about your actual business data — today’s sales, low-stock items, popular services, tomorrow’s appointments, or pending repairs.',
    },
  ]);

  const geminiKey = import.meta.env.VITE_GEMINI_API_KEY;
  const hasExternalAI = Boolean(geminiKey && !String(geminiKey).includes('your-'));

  if (!activeBusiness) return null;
  const { profile, products, orders, appointments, repairs, payments, customers } = activeBusiness;
  const isPremium = isPremiumPlan(profile);

  const today = getTodayISO();
  const tomorrow = getTomorrowISO();

  const answerFromRealData = (query: string): string => {
    const q = query.toLowerCase();

    if (
      !isPremium &&
      (q.includes('customer') ||
        q.includes('client') ||
        q.includes('analytic') ||
        q.includes('report') ||
        q.includes('popular') ||
        q.includes('top') ||
        q.includes('best') ||
        q.includes('sale') ||
        q.includes('revenue') ||
        q.includes('earning'))
    ) {
      return `Customer & Revenue Analytics insights are exclusive to the DukaanPlus Premium plan (₹${PREMIUM_PRICE_INR}/month). Upgrade in "Subscription & Plan" to unlock customer spending analytics, top-selling reports, and 7-day revenue charts.`;
    }

    if (q.includes('sale') || q.includes('revenue') || q.includes('earning')) {
      const todayPaid = payments
        .filter((p) => p.date === today && p.status === 'Paid')
        .reduce((s, p) => s + p.amount, 0);
      const todayAll = payments
        .filter((p) => p.date === today)
        .reduce((s, p) => s + p.amount, 0);
      return `Today's collected revenue for ${profile.name} is ${formatINR(
        todayPaid
      )} (total billed today including pending: ${formatINR(todayAll)}).`;
    }

    if (q.includes('low') || q.includes('stock') || q.includes('inventory')) {
      if (profile.category !== 'grocery') {
        return `Low-stock tracking applies to Grocery Stores. You are currently viewing a ${profile.category} business.`;
      }
      const low = products.filter((p) => p.stock <= p.minStock);
      if (low.length === 0) {
        return `All ${products.length} products in ${profile.name} are currently above their minimum stock levels.`;
      }
      return `${low.length} products are running low:\n${low
        .map((p) => `• ${p.name}: ${p.stock} left (min ${p.minStock})`)
        .join('\n')}`;
    }

    if (q.includes('popular') || q.includes('top') || q.includes('best')) {
      if (profile.category === 'salon') {
        const counts = new Map<string, number>();
        appointments.forEach((a) => counts.set(a.serviceName, (counts.get(a.serviceName) || 0) + 1));
        const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
        return sorted.length > 0
          ? `Your most booked salon service is "${sorted[0][0]}" with ${sorted[0][1]} booking(s).`
          : 'No salon appointments recorded yet.';
      }
      if (profile.category === 'grocery') {
        const counts = new Map<string, number>();
        orders.forEach((o) =>
          o.items.forEach((i) => counts.set(i.name, (counts.get(i.name) || 0) + i.qty))
        );
        const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
        return sorted.length > 0
          ? `Your top-selling product is "${sorted[0][0]}" (${sorted[0][1]} units ordered).`
          : 'No grocery orders recorded yet.';
      }
      return `You currently have ${repairs.length} repair jobs logged across ${customers.length} customers.`;
    }

    if (q.includes('tomorrow') || q.includes('appointment') || q.includes('booking')) {
      if (profile.category !== 'salon') {
        return `Appointment scheduling is for Salon businesses. Currently you have ${
          profile.category === 'grocery' ? `${orders.length} grocery orders` : `${repairs.length} repair jobs`
        }.`;
      }
      const tmrw = appointments.filter(
        (a) => a.date === tomorrow && a.status !== 'Cancelled' && a.status !== 'No Show'
      );
      if (tmrw.length === 0) {
        return `You have 0 appointments scheduled for tomorrow (${tomorrow}).`;
      }
      return `You have ${tmrw.length} appointment(s) tomorrow (${tomorrow}):\n${tmrw
        .map((a) => `• ${a.timeSlot} — ${a.customerName} (${a.serviceName} with ${a.staffName})`)
        .join('\n')}`;
    }

    if (q.includes('repair') || q.includes('pending')) {
      if (profile.category === 'repair') {
        const pending = repairs.filter((r) =>
          ['Request Received', 'Inspection', 'Waiting for Parts', 'In Progress'].includes(r.status)
        );
        return pending.length > 0
          ? `There are ${pending.length} active/pending repairs:\n${pending
              .map((r) => `• ${r.repairId} (${r.deviceName}) — ${r.status}`)
              .join('\n')}`
          : 'There are 0 pending repairs right now!';
      }
      const pendingPay = payments.filter((p) => p.status === 'Pending');
      return `You have ${pendingPay.length} pending payment invoice(s) totalling ${formatINR(
        pendingPay.reduce((s, p) => s + p.amount, 0)
      )}.`;
    }

    if (!hasExternalAI) {
      return `External LLM AI is not configured (VITE_GEMINI_API_KEY is unset). To avoid inventing fake answers, DukaanPlus AI only answers verified store queries from your real records. Try asking about "sales today", "low stock", "popular service", "tomorrow appointments", or "pending repairs".`;
    }

    if (!isPremium) {
      return `Live Summary for ${profile.name} (Freemium Plan): ${payments.length} invoices recorded. Upgrade to Premium (₹${PREMIUM_PRICE_INR}/month) to unlock Customer Insights & Revenue Analytics.`;
    }

    return `Live Summary for ${profile.name}: ${customers.length} customers, ${payments.length} invoices (${formatINR(
      payments.filter((p) => p.status === 'Paid').reduce((s, p) => s + p.amount, 0)
    )} collected).`;
  };

  const handleAsk = (text: string) => {
    if (!text.trim()) return;
    const reply = answerFromRealData(text);
    setMessages((prev) => [...prev, { role: 'user', text }, { role: 'assistant', text: reply }]);
    setInput('');
  };

  const quickPrompts =
    profile.category === 'grocery'
      ? ['What were my sales today?', 'Which products are running low?', 'Which product is most popular?']
      : profile.category === 'salon'
      ? [
          'What were my sales today?',
          'How many appointments do I have tomorrow?',
          'Which service is most popular?',
        ]
      : ['How many repairs are pending?', 'What were my sales today?', 'Check pending payments'];

  return (
    <div className="space-y-4">
        {/* Setup status banner */}
      {!isPremium && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-blue-900">
          <div className="flex items-start gap-2.5">
            <Crown size={17} className="text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>Freemium Plan Active:</strong> Operational queries (low stock, appointments,
              repairs) work on Freemium. Customer &amp; revenue analytics insights unlock on{' '}
              <strong>Premium (₹{PREMIUM_PRICE_INR}/month)</strong>.
            </div>
          </div>
          {onOpenSubscriptionTab && (
            <button
              type="button"
              onClick={onOpenSubscriptionTab}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shrink-0 cursor-pointer"
            >
              Upgrade ₹{PREMIUM_PRICE_INR}/mo
            </button>
          )}
        </div>
      )}

      {!hasExternalAI && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900">
          <Info size={18} className="text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Data-Grounded Local Assistant Active:</strong> External generative AI API is not
            configured (<code>VITE_GEMINI_API_KEY</code> is blank). DukaanPlus AI computes answers
            directly from your real live store records and never invents fake numbers.
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col h-[520px]">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <Bot size={20} />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">DukaanPlus AI</h3>
              <p className="text-[11px] text-slate-500">
                Connected to live data for {profile.name}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
            <Sparkles size={12} /> Verified Data Only
          </span>
        </div>

        {/* Chat Log */}
        <div className="flex-1 p-5 overflow-y-auto space-y-3 bg-white">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm whitespace-pre-line ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-sm'
                    : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
        </div>

        {/* Quick Prompts + Input */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-3">
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleAsk(q)}
                className="px-3 py-1.5 rounded-full bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 text-xs font-medium transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk(input);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about sales, stock, appointments, or pending repairs..."
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send size={15} /> Ask
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
