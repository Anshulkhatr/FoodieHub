import React, { useState, useEffect } from 'react';
import { Ticket, Plus, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import axiosInstance from '../utils/axiosInstance';
import Spinner from '../components/Spinner';

const AdminCouponsPage = () => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    code: '',
    description: '',
    type: 'percentage',
    value: 15,
    minOrderValue: 200,
    maxDiscount: '',
    usageLimit: '',
    expiresAt: '',
  });
  const [error, setError] = useState('');

  const fetchCoupons = async () => {
    try {
      const { data } = await axiosInstance.get('/coupons');
      setCoupons(data);
    } catch (err) {
      console.error('Failed to fetch coupons:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await axiosInstance.post('/coupons', form);
      setForm({
        code: '',
        description: '',
        type: 'percentage',
        value: 15,
        minOrderValue: 200,
        maxDiscount: '',
        usageLimit: '',
        expiresAt: '',
      });
      await fetchCoupons();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create coupon');
    }
  };

  const handleToggleActive = async (coupon) => {
    try {
      await axiosInstance.put(`/coupons/${coupon._id}`, { isActive: !coupon.isActive });
      await fetchCoupons();
    } catch (err) {
      console.error('Toggle coupon failed:', err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this coupon?')) return;
    try {
      await axiosInstance.delete(`/coupons/${id}`);
      await fetchCoupons();
    } catch (err) {
      console.error('Delete coupon failed:', err);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner size={48} /></div>;

  return (
    <div className="py-8 space-y-8">
      <div className="flex items-center gap-3">
        <div className="p-3 bg-primary/10 text-primary rounded-2xl">
          <Ticket size={24} />
        </div>
        <div>
          <h1 className="text-3xl font-heading font-black text-text-primary">Promo Coupons</h1>
          <p className="text-sm text-text-muted">Create and manage discount codes customers can apply at checkout</p>
        </div>
      </div>

      {/* Create Coupon Form */}
      <form onSubmit={handleCreate} className="bg-surface border border-border rounded-3xl p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
          <Plus size={18} className="text-primary" /> New Coupon
        </h2>
        {error && <p className="text-xs font-bold text-red-500">{error}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Code (e.g. WELCOME20)"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            className="bg-background border border-border rounded-xl px-4 py-2.5 text-sm uppercase font-bold outline-none focus:border-primary"
          />
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="bg-background border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-primary"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="flat">Flat Amount (₹)</option>
          </select>
          <input
            type="number"
            required
            min={1}
            placeholder="Discount Value"
            value={form.value}
            onChange={(e) => setForm({ ...form, value: e.target.value })}
            className="bg-background border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-primary"
          />
          <input
            type="number"
            min={0}
            placeholder="Min Order Value (₹)"
            value={form.minOrderValue}
            onChange={(e) => setForm({ ...form, minOrderValue: e.target.value })}
            className="bg-background border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-primary"
          />
          <input
            type="text"
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="sm:col-span-2 bg-background border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-primary"
          />
          <input
            type="number"
            min={1}
            placeholder="Usage Limit (optional)"
            value={form.usageLimit}
            onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
            className="bg-background border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-primary"
          />
          <input
            type="date"
            value={form.expiresAt}
            onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
            className="bg-background border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-primary"
          />
        </div>
        <button
          type="submit"
          className="px-6 py-3 bg-primary text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-primary/90"
        >
          Create Coupon
        </button>
      </form>

      {/* Coupon List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {coupons.map((c) => (
          <div key={c._id} className={`bg-surface border rounded-2xl p-5 space-y-3 ${c.isActive ? 'border-border' : 'border-border opacity-60'}`}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-lg font-heading font-black text-primary tracking-wider">{c.code}</p>
                <p className="text-xs text-text-muted">{c.description || (c.type === 'percentage' ? `${c.value}% off` : `₹${c.value} off`)}</p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleToggleActive(c)}
                  className="text-text-muted hover:text-primary p-1"
                  title={c.isActive ? 'Disable coupon' : 'Enable coupon'}
                >
                  {c.isActive ? <ToggleRight size={22} className="text-green-600" /> : <ToggleLeft size={22} />}
                </button>
                <button
                  onClick={() => handleDelete(c._id)}
                  className="text-text-muted hover:text-red-500 p-1"
                  title="Delete coupon"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-wider text-text-muted">
              <span className="bg-background px-2 py-1 rounded-md border border-border">
                {c.type === 'percentage' ? `${c.value}% Off` : `₹${c.value} Off`}
              </span>
              {c.minOrderValue > 0 && (
                <span className="bg-background px-2 py-1 rounded-md border border-border">Min ₹{c.minOrderValue}</span>
              )}
              <span className="bg-background px-2 py-1 rounded-md border border-border">
                Used {c.usedCount}{c.usageLimit ? `/${c.usageLimit}` : ''}
              </span>
              {c.expiresAt && (
                <span className="bg-background px-2 py-1 rounded-md border border-border">
                  Exp {new Date(c.expiresAt).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminCouponsPage;
