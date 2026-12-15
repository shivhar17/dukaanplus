import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit2,
  MessageCircle,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { GroceryProduct, OrderStatus, PaymentMethod } from '../../types';
import {
  buildWhatsAppLink,
  formatINR,
  getShareableStoreUrl,
  getTodayISO,
  makeSvgIllustration,
} from '../../utils/helpers';

interface GroceryDashboardProps {
  activeTab: string;
  onNavigateTab: (tab: string) => void;
}

export const GroceryDashboard: React.FC<GroceryDashboardProps> = ({
  activeTab,
  onNavigateTab,
}) => {
  const {
    activeBusiness,
    isFirestoreReady,
    addProduct,
    updateProduct,
    deleteProduct,
    addGroceryCategory,
    createGroceryOrder,
    updateOrderStatus,
    addSupplier,
  } = useApp();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<GroceryProduct | null>(null);
  const [showOrderModal, setShowOrderModal] = useState(false);

  // Product Form State
  const [pName, setPName] = useState('');
  const [pImage, setPImage] = useState('');
  const [pCategory, setPCategory] = useState('Staples & Grains');
  const [pSell, setPSell] = useState('');
  const [pBuy, setPBuy] = useState('');
  const [pStock, setPStock] = useState('');
  const [pMinStock, setPMinStock] = useState('5');
  const [pUnit, setPUnit] = useState('1 unit');
  const [pBarcode, setPBarcode] = useState('');

  // Quick Order Form State
  const [oCustName, setOCustName] = useState('');
  const [oCustPhone, setOCustPhone] = useState('');
  const [oFulfillment, setOFulfillment] = useState<'Pickup' | 'Delivery'>('Pickup');
  const [oPaymentMethod, setOPaymentMethod] = useState<PaymentMethod>('Cash');
  const [oProductId, setOProductId] = useState('');
  const [oQty, setOQty] = useState(1);

  // Category & Supplier Form
  const [newCatName, setNewCatName] = useState('');
  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supCat, setSupCat] = useState('Staples & Grains');
  const [supBalance, setSupBalance] = useState('0');

  if (!activeBusiness) return null;
  const { profile, products, orders, groceryCategories, suppliers } = activeBusiness;

  const today = getTodayISO();
  const todaysOrders = orders.filter((o) => o.createdAt === today && o.status !== 'Cancelled');
  const todaysSales = todaysOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const todaysCollected = todaysOrders
    .filter((o) => o.paymentStatus === 'Paid')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const todaysPending = todaysSales - todaysCollected;
  const totalSalesAllTime = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const totalCollectedAllTime = orders
    .filter((o) => o.status !== 'Cancelled' && o.paymentStatus === 'Paid')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingOrdersCount = orders.filter((o) => o.status === 'Pending').length;
  const activeOrdersCount = orders.filter((o) =>
    ['Pending', 'Confirmed', 'Packed'].includes(o.status)
  ).length;
  const lowStockProducts = products.filter((p) => p.stock <= p.minStock);

  const openAddProduct = () => {
    setEditingProduct(null);
    setPName('');
    setPImage('');
    setPCategory(groceryCategories[0]?.name || 'Staples & Grains');
    setPSell('');
    setPBuy('');
    setPStock('');
    setPMinStock('5');
    setPUnit('1 pack');
    setPBarcode('');
    setShowProductModal(true);
  };

  const openEditProduct = (prod: GroceryProduct) => {
    setEditingProduct(prod);
    setPName(prod.name);
    setPImage(prod.image);
    setPCategory(prod.category);
    setPSell(String(prod.sellingPrice));
    setPBuy(String(prod.purchasePrice));
    setPStock(String(prod.stock));
    setPMinStock(String(prod.minStock));
    setPUnit(prod.unit);
    setPBarcode(prod.barcode || '');
    setShowProductModal(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: pName,
      image: pImage.trim() || makeSvgIllustration(pName.slice(0, 14), '#ecfdf5', '🛒'),
      category: pCategory,
      sellingPrice: Number(pSell) || 0,
      purchasePrice: Number(pBuy) || 0,
      stock: Number(pStock) || 0,
      minStock: Number(pMinStock) || 5,
      unit: pUnit || '1 unit',
      barcode: pBarcode.trim() || undefined,
    };

    if (editingProduct) {
      updateProduct(profile.id, { ...payload, id: editingProduct.id });
    } else {
      addProduct(profile.id, payload);
    }
    setShowProductModal(false);
  };

  const handleCreateQuickOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === (oProductId || products[0]?.id));
    if (!prod) return;
    const total = prod.sellingPrice * oQty;
    createGroceryOrder(profile.id, {
      customerName: oCustName,
      customerPhone: oCustPhone,
      fulfillment: oFulfillment,
      items: [{ productId: prod.id, name: prod.name, qty: oQty, price: prod.sellingPrice }],
      totalAmount: total,
      paymentMethod: oPaymentMethod,
      paymentStatus: oPaymentMethod === 'Pending' ? 'Pending' : 'Paid',
    });
    setOCustName('');
    setOCustPhone('');
    setOQty(1);
    setShowOrderModal(false);
  };

  const filteredProducts = products.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.barcode && p.barcode.includes(search));
    const matchCat = catFilter === 'All' || (catFilter === 'Low Stock' ? p.stock <= p.minStock : p.category === catFilter);
    return matchSearch && matchCat;
  });

  const storeUrl = getShareableStoreUrl(activeBusiness, isFirestoreReady);

  return (
    <div className="space-y-6">
      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Today&apos;s Sales</span>
                <TrendingUp size={18} className="text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{formatINR(todaysSales)}</p>
              <p className="text-xs text-emerald-600 mt-1">
                {formatINR(todaysCollected)} paid • {formatINR(todaysPending)} pending
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Total Orders</span>
                <ShoppingBag size={18} className="text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{orders.length}</p>
              <p className="text-xs text-slate-500 mt-1">
                {pendingOrdersCount} new pending • {activeOrdersCount} active
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Total Products</span>
                <Package size={18} className="text-indigo-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{products.length}</p>
              <p className="text-xs text-slate-500 mt-1">{groceryCategories.length} categories</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Low Stock Alerts</span>
                <AlertTriangle
                  size={18}
                  className={lowStockProducts.length > 0 ? 'text-amber-500' : 'text-emerald-600'}
                />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{lowStockProducts.length}</p>
              <p className="text-xs text-amber-600 mt-1">
                {lowStockProducts.length > 0 ? 'Needs restocking soon' : 'All items well stocked'}
              </p>
            </div>
          </div>

          {/* Low Stock Alert Strip */}
          {lowStockProducts.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle size={20} className="text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-sm text-amber-900">
                    Low Stock Alert ({lowStockProducts.length} items)
                  </h3>
                  <p className="text-xs text-amber-800 mt-0.5">
                    {lowStockProducts.map((p) => `${p.name} (${p.stock} left)`).join(' • ')}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setCatFilter('Low Stock');
                  onNavigateTab('products');
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
              >
                Review Inventory
              </button>
            </div>
          )}

          {/* Recent Orders & Quick Actions */}
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-900">Recent Orders</h3>
                <button
                  onClick={() => onNavigateTab('orders')}
                  className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  View All →
                </button>
              </div>
              <div className="space-y-3">
                {orders.slice(0, 4).map((o) => (
                  <div
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/70"
                  >
                    <div>
                      <p className="font-semibold text-sm text-slate-900">
                        {o.orderNumber} — {o.customerName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {o.items.length} items • {o.fulfillment} • {o.createdAt}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-sm text-slate-900">{formatINR(o.totalAmount)}</span>
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                          o.status === 'Completed'
                            ? 'bg-emerald-100 text-emerald-700'
                            : o.status === 'Cancelled'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {o.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h3 className="font-bold text-slate-900">Quick Shop Actions</h3>
              <button
                onClick={openAddProduct}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus size={16} /> Add New Product
              </button>
              <button
                onClick={() => setShowOrderModal(true)}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingBag size={16} /> Create Quick Bill / Order
              </button>
              <a
                href={buildWhatsAppLink(
                  '',
                  `Welcome to ${profile.name}! Browse our fresh grocery catalog and place your order online here: ${storeUrl}`
                )}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 px-4 rounded-xl bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 text-sm font-semibold flex items-center justify-center gap-2"
              >
                <MessageCircle size={16} /> Share Catalog on WhatsApp
              </a>
            </div>
          </div>
        </>
      )}

      {/* PRODUCTS & INVENTORY TAB */}
      {activeTab === 'products' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Product &amp; Inventory Management</h2>
              <p className="text-xs text-slate-500">
                Stock automatically deducts when an order is marked Completed.
              </p>
            </div>
            <button
              onClick={openAddProduct}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer self-start"
            >
              <Plus size={16} /> Add Product
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by product name or barcode..."
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="All">All Categories</option>
              <option value="Low Stock">Low Stock Only ({lowStockProducts.length})</option>
              {groceryCategories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                  <th className="py-3 px-2">Product</th>
                  <th className="py-3 px-2">Category</th>
                  <th className="py-3 px-2">Sell / Buy</th>
                  <th className="py-3 px-2">Stock</th>
                  <th className="py-3 px-2">Barcode</th>
                  <th className="py-3 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => {
                  const isLow = p.stock <= p.minStock;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-2">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.image}
                            alt={p.name}
                            className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                          />
                          <div>
                            <p className="font-semibold text-slate-900">{p.name}</p>
                            <p className="text-xs text-slate-500">{p.unit}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-slate-600">{p.category}</td>
                      <td className="py-3 px-2">
                        <span className="font-semibold text-slate-900">{formatINR(p.sellingPrice)}</span>
                        <span className="text-xs text-slate-400 block">Buy: {formatINR(p.purchasePrice)}</span>
                      </td>
                      <td className="py-3 px-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            isLow
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {p.stock} {isLow && `(Min ${p.minStock})`}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-xs text-slate-500 font-mono">
                        {p.barcode || '—'}
                      </td>
                      <td className="py-3 px-2 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openEditProduct(p)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-600 cursor-pointer"
                            title="Edit product"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            onClick={() => deleteProduct(profile.id, p.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                            title="Delete product"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500">Today&apos;s Orders Value ({todaysOrders.length})</p>
              <p className="text-xl font-bold text-slate-900 mt-1">{formatINR(todaysSales)}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500">Total Collected (All Orders)</p>
              <p className="text-xl font-bold text-emerald-700 mt-1">
                {formatINR(totalCollectedAllTime)}
              </p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500">Pending Collection</p>
              <p className="text-xl font-bold text-amber-600 mt-1">
                {formatINR(totalSalesAllTime - totalCollectedAllTime)}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Order Management &amp; Sales History
                </h2>
                <p className="text-xs text-slate-500">
                  Storefront and counter orders appear here live. Marking an order Completed deducts
                  product stock &amp; marks payment Paid.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value as 'All' | OrderStatus)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                >
                  <option value="All">All Statuses ({orders.length})</option>
                  {(['Pending', 'Confirmed', 'Packed', 'Completed', 'Cancelled'] as OrderStatus[]).map(
                    (s) => (
                      <option key={s} value={s}>
                        {s} ({orders.filter((o) => o.status === s).length})
                      </option>
                    )
                  )}
                </select>
                <button
                  onClick={() => setShowOrderModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer self-start"
                >
                  <Plus size={16} /> New Counter Order
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {orders
                .filter((o) => orderStatusFilter === 'All' || o.status === orderStatusFilter)
                .map((o) => (
                  <div
                    key={o.id}
                    className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      o.status === 'Pending'
                        ? 'border-blue-200 bg-blue-50/30'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900">{o.orderNumber}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                          {o.fulfillment}
                        </span>
                        <span className="text-[11px] text-slate-500">{o.createdAt}</span>
                        {o.status === 'Pending' && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-semibold">
                            New Order
                          </span>
                        )}
                        {o.stockDeducted && (
                          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                            <CheckCircle2 size={11} /> Stock Updated
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-700">
                        Customer: <span className="font-semibold">{o.customerName}</span> (
                        {o.customerPhone})
                        {o.customerCode && (
                          <span className="ml-1.5 font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                            {o.customerCode}
                          </span>
                        )}
                        {o.customerAddress ? ` • ${o.customerAddress}` : ''}
                      </p>
                      <p className="text-xs text-slate-500">
                        Items: {o.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-right mr-2">
                        <p className="font-bold text-slate-900">{formatINR(o.totalAmount)}</p>
                        <p className="text-[11px] text-slate-500">
                          {o.paymentMethod} • {o.paymentStatus}
                        </p>
                      </div>

                      <select
                        value={o.status}
                        onChange={(e) =>
                          updateOrderStatus(profile.id, o.id, e.target.value as OrderStatus)
                        }
                        className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                      >
                        {(
                          ['Pending', 'Confirmed', 'Packed', 'Completed', 'Cancelled'] as OrderStatus[]
                        ).map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>

                      <a
                        href={buildWhatsAppLink(
                          o.customerPhone,
                          `Hello ${o.customerName}, your order ${o.orderNumber} (${formatINR(
                            o.totalAmount
                          )}) at ${profile.name} is currently: ${o.status}. Thank you for shopping with us!`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 text-xs font-semibold"
                      >
                        <MessageCircle size={14} /> WhatsApp
                      </a>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* CATEGORIES & SUPPLIERS TAB */}
      {activeTab === 'suppliers' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Product Categories</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCatName.trim()) return;
                addGroceryCategory(profile.id, newCatName);
                setNewCatName('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New category e.g. Fresh Vegetables"
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
              >
                Add
              </button>
            </form>
            <div className="space-y-2">
              {groceryCategories.map((c) => {
                const count = products.filter((p) => p.category === c.name).length;
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/70"
                  >
                    <span className="font-medium text-sm text-slate-800">{c.name}</span>
                    <span className="text-xs font-semibold text-slate-500">{count} products</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Truck size={20} className="text-blue-600" />
              <h3 className="text-lg font-bold text-slate-900">Supplier Management</h3>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!supName.trim()) return;
                addSupplier(profile.id, {
                  name: supName,
                  phone: supPhone,
                  category: supCat,
                  lastSupplyDate: getTodayISO(),
                  pendingBalance: Number(supBalance) || 0,
                });
                setSupName('');
                setSupPhone('');
                setSupBalance('0');
              }}
              className="grid grid-cols-2 gap-2.5"
            >
              <input
                required
                type="text"
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                placeholder="Supplier Name"
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                required
                type="tel"
                value={supPhone}
                onChange={(e) => setSupPhone(e.target.value)}
                placeholder="Phone"
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="text"
                value={supCat}
                onChange={(e) => setSupCat(e.target.value)}
                placeholder="Supply Category"
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="number"
                value={supBalance}
                onChange={(e) => setSupBalance(e.target.value)}
                placeholder="Pending Balance ₹"
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <button
                type="submit"
                className="col-span-2 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
              >
                Add Supplier
              </button>
            </form>

            <div className="space-y-2">
              {suppliers.map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between"
                >
                  <div>
                    <p className="font-semibold text-sm text-slate-900">{s.name}</p>
                    <p className="text-xs text-slate-500">
                      {s.category} • Ph: {s.phone}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-slate-700">
                      Due: {formatINR(s.pendingBalance)}
                    </p>
                    <p className="text-[11px] text-slate-400">Last: {s.lastSupplyDate}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PRODUCT MODAL */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </h3>
            <form onSubmit={handleSaveProduct} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Product Name *</label>
                <input
                  required
                  type="text"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="e.g. Toor Dal (1 kg)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={pCategory}
                    onChange={(e) => setPCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    {groceryCategories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Unit</label>
                  <input
                    type="text"
                    value={pUnit}
                    onChange={(e) => setPUnit(e.target.value)}
                    placeholder="e.g. 1 kg pack"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    required
                    type="number"
                    value={pSell}
                    onChange={(e) => setPSell(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Purchase Price (₹) *
                  </label>
                  <input
                    required
                    type="number"
                    value={pBuy}
                    onChange={(e) => setPBuy(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Available Stock *
                  </label>
                  <input
                    required
                    type="number"
                    value={pStock}
                    onChange={(e) => setPStock(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Min Stock</label>
                  <input
                    required
                    type="number"
                    value={pMinStock}
                    onChange={(e) => setPMinStock(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Barcode (Opt)
                  </label>
                  <input
                    type="text"
                    value={pBarcode}
                    onChange={(e) => setPBarcode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Image URL (Optional — auto-generates clean illustration if blank)
                </label>
                <input
                  type="text"
                  value={pImage}
                  onChange={(e) => setPImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK ORDER MODAL */}
      {showOrderModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Create Counter / Phone Order</h3>
            <form onSubmit={handleCreateQuickOrder} className="space-y-3">
              <input
                required
                type="text"
                value={oCustName}
                onChange={(e) => setOCustName(e.target.value)}
                placeholder="Customer Name"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                required
                type="tel"
                value={oCustPhone}
                onChange={(e) => setOCustPhone(e.target.value)}
                placeholder="Customer Mobile"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={oProductId || products[0]?.id || ''}
                  onChange={(e) => setOProductId(e.target.value)}
                  className="col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatINR(p.sellingPrice)})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={oQty}
                  onChange={(e) => setOQty(Math.max(1, Number(e.target.value)))}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={oFulfillment}
                  onChange={(e) => setOFulfillment(e.target.value as 'Pickup' | 'Delivery')}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="Pickup">Store Pickup</option>
                  <option value="Delivery">Home Delivery</option>
                </select>
                <select
                  value={oPaymentMethod}
                  onChange={(e) => setOPaymentMethod(e.target.value as PaymentMethod)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Pending">Pay Later (Pending)</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowOrderModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold cursor-pointer"
                >
                  Create Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
