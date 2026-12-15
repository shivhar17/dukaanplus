import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Search,
  ShoppingCart,
  Sparkles,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { useApp } from '../context/AppContext';
import type { GroceryOrder, RepairJob, SalonAppointment } from '../types';
import {
  buildWhatsAppLink,
  decodeStoreSnapshot,
  formatINR,
  getAppointmentTimeRemaining,
  getTodayISO,
  getTomorrowISO,
} from '../utils/helpers';

const TIME_SLOTS = [
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
  '17:00',
  '17:30',
  '18:00',
  '18:30',
  '19:00',
];

const AppointmentLiveCard: React.FC<{ apt: SalonAppointment }> = ({ apt }) => {
  const timing = getAppointmentTimeRemaining(apt.date, apt.timeSlot, apt.delayMinutes || 0);

  return (
    <div className="p-4 rounded-xl bg-white border border-slate-200 text-left space-y-3 shadow-sm">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-mono font-bold text-sm text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-lg">
            {apt.bookingCode}
          </span>
          {apt.customerCode && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700">
              <UserCheck size={11} /> {apt.customerCode}
            </span>
          )}
        </div>
        <span
          className={`text-xs font-bold px-2.5 py-1 rounded-full ${
            apt.status === 'Completed'
              ? 'bg-emerald-100 text-emerald-700'
              : apt.status === 'Cancelled' || apt.status === 'No Show'
              ? 'bg-red-100 text-red-700'
              : 'bg-blue-600 text-white'
          }`}
        >
          {apt.status}
        </span>
      </div>

      <div>
        <h4 className="font-bold text-slate-900 text-sm">{apt.serviceName}</h4>
        <p className="text-xs text-slate-600 mt-0.5">
          Customer: <strong>{apt.customerName}</strong> • Stylist: <strong>{apt.staffName}</strong>
        </p>
        <p className="text-xs text-slate-500 mt-0.5">
          Date: {apt.date} • Scheduled: <strong>{apt.timeSlot}</strong> ({apt.durationMinutes} mins) •{' '}
          {formatINR(apt.servicePrice)}
        </p>
      </div>

      {/* Live Time Remaining */}
      {apt.status !== 'Completed' && apt.status !== 'Cancelled' && apt.status !== 'No Show' && (
        <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200 flex items-center gap-2.5">
          <Clock size={16} className="text-blue-600 shrink-0" />
          <div className="text-xs">
            <p className="font-bold text-blue-900">{timing.label}</p>
            <p className="text-blue-700">
              {timing.isDelayed
                ? `Updated Estimated Time: ${timing.estimatedTime} (includes +${apt.delayMinutes}m delay)`
                : `Estimated Start Time: ${apt.timeSlot}`}
            </p>
          </div>
        </div>
      )}

      {/* Delay Details */}
      {apt.delayMinutes && apt.delayMinutes > 0 ? (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
          <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
            <AlertTriangle size={14} className="text-amber-600 shrink-0" />
            Queue Delay Notice: +{apt.delayMinutes} Minutes
          </p>
          <p className="text-xs text-amber-800">
            Original Slot: {apt.timeSlot} → Adjusted Start: <strong>{timing.estimatedTime}</strong>
          </p>
          {apt.delayNote && <p className="text-xs text-amber-900">Reason: {apt.delayNote}</p>}
        </div>
      ) : null}
    </div>
  );
};

export const PublicStorefrontPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const {
    getBusinessBySlug,
    fetchBusinessBySlug,
    subscribeToBusiness,
    hydrateSharedBusiness,
    isFirebaseLive,
    createGroceryOrder,
    checkSlotConflict,
    createAppointment,
    lookupAppointment,
    createRepairJob,
    lookupRepairStatus,
  } = useApp();

  const snapshotToken = searchParams.get('s');
  const snapshotBiz = useMemo(
    () => (snapshotToken ? decodeStoreSnapshot(snapshotToken) : null),
    [snapshotToken]
  );

  const localBusiness = slug ? getBusinessBySlug(slug) : undefined;
  const business = localBusiness || (snapshotBiz?.profile.slug === slug ? snapshotBiz : undefined);

  const [loadingRemote, setLoadingRemote] = useState(false);
  const fetchedSlugRef = useRef<string | null>(null);
  const hydratedTokenRef = useRef<string | null>(null);
  const confirmedCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (snapshotBiz && snapshotToken && hydratedTokenRef.current !== snapshotToken) {
      hydratedTokenRef.current = snapshotToken;
      hydrateSharedBusiness(snapshotBiz);
    }
  }, [snapshotBiz, snapshotToken, hydrateSharedBusiness]);

  useEffect(() => {
    if (!business && slug && isFirebaseLive && fetchedSlugRef.current !== slug) {
      fetchedSlugRef.current = slug;
      setLoadingRemote(true);
      fetchBusinessBySlug(slug).finally(() => setLoadingRemote(false));
    }
  }, [business, slug, isFirebaseLive, fetchBusinessBySlug]);

  useEffect(() => {
    if (!isFirebaseLive || !business?.profile.id) return;
    return subscribeToBusiness(business.profile.id);
  }, [isFirebaseLive, business?.profile.id, subscribeToBusiness]);

  // Live 30s ticker so appointment time-remaining countdown stays fresh
  const [, setNowTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setNowTick((t) => t + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  // Grocery Storefront State
  const [cart, setCart] = useState<Record<string, number>>({});
  const [gSearch, setGSearch] = useState('');
  const [gCat, setGCat] = useState('All');
  const [gName, setGName] = useState('');
  const [gPhone, setGPhone] = useState('');
  const [gAddress, setGAddress] = useState('');
  const [gFulfillment, setGFulfillment] = useState<'Pickup' | 'Delivery'>('Delivery');
  const [gPaymentMethod, setGPaymentMethod] = useState<'Cash' | 'UPI'>('Cash');
  const [placedOrder, setPlacedOrder] = useState<GroceryOrder | null>(null);

  // Salon Storefront State
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [aptDate, setAptDate] = useState(getTodayISO());
  const [aptTime, setAptTime] = useState('');
  const [sCustName, setSCustName] = useState('');
  const [sCustPhone, setSCustPhone] = useState('');
  const [aptError, setAptError] = useState('');
  const [confirmedAptCode, setConfirmedAptCode] = useState<string | null>(null);
  const [confirmedAptFallback, setConfirmedAptFallback] = useState<SalonAppointment | null>(null);
  const [aptTrackCode, setAptTrackCode] = useState(() => {
    try {
      const saved = slug ? localStorage.getItem(`dukaanplus_last_apt_${slug}`) : null;
      return saved ? JSON.parse(saved).code || '' : '';
    } catch {
      return '';
    }
  });
  const [aptTrackPhone, setAptTrackPhone] = useState(() => {
    try {
      const saved = slug ? localStorage.getItem(`dukaanplus_last_apt_${slug}`) : null;
      return saved ? JSON.parse(saved).phone || '' : '';
    } catch {
      return '';
    }
  });
  const [trackedAptKey, setTrackedAptKey] = useState<{ code: string; phone: string } | null>(() => {
    try {
      const saved = slug ? localStorage.getItem(`dukaanplus_last_apt_${slug}`) : null;
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [aptNotFound, setAptNotFound] = useState(false);

  // Repair Storefront State
  const [rName, setRName] = useState('');
  const [rPhone, setRPhone] = useState('');
  const [rDevice, setRDevice] = useState('');
  const [rProblem, setRProblem] = useState('');
  const [submittedRepair, setSubmittedRepair] = useState<RepairJob | null>(null);
  const [trackId, setTrackId] = useState('');
  const [trackPhone, setTrackPhone] = useState('');
  const [trackedJob, setTrackedJob] = useState<RepairJob | null | undefined>(undefined);

  const selectedService = useMemo(() => {
    if (!business) return undefined;
    return (
      business.salonServices.find((s) => s.id === selectedServiceId) || business.salonServices[0]
    );
  }, [business, selectedServiceId]);

  if (loadingRemote) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <Logo />
        <p className="text-sm text-slate-600 mt-4">Loading storefront...</p>
      </div>
    );
  }

  if (!business) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <Logo />
        <h1 className="text-2xl font-bold text-slate-900 mt-6">Storefront Not Found</h1>
        <p className="text-sm text-slate-600 mt-2 max-w-md">
          We couldn&apos;t find a business at <code className="font-mono">/store/{slug}</code>.
        </p>
        {!isFirebaseLive && (
          <p className="text-xs text-slate-500 mt-2 max-w-md">
            Note: Custom storefronts created in Local Demo Mode are saved in the browser where they
            were created. Use the <strong>Copy Share Link</strong> or <strong>QR Code</strong> from
            Storefront Customizer to open custom stores on another browser/phone, or try our
            pre-loaded storefronts below:
          </p>
        )}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link
            to="/store/sharma-kirana"
            className="px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100"
          >
            Sharma Kirana (Grocery)
          </Link>
          <Link
            to="/store/glow-and-grace"
            className="px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold hover:bg-blue-100"
          >
            Glow &amp; Grace (Salon)
          </Link>
          <Link
            to="/store/quickfix-care"
            className="px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold hover:bg-indigo-100"
          >
            QuickFix (Repair)
          </Link>
        </div>
        <Link
          to="/"
          className="mt-6 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
        >
          Back to DukaanPlus
        </Link>
      </div>
    );
  }

  const {
    profile,
    products = [],
    groceryCategories = [],
    salonServices = [],
    staff = [],
    repairServices = [],
    appointments = [],
  } = business;
  const sf = profile.storefront;

  if (!sf.published) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <Logo />
        <h1 className="text-2xl font-bold text-slate-900 mt-6">{profile.name}</h1>
        <p className="text-sm text-slate-600 mt-2">
          This storefront is currently in draft mode. Please check back soon.
        </p>
      </div>
    );
  }

  // Grocery helpers
  const cartItems = Object.entries(cart)
    .map(([prodId, qty]) => {
      const product = products.find((p) => p.id === prodId);
      return product && qty > 0 ? { product, qty } : null;
    })
    .filter(Boolean) as { product: (typeof products)[0]; qty: number }[];
  const cartTotal = cartItems.reduce((sum, item) => sum + item.product.sellingPrice * item.qty, 0);

  const handleGroceryCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) return;
    const order = createGroceryOrder(profile.id, {
      customerName: gName,
      customerPhone: gPhone,
      customerAddress: gFulfillment === 'Delivery' ? gAddress : undefined,
      fulfillment: gFulfillment,
      items: cartItems.map((c) => ({
        productId: c.product.id,
        name: c.product.name,
        qty: c.qty,
        price: c.product.sellingPrice,
      })),
      totalAmount: cartTotal,
      paymentMethod: gPaymentMethod,
      paymentStatus: 'Pending',
    });
    setPlacedOrder(order);
    setCart({});
    setGName('');
    setGPhone('');
    setGAddress('');
  };

  const confirmedApt = confirmedAptCode
    ? appointments.find((a) => a.bookingCode === confirmedAptCode) ||
      confirmedAptFallback
    : null;

  const trackedApt = trackedAptKey
    ? lookupAppointment(profile.id, trackedAptKey.code, trackedAptKey.phone) ||
      (confirmedAptFallback && confirmedAptFallback.bookingCode === trackedAptKey.code
        ? confirmedAptFallback
        : null)
    : null;

  // Salon booking handler
  const handleSalonBook = (e: React.FormEvent) => {
    e.preventDefault();
    setAptError('');
    if (!selectedService) {
      setAptError('Please select a service.');
      return;
    }
    if (!aptTime) {
      setAptError('Please select an available time slot.');
      return;
    }
    const res = createAppointment(profile.id, {
      customerName: sCustName,
      customerPhone: sCustPhone,
      serviceId: selectedService.id,
      staffId: selectedStaffId || undefined,
      date: aptDate,
      timeSlot: aptTime,
    });
    if (!res.ok) {
      setAptError(res.error || 'Slot unavailable.');
      return;
    }
    if (res.appointment) {
      setConfirmedAptFallback(res.appointment);
      setConfirmedAptCode(res.appointment.bookingCode);
      setAptTrackCode(res.appointment.bookingCode);
      setAptTrackPhone(res.appointment.customerPhone);
      const trackPair = {
        code: res.appointment.bookingCode,
        phone: res.appointment.customerPhone,
      };
      setTrackedAptKey(trackPair);
      setAptNotFound(false);
      try {
        if (slug) {
          localStorage.setItem(`dukaanplus_last_apt_${slug}`, JSON.stringify(trackPair));
        }
      } catch {
        // ignore
      }
      setTimeout(() => {
        confirmedCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    }
    setSCustName('');
    setSCustPhone('');
    setAptTime('');
  };

  // Repair request handler
  const handleRepairSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const job = createRepairJob(profile.id, {
      customerName: rName,
      customerPhone: rPhone,
      deviceName: rDevice,
      problemDescription: rProblem,
      estimatedCost: 0,
      technicianName: 'Assigning Soon',
      dateReceived: getTodayISO(),
      expectedDeliveryDate: getTomorrowISO(),
      paymentMethod: 'Pending',
      paymentStatus: 'Pending',
    });
    setSubmittedRepair(job);
    setTrackId(job.repairId);
    setTrackPhone(job.customerPhone);
    setRName('');
    setRPhone('');
    setRDevice('');
    setRProblem('');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Promo Banner */}
      {sf.showPromoBanner && sf.promoBanner && (
        <div
          className="text-white text-xs sm:text-sm font-semibold py-2.5 px-4 text-center"
          style={{ backgroundColor: sf.themeColor }}
        >
          <Sparkles size={14} className="inline mr-1.5" />
          {sf.promoBanner}
        </div>
      )}

      {/* Store Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={sf.logoUrl}
              alt={profile.name}
              className="w-10 h-10 rounded-xl border border-slate-200 object-cover"
            />
            <div>
              <h1 className="font-bold text-slate-900 text-sm sm:text-base leading-tight">
                {profile.name}
              </h1>
              <p className="text-[11px] text-slate-500">
                {profile.city} • {profile.openingHours}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={buildWhatsAppLink(profile.phone, `Hello ${profile.name}, I visited your DukaanPlus storefront.`)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 text-xs font-semibold"
            >
              <MessageCircle size={14} /> WhatsApp
            </a>
            <Link
              to="/"
              className="hidden sm:inline-flex text-xs font-semibold text-slate-500 hover:text-blue-600 px-2"
            >
              DukaanPlus
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Cover */}
      <section className="max-w-6xl mx-auto px-4 pt-6">
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="h-40 sm:h-52 bg-slate-100">
            <img src={sf.coverUrl} alt={profile.name} className="w-full h-full object-cover" />
          </div>
          <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span
                className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full text-white"
                style={{ backgroundColor: sf.themeColor }}
              >
                {profile.category === 'grocery'
                  ? 'Grocery Store'
                  : profile.category === 'salon'
                  ? 'Salon & Beauty Parlour'
                  : 'Repair Shop'}
              </span>
              <h2 className="text-2xl font-bold text-slate-900">{profile.name}</h2>
              <p className="text-sm text-slate-600 max-w-2xl">{profile.description}</p>
            </div>
            <div className="text-xs text-slate-600 space-y-1.5 shrink-0 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
              <p className="flex items-center gap-1.5">
                <MapPin size={14} className="text-slate-400" /> {profile.address}, {profile.city}
              </p>
              <p className="flex items-center gap-1.5">
                <Phone size={14} className="text-slate-400" /> {profile.phone}
              </p>
              <p className="flex items-center gap-1.5">
                <Clock size={14} className="text-slate-400" /> {profile.openingHours}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORY-ADAPTED CONTENT */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* ================= GROCERY STOREFRONT ================= */}
        {profile.category === 'grocery' && (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-5">
              {sf.showCategoriesOrServices && (
                <>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
                      <input
                        type="text"
                        value={gSearch}
                        onChange={(e) => setGSearch(e.target.value)}
                        placeholder="Search groceries, staples, dairy..."
                        className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                      />
                    </div>
                    <select
                      value={gCat}
                      onChange={(e) => setGCat(e.target.value)}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                    >
                      <option value="All">All Categories</option>
                      {groceryCategories.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {products
                      .filter(
                        (p) =>
                          p.name.toLowerCase().includes(gSearch.toLowerCase()) &&
                          (gCat === 'All' || p.category === gCat)
                      )
                      .map((p) => {
                        const qty = cart[p.id] || 0;
                        return (
                          <div
                            key={p.id}
                            className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between shadow-sm"
                          >
                            <div>
                              <img src={p.image} alt={p.name} className="w-full h-36 object-cover bg-slate-50" />
                              <div className="p-3.5">
                                <span className="text-[11px] font-medium text-slate-500">
                                  {p.category}
                                </span>
                                <h3 className="font-bold text-sm text-slate-900 mt-0.5">{p.name}</h3>
                                <p className="text-xs text-slate-500">{p.unit}</p>
                              </div>
                            </div>
                            <div className="px-3.5 pb-3.5 flex items-center justify-between">
                              <span className="font-bold text-base" style={{ color: sf.themeColor }}>
                                {formatINR(p.sellingPrice)}
                              </span>
                              {qty === 0 ? (
                                <button
                                  disabled={p.stock <= 0}
                                  onClick={() => setCart((prev) => ({ ...prev, [p.id]: 1 }))}
                                  className="px-3 py-1.5 rounded-xl text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                                  style={{ backgroundColor: sf.themeColor }}
                                >
                                  {p.stock > 0 ? 'Add +' : 'Out of Stock'}
                                </button>
                              ) : (
                                <div className="inline-flex items-center gap-2 bg-slate-100 rounded-xl px-2 py-1">
                                  <button
                                    onClick={() =>
                                      setCart((prev) => ({ ...prev, [p.id]: Math.max(0, qty - 1) }))
                                    }
                                    className="p-1 text-slate-700 cursor-pointer"
                                  >
                                    <Minus size={13} />
                                  </button>
                                  <span className="text-xs font-bold">{qty}</span>
                                  <button
                                    onClick={() => setCart((prev) => ({ ...prev, [p.id]: qty + 1 }))}
                                    className="p-1 text-slate-700 cursor-pointer"
                                  >
                                    <Plus size={13} />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </>
              )}
            </div>

            {/* Shopping Cart & Order Placement */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 sticky top-20 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <ShoppingCart size={18} /> Your Cart ({cartItems.length})
                </h3>
                <span className="font-bold text-base" style={{ color: sf.themeColor }}>
                  {formatINR(cartTotal)}
                </span>
              </div>

              {placedOrder ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2.5 text-center">
                  <CheckCircle2 size={32} className="text-emerald-600 mx-auto" />
                  <h4 className="font-bold text-emerald-900">
                    Order Placed! ({placedOrder.orderNumber})
                  </h4>
                  {placedOrder.customerCode && (
                    <p className="text-[11px] font-mono font-bold text-emerald-800 bg-white/80 inline-block px-2.5 py-0.5 rounded-lg border border-emerald-200">
                      Your Customer ID: {placedOrder.customerCode}
                    </p>
                  )}
                  <p className="text-xs text-emerald-800">
                    Total: {formatINR(placedOrder.totalAmount)} ({placedOrder.fulfillment} •{' '}
                    {placedOrder.paymentMethod})
                  </p>
                  <a
                    href={buildWhatsAppLink(
                      profile.phone,
                      `Hi ${profile.name}, I just placed order ${placedOrder.orderNumber} (Customer ID: ${
                        placedOrder.customerCode || ''
                      }) for ${formatINR(placedOrder.totalAmount)} (${
                        placedOrder.fulfillment
                      }). Name: ${placedOrder.customerName}`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-green-600 text-white text-xs font-semibold"
                  >
                    <MessageCircle size={14} /> Send Order on WhatsApp
                  </a>
                  <button
                    onClick={() => setPlacedOrder(null)}
                    className="text-xs text-emerald-700 underline cursor-pointer block mx-auto"
                  >
                    Place another order
                  </button>
                </div>
              ) : cartItems.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Add products from the catalog to place your order.
                </p>
              ) : (
                <form onSubmit={handleGroceryCheckout} className="space-y-3">
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {cartItems.map(({ product, qty }) => (
                      <div key={product.id} className="flex justify-between text-xs">
                        <span className="text-slate-700">
                          {product.name} × {qty}
                        </span>
                        <span className="font-semibold">
                          {formatINR(product.sellingPrice * qty)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    {(['Delivery', 'Pickup'] as const).map((opt) => (
                      <button
                        type="button"
                        key={opt}
                        onClick={() => setGFulfillment(opt)}
                        className={`py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                          gFulfillment === opt
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  <input
                    required
                    type="text"
                    value={gName}
                    onChange={(e) => setGName(e.target.value)}
                    placeholder="Your Full Name *"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <input
                    required
                    type="tel"
                    value={gPhone}
                    onChange={(e) => setGPhone(e.target.value)}
                    placeholder="Mobile Number *"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  {gFulfillment === 'Delivery' && (
                    <input
                      required
                      type="text"
                      value={gAddress}
                      onChange={(e) => setGAddress(e.target.value)}
                      placeholder="Delivery Address *"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    {(['Cash', 'UPI'] as const).map((pm) => (
                      <button
                        type="button"
                        key={pm}
                        onClick={() => setGPaymentMethod(pm)}
                        className={`py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                          gPaymentMethod === pm
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        Pay via {pm}
                      </button>
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer"
                    style={{ backgroundColor: sf.themeColor }}
                  >
                    Place Order ({formatINR(cartTotal)})
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* ================= SALON STOREFRONT ================= */}
        {profile.category === 'salon' && (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <h3 className="text-lg font-bold text-slate-900">1. Select a Salon Service</h3>
                <div className="grid sm:grid-cols-2 gap-3.5">
                  {salonServices.map((srv) => {
                    const active = selectedService?.id === srv.id;
                    return (
                      <div
                        key={srv.id}
                        onClick={() => setSelectedServiceId(srv.id)}
                        className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all ${
                          active ? 'border-blue-600 bg-blue-50/40' : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <img
                          src={srv.image}
                          alt={srv.name}
                          className="w-full h-28 object-cover rounded-xl mb-2.5"
                        />
                        <div className="flex justify-between items-start gap-2">
                          <h4 className="font-bold text-sm text-slate-900">{srv.name}</h4>
                          <span className="font-bold text-sm" style={{ color: sf.themeColor }}>
                            {formatINR(srv.price)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{srv.durationMinutes} mins</p>
                        <p className="text-xs text-slate-600 mt-1">{srv.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Track My Appointment (Live Time Remaining & Delay Details) */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Search size={18} className="text-blue-600" />
                  <h3 className="text-base font-bold text-slate-900">
                    Check Your Appointment, Time Remaining &amp; Delays
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  Enter your Booking ID (e.g. <code className="font-mono">APT-202</code>) or
                  Customer ID (e.g. <code className="font-mono">USR-2002</code>) and Mobile Number
                  (e.g. <code className="font-mono">9890445566</code>).
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const found = lookupAppointment(profile.id, aptTrackCode, aptTrackPhone);
                    if (found) {
                      setTrackedAptKey({ code: aptTrackCode, phone: aptTrackPhone });
                      setAptNotFound(false);
                    } else {
                      setTrackedAptKey(null);
                      setAptNotFound(true);
                    }
                  }}
                  className="grid sm:grid-cols-3 gap-2.5"
                >
                  <input
                    required
                    type="text"
                    value={aptTrackCode}
                    onChange={(e) => setAptTrackCode(e.target.value)}
                    placeholder="Booking or User ID"
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <input
                    required
                    type="tel"
                    value={aptTrackPhone}
                    onChange={(e) => setAptTrackPhone(e.target.value)}
                    placeholder="Mobile Number"
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <button
                    type="submit"
                    className="py-2 px-4 rounded-xl text-white text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: sf.themeColor }}
                  >
                    View Live Status
                  </button>
                </form>

                {aptNotFound && (
                  <p className="text-xs text-red-600 bg-red-50 p-3 rounded-xl border border-red-200">
                    No matching appointment found. Please verify your Booking/Customer ID and mobile number.
                  </p>
                )}

                {trackedApt && <AppointmentLiveCard apt={trackedApt} />}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <h3 className="text-base font-bold text-slate-900">Our Stylists &amp; Team</h3>
                <div className="grid sm:grid-cols-3 gap-3">
                  {staff.map((m) => (
                    <div key={m.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <p className="font-bold text-sm text-slate-900">{m.name}</p>
                      <p className="text-xs text-slate-500">{m.role}</p>
                      <span
                        className={`inline-block mt-2 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          m.available ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {m.available ? 'Available' : 'Off Duty'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: 8-Step Online Appointment Booking */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sticky top-20 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Calendar size={18} className="text-blue-600" />
                <h3 className="font-bold text-slate-900">Book Your Appointment</h3>
              </div>

              {confirmedApt ? (
                <div
                  ref={confirmedCardRef}
                  className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3 text-center"
                >
                  <CheckCircle2 size={34} className="text-emerald-600 mx-auto" />
                  <h4 className="font-bold text-emerald-900">
                    Booking Confirmed! ({confirmedApt.bookingCode})
                  </h4>
                  <AppointmentLiveCard apt={confirmedApt} />
                  <a
                    href={buildWhatsAppLink(
                      profile.phone,
                      `Hi ${profile.name}, I booked ${confirmedApt.bookingCode} (Customer ID: ${
                        confirmedApt.customerCode || ''
                      }) for ${confirmedApt.serviceName} on ${confirmedApt.date} at ${
                        confirmedApt.timeSlot
                      }. Name: ${confirmedApt.customerName}`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-green-600 text-white text-xs font-semibold"
                  >
                    <MessageCircle size={14} /> Confirm on WhatsApp
                  </a>
                  <button
                    onClick={() => {
                      setConfirmedAptCode(null);
                      setConfirmedAptFallback(null);
                    }}
                    className="text-xs text-emerald-700 underline cursor-pointer block mx-auto"
                  >
                    Book another appointment
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSalonBook} className="space-y-3.5">
                  {aptError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                      <AlertCircle size={15} className="shrink-0 mt-0.5" />
                      <span>{aptError}</span>
                    </div>
                  )}

                  {selectedService && (
                    <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-xs">
                      <span className="font-semibold text-slate-700">Selected:</span>{' '}
                      <span className="font-bold text-blue-800">{selectedService.name}</span> (
                      {selectedService.durationMinutes}m • {formatINR(selectedService.price)})
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Select Staff (Optional)
                    </label>
                    <select
                      value={selectedStaffId}
                      onChange={(e) => {
                        setSelectedStaffId(e.target.value);
                        setAptTime('');
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                    >
                      <option value="">Any Available Stylist</option>
                      {staff
                        .filter((m) => m.available)
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.role})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Select Date
                    </label>
                    <input
                      required
                      type="date"
                      min={getTodayISO()}
                      value={aptDate}
                      onChange={(e) => {
                        setAptDate(e.target.value);
                        setAptTime('');
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Available Time Slots
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {TIME_SLOTS.map((slot) => {
                        const dur = selectedService?.durationMinutes || 30;
                        const activeStaff = staff.filter((m) => m.available);
                        const conflict = selectedStaffId
                          ? checkSlotConflict(profile.id, aptDate, slot, dur, selectedStaffId).conflict
                          : activeStaff.length > 0
                          ? activeStaff.every(
                              (m) => checkSlotConflict(profile.id, aptDate, slot, dur, m.id).conflict
                            )
                          : checkSlotConflict(profile.id, aptDate, slot, dur).conflict;

                        return (
                          <button
                            type="button"
                            disabled={conflict}
                            key={slot}
                            onClick={() => setAptTime(slot)}
                            className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                              conflict
                                ? 'bg-slate-100 text-slate-400 border-slate-200 line-through cursor-not-allowed'
                                : aptTime === slot
                                ? 'bg-blue-600 text-white border-blue-600 cursor-pointer'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400 cursor-pointer'
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <input
                    required
                    type="text"
                    value={sCustName}
                    onChange={(e) => setSCustName(e.target.value)}
                    placeholder="Your Name *"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <input
                    required
                    type="tel"
                    value={sCustPhone}
                    onChange={(e) => setSCustPhone(e.target.value)}
                    placeholder="Mobile Number *"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer"
                    style={{ backgroundColor: sf.themeColor }}
                  >
                    Confirm Appointment
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* ================= REPAIR SHOP STOREFRONT ================= */}
        {profile.category === 'repair' && (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-6">
              {/* Repair Status Tracker */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Search size={18} className="text-indigo-600" />
                  <h3 className="text-lg font-bold text-slate-900">Track Your Repair Status</h3>
                </div>
                <p className="text-xs text-slate-500">
                  Enter your Repair ID (e.g. <code className="font-mono">REP-1024</code>) and
                  registered mobile number (e.g. <code className="font-mono">9860112233</code>).
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setTrackedJob(lookupRepairStatus(profile.id, trackId, trackPhone) || null);
                  }}
                  className="grid sm:grid-cols-3 gap-2.5"
                >
                  <input
                    required
                    type="text"
                    value={trackId}
                    onChange={(e) => setTrackId(e.target.value)}
                    placeholder="Repair ID (REP-1024)"
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <input
                    required
                    type="tel"
                    value={trackPhone}
                    onChange={(e) => setTrackPhone(e.target.value)}
                    placeholder="Mobile Number"
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <button
                    type="submit"
                    className="py-2 px-4 rounded-xl text-white text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: sf.themeColor }}
                  >
                    Check Progress
                  </button>
                </form>

                {trackedJob === null && (
                  <p className="text-xs text-red-600 bg-red-50 p-3 rounded-xl border border-red-200">
                    No matching repair found. Please verify your Repair ID and 10-digit mobile number.
                  </p>
                )}

                {trackedJob && (
                  <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-indigo-800">{trackedJob.repairId}</span>
                        {trackedJob.customerCode && (
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-lg bg-white text-indigo-700 border border-indigo-200">
                            {trackedJob.customerCode}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-indigo-600 text-white">
                        {trackedJob.status}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{trackedJob.deviceName}</p>
                    <p className="text-xs text-slate-600">
                      Issue: {trackedJob.problemDescription} • Technician: {trackedJob.technicianName}
                    </p>
                    <p className="text-xs text-slate-600">
                      Expected Delivery: {trackedJob.expectedDeliveryDate} • Estimate:{' '}
                      {trackedJob.estimatedCost > 0 ? formatINR(trackedJob.finalCost ?? trackedJob.estimatedCost) : 'Inspection in progress'}
                    </p>
                    {trackedJob.notes && (
                      <p className="text-xs text-indigo-800 font-medium">Note: {trackedJob.notes}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Repair Services List */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <h3 className="text-lg font-bold text-slate-900">Available Repair Services</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {repairServices.map((srv) => (
                    <div key={srv.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                      <h4 className="font-bold text-sm text-slate-900">{srv.name}</h4>
                      <p className="text-xs font-semibold mt-0.5" style={{ color: sf.themeColor }}>
                        {srv.estimatedPrice} • {srv.estimatedTime}
                      </p>
                      <p className="text-xs text-slate-600 mt-1.5">{srv.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Submit Repair Request Form */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sticky top-20 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Wrench size={18} className="text-indigo-600" />
                <h3 className="font-bold text-slate-900">Submit Repair Request</h3>
              </div>

              {submittedRepair ? (
                <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2.5">
                  <CheckCircle2 size={32} className="text-emerald-600 mx-auto" />
                  <h4 className="font-bold text-emerald-900">
                    Request Logged! ID: {submittedRepair.repairId}
                  </h4>
                  {submittedRepair.customerCode && (
                    <p className="text-[11px] font-mono font-bold text-emerald-800 bg-white/80 inline-block px-2.5 py-0.5 rounded-lg border border-emerald-200">
                      Your Customer ID: {submittedRepair.customerCode}
                    </p>
                  )}
                  <p className="text-xs text-emerald-800">
                    Save your Repair ID <strong>{submittedRepair.repairId}</strong> to track live
                    status anytime.
                  </p>
                  <a
                    href={buildWhatsAppLink(
                      profile.phone,
                      `Hi ${profile.name}, I submitted repair request ${submittedRepair.repairId} (Customer ID: ${
                        submittedRepair.customerCode || ''
                      }) for my ${submittedRepair.deviceName}.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-green-600 text-white text-xs font-semibold"
                  >
                    <MessageCircle size={14} /> Send on WhatsApp
                  </a>
                  <button
                    onClick={() => setSubmittedRepair(null)}
                    className="text-xs text-emerald-700 underline cursor-pointer block mx-auto"
                  >
                    Submit another device
                  </button>
                </div>
              ) : (
                <form onSubmit={handleRepairSubmit} className="space-y-3">
                  <input
                    required
                    type="text"
                    value={rName}
                    onChange={(e) => setRName(e.target.value)}
                    placeholder="Your Full Name *"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <input
                    required
                    type="tel"
                    value={rPhone}
                    onChange={(e) => setRPhone(e.target.value)}
                    placeholder="Mobile Number *"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <input
                    required
                    type="text"
                    value={rDevice}
                    onChange={(e) => setRDevice(e.target.value)}
                    placeholder="Device / Product Name (e.g. iPhone 14) *"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <textarea
                    required
                    rows={3}
                    value={rProblem}
                    onChange={(e) => setRProblem(e.target.value)}
                    placeholder="Describe the issue *"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer"
                    style={{ backgroundColor: sf.themeColor }}
                  >
                    Generate Repair ID &amp; Submit
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Contact Footer */}
      {sf.showContactSection && (
        <footer className="bg-white border-t border-slate-200 py-8 mt-8">
          <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div>
              <strong className="text-slate-800">{profile.name}</strong> — {profile.address},{' '}
              {profile.city}
            </div>
            <div>Powered by DukaanPlus</div>
          </div>
        </footer>
      )}
    </div>
  );
};
