
const mongoose = require('mongoose')

const orderSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    required: true
  },

  orderId: {
    type: String,
    required: true,
    unique: true
  },

  orderName: {
    type: String,
    required: true
  },

  amount: {
    type: Number,
    required: true
  },

  transactionId: {
    type: String,
    required: true,
    unique: true
  },

  paymentStatus: {
    type: String,
    enum: ['pending','processing','success', 'failed'],
    default: 'pending'
  },

  paymentGateway: {
    type: String,
    default: 'easebuzz'
  }

}, { timestamps: true })

const Order = mongoose.model('Order', orderSchema)

module.exports = Order
