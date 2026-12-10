import { jsPDF } from 'jspdf';
import type { BusinessProfile, PaymentTransaction } from '../types';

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
  const [h, m] = hhmm.split(':').map(Number);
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
  const estimatedTime = addMinutesToTime(timeSlot, delayMinutes);
  const [year, month, day] = dateISO.split('-').map(Number);
  const [h, m] = timeSlot.split(':').map(Number);
  const scheduled = new Date(year, month - 1, day, h, m, 0);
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
