const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    let token = null;

    if (req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this resource. Please log in.'
      });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET || 'asms_jwt_access_secret_super_key_2025_secure_!@#');
      const user = await User.findById(decoded.id).select('-password');

      if (!user || !user.isActive) {
        return res.status(401).json({
          success: false,
          message: 'User account not found or is deactivated.'
        });
      }

      req.user = user;
      next();
    } catch (err) {
      // Token expired - check for refresh token in cookies
      if (err.name === 'TokenExpiredError' && req.cookies && req.cookies.refreshToken) {
        try {
          const refreshDecoded = jwt.verify(
            req.cookies.refreshToken,
            process.env.JWT_REFRESH_SECRET || 'asms_jwt_refresh_secret_super_key_2025_secure_$%^'
          );
          const user = await User.findById(refreshDecoded.id).select('-password');
          if (user && user.refreshTokens && user.refreshTokens.includes(req.cookies.refreshToken)) {
            // Issue new access token
            const newAccessToken = jwt.sign(
              { id: user._id, role: user.role, email: user.email },
              process.env.JWT_ACCESS_SECRET || 'asms_jwt_access_secret_super_key_2025_secure_!@#',
              { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' }
            );

            res.cookie('accessToken', newAccessToken, {
              httpOnly: true,
              secure: process.env.NODE_ENV === 'production',
              sameSite: 'lax',
              maxAge: 15 * 60 * 1000
            });

            req.user = user;
            return next();
          }
        } catch (refreshErr) {
          // Refresh token also invalid
        }
      }

      return res.status(401).json({
        success: false,
        message: 'Session expired or invalid token. Please log in again.'
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Authentication error: ' + error.message
    });
  }
};

module.exports = { protect };
