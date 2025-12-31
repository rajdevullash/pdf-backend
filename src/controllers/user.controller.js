const { User } = require('../models');

// @desc    Get user profile
// @route   GET /api/v1/users/profile
// @access  Private
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    res.status(200).json({
      success: true,
      data: { user }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/v1/users/profile
// @access  Private
exports.updateProfile = async (req, res, next) => {
  try {
    const allowedUpdates = ['name', 'avatar'];
    const updates = {};

    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: { user }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user preferences
// @route   PUT /api/v1/users/preferences
// @access  Private
exports.updatePreferences = async (req, res, next) => {
  try {
    const { darkMode, defaultPageSize, defaultFont, language } = req.body;

    const preferences = {};
    if (darkMode !== undefined) preferences['preferences.darkMode'] = darkMode;
    if (defaultPageSize) preferences['preferences.defaultPageSize'] = defaultPageSize;
    if (defaultFont) preferences['preferences.defaultFont'] = defaultFont;
    if (language) preferences['preferences.language'] = language;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: preferences },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Preferences updated successfully',
      data: { preferences: user.preferences }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete user account
// @route   DELETE /api/v1/users/account
// @access  Private
exports.deleteAccount = async (req, res, next) => {
  try {
    const { password } = req.body;

    const user = await User.findById(req.user._id).select('+password');

    // Verify password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Password is incorrect'
      });
    }

    // Soft delete - deactivate account
    user.isActive = false;
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user statistics
// @route   GET /api/v1/users/stats
// @access  Private
exports.getStats = async (req, res, next) => {
  try {
    const { Pdf } = require('../models');

    const [pdfStats] = await Pdf.aggregate([
      { $match: { user: req.user._id, isDeleted: false } },
      {
        $group: {
          _id: null,
          totalPdfs: { $sum: 1 },
          totalSize: { $sum: '$fileSize' },
          totalPages: { $sum: '$pageCount' },
          byType: {
            $push: '$type'
          }
        }
      }
    ]);

    const typeCount = {};
    if (pdfStats?.byType) {
      pdfStats.byType.forEach(type => {
        typeCount[type] = (typeCount[type] || 0) + 1;
      });
    }

    res.status(200).json({
      success: true,
      data: {
        totalPdfs: pdfStats?.totalPdfs || 0,
        totalSize: pdfStats?.totalSize || 0,
        totalPages: pdfStats?.totalPages || 0,
        pdfsByType: typeCount,
        subscription: req.user.subscription
      }
    });
  } catch (error) {
    next(error);
  }
};
