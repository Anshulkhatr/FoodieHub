import React, { useState, useEffect } from 'react';
import { Calendar, Users, Phone, Trash2, UtensilsCrossed } from 'lucide-react';
import axiosInstance from '../utils/axiosInstance';
import Spinner from '../components/Spinner';

const STATUSES = ['Pending', 'Confirmed', 'Seated', 'Completed', 'Cancelled'];

const AdminReservationsPage = () => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReservations = async () => {
    try {
      const { data } = await axiosInstance.get('/reservations');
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

  const handleStatusChange = async (id, status) => {
    try {
      await axiosInstance.put(`/reservations/${id}/status`, { status });
      await fetchReservations();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this reservation?')) return;
    try {
      await axiosInstance.delete(`/reservations/${id}`);
      await fetchReservations();
    } catch (err) {
      alert('Failed to delete reservation');
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner size={48} /></div>;

  return (
    <div className="py-8 space-y-8">
      <div className="flex items-center gap-3">
        <div className="p-3 bg-primary/10 text-primary rounded-2xl">
          <UtensilsCrossed size={24} />
        </div>
        <div>
          <h1 className="text-3xl font-heading font-black text-text-primary">Table Reservations</h1>
          <p className="text-sm text-text-muted">Manage dine-in bookings and seating statuses</p>
        </div>
      </div>

      {reservations.length === 0 ? (
        <div className="bg-surface border border-border rounded-3xl p-12 text-center text-text-muted">
          No reservations found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {reservations.map((r) => (
            <div key={r._id} className="bg-surface border border-border rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <h3 className="font-heading font-bold text-lg text-text-primary">{r.name}</h3>
                  <p className="text-xs text-text-muted">{r.user?.email}</p>
                </div>
                <button
                  onClick={() => handleDelete(r._id)}
                  className="text-text-muted hover:text-red-500 p-1.5"
                  title="Delete"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-text-muted font-medium">
                <span className="flex items-center gap-1.5"><Calendar size={14} className="text-primary" /> {r.date} at {r.time}</span>
                <span className="flex items-center gap-1.5"><Users size={14} className="text-primary" /> {r.guests} guests ({r.tablePreference})</span>
                <span className="flex items-center gap-1.5"><Phone size={14} className="text-primary" /> {r.phone}</span>
              </div>

              {r.specialRequest && (
                <p className="text-xs italic bg-background border border-border rounded-xl p-3 text-text-muted">
                  &quot;{r.specialRequest}&quot;
                </p>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-border/50">
                <span className="text-[10px] font-black uppercase tracking-widest text-text-muted">Status</span>
                <select
                  value={r.status}
                  onChange={(e) => handleStatusChange(r._id, e.target.value)}
                  className="bg-background border border-border rounded-xl px-3 py-1.5 text-xs font-bold outline-none focus:border-primary"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminReservationsPage;
