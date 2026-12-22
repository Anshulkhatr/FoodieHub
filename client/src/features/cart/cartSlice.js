import { createSlice } from '@reduxjs/toolkit';

const buildCartKey = (item) => {
  const portion = item.portion || 'Regular';
  const spiceLevel = item.spiceLevel || 'Medium';
  const addOnsKey = (item.addOns || [])
    .map((a) => a.name)
    .sort()
    .join(',');
  return `${item.menuItem}__${portion}__${spiceLevel}__${addOnsKey}`;
};

const storedItems = (JSON.parse(localStorage.getItem('cartItems')) || []).map((item) => ({
  ...item,
  cartKey: item.cartKey || buildCartKey(item),
}));

const initialState = {
  items: storedItems,
  appliedVoucher: null, // { code, title, type, value, category, discount, isCoupon? }
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addItem: (state, action) => {
      const payload = action.payload;
      const cartKey = payload.cartKey || buildCartKey(payload);
      const item = {
        ...payload,
        portion: payload.portion || 'Regular',
        spiceLevel: payload.spiceLevel || 'Medium',
        addOns: payload.addOns || [],
        cartKey,
      };
      const existItem = state.items.find((x) => (x.cartKey || x.menuItem) === cartKey);
      if (existItem) {
        existItem.quantity += item.quantity;
      } else {
        state.items.push(item);
      }
      localStorage.setItem('cartItems', JSON.stringify(state.items));
    },
    removeItem: (state, action) => {
      const key = action.payload;
      state.items = state.items.filter((x) => x.cartKey !== key && x.menuItem !== key);
      localStorage.setItem('cartItems', JSON.stringify(state.items));
    },
    updateQty: (state, action) => {
      const { id, quantity } = action.payload;
      const existItem = state.items.find((x) => x.cartKey === id || x.menuItem === id);
      if (existItem) {
        existItem.quantity = quantity;
      }
      localStorage.setItem('cartItems', JSON.stringify(state.items));
    },
    clearCart: (state) => {
      state.items = [];
      state.appliedVoucher = null;
      localStorage.removeItem('cartItems');
    },
    setVoucher: (state, action) => {
      state.appliedVoucher = action.payload; // null to remove
    },
  },
});

export const { addItem, removeItem, updateQty, clearCart, setVoucher } = cartSlice.actions;
export default cartSlice.reducer;
