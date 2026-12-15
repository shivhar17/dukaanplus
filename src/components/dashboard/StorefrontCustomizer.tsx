import React, { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Printer,
  QrCode,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { StorefrontConfig } from '../../types';
import { getShareableStorePath, getShareableStoreUrl, formatINR } from '../../utils/helpers';

const THEME_PRESETS = [
  { name: 'Emerald Fresh', color: '#059669' },
  { name: 'Royal Blue', color: '#2563eb' },
  { name: 'Indigo Pro', color: '#4f46e5' },
  { name: 'Teal Clean', color: '#0d9488' },
  { name: 'Warm Amber', color: '#d97706' },
];

export const StorefrontCustomizer: React.FC = () => {
  const { activeBusiness, updateStorefront, isFirestoreReady } = useApp();
  const qrContainerRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  if (!activeBusiness) return null;
  const { profile, products, salonServices, repairServices } = activeBusiness;
  const sf = profile.storefront;

  const baseStoreUrl = `${window.location.origin}/store/${profile.slug}`;
  const isCustomLocal = !isFirestoreReady && !['biz-sharma-kirana', 'biz-glow-grace', 'biz-quickfix-care'].includes(profile.id);
  const storeUrl = getShareableStoreUrl(activeBusiness, isFirestoreReady);
  const storePath = getShareableStorePath(activeBusiness, isFirestoreReady);

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(storeUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQR = () => {
    const canvas = qrContainerRef.current?.querySelector('canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `${profile.slug}-dukaanplus-qr.png`;
    a.click();
  };

  const handlePrintQR = () => {
    const canvas = qrContainerRef.current?.querySelector('canvas');
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`
      <html>
        <head><title>${profile.name} - QR Code</title></head>
        <body style="font-family: sans-serif; text-align: center; padding: 40px;">
          <h1 style="margin-bottom: 6px;">${profile.name}</h1>
          <p style="color: #475569; margin-bottom: 24px;">Scan to view ${
            profile.category === 'grocery'
              ? 'products & order online'
              : profile.category === 'salon'
              ? 'services & book appointment'
              : 'repair services & track status'
          }</p>
          <img src="${dataUrl}" width="260" height="260" style="border: 12px solid #f1f5f9; border-radius: 16px;" />
          <p style="margin-top: 20px; font-size: 13px; color: #64748b;">${storeUrl}</p>
          <p style="margin-top: 8px; font-size: 11px; color: #94a3b8;">Powered by DukaanPlus</p>
          <script>window.onload = () => { window.print(); }</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const handleSavePatch = (
    sfPatch: Partial<StorefrontConfig>,
    profPatch?: Partial<typeof profile>
  ) => {
    updateStorefront(profile.id, sfPatch, profPatch);
    setSavedMsg('Saved!');
    setTimeout(() => setSavedMsg(''), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Top Share + QR Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 grid lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Public Storefront Link
            </span>
            {sf.published ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 size={12} /> Published
              </span>
            ) : (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                Draft
              </span>
            )}
            {savedMsg && <span className="text-xs font-semibold text-emerald-600">{savedMsg}</span>}
          </div>

          <h2 className="text-xl font-bold text-slate-900">{profile.name}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <code className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700">
              {baseStoreUrl}
            </code>
            <button
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              <Copy size={14} /> {copied ? 'Copied!' : 'Copy Share Link'}
            </button>
            <a
              href={storePath}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
            >
              <ExternalLink size={14} /> Open Storefront
            </a>
          </div>
          {isCustomLocal && (
            <p className="text-[11px] text-slate-500">
              Cross-device tip: Copy Share Link and the QR code include your storefront snapshot so
              any phone or browser can open <strong>{profile.name}</strong> even without Firebase
              cloud sync.
            </p>
          )}
        </div>

        {/* QR Code Card */}
        <div className="lg:col-span-4 bg-slate-50 rounded-2xl border border-slate-200 p-4 flex items-center gap-4">
          <div ref={qrContainerRef} className="bg-white p-2 rounded-xl border border-slate-200 shrink-0">
            <QRCodeCanvas value={storeUrl} size={96} includeMargin />
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <QrCode size={14} className="text-blue-600" /> Shop QR Code
            </div>
            <p className="text-[11px] text-slate-500">
              Customers scan to{' '}
              {profile.category === 'grocery'
                ? 'view products & order'
                : profile.category === 'salon'
                ? 'book appointments'
                : 'submit & track repairs'}
              .
            </p>
            <div className="flex gap-1.5">
              <button
                onClick={handleDownloadQR}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold hover:bg-slate-100 cursor-pointer"
              >
                <Download size={12} /> PNG
              </button>
              <button
                onClick={handlePrintQR}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-semibold hover:bg-blue-700 cursor-pointer"
              >
                <Printer size={12} /> Print
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Customizer Controls + Live Preview */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Controls */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">Customize Public Storefront</h3>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={sf.published}
                onChange={(e) => handleSavePatch({ published: e.target.checked })}
                className="rounded"
              />
              Published
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Business Name</label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => handleSavePatch({}, { name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone / WhatsApp</label>
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => handleSavePatch({}, { phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={profile.description}
              onChange={(e) => handleSavePatch({}, { description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
              <input
                type="text"
                value={profile.address}
                onChange={(e) => handleSavePatch({}, { address: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Opening Hours</label>
              <input
                type="text"
                value={profile.openingHours}
                onChange={(e) => handleSavePatch({}, { openingHours: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Logo URL</label>
              <input
                type="text"
                value={sf.logoUrl}
                onChange={(e) => handleSavePatch({ logoUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cover Image URL</label>
              <input
                type="text"
                value={sf.coverUrl}
                onChange={(e) => handleSavePatch({ coverUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ready-Made Category Template
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['fresh', 'modern', 'classic'] as StorefrontConfig['template'][]).map((tpl) => (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => handleSavePatch({ template: tpl })}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
                    sf.template === tpl
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {tpl} Layout
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Theme Color</label>
            <div className="flex flex-wrap gap-2">
              {THEME_PRESETS.map((preset) => (
                <button
                  key={preset.color}
                  type="button"
                  onClick={() => handleSavePatch({ themeColor: preset.color })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                    sf.themeColor === preset.color ? 'border-slate-900 bg-slate-50' : 'border-slate-200'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full"
                    style={{ backgroundColor: preset.color }}
                  />
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Promotional Banner Text
            </label>
            <input
              type="text"
              value={sf.promoBanner}
              onChange={(e) => handleSavePatch({ promoBanner: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={sf.showPromoBanner}
                onChange={(e) => handleSavePatch({ showPromoBanner: e.target.checked })}
              />
              Promo Banner
            </label>
            <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={sf.showCategoriesOrServices}
                onChange={(e) => handleSavePatch({ showCategoriesOrServices: e.target.checked })}
              />
              Catalog Section
            </label>
            <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={sf.showContactSection}
                onChange={(e) => handleSavePatch({ showContactSection: e.target.checked })}
              />
              Contact Footer
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <input
              type="text"
              value={sf.instagramUrl || ''}
              onChange={(e) => handleSavePatch({ instagramUrl: e.target.value })}
              placeholder="Instagram Link (optional)"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <input
              type="text"
              value={sf.facebookUrl || ''}
              onChange={(e) => handleSavePatch({ facebookUrl: e.target.value })}
              placeholder="Facebook Link (optional)"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        </div>

        {/* Right Live Preview */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-4 py-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Eye size={14} /> Live Storefront Preview ({sf.template} template)
            </span>
            <span className="text-[11px] text-slate-500">/store/{profile.slug}</span>
          </div>

          <div className="p-4 space-y-4 bg-slate-50/50">
            {sf.showPromoBanner && sf.promoBanner && (
              <div
                className="px-4 py-2 rounded-xl text-white text-xs font-semibold text-center"
                style={{ backgroundColor: sf.themeColor }}
              >
                <Sparkles size={12} className="inline mr-1" /> {sf.promoBanner}
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="h-28 relative bg-slate-100">
                <img src={sf.coverUrl} alt="Cover" className="w-full h-full object-cover" />
              </div>
              <div className="p-4 flex items-center gap-3">
                <img
                  src={sf.logoUrl}
                  alt="Logo"
                  className="w-12 h-12 rounded-xl border border-slate-200 object-cover bg-white"
                />
                <div>
                  <h4 className="font-bold text-slate-900">{profile.name}</h4>
                  <p className="text-xs text-slate-500">
                    {profile.address}, {profile.city} • {profile.openingHours}
                  </p>
                </div>
              </div>
              <p className="px-4 pb-4 text-xs text-slate-600">{profile.description}</p>
            </div>

            {sf.showCategoriesOrServices && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                <h5 className="text-xs font-bold uppercase text-slate-500">
                  {profile.category === 'grocery'
                    ? 'Featured Products'
                    : profile.category === 'salon'
                    ? 'Salon Services'
                    : 'Repair Services'}
                </h5>
                <div className="grid grid-cols-2 gap-2.5">
                  {profile.category === 'grocery' &&
                    products.slice(0, 4).map((p) => (
                      <div key={p.id} className="p-2.5 rounded-xl border border-slate-200 flex items-center gap-2">
                        <img src={p.image} alt={p.name} className="w-9 h-9 rounded-lg object-cover" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-800 truncate">{p.name}</p>
                          <p className="text-xs font-bold" style={{ color: sf.themeColor }}>
                            {formatINR(p.sellingPrice)}
                          </p>
                        </div>
                      </div>
                    ))}
                  {profile.category === 'salon' &&
                    salonServices.slice(0, 4).map((s) => (
                      <div key={s.id} className="p-2.5 rounded-xl border border-slate-200">
                        <p className="text-xs font-semibold text-slate-800 truncate">{s.name}</p>
                        <p className="text-xs font-bold" style={{ color: sf.themeColor }}>
                          {formatINR(s.price)} • {s.durationMinutes}m
                        </p>
                      </div>
                    ))}
                  {profile.category === 'repair' &&
                    repairServices.slice(0, 4).map((s) => (
                      <div key={s.id} className="p-2.5 rounded-xl border border-slate-200">
                        <p className="text-xs font-semibold text-slate-800 truncate">{s.name}</p>
                        <p className="text-xs font-bold" style={{ color: sf.themeColor }}>
                          {s.estimatedPrice}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
