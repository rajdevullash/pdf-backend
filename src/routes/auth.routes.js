const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth');
const { authValidators } = require('../middleware/validators');

// Public routes
router.post('/register', authValidators.register, authController.register);
router.post('/login', authValidators.login, authController.login);

// Protected routes
router.get('/me', protect, authController.getMe);
router.put('/password', protect, authValidators.updatePassword, authController.updatePassword);
router.post('/logout', protect, authController.logout);
router.post('/refresh', protect, authController.refreshToken);

module.exports = router;
