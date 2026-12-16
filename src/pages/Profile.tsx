import React from 'react';
import {
  Package,
  MapPin,
  ChevronRight,
  Settings,
  LogOut,
  Award,
  Star,
  RotateCcw,
  Plus,
  X,
  Bike,
  CheckCircle2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { formatPrice } from '../lib/utils';
import { Address, Order, OrderStatus } from '../types';

const TRACKING_STEPS: OrderStatus[] = ['Order Placed', 'Preparing', 'Out for Delivery', 'Arrived', 'Completed'];

export const Profile = () => {
  const {
    user,
    orders,
    logout,
    updateOrderStatus,
    reorderFromOrder,
    setUser,
    refreshOrders,
    refreshRestaurants,
    markOrderRated,
    notify,
  } = useStore();
  const navigate = useNavigate();

  const [tab, setTab] = React.useState<'active' | 'history'>('active');
  const [selectedOrder, setSelectedOrder] = React.useState<Order | null>(null);
  const [showProfileModal, setShowProfileModal] = React.useState(false);
  const [showAddressModal, setShowAddressModal] = React.useState(false);
  const [reviewOrder, setReviewOrder] = React.useState<Order | null>(null);

  // Edit Profile fields
  const [editName, setEditName] = React.useState(user?.name || '');
  const [editEmail, setEditEmail] = React.useState(user?.email || '');

  // Add Address fields
  const [addrLabel, setAddrLabel] = React.useState('Work');
  const [addrStreet, setAddrStreet] = React.useState('');
  const [addrUnit, setAddrUnit] = React.useState('');
  const [addrFloor, setAddrFloor] = React.useState('');

  // Review fields
  const [ratingVal, setRatingVal] = React.useState(5);
  const [reviewComment, setReviewComment] = React.useState('');

  React.useEffect(() => {
    refreshOrders();
  }, [refreshOrders]);

  React.useEffect(() => {
    if (selectedOrder) {
      const latest = orders.find((o) => o.id === selectedOrder.id);
      if (latest) setSelectedOrder(latest);
    }
  }, [orders, selectedOrder]);

  const activeOrders = orders.filter((o) =>
    ['Order Placed', 'Preparing', 'Out for Delivery', 'Arrived'].includes(o.status)
  );
  const historyOrders = orders.filter((o) => ['Completed', 'Cancelled'].includes(o.status));
  const displayedOrders = tab === 'active' ? activeOrders : historyOrders;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName, email: editEmail }),
      });
      if (!res.ok) throw new Error('Failed to update profile');
      const updated = await res.json();
      setUser(updated);
      setShowProfileModal(false);
      notify('Profile updated!', 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrStreet.trim()) return;
    const newAddr: Address = {
      id: `addr-${Date.now()}`,
      label: addrLabel.trim() || 'Other',
      street: addrStreet.trim(),
      unit: addrUnit.trim(),
      floor: addrFloor.trim(),
      isDefault: (user?.addresses || []).length === 0,
    };
    const nextAddresses = [...(user?.addresses || []), newAddr];
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addresses: nextAddresses }),
      });
      if (!res.ok) throw new Error('Failed to save address');
      const updated = await res.json();
      setUser(updated);
      setAddrStreet('');
      setAddrUnit('');
      setAddrFloor('');
      setShowAddressModal(false);
      notify('Address saved!', 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrder) return;
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: reviewOrder.id,
          rating: ratingVal,
          comment: reviewComment,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Could not submit review');
      }
      markOrderRated(reviewOrder.id);
      await refreshRestaurants();
      setReviewOrder(null);
      setReviewComment('');
      notify('Thank you for your review!', 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-8 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Sidebar Profile Info */}
        <div className="lg:col-span-1 space-y-8">
          <div className="glass-panel p-8 md:p-10 rounded-[40px] text-center border border-white/10 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-24 coral-gradient -translate-y-12 blur-2xl opacity-30" />

            <div className="relative inline-block mb-6">
              <div className="w-28 h-28 rounded-full border-4 border-primary/25 p-1">
                <img src={user?.avatar} alt={user?.name} className="w-full h-full rounded-full object-cover" />
              </div>
              {user?.isGold && (
                <div
                  title="CraveFlow Gold Member"
                  className="absolute bottom-0 right-0 p-2 bg-primary text-white rounded-full border-4 border-[#0f0705]"
                >
                  <Award size={18} />
                </div>
              )}
            </div>

            <h2 className="font-display text-2xl md:text-3xl text-white mb-1">{user?.name}</h2>
            <p className="text-white/60 text-sm mb-6">{user?.email}</p>

            <div className="flex gap-4 justify-center mb-8">
              <div className="bg-white/5 p-3 rounded-2xl border border-white/10 flex-1">
                <p className="text-[10px] text-white/55 font-bold uppercase tracking-widest mb-1">Points</p>
                <p className="text-xl font-bold text-primary">{user?.points ?? 0}</p>
              </div>
              <div className="bg-white/5 p-3 rounded-2xl border border-white/10 flex-1">
                <p className="text-[10px] text-white/55 font-bold uppercase tracking-widest mb-1">Orders</p>
                <p className="text-xl font-bold text-primary">{orders.length}</p>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setEditName(user?.name || '');
                  setEditEmail(user?.email || '');
                  setShowProfileModal(true);
                }}
                className="w-full py-3.5 glass-panel rounded-2xl border border-white/10 flex items-center gap-4 px-5 hover:bg-white/10 transition-all text-xs font-bold uppercase tracking-widest text-white"
              >
                <Settings size={17} /> Manage Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="w-full py-3.5 glass-panel rounded-2xl border border-white/10 flex items-center gap-4 px-5 hover:text-primary transition-all text-xs font-bold uppercase tracking-widest text-white/80"
              >
                <LogOut size={17} /> Sign Out
              </button>
            </div>
          </div>

          {/* Saved Locations */}
          <div className="glass-panel p-8 rounded-3xl border border-white/10">
            <h4 className="font-display text-xl text-white mb-4">Saved Locations</h4>
            <div className="space-y-3">
              {(user?.addresses || []).map((addr) => (
                <div key={addr.id} className="flex items-start gap-3 bg-white/5 p-4 rounded-2xl">
                  <MapPin size={18} className="text-primary mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <h5 className="font-bold text-sm text-white">{addr.label}</h5>
                    <p className="text-xs text-white/65">
                      {addr.street}
                      {addr.unit ? `, ${addr.unit}` : ''}
                    </p>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setShowAddressModal(true)}
                className="text-primary font-bold text-xs uppercase tracking-widest flex items-center gap-1.5 hover:translate-x-1 transition-transform pt-2"
              >
                <Plus size={14} /> Add New Location
              </button>
            </div>
          </div>
        </div>

        {/* Order History & Live Tracker */}
        <div className="lg:col-span-2 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-4xl text-white">Your Orders</h2>
            <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setTab('active')}
                className={`px-4 py-2 text-xs font-bold rounded-lg uppercase tracking-widest transition-all ${
                  tab === 'active' ? 'bg-primary text-white shadow-lg' : 'text-white/60 hover:text-white'
                }`}
              >
                Active ({activeOrders.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('history')}
                className={`px-4 py-2 text-xs font-bold rounded-lg uppercase tracking-widest transition-all ${
                  tab === 'history' ? 'bg-primary text-white shadow-lg' : 'text-white/60 hover:text-white'
                }`}
              >
                History ({historyOrders.length})
              </button>
            </div>
          </div>

          <div className="space-y-5">
            {displayedOrders.length === 0 && (
              <div className="glass-panel p-12 rounded-3xl text-center space-y-4">
                <p className="text-white/65">
                  {tab === 'active' ? 'No active orders right now.' : 'No past orders yet.'}
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/explore')}
                  className="px-6 py-3 coral-gradient rounded-full text-sm font-bold text-white"
                >
                  Browse Kitchens
                </button>
              </div>
            )}

            {displayedOrders.map((order) => (
              <div
                key={order.id}
                className="glass-panel p-6 rounded-[32px] border border-white/10 hover:border-primary/35 transition-all group space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-5">
                    <div className="w-14 h-14 bg-white/5 rounded-2xl flex items-center justify-center text-primary group-hover:bg-primary/20 transition-all shrink-0">
                      <Package size={28} />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-3 mb-1">
                        <h4 className="font-display text-xl text-white">{order.id}</h4>
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-white/10 ${
                            order.status === 'Completed'
                              ? 'text-green-400'
                              : order.status === 'Cancelled'
                              ? 'text-red-400'
                              : 'text-primary-fixed'
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>
                      <p className="text-white/60 text-sm">
                        {order.restaurantName || 'CraveFlow'} • {order.date} •{' '}
                        {order.items.reduce((s, i) => s + i.quantity, 0)} items
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 md:justify-end">
                    <div className="text-left md:text-right mr-2">
                      <p className="text-[10px] text-white/55 font-bold uppercase tracking-widest">Total</p>
                      <p className="text-xl font-bold text-white">{formatPrice(order.total)}</p>
                    </div>

                    {(['Order Placed', 'Preparing'] as OrderStatus[]).includes(order.status) && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, 'Cancelled')}
                        className="px-4 py-2 bg-red-600/80 hover:bg-red-600 text-white text-xs rounded-xl font-bold transition-colors"
                      >
                        Cancel
                      </button>
                    )}

                    {order.status === 'Completed' && !order.rated && (
                      <button
                        type="button"
                        onClick={() => {
                          setRatingVal(5);
                          setReviewComment('');
                          setReviewOrder(order);
                        }}
                        className="px-4 py-2 bg-amber-500/20 border border-amber-500/40 text-amber-200 text-xs rounded-xl font-bold hover:bg-amber-500/30 flex items-center gap-1"
                      >
                        <Star size={13} /> Rate
                      </button>
                    )}

                    {order.items.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          reorderFromOrder(order);
                          navigate('/cart');
                        }}
                        className="px-4 py-2 bg-white/5 border border-white/10 hover:bg-primary text-white text-xs rounded-xl font-bold flex items-center gap-1.5 transition-colors"
                      >
                        <RotateCcw size={13} /> Reorder
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      aria-label={`View details for order ${order.id}`}
                      className="p-3 glass-panel rounded-2xl border border-white/10 hover:bg-primary hover:border-primary text-white transition-all"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Order Tracking Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Order tracking for ${selectedOrder.id}`}
            className="w-full max-w-xl bg-[#160b08] border border-white/15 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-primary-fixed">Live Order Tracker</p>
                <h3 className="font-display text-2xl text-white">
                  {selectedOrder.id} • {selectedOrder.restaurantName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order tracker"
                className="p-2 rounded-full bg-white/5 text-white/70 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            {selectedOrder.status !== 'Cancelled' ? (
              <div className="space-y-3">
                <div className="flex justify-between text-xs text-white/65">
                  <span>Status: <strong className="text-white">{selectedOrder.status}</strong></span>
                  <span>ETA: <strong className="text-primary">{selectedOrder.eta || '25-35 min'}</strong></span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {TRACKING_STEPS.map((step, idx) => {
                    const currentIdx = TRACKING_STEPS.indexOf(selectedOrder.status);
                    const done = idx <= currentIdx;
                    return (
                      <div key={step} className="space-y-1.5">
                        <div className={`h-2 rounded-full ${done ? 'bg-primary' : 'bg-white/10'}`} />
                        <p className={`text-[10px] leading-tight ${done ? 'text-white font-semibold' : 'text-white/40'}`}>
                          {step}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-red-500/15 border border-red-500/30 text-sm text-red-200">
                This order was cancelled.
              </div>
            )}

            {selectedOrder.rider && selectedOrder.status !== 'Cancelled' && (
              <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/10">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedOrder.rider.image}
                    alt={selectedOrder.rider.name}
                    className="w-12 h-12 rounded-full bg-white/10"
                  />
                  <div>
                    <p className="font-bold text-white text-sm">{selectedOrder.rider.name}</p>
                    <p className="text-xs text-white/60 flex items-center gap-1">
                      <Bike size={12} className="text-primary" /> {selectedOrder.rider.vehicle || 'Express Courier'}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                  <Star size={12} className="fill-amber-300" /> {selectedOrder.rider.rating}
                </span>
              </div>
            )}

            <div className="space-y-2 border-t border-white/10 pt-4 text-sm">
              <p className="text-xs font-bold uppercase tracking-widest text-white/50">Items</p>
              {selectedOrder.items.map((item) => (
                <div key={item.cartKey || item.id} className="flex justify-between text-white/85">
                  <span>
                    {item.quantity}x {item.name}
                  </span>
                  <span>{formatPrice(item.price * item.quantity)}</span>
                </div>
              ))}
              <div className="flex justify-between text-white font-bold pt-2 border-t border-white/10">
                <span>Total Paid ({selectedOrder.paymentSummary || 'Card'})</span>
                <span className="text-primary">{formatPrice(selectedOrder.total)}</span>
              </div>
              <p className="text-xs text-white/55 pt-1">Delivering to: {selectedOrder.address}</p>
            </div>
          </div>
        </div>
      )}

      {/* Manage Profile Modal */}
      {showProfileModal && (
        <div
          className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowProfileModal(false)}
        >
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-md bg-[#160b08] border border-white/15 rounded-3xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-2xl text-white">Edit Profile</h3>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-white/55 mb-1 block">Name</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-white/55 mb-1 block">Email</label>
              <input
                type="email"
                required
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white outline-none"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowProfileModal(false)} className="px-4 py-2 text-white/70">
                Cancel
              </button>
              <button type="submit" className="px-6 py-2.5 coral-gradient rounded-full text-white font-bold text-sm">
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Address Modal */}
      {showAddressModal && (
        <div
          className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowAddressModal(false)}
        >
          <form
            onSubmit={handleAddAddress}
            className="w-full max-w-md bg-[#160b08] border border-white/15 rounded-3xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-2xl text-white">Add Saved Address</h3>
            <input
              type="text"
              placeholder="Label (Home, Work, Studio)"
              value={addrLabel}
              onChange={(e) => setAddrLabel(e.target.value)}
              className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white outline-none"
            />
            <input
              type="text"
              required
              placeholder="Street address"
              value={addrStreet}
              onChange={(e) => setAddrStreet(e.target.value)}
              className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white outline-none"
            />
            <div className="flex gap-3">
              <input
                type="text"
                placeholder="Apt / Unit"
                value={addrUnit}
                onChange={(e) => setAddrUnit(e.target.value)}
                className="flex-1 p-3 bg-white/5 border border-white/10 rounded-xl text-white outline-none"
              />
              <input
                type="text"
                placeholder="Floor"
                value={addrFloor}
                onChange={(e) => setAddrFloor(e.target.value)}
                className="flex-1 p-3 bg-white/5 border border-white/10 rounded-xl text-white outline-none"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowAddressModal(false)} className="px-4 py-2 text-white/70">
                Cancel
              </button>
              <button type="submit" className="px-6 py-2.5 coral-gradient rounded-full text-white font-bold text-sm">
                Save Location
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rate Order Modal */}
      {reviewOrder && (
        <div
          className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setReviewOrder(null)}
        >
          <form
            onSubmit={handleSubmitReview}
            className="w-full max-w-md bg-[#160b08] border border-white/15 rounded-3xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-2xl text-white">Rate {reviewOrder.restaurantName}</h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingVal(star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-2"
                >
                  <Star
                    size={26}
                    className={star <= ratingVal ? 'fill-primary text-primary' : 'text-white/25'}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="How was the food and delivery?"
              className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white outline-none"
            />
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setReviewOrder(null)} className="px-4 py-2 text-white/70">
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 coral-gradient rounded-full text-white font-bold text-sm flex items-center gap-1.5"
              >
                <CheckCircle2 size={15} /> Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
