import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../utils/axiosInstance';
import { addItem } from '../features/cart/cartSlice';
import Spinner from '../components/Spinner';
import Badge from '../components/Badge';
import DeliveryPrompt from '../components/DeliveryPrompt';
import OrderTracker from '../components/OrderTracker';
import { Sparkles, History, RotateCcw, XCircle, MapPin, CreditCard } from 'lucide-react';
import Button from '../components/Button';

const MyOrdersPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [aiStatuses, setAiStatuses] = useState({});
  const [error, setError] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const fetchMyOrders = async () => {
    try {
      setIsLoading(true);
      const { data } = await axiosInstance.get('/orders/mine');
      setOrders(data);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch orders:', err);
      setError('Failed to load your orders. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMyOrders();
    const interval = setInterval(fetchMyOrders, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleUpdateStatus = async (id, newStatus) => {
    setActionLoadingId(id);
    try {
      await axiosInstance.put(`/orders/${id}/status`, { status: newStatus });
      await fetchMyOrders();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update order status');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelOrder = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    await handleUpdateStatus(id, 'Cancelled');
  };

  const handleReorder = (order) => {
    let addedCount = 0;
    (order.items || []).forEach((item) => {
      if (!item.menuItem) return;
      const menuObj = item.menuItem;
      dispatch(addItem({
        menuItem: menuObj._id,
        name: menuObj.name,
        price: item.price || menuObj.price,
        category: menuObj.category,
        image: menuObj.image,
        quantity: item.quantity || 1,
        portion: item.portion || 'Regular',
        spiceLevel: item.spiceLevel || 'Medium',
        addOns: item.addOns || [],
      }));
      addedCount += 1;
    });

    if (addedCount > 0) {
      navigate('/cart');
    } else {
      alert('These items are no longer available on the menu.');
    }
  };

  const checkAiStatus = async (orderId, status, createdAt) => {
    const ageInMinutes = (Date.now() - new Date(createdAt).getTime()) / 60000;
    try {
      const { data } = await axiosInstance.post('/admin/ai/order-status', { status, ageInMinutes });
      setAiStatuses((prev) => ({ ...prev, [orderId]: data.update }));
    } catch (err) {
      console.error('AI status fail:', err);
    }
  };

  if (isLoading) return <div className="flex justify-center p-10"><Spinner size={40} /></div>;

  if (error) {
    return (
      <div className="py-6 text-center">
        <div className="bg-red-50 border border-red-200 text-red-600 p-6 rounded-2xl mb-4">
          <p className="font-medium">{error}</p>
        </div>
        <Button onClick={fetchMyOrders}>Try Again</Button>
      </div>
    );
  }

  return (
    <div className="py-6">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-heading font-bold text-text-primary">My Orders</h1>
        <Button variant="secondary" onClick={fetchMyOrders} className="gap-2">
          <History size={16} /> Sync Status
        </Button>
      </div>

      {orders.length === 0 ? (
        <div className="bg-surface p-12 rounded-2xl border border-border text-center shadow-sm">
          <div className="text-5xl mb-4">🥡</div>
          <h3 className="text-xl font-bold mb-2">No orders yet</h3>
          <p className="text-text-muted">Hungry? Your next favorite meal is just a few clicks away!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const ageInMinutes = (Date.now() - new Date(order.createdAt).getTime()) / 60000;
            const isEligibleForPrompt = order.status === 'Ready' || order.status === 'Out for Delivery';
            const needsPrompt = isEligibleForPrompt && ageInMinutes >= 16;
            const canCancel = order.status === 'Pending';

            return (
              <div key={order._id} className="relative">
                <div className={`bg-surface p-6 rounded-2xl border ${needsPrompt ? 'border-primary' : 'border-border'} shadow-sm transition-all overflow-hidden`}>
                  <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
                    <div>
                      <p className="text-xs font-mono text-text-muted uppercase tracking-tighter">
                        Order #{order._id ? order._id.toString().substring(order._id.toString().length - 8).toUpperCase() : 'UNKNOWN'}
                      </p>
                      <p className="text-sm text-text-muted">
                        {order.createdAt ? new Date(order.createdAt).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' }) : 'Date Unknown'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {!['Delivered', 'Cancelled'].includes(order.status) && (
                        <button
                          onClick={() => checkAiStatus(order._id, order.status, order.createdAt)}
                          className="text-primary hover:text-primary-dark p-1.5 bg-primary/10 rounded-lg transition-colors"
                          title="Ask AI Assistant"
                        >
                          <Sparkles size={16} />
                        </button>
                      )}
                      <Badge status={order.status} />
                    </div>
                  </div>

                  <OrderTracker status={order.status} statusHistory={order.statusHistory} />

                  {aiStatuses[order._id] && (
                    <div className="bg-background/50 border-l-2 border-primary p-3 mb-4 rounded-r-lg text-sm italic text-text-muted animate-in slide-in-from-left-2 duration-300">
                      &quot;{aiStatuses[order._id]}&quot;
                    </div>
                  )}

                  {/* Order items */}
                  <div className="border-t border-border/50 py-4 space-y-2">
                    {order.items?.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-start gap-4 text-sm text-text-muted">
                        <div>
                          <span className="font-semibold text-text-primary">
                            {item.quantity}x {item.menuItem?.name || 'Item'}
                          </span>
                          {(item.portion || item.spiceLevel || (item.addOns && item.addOns.length > 0)) && (
                            <p className="text-[11px] text-text-muted/80">
                              {[
                                item.portion,
                                item.spiceLevel,
                                ...(item.addOns || []).map((a) => `+ ${a.name}`),
                              ].filter(Boolean).join(' · ')}
                            </p>
                          )}
                        </div>
                        <span className="font-semibold">₹{((item.price || 0) * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  {/* Delivery & Payment metadata */}
                  {(order.deliveryAddress?.street || order.paymentMethod || order.specialInstructions) && (
                    <div className="border-t border-border/50 py-3 flex flex-wrap gap-4 text-xs text-text-muted">
                      {order.deliveryAddress?.street && (
                        <span className="flex items-center gap-1.5">
                          <MapPin size={13} className="text-primary" />
                          {order.deliveryAddress.street}, {order.deliveryAddress.city}
                          {order.deliveryAddress.phone ? ` (${order.deliveryAddress.phone})` : ''}
                        </span>
                      )}
                      {order.paymentMethod && (
                        <span className="flex items-center gap-1.5">
                          <CreditCard size={13} className="text-primary" />
                          {order.paymentMethod}
                        </span>
                      )}
                      {order.specialInstructions && (
                        <span className="italic">Note: &quot;{order.specialInstructions}&quot;</span>
                      )}
                    </div>
                  )}

                  {/* Total & Actions */}
                  <div className="border-t border-border pt-4 flex flex-wrap justify-between items-center gap-4">
                    <div>
                      {order.discountAmount > 0 && (
                        <p className="text-xs text-green-600 font-bold mb-0.5">
                          Saved ₹{order.discountAmount.toFixed(0)} {order.couponCode ? `with ${order.couponCode}` : ''}
                        </p>
                      )}
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-medium text-text-muted">Total Paid:</span>
                        <span className="text-xl font-heading font-bold text-primary">₹{(order.totalPrice || 0).toFixed(2)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {canCancel && (
                        <button
                          onClick={() => handleCancelOrder(order._id)}
                          disabled={actionLoadingId === order._id}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest border border-red-200 text-red-600 hover:bg-red-50 transition-all disabled:opacity-50"
                        >
                          <XCircle size={14} /> Cancel Order
                        </button>
                      )}
                      <button
                        onClick={() => handleReorder(order)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest bg-primary/10 text-primary hover:bg-primary hover:text-white transition-all"
                      >
                        <RotateCcw size={14} /> Reorder
                      </button>
                    </div>
                  </div>

                  {needsPrompt && (
                    <DeliveryPrompt
                      aiMessage="My sensors indicate your order should have arrived by now! Is everything delicious?"
                      onConfirm={() => handleUpdateStatus(order._id, 'Delivered')}
                      onCancel={() => alert("We're sorry! AI estimates can be slightly off. Your food is on its way.")}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyOrdersPage;
