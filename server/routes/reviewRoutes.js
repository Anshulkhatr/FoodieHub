const express = require('express');
const router = express.Router();
const {
  getItemReviews,
  addOrUpdateReview,
  deleteReview,
  canReviewItem,
} = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

router.get('/:menuItemId', getItemReviews);
router.get('/:menuItemId/can-review', protect, canReviewItem);
router.post('/:menuItemId', protect, addOrUpdateReview);
router.delete('/:reviewId', protect, deleteReview);

module.exports = router;
