import { jsPDF } from 'jspdf';
import type {
  BusinessProfile,
  BusinessWorkspaceData,
  PaymentTransaction,
  SubscriptionInfo,
} from '../types';

export const PREMIUM_PRICE_INR = 299;

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function getTodayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().split('T')[0];
}

export function getTomorrowISO(): string {
  const now = new Date();
  now.setDate(now.getDate() + 1);
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().split('T')[0];
}

export function getDaysAgoISO(days: number): string {
  const now = new Date();
  now.setDate(now.getDate() - days);
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().split('T')[0];
}

export function getDaysLaterISO(days: number): string {
  const now = new Date();
  now.setDate(now.getDate() + days);
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().split('T')[0];
}

export function isPremiumPlan(profile?: BusinessProfile): boolean {
  return profile?.subscription?.plan === 'premium';
}

export function getEffectiveSubscription(profile?: BusinessProfile): SubscriptionInfo {
  if (profile?.subscription) {
    return profile.subscription;
  }
  return {
    plan: 'freemium',
    monthlyPrice: 0,
    billingCycle: 'monthly',
    status: 'active',
    startedAt: profile?.createdAt || getTodayISO(),
    renewsAt: getDaysLaterISO(30),
    paymentMethod: 'Free',
    history: [],
  };
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  const formattedPhone = digits.length === 10 ? `91${digits}` : digits;
  const encoded = encodeURIComponent(message);
  return formattedPhone
    ? `https://wa.me/${formattedPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function generateRepairId(): string {
  const random = Math.floor(1000 + Math.random() * 9000);
  return `REP-${random}`;
}

export function generateOrderNumber(): string {
  const random = Math.floor(100 + Math.random() * 900);
  return `ORD-${random}`;
}

export function generateBookingCode(): string {
  const random = Math.floor(100 + Math.random() * 900);
  return `APT-${random}`;
}

export function generateInvoiceNumber(): string {
  const random = Math.floor(1000 + Math.random() * 9000);
  return `INV-${random}`;
}

export function generateCustomerCode(existingCodes: string[] = []): string {
  for (let i = 0; i < 20; i++) {
    const candidate = `USR-${Math.floor(1000 + Math.random() * 9000)}`;
    if (!existingCodes.includes(candidate)) return candidate;
  }
  return `USR-${Date.now().toString().slice(-5)}`;
}

export function addMinutesToTime(hhmm: string, minutesToAdd: number): string {
  const parts = String(hhmm || '10:00').split(':').map(Number);
  const h = Number.isFinite(parts[0]) ? parts[0] : 10;
  const m = Number.isFinite(parts[1]) ? parts[1] : 0;
  const total = h * 60 + m + minutesToAdd;
  const wrapped = ((total % 1440) + 1440) % 1440;
  const nh = String(Math.floor(wrapped / 60)).padStart(2, '0');
  const nm = String(wrapped % 60).padStart(2, '0');
  return `${nh}:${nm}`;
}

export function getAppointmentTimeRemaining(
  dateISO: string,
  timeSlot: string,
  delayMinutes = 0
): {
  label: string;
  estimatedTime: string;
  isPast: boolean;
  isDelayed: boolean;
} {
  const safeSlot = timeSlot || '10:00';
  const safeDate = dateISO || getTodayISO();
  const estimatedTime = addMinutesToTime(safeSlot, delayMinutes);
  const [year, month, day] = safeDate.split('-').map(Number);
  const [h, m] = safeSlot.split(':').map(Number);
  const scheduled = new Date(
    Number.isFinite(year) ? year : new Date().getFullYear(),
    Number.isFinite(month) ? month - 1 : new Date().getMonth(),
    Number.isFinite(day) ? day : new Date().getDate(),
    Number.isFinite(h) ? h : 10,
    Number.isFinite(m) ? m : 0,
    0
  );
  const expectedStart = new Date(scheduled.getTime() + delayMinutes * 60000);
  const diffMs = expectedStart.getTime() - Date.now();
  const isDelayed = delayMinutes > 0;

  if (diffMs <= 0) {
    return {
      label: isDelayed
        ? `Scheduled time reached (adjusted to ${estimatedTime} due to +${delayMinutes}m delay)`
        : 'Appointment time reached / In session',
      estimatedTime,
      isPast: true,
      isDelayed,
    };
  }

  const totalMins = Math.ceil(diffMs / 60000);
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (mins > 0 || parts.length === 0) parts.push(`${mins}m`);

  return {
    label: `Starts in ${parts.join(' ')}`,
    estimatedTime,
    isPast: false,
    isDelayed,
  };
}

export function downloadInvoicePDF(business: BusinessProfile, payment: PaymentTransaction): void {
  const doc = new jsPDF();

  // Header bar
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, 210, 32, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text(business.name, 14, 15);
  doc.setFontSize(10);
  doc.text(`${business.address}, ${business.city} | Ph: ${business.phone}`, 14, 24);

  // Invoice Title
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(16);
  doc.text('TAX INVOICE / RECEIPT', 14, 46);

  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`Invoice No: ${payment.invoiceNumber}`, 14, 56);
  doc.text(`Reference: ${payment.referenceId}`, 14, 62);
  doc.text(`Date: ${payment.date}`, 14, 68);

  doc.text(`Customer: ${payment.customerName}`, 120, 56);
  doc.text(`Phone: ${payment.customerPhone}`, 120, 62);
  doc.text(`Payment Method: ${payment.method} (${payment.status})`, 120, 68);

  // Line separator
  doc.setDrawColor(226, 232, 240);
  doc.line(14, 76, 196, 76);

  // Table header
  doc.setFillColor(241, 245, 249);
  doc.rect(14, 82, 182, 10, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.text('Description', 18, 88);
  doc.text('Amount (INR)', 160, 88);

  // Item row
  doc.text(payment.description.slice(0, 70), 18, 102);
  doc.text(`Rs. ${payment.amount.toLocaleString('en-IN')}`, 160, 102);

  doc.line(14, 114, 196, 114);

  // Total
  doc.setFontSize(12);
  doc.text('Total Amount:', 120, 126);
  doc.text(`Rs. ${payment.amount.toLocaleString('en-IN')}`, 160, 126);

  if (business.upiId) {
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(`UPI ID: ${business.upiId}`, 14, 145);
  }

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text('Generated via DukaanPlus — Digital Business Management Platform', 14, 275);

  doc.save(`${payment.invoiceNumber}-${slugify(business.name)}.pdf`);
}

// Offline-safe crisp SVG placeholder illustration generator
export function makeSvgIllustration(label: string, bgHex: string, emoji: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="280" viewBox="0 0 400 280">
    <rect width="400" height="280" rx="20" fill="${bgHex}" />
    <circle cx="200" cy="120" r="56" fill="white" fill-opacity="0.7" />
    <text x="200" y="138" font-size="54" text-anchor="middle" font-family="Segoe UI Emoji, Apple Color Emoji, sans-serif">${emoji}</text>
    <text x="200" y="218" font-size="20" font-weight="600" fill="#1e293b" text-anchor="middle" font-family="Inter, sans-serif">${label.replace(/&/g, '&amp;')}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Compact UTF-8 safe base64url encoder/decoder for cross-device QR/link sharing in Local Demo Mode
function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

const stripDataUrl = (url: string) => (url.startsWith('data:') ? '' : url);

const SEEDED_BUSINESS_IDS = new Set([
  'biz-sharma-kirana',
  'biz-glow-grace',
  'biz-quickfix-care',
]);

export function getShareableStorePath(
  biz: BusinessWorkspaceData,
  isFirebaseLive: boolean
): string {
  const basePath = `/store/${biz.profile.slug}`;
  if (isFirebaseLive || SEEDED_BUSINESS_IDS.has(biz.profile.id)) {
    return basePath;
  }
  return `${basePath}?s=${encodeStoreSnapshot(biz)}`;
}

export function getShareableStoreUrl(
  biz: BusinessWorkspaceData,
  isFirebaseLive: boolean
): string {
  return `${window.location.origin}${getShareableStorePath(biz, isFirebaseLive)}`;
}

export function encodeStoreSnapshot(biz: BusinessWorkspaceData): string {
  const payload = {
    p: {
      id: biz.profile.id,
      slug: biz.profile.slug,
      n: biz.profile.name,
      c: biz.profile.category,
      d: biz.profile.description,
      ph: biz.profile.phone,
      a: biz.profile.address,
      ct: biz.profile.city,
      oh: biz.profile.openingHours,
      tc: biz.profile.storefront.themeColor,
      pb: biz.profile.storefront.promoBanner,
      sp: biz.profile.storefront.showPromoBanner,
      sc: biz.profile.storefront.showCategoriesOrServices,
      sf: biz.profile.storefront.showContactSection,
      tp: biz.profile.storefront.template,
      lg: stripDataUrl(biz.profile.storefront.logoUrl),
      cv: stripDataUrl(biz.profile.storefront.coverUrl),
    },
    pr: biz.products.slice(0, 20).map((x) => ({
      id: x.id,
      n: x.name,
      c: x.category,
      sp: x.sellingPrice,
      st: x.stock,
      u: x.unit,
      img: stripDataUrl(x.image),
    })),
    ss: biz.salonServices.slice(0, 20).map((x) => ({
      id: x.id,
      n: x.name,
      pr: x.price,
      du: x.durationMinutes,
      d: x.description,
      img: stripDataUrl(x.image),
    })),
    st: biz.staff.slice(0, 15).map((x) => ({
      id: x.id,
      n: x.name,
      r: x.role,
      av: x.available,
    })),
    rs: biz.repairServices.slice(0, 20).map((x) => ({
      id: x.id,
      n: x.name,
      ep: x.estimatedPrice,
      et: x.estimatedTime,
      d: x.description,
    })),
  };
  return toBase64Url(JSON.stringify(payload));
}

export function decodeStoreSnapshot(token: string): BusinessWorkspaceData | null {
  try {
    const raw = JSON.parse(fromBase64Url(token));
    const p = raw.p;
    if (!p?.id || !p?.slug || !p?.n || !p?.c) return null;
    const emoji = p.c === 'grocery' ? '🛒' : p.c === 'salon' ? '💇‍♀️' : '🔧';

    return {
      profile: {
        id: p.id,
        ownerId: 'shared-storefront',
        slug: p.slug,
        name: p.n,
        category: p.c,
        description: p.d || '',
        phone: p.ph || '',
        email: '',
        address: p.a || '',
        city: p.ct || '',
        openingHours: p.oh || '9:00 AM - 9:00 PM',
        createdAt: getTodayISO(),
        storefront: {
          template: p.tp || 'modern',
          logoUrl: p.lg || makeSvgIllustration(String(p.n).slice(0, 2).toUpperCase(), '#e0f2fe', emoji),
          coverUrl: p.cv || makeSvgIllustration(p.n, '#eff6ff', emoji),
          themeColor: p.tc || '#2563eb',
          accentColor: '#059669',
          promoBanner: p.pb || '',
          showPromoBanner: Boolean(p.sp),
          showCategoriesOrServices: p.sc !== false,
          showContactSection: p.sf !== false,
          published: true,
        },
      },
      groceryCategories: Array.from(new Set((raw.pr || []).map((x: { c: string }) => x.c))).map(
        (name, idx) => ({ id: `cat-s-${idx}`, name: String(name) })
      ),
      products: (raw.pr || []).map(
        (x: { id: string; n: string; c: string; sp: number; st: number; u: string; img?: string }) => ({
          id: x.id,
          name: x.n,
          category: x.c || 'General',
          sellingPrice: Number(x.sp) || 0,
          purchasePrice: Number(x.sp) || 0,
          stock: Number(x.st) || 0,
          minStock: 5,
          unit: x.u || '1 unit',
          image: x.img || makeSvgIllustration(x.n.slice(0, 14), '#ecfdf5', '🛒'),
        })
      ),
      orders: [],
      suppliers: [],
      salonServices: (raw.ss || []).map(
        (x: { id: string; n: string; pr: number; du: number; d: string; img?: string }) => ({
          id: x.id,
          name: x.n,
          price: Number(x.pr) || 0,
          durationMinutes: Number(x.du) || 30,
          description: x.d || '',
          image: x.img || makeSvgIllustration(x.n.slice(0, 14), '#dbeafe', '💇‍♀️'),
        })
      ),
      staff: (raw.st || []).map((x: { id: string; n: string; r: string; av: boolean }) => ({
        id: x.id,
        name: x.n,
        role: x.r || 'Specialist',
        phone: '',
        available: x.av !== false,
        workingHours: '10:00 - 20:00',
        offDays: [],
      })),
      appointments: [],
      salonWorkingHours: { start: '09:00', end: '21:00', holidays: [] },
      repairServices: (raw.rs || []).map(
        (x: { id: string; n: string; ep: string; et: string; d: string }) => ({
          id: x.id,
          name: x.n,
          estimatedPrice: x.ep || '₹500+',
          estimatedTime: x.et || 'Same Day',
          description: x.d || '',
        })
      ),
      repairs: [],
      customers: [],
      payments: [],
    };
  } catch {
    return null;
  }
}
