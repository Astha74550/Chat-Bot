
const mongoose = require('mongoose')

const subscriptionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    required: true
  },

  subscriptionName: {
    type: String,
    required: true
  },

  subscriptionAmount: {
    type: Number,
    required: true
  },

  totalPrompts: {
    type: Number,
    required: true
  },

  remainingPrompts: {
    type: Number,
    required: true
  },

  orderId: {
    type: String,
    required: true,
    unique: true
  },

  subscriptionStatus: {
    type: String,
    enum: ['active', 'exhausted'],
    default: 'active'
  }

}, { timestamps: true })

const Subscription = mongoose.model(
  'Subscription',
  subscriptionSchema
)

module.exports = Subscription
