const Order = require('../models/Order');
const User = require('../models/User');
const Coupon = require('../models/Coupon');

const getAutoTransitionStatus = (order) => {
  if (['Delivered', 'Cancelled'].includes(order.status)) return null;
  const ageInMinutes = (Date.now() - new Date(order.createdAt).getTime()) / 60000;

  if (order.status === 'Pending' && ageInMinutes >= 2) {
    return 'Preparing';
  }
  if (order.status === 'Preparing' && ageInMinutes >= 8) {
    return 'Ready';
  }
  if (order.status === 'Ready' && ageInMinutes >= 12) {
    return 'Out for Delivery';
  }
  return null;
};

const createOrder = async (req, res) => {
  const {
    items,
    totalPrice,
    subtotal,
    discountAmount,
    couponCode,
    deliveryAddress,
    paymentMethod,
    specialInstructions,
  } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ message: 'No order items' });
  }

  try {
    // Increment coupon usage if a public coupon was used
    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode.toUpperCase().trim() });
      if (coupon) {
        if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
          return res.status(400).json({ message: 'Coupon usage limit reached' });
        }
        coupon.usedCount += 1;
        await coupon.save();
      }
    }

    const computedSubtotal = subtotal !== undefined
      ? Number(subtotal)
      : items.reduce((sum, i) => sum + Number(i.price || 0) * Number(i.quantity || 1), 0);

    const order = new Order({
      user: req.user._id,
      items,
      subtotal: computedSubtotal,
      discountAmount: Number(discountAmount) || 0,
      couponCode: couponCode || '',
      totalPrice,
      deliveryAddress: deliveryAddress || {},
      paymentMethod: paymentMethod || 'UPI',
      specialInstructions: specialInstructions || '',
      status: 'Pending',
      statusHistory: [{ status: 'Pending' }],
    });

    const createdOrder = await order.save();

    // Award Loyalty Points: 10 points per 1 unit of currency (e.g. ₹1)
    const user = await User.findById(req.user._id);
    if (user) {
      user.loyaltyPoints += Math.floor(Number(totalPrice || 0) * 10);
      await user.save();
    }

    res.status(201).json(createdOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate('items.menuItem')
      .sort({ createdAt: -1 });

    const updatedOrders = await Promise.all(orders.map(async (order) => {
      try {
        const newStatus = getAutoTransitionStatus(order);
        if (newStatus && order.status !== newStatus) {
          const freshOrder = await Order.findById(order._id);
          if (freshOrder && !['Delivered', 'Cancelled'].includes(freshOrder.status)) {
            freshOrder.status = newStatus;
            freshOrder.statusHistory.push({ status: newStatus });
            await freshOrder.save();
            return await Order.findById(order._id).populate('items.menuItem');
          }
        }
      } catch (err) {
        console.error(`Auto-transition failed for order ${order._id}:`, err);
      }
      return order;
    }));

    res.json(updatedOrders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find({})
      .populate('user', 'id name')
      .populate('items.menuItem')
      .sort({ createdAt: -1 });

    const updatedOrders = await Promise.all(orders.map(async (order) => {
      try {
        const newStatus = getAutoTransitionStatus(order);
        if (newStatus && order.status !== newStatus) {
          const freshOrder = await Order.findById(order._id);
          if (freshOrder && !['Delivered', 'Cancelled'].includes(freshOrder.status)) {
            freshOrder.status = newStatus;
            freshOrder.statusHistory.push({ status: newStatus });
            await freshOrder.save();
            return await Order.findById(order._id).populate('user', 'id name').populate('items.menuItem');
          }
        }
      } catch (err) {
        console.error(`Auto-transition failed for order ${order._id}:`, err);
      }
      return order;
    }));

    res.json(updatedOrders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateStatus = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const isAdmin = req.user.role === 'admin';
    const isOwner = order.user.toString() === req.user._id.toString();

    if (!isAdmin) {
      if (!isOwner) {
        return res.status(403).json({ message: 'Not authorized to update this order' });
      }
      const nextStatus = req.body.status;
      if (nextStatus === 'Cancelled') {
        if (order.status !== 'Pending') {
          return res.status(400).json({ message: 'Only pending orders can be cancelled' });
        }
      } else if (nextStatus !== 'Delivered') {
        return res.status(403).json({ message: 'Users can only cancel pending orders or mark orders as Delivered' });
      }
    }

    if (req.body.status && req.body.status !== order.status) {
      order.status = req.body.status;
      order.statusHistory.push({ status: req.body.status });
    }

    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (!['Delivered', 'Cancelled'].includes(order.status)) {
      return res.status(400).json({ message: 'Only delivered or cancelled orders can be deleted' });
    }

    await Order.findByIdAndDelete(req.params.id);
    res.json({ message: 'Order removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createOrder, getMyOrders, getAllOrders, updateStatus, deleteOrder };
