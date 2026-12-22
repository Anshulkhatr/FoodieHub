const express = require('express');
const router = express.Router();
const {
  registerUser,
  loginUser,
  getUserProfile,
  redeemPoints,
  applyVoucher,
  markVoucherUsed,
  getAllUsers,
  deleteUser,
  updateUserProfile,
  toggleFavorite,
  getFavorites,
  addAddress,
  deleteAddress,
  setDefaultAddress,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');


router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/profile', protect, getUserProfile);
router.put('/profile', protect, updateUserProfile);
router.post('/redeem', protect, redeemPoints);
router.post('/apply-voucher', protect, applyVoucher);
router.post('/mark-voucher-used', protect, markVoucherUsed);

// Favorites
router.get('/favorites', protect, getFavorites);
router.post('/favorites/:menuItemId', protect, toggleFavorite);

// Saved Addresses
router.post('/addresses', protect, addAddress);
router.delete('/addresses/:addressId', protect, deleteAddress);
router.put('/addresses/:addressId/default', protect, setDefaultAddress);

// Admin Routes
router.get('/users', protect, admin, getAllUsers);
router.delete('/users/:id', protect, admin, deleteUser);


module.exports = router;
