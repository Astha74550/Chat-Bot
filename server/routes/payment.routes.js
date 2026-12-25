
const express = require('express')
const router = express.Router()

const authMiddleware = require('../middleware/auth.middleware')

const {
  createPayment,
  paymentSuccess,
  paymentFailure
} = require('../controllers/payment.controller')

// Initiate payment (logged-in users only)
router.post('/create-order', authMiddleware, createPayment)

// Easebuzz callbacks (no auth middleware)
router.post('/success', paymentSuccess)
router.post('/failure', paymentFailure)

module.exports = router
