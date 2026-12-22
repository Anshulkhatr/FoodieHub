const SWEET_KEYWORDS = [
  'ice cream', 'icecream', 'cone', 'sundae', 'cake', 'pastry', 'brownie',
  'gulab', 'rasmalai', 'kulfi', 'dessert', 'cookie', 'oreo', 'chocolate',
  'waffle', 'donut', 'cheesecake', 'mousse', 'halwa', 'kheer', 'jalebi',
  'ladoo', 'barfi', 'pudding', 'pie', 'tart', 'sweet',
];

const DRINK_KEYWORDS = [
  'tea', 'chai', 'coffee', 'latte', 'cappuccino', 'espresso', 'juice',
  'shake', 'milkshake', 'smoothie', 'lassi', 'soda', 'mojito', 'cola',
  'pepsi', 'coke', 'sprite', 'fanta', 'drink', 'beverage', 'cooler',
  'lemonade', 'water', 'mocktail', 'boba',
];

const CAKE_KEYWORDS = ['cake', 'cheesecake', 'torte', 'gateau'];

const BREAD_KEYWORDS = ['naan', 'roti', 'paratha', 'kulcha', 'bread', 'chapati', 'bhatura', 'puri'];

const PIZZA_KEYWORDS = ['pizza', 'margherita', 'pepperoni'];

const BURGER_KEYWORDS = ['burger', 'sandwich', 'wrap', 'roll', 'sub'];

const PASTA_KEYWORDS = ['pasta', 'penne', 'alfredo', 'arrabbiata', 'spaghetti', 'macaroni', 'noodle'];

const INDIAN_RICE_KEYWORDS = ['biryani', 'pulao', 'rice', 'khichdi', 'curd', 'dal', 'paneer', 'tikka', 'masala', 'curry', 'korma', 'chole', 'rajma', 'dosa', 'idli', 'vada', 'uttapam'];

const matchesAny = (text, keywords) => keywords.some((kw) => text.includes(kw));

export function getDishCustomizations(item) {
  const category = (item?.category || '').toLowerCase();
  const name = (item?.name || '').toLowerCase();
  const combined = `${category} ${name}`;

  // Admin-defined custom portions/add-ons take priority when present
  const customPortions = item?.customizations?.portions?.length ? item.customizations.portions : null;
  const customAddOns = item?.customizations?.addOns?.length ? item.customizations.addOns : null;

  // 1. Cakes
  if (category === 'cakes' || matchesAny(name, CAKE_KEYWORDS)) {
    return {
      portions: customPortions || [
        { name: '0.5 Kg', priceDelta: 0 },
        { name: '1 Kg', priceDelta: 350 },
      ],
      preferenceLabel: 'Sweetness Level',
      preferences: ['Less Sweet', 'Regular', 'Extra Sweet'],
      defaultPreference: 'Regular',
      isSpice: false,
      addOns: customAddOns || [
        { name: 'Choco Chips', price: 35 },
        { name: 'Birthday Message Tag', price: 20 },
        { name: 'Candles Pack', price: 25 },
        { name: 'Extra Frosting', price: 45 },
      ],
    };
  }

  // 2. Ice Cream & Desserts
  if (category === 'desserts' || category === 'ice cream' || matchesAny(combined, SWEET_KEYWORDS)) {
    return {
      portions: customPortions || [
        { name: 'Regular', priceDelta: 0 },
        { name: 'Large', priceDelta: 50 },
      ],
      preferenceLabel: 'Sweetness Level',
      preferences: ['Less Sweet', 'Regular', 'Extra Sweet'],
      defaultPreference: 'Regular',
      isSpice: false,
      addOns: customAddOns || [
        { name: 'Chocolate Syrup', price: 25 },
        { name: 'Choco Chips', price: 30 },
        { name: 'Sprinkles', price: 20 },
        { name: 'Whipped Cream', price: 35 },
      ],
    };
  }

  // 3. Beverages & Drinks
  if (category === 'beverages' || category === 'drinks' || matchesAny(combined, DRINK_KEYWORDS)) {
    return {
      portions: customPortions || [
        { name: 'Regular', priceDelta: 0 },
        { name: 'Large', priceDelta: 40 },
      ],
      preferenceLabel: 'Sweetness / Ice',
      preferences: ['No Ice', 'Less Sweet', 'Regular', 'Extra Sweet'],
      defaultPreference: 'Regular',
      isSpice: false,
      addOns: customAddOns || [
        { name: 'Ice Cream Scoop', price: 40 },
        { name: 'Whipped Cream', price: 30 },
        { name: 'Honey Drizzle', price: 20 },
        { name: 'Mint Leaves', price: 10 },
      ],
    };
  }

  // 4. Breads
  if (category === 'breads' || matchesAny(name, BREAD_KEYWORDS)) {
    return {
      portions: customPortions || [
        { name: '1 Pc', priceDelta: 0 },
        { name: '2 Pcs', priceDelta: 40 },
      ],
      preferenceLabel: null,
      preferences: [],
      defaultPreference: '',
      isSpice: false,
      addOns: customAddOns || [
        { name: 'Extra Butter', price: 15 },
        { name: 'Garlic Topping', price: 20 },
        { name: 'Mint Chutney', price: 20 },
      ],
    };
  }

  // 5. Pizzas
  if (category === 'pizzas' || matchesAny(name, PIZZA_KEYWORDS)) {
    return {
      portions: customPortions || [
        { name: 'Regular (7")', priceDelta: 0 },
        { name: 'Medium (10")', priceDelta: 120 },
        { name: 'Large (12")', priceDelta: 220 },
      ],
      preferenceLabel: 'Spice Level',
      preferences: ['Mild', 'Medium', 'Spicy', 'Extra Spicy'],
      defaultPreference: 'Medium',
      isSpice: true,
      addOns: customAddOns || [
        { name: 'Extra Cheese', price: 50 },
        { name: 'Olives & Jalapeños', price: 40 },
        { name: 'Garlic Dip', price: 30 },
        { name: 'Stuffed Crust', price: 70 },
      ],
    };
  }

  // 6. Burgers / Fast Food
  if (category === 'burgers' || category === 'fast food' || matchesAny(name, BURGER_KEYWORDS)) {
    return {
      portions: customPortions || [
        { name: 'Single', priceDelta: 0 },
        { name: 'Double', priceDelta: 70 },
      ],
      preferenceLabel: 'Spice Level',
      preferences: ['Mild', 'Medium', 'Spicy', 'Extra Spicy'],
      defaultPreference: 'Medium',
      isSpice: true,
      addOns: customAddOns || [
        { name: 'Extra Cheese', price: 40 },
        { name: 'Crispy Fries', price: 60 },
        { name: 'Garlic Mayo Dip', price: 30 },
        { name: 'Jalapeños', price: 20 },
      ],
    };
  }

  // 7. Pasta
  if (category === 'pasta' || matchesAny(name, PASTA_KEYWORDS)) {
    return {
      portions: customPortions || [
        { name: 'Regular', priceDelta: 0 },
        { name: 'Large', priceDelta: 70 },
      ],
      preferenceLabel: 'Spice Level',
      preferences: ['Mild', 'Medium', 'Spicy', 'Extra Spicy'],
      defaultPreference: 'Medium',
      isSpice: true,
      addOns: customAddOns || [
        { name: 'Extra Cheese', price: 45 },
        { name: 'Garlic Bread', price: 60 },
        { name: 'Olives', price: 30 },
        { name: 'Herbs & Chili Flakes', price: 15 },
      ],
    };
  }

  // 8. Indian / Biryani / South Indian / North Indian
  if (
    ['north indian', 'south indian', 'biryani', 'mains'].includes(category) ||
    matchesAny(combined, INDIAN_RICE_KEYWORDS)
  ) {
    return {
      portions: customPortions || [
        { name: 'Regular', priceDelta: 0 },
        { name: 'Large', priceDelta: 80 },
      ],
      preferenceLabel: 'Spice Level',
      preferences: ['Mild', 'Medium', 'Spicy', 'Extra Spicy'],
      defaultPreference: 'Medium',
      isSpice: true,
      addOns: customAddOns || [
        { name: 'Mint Chutney', price: 20 },
        { name: 'Raita', price: 35 },
        { name: 'Onion Salad', price: 25 },
        { name: 'Extra Butter / Ghee', price: 30 },
      ],
    };
  }

  // 9. Default savory dishes (Chinese, Starters, Sides, etc.)
  return {
    portions: customPortions || [
      { name: 'Regular', priceDelta: 0 },
      { name: 'Large', priceDelta: 60 },
    ],
    preferenceLabel: 'Spice Level',
    preferences: ['Mild', 'Medium', 'Spicy', 'Extra Spicy'],
    defaultPreference: 'Medium',
    isSpice: true,
    addOns: customAddOns || [
      { name: 'Extra Dip / Sauce', price: 25 },
      { name: 'Crispy Salad', price: 35 },
      { name: 'Extra Cheese', price: 40 },
    ],
  };
}
