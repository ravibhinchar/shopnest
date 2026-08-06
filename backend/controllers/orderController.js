const Order = require('../models/Order');
const sendEmail = require('../utils/sendEmail');
const { processRefund } = require('./paymentController');

const addOrderItems = async (req, res) => {
  try {
    const { items, totalAmount, address, paymentId } = req.body;
    if (items && items.length === 0) {
      return res.status(400).json({ message: 'No order items' });
    } else {
      const order = new Order({
        userId: req.user._id,
        items,
        totalAmount,
        address,
        paymentId,
        paymentStatus: 'Paid'
      });
      const createdOrder = await order.save();

      // Send Order Confirmation Email
      const message = `
        <h2>Order Confirmation</h2>
        <p>Hello ${req.user.name},</p>
        <p>Your order has been successfully placed! Order ID: <strong>${createdOrder._id}</strong></p>
        <p>Total Amount Paid: $${totalAmount.toFixed(2)}</p>
        <p>It will be shipped to: ${address.street}, ${address.city}</p>
        <p>Thank you for shopping with ShopNest!</p>
      `;

      try {
        await sendEmail({
          email: req.user.email,
          subject: 'ShopNest - Order Confirmation',
          message
        });
      } catch (emailError) {
        console.error('Email sending failed, but order was saved:', emailError);
      }

      res.status(201).json(createdOrder);
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).populate('items.productId', 'name image');
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getOrders = async (req, res) => {
  try {
    const orders = await Order.find({}).populate('userId', 'id name').populate('items.productId', 'name image price');
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (status === 'Shipped') {
      return res.status(400).json({ message: 'Shipped status is no longer supported' });
    }
    const order = await Order.findById(req.params.id);
    if (order) {
      if (order.status === 'Cancelled') {
        return res.status(400).json({ message: 'Cannot update a cancelled order.' });
      }
      order.status = status || order.status;
      const updatedOrder = await order.save();
      res.json(updatedOrder);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (req.user.role !== 'admin' && order.userId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized to cancel this order' });
    }

    if (order.status !== 'Pending') {
      return res.status(400).json({ message: 'Only Pending orders can be cancelled' });
    }

    // cancel the order and set refund status to pending
    order.status = 'Cancelled';
    order.cancelledAt = Date.now();
    order.refundStatus = 'Pending';
    order.cancelReason = req.body.cancelReason || 'No reason provided';
    order.cancelledBy = req.user.role === 'admin' ? 'Admin' : 'User';
    await order.save();

    // Attempt Refund
    if (order.paymentId) {
      try {
        const refundResponse = await processRefund(order.paymentId, order.totalAmount);
        if (refundResponse && refundResponse.id) {
          order.refundStatus = 'Completed';
          order.refundId = refundResponse.id;
          order.refundedAt = Date.now();
        } else {
          order.refundStatus = 'Failed';
        }
      } catch (refundError) {
        console.error('Razorpay Refund Error:', refundError);
        order.refundStatus = 'Failed';
      }
      await order.save();
    } else {
      order.refundStatus = 'Failed';
      await order.save();
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const retryRefund = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.status !== 'Cancelled') return res.status(400).json({ message: 'Order is not cancelled' });
    if (order.refundStatus !== 'Failed') return res.status(400).json({ message: 'Refund status must be Failed to retry' });

    if (order.paymentId) {
      try {
        const refundResponse = await processRefund(order.paymentId, order.totalAmount);
        if (refundResponse && refundResponse.id) {
          order.refundStatus = 'Completed';
          order.refundId = refundResponse.id;
          order.refundedAt = Date.now();
        } else {
          order.refundStatus = 'Failed';
        }
      } catch (refundError) {
        console.error('Razorpay Refund Retry Error:', refundError);
        order.refundStatus = 'Failed';
      }
      await order.save();
    }
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { addOrderItems, getMyOrders, getOrders, updateOrderStatus, cancelOrder, retryRefund };
