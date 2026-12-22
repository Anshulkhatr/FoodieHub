const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [
    {
      menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
      quantity: { type: Number, required: true },
      price: { type: Number, required: true },
      portion: { type: String, default: 'Regular' },
      spiceLevel: { type: String, default: 'Medium' },
      addOns: [{
        name: { type: String },
        price: { type: Number, default: 0 },
      }],
    }
  ],
  subtotal: { type: Number },
  discountAmount: { type: Number, default: 0 },
  couponCode: { type: String, default: '' },
  totalPrice: { type: Number, required: true },
  deliveryAddress: {
    label: { type: String, default: '' },
    street: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    zip: { type: String, default: '' },
    phone: { type: String, default: '' },
  },
  paymentMethod: {
    type: String,
    enum: ['COD', 'Card', 'UPI'],
    default: 'UPI',
  },
  specialInstructions: { type: String, default: '' },
  status: {
    type: String,
    enum: ['Pending', 'Preparing', 'Ready', 'Out for Delivery', 'Delivered', 'Cancelled'],
    default: 'Pending',
  },
  statusHistory: [
    {
      status: { type: String },
      timestamp: { type: Date, default: Date.now }
    }
  ],
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
