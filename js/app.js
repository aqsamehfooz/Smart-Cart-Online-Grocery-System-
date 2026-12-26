function mountShell() {
  const brandMark = document.getElementById('brandMark');
  const searchIcon = document.getElementById('searchIcon');
  const bellBtn = document.getElementById('topBellBtn');
  const floatingAiBtn = document.getElementById('floatingAiBtn');
  const sidebarNav = document.getElementById('sidebarNav');
  const mobileNav = document.getElementById('mobileNav');

  if (brandMark) brandMark.innerHTML = ICON_DATA.leaf;
  if (searchIcon) searchIcon.innerHTML = ICON_DATA.searchSm;
  if (bellBtn) bellBtn.innerHTML = ICON_DATA.bell;
  if (floatingAiBtn) floatingAiBtn.innerHTML = ICON_DATA.sparkleLg;
  if (sidebarNav) sidebarNav.innerHTML = buildSidebarNav();
  if (mobileNav) mobileNav.innerHTML = buildMobileNav();
}

function mountScreens() {
  const main = document.getElementById('appMain');
  if (!main) return;

  main.innerHTML = [
    HomeScreen.template(),
    SearchScreen.template(),
    AssistantScreen.template(),
    CartScreen.template(),
    CheckoutScreen.template(),
    TrackingScreen.template(),
    OrdersScreen.template(),
    NotificationsScreen.template(),
    ProfileScreen.template()
  ].join('\n');
}

function bindGlobalEvents() {
  const globalSearch = document.getElementById('globalSearch');
  if (globalSearch) {
    globalSearch.addEventListener('input', event => {
      const pageSearch = document.getElementById('pageSearch');
      if (pageSearch) pageSearch.value = event.target.value;
      appState.activeCategory = 'All';
      showPage('search');
      renderProducts();
    });
  }
}

function updateTopAvatar() {
  const topAvatar = document.querySelector('.avatar');
  if (!topAvatar) return;
  if (isSignedIn() && appState.authUser.avatar_url) {
    topAvatar.innerHTML = `<img src="${esc(appState.authUser.avatar_url)}" alt="${esc(appState.authUser.username)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
  } else {
    const label = isSignedIn()
      ? (appState.authUser.first_name || appState.authUser.username || 'A')[0].toUpperCase()
      : 'A';
    topAvatar.textContent = label;
  }
}

async function syncAuthenticatedData() {
  if (!isSignedIn()) return;

  try {
    const [profile, cartData, ordersData, notificationsData, chatHistory] = await Promise.all([
      SmartCartAPI.getProfile(),
      SmartCartAPI.getCart(),
      SmartCartAPI.getOrders(),
      SmartCartAPI.getNotifications(),
      SmartCartAPI.getAssistantHistory()
    ]);

    appState.authUser = profile;
    appState.cart = cartData.cart_map || {};
    appState.orders = ordersData || [];
    appState.activeOrder = appState.orders[0] || null;
    appState.notifications = notificationsData || [];
    appState.assistantMessages = (chatHistory || []).map(m => ({ role: m.role, text: m.text }));
    saveState();

    prefillCheckoutFromProfile(profile);
    updateTopAvatar();
    updateCartCount(true);
    renderAssistantMessages();
    renderProfile();
    renderOrders();
    renderTracking();
    renderNotifications();
    if (document.getElementById('page-cart')?.classList.contains('active')) renderCart();
  } catch (err) {
    if (err.status === 401) {
      clearAuthSession();
      updateTopAvatar();
      renderProfile();
    } else {
      console.warn('Could not sync authenticated user data:', err);
    }
  }
}

async function connectBackend() {
  try {
    const health = await SmartCartAPI.health();
    appState.backendOnline = true;
    appState.backendHealth = health;

    if (health && health.delivery) {
      DELIVERY_CONFIG.freeThreshold = health.delivery.free_threshold;
      DELIVERY_CONFIG.standardFee = health.delivery.standard_fee;
    }

    const [categories, products, paymentConfig] = await Promise.all([
      SmartCartAPI.getCategories(),
      SmartCartAPI.getProducts(),
      SmartCartAPI.getPaymentConfig()
    ]);

    if (Array.isArray(categories) && categories.length) {
      appState.categories = categories;
    }
    if (Array.isArray(products) && products.length) {
      appState.products = products;
    }
    appState.paymentConfig = paymentConfig;

    renderHome();
    renderProducts();
    updateCheckoutPaymentOptions();

    if (appState.authToken) {
      await syncAuthenticatedData();
    } else {
      renderProfile();
    }
  } catch (err) {
    appState.backendOnline = false;
    console.info('Smart Cart backend offline — running in local preview mode.');
    renderProfile();
  }
}

function initApp() {
  mountShell();
  mountScreens();
  bindGlobalEvents();
  renderHome();
  renderProducts();
  updateCartCount(true);
  renderAssistantMessages();
  renderProfile();
  updateTopAvatar();
  connectBackend();
}

initApp();
