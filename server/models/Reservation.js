const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  time: { type: String, required: true }, // HH:mm
  guests: { type: Number, required: true, min: 1, max: 20 },
  tablePreference: {
    type: String,
    enum: ['Indoor', 'Outdoor', 'Window', 'Private Booth'],
    default: 'Indoor',
  },
  specialRequest: { type: String, default: '' },
  status: {
    type: String,
    enum: ['Pending', 'Confirmed', 'Seated', 'Completed', 'Cancelled'],
    default: 'Pending',
  },
}, { timestamps: true });

module.exports = mongoose.model('Reservation', reservationSchema);
