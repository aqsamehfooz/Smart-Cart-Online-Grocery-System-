const SIDEBAR_NAV_DATA = [
  {
    label: 'Menu',
    items: [
      { page: 'home', label: 'Home', icon: 'home' },
      { page: 'search', label: 'Explore products', icon: 'searchNav' },
      { page: 'assistant', label: 'AI Assistant', icon: 'sparkle' },
      { page: 'cart', label: 'My cart', icon: 'cartNav', badgeId: 'cartCountSide' },
      { page: 'tracking', label: 'Track order', icon: 'pin' }
    ]
  },
  {
    label: 'Account',
    items: [
      { page: 'orders', label: 'Order history', icon: 'receiptNav' },
      { page: 'notifications', label: 'Notifications', icon: 'bellNav' },
      { page: 'profile', label: 'My profile', icon: 'userNav' }
    ]
  }
];

const MOBILE_NAV_DATA = [
  { page: 'home', label: 'Home', icon: 'homeNav' },
  { page: 'search', label: 'Explore', icon: 'searchMobile' },
  { page: 'assistant', label: 'AI', icon: 'sparkleMobile' },
  { page: 'cart', label: 'Cart', icon: 'cart' },
  { page: 'profile', label: 'Profile', icon: 'userMobile' }
];
