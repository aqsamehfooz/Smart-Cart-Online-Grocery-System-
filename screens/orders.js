const OrdersScreen = {
  template() {
    return `
      <section class="page" id="page-orders">
        <div class="welcome">
          <div>
            <div class="eyebrow"></div>
            <h1>Order history</h1>
          </div>
        </div>
        <div class="panel" id="ordersContent"></div>
      </section>
    `;
  },

  render() {
    const el = document.getElementById('ordersContent');
    if (!el) return;

    if (!appState.orders.length) {
      el.innerHTML = `<div class="empty"><div class="big">${ICON_DATA.receipt}</div>No orders yet. Your completed purchases will appear here.</div>`;
      return;
    }

    const catalog = getAllProducts();
    el.innerHTML = appState.orders.map(order => {
      const firstId = Object.keys(order.items || {})[0];
      const product = catalog.find(item => item.id === Number(firstId)) || catalog[0];
      const safeName = esc(product.name);
      const safeInitials = esc(initials(product.name));
      const itemCount = Object.values(order.items || {}).reduce((sum, qty) => sum + qty, 0);

      return `
        <div class="list-row" style="margin-bottom:10px">
          <div class="list-thumb">
            <img
              src="${esc(resolveProductImage(product, 240))}"
              alt="${safeName}"
              loading="lazy"
              onerror="this.style.display='none';this.parentElement.textContent='${safeInitials}'"
            >
          </div>
          <div class="list-info">
            <strong>${esc(order.id)}</strong>
            <small>${esc(order.date)} · ${itemCount} items · ${esc(order.status)}</small>
            <b class="price">${money(order.total)}</b>
          </div>
          <button class="text-btn" onclick="reorder('${esc(order.id)}')">Reorder</button>
        </div>
      `;
    }).join('');
  }
};

function renderOrders() {
  OrdersScreen.render();
}

async function reorder(orderId) {
  if (isSignedIn()) {
    try {
      const cartRes = await SmartCartAPI.reorder(orderId);
      appState.cart = cartRes.cart_map || {};
      updateCartCount();
      toast('Items added to your cart');
      showPage('cart');
      return;
    } catch (err) {
      toast(err.message || 'Could not reorder');
      return;
    }
  }

  const order = appState.orders.find(item => item.id === orderId);
  if (!order) return;

  Object.entries(order.items).forEach(([pid, qty]) => {
    appState.cart[pid] = (appState.cart[pid] || 0) + qty;
  });
  updateCartCount();
  toast('Items added to your cart');
  showPage('cart');
}
