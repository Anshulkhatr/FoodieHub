const User = require('../models/User');
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

const generateVoucherCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return 'FH-' + Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

const COUPON_META = {
  '15% Off Total':    { type: 'percentage',  value: 15, category: null },
  '25% Off Total':    { type: 'percentage',  value: 25, category: null },
  '50% Off Total':    { type: 'percentage',  value: 50, category: null },
};

const registerUser = async (req, res) => {
  const { name, email, password, role } = req.body;
  try {
    const userExists = await User.findOne({ email });
    if (userExists) return res.status(400).json({ message: 'User already exists' });

    const user = await User.create({ name, email, password, role });
    if (user) {
      res.status(201).json({
        _id: user._id, name: user.name, email: user.email, role: user.role,
        loyaltyPoints: user.loyaltyPoints,
        favorites: user.favorites || [],
        addresses: user.addresses || [],
        token: generateToken(user._id)
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const loginUser = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id, name: user.name, email: user.email, role: user.role,
        loyaltyPoints: user.loyaltyPoints,
        favorites: user.favorites || [],
        addresses: user.addresses || [],
        token: generateToken(user._id)
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('favorites');
    if (user) {
      // Filter out expired vouchers and mark used ones
      const now = new Date();
      const validVouchers = user.vouchers.filter(v => {
        if (v.isUsed) return false;
        if (v.expiresAt && v.expiresAt < now) return false;
        return true;
      });

      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        loyaltyPoints: user.loyaltyPoints,
        vouchers: validVouchers,
        favorites: user.favorites || [],
        addresses: user.addresses || [],
        createdAt: user.createdAt,
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const redeemPoints = async (req, res) => {
  const { cost, title } = req.body;
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.loyaltyPoints < cost) {
      return res.status(400).json({ message: 'Not enough points' });
    }

    const meta = COUPON_META[title];
    if (!meta) return res.status(400).json({ message: 'Unknown coupon type' });

    const code = generateVoucherCode();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 3);

    user.loyaltyPoints -= cost;
    const newVoucher = { code, title, ...meta, expiresAt };
    user.vouchers.push(newVoucher);
    await user.save();

    res.json({
      message: `Redeemed: ${title}`,
      loyaltyPoints: user.loyaltyPoints,
      voucherCode: code,
      voucher: { ...newVoucher, isUsed: false },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const applyVoucher = async (req, res) => {
  const { code, cartTotal } = req.body;
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const now = new Date();
    const voucher = user.vouchers.find(v => 
      v.code === code.toUpperCase() && 
      !v.isUsed && 
      (!v.expiresAt || v.expiresAt > now)
    );
    if (!voucher) return res.status(400).json({ message: 'Invalid, expired, or already used voucher code' });

    let discount = 0;
    if (voucher.type === 'percentage') {
      discount = Math.floor((cartTotal * voucher.value) / 100);
    }
    // free_item discount is handled on the frontend by removing the cheapest eligible item price

    res.json({
      valid: true,
      title: voucher.title,
      type: voucher.type,
      value: voucher.value,
      category: voucher.category,
      discount,
      code: voucher.code,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const markVoucherUsed = async (req, res) => {
  const { code } = req.body;
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const voucher = user.vouchers.find(v => v.code === code);
    if (voucher) { voucher.isUsed = true; await user.save(); }
    res.json({ message: 'Voucher marked as used' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (user) {
      if (user.role === 'admin') {
        return res.status(400).json({ message: 'Cannot delete admin user' });
      }
      await user.deleteOne();
      res.json({ message: 'User removed' });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      user.name = req.body.name || user.name;
      user.email = req.body.email || user.email;
      if (req.body.password) {
        user.password = req.body.password;
      }
      const updatedUser = await user.save();
      res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        loyaltyPoints: updatedUser.loyaltyPoints,
        token: generateToken(updatedUser._id),
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const toggleFavorite = async (req, res) => {
  const { menuItemId } = req.params;
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const idx = user.favorites.findIndex(id => id.toString() === menuItemId);
    let isFavorite = false;
    if (idx >= 0) {
      user.favorites.splice(idx, 1);
      isFavorite = false;
    } else {
      user.favorites.push(menuItemId);
      isFavorite = true;
    }
    await user.save();
    res.json({ isFavorite, favorites: user.favorites });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getFavorites = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('favorites');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user.favorites || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const addAddress = async (req, res) => {
  const { label, street, city, state, zip, phone, isDefault } = req.body;
  if (!street || !city) {
    return res.status(400).json({ message: 'Street and city are required' });
  }
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (isDefault || user.addresses.length === 0) {
      user.addresses.forEach(a => { a.isDefault = false; });
    }

    user.addresses.push({
      label: label || 'Home',
      street: street.trim(),
      city: city.trim(),
      state: state || '',
      zip: zip || '',
      phone: phone || '',
      isDefault: Boolean(isDefault) || user.addresses.length === 0,
    });

    await user.save();
    res.status(201).json(user.addresses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.addresses = user.addresses.filter(a => a._id.toString() !== req.params.addressId);
    if (user.addresses.length > 0 && !user.addresses.some(a => a.isDefault)) {
      user.addresses[0].isDefault = true;
    }
    await user.save();
    res.json(user.addresses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const setDefaultAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.addresses.forEach(a => {
      a.isDefault = a._id.toString() === req.params.addressId;
    });
    await user.save();
    res.json(user.addresses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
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
};

