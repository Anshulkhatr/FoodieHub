import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  Trash2, Minus, Plus, ShoppingBag, ArrowRight, Ticket,
  ChevronLeft, ShoppingCart, Info, Sparkles, MapPin, CreditCard, MessageSquare
} from 'lucide-react';
import { removeItem, updateQty, clearCart, setVoucher } from '../features/cart/cartSlice';
import { useNavigate, Link } from 'react-router-dom';
import axiosInstance from '../utils/axiosInstance';
import Spinner from '../components/Spinner';
import PaymentModal from '../components/PaymentModal';

const CartPage = () => {
  const { items, appliedVoucher } = useSelector((state) => state.cart);
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPayment, setShowPayment] = useState(false);

  // Promo / Coupon state
  const [voucherCode, setVoucherCode] = useState('');
  const [isApplyingVoucher, setIsApplyingVoucher] = useState(false);
  const [voucherError, setVoucherError] = useState('');
  const [publicCoupons, setPublicCoupons] = useState([]);

  // Delivery & Payment state
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [manualAddress, setManualAddress] = useState({
    label: 'Delivery',
    street: '',
    city: '',
    state: '',
    zip: '',
    phone: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [addressError, setAddressError] = useState('');

  useEffect(() => {
    axiosInstance.get('/coupons/public')
      .then((res) => setPublicCoupons(res.data || []))
      .catch(() => {});

    if (user) {
      axiosInstance.get('/auth/profile')
        .then((res) => {
          const addrs = res.data.addresses || [];
          setSavedAddresses(addrs);
          const def = addrs.find((a) => a.isDefault) || addrs[0];
          if (def) setSelectedAddressId(def._id);
        })
        .catch(() => {});
    }
  }, [user]);

  const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);

  // Calculate discount
  let discount = 0;
  if (appliedVoucher) {
    if (appliedVoucher.type === 'percentage') {
      discount = Math.floor((subtotal * appliedVoucher.value) / 100);
      if (appliedVoucher.maxDiscount && discount > appliedVoucher.maxDiscount) {
        discount = appliedVoucher.maxDiscount;
      }
    } else if (appliedVoucher.type === 'flat') {
      discount = Math.min(appliedVoucher.value, subtotal);
    } else if (appliedVoucher.type === 'free_item') {
      const eligibleItems = items.filter((i) =>
        (i.category || '').toLowerCase().replace(/s$/, '') ===
        (appliedVoucher.category || '').toLowerCase().replace(/s$/, '')
      );
      if (eligibleItems.length > 0) {
        const cheapest = [...eligibleItems].sort((a, b) => a.price - b.price)[0];
        discount = cheapest.price;
      }
    }
  }

  const total = Math.max(0, subtotal - discount);

  const applyCode = async (rawCode) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return;
    if (!user) {
      navigate('/login');
      return;
    }
    setIsApplyingVoucher(true);
    setVoucherError('');
    try {
      // 1. Try public coupon first
      const { data } = await axiosInstance.post('/coupons/apply', {
        code,
        cartTotal: subtotal,
      });
      dispatch(setVoucher(data));
      setVoucherCode('');
      setIsApplyingVoucher(false);
      return;
    } catch (couponErr) {
      // 2. Fallback to personal loyalty voucher
      try {
        const { data } = await axiosInstance.post('/auth/apply-voucher', {
          code,
          cartTotal: subtotal,
        });
        if (data.type === 'free_item') {
          const hasCategory = items.some((i) =>
            (i.category || '').toLowerCase().replace(/s$/, '') ===
            (data.category || '').toLowerCase().replace(/s$/, '')
          );
          if (!hasCategory) {
            setVoucherError(`Add a ${data.category} item to use this voucher`);
            setIsApplyingVoucher(false);
            return;
          }
        }
        dispatch(setVoucher(data));
        setVoucherCode('');
      } catch (voucherErr) {
        // Prefer coupon message if coupon code exists (e.g., min order value)
        const couponMsg = couponErr.response?.data?.message;
        const msg =
          couponMsg && couponMsg !== 'Invalid or inactive coupon code'
            ? couponMsg
            : voucherErr.response?.data?.message || 'Invalid coupon or voucher code';
        setVoucherError(msg);
      } finally {
        setIsApplyingVoucher(false);
      }
    }
  };

  const handleApplyVoucher = () => applyCode(voucherCode);
  const handleRemoveVoucher = () => dispatch(setVoucher(null));

  const getDeliveryAddress = () => {
    if (selectedAddressId && selectedAddressId !== 'manual') {
      const found = savedAddresses.find((a) => a._id === selectedAddressId);
      if (found) {
        return {
          label: found.label,
          street: found.street,
          city: found.city,
          state: found.state,
          zip: found.zip,
          phone: found.phone,
        };
      }
    }
    return manualAddress;
  };

  const handleCheckout = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    const deliveryAddress = getDeliveryAddress();
    setIsSubmitting(true);
    try {
      const orderData = {
        items: items.map((i) => ({
          menuItem: i.menuItem,
          quantity: i.quantity,
          price: i.price,
          portion: i.portion || 'Regular',
          spiceLevel: i.spiceLevel || 'Medium',
          addOns: i.addOns || [],
        })),
        subtotal,
        discountAmount: discount,
        couponCode: appliedVoucher?.isCoupon ? appliedVoucher.code : '',
        totalPrice: total,
        deliveryAddress,
        paymentMethod,
        specialInstructions,
      };

      await axiosInstance.post('/orders', orderData);

      if (appliedVoucher && !appliedVoucher.isCoupon) {
        await axiosInstance.post('/auth/mark-voucher-used', { code: appliedVoucher.code });
      }

      dispatch(clearCart());
      navigate('/orders/mine');
    } catch (error) {
      console.error('Checkout failed:', error);
      alert(error.response?.data?.message || 'Checkout failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenPayment = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    const addr = getDeliveryAddress();
    if (!addr.street?.trim() || !addr.city?.trim()) {
      setAddressError('Please select a saved address or enter your street and city.');
      return;
    }
    setAddressError('');
    if (paymentMethod === 'COD') {
      handleCheckout();
    } else {
      setShowPayment(true);
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4 animate-fade-in-up">
        <div className="w-32 h-32 bg-surface rounded-[2.5rem] flex items-center justify-center mb-8 shadow-2xl border border-border/50 relative group">
          <span className="text-6xl group-hover:scale-110 transition-transform duration-500">🥡</span>
          <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-primary rounded-full flex items-center justify-center text-white border-4 border-white shadow-lg">
            <Plus size={20} strokeWidth={3} />
          </div>
        </div>
        <h3 className="text-3xl md:text-4xl font-heading font-black text-text-primary mb-3 tracking-tighter uppercase">Your Tray is Empty</h3>
        <p className="text-text-muted mb-10 max-w-md leading-relaxed font-medium">
          The kitchen is prepped and the chefs are ready. Let's fill your cart with something extraordinary!
        </p>
        <Link
          to="/menu"
          className="px-10 py-5 bg-text-primary text-white text-xs font-black uppercase tracking-[0.2em] rounded-2xl shadow-2xl hover:bg-black transition-all transform active:scale-95 flex items-center gap-3"
        >
          Explore Our Collection
          <ArrowRight size={18} />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <PaymentModal
        isOpen={showPayment}
        onClose={() => setShowPayment(false)}
        total={total}
        onConfirm={handleCheckout}
      />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div>
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-text-muted hover:text-primary transition-colors text-[10px] font-black uppercase tracking-widest mb-4"
          >
            <ChevronLeft size={14} strokeWidth={3} />
            Continue Shopping
          </button>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center text-primary shadow-inner">
              <ShoppingBag size={28} />
            </div>
            <div>
              <h1 className="text-4xl md:text-5xl font-heading font-black text-text-primary tracking-tighter uppercase">Cart Summary</h1>
              <p className="text-xs font-black uppercase tracking-widest text-text-muted/60 mt-1 flex items-center gap-2">
                <Sparkles size={12} className="text-primary" />
                Review your selection & delivery details
              </p>
            </div>
          </div>
        </div>
        <div className="bg-surface border border-border/50 px-6 py-4 rounded-2xl flex items-center gap-4 shadow-sm">
          <div className="w-10 h-10 bg-green-500/10 rounded-full flex items-center justify-center text-green-600">
            <ShoppingCart size={20} />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-text-muted/60">Cart Status</p>
            <p className="text-sm font-bold text-text-primary">{items.length} Item{items.length > 1 ? 's' : ''} Selected</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
        {/* Left column: items + delivery details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="space-y-4">
            {items.map((item, idx) => {
              const key = item.cartKey || item.menuItem;
              return (
                <div
                  key={key}
                  className="group flex flex-col md:flex-row md:items-center gap-6 p-5 bg-white rounded-[2rem] border border-border/50 shadow-sm hover:shadow-xl hover:border-primary/20 transition-all duration-300"
                  style={{ animationDelay: `${idx * 40}ms` }}
                >
                  <div className="relative w-full md:w-28 h-28 rounded-2xl overflow-hidden shadow-md flex-shrink-0 bg-background border border-border/50">
                    <img
                      src={item.image || 'https://placehold.co/400x400?text=Food'}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="font-heading font-black text-text-primary text-lg tracking-tight group-hover:text-primary transition-colors">
                        {item.name}
                      </h4>
                      <button
                        onClick={() => dispatch(removeItem(key))}
                        className="text-text-muted hover:text-red-500 transition-all p-2 hover:bg-red-50 rounded-xl md:hidden"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>

                    {/* Customizations pills */}
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {item.portion && (
                        <span className="text-[10px] font-bold bg-background border border-border px-2 py-0.5 rounded-md text-text-muted">
                          {item.portion}
                        </span>
                      )}
                      {item.spiceLevel && (
                        <span className="text-[10px] font-bold bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md text-amber-700">
                          {item.spiceLevel}
                        </span>
                      )}
                      {item.addOns?.map((a) => (
                        <span
                          key={a.name}
                          className="text-[10px] font-bold bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md text-primary"
                        >
                          + {a.name}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-4 text-xs font-black uppercase tracking-widest text-text-muted/60">
                      <span className="flex items-center gap-1.5"><Info size={12} /> Unit: ₹{item.price.toFixed(0)}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-6 pt-4 md:pt-0 border-t md:border-t-0 border-border/50">
                    <div className="flex items-center bg-background rounded-2xl p-1 border border-border/50 shadow-inner">
                      <button
                        onClick={() => dispatch(updateQty({ id: key, quantity: Math.max(1, item.quantity - 1) }))}
                        className="w-9 h-9 flex items-center justify-center text-text-muted hover:text-primary hover:bg-white rounded-xl transition-all"
                      >
                        <Minus size={14} strokeWidth={3} />
                      </button>
                      <span className="w-10 text-center text-sm font-black">{item.quantity}</span>
                      <button
                        onClick={() => dispatch(updateQty({ id: key, quantity: item.quantity + 1 }))}
                        className="w-9 h-9 flex items-center justify-center text-text-muted hover:text-primary hover:bg-white rounded-xl transition-all"
                      >
                        <Plus size={14} strokeWidth={3} />
                      </button>
                    </div>

                    <div className="text-right min-w-[80px]">
                      <p className="font-heading font-black text-primary text-xl">₹{(item.price * item.quantity).toFixed(0)}</p>
                    </div>

                    <button
                      onClick={() => dispatch(removeItem(key))}
                      className="text-text-muted hover:text-red-500 transition-all p-2.5 hover:bg-red-50 rounded-2xl hidden md:block"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Delivery Address & Details */}
          <div className="bg-white border border-border/50 rounded-[2rem] p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                  <MapPin size={20} />
                </div>
                <div>
                  <h3 className="font-heading font-black text-text-primary text-xl">Delivery Address</h3>
                  <p className="text-xs text-text-muted">Choose a saved address or enter a new one</p>
                </div>
              </div>
              {user && (
                <Link to="/profile" className="text-[10px] font-black uppercase tracking-widest text-primary hover:underline">
                  Manage Addresses
                </Link>
              )}
            </div>

            {savedAddresses.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr._id}
                    type="button"
                    onClick={() => { setSelectedAddressId(addr._id); setAddressError(''); }}
                    className={`text-left p-4 rounded-2xl border transition-all ${
                      selectedAddressId === addr._id
                        ? 'border-primary bg-primary/5 ring-2 ring-primary/10'
                        : 'border-border bg-background hover:border-primary/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-black uppercase tracking-widest text-primary">{addr.label}</span>
                      {addr.isDefault && (
                        <span className="text-[9px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">Default</span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-text-primary">{addr.street}</p>
                    <p className="text-xs text-text-muted">{addr.city}{addr.state ? `, ${addr.state}` : ''} {addr.zip}</p>
                    {addr.phone && <p className="text-xs text-text-muted mt-1">📞 {addr.phone}</p>}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSelectedAddressId('manual')}
                  className={`text-left p-4 rounded-2xl border border-dashed transition-all flex items-center justify-center gap-2 text-xs font-black uppercase tracking-widest ${
                    selectedAddressId === 'manual'
                      ? 'border-primary text-primary bg-primary/5'
                      : 'border-border text-text-muted hover:border-primary/40'
                  }`}
                >
                  <Plus size={16} /> Use Different Address
                </button>
              </div>
            )}

            {(savedAddresses.length === 0 || selectedAddressId === 'manual') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Street / House No. *"
                  value={manualAddress.street}
                  onChange={(e) => setManualAddress({ ...manualAddress, street: e.target.value })}
                  className="sm:col-span-2 bg-background border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-primary"
                />
                <input
                  type="text"
                  placeholder="City *"
                  value={manualAddress.city}
                  onChange={(e) => setManualAddress({ ...manualAddress, city: e.target.value })}
                  className="bg-background border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-primary"
                />
                <input
                  type="text"
                  placeholder="State"
                  value={manualAddress.state}
                  onChange={(e) => setManualAddress({ ...manualAddress, state: e.target.value })}
                  className="bg-background border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-primary"
                />
                <input
                  type="text"
                  placeholder="PIN / ZIP Code"
                  value={manualAddress.zip}
                  onChange={(e) => setManualAddress({ ...manualAddress, zip: e.target.value })}
                  className="bg-background border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-primary"
                />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  value={manualAddress.phone}
                  onChange={(e) => setManualAddress({ ...manualAddress, phone: e.target.value })}
                  className="bg-background border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-primary"
                />
              </div>
            )}

            {addressError && (
              <p className="text-xs font-bold text-red-500">{addressError}</p>
            )}

            {/* Payment Method & Notes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-border">
              <div>
                <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-text-muted mb-2">
                  <CreditCard size={14} className="text-primary" /> Payment Method
                </label>
                <div className="flex gap-2">
                  {['UPI', 'Card', 'COD'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider border transition-all ${
                        paymentMethod === m
                          ? 'bg-primary text-white border-primary'
                          : 'bg-background text-text-muted border-border hover:border-primary/40'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-text-muted mb-2">
                  <MessageSquare size={14} className="text-primary" /> Special Instructions
                </label>
                <input
                  type="text"
                  placeholder="e.g., Less oil, ring doorbell twice..."
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => dispatch(clearCart())}
              className="px-6 py-3 text-[10px] font-black uppercase tracking-widest text-red-500 hover:bg-red-50 rounded-xl transition-all border border-red-100"
            >
              Clear Entire Cart
            </button>
          </div>
        </div>

        {/* Right sidebar */}
        <div className="space-y-6 sticky top-28">
          {/* Coupons & Vouchers */}
          <div className="bg-white border border-border/50 rounded-[2rem] p-6 shadow-xl relative overflow-hidden">
            <div className="flex items-center gap-3 mb-4">
              <Ticket size={20} className="text-primary" />
              <h3 className="font-heading font-black text-text-primary uppercase tracking-tighter text-xl">Coupons & Promos</h3>
            </div>

            {appliedVoucher ? (
              <div className="bg-primary/5 border border-primary/20 p-4 rounded-2xl">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary/70">
                    {appliedVoucher.isCoupon ? 'Coupon Applied' : 'Reward Applied'}
                  </p>
                  <button
                    onClick={handleRemoveVoucher}
                    className="text-[10px] font-black uppercase tracking-widest text-primary hover:underline"
                  >
                    Remove
                  </button>
                </div>
                <h4 className="font-bold text-text-primary text-sm mb-1">{appliedVoucher.title}</h4>
                <p className="text-xs font-bold text-primary bg-white/70 inline-block px-2 py-0.5 rounded-md border border-primary/10">
                  {appliedVoucher.code} · −₹{discount.toFixed(0)}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  <input
                    type="text"
                    value={voucherCode}
                    onChange={(e) => setVoucherCode(e.target.value)}
                    placeholder="ENTER COUPON / VOUCHER"
                    className="w-full bg-background border border-border/50 rounded-xl px-4 py-3 text-xs font-bold uppercase tracking-widest focus:border-primary outline-none"
                  />
                  {isApplyingVoucher && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <Spinner size={16} />
                    </div>
                  )}
                </div>
                <button
                  onClick={handleApplyVoucher}
                  disabled={!voucherCode.trim() || isApplyingVoucher}
                  className="w-full py-3 bg-text-primary text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-black disabled:opacity-50 transition-all"
                >
                  Apply Code
                </button>
                {voucherError && (
                  <p className="text-[10px] font-bold text-red-500 text-center">{voucherError}</p>
                )}

                {publicCoupons.length > 0 && (
                  <div className="pt-3 border-t border-border space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-widest text-text-muted">Available Offers</p>
                    {publicCoupons.slice(0, 3).map((c) => (
                      <button
                        key={c._id}
                        type="button"
                        onClick={() => applyCode(c.code)}
                        className="w-full text-left p-2.5 bg-background border border-dashed border-primary/30 rounded-xl hover:bg-primary/5 transition-all flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="text-xs font-black text-primary">{c.code}</p>
                          <p className="text-[10px] text-text-muted">
                            {c.description || (c.type === 'percentage' ? `${c.value}% off` : `₹${c.value} off`)}
                            {c.minOrderValue > 0 ? ` · Min ₹${c.minOrderValue}` : ''}
                          </p>
                        </div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-primary">Tap</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Order Summary */}
          <div className="bg-text-primary text-white rounded-[2rem] p-7 shadow-2xl relative overflow-hidden">
            <div className="space-y-4">
              <h3 className="font-heading font-black uppercase tracking-tighter text-2xl text-white/90 border-b border-white/10 pb-3">Order Total</h3>

              <div className="space-y-3 text-xs font-bold uppercase tracking-widest">
                <div className="flex justify-between text-white/60">
                  <span>Subtotal</span>
                  <span className="text-white">₹{subtotal.toFixed(0)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-primary">
                    <span>Discount</span>
                    <span>−₹{discount.toFixed(0)}</span>
                  </div>
                )}
                <div className="flex justify-between text-white/60">
                  <span>Delivery Fee</span>
                  <span className="text-green-400">FREE</span>
                </div>
                <div className="flex justify-between text-white/60">
                  <span>Payment</span>
                  <span className="text-white">{paymentMethod}</span>
                </div>
                <div className="h-px bg-white/10 my-4" />
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-[10px] text-white/40 mb-1">Final Amount</p>
                    <span className="font-heading font-black text-4xl tracking-tighter">₹{total.toFixed(0)}</span>
                  </div>
                  <span className="text-[8px] font-black uppercase text-green-400 bg-green-400/10 px-2 py-1 rounded-lg border border-green-400/20">Tax Included</span>
                </div>
              </div>

              <button
                className="w-full py-4 bg-primary text-white rounded-2xl shadow-xl hover:bg-orange-600 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3 mt-4"
                onClick={handleOpenPayment}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <Spinner size={22} className="text-white" />
                ) : (
                  <>
                    <span className="text-xs font-black uppercase tracking-[0.2em]">
                      {!user ? 'Login to Continue' : paymentMethod === 'COD' ? 'Place Order (COD)' : 'Confirm & Pay'}
                    </span>
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
