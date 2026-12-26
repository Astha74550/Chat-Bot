const path = require('path')
const express = require('express')
const cors = require('cors')
require('dotenv').config()

const connectDB = require('./config/db')
const authRoutes = require('./routes/auth.routes')
const cookieParser = require('cookie-parser')
const authMiddleware = require('./middleware/auth.middleware')
const User = require('./models/user')
const paymentRoutes = require('./routes/payment.routes')

const app = express()
const PORT = process.env.PORT || 5000
const GEMINI_API_KEY = process.env.GEMINI_API_KEY

app.use(cors({
  origin: 'https://chatbot-frontend-n3py.onrender.com',
  credentials: true
}))
app.use(express.static(path.join(__dirname, '../dist')));

app.use(express.json())
app.use(express.urlencoded({ extended: false }))
app.use(cookieParser())

// Authentication routes
app.use('/api/auth', authRoutes)
app.use('/api/payment', paymentRoutes)


// Get the currently logged-in user
app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password')

    if (!user) {
      return res.status(401).json({
        message: 'User not found.'
      })
    }

    return res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        plan: user.plan,
        totalPrompts: user.totalPrompts,
        remainingPrompts: user.remainingPrompts,
        subscriptionStatus: user.subscriptionStatus,
        subscriptionExpiryDate: user.subscriptionExpiryDate
      }
    })
  } catch (error) {
    console.error('Get current user error:', error.message)

    return res.status(500).json({
      message: 'Unable to fetch user details.'
    })
  }
})


// Chat API with authentication and prompt limits
app.post('/api/chat', authMiddleware, async (req, res) => {
  let promptReserved = false

  const refundPrompt = async () => {
    if (!promptReserved) return

    await User.updateOne(
      { _id: req.userId },
      { $inc: { remainingPrompts: 1 } }
    )

    promptReserved = false
  }

  try {
    const { message } = req.body

    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        reply: 'Please enter a message.'
      })
    }

    if (!GEMINI_API_KEY) {
      return res.status(500).json({
        reply: 'AI API key is not configured.'
      })
    }

    // Reserve one prompt atomically.
    // Only one concurrent request can consume the last credit.
    const user = await User.findOneAndUpdate(
      {
        _id: req.userId,
        remainingPrompts: { $gt: 0 }
      },
      {
        $inc: { remainingPrompts: -1 }
      },
      {
        new: true
      }
    )

    if (!user) {
      const existingUser = await User.findById(req.userId)
        .select('remainingPrompts')

      if (!existingUser) {
        return res.status(401).json({
          reply: 'User not found. Please log in again.'
        })
      }

      return res.status(403).json({
        reply: 'You have used all your prompts. Please upgrade your plan.',
        upgradeRequired: true,
        remainingPrompts: 0
      })
    }

    promptReserved = true

    const apiUrl =
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent'

    
let apiResponse
let data

for (let attempt = 0; attempt < 3; attempt++) {
  try {
    apiResponse = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': GEMINI_API_KEY
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: message.trim() }]
          }
        ]
      })
    })

    data = await apiResponse.json()

    // Retry only temporary service overloads
    if (apiResponse.status !== 503 || attempt === 2) {
      break
    }
  } catch (error) {
    if (attempt === 2) {
      throw error
    }
  }

  // Wait 1 second, then 2 seconds
  await new Promise(resolve =>
    setTimeout(resolve, 1000 * (attempt + 1))
  )
}


    if (!apiResponse.ok) {
      await refundPrompt()

      return res.status(apiResponse.status).json({
        reply: data.error?.message || 'Gemini API request failed.'
      })
    }

    const botReply =
      data.candidates?.[0]?.content?.parts?.[0]?.text

    if (!botReply) {
      await refundPrompt()

      return res.status(502).json({
        reply: 'Gemini returned no text. Please try again.'
      })
    }

    // Successful AI response: keep the reserved prompt deducted.
    promptReserved = false

return res.status(200).json({
  reply: botReply.trim(),
  remainingPrompts: user.remainingPrompts,
  totalPrompts: user.totalPrompts,
  plan: user.plan,
  upgradeRequired: user.remainingPrompts === 0
})

  } catch (error) {
    console.error('Chat API error:', error.message)

    // Refund the prompt if the request failed after reserving it.
    try {
      await refundPrompt()
    } catch (refundError) {
      console.error('Prompt refund error:', refundError.message)
    }

    return res.status(500).json({
      reply: 'Server error: Unable to connect to the AI.'
    })
  }
})


app.get('/', (req, res) => {
  res.send('Chatbot server is running!')
})


// Start server and prepare existing users
const startServer = async () => {
  try {
    await connectDB()

    // Give existing accounts the free-plan fields if they lack them.
    await User.updateMany(
      { remainingPrompts: { $exists: false } },
      {
        $set: {
          plan: 'free',
          totalPrompts: 10,
          remainingPrompts: 10,
          subscriptionStatus: 'inactive',
          subscriptionStartDate: null,
          subscriptionExpiryDate: null
        }
      }
    )

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`)
    })
  } catch (error) {
    console.error('Server startup failed:', error.message)
    process.exit(1)
  }
}
app.get(/.*/, (req, res) => { res.sendFile(path.join(__dirname, '../../dist', 'index.html')); })
startServer()
