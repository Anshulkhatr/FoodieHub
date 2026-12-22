import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import axiosInstance from '../utils/axiosInstance';
import { addItem } from '../features/cart/cartSlice';
import { setFavorites } from '../features/auth/authSlice';
import Spinner from '../components/Spinner';
import {
  ArrowLeft, ShoppingCart, Star, Tag, CheckCircle,
  XCircle, ExternalLink, ChevronRight, Clock, Flame, Leaf,
  Star as LucideStar, Heart, Trash2, MessageSquare, SlidersHorizontal
} from 'lucide-react';
import InfiniteSlider from '../components/InfiniteSlider';

const DEFAULT_PORTIONS = [
  { name: 'Regular', priceDelta: 0 },
  { name: 'Large', priceDelta: 60 },
];

const SPICE_LEVELS = ['Mild', 'Medium', 'Spicy', 'Extra Spicy'];

const DEFAULT_ADDONS = [
  { name: 'Extra Cheese', price: 40 },
  { name: 'Mint Chutney', price: 20 },
  { name: 'Garlic Dip', price: 30 },
  { name: 'Crispy Salad', price: 35 },
];

const Badge = ({ children, color = 'default' }) => {
  const colors = {
    default: 'bg-surface border border-border text-text-muted',
    green:   'bg-emerald-500/15 border border-emerald-500/30 text-emerald-500',
    red:     'bg-red-500/15 border border-red-500/30 text-red-500',
    amber:   'bg-amber-500/15 border border-amber-500/30 text-amber-500',
    primary: 'bg-primary/15 border border-primary/30 text-primary',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${colors[color]}`}>
      {children}
    </span>
  );
};

const MenuItemDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  // Customizations
  const [portion, setPortion] = useState('Regular');
  const [spiceLevel, setSpiceLevel] = useState('Medium');
  const [selectedAddOns, setSelectedAddOns] = useState([]);

  // Reviews
  const [reviews, setReviews] = useState([]);
  const [canReview, setCanReview] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMessage, setReviewMessage] = useState(null);

  const isFavorite = data && user?.favorites?.some(
    (f) => (typeof f === 'string' ? f : f._id) === data.item._id
  );

  const fetchReviews = async (itemId) => {
    try {
      const { data: revData } = await axiosInstance.get(`/reviews/${itemId}`);
      setReviews(revData);
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
    }
  };

  useEffect(() => {
    setLoading(true);
    setImgLoaded(false);
    setAdded(false);
    setQty(1);
    setPortion('Regular');
    setSpiceLevel('Medium');
    setSelectedAddOns([]);
    setReviewMessage(null);

    axiosInstance.get(`/menu/${id}`)
      .then((r) => {
        setData(r.data);
        const itemPortions = r.data.item?.customizations?.portions;
        if (itemPortions && itemPortions.length > 0) {
          setPortion(itemPortions[0].name);
        }
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false));

    fetchReviews(id);

    if (user) {
      axiosInstance.get(`/reviews/${id}/can-review`)
        .then((r) => setCanReview(r.data.canReview))
        .catch(() => setCanReview(false));
    } else {
      setCanReview(false);
    }
  }, [id, user]);

  const handleToggleFavorite = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const { data: favData } = await axiosInstance.post(`/auth/favorites/${data.item._id}`);
      dispatch(setFavorites(favData.favorites));
    } catch (err) {
      console.error('Failed to toggle favorite:', err);
    }
  };

  const toggleAddOn = (addOn) => {
    setSelectedAddOns((prev) =>
      prev.some((a) => a.name === addOn.name)
        ? prev.filter((a) => a.name !== addOn.name)
        : [...prev, addOn]
    );
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setReviewSubmitting(true);
    setReviewMessage(null);
    try {
      const { data: res } = await axiosInstance.post(`/reviews/${id}`, {
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setData((prev) => ({
        ...prev,
        item: { ...prev.item, rating: res.rating, numReviews: res.numReviews },
      }));
      setReviewComment('');
      setReviewMessage({ type: 'success', text: 'Thank you! Your review has been saved.' });
      await fetchReviews(id);
    } catch (err) {
      setReviewMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to submit review',
      });
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      const { data: res } = await axiosInstance.delete(`/reviews/${reviewId}`);
      setData((prev) => ({
        ...prev,
        item: { ...prev.item, rating: res.rating, numReviews: res.numReviews },
      }));
      await fetchReviews(id);
    } catch (err) {
      console.error('Failed to delete review:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Spinner size={48} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 text-center px-4">
        <div className="text-7xl">🍽️</div>
        <h2 className="text-2xl font-bold text-text-primary">Item not found</h2>
        <p className="text-text-muted">This dish may have been removed from our menu.</p>
        <button
          onClick={() => navigate('/menu')}
          className="mt-2 px-6 py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary/90 transition-all"
        >
          Back to Menu
        </button>
      </div>
    );
  }

  const { item, related } = data;
  const portions = item.customizations?.portions?.length ? item.customizations.portions : DEFAULT_PORTIONS;
  const addOns = item.customizations?.addOns?.length ? item.customizations.addOns : DEFAULT_ADDONS;

  const selectedPortionObj = portions.find((p) => p.name === portion) || portions[0];
  const addOnsTotal = selectedAddOns.reduce((sum, a) => sum + Number(a.price || 0), 0);
  const unitPrice = Number(item.price || 0) + Number(selectedPortionObj?.priceDelta || 0) + addOnsTotal;

  const handleAddToCart = () => {
    dispatch(addItem({
      menuItem: item._id,
      name: item.name,
      price: unitPrice,
      category: item.category,
      quantity: qty,
      image: item.image,
      portion,
      spiceLevel,
      addOns: selectedAddOns,
    }));
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  const displayRating = item.numReviews > 0 ? Number(item.rating).toFixed(1) : 'New';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in-up">

      {/* ── Back button ── */}
      <button
        onClick={() => navigate(-1)}
        className="mb-8 inline-flex items-center gap-2 text-text-muted hover:text-primary transition-colors group"
      >
        <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform duration-200" />
        <span className="text-sm font-medium">Back</span>
      </button>

      {/* ── Hero card ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-16">

        {/* Image */}
        <div className="relative rounded-3xl overflow-hidden bg-surface border border-border shadow-2xl
                        shadow-black/20 group aspect-[4/3] lg:aspect-auto lg:min-h-[460px]">
          {!imgLoaded && (
            <div className="absolute inset-0 flex items-center justify-center bg-surface">
              <Spinner size={36} />
            </div>
          )}
          <img
            src={item.image || 'https://placehold.co/800x600?text=No+Image'}
            alt={item.name}
            onLoad={() => setImgLoaded(true)}
            className={`w-full h-full object-cover transition-all duration-700
              group-hover:scale-105 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
          />
          {/* price badge */}
          <div className="absolute top-4 right-4 flex flex-col items-end gap-2">
            {item.originalPrice > item.price && (
              <div className="bg-primary text-white font-black text-sm px-3 py-1.5 rounded-2xl shadow-xl shadow-primary/30 animate-bounce-slow">
                {Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)}% DISCOUNT
              </div>
            )}
            <div className="bg-black/60 backdrop-blur-md text-white font-heading font-bold text-xl px-4 py-2 rounded-2xl shadow-lg border border-white/10">
              ₹{unitPrice.toFixed(0)}
            </div>
          </div>
          {/* availability + favorite */}
          <div className="absolute top-4 left-4 flex items-center gap-2">
            {item.isAvailable
              ? <Badge color="green"><CheckCircle size={12} /> Available</Badge>
              : <Badge color="red"><XCircle size={12} /> Unavailable</Badge>}
            <button
              onClick={handleToggleFavorite}
              title={isFavorite ? 'Remove from Favorites' : 'Save to Favorites'}
              className={`p-2 rounded-full backdrop-blur-md border shadow-md transition-all active:scale-90 ${
                isFavorite
                  ? 'bg-red-500 border-red-500 text-white'
                  : 'bg-white/90 border-white text-text-muted hover:text-red-500'
              }`}
            >
              <Heart size={18} className={isFavorite ? 'fill-white' : ''} />
            </button>
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
        </div>

        {/* Details panel */}
        <div className="flex flex-col justify-between gap-6">
          <div>
            <div className="flex flex-wrap gap-2 mb-4">
              <Badge color="primary"><Tag size={12} /> {item.category}</Badge>
              <Badge color={item.isVeg ? 'green' : 'red'}>
                {item.isVeg ? '● Veg' : '● Non-Veg'}
              </Badge>
              <Badge color="amber"><Flame size={12} /> Popular Pick</Badge>
            </div>
            <h1 className="text-4xl sm:text-5xl font-heading font-extrabold text-text-primary leading-tight mb-3">
              {item.name}
            </h1>
            <p className="text-text-muted text-base leading-relaxed">{item.desc}</p>
          </div>

          {/* Live Rating */}
          <div className="flex items-center gap-3 py-3 border-y border-border">
            <div className="flex gap-0.5">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star
                  key={i}
                  size={18}
                  className={i <= Math.round(item.rating || 0) ? 'fill-amber-400 text-amber-400' : 'text-border fill-border'}
                />
              ))}
            </div>
            <span className="text-text-muted text-sm">
              <span className="text-text-primary font-bold">{displayRating}</span>
              {' · '}
              {item.numReviews || 0} review{item.numReviews === 1 ? '' : 's'}
            </span>
          </div>

          {/* Customizations & Add-ons */}
          <div className="bg-surface border border-border rounded-2xl p-5 space-y-5">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-text-primary">
              <SlidersHorizontal size={14} className="text-primary" />
              Customize Your Dish
            </div>

            {/* Portion Size */}
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-text-muted mb-2">Portion Size</p>
              <div className="flex flex-wrap gap-2">
                {portions.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => setPortion(p.name)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                      portion === p.name
                        ? 'bg-primary text-white border-primary shadow-md shadow-primary/20'
                        : 'bg-background text-text-muted border-border hover:border-primary/40'
                    }`}
                  >
                    {p.name} {p.priceDelta > 0 ? `(+₹${p.priceDelta})` : ''}
                  </button>
                ))}
              </div>
            </div>

            {/* Spice Level */}
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-text-muted mb-2">Spice Level</p>
              <div className="flex flex-wrap gap-2">
                {SPICE_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSpiceLevel(lvl)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                      spiceLevel === lvl
                        ? 'bg-amber-500 text-white border-amber-500 shadow-md'
                        : 'bg-background text-text-muted border-border hover:border-amber-400'
                    }`}
                  >
                    {lvl === 'Spicy' || lvl === 'Extra Spicy' ? '🌶️ ' : ''}{lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Add-ons */}
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-text-muted mb-2">Optional Add-ons</p>
              <div className="grid grid-cols-2 gap-2">
                {addOns.map((a) => {
                  const active = selectedAddOns.some((s) => s.name === a.name);
                  return (
                    <button
                      key={a.name}
                      type="button"
                      onClick={() => toggleAddOn(a)}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                        active
                          ? 'bg-primary/10 text-primary border-primary'
                          : 'bg-background text-text-muted border-border hover:border-primary/30'
                      }`}
                    >
                      <span>{active ? '✓ ' : '+ '}{a.name}</span>
                      <span className="font-black">₹{a.price}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Price + qty + cart */}
          <div>
            <div className="flex items-end justify-between mb-5">
              <div>
                <p className="text-text-muted text-xs font-bold uppercase tracking-widest mb-1">Customized Price</p>
                <div className="flex items-center gap-3">
                  <p className="text-4xl sm:text-5xl font-heading font-black text-primary">₹{unitPrice.toFixed(2)}</p>
                  {item.originalPrice > item.price && (
                    <span className="text-base text-text-muted line-through decoration-primary/30">
                      ₹{item.originalPrice.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
              {/* Qty stepper */}
              <div className="flex items-center gap-3 bg-surface border border-border rounded-2xl px-4 py-2">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 rounded-full bg-background border border-border text-text-primary font-bold text-lg flex items-center justify-center hover:border-primary hover:text-primary transition-all active:scale-90"
                >−</button>
                <span className="w-6 text-center font-bold text-text-primary text-lg">{qty}</span>
                <button
                  onClick={() => setQty((q) => q + 1)}
                  className="w-8 h-8 rounded-full bg-primary text-white font-bold text-lg flex items-center justify-center hover:bg-primary/90 transition-all active:scale-90"
                >+</button>
              </div>
            </div>

            <button
              onClick={handleAddToCart}
              disabled={!item.isAvailable}
              className={`w-full py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 transition-all duration-300 active:scale-95 shadow-lg ${
                !item.isAvailable
                  ? 'bg-surface border border-border text-text-muted cursor-not-allowed'
                  : added
                    ? 'bg-emerald-500 text-white shadow-emerald-500/30'
                    : 'bg-primary text-white hover:bg-primary/90 shadow-primary/30 hover:shadow-primary/50'
              }`}
            >
              {!item.isAvailable ? (
                <><XCircle size={22} /> Currently Unavailable</>
              ) : added ? (
                <><CheckCircle size={22} className="animate-bounce" /> Added to Cart! ({qty})</>
              ) : (
                <><ShoppingCart size={22} /> Add {qty > 1 ? `${qty}×` : ''} to Cart · ₹{(unitPrice * qty).toFixed(2)}</>
              )}
            </button>

            {item.externalLink && (
              <a
                href={item.externalLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 w-full py-3 rounded-2xl border border-border text-text-muted hover:border-primary hover:text-primary transition-all flex items-center justify-center gap-2 text-sm font-semibold"
              >
                <ExternalLink size={16} /> View More Details
              </a>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: <Leaf size={16} />, label: 'Fresh Ingredients', sub: 'Sourced daily' },
              { icon: <Clock size={16} />, label: 'Prep Time', sub: '15-20 minutes' },
            ].map((chip, i) => (
              <div key={i} className="bg-surface border border-border rounded-2xl p-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                  {chip.icon}
                </div>
                <div>
                  <p className="text-text-primary text-xs font-semibold">{chip.label}</p>
                  <p className="text-text-muted text-xs">{chip.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Ratings & Reviews Section ── */}
      <section className="mb-16 bg-surface border border-border rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <MessageSquare size={22} />
            </div>
            <div>
              <h2 className="text-2xl font-heading font-black text-text-primary">Ratings & Reviews</h2>
              <p className="text-xs text-text-muted font-bold uppercase tracking-widest">
                {item.numReviews || 0} verified customer review{item.numReviews === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          {item.numReviews > 0 && (
            <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 px-4 py-2 rounded-2xl">
              <Star size={20} className="fill-amber-400 text-amber-400" />
              <span className="text-2xl font-heading font-black text-amber-600">{displayRating}</span>
              <span className="text-xs text-amber-700 font-bold">/ 5.0</span>
            </div>
          )}
        </div>

        {/* Review Form */}
        {user ? (
          canReview ? (
            <form onSubmit={handleSubmitReview} className="bg-background border border-border rounded-2xl p-5 mb-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-bold text-text-primary">Write a review for {item.name}</p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        size={22}
                        className={star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-border'}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share what you loved about the taste, spice level, or portion size..."
                className="w-full bg-surface border border-border rounded-xl p-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                required
              />
              {reviewMessage && (
                <p className={`text-xs font-bold ${reviewMessage.type === 'success' ? 'text-green-600' : 'text-red-500'}`}>
                  {reviewMessage.text}
                </p>
              )}
              <button
                type="submit"
                disabled={reviewSubmitting}
                className="px-6 py-2.5 bg-primary text-white text-xs font-black uppercase tracking-widest rounded-xl hover:bg-primary/90 disabled:opacity-50 transition-all"
              >
                {reviewSubmitting ? 'Submitting…' : 'Submit Review'}
              </button>
            </form>
          ) : (
            <div className="bg-background border border-border rounded-2xl p-4 mb-8 text-xs text-text-muted font-medium">
              Order this dish at least once to leave a verified review.
            </div>
          )
        ) : (
          <div className="bg-background border border-border rounded-2xl p-4 mb-8 text-xs text-text-muted font-medium flex items-center justify-between">
            <span>Sign in to share your thoughts on this dish.</span>
            <Link to="/login" className="text-primary font-black uppercase tracking-widest hover:underline">
              Login →
            </Link>
          </div>
        )}

        {/* Reviews List */}
        {reviews.length === 0 ? (
          <div className="text-center py-10 text-text-muted">
            <p className="text-sm font-medium">No reviews yet. Be the first to taste and review!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((rev) => (
              <div key={rev._id} className="bg-background border border-border rounded-2xl p-5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-text-primary text-sm">{rev.userName}</p>
                    <p className="text-[10px] text-text-muted font-medium">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star
                          key={i}
                          size={13}
                          className={i <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-border'}
                        />
                      ))}
                    </div>
                    {(user?._id === rev.user || user?.role === 'admin') && (
                      <button
                        onClick={() => handleDeleteReview(rev._id)}
                        className="text-text-muted hover:text-red-500 p-1"
                        title="Delete review"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-sm text-text-muted leading-relaxed">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Related items ── */}
      {related && related.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-heading font-bold text-text-primary">
                More from <span className="text-primary">{item.category}</span>
              </h2>
              <p className="text-text-muted text-sm mt-1">You might also like these</p>
            </div>
            <Link to="/menu" className="flex items-center gap-1 text-primary text-sm font-semibold hover:gap-2 transition-all duration-200">
              View All <ChevronRight size={16} />
            </Link>
          </div>
          <InfiniteSlider
            items={related}
            title="More Gourmet Selections"
            subtitle={`Explore more delicious options from ${item.category}`}
            icon={LucideStar}
            aspectRatio="aspect-square"
            speed="40s"
          />
        </div>
      )}
    </div>
  );
};

export default MenuItemDetailPage;
