const Reservation = require('../models/Reservation');

const createReservation = async (req, res) => {
  const { name, phone, date, time, guests, tablePreference, specialRequest } = req.body;

  if (!name || !phone || !date || !time || !guests) {
    return res.status(400).json({ message: 'Please fill in all required reservation fields' });
  }

  try {
    const reservation = await Reservation.create({
      user: req.user._id,
      name: name.trim(),
      phone: phone.trim(),
      date,
      time,
      guests: Number(guests),
      tablePreference: tablePreference || 'Indoor',
      specialRequest: specialRequest || '',
      status: 'Pending',
    });

    res.status(201).json(reservation);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const getMyReservations = async (req, res) => {
  try {
    const reservations = await Reservation.find({ user: req.user._id })
      .sort({ createdAt: -1 });
    res.json(reservations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAllReservations = async (req, res) => {
  try {
    const reservations = await Reservation.find({})
      .populate('user', 'name email')
      .sort({ date: 1, time: 1 });
    res.json(reservations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateReservationStatus = async (req, res) => {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found' });
    }

    const isAdmin = req.user.role === 'admin';
    const isOwner = reservation.user.toString() === req.user._id.toString();

    if (!isAdmin) {
      if (!isOwner) {
        return res.status(403).json({ message: 'Not authorized' });
      }
      if (req.body.status !== 'Cancelled') {
        return res.status(403).json({ message: 'You can only cancel your own reservation' });
      }
      if (!['Pending', 'Confirmed'].includes(reservation.status)) {
        return res.status(400).json({ message: 'This reservation can no longer be cancelled' });
      }
    }

    reservation.status = req.body.status;
    const updated = await reservation.save();
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const deleteReservation = async (req, res) => {
  try {
    const reservation = await Reservation.findByIdAndDelete(req.params.id);
    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found' });
    }
    res.json({ message: 'Reservation deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createReservation,
  getMyReservations,
  getAllReservations,
  updateReservationStatus,
  deleteReservation,
};
