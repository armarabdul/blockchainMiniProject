const jwt = require('jsonwebtoken');
const User = require('../models/user.model');

exports.authMiddleware = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }

    const token = authHeader.split(' ')[1];

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find user by id
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // Add user to request
    req.user = {
      id: user._id,
      address: user.address
    };

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      tokenPresent: !!req.headers.authorization
    });
    
    // Provide more specific error messages
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Invalid token format' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token has expired. Please login again.' });
    }
    if (error.name === 'CastError' || error.message?.includes('Cast to ObjectId')) {
      return res.status(401).json({ message: 'Invalid user ID in token' });
    }
    
    res.status(401).json({ message: 'Token is not valid', error: error.message });
  }
};