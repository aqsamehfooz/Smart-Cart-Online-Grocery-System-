const DELIVERY_CONFIG = {
  freeThreshold: 1500,
  standardFee: 120
};

const ORDER_STAGES_DATA = [
  'Order placed',
  'Order confirmed',
  'Preparing order',
  'Out for delivery',
  'Delivered'
];

const DELIVERY_SLOTS_DATA = [
  'Earliest available',
  'Today, 4 PM – 6 PM',
  'Today, 6 PM – 8 PM',
  'Tomorrow, 9 AM – 12 PM'
];

const PAYMENT_METHODS_DATA = [
  { id: 'cod', label: 'Cash on delivery' },
  { id: 'card', label: 'Card (Payment Gateway)' }
];
