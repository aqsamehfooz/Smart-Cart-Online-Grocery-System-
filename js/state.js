const STORAGE_KEY = 'smartCartPreview';

function loadSavedState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch (err) {
    console.warn('Could not read saved preview data', err);
    return {};
  }
}

const savedState = loadSavedState();

const appState = {
  cart: savedState.cart || {},
  orders: savedState.orders || [],
  notifications: savedState.notifications || DEFAULT_NOTIFICATIONS_DATA.map(item => ({ ...item })),
  activeCategory: 'All',
  activeOrder: savedState.activeOrder || null,
  assistantMessages:
    Array.isArray(savedState.assistantMessages) && savedState.assistantMessages.length
      ? savedState.assistantMessages
      : [{ role: 'bot', text: ASSISTANT_DATA.welcome }],

  // Live backend state (Django + DRF + MySQL)
  backendOnline: false,
  backendHealth: null,
  paymentConfig: null,
  authToken: savedState.authToken || '',
  authUser: savedState.authUser || null,
  categories: CATEGORIES_DATA.slice(),
  products: PRODUCTS_DATA.slice()
};

function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        cart: appState.cart,
        orders: appState.orders,
        notifications: appState.notifications,
        activeOrder: appState.activeOrder,
        assistantMessages: appState.assistantMessages,
        authToken: appState.authToken,
        authUser: appState.authUser
      })
    );
  } catch (err) {
    console.warn('Could not save preview data', err);
  }
}

function getAllCategories() {
  return appState.categories && appState.categories.length ? appState.categories : CATEGORIES_DATA;
}

function getAllProducts() {
  return appState.products && appState.products.length ? appState.products : PRODUCTS_DATA;
}

function resolveProductImage(product, width = 600) {
  if (product && product.image_url) {
    return product.image_url;
  }
  return getProductPhotoUrl(product.id, width);
}

function isSignedIn() {
  return Boolean(appState.backendOnline && appState.authToken && appState.authUser);
}

function setAuthSession(token, user) {
  appState.authToken = token || '';
  appState.authUser = user || null;
  saveState();
}

function clearAuthSession() {
  appState.authToken = '';
  appState.authUser = null;
  saveState();
}
