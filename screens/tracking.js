const TrackingScreen = {
  template() {
    return `
      <section class="page" id="page-tracking">
        <div class="welcome">
          <div>
            <div class="eyebrow"></div>
            <h1>Order status</h1>
          </div>
        </div>
        <div class="panel" id="trackingContent"></div>
      </section>
    `;
  },

  render() {
    const el = document.getElementById('trackingContent');
    if (!el) return;

    const activeOrder = appState.activeOrder;
    if (!activeOrder) {
      el.innerHTML = `
        <div class="empty">
          <div class="big">${ICON_DATA.box}</div>
          <strong>No active order yet</strong>
          <p>Your order summary will appear here after you place an order.</p>
          <button class="primary" onclick="showPage('search')">Start shopping</button>
        </div>
      `;
      return;
    }

    const catalog = getAllProducts();
    const idx = ORDER_STAGES_DATA.indexOf(activeOrder.status);
    const current = idx === ORDER_STAGES_DATA.length - 1 ? ORDER_STAGES_DATA.length : Math.max(1, idx);
    const firstId = Object.keys(activeOrder.items || {})[0];
    const firstProd = catalog.find(item => item.id === Number(firstId)) || catalog[0];

    el.innerHTML = `
      <div class="status-banner">
        <div>
          <span class="pill">ORDER ${esc(activeOrder.id)}</span>
          <h2 style="font-size:19px;margin:10px 0 4px">${esc(activeOrder.status)}</h2>
          <p class="muted">Delivery slot: ${esc(activeOrder.slot)}</p>
        </div>
        <div class="tracking-thumb">
          <img src="${esc(resolveProductImage(firstProd, 240))}" alt="${esc(firstProd.name)}" loading="lazy">
        </div>
      </div>
      <div class="timeline">
        ${ORDER_STAGES_DATA.map((stage, i) => `
          <div class="step">
            <div class="dot">${i < current ? '✓' : i + 1}</div>
            <div>
              <strong>${esc(stage)}</strong>
              <small>${i < current ? 'Completed' : i === current ? 'In progress' : 'Waiting for update'}</small>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="total-line"><span>Delivery address</span><strong>${esc(activeOrder.address)}</strong></div>
      <div class="total-line"><span>Payment</span><strong>${esc(activeOrder.payment || 'Cash on delivery')}${activeOrder.payment_status ? ` (${esc(activeOrder.payment_status)})` : ''}</strong></div>
      <div class="total-line"><span>Order total</span><strong>${money(activeOrder.total)}</strong></div>
      <button class="text-btn" onclick="advanceOrder()">Advance order status →</button>
    `;
  }
};

function renderTracking() {
  TrackingScreen.render();
}

async function advanceOrder() {
  const activeOrder = appState.activeOrder;
  if (!activeOrder) return;

  if (isSignedIn()) {
    try {
      const res = await SmartCartAPI.advanceOrder(activeOrder.id);
      appState.activeOrder = res.order;
      const idx = appState.orders.findIndex(o => o.id === res.order.id);
      if (idx >= 0) appState.orders[idx] = res.order;
      const notifs = await SmartCartAPI.getNotifications();
      appState.notifications = notifs || [];
      saveState();
      renderTracking();
      toast(res.detail || 'Order status updated');
      return;
    } catch (err) {
      toast(err.message || 'Could not advance order');
      return;
    }
  }

  const idx = ORDER_STAGES_DATA.indexOf(activeOrder.status);
  if (idx < ORDER_STAGES_DATA.length - 1) {
    activeOrder.status = ORDER_STAGES_DATA[idx + 1];
    if (appState.orders[0]) appState.orders[0].status = activeOrder.status;
    appState.notifications.unshift({
      icon: 'truck',
      title: 'Order update: ' + activeOrder.status,
      body: `Your order ${activeOrder.id} has been updated.`,
      time: 'Just now',
      read: false
    });
    saveState();
    renderTracking();
    toast('Order status updated');
  } else {
    toast('Your order is already delivered');
  }
}
