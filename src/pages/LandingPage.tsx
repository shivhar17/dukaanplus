import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  Crown,
  ExternalLink,
  FileText,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  QrCode,
  Scissors,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Store,
  Users,
  Wrench,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { PREMIUM_PRICE_INR, formatINR, getTodayISO } from '../utils/helpers';
import { useApp } from '../context/AppContext';
import type { BusinessCategory } from '../types';

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Rajesh Sharma (Sample)',
    business: 'Sharma Kirana & Supermart, Pune',
    quote:
      'Earlier we wrote every bill in a notebook. Now customers scan our QR code, place orders, and my stock updates automatically.',
    category: 'Grocery Store',
  },
  {
    name: 'Neha Deshpande (Sample)',
    business: 'Glow & Grace Salon, Nashik',
    quote:
      'No more double bookings on WhatsApp calls. Clients pick their stylist and slot online, and we can notify them if there is a delay.',
    category: 'Salon & Beauty Parlour',
  },
  {
    name: 'Imran Shaikh (Sample)',
    business: 'QuickFix Mobile Care, Nagpur',
    quote:
      'Customers used to call 5 times a day asking if their phone is ready. Now they simply enter their Repair ID on our storefront.',
    category: 'Repair Shop',
  },
];

const FAQS = [
  {
    q: 'Do I need technical knowledge to use DukaanPlus?',
    a: 'No! DukaanPlus is built specifically for Indian local shopkeepers. Every screen uses plain words, simple buttons, and clear numbers.',
  },
  {
    q: 'Which business categories are currently supported?',
    a: 'DukaanPlus currently supports Grocery Stores, Salons & Beauty Parlours, and Repair Shops with full category-specific dashboards. Other categories like Restaurants, Cafes, and Coaching Classes are marked Coming Soon.',
  },
  {
    q: 'Can my customers order or book without downloading an app?',
    a: 'Yes! Every registered business gets a dedicated public link (e.g. /store/your-shop-name) and a printable QR code. Customers scan and order or book directly in their phone browser.',
  },
  {
    q: 'How does WhatsApp integration work?',
    a: 'DukaanPlus uses WhatsApp Click-to-Chat with pre-filled messages so you can share catalogs, send order confirmations, appointment details, or repair updates in one tap.',
  },
  {
    q: 'What is included in Freemium vs Premium (₹299/month)?',
    a: 'Freemium (₹0/month) gives you the category dashboard, orders/bookings/repairs, Cash & UPI invoices, public storefront, and QR code. Premium (₹299/month) unlocks full Customer Management (USR-XXXX customer profiles, spending & visit history) and Revenue Analytics & Reports.',
  },
  {
    q: 'Is my business data kept separate from other businesses?',
    a: 'Yes. Every business has its own isolated workspace and Firebase security rules ensure only the business owner can view or edit private customer, order, and payment records.',
  },
];

export const LandingPage: React.FC = () => {
  const { loginDemo, workspaces } = useApp();
  const navigate = useNavigate();
  const [previewTab, setPreviewTab] = useState<BusinessCategory>('grocery');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactSent, setContactSent] = useState(false);

  const today = getTodayISO();
  const groceryBiz = workspaces['biz-sharma-kirana'];
  const salonBiz = workspaces['biz-glow-grace'];
  const repairBiz = workspaces['biz-quickfix-care'];

  const groceryTodaySales =
    groceryBiz?.orders
      .filter((o) => o.createdAt === today && o.status !== 'Cancelled')
      .reduce((s, o) => s + o.totalAmount, 0) || 0;
  const groceryLowStock =
    groceryBiz?.products.filter((p) => p.stock <= p.minStock).length || 0;

  const salonTodayApts = salonBiz?.appointments.filter((a) => a.date === today) || [];
  const salonTodayRev = salonTodayApts
    .filter((a) => a.status === 'Completed' || a.paymentStatus === 'Paid')
    .reduce((s, a) => s + a.servicePrice, 0);

  const repairTodayReq = repairBiz?.repairs.filter((r) => r.dateReceived === today).length || 0;
  const repairPending =
    repairBiz?.repairs.filter((r) =>
      ['Request Received', 'Inspection', 'Waiting for Parts', 'In Progress'].includes(r.status)
    ).length || 0;
  const repairCompleted =
    repairBiz?.repairs.filter((r) => ['Ready for Pickup', 'Delivered'].includes(r.status))
      .length || 0;
  const repairTodayRev =
    repairBiz?.payments
      .filter((p) => p.status === 'Paid' && p.date === today)
      .reduce((s, p) => s + p.amount, 0) || 0;

  const handleQuickDemo = (category: BusinessCategory) => {
    loginDemo(category);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center">
            <Logo />
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#categories" className="hover:text-blue-600 transition-colors">
              Categories
            </a>
            <a href="#features" className="hover:text-blue-600 transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-blue-600 transition-colors">
              How It Works
            </a>
            <a href="#preview" className="hover:text-blue-600 transition-colors">
              Preview
            </a>
            <a href="#pricing" className="hover:text-blue-600 transition-colors">
              Pricing
            </a>
            <a href="#faq" className="hover:text-blue-600 transition-colors">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              to="/auth"
              className="text-sm font-semibold text-slate-700 hover:text-blue-600 px-3 py-2 rounded-lg transition-colors"
            >
              Login
            </Link>
            <Link
              to="/auth?mode=signup"
              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-sm transition-all"
            >
              Get Started <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/70 via-white to-white pt-14 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
              <Sparkles size={14} />
              Built for Local Indian Businesses — Grocery, Salons &amp; Repair Shops
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.15]">
              One Platform. Every Business. Simple Management.
            </h1>

            <p className="text-lg text-slate-600 max-w-2xl leading-relaxed">
              DukaanPlus helps local shop owners manage daily sales, inventory, salon appointments,
              repair tracking, customer records, WhatsApp updates, and digital storefronts — with
              zero technical complexity.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to="/auth?mode=signup"
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3.5 rounded-xl shadow-sm transition-all"
              >
                Get Started Free <ArrowRight size={18} />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold px-6 py-3.5 rounded-xl transition-all"
              >
                Explore Features
              </a>
            </div>

            {/* Instant Presentation Demo Bar */}
            <div className="pt-4 border-t border-slate-200/80">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                Quick Live Demo (1-Click Open Dashboard):
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={() => handleQuickDemo('grocery')}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-sm font-medium transition-colors cursor-pointer"
                >
                  <ShoppingBasket size={16} /> Grocery Demo
                </button>
                <button
                  onClick={() => handleQuickDemo('salon')}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-sm font-medium transition-colors cursor-pointer"
                >
                  <Scissors size={16} /> Salon Demo
                </button>
                <button
                  onClick={() => handleQuickDemo('repair')}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-sm font-medium transition-colors cursor-pointer"
                >
                  <Wrench size={16} /> Repair Shop Demo
                </button>
              </div>
            </div>
          </div>

          {/* Right Hero Card */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">Live Public Storefronts</p>
                  <h3 className="text-lg font-bold text-slate-900">Ready to Preview</h3>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                  <BadgeCheck size={14} /> Active
                </span>
              </div>

              <div className="space-y-3">
                <Link
                  to="/store/sharma-kirana"
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <ShoppingBasket size={20} />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">Sharma Kirana &amp; Supermart</p>
                      <p className="text-xs text-slate-500">/store/sharma-kirana</p>
                    </div>
                  </div>
                  <ExternalLink size={16} className="text-slate-400 group-hover:text-emerald-600" />
                </Link>

                <Link
                  to="/store/glow-and-grace"
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                      <Scissors size={20} />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">Glow &amp; Grace Unisex Salon</p>
                      <p className="text-xs text-slate-500">/store/glow-and-grace</p>
                    </div>
                  </div>
                  <ExternalLink size={16} className="text-slate-400 group-hover:text-blue-600" />
                </Link>

                <Link
                  to="/store/quickfix-care"
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                      <Wrench size={20} />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">QuickFix Mobile &amp; Laptop Care</p>
                      <p className="text-xs text-slate-500">/store/quickfix-care</p>
                    </div>
                  </div>
                  <ExternalLink size={16} className="text-slate-400 group-hover:text-indigo-600" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Categories */}
      <section id="categories" className="py-16 bg-slate-50 border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Focused Launch Categories
            </span>
            <h2 className="text-3xl font-bold text-slate-900 mt-2">
              Three Dedicated Business Solutions
            </h2>
            <p className="text-slate-600 mt-3">
              DukaanPlus currently supports Grocery Stores, Salons &amp; Beauty Parlours, and Repair
              Shops with tailored workflows for each.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Grocery */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <ShoppingBasket size={24} />
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Supported Now
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900">Grocery Stores</h3>
                <p className="text-sm text-slate-600 mt-2">
                  Manage products, inventory, orders, customers, suppliers, and daily sales with
                  automatic stock deduction and low-stock alerts.
                </p>
                <ul className="mt-4 space-y-2 text-sm text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0" /> Product &amp; Barcode catalog
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0" /> Auto inventory updates
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0" /> Pickup &amp; delivery storefront
                  </li>
                </ul>
              </div>
              <button
                onClick={() => handleQuickDemo('grocery')}
                className="mt-6 w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Open Grocery Demo
              </button>
            </div>

            {/* Salon */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                    <Scissors size={24} />
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    Supported Now
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900">Salons &amp; Beauty Parlours</h3>
                <p className="text-sm text-slate-600 mt-2">
                  Manage appointments, services, staff availability, smart queue delay alerts,
                  customers, and payments without overlapping bookings.
                </p>
                <ul className="mt-4 space-y-2 text-sm text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-blue-600 shrink-0" /> Overlap-free slot booking
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-blue-600 shrink-0" /> Smart queue &amp; delay alerts
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-blue-600 shrink-0" /> Staff &amp; service management
                  </li>
                </ul>
              </div>
              <button
                onClick={() => handleQuickDemo('salon')}
                className="mt-6 w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Open Salon Demo
              </button>
            </div>

            {/* Repair */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                    <Wrench size={24} />
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    Supported Now
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900">Repair Shops</h3>
                <p className="text-sm text-slate-600 mt-2">
                  Manage repair requests, device inspection, technician assignments, job records,
                  and live customer status tracking via unique Repair IDs.
                </p>
                <ul className="mt-4 space-y-2 text-sm text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-indigo-600 shrink-0" /> Unique Repair ID (REP-XXXX)
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-indigo-600 shrink-0" /> Public status tracker
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-indigo-600 shrink-0" /> Cost estimate &amp; invoices
                  </li>
                </ul>
              </div>
              <button
                onClick={() => handleQuickDemo('repair')}
                className="mt-6 w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Open Repair Demo
              </button>
            </div>
          </div>

          {/* Coming Soon Strip */}
          <div className="mt-10 bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <div>
                <h4 className="text-base font-bold text-slate-900">More Businesses Coming Soon</h4>
                <p className="text-sm text-slate-500">
                  Upcoming categories planned for future releases (currently disabled for registration).
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 self-start sm:self-center">
                <Clock size={14} /> Future Expansion
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {['Restaurants', 'Clothing Stores', 'Coaching Classes', 'Cafes', 'Other Local Businesses'].map(
                (item) => (
                  <div
                    key={item}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between opacity-80"
                  >
                    <span className="text-xs font-semibold text-slate-700">{item}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                      Soon
                    </span>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features & Benefits */}
      <section id="features" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Platform Features
            </span>
            <h2 className="text-3xl font-bold text-slate-900 mt-2">
              Everything a Local Business Needs
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Store,
                color: 'bg-blue-50 text-blue-600',
                title: 'Instant Public Storefront',
                desc: 'Get your own /store/business-name website that adapts automatically to Grocery, Salon, or Repair mode with live customization.',
              },
              {
                icon: QrCode,
                color: 'bg-emerald-50 text-emerald-600',
                title: 'Printable QR Code System',
                desc: 'Download and print a unique shop counter QR code so walk-in customers can view catalogs, book slots, or track repairs.',
              },
              {
                icon: MessageCircle,
                color: 'bg-green-50 text-green-600',
                title: 'WhatsApp Click-to-Chat',
                desc: 'Send pre-filled order confirmations, appointment updates, repair alerts, and storefront links straight to customers on WhatsApp.',
              },
              {
                icon: FileText,
                color: 'bg-indigo-50 text-indigo-600',
                title: 'Simple Billing & PDF Invoices',
                desc: 'Record Cash and UPI payments, track pending dues, and generate downloadable PDF invoices with one click.',
              },
              {
                icon: BarChart3,
                color: 'bg-sky-50 text-sky-600',
                title: 'Clear Sales Analytics',
                desc: 'View daily, weekly, and monthly revenue charts along with top-selling products or services tailored to your category.',
              },
              {
                icon: Sparkles,
                color: 'bg-amber-50 text-amber-600',
                title: 'DukaanPlus AI Assistant',
                desc: 'Ask plain questions about today’s sales, low-stock items, tomorrow’s appointments, or pending repairs using your real business data.',
              },
            ].map((feat) => (
              <div
                key={feat.title}
                className="p-6 rounded-2xl border border-slate-200 bg-white hover:border-blue-200 hover:shadow-sm transition-all"
              >
                <div className={`w-11 h-11 rounded-xl ${feat.color} flex items-center justify-center mb-4`}>
                  <feat.icon size={22} />
                </div>
                <h3 className="text-lg font-bold text-slate-900">{feat.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How DukaanPlus Works + Why Choose */}
      <section id="how-it-works" className="py-16 bg-slate-50 border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-start">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              How It Works
            </span>
            <h2 className="text-3xl font-bold text-slate-900 mt-2 mb-6">
              Go Digital in 3 Simple Steps
            </h2>
            <div className="space-y-4">
              {[
                {
                  step: '01',
                  title: 'Sign Up & Pick Your Category',
                  desc: 'Select Grocery Store, Salon & Beauty Parlour, or Repair Shop and enter your shop details.',
                },
                {
                  step: '02',
                  title: 'Add Products or Services & Customize Storefront',
                  desc: 'Set up your catalog, upload logo/banners, preview your public store, and print your shop QR code.',
                },
                {
                  step: '03',
                  title: 'Manage Daily Operations Easily',
                  desc: 'Accept orders, bookings, or repair jobs, notify customers on WhatsApp, and download PDF invoices.',
                },
              ].map((s) => (
                <div key={s.step} className="flex gap-4 p-5 rounded-2xl bg-white border border-slate-200">
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {s.step}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">{s.title}</h4>
                    <p className="text-sm text-slate-600 mt-1">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Why Choose DukaanPlus
            </span>
            <h2 className="text-3xl font-bold text-slate-900 mt-2 mb-6">
              Made for Real Local Shops
            </h2>
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              {[
                {
                  icon: ShieldCheck,
                  title: 'Private & Secure Business Isolation',
                  desc: 'Each business has its own private workspace with Firebase security rules.',
                },
                {
                  icon: CalendarCheck,
                  title: 'Zero Double-Bookings or Stock Errors',
                  desc: 'Automatic inventory deduction on completed orders and staff overlap checks for salons.',
                },
                {
                  icon: MessageCircle,
                  title: 'Built Around WhatsApp & UPI',
                  desc: 'Works seamlessly with the tools Indian customers already use every day.',
                },
              ].map((w) => (
                <div key={w.title} className="flex items-start gap-3.5 pb-4 last:pb-0 border-b last:border-b-0 border-slate-100">
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                    <w.icon size={18} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900 text-sm">{w.title}</h4>
                    <p className="text-sm text-slate-600 mt-0.5">{w.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Dashboard Preview */}
      <section id="preview" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Interactive Preview
            </span>
            <h2 className="text-3xl font-bold text-slate-900 mt-2">
              Category-Specific Dashboards
            </h2>
            <p className="text-slate-600 mt-2">
              Every business sees only the tools built for their daily workflow.
            </p>
          </div>

          <div className="flex justify-center gap-2 mb-6">
            {(
              [
                { id: 'grocery', label: 'Grocery Dashboard', icon: ShoppingBasket },
                { id: 'salon', label: 'Salon Dashboard', icon: Scissors },
                { id: 'repair', label: 'Repair Shop Dashboard', icon: Wrench },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setPreviewTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  previewTab === tab.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <tab.icon size={16} /> {tab.label}
              </button>
            ))}
          </div>

          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 shadow-sm">
            {previewTab === 'grocery' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    { label: "Today's Sales", val: formatINR(groceryTodaySales) },
                    { label: 'Total Orders', val: String(groceryBiz?.orders.length || 0) },
                    { label: 'Total Products', val: String(groceryBiz?.products.length || 0) },
                    { label: 'Low Stock Alerts', val: `${groceryLowStock} items` },
                  ].map((k) => (
                    <div key={k.label} className="bg-white p-4 rounded-xl border border-slate-200">
                      <p className="text-xs text-slate-500">{k.label}</p>
                      <p className="text-xl font-bold text-slate-900 mt-1">{k.val}</p>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200">
                  <span className="text-sm text-slate-700 font-medium">
                    Includes Inventory, Category &amp; Supplier Management, Auto Stock Deduction, and WhatsApp Catalog Sharing.
                  </span>
                  <button
                    onClick={() => handleQuickDemo('grocery')}
                    className="text-sm font-semibold text-blue-600 hover:underline shrink-0 ml-4 cursor-pointer"
                  >
                    Try Live →
                  </button>
                </div>
              </div>
            )}

            {previewTab === 'salon' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    { label: "Today's Appointments", val: String(salonTodayApts.length) },
                    { label: 'Total Customers', val: String(salonBiz?.customers.length || 0) },
                    { label: "Today's Revenue", val: formatINR(salonTodayRev) },
                    {
                      label: 'Available Staff',
                      val: `${salonBiz?.staff.filter((s) => s.available).length || 0} stylists`,
                    },
                  ].map((k) => (
                    <div key={k.label} className="bg-white p-4 rounded-xl border border-slate-200">
                      <p className="text-xs text-slate-500">{k.label}</p>
                      <p className="text-xl font-bold text-slate-900 mt-1">{k.val}</p>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200">
                  <span className="text-sm text-slate-700 font-medium">
                    Includes 7-Stage Appointment Statuses, Overlap Prevention, Working Hours &amp; Smart Queue Delay Alerts.
                  </span>
                  <button
                    onClick={() => handleQuickDemo('salon')}
                    className="text-sm font-semibold text-blue-600 hover:underline shrink-0 ml-4 cursor-pointer"
                  >
                    Try Live →
                  </button>
                </div>
              </div>
            )}

            {previewTab === 'repair' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    { label: "Today's Requests", val: String(repairTodayReq) },
                    { label: 'Pending / In Progress', val: String(repairPending) },
                    { label: 'Completed / Ready', val: String(repairCompleted) },
                    { label: "Today's Revenue", val: formatINR(repairTodayRev) },
                  ].map((k) => (
                    <div key={k.label} className="bg-white p-4 rounded-xl border border-slate-200">
                      <p className="text-xs text-slate-500">{k.label}</p>
                      <p className="text-xl font-bold text-slate-900 mt-1">{k.val}</p>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200">
                  <span className="text-sm text-slate-700 font-medium">
                    Includes Unique REP-XXXX IDs, Technician Assignment, Cost Estimates, and Public Customer Status Tracking.
                  </span>
                  <button
                    onClick={() => handleQuickDemo('repair')}
                    className="text-sm font-semibold text-blue-600 hover:underline shrink-0 ml-4 cursor-pointer"
                  >
                    Try Live →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Monthly Subscription Pricing */}
      <section id="pricing" className="py-16 bg-slate-50 border-t border-slate-200/70">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Simple Monthly Pricing
            </span>
            <h2 className="text-3xl font-bold text-slate-900 mt-2">
              Start Free, Upgrade When You Grow
            </h2>
            <p className="text-slate-600 mt-2 text-sm">
              Choose Freemium for daily shop operations, or upgrade to Premium for ₹
              {PREMIUM_PRICE_INR}/month to unlock full Customer Management &amp; Analytics Reports.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Freemium Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Freemium Plan
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    Monthly
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mt-2">Freemium</h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-900">₹0</span>
                  <span className="text-sm text-slate-500">/ month</span>
                </div>
                <p className="text-xs text-slate-600 mt-2">
                  Everything a shop needs to accept digital orders, bookings, or repairs.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm">
                  {[
                    'Tailored Dashboard (Grocery / Salon / Repair)',
                    'Orders, Appointments & Repair Status Tracking',
                    'Cash / UPI Billing & PDF Invoices',
                    'Public Storefront (/store/name) & Printable QR',
                    'WhatsApp Click-to-Chat Updates',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2 text-slate-700">
                      <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                  <li className="flex items-start gap-2 text-slate-400">
                    <Lock size={16} className="shrink-0 mt-0.5" />
                    <span>Customer Directory &amp; Spending History (Premium)</span>
                  </li>
                  <li className="flex items-start gap-2 text-slate-400">
                    <Lock size={16} className="shrink-0 mt-0.5" />
                    <span>Revenue Analytics &amp; Performance Charts (Premium)</span>
                  </li>
                </ul>
              </div>
              <Link
                to="/auth?mode=signup"
                className="mt-6 w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-center text-sm font-semibold transition-colors"
              >
                Start Free
              </Link>
            </div>

            {/* Premium Card */}
            <div className="bg-white rounded-2xl border-2 border-blue-600 p-6 sm:p-7 shadow-md flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-blue-600">
                    <Crown size={13} className="text-amber-500" /> Premium Plan
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    Most Popular
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mt-2">Premium</h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-blue-600">₹{PREMIUM_PRICE_INR}</span>
                  <span className="text-sm text-slate-500">/ month</span>
                </div>
                <p className="text-xs text-slate-600 mt-2">
                  Unlock deep customer intelligence, visit tracking, and business analytics.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm">
                  <li className="flex items-start gap-2 text-slate-700">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span>All Freemium features included</span>
                  </li>
                  <li className="flex items-start gap-2 text-slate-900 font-medium">
                    <Users size={16} className="text-blue-600 shrink-0 mt-0.5" />
                    <span>Full Customer Info (USR-XXXX IDs, spend &amp; history)</span>
                  </li>
                  <li className="flex items-start gap-2 text-slate-900 font-medium">
                    <BarChart3 size={16} className="text-blue-600 shrink-0 mt-0.5" />
                    <span>Full Analytics &amp; Reports (Daily/Weekly/Monthly charts)</span>
                  </li>
                  <li className="flex items-start gap-2 text-slate-700">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span>Top-Selling Products &amp; Services Insights</span>
                  </li>
                  <li className="flex items-start gap-2 text-slate-700">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span>Customer &amp; Revenue Queries in DukaanPlus AI</span>
                  </li>
                </ul>
              </div>
              <Link
                to="/auth?mode=signup"
                className="mt-6 w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-center text-sm font-semibold transition-colors"
              >
                Get Premium (₹{PREMIUM_PRICE_INR}/month)
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Sample Testimonials */}
      <section className="py-16 bg-slate-50 border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Sample Testimonials (Illustrative Examples)
            </span>
            <h2 className="text-3xl font-bold text-slate-900 mt-2">
              How Shop Owners Use DukaanPlus
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {SAMPLE_TESTIMONIALS.map((t) => (
              <div key={t.name} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 mb-3">
                  {t.category}
                </span>
                <p className="text-sm text-slate-700 leading-relaxed">“{t.quote}”</p>
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <p className="font-bold text-sm text-slate-900">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.business}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-16 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">FAQ</span>
            <h2 className="text-3xl font-bold text-slate-900 mt-2">Frequently Asked Questions</h2>
          </div>
          <div className="space-y-3">
            {FAQS.map((item, i) => (
              <div key={item.q} className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left font-semibold text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base">{item.q}</span>
                  <ChevronDown
                    size={18}
                    className={`text-slate-500 transition-transform ${openFaq === i ? 'rotate-180' : ''}`}
                  />
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">{item.a}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-16 bg-slate-50 border-t border-slate-200/70">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Contact Us
            </span>
            <h2 className="text-3xl font-bold text-slate-900 mt-2">Need Help Getting Started?</h2>
            <p className="text-slate-600 mt-3 text-sm leading-relaxed">
              Reach out to our onboarding team to set up your Grocery Store, Salon, or Repair Shop
              on DukaanPlus.
            </p>
            <div className="mt-6 space-y-3 text-sm text-slate-700">
              <div className="flex items-center gap-3">
                <Phone size={18} className="text-blue-600" /> +91 98000 12345
              </div>
              <div className="flex items-center gap-3">
                <Mail size={18} className="text-blue-600" /> support@dukaanplus.in
              </div>
              <div className="flex items-center gap-3">
                <MapPin size={18} className="text-blue-600" /> Pune, Maharashtra, India
              </div>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setContactSent(true);
            }}
            className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm"
          >
            {contactSent ? (
              <div className="py-8 text-center space-y-2">
                <CheckCircle2 size={36} className="text-emerald-600 mx-auto" />
                <h4 className="font-bold text-slate-900">Message Received!</h4>
                <p className="text-sm text-slate-600">
                  Thank you for contacting DukaanPlus. We will respond shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setContactSent(false)}
                  className="text-sm text-blue-600 font-semibold hover:underline cursor-pointer"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Suresh Patil"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile / Email</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. 9876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Message</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Tell us about your shop..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  Send Message
                </button>
              </>
            )}
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo size="sm" />
          <p className="text-xs text-slate-500 text-center">
            © {new Date().getFullYear()} DukaanPlus. Supporting Grocery Stores, Salons &amp; Repair Shops across India.
          </p>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
            <Link to="/auth" className="hover:text-blue-600">
              Owner Login
            </Link>
            <Link to="/select-business" className="hover:text-blue-600">
              Register Business
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
