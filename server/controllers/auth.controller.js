
const bcrypt = require('bcrypt')
const User = require('../models/user')
const jwt = require('jsonwebtoken')
// Signup controller
const signup = async (req, res) => {
  try {
    const { name, email, password,phone } = req.body

    // 1. Validate required fields
    if (!name?.trim() || !email?.trim() || !password || !phone?.trim()) {
      return res.status(400).json({
        message: 'Please fill in all fields.'
      })
    }

    // 2. Validate password length
    if (password.length < 8) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters long.'
      })
    }

    // 3. Normalize email
    const normalizedEmail = email.trim().toLowerCase()

    // 4. Check whether the user already exists
    const existingUser = await User.findOne({
      email: normalizedEmail
    })

    if (existingUser) {
      return res.status(409).json({
        message: 'An account with this email already exists.'
      })
    }

    // 5. Hash the password
    const hashedPassword = await bcrypt.hash(password, 12)

    // 6. Create the user in MongoDB
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone.trim()
    })

    console.log('User saved successfully:', user.email)

    // 7. Send success response
    return res.status(201).json({
      message: 'Account created successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone:  user.phone
      }
    })
  } catch (error) {
    console.error('Signup error:', error)

    // Handle duplicate email errors from MongoDB
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'An account with this email already exists.'
      })
    }

    return res.status(500).json({
      message: 'Unable to create your account right now.'
    })
  }
}

// Login controller
const login = async (req, res) => {
  try {
    const { email, password } = req.body

    // 1. Validate required fields
    if (!email?.trim() || !password) {
      return res.status(400).json({
        message: 'Please enter your email and password.'
      })
    }

    // 2. Find the registered user
    const user = await User.findOne({
      email: email.trim().toLowerCase()
    })

    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      })
    }

    // 3. Verify the password
    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    )

    if (!isPasswordValid) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      })
    }

    // 4. Generate JWT
    const token = jwt.sign(
      { userId: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    )

    // 5. Set HTTP-only authentication cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'none',
      maxAge: 24 * 60 * 60 * 1000,
      path: '/'
    })

    // 6. Send successful login response
    return res.status(200).json({
      message: 'Login successful.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    })
  } catch (error) {
    console.error('Login error:', error.message)

    return res.status(500).json({
      message: 'Unable to log in right now.'
    })
  }
}


// Logout controller
const logout = (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
  })

  return res.status(200).json({
    message: 'Logged out successfully.'
  })
}
module.exports = { signup, login,logout }

