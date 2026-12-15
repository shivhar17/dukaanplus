import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { RepairStatus } from '../../types';
import {
  buildWhatsAppLink,
  formatINR,
  getShareableStoreUrl,
  getTodayISO,
  getTomorrowISO,
} from '../../utils/helpers';

interface RepairDashboardProps {
  activeTab: string;
  onNavigateTab: (tab: string) => void;
}

const REPAIR_STATUSES: RepairStatus[] = [
  'Request Received',
  'Inspection',
  'Waiting for Parts',
  'In Progress',
  'Ready for Pickup',
  'Delivered',
  'Cancelled',
];

export const RepairDashboard: React.FC<RepairDashboardProps> = ({ activeTab, onNavigateTab }) => {
  const { activeBusiness, isFirestoreReady, createRepairJob, updateRepairStatus, addRepairService, deleteRepairService } =
    useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showRepairModal, setShowRepairModal] = useState(false);

  // Repair Form
  const [rCustName, setRCustName] = useState('');
  const [rCustPhone, setRCustPhone] = useState('');
  const [rDevice, setRDevice] = useState('');
  const [rProblem, setRProblem] = useState('');
  const [rEstimate, setREstimate] = useState('');
  const [rTech, setRTech] = useState('Suresh Pawar');
  const [rExpected, setRExpected] = useState(getTomorrowISO());

  // Repair Service Form
  const [srvName, setSrvName] = useState('');
  const [srvPrice, setSrvPrice] = useState('');
  const [srvTime, setSrvTime] = useState('');
  const [srvDesc, setSrvDesc] = useState('');

  if (!activeBusiness) return null;
  const { profile, repairs, repairServices, payments } = activeBusiness;

  const today = getTodayISO();
  const todaysRequests = repairs.filter((r) => r.dateReceived === today).length;
  const pendingRepairs = repairs.filter((r) =>
    ['Request Received', 'Inspection', 'Waiting for Parts'].includes(r.status)
  ).length;
  const inProgressRepairs = repairs.filter((r) => r.status === 'In Progress').length;
  const completedRepairs = repairs.filter((r) =>
    ['Ready for Pickup', 'Delivered'].includes(r.status)
  ).length;
  const todaysRevenue = payments
    .filter((p) => p.status === 'Paid' && p.date === today)
    .reduce((sum, p) => sum + p.amount, 0);

  const handleCreateRepair = (e: React.FormEvent) => {
    e.preventDefault();
    createRepairJob(profile.id, {
      customerName: rCustName,
      customerPhone: rCustPhone,
      deviceName: rDevice,
      problemDescription: rProblem,
      estimatedCost: Number(rEstimate) || 0,
      technicianName: rTech,
      dateReceived: today,
      expectedDeliveryDate: rExpected,
      paymentMethod: 'Pending',
      paymentStatus: 'Pending',
    });
    setRCustName('');
    setRCustPhone('');
    setRDevice('');
    setRProblem('');
    setREstimate('');
    setShowRepairModal(false);
  };

  const filteredRepairs = repairs.filter((r) => {
    const q = search.toLowerCase();
    const matchesQ =
      r.repairId.toLowerCase().includes(q) ||
      r.customerName.toLowerCase().includes(q) ||
      r.customerPhone.includes(q) ||
      r.deviceName.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'All' || r.status === statusFilter;
    return matchesQ && matchesStatus;
  });

  const storeUrl = getShareableStoreUrl(activeBusiness, isFirestoreReady);

  return (
    <div className="space-y-6">
      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Today&apos;s Requests</span>
                <Wrench size={17} className="text-indigo-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{todaysRequests}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Pending Repairs</span>
                <Clock size={17} className="text-amber-500" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{pendingRepairs}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>In Progress</span>
                <Wrench size={17} className="text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{inProgressRepairs}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Completed / Ready</span>
                <CheckCircle2 size={17} className="text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{completedRepairs}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Today&apos;s Revenue</span>
                <TrendingUp size={17} className="text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{formatINR(todaysRevenue)}</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-900">Recent Repair Jobs</h3>
                <button
                  onClick={() => onNavigateTab('repairs')}
                  className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  Manage All →
                </button>
              </div>
              <div className="space-y-3">
                {repairs.slice(0, 4).map((r) => (
                  <div
                    key={r.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-sm text-slate-900">
                        <span className="text-indigo-700 font-mono">{r.repairId}</span> — {r.deviceName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {r.customerName} ({r.customerPhone}) • Tech: {r.technicianName}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-sm text-slate-900">
                        {formatINR(r.finalCost ?? r.estimatedCost)}
                      </span>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-700">
                        {r.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h3 className="font-bold text-slate-900">Quick Repair Actions</h3>
              <button
                onClick={() => setShowRepairModal(true)}
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus size={16} /> New Repair Request
              </button>
              <a
                href={buildWhatsAppLink(
                  '',
                  `Need device repair? Submit a request or track your live repair status at ${profile.name}: ${storeUrl}`
                )}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 px-4 rounded-xl bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 text-sm font-semibold flex items-center justify-center gap-2"
              >
                <MessageCircle size={16} /> Share Tracking Link
              </a>
            </div>
          </div>
        </>
      )}

      {/* REPAIR JOBS TAB */}
      {activeTab === 'repairs' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Repair Requests &amp; Job Records</h2>
              <p className="text-xs text-slate-500">
                Every job gets a unique Repair ID (REP-XXXX) that customers can track on your storefront.
              </p>
            </div>
            <button
              onClick={() => setShowRepairModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer self-start"
            >
              <Plus size={16} /> Log Repair Job
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Repair ID, customer, mobile, or device..."
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="All">All Statuses</option>
              {REPAIR_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {filteredRepairs.map((r) => (
              <div
                key={r.id}
                className="p-4 rounded-xl border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-lg text-sm">
                      {r.repairId}
                    </span>
                    {r.customerCode && (
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                        {r.customerCode}
                      </span>
                    )}
                    <span className="font-bold text-slate-900">{r.deviceName}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {r.paymentStatus}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">
                    {r.customerName} ({r.customerPhone}) • Issue: {r.problemDescription}
                  </p>
                  <p className="text-xs text-slate-500">
                    Technician: {r.technicianName} • Received: {r.dateReceived} • Expected Delivery:{' '}
                    {r.expectedDeliveryDate}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="text-right mr-1">
                    <p className="text-xs text-slate-500">Estimate</p>
                    <p className="font-bold text-slate-900">
                      {formatINR(r.finalCost ?? r.estimatedCost)}
                    </p>
                  </div>

                  <select
                    value={r.status}
                    onChange={(e) =>
                      updateRepairStatus(profile.id, r.id, e.target.value as RepairStatus)
                    }
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                  >
                    {REPAIR_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <a
                    href={buildWhatsAppLink(
                      r.customerPhone,
                      `Hello ${r.customerName}, update for your ${r.deviceName} (${r.repairId}) at ${profile.name}: Status is now "${r.status}". Track anytime at ${storeUrl}`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 text-xs font-semibold"
                  >
                    <MessageCircle size={14} /> WhatsApp
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* REPAIR SERVICES TAB */}
      {activeTab === 'repair-services' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Add Repair Service</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!srvName.trim()) return;
                addRepairService(profile.id, {
                  name: srvName,
                  estimatedPrice: srvPrice || '₹500+',
                  estimatedTime: srvTime || 'Same Day',
                  description: srvDesc,
                });
                setSrvName('');
                setSrvPrice('');
                setSrvTime('');
                setSrvDesc('');
              }}
              className="space-y-3"
            >
              <input
                required
                type="text"
                value={srvName}
                onChange={(e) => setSrvName(e.target.value)}
                placeholder="Service Name e.g. Laptop Keyboard Replacement"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  type="text"
                  value={srvPrice}
                  onChange={(e) => setSrvPrice(e.target.value)}
                  placeholder="Price e.g. ₹999 - ₹1,800"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  required
                  type="text"
                  value={srvTime}
                  onChange={(e) => setSrvTime(e.target.value)}
                  placeholder="Time e.g. 2 Hours"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <textarea
                rows={2}
                value={srvDesc}
                onChange={(e) => setSrvDesc(e.target.value)}
                placeholder="Description"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
              >
                Add Service
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="text-lg font-bold text-slate-900">Listed Repair Services</h3>
            {repairServices.map((s) => (
              <div
                key={s.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 flex items-start justify-between gap-3"
              >
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{s.name}</h4>
                  <p className="text-xs text-indigo-700 font-semibold mt-0.5">
                    {s.estimatedPrice} • {s.estimatedTime}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">{s.description}</p>
                </div>
                <button
                  onClick={() => deleteRepairService(profile.id, s.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CREATE REPAIR JOB MODAL */}
      {showRepairModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Log New Repair Request</h3>
            <form onSubmit={handleCreateRepair} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  type="text"
                  value={rCustName}
                  onChange={(e) => setRCustName(e.target.value)}
                  placeholder="Customer Name *"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  required
                  type="tel"
                  value={rCustPhone}
                  onChange={(e) => setRCustPhone(e.target.value)}
                  placeholder="Mobile Number *"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <input
                required
                type="text"
                value={rDevice}
                onChange={(e) => setRDevice(e.target.value)}
                placeholder="Device / Product Name (e.g. Samsung M34) *"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <textarea
                required
                rows={2}
                value={rProblem}
                onChange={(e) => setRProblem(e.target.value)}
                placeholder="Problem Description *"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Cost Estimate (₹)
                  </label>
                  <input
                    required
                    type="number"
                    value={rEstimate}
                    onChange={(e) => setREstimate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Technician
                  </label>
                  <input
                    required
                    type="text"
                    value={rTech}
                    onChange={(e) => setRTech(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Expected Delivery
                  </label>
                  <input
                    required
                    type="date"
                    value={rExpected}
                    onChange={(e) => setRExpected(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRepairModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
                >
                  Create Repair ID
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
