const jwt = require('jsonwebtoken')

const authMiddleware = (req, res, next) => {
  try {
    // Read the token from the HTTP-only cookie
    const token = req.cookies?.token

    if (!token) {
      return res.status(401).json({
        message: 'Please log in to access this resource.'
      })
    }

    // Verify the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    // Attach the authenticated user's ID to the request
    req.userId = decoded.userId

    next()
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired authentication token.'
    })
  }
}

module.exports = authMiddleware