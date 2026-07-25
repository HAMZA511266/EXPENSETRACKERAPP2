const express = require('express');
const {register, login, getMe, forgotPassword, resetPassword, mockSocialAuth} = require('../controllers/authController');
const {protect} = require('../middleware/auth');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/mock-social', mockSocialAuth);

module.exports = router;
