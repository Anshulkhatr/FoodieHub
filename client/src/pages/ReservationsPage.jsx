import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Calendar, Clock, Users, Phone, User, UtensilsCrossed, XCircle, CheckCircle } from 'lucide-react';
import axiosInstance from '../utils/axiosInstance';
import Spinner from '../components/Spinner';

const STATUS_STYLES = {
  Pending: 'bg-amber-100 text-amber-700 border-amber-200',
  Confirmed: 'bg-green-100 text-green-700 border-green-200',
  Seated: 'bg-blue-100 text-blue-700 border-blue-200',
  Completed: 'bg-surface text-text-muted border-border',
  Cancelled: 'bg-red-100 text-red-600 border-red-200',
};

const ReservationsPage = () => {
  const { user } = useSelector((state) => state.auth);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  const today = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: '',
    date: today,
    time: '19:30',
    guests: 2,
    tablePreference: 'Indoor',
    specialRequest: '',
  });

  const fetchReservations = async () => {
    try {
      const { data } = await axiosInstance.get('/reservations/mine');
      setReservations(data);
    } catch (err) {
      console.error('Failed to fetch reservations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      await axiosInstance.post('/reservations', form);
      setMessage({ type: 'success', text: 'Table reservation requested! We will confirm shortly.' });
      setForm({ ...form, specialRequest: '' });
      await fetchReservations();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not create reservation' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this table reservation?')) return;
    try {
      await axiosInstance.put(`/reservations/${id}/status`, { status: 'Cancelled' });
      await fetchReservations();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel reservation');
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-8 space-y-10">
      <div className="text-center">
        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest mb-4">
          <UtensilsCrossed size={14} /> Dine-In Experience
        </div>
        <h1 className="text-4xl md:text-5xl font-heading font-black text-text-primary mb-3 tracking-tight">
          Reserve a <span className="text-primary">Table</span>
        </h1>
        <p className="text-text-muted text-base max-w-2xl mx-auto">
          Book your spot in advance for family dinners, celebrations, or cozy nights out.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Booking Form */}
        <form onSubmit={handleSubmit} className="bg-surface border border-border rounded-[2.5rem] p-8 shadow-sm space-y-5">
          <h2 className="text-2xl font-heading font-black text-text-primary">Book Your Table</h2>

          {message && (
            <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
              message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
            }`}>
              {message.type === 'success' ? <CheckCircle size={16} /> : <XCircle size={16} />}
              {message.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-text-muted">Full Name *</label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-text-muted">Phone *</label>
              <div className="relative">
                <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-text-muted">Date *</label>
              <div className="relative">
                <Calendar size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="date"
                  required
                  min={today}
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-text-muted">Time *</label>
              <div className="relative">
                <Clock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="time"
                  required
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-text-muted">Guests *</label>
              <div className="relative">
                <Users size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="number"
                  required
                  min={1}
                  max={20}
                  value={form.guests}
                  onChange={(e) => setForm({ ...form, guests: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-text-muted">Seating Preference</label>
              <select
                value={form.tablePreference}
                onChange={(e) => setForm({ ...form, tablePreference: e.target.value })}
                className="w-full px-4 py-3 bg-background border border-border rounded-xl text-sm outline-none focus:border-primary"
              >
                <option value="Indoor">Indoor</option>
                <option value="Outdoor">Outdoor</option>
                <option value="Window">Window</option>
                <option value="Private Booth">Private Booth</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-text-muted">Special Request (optional)</label>
            <textarea
              rows={2}
              placeholder="Birthday cake surprise, high chair, wheelchair access..."
              value={form.specialRequest}
              onChange={(e) => setForm({ ...form, specialRequest: e.target.value })}
              className="w-full px-4 py-3 bg-background border border-border rounded-xl text-sm outline-none focus:border-primary"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 bg-primary text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-primary/90 disabled:opacity-50 shadow-lg shadow-primary/20 transition-all"
          >
            {submitting ? 'Booking…' : 'Confirm Reservation Request'}
          </button>
        </form>

        {/* My Reservations */}
        <div className="space-y-4">
          <h2 className="text-2xl font-heading font-black text-text-primary">My Reservations</h2>
          {loading ? (
            <div className="flex justify-center py-12"><Spinner size={36} /></div>
          ) : reservations.length === 0 ? (
            <div className="bg-surface border border-border rounded-[2rem] p-10 text-center text-text-muted">
              <div className="text-5xl mb-3">🪑</div>
              <p className="text-sm font-medium">No reservations yet. Book your table on the left!</p>
            </div>
          ) : (
            reservations.map((r) => (
              <div key={r._id} className="bg-surface border border-border rounded-2xl p-5 shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-text-primary">{r.date} at {r.time}</p>
                    <p className="text-xs text-text-muted">
                      {r.guests} guest{r.guests > 1 ? 's' : ''} · {r.tablePreference} · {r.name}
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-tighter rounded-full border ${STATUS_STYLES[r.status] || STATUS_STYLES.Pending}`}>
                    {r.status}
                  </span>
                </div>
                {r.specialRequest && (
                  <p className="text-xs italic text-text-muted">&quot;{r.specialRequest}&quot;</p>
                )}
                {['Pending', 'Confirmed'].includes(r.status) && (
                  <button
                    onClick={() => handleCancel(r._id)}
                    className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-red-500 hover:underline"
                  >
                    <XCircle size={13} /> Cancel Reservation
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ReservationsPage;
