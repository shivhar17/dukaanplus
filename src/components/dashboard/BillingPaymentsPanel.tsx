import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Info,
  Plus,
  Smartphone,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { PaymentMethod } from '../../types';
import { downloadInvoicePDF, formatINR, getTodayISO } from '../../utils/helpers';

export const BillingPaymentsPanel: React.FC = () => {
  const { activeBusiness, markPaymentPaid, addPaymentRecord } = useApp();
  const [filter, setFilter] = useState<'All' | 'Paid' | 'Pending'>('All');
  const [showAdd, setShowAdd] = useState(false);

  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('UPI');

  if (!activeBusiness) return null;
  const { profile, payments } = activeBusiness;

  const totalPaid = payments
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + p.amount, 0);
  const totalPending = payments
    .filter((p) => p.status === 'Pending')
    .reduce((sum, p) => sum + p.amount, 0);

  const filtered = payments.filter((p) => filter === 'All' || p.status === filter);

  const handleCreateRecord = (e: React.FormEvent) => {
    e.preventDefault();
    addPaymentRecord(profile.id, {
      referenceId: `MANUAL-${Math.floor(100 + Math.random() * 900)}`,
      customerName: custName,
      customerPhone: custPhone,
      description: desc,
      amount: Number(amount) || 0,
      method,
      status: method === 'Pending' ? 'Pending' : 'Paid',
      date: getTodayISO(),
    });
    setCustName('');
    setCustPhone('');
    setDesc('');
    setAmount('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Collected Payments</p>
          <p className="text-2xl font-bold text-emerald-700 mt-2">{formatINR(totalPaid)}</p>
          <p className="text-xs text-slate-500 mt-1">Cash &amp; UPI recorded</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Pending Dues</p>
          <p className="text-2xl font-bold text-amber-600 mt-2">{formatINR(totalPending)}</p>
          <p className="text-xs text-slate-500 mt-1">
            {payments.filter((p) => p.status === 'Pending').length} pending invoices
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Smartphone size={14} className="text-blue-600" /> UPI ID Configured
          </p>
          <p className="text-sm font-bold text-slate-900 mt-2 font-mono">
            {profile.upiId || 'Not set (Add in Storefront settings)'}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Printed on PDF invoices</p>
        </div>
      </div>

      {/* Honest Gateway Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-blue-900">
        <Info size={18} className="text-blue-600 shrink-0 mt-0.5" />
        <div>
          <strong>Payment Recording Mode:</strong> Cash and UPI payments are recorded manually upon
          verification. Automated online checkout requires configuring a verified payment gateway
          (such as Razorpay or PayU).
        </div>
      </div>

      {/* Transactions & Invoices */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CreditCard size={18} className="text-blue-600" />
            <h3 className="text-lg font-bold text-slate-900">Transactions &amp; PDF Invoices</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['All', 'Paid', 'Pending'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  filter === tab
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
            <button
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus size={14} /> Record Payment
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sm text-slate-900">
                    {p.invoiceNumber}
                  </span>
                  <span className="text-xs text-slate-500">Ref: {p.referenceId}</span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      p.status === 'Paid'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {p.status === 'Paid' ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                    {p.status}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-800 mt-1">{p.description}</p>
                <p className="text-xs text-slate-500">
                  {p.customerName} ({p.customerPhone}) • {p.date} • Method: {p.method}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-slate-900 mr-2">{formatINR(p.amount)}</span>
                {p.status !== 'Paid' && (
                  <>
                    <button
                      onClick={() => markPaymentPaid(profile.id, p.id, 'Cash')}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      Mark Cash Paid
                    </button>
                    <button
                      onClick={() => markPaymentPaid(profile.id, p.id, 'UPI')}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-700 border border-emerald-200 cursor-pointer"
                    >
                      Mark UPI Paid
                    </button>
                  </>
                )}
                <button
                  onClick={() => downloadInvoicePDF(profile, p)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold cursor-pointer"
                >
                  <Download size={13} /> PDF Invoice
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Record Payment / Invoice</h3>
            <form onSubmit={handleCreateRecord} className="space-y-3">
              <input
                required
                type="text"
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
                placeholder="Customer Name *"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                required
                type="tel"
                value={custPhone}
                onChange={(e) => setCustPhone(e.target.value)}
                placeholder="Mobile Number *"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                required
                type="text"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Description *"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Amount (₹) *"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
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
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
