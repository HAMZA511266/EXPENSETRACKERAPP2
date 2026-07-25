const express = require('express');
const {protect} = require('../middleware/auth');
const {uploadAvatar} = require('../config/upload');
const {
  updateProfile,
  updateCurrency,
  updateBudgets,
  getSummary,
  uploadAvatarHandler,
} = require('../controllers/userController');

const router = express.Router();

router.use(protect);

router.put('/profile', updateProfile);
router.put('/currency', updateCurrency);
router.put('/budgets', updateBudgets);
router.get('/summary', getSummary);
router.post('/avatar', uploadAvatar.single('avatar'), uploadAvatarHandler);

module.exports = router;
