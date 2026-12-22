const express = require('express');
const router = express.Router();
const {
  createReservation,
  getMyReservations,
  getAllReservations,
  updateReservationStatus,
  deleteReservation,
} = require('../controllers/reservationController');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');

router.route('/')
  .post(protect, createReservation)
  .get(protect, admin, getAllReservations);

router.get('/mine', protect, getMyReservations);
router.put('/:id/status', protect, updateReservationStatus);
router.delete('/:id', protect, admin, deleteReservation);

module.exports = router;
