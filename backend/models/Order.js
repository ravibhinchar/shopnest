const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [
    {
      productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
      qty: { type: Number, required: true },
      price: { type: Number, required: true }
    }
  ],
  totalAmount: { type: Number, required: true },
  address: {
    fullName: { type: String, required: true },
    street: { type: String, required: true },
    city: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true }
  },
  paymentId: { type: String },
  status: { type: String, enum: ['Pending', 'Delivered', 'Cancelled'], default: 'Pending' },
  paymentStatus: { type: String, enum: ['Pending', 'Paid', 'Failed'], default: 'Paid' },
  refundStatus: { type: String, enum: ['NotRequested', 'Pending', 'Completed', 'Failed'], default: 'NotRequested' },
  refundId: { type: String },
  cancelledAt: { type: Date },
  refundedAt: { type: Date },
  cancelReason: { type: String },
  cancelledBy: { type: String, enum: ['User', 'Admin'] }
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
