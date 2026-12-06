const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const { generateCaptcha, verifyCaptcha } = require('../utils/captcha');

const sendTokenResponse = (user, statusCode, res) => {
  const accessToken = jwt.sign(
    { id: user._id, role: user.role, email: user.email },
    process.env.JWT_ACCESS_SECRET || 'asms_jwt_access_secret_super_key_2025_secure_!@#',
    { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' }
  );

  const refreshToken = jwt.sign(
    { id: user._id },
    process.env.JWT_REFRESH_SECRET || 'asms_jwt_refresh_secret_super_key_2025_secure_$%^',
    { expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d' }
  );

  // Store refresh token
  user.refreshTokens = user.refreshTokens || [];
  user.refreshTokens.push(refreshToken);
  user.lastLogin = new Date();
  user.save({ validateBeforeSave: false });

  const isProduction = process.env.NODE_ENV === 'production';

  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: 15 * 60 * 1000
  });

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  const userObj = user.toObject();
  delete userObj.password;
  delete userObj.refreshTokens;

  res.status(statusCode).json({
    success: true,
    user: userObj,
    accessToken
  });
};

// @desc    Get SVG CAPTCHA
// @route   GET /api/auth/captcha
const getCaptcha = (req, res) => {
  const captcha = generateCaptcha();
  res.json({
    success: true,
    captchaId: captcha.captchaId,
    svg: captcha.data
  });
};

// @desc    Login User
// @route   POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password, captchaId, captchaText, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    // Validate CAPTCHA if provided
    if (captchaId) {
      const isCaptchaValid = verifyCaptcha(captchaId, captchaText);
      if (!isCaptchaValid) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_CAPTCHA',
          message: 'Invalid or expired CAPTCHA code. Please try again.'
        });
      }
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials or user does not exist'
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please check your password.'
      });
    }

    // Role check if UI explicitly submitted role
    if (role && user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `Account is registered as '${user.role}', not '${role}'. Please switch role tabs.`
      });
    }

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

// @desc    Get Current User Profile & Role Info
// @route   GET /api/auth/me
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    let extraProfile = null;

    if (user.role === 'student') {
      extraProfile = await Student.findOne({ userId: user._id }).populate('classId');
    } else if (user.role === 'teacher') {
      extraProfile = await Teacher.findOne({ userId: user._id }).populate('assignedClasses subjectIds');
    }

    res.json({
      success: true,
      user,
      profile: extraProfile
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Refresh Token
// @route   POST /api/auth/refresh
const refresh = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) {
      return res.status(401).json({ success: false, message: 'No refresh token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET || 'asms_jwt_refresh_secret_super_key_2025_secure_$%^');
    const user = await User.findById(decoded.id);

    if (!user || !user.refreshTokens.includes(token)) {
      return res.status(401).json({ success: false, message: 'Invalid or revoked refresh token' });
    }

    // Issue fresh access token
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

    res.json({ success: true, accessToken: newAccessToken });
  } catch (error) {
    res.status(401).json({ success: false, message: 'Invalid refresh token' });
  }
};

// @desc    Logout
// @route   POST /api/auth/logout
const logout = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (req.user && token) {
      await User.findByIdAndUpdate(req.user._id, {
        $pull: { refreshTokens: token }
      });
    }

    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');

    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Pinned Categories
// @route   POST /api/auth/pinned
const updatePinned = async (req, res, next) => {
  try {
    const { pinnedFilters } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { pinnedFilters },
      { new: true }
    );

    res.json({
      success: true,
      pinnedFilters: user.pinnedFilters
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Unlock Session
// @route   POST /api/auth/unlock
const unlockSession = async (req, res, next) => {
  try {
    const { password } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password. Session remains locked.'
      });
    }

    res.json({
      success: true,
      message: 'Session unlocked successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Profile (name, email, phone, avatar)
// @route   PUT /api/auth/profile
const updateProfile = async (req, res, next) => {
  try {
    const { name, email, phone } = req.body;
    const updateData = {};

    if (name && name.trim()) updateData.name = name.trim();
    if (email && email.trim()) {
      // Check if email already taken by another user
      const existing = await User.findOne({ email: email.toLowerCase(), _id: { $ne: req.user._id } });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Email is already in use by another account.' });
      }
      updateData.email = email.toLowerCase().trim();
    }
    if (phone !== undefined) updateData.phone = phone.trim();

    // Handle avatar file upload
    if (req.file) {
      updateData.avatar = `/uploads/avatars/${req.file.filename}`;
    }

    const user = await User.findByIdAndUpdate(req.user._id, updateData, { new: true, runValidators: true });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change Password
// @route   PUT /api/auth/change-password
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Please provide current password and new password.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters long.' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.matchPassword(currentPassword);

    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCaptcha,
  login,
  getMe,
  refresh,
  logout,
  updatePinned,
  unlockSession,
  updateProfile,
  changePassword
};
