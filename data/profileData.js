const PROFILE_LINKS_DATA = [
  {
    icon: 'receiptNav',
    title: 'My orders',
    subtitle: 'View previous purchases',
    action: "showPage('orders')"
  },
  {
    icon: 'pin',
    title: 'Track delivery',
    subtitle: 'Follow your active order',
    action: "showPage('tracking')"
  },
  {
    icon: 'boxSm',
    title: 'Delivery address',
    subtitle: 'Manage your saved address',
    action: 'editAddress()'
  },
  {
    icon: 'bellNav',
    title: 'Notifications',
    subtitle: 'Manage your updates',
    action: "showPage('notifications')"
  }
];

const PROFILE_PREFERENCES_DATA = [
  {
    id: 'promoToggle',
    label: 'Receive offers and product recommendations',
    checked: true
  },
  {
    id: 'orderUpdatesToggle',
    label: 'Receive essential order updates',
    checked: true
  }
];
