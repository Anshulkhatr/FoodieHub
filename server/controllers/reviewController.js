const Review = require('../models/Review');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');

const recalculateItemRating = async (menuItemId) => {
  const reviews = await Review.find({ menuItem: menuItemId });
  const numReviews = reviews.length;
  const rating = numReviews > 0
    ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / numReviews).toFixed(1))
    : 0;
  await MenuItem.findByIdAndUpdate(menuItemId, { rating, numReviews });
  return { rating, numReviews };
};

const getItemReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ menuItem: req.params.menuItemId })
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const addOrUpdateReview = async (req, res) => {
  const { rating, comment } = req.body;
  const { menuItemId } = req.params;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'Rating must be between 1 and 5' });
  }
  if (!comment || !comment.trim()) {
    return res.status(400).json({ message: 'Review comment is required' });
  }

  try {
    const item = await MenuItem.findById(menuItemId);
    if (!item) return res.status(404).json({ message: 'Menu item not found' });

    // Check if user has ordered this item before (soft check info returned)
    const hasOrdered = await Order.exists({
      user: req.user._id,
      'items.menuItem': menuItemId,
      status: { $ne: 'Cancelled' },
    });

    if (!hasOrdered) {
      return res.status(403).json({
        message: 'You can only review dishes you have ordered',
      });
    }

    let review = await Review.findOne({ menuItem: menuItemId, user: req.user._id });
    if (review) {
      review.rating = Number(rating);
      review.comment = comment.trim();
      review.userName = req.user.name;
      await review.save();
    } else {
      review = await Review.create({
        menuItem: menuItemId,
        user: req.user._id,
        userName: req.user.name,
        rating: Number(rating),
        comment: comment.trim(),
      });
    }

    const stats = await recalculateItemRating(menuItemId);
    res.status(201).json({ review, ...stats });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.reviewId);
    if (!review) return res.status(404).json({ message: 'Review not found' });

    if (review.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this review' });
    }

    const menuItemId = review.menuItem;
    await review.deleteOne();
    const stats = await recalculateItemRating(menuItemId);
    res.json({ message: 'Review removed', ...stats });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const canReviewItem = async (req, res) => {
  try {
    const hasOrdered = await Order.exists({
      user: req.user._id,
      'items.menuItem': req.params.menuItemId,
      status: { $ne: 'Cancelled' },
    });
    res.json({ canReview: Boolean(hasOrdered) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getItemReviews, addOrUpdateReview, deleteReview, canReviewItem };
