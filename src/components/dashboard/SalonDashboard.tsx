import React, { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Clock,
  Edit2,
  Lock,
  MessageCircle,
  Plus,
  Scissors,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { AppointmentStatus, SalonService } from '../../types';
import {
  buildWhatsAppLink,
  formatINR,
  getShareableStoreUrl,
  getTodayISO,
  isPremiumPlan,
  makeSvgIllustration,
} from '../../utils/helpers';

interface SalonDashboardProps {
  activeTab: string;
  onNavigateTab: (tab: string) => void;
}

const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  'Pending',
  'Confirmed',
  'Checked In',
  'In Progress',
  'Completed',
  'Cancelled',
  'No Show',
];

export const SalonDashboard: React.FC<SalonDashboardProps> = ({ activeTab, onNavigateTab }) => {
  const {
    activeBusiness,
    isFirestoreReady,
    addSalonService,
    updateSalonService,
    deleteSalonService,
    addStaff,
    toggleStaffAvailability,
    updateSalonWorkingHours,
    createAppointment,
    updateAppointmentStatus,
  } = useApp();

  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingError, setBookingError] = useState('');

  // New Booking Form
  const [bCustName, setBCustName] = useState('');
  const [bCustPhone, setBCustPhone] = useState('');
  const [bServiceId, setBServiceId] = useState('');
  const [bStaffId, setBStaffId] = useState('');
  const [bDate, setBDate] = useState(getTodayISO());
  const [bTime, setBTime] = useState('11:00');

  // Delay Queue Modal
  const [delayAptId, setDelayAptId] = useState<string | null>(null);
  const [delayMins, setDelayMins] = useState('15');
  const [delayNote, setDelayNote] = useState('Running slightly behind due to previous session.');

  // Service Form Modal
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [editingService, setEditingService] = useState<SalonService | null>(null);
  const [sName, setSName] = useState('');
  const [sPrice, setSPrice] = useState('');
  const [sDuration, setSDuration] = useState('45');
  const [sDesc, setSDesc] = useState('');
  const [sImg, setSImg] = useState('');

  // Staff Form
  const [stName, setStName] = useState('');
  const [stRole, setStRole] = useState('Hair Stylist');
  const [stPhone, setStPhone] = useState('');
  const [stHours, setStHours] = useState('10:00 - 19:00');

  // Working Hours Form
  const [whStart, setWhStart] = useState(activeBusiness?.salonWorkingHours.start || '10:00');
  const [whEnd, setWhEnd] = useState(activeBusiness?.salonWorkingHours.end || '20:00');
  const [holidayInput, setHolidayInput] = useState('');

  if (!activeBusiness) return null;
  const { profile, salonServices, staff, appointments, customers, salonWorkingHours } = activeBusiness;

  const today = getTodayISO();
  const todaysApts = appointments.filter((a) => a.date === today);
  const todaysRevenue = todaysApts
    .filter((a) => a.status === 'Completed' || a.paymentStatus === 'Paid')
    .reduce((sum, a) => sum + a.servicePrice, 0);
  const availableStaffCount = staff.filter((s) => s.available).length;

  const handleBookAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError('');
    const serviceId = bServiceId || salonServices[0]?.id;
    if (!serviceId) {
      setBookingError('Please add at least one salon service first.');
      return;
    }
    const res = createAppointment(profile.id, {
      customerName: bCustName,
      customerPhone: bCustPhone,
      serviceId,
      staffId: bStaffId || undefined,
      date: bDate,
      timeSlot: bTime,
    });
    if (!res.ok) {
      setBookingError(res.error || 'Could not create appointment.');
      return;
    }
    setBCustName('');
    setBCustPhone('');
    setShowBookingModal(false);
  };

  const openAddService = () => {
    setEditingService(null);
    setSName('');
    setSPrice('');
    setSDuration('45');
    setSDesc('');
    setSImg('');
    setShowServiceModal(true);
  };

  const openEditService = (srv: SalonService) => {
    setEditingService(srv);
    setSName(srv.name);
    setSPrice(String(srv.price));
    setSDuration(String(srv.durationMinutes));
    setSDesc(srv.description);
    setSImg(srv.image);
    setShowServiceModal(true);
  };

  const handleSaveService = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: sName,
      price: Number(sPrice) || 0,
      durationMinutes: Number(sDuration) || 30,
      description: sDesc,
      image: sImg.trim() || makeSvgIllustration(sName.slice(0, 14), '#dbeafe', '💇‍♀️'),
    };
    if (editingService) {
      updateSalonService(profile.id, { ...payload, id: editingService.id });
    } else {
      addSalonService(profile.id, payload);
    }
    setShowServiceModal(false);
  };

  const dateFilteredApts = appointments
    .filter((a) => !selectedDate || a.date === selectedDate)
    .sort((a, b) => a.timeSlot.localeCompare(b.timeSlot));

  return (
    <div className="space-y-6">
      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Today&apos;s Appointments</span>
                <Calendar size={18} className="text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{todaysApts.length}</p>
              <p className="text-xs text-slate-500 mt-1">
                {todaysApts.filter((a) => a.status === 'In Progress' || a.status === 'Checked In').length}{' '}
                currently in salon
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Total Customers</span>
                {isPremiumPlan(profile) ? (
                  <Users size={18} className="text-indigo-600" />
                ) : (
                  <Lock size={16} className="text-amber-600" />
                )}
              </div>
              {isPremiumPlan(profile) ? (
                <>
                  <p className="text-2xl font-bold text-slate-900 mt-2">{customers.length}</p>
                  <p className="text-xs text-slate-500 mt-1">Registered salon clients</p>
                </>
              ) : (
                <>
                  <p className="text-sm font-bold text-amber-700 mt-2.5">Premium Only</p>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('subscription')}
                    className="text-xs text-blue-600 font-semibold hover:underline mt-1 cursor-pointer"
                  >
                    Unlock in ₹299/mo plan →
                  </button>
                </>
              )}
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Today&apos;s Revenue</span>
                <TrendingUp size={18} className="text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{formatINR(todaysRevenue)}</p>
              <p className="text-xs text-emerald-600 mt-1">From paid sessions</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Available Staff</span>
                <Scissors size={18} className="text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {availableStaffCount} / {staff.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Hours: {salonWorkingHours.start} – {salonWorkingHours.end}
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-900">Today&apos;s Queue &amp; Bookings</h3>
                <button
                  onClick={() => onNavigateTab('appointments')}
                  className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  Open Calendar →
                </button>
              </div>
              <div className="space-y-3">
                {todaysApts.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    No appointments scheduled for today yet.
                  </p>
                ) : (
                  todaysApts.map((a) => (
                    <div
                      key={a.id}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-sm text-slate-900">
                          {a.timeSlot} — {a.customerName} ({a.serviceName})
                        </p>
                        <p className="text-xs text-slate-500">
                          Stylist: {a.staffName} • {a.durationMinutes} mins • {formatINR(a.servicePrice)}
                        </p>
                        {a.delayMinutes ? (
                          <p className="text-xs text-amber-700 font-medium mt-1">
                            ⏳ Delayed by {a.delayMinutes} mins: {a.delayNote}
                          </p>
                        ) : null}
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-100 text-blue-700">
                        {a.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h3 className="font-bold text-slate-900">Quick Salon Actions</h3>
              <button
                onClick={() => {
                  setBookingError('');
                  setShowBookingModal(true);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus size={16} /> Book Appointment
              </button>
              <button
                onClick={openAddService}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles size={16} /> Add New Service
              </button>
              <a
                href={buildWhatsAppLink(
                  '',
                  `Book your next salon appointment at ${profile.name} online! View services & available slots: ${getShareableStoreUrl(activeBusiness, isFirestoreReady)}`
                )}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 px-4 rounded-xl bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 text-sm font-semibold flex items-center justify-center gap-2"
              >
                <MessageCircle size={16} /> Share Booking Link
              </a>
            </div>
          </div>
        </>
      )}

      {/* APPOINTMENTS & SMART QUEUE TAB */}
      {activeTab === 'appointments' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Appointment Calendar &amp; Smart Queue
              </h2>
              <p className="text-xs text-slate-500">
                Prevents overlapping staff bookings automatically &amp; lets you send delay alerts.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <button
                onClick={() => setSelectedDate('')}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                All Dates
              </button>
              <button
                onClick={() => {
                  setBookingError('');
                  setShowBookingModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus size={16} /> New Booking
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {dateFilteredApts.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500 bg-slate-50 rounded-xl">
                No appointments found for the selected date.
              </div>
            ) : (
              dateFilteredApts.map((a) => (
                <div
                  key={a.id}
                  className="p-4 rounded-xl border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-blue-700 text-sm">{a.bookingCode}</span>
                      {a.customerCode && (
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                          {a.customerCode}
                        </span>
                      )}
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {a.date} • {a.timeSlot} ({a.durationMinutes} min)
                      </span>
                      {a.delayMinutes ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          <Clock size={12} /> +{a.delayMinutes}m Delay
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {a.customerName} ({a.customerPhone}) — {a.serviceName}
                    </p>
                    <p className="text-xs text-slate-500">
                      Staff: {a.staffName} • Price: {formatINR(a.servicePrice)} • Payment:{' '}
                      {a.paymentStatus}
                    </p>
                    {a.delayNote && (
                      <p className="text-xs text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg inline-block mt-1">
                        Queue Note: {a.delayNote}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={a.status}
                      onChange={(e) =>
                        updateAppointmentStatus(
                          profile.id,
                          a.id,
                          e.target.value as AppointmentStatus
                        )
                      }
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                    >
                      {APPOINTMENT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={() => {
                        setDelayAptId(a.id);
                        setDelayMins(String(a.delayMinutes || 15));
                        setDelayNote(
                          a.delayNote || 'Running slightly behind due to previous appointment.'
                        );
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold cursor-pointer"
                    >
                      <Clock size={13} /> Queue Delay
                    </button>

                    <a
                      href={buildWhatsAppLink(
                        a.customerPhone,
                        a.delayMinutes
                          ? `Hello ${a.customerName}, update from ${profile.name} for your appointment ${a.bookingCode} (${a.date} at ${a.timeSlot}): Your slot is delayed by ${a.delayMinutes} mins. ${a.delayNote || ''}`
                          : `Hello ${a.customerName}, your appointment ${a.bookingCode} for ${a.serviceName} with ${a.staffName} on ${a.date} at ${a.timeSlot} is ${a.status}. See you at ${profile.name}!`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 text-xs font-semibold"
                    >
                      <MessageCircle size={13} /> WhatsApp
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SERVICES TAB */}
      {activeTab === 'services' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Salon Services</h2>
              <p className="text-xs text-slate-500">Shown on your public appointment storefront.</p>
            </div>
            <button
              onClick={openAddService}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus size={16} /> Add Service
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {salonServices.map((srv) => (
              <div
                key={srv.id}
                className="rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between bg-white"
              >
                <div>
                  <img src={srv.image} alt={srv.name} className="w-full h-36 object-cover bg-slate-100" />
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-slate-900 text-sm">{srv.name}</h3>
                      <span className="font-bold text-blue-600 text-sm">{formatINR(srv.price)}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{srv.durationMinutes} mins</p>
                    <p className="text-xs text-slate-600 mt-2">{srv.description}</p>
                  </div>
                </div>
                <div className="px-4 pb-4 flex justify-end gap-2">
                  <button
                    onClick={() => openEditService(srv)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-600 cursor-pointer"
                  >
                    <Edit2 size={15} />
                  </button>
                  <button
                    onClick={() => deleteSalonService(profile.id, srv.id)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STAFF & WORKING HOURS TAB */}
      {activeTab === 'staff' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Staff Management</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!stName.trim()) return;
                addStaff(profile.id, {
                  name: stName,
                  role: stRole,
                  phone: stPhone,
                  available: true,
                  workingHours: stHours,
                  offDays: [],
                });
                setStName('');
                setStPhone('');
              }}
              className="grid grid-cols-2 gap-2.5"
            >
              <input
                required
                type="text"
                value={stName}
                onChange={(e) => setStName(e.target.value)}
                placeholder="Staff Name"
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                required
                type="text"
                value={stRole}
                onChange={(e) => setStRole(e.target.value)}
                placeholder="Role e.g. Stylist"
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="tel"
                value={stPhone}
                onChange={(e) => setStPhone(e.target.value)}
                placeholder="Mobile"
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="text"
                value={stHours}
                onChange={(e) => setStHours(e.target.value)}
                placeholder="10:00 - 19:00"
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <button
                type="submit"
                className="col-span-2 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
              >
                Add Staff Member
              </button>
            </form>

            <div className="space-y-2.5">
              {staff.map((m) => (
                <div
                  key={m.id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between"
                >
                  <div>
                    <p className="font-semibold text-sm text-slate-900">{m.name}</p>
                    <p className="text-xs text-slate-500">
                      {m.role} • {m.workingHours}
                    </p>
                  </div>
                  <button
                    onClick={() => toggleStaffAvailability(profile.id, m.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      m.available
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {m.available ? 'Available' : 'Unavailable'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Salon Working Hours &amp; Holidays</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Opening Time</label>
                <input
                  type="time"
                  value={whStart}
                  onChange={(e) => setWhStart(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Closing Time</label>
                <input
                  type="time"
                  value={whEnd}
                  onChange={(e) => setWhEnd(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>
            <button
              onClick={() =>
                updateSalonWorkingHours(profile.id, {
                  start: whStart,
                  end: whEnd,
                  holidays: salonWorkingHours.holidays,
                })
              }
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
            >
              Save Working Hours
            </button>

            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <label className="block text-xs font-semibold text-slate-700">
                Mark Holiday Date (blocks online bookings)
              </label>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={holidayInput}
                  onChange={(e) => setHolidayInput(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!holidayInput || salonWorkingHours.holidays.includes(holidayInput)) return;
                    updateSalonWorkingHours(profile.id, {
                      ...salonWorkingHours,
                      holidays: [...salonWorkingHours.holidays, holidayInput],
                    });
                    setHolidayInput('');
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Add Holiday
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {salonWorkingHours.holidays.map((h) => (
                  <span
                    key={h}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-xs font-medium"
                  >
                    {h}
                    <button
                      onClick={() =>
                        updateSalonWorkingHours(profile.id, {
                          ...salonWorkingHours,
                          holidays: salonWorkingHours.holidays.filter((x) => x !== h),
                        })
                      }
                      className="hover:text-red-900 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NEW APPOINTMENT MODAL */}
      {showBookingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Book Salon Appointment</h3>
            {bookingError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{bookingError}</span>
              </div>
            )}
            <form onSubmit={handleBookAppointment} className="space-y-3">
              <input
                required
                type="text"
                value={bCustName}
                onChange={(e) => setBCustName(e.target.value)}
                placeholder="Customer Name"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                required
                type="tel"
                value={bCustPhone}
                onChange={(e) => setBCustPhone(e.target.value)}
                placeholder="Mobile Number"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <select
                value={bServiceId || salonServices[0]?.id || ''}
                onChange={(e) => setBServiceId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {salonServices.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.durationMinutes}m — {formatINR(s.price)})
                  </option>
                ))}
              </select>
              <select
                value={bStaffId}
                onChange={(e) => setBStaffId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="">Any Available Staff</option>
                {staff.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.available ? 'Available' : 'Unavailable'})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  type="date"
                  value={bDate}
                  onChange={(e) => setBDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  required
                  type="time"
                  value={bTime}
                  onChange={(e) => setBTime(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBookingModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SMART QUEUE DELAY MODAL */}
      {delayAptId && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Smart Queue Delay Notification</h3>
            <p className="text-xs text-slate-500">
              Update delay minutes so customers see live wait time and receive a WhatsApp update.
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Delay (Minutes)
                </label>
                <input
                  type="number"
                  min={0}
                  value={delayMins}
                  onChange={(e) => setDelayMins(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Message to Customer
                </label>
                <textarea
                  rows={2}
                  value={delayNote}
                  onChange={(e) => setDelayNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDelayAptId(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const target = appointments.find((a) => a.id === delayAptId);
                  if (target) {
                    updateAppointmentStatus(
                      profile.id,
                      target.id,
                      target.status,
                      Number(delayMins) || 0,
                      delayNote
                    );
                  }
                  setDelayAptId(null);
                }}
                className="px-4 py-2 rounded-xl bg-amber-600 text-white text-sm font-semibold cursor-pointer"
              >
                Save Delay Alert
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT SERVICE MODAL */}
      {showServiceModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              {editingService ? 'Edit Salon Service' : 'Add Salon Service'}
            </h3>
            <form onSubmit={handleSaveService} className="space-y-3">
              <input
                required
                type="text"
                value={sName}
                onChange={(e) => setSName(e.target.value)}
                placeholder="Service Name"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  type="number"
                  value={sPrice}
                  onChange={(e) => setSPrice(e.target.value)}
                  placeholder="Price (₹)"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  required
                  type="number"
                  value={sDuration}
                  onChange={(e) => setSDuration(e.target.value)}
                  placeholder="Duration (mins)"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <textarea
                rows={2}
                value={sDesc}
                onChange={(e) => setSDesc(e.target.value)}
                placeholder="Service description"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="text"
                value={sImg}
                onChange={(e) => setSImg(e.target.value)}
                placeholder="Image URL (optional)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowServiceModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
                >
                  Save Service
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
