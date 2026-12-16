import React from 'react';
import {
  Users,
  ShoppingCart,
  DollarSign,
  TrendingUp,
  BarChart3,
  Plus,
  Search,
  Package,
  Clock,
  ArrowLeft,
  Trash2,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatPrice } from '../lib/utils';
import { Order, OrderStatus, Restaurant, Review, User } from '../types';
import { useStore } from '../store/useStore';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';

interface AdminOverview {
  stats: {
    totalRevenue: number;
    activeOrdersCount: number;
    totalUsers: number;
    avgRating: number;
  };
  orders: Order[];
  restaurants: Restaurant[];
  users: User[];
  reviews: Review[];
}

const ORDER_STATUSES: OrderStatus[] = [
  'Order Placed',
  'Preparing',
  'Out for Delivery',
  'Arrived',
  'Completed',
  'Cancelled',
];

export const AdminDashboard = () => {
  const { user, notify, refreshRestaurants } = useStore();
  const [activeTab, setActiveTab] = React.useState<'Analytics' | 'Restaurants' | 'Menu Items' | 'Users' | 'Orders'>('Analytics');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [data, setData] = React.useState<AdminOverview | null>(null);
  const [showCreateModal, setShowCreateModal] = React.useState<'restaurant' | 'dish' | null>(null);

  // New Restaurant fields
  const [restName, setRestName] = React.useState('');
  const [restCategory, setRestCategory] = React.useState('Fusion');
  const [restNeighborhood, setRestNeighborhood] = React.useState('Midtown');
  const [restFee, setRestFee] = React.useState('2.00');

  // New Dish fields
  const [dishRestId, setDishRestId] = React.useState('r1');
  const [dishName, setDishName] = React.useState('');
  const [dishCategory, setDishCategory] = React.useState('Asian');
  const [dishPrice, setDishPrice] = React.useState('22.00');
  const [dishDesc, setDishDesc] = React.useState('');

  const loadOverview = React.useCallback(async () => {
    try {
      const res = await fetch('/api/admin/overview');
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch {
      notify('Could not load admin metrics', 'error');
    }
  }, [notify]);

  React.useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Status update failed');
      notify(`Updated ${orderId} → ${status}`, 'success');
      loadOverview();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleCreateRestaurant = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/restaurants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: restName,
          categories: [restCategory],
          neighborhood: restNeighborhood,
          deliveryFee: Number(restFee),
        }),
      });
      if (!res.ok) throw new Error('Failed to create restaurant');
      setRestName('');
      setShowCreateModal(null);
      notify('Partner restaurant added!', 'success');
      await Promise.all([loadOverview(), refreshRestaurants()]);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleCreateDish = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/restaurants/${dishRestId}/menu`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: dishName,
          category: dishCategory,
          price: Number(dishPrice),
          description: dishDesc,
        }),
      });
      if (!res.ok) throw new Error('Failed to add dish');
      setDishName('');
      setDishDesc('');
      setShowCreateModal(null);
      notify('Dish added to menu!', 'success');
      await Promise.all([loadOverview(), refreshRestaurants()]);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleDeleteDish = async (restaurantId: string, itemId: string) => {
    try {
      const res = await fetch(`/api/restaurants/${restaurantId}/menu/${itemId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to remove dish');
      notify('Dish removed', 'info');
      await Promise.all([loadOverview(), refreshRestaurants()]);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const orders = (data?.orders || []).filter(
    (o) =>
      !q ||
      o.id.toLowerCase().includes(q) ||
      (o.customerName || '').toLowerCase().includes(q) ||
      (o.restaurantName || '').toLowerCase().includes(q)
  );
  const restaurants = (data?.restaurants || []).filter(
    (r) => !q || r.name.toLowerCase().includes(q) || r.neighborhood.toLowerCase().includes(q)
  );
  const usersList = (data?.users || []).filter(
    (u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
  );

  const revenueChartData = React.useMemo(() => {
    const base = [
      { name: 'Mon', revenue: 420 },
      { name: 'Tue', revenue: 580 },
      { name: 'Wed', revenue: 690 },
      { name: 'Thu', revenue: 740 },
      { name: 'Fri', revenue: 1120 },
      { name: 'Sat', revenue: 1450 },
      { name: 'Today', revenue: Math.round(data?.stats.totalRevenue || 0) },
    ];
    return base;
  }, [data?.stats.totalRevenue]);

  const statCards = [
    { name: 'Platform Revenue', value: formatPrice(data?.stats.totalRevenue || 0), icon: DollarSign },
    { name: 'Active Orders', value: String(data?.stats.activeOrdersCount ?? 0), icon: ShoppingCart },
    { name: 'Registered Users', value: String(data?.stats.totalUsers ?? 0), icon: Users },
    { name: 'Avg. Rating', value: String(data?.stats.avgRating ?? 4.8), icon: TrendingUp },
  ];

  return (
    <div className="min-h-screen bg-[#0a0504] text-white">
      <nav className="flex flex-wrap items-center justify-between gap-4 px-6 md:px-8 py-5 border-b border-white/10 bg-[#0f0705]">
        <div className="flex flex-wrap items-center gap-6">
          <Link to="/" className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/75 hover:text-white" aria-label="Back to storefront">
            <ArrowLeft size={18} />
          </Link>
          <span className="font-display text-2xl font-bold text-primary">
            CraveFlow <span className="text-white">Admin</span>
          </span>
          <div className="flex flex-wrap gap-4 items-center">
            {(['Analytics', 'Orders', 'Restaurants', 'Menu Items', 'Users'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setActiveTab(m)}
                className={`text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full transition-colors ${
                  activeTab === m ? 'bg-primary text-white' : 'text-white/60 hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/45" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-xl py-2 pl-9 pr-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder="Search orders, menus, users..."
            />
          </div>
          {user && (
            <img src={user.avatar} alt={user.name} className="w-9 h-9 rounded-full border border-primary/30" />
          )}
        </div>
      </nav>

      <div className="max-w-[1500px] mx-auto px-6 md:px-8 py-10 space-y-10">
        <div className="flex flex-wrap justify-between items-end gap-4">
          <div>
            <h1 className="font-display text-4xl mb-1">{activeTab}</h1>
            <p className="text-white/60 text-sm">Live data from CraveFlow partner kitchens and customer orders.</p>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShowCreateModal('restaurant')}
              className="px-5 py-3 glass-panel rounded-xl font-bold text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-white/10"
            >
              <Plus size={15} /> Add Restaurant
            </button>
            <button
              type="button"
              onClick={() => setShowCreateModal('dish')}
              className="px-5 py-3 coral-gradient rounded-xl font-bold text-xs uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-primary/20"
            >
              <Plus size={15} /> Add Dish
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {statCards.map((stat) => (
            <div key={stat.name} className="glass-panel p-6 rounded-3xl border border-white/10">
              <div className="flex justify-between items-start mb-3">
                <div className="p-3 bg-white/5 rounded-2xl text-primary">
                  <stat.icon size={22} />
                </div>
              </div>
              <p className="text-white/55 font-bold text-xs uppercase tracking-widest mb-1">{stat.name}</p>
              <h3 className="text-3xl font-display font-bold">{stat.value}</h3>
            </div>
          ))}
        </div>

        {activeTab === 'Analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 glass-panel p-8 rounded-[36px] border border-white/10">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-display text-2xl flex items-center gap-3">
                  <BarChart3 className="text-primary" /> Revenue Trend
                </h3>
              </div>
              <div className="h-[320px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueChartData}>
                    <defs>
                      <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#b51c01" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#b51c01" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="name" stroke="#907069" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis
                      stroke="#907069"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => `$${val}`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f0705',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#b51c01"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#colorRev)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-panel p-8 rounded-[36px] border border-white/10">
              <h3 className="font-display text-2xl mb-6 flex items-center gap-3">
                <Clock className="text-primary" /> Recent Reviews &amp; Orders
              </h3>
              <div className="space-y-4">
                {orders.slice(0, 5).map((o) => (
                  <div key={o.id} className="flex items-center justify-between p-3 rounded-2xl bg-white/5">
                    <div>
                      <p className="text-sm font-bold">{o.customerName || 'Guest'}</p>
                      <p className="text-xs text-white/55">
                        {o.id} • {o.restaurantName}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-primary">{formatPrice(o.total)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {(activeTab === 'Analytics' || activeTab === 'Orders') && (
          <div className="glass-panel rounded-[36px] border border-white/10 overflow-hidden">
            <div className="px-8 py-6 border-b border-white/10 flex justify-between items-center">
              <h3 className="font-display text-2xl flex items-center gap-3">
                <Package className="text-primary" /> Live Orders ({orders.length})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-white/50 text-[11px] font-bold uppercase tracking-widest border-b border-white/10">
                    <th className="px-6 py-4">Order ID</th>
                    <th className="px-6 py-4">Customer</th>
                    <th className="px-6 py-4">Restaurant</th>
                    <th className="px-6 py-4">Amount</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {orders.map((row) => (
                    <tr key={row.id} className="hover:bg-white/[0.02]">
                      <td className="px-6 py-4 font-mono text-primary font-bold">{row.id}</td>
                      <td className="px-6 py-4 font-semibold">{row.customerName || 'Customer'}</td>
                      <td className="px-6 py-4 text-white/75">{row.restaurantName}</td>
                      <td className="px-6 py-4 font-bold">{formatPrice(row.total)}</td>
                      <td className="px-6 py-4">
                        <select
                          value={row.status}
                          aria-label={`Change status for order ${row.id}`}
                          onChange={(e) => handleStatusChange(row.id, e.target.value as OrderStatus)}
                          className="bg-[#1a0d0a] border border-white/15 rounded-xl px-3 py-1.5 text-xs font-bold text-white outline-none"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'Restaurants' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {restaurants.map((r) => (
              <div key={r.id} className="glass-panel p-6 rounded-3xl border border-white/10 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-display text-xl font-bold">{r.name}</h4>
                    <p className="text-xs text-white/60">
                      {r.neighborhood} • {r.categories.join(', ')}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-primary">{r.rating}★</span>
                </div>
                <p className="text-xs text-white/70">{r.description}</p>
                <div className="text-xs text-white/55 flex justify-between pt-2 border-t border-white/10">
                  <span>{r.menu.length} menu items</span>
                  <span>{r.deliveryFee === 0 ? 'Free delivery' : formatPrice(r.deliveryFee)}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Menu Items' && (
          <div className="space-y-6">
            {restaurants.map((r) => (
              <div key={r.id} className="glass-panel p-6 rounded-3xl border border-white/10 space-y-4">
                <h3 className="font-display text-xl font-bold text-primary-fixed">{r.name}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {r.menu.map((item) => (
                    <div key={item.id} className="p-4 rounded-2xl bg-white/5 border border-white/10 flex justify-between items-start gap-3">
                      <div>
                        <p className="font-bold text-sm">{item.name}</p>
                        <p className="text-xs text-white/55">
                          {item.category} • {formatPrice(item.price)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteDish(r.id, item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="p-2 text-white/40 hover:text-red-400"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Users' && (
          <div className="glass-panel rounded-3xl border border-white/10 overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="text-white/50 text-[11px] font-bold uppercase tracking-widest border-b border-white/10">
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {usersList.map((u) => (
                  <tr key={u.id}>
                    <td className="px-6 py-4 font-bold">{u.name}</td>
                    <td className="px-6 py-4 text-white/70">{u.email}</td>
                    <td className="px-6 py-4 uppercase text-xs font-bold text-primary">{u.role}</td>
                    <td className="px-6 py-4">{u.points ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Restaurant / Dish Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowCreateModal(null)}
        >
          <div
            className="w-full max-w-md bg-[#160b08] border border-white/15 rounded-3xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl">
                {showCreateModal === 'restaurant' ? 'Add Partner Restaurant' : 'Add Menu Dish'}
              </h3>
              <button type="button" onClick={() => setShowCreateModal(null)} className="text-white/60 hover:text-white">
                <X size={18} />
              </button>
            </div>

            {showCreateModal === 'restaurant' ? (
              <form onSubmit={handleCreateRestaurant} className="space-y-3">
                <input
                  type="text"
                  required
                  placeholder="Restaurant name"
                  value={restName}
                  onChange={(e) => setRestName(e.target.value)}
                  className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Primary category (e.g. Pizza, Asian)"
                  value={restCategory}
                  onChange={(e) => setRestCategory(e.target.value)}
                  className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white outline-none"
                />
                <input
                  type="text"
                  placeholder="Neighborhood"
                  value={restNeighborhood}
                  onChange={(e) => setRestNeighborhood(e.target.value)}
                  className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white outline-none"
                />
                <input
                  type="number"
                  step="0.5"
                  placeholder="Delivery fee"
                  value={restFee}
                  onChange={(e) => setRestFee(e.target.value)}
                  className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white outline-none"
                />
                <button type="submit" className="w-full py-3 coral-gradient rounded-full font-bold">
                  Create Restaurant
                </button>
              </form>
            ) : (
              <form onSubmit={handleCreateDish} className="space-y-3">
                <select
                  value={dishRestId}
                  onChange={(e) => setDishRestId(e.target.value)}
                  className="w-full p-3 bg-[#1a0d0a] border border-white/10 rounded-xl text-white outline-none"
                >
                  {(data?.restaurants || []).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Dish name"
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white outline-none"
                />
                <div className="flex gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Category"
                    value={dishCategory}
                    onChange={(e) => setDishCategory(e.target.value)}
                    className="flex-1 p-3 bg-white/5 border border-white/10 rounded-xl text-white outline-none"
                  />
                  <input
                    type="number"
                    step="0.5"
                    required
                    placeholder="Price"
                    value={dishPrice}
                    onChange={(e) => setDishPrice(e.target.value)}
                    className="w-28 p-3 bg-white/5 border border-white/10 rounded-xl text-white outline-none"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Dish description"
                  value={dishDesc}
                  onChange={(e) => setDishDesc(e.target.value)}
                  className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white outline-none"
                />
                <button type="submit" className="w-full py-3 coral-gradient rounded-full font-bold">
                  Add Dish
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
