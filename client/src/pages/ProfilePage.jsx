import React, { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  User, Mail, Shield, Award, Edit3, Save, X,
  Trash2, MapPin, Plus, Heart, CheckCircle
} from 'lucide-react';
import axiosInstance from '../utils/axiosInstance';
import { setFavorites, updateUser } from '../features/auth/authSlice';
import Spinner from '../components/Spinner';

const ProfilePage = () => {
  const dispatch = useDispatch();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [message, setMessage] = useState(null);

  // Addresses state
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    street: '',
    city: '',
    state: '',
    zip: '',
    phone: '',
    isDefault: false,
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const { data } = await axiosInstance.get('/auth/profile');
      setUser(data);
      setFormData({ name: data.name, email: data.email, password: '' });
      dispatch(setFavorites((data.favorites || []).map((f) => (typeof f === 'string' ? f : f._id))));
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const showToast = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const { data } = await axiosInstance.put('/auth/profile', formData);
      setUser((prev) => ({ ...prev, ...data }));
      dispatch(updateUser(data));
      setIsEditing(false);
      showToast('success', 'Profile updated successfully!');
    } catch (error) {
      showToast('error', error.response?.data?.message || 'Update failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const { data } = await axiosInstance.post('/auth/addresses', newAddress);
      setUser((prev) => ({ ...prev, addresses: data }));
      setNewAddress({ label: 'Home', street: '', city: '', state: '', zip: '', phone: '', isDefault: false });
      setShowAddressForm(false);
      showToast('success', 'Address saved!');
    } catch (error) {
      showToast('error', error.response?.data?.message || 'Failed to add address');
    }
  };

  const handleDeleteAddress = async (addressId) => {
    try {
      const { data } = await axiosInstance.delete(`/auth/addresses/${addressId}`);
      setUser((prev) => ({ ...prev, addresses: data }));
      showToast('success', 'Address removed');
    } catch (error) {
      showToast('error', 'Failed to remove address');
    }
  };

  const handleSetDefaultAddress = async (addressId) => {
    try {
      const { data } = await axiosInstance.put(`/auth/addresses/${addressId}/default`);
      setUser((prev) => ({ ...prev, addresses: data }));
      showToast('success', 'Default address updated');
    } catch (error) {
      showToast('error', 'Failed to update default address');
    }
  };

  const handleRemoveFavorite = async (menuItemId) => {
    try {
      const { data } = await axiosInstance.post(`/auth/favorites/${menuItemId}`);
      dispatch(setFavorites(data.favorites));
      setUser((prev) => ({
        ...prev,
        favorites: (prev.favorites || []).filter((f) => f._id !== menuItemId),
      }));
    } catch (error) {
      console.error('Failed to remove favorite:', error);
    }
  };

  if (isLoading && !user) return (
    <div className="flex flex-col items-center justify-center py-32 gap-4">
      <Spinner size={48} />
      <p className="text-text-muted text-sm font-bold uppercase tracking-widest animate-pulse">Loading Profile…</p>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto py-8 space-y-10">
      {/* Header */}
      <div className="text-center mb-6">
        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest mb-4">
          <span>👤</span> Your Identity
        </div>
        <h1 className="text-4xl md:text-5xl font-heading font-black text-text-primary mb-3 tracking-tight">
          Personal <span className="text-primary">Profile</span>
        </h1>
        <p className="text-text-muted text-base max-w-2xl mx-auto">
          Manage your account details, saved delivery addresses, and favorite dishes.
        </p>
      </div>

      {message && (
        <div className={`p-4 rounded-2xl text-sm font-bold text-center animate-fade-in ${message.type === 'success' ? 'bg-green-100 text-green-700 border border-green-200' : 'bg-red-100 text-red-700 border border-red-200'}`}>
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Sidebar Info */}
        <div className="md:col-span-1 space-y-6">
          <div className="bg-surface border border-border rounded-[2.5rem] p-8 text-center shadow-sm">
            <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-white shadow-md">
              <User size={40} className="text-primary" />
            </div>
            <h2 className="text-xl font-heading font-black text-text-primary mb-1">{user?.name}</h2>
            <p className="text-xs text-text-muted font-bold uppercase tracking-widest mb-4">{user?.role}</p>

            <div className="flex items-center justify-center gap-2 bg-background/50 py-2 px-4 rounded-xl border border-border/50">
              <Award size={16} className="text-primary" />
              <span className="text-sm font-black text-text-primary">{user?.loyaltyPoints} Points</span>
            </div>
          </div>

          <div className="bg-surface border border-border rounded-[2.5rem] p-8 shadow-sm">
            <h3 className="text-xs font-black uppercase tracking-widest text-text-muted mb-4">Account Stats</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-text-muted">Vouchers</span>
                <span className="text-sm font-black text-text-primary">{user?.vouchers?.length || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-text-muted">Saved Addresses</span>
                <span className="text-sm font-black text-text-primary">{user?.addresses?.length || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-text-muted">Favorites</span>
                <span className="text-sm font-black text-text-primary">{user?.favorites?.length || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-text-muted">Member Since</span>
                <span className="text-sm font-black text-text-primary">
                  {new Date(user?.createdAt || Date.now()).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Account Details */}
        <div className="md:col-span-2">
          <div className="bg-surface border border-border rounded-[2.5rem] p-8 md:p-10 shadow-sm relative overflow-hidden">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-heading font-black text-text-primary">Account Details</h2>
              {!isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-2 text-primary hover:bg-primary/5 px-4 py-2 rounded-xl transition-all font-black text-[10px] uppercase tracking-widest border border-primary/20"
                >
                  <Edit3 size={14} /> Edit Profile
                </button>
              )}
            </div>

            {isEditing ? (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-1">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full pl-12 pr-4 py-3.5 bg-background border border-border rounded-2xl outline-none text-sm font-medium focus:border-primary"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-1">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full pl-12 pr-4 py-3.5 bg-background border border-border rounded-2xl outline-none text-sm font-medium focus:border-primary"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-1">New Password (optional)</label>
                    <div className="relative">
                      <Shield className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
                      <input
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder="••••••••"
                        className="w-full pl-12 pr-4 py-3.5 bg-background border border-border rounded-2xl outline-none text-sm font-medium focus:border-primary"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex gap-4 pt-4">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex-1 flex items-center justify-center gap-2 py-4 bg-primary text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-primary/90 disabled:opacity-50"
                  >
                    {isLoading ? <Spinner size={16} color="white" /> : <><Save size={16} /> Save Changes</>}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsEditing(false); setFormData({ name: user.name, email: user.email, password: '' }); }}
                    className="px-6 py-4 bg-surface border border-border rounded-2xl font-black text-xs uppercase tracking-widest text-text-muted hover:text-text-primary"
                  >
                    <X size={16} />
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                <div className="flex items-start gap-4 p-4 bg-background/50 rounded-2xl border border-border/50">
                  <div className="w-10 h-10 bg-surface rounded-xl flex items-center justify-center border border-border shadow-sm">
                    <User size={20} className="text-text-muted" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-text-muted">Full Name</p>
                    <p className="text-base font-bold text-text-primary">{user?.name}</p>
                  </div>
                </div>
                <div className="flex items-start gap-4 p-4 bg-background/50 rounded-2xl border border-border/50">
                  <div className="w-10 h-10 bg-surface rounded-xl flex items-center justify-center border border-border shadow-sm">
                    <Mail size={20} className="text-text-muted" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-text-muted">Email Address</p>
                    <p className="text-base font-bold text-text-primary">{user?.email}</p>
                  </div>
                </div>
                <div className="flex items-start gap-4 p-4 bg-background/50 rounded-2xl border border-border/50">
                  <div className="w-10 h-10 bg-surface rounded-xl flex items-center justify-center border border-border shadow-sm">
                    <Shield size={20} className="text-text-muted" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-text-muted">Account Role</p>
                    <p className="text-base font-bold text-text-primary capitalize">{user?.role}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Saved Addresses */}
      <div className="bg-surface border border-border rounded-[2.5rem] p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
              <MapPin size={20} />
            </div>
            <div>
              <h2 className="text-2xl font-heading font-black text-text-primary">Saved Addresses</h2>
              <p className="text-xs text-text-muted">Speed up checkout with saved delivery locations</p>
            </div>
          </div>
          <button
            onClick={() => setShowAddressForm(!showAddressForm)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-primary/90"
          >
            {showAddressForm ? <X size={14} /> : <Plus size={14} />}
            {showAddressForm ? 'Cancel' : 'Add Address'}
          </button>
        </div>

        {showAddressForm && (
          <form onSubmit={handleAddAddress} className="bg-background border border-border rounded-2xl p-5 mb-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={newAddress.label}
              onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
              className="bg-surface border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-primary"
            >
              <option value="Home">Home</option>
              <option value="Work">Work</option>
              <option value="Other">Other</option>
            </select>
            <input
              type="tel"
              placeholder="Phone Number"
              value={newAddress.phone}
              onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
              className="bg-surface border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-primary"
            />
            <input
              type="text"
              required
              placeholder="Street / House No. *"
              value={newAddress.street}
              onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
              className="sm:col-span-2 bg-surface border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-primary"
            />
            <input
              type="text"
              required
              placeholder="City *"
              value={newAddress.city}
              onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
              className="bg-surface border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-primary"
            />
            <input
              type="text"
              placeholder="State"
              value={newAddress.state}
              onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
              className="bg-surface border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-primary"
            />
            <input
              type="text"
              placeholder="PIN / ZIP Code"
              value={newAddress.zip}
              onChange={(e) => setNewAddress({ ...newAddress, zip: e.target.value })}
              className="bg-surface border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-primary"
            />
            <label className="flex items-center gap-2 text-xs font-bold text-text-muted px-2">
              <input
                type="checkbox"
                checked={newAddress.isDefault}
                onChange={(e) => setNewAddress({ ...newAddress, isDefault: e.target.checked })}
              />
              Set as default address
            </label>
            <button
              type="submit"
              className="sm:col-span-2 py-3 bg-text-primary text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-black"
            >
              Save Address
            </button>
          </form>
        )}

        {(!user?.addresses || user.addresses.length === 0) ? (
          <p className="text-sm text-text-muted text-center py-6">No saved addresses yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {user.addresses.map((addr) => (
              <div key={addr._id} className="bg-background border border-border rounded-2xl p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-black uppercase tracking-widest text-primary">{addr.label}</span>
                    {addr.isDefault && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                        <CheckCircle size={10} /> Default
                      </span>
                    )}
                  </div>
                  <p className="font-bold text-text-primary text-sm">{addr.street}</p>
                  <p className="text-xs text-text-muted">{addr.city}{addr.state ? `, ${addr.state}` : ''} {addr.zip}</p>
                  {addr.phone && <p className="text-xs text-text-muted mt-1">📞 {addr.phone}</p>}
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-border/50">
                  {!addr.isDefault && (
                    <button
                      onClick={() => handleSetDefaultAddress(addr._id)}
                      className="text-[10px] font-black uppercase tracking-widest text-primary hover:underline"
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteAddress(addr._id)}
                    className="ml-auto text-text-muted hover:text-red-500 p-1"
                    title="Delete address"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Favorites / Wishlist */}
      <div className="bg-surface border border-border rounded-[2.5rem] p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center text-red-500">
            <Heart size={20} className="fill-red-500" />
          </div>
          <div>
            <h2 className="text-2xl font-heading font-black text-text-primary">My Favorites</h2>
            <p className="text-xs text-text-muted">Quick access to dishes you love</p>
          </div>
        </div>

        {(!user?.favorites || user.favorites.length === 0) ? (
          <div className="text-center py-8">
            <p className="text-sm text-text-muted mb-3">You haven&apos;t saved any favorite dishes yet.</p>
            <Link to="/menu" className="text-xs font-black uppercase tracking-widest text-primary hover:underline">
              Explore Menu →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {user.favorites.map((item) => (
              <div key={item._id} className="bg-background border border-border rounded-2xl overflow-hidden flex flex-col">
                <Link to={`/menu/${item._id}`} className="h-32 overflow-hidden block">
                  <img
                    src={item.image || 'https://placehold.co/400x300?text=Food'}
                    alt={item.name}
                    className="w-full h-full object-cover hover:scale-105 transition-transform"
                  />
                </Link>
                <div className="p-3 flex items-center justify-between gap-2">
                  <Link to={`/menu/${item._id}`} className="min-w-0">
                    <p className="font-bold text-sm text-text-primary truncate">{item.name}</p>
                    <p className="text-xs font-black text-primary">₹{Number(item.price || 0).toFixed(0)}</p>
                  </Link>
                  <button
                    onClick={() => handleRemoveFavorite(item._id)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-xl"
                    title="Remove from favorites"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
