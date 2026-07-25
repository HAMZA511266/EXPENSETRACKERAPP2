const express = require('express');
const {protect} = require('../middleware/auth');
const {
  getGoals,
  createGoal,
  updateGoal,
  contributeToGoal,
  deleteGoal,
} = require('../controllers/goalController');

const router = express.Router();

router.use(protect);

router.get('/', getGoals);
router.post('/', createGoal);
router.put('/:id', updateGoal);
router.patch('/:id/contribute', contributeToGoal);
router.delete('/:id', deleteGoal);

module.exports = router;
