
const crypto = require('crypto')
const User = require('../models/user')
const Order = require('../models/order')
const Subscription = require('../models/Subscription')

// Our subscription plans
const plans = {
  starter: {
    name: 'Starter Plan',
    amount: 500,
    prompts: 500
  },
  plus: {
    name: 'Plus Plan',
    amount: 600,
    prompts: 1000
  },
  pro: {
    name: 'Pro Plan',
    amount: 900,
    prompts: 2000
  }
}

// Frontend URL
const FRONTEND_URL = 'https://chatbot-frontend-n3py.onrender.com'


// ============================================
// 1. INITIATE EASEBUZZ PAYMENT
// ============================================

const createPayment = async (req, res) => {
  try {
    const { planId } = req.body

    // Check selected plan
    const selectedPlan = plans[planId]

    if (!selectedPlan) {
      return res.status(400).json({
        message: 'Invalid subscription plan.'
      })
    }

    // Get logged-in user
    const user = await User.findById(req.userId)

    if (!user) {
      return res.status(404).json({
        message: 'User not found.'
      })
    }

    if (!user.phone) {
      return res.status(400).json({
        message: 'Please add your phone number before purchasing a plan.'
      })
    }

    // Check Easebuzz credentials
    const key = process.env.EASEBUZZ_KEY
    const salt = process.env.EASEBUZZ_SALT

    if (!key || !salt) {
      return res.status(500).json({
        message: 'Easebuzz credentials are not configured.'
      })
    }

    // Generate unique order and transaction IDs
    const orderId = `ORD-${crypto.randomUUID()}`
    const txnid = `TXN-${crypto.randomUUID()}`

    const amount = selectedPlan.amount.toFixed(2)
    const productinfo = selectedPlan.name
    const firstname = user.name.trim().split(' ')[0]
    const email = user.email
    const phone = user.phone

    // UDF fields
    const udf1 = ''
    const udf2 = ''
    const udf3 = ''
    const udf4 = ''
    const udf5 = ''
    const udf6 = ''
    const udf7 = ''
    const udf8 = ''
    const udf9 = ''
    const udf10 = ''

    // Generate SHA-512 request hash
    const hashString = [
      key,
      txnid,
      amount,
      productinfo,
      firstname,
      email,
      udf1,
      udf2,
      udf3,
      udf4,
      udf5,
      udf6,
      udf7,
      udf8,
      udf9,
      udf10,
      salt
    ].join('|')

    const hash = crypto
      .createHash('sha512')
      .update(hashString)
      .digest('hex')

    // Create pending order
    await Order.create({
      userId: user._id,
      orderId,
      orderName: selectedPlan.name,
      amount: selectedPlan.amount,
      transactionId: txnid,
      paymentStatus: 'pending',
      paymentGateway: 'easebuzz'
    })

    // Prepare form-urlencoded data
    const formData = new URLSearchParams({
      key,
      txnid,
      amount,
      productinfo,
      firstname,
      phone,
      email,
      surl: process.env.EASEBUZZ_SUCCESS_URL,
      furl: process.env.EASEBUZZ_FAILURE_URL,
      hash,
      udf1,
      udf2,
      udf3,
      udf4,
      udf5,
      udf6,
      udf7
    })

    // Send request to Easebuzz
    const response = await fetch(
      `${process.env.EASEBUZZ_BASE_URL}/payment/initiateLink`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: formData
      }
    )

    const data = await response.json()

    // Check Easebuzz response
    if (!response.ok || Number(data.status) !== 1 || !data.data) {
      await Order.updateOne(
        { transactionId: txnid },
        { $set: { paymentStatus: 'failed' } }
      )

      return res.status(502).json({
        message: 'Unable to initiate payment.',
        details: data
      })
    }

    // Send access key to frontend
    return res.status(200).json({
      message: 'Payment initiated successfully.',
      accessKey: data.data,
      orderId,
      transactionId: txnid
    })

  } catch (error) {
    console.error('Create payment error:', error.message)

    return res.status(500).json({
      message: 'Something went wrong while initiating payment.'
    })
  }
}


// ============================================
// 2. VERIFY EASEBUZZ CALLBACK HASH
// ============================================

const verifyEasebuzzHash = (body) => {
  const salt = process.env.EASEBUZZ_SALT

  const hashString = [
    salt,
    body.status || '',
    body.udf10 || '',
    body.udf9 || '',
    body.udf8 || '',
    body.udf7 || '',
    body.udf6 || '',
    body.udf5 || '',
    body.udf4 || '',
    body.udf3 || '',
    body.udf2 || '',
    body.udf1 || '',
    body.email || '',
    body.firstname || '',
    body.productinfo || '',
    body.amount || '',
    body.txnid || '',
    body.key || ''
  ].join('|')

  const expectedHash = crypto
    .createHash('sha512')
    .update(hashString)
    .digest('hex')

  const receivedHash = (body.hash || '').toLowerCase()

  if (!/^[a-f0-9]{128}$/.test(receivedHash)) {
    return false
  }

  return crypto.timingSafeEqual(
    Buffer.from(expectedHash, 'hex'),
    Buffer.from(receivedHash, 'hex')
  )
}


// ============================================
// 3. PAYMENT SUCCESS CALLBACK
// ============================================

const paymentSuccess = async (req, res) => {
  let order
  let subscriptionCreated = false
  let creditsAdded = false

  try {
    const body = req.body

    // Verify Easebuzz merchant key and hash
    if (
      body.key !== process.env.EASEBUZZ_KEY ||
      !verifyEasebuzzHash(body)
    ) {
      return res.status(400).send('Invalid payment verification.')
    }

    // Verify payment status
    if (body.status !== 'success') {
      return res.status(400).send('Payment was not successful.')
    }

    // Find order using transaction ID
    order = await Order.findOne({
      transactionId: body.txnid
    })

    if (!order) {
      return res.status(404).send('Order not found.')
    }

    // Verify payment amount
    const callbackAmount = Math.round(Number(body.amount) * 100)
    const orderAmount = Math.round(Number(order.amount) * 100)

    if (
      !Number.isFinite(callbackAmount) ||
      callbackAmount !== orderAmount
    ) {
      return res.status(400).send('Payment amount mismatch.')
    }

    // Prevent duplicate crediting
    if (order.paymentStatus === 'success') {
      return res.redirect(
        `${FRONTEND_URL}/dashboard?payment=success`
      )
    }

    // Claim this order for processing
    const claimedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        paymentStatus: 'pending'
      },
      {
        $set: { paymentStatus: 'processing' }
      },
      { new: true }
    )

    if (!claimedOrder) {
      return res.redirect(
        `${FRONTEND_URL}/dashboard?payment=processing`
      )
    }

    // Identify purchased plan
    const selectedPlan = Object.values(plans).find(
      plan => plan.name === order.orderName
    )

    if (!selectedPlan) {
      throw new Error('Plan details not found.')
    }

    // Create subscription record
    await Subscription.create({
      userId: order.userId,
      subscriptionName: order.orderName,
      subscriptionAmount: order.amount,
      totalPrompts: selectedPlan.prompts,
      remainingPrompts: selectedPlan.prompts,
      orderId: order.orderId,
      subscriptionStatus: 'active'
    })

    subscriptionCreated = true

    // Add purchased prompts to existing balance
    const userUpdate = await User.updateOne(
      { _id: order.userId },
      {
        $inc: {
          totalPrompts: selectedPlan.prompts,
          remainingPrompts: selectedPlan.prompts
        },
        $set: {
          plan: Object.keys(plans).find(
            id => plans[id].name === order.orderName
          ),
          subscriptionStatus: 'active'
        }
      }
    )

    if (userUpdate.matchedCount === 0) {
      throw new Error('User not found while adding prompts.')
    }

    creditsAdded = true

    // Mark order as successful
    await Order.updateOne(
      { _id: order._id, paymentStatus: 'processing' },
      { $set: { paymentStatus: 'success' } }
    )

    // Redirect to dashboard
    return res.redirect(
      `${FRONTEND_URL}/dashboard?payment=success`
    )

  } catch (error) {
    console.error('Payment success callback error:', error.message)

    if (order) {
      if (creditsAdded) {
        // Credits were added. Preserve successful status.
        await Order.updateOne(
          { _id: order._id },
          { $set: { paymentStatus: 'success' } }
        )
      } else {
        // Remove incomplete subscription record
        if (subscriptionCreated) {
          await Subscription.deleteOne({
            orderId: order.orderId
          })
        }

        // Allow a safe retry
        await Order.updateOne(
          { _id: order._id, paymentStatus: 'processing' },
          { $set: { paymentStatus: 'pending' } }
        )
      }
    }

    return res.status(500).send('Payment processing failed.')
  }
}


// ============================================
// 4. PAYMENT FAILURE CALLBACK
// ============================================

const paymentFailure = async (req, res) => {
  try {
    const body = req.body

    // Verify callback authenticity
    if (
      body.key !== process.env.EASEBUZZ_KEY ||
      !verifyEasebuzzHash(body)
    ) {
      return res.status(400).send('Invalid payment verification.')
    }

    // Find order
    const order = await Order.findOne({
      transactionId: body.txnid
    })

    if (!order) {
      return res.status(404).send('Order not found.')
    }

    // Verify amount
    const callbackAmount = Math.round(Number(body.amount) * 100)
    const orderAmount = Math.round(Number(order.amount) * 100)

    if (
      !Number.isFinite(callbackAmount) ||
      callbackAmount !== orderAmount
    ) {
      return res.status(400).send('Payment amount mismatch.')
    }

    // Mark pending order as failed
    if (order.paymentStatus === 'pending') {
      await Order.updateOne(
        {
          _id: order._id,
          paymentStatus: 'pending'
        },
        {
          $set: { paymentStatus: 'failed' }
        }
      )
    }

    return res.redirect(
      `${FRONTEND_URL}/dashboard?payment=failed`
    )

  } catch (error) {
    console.error('Payment failure callback error:', error.message)

    return res.status(500).send(
      'Unable to process payment failure.'
    )
  }
}


// ============================================
// 5. EXPORT CONTROLLERS
// ============================================

module.exports = {
  createPayment,
  paymentSuccess,
  paymentFailure
}
