const CheckoutScreen = {
  template() {
    const slotOptions = DELIVERY_SLOTS_DATA.map(slot => `<option>${esc(slot)}</option>`).join('');
    const paymentOptions = PAYMENT_METHODS_DATA.map(
      method => `<option value="${esc(method.id)}">${esc(method.label)}</option>`
    ).join('');

    return `
      <section class="page" id="page-checkout">
        <div class="welcome">
          <div>
            <div class="eyebrow"></div>
            <h1>Complete your order</h1>
          </div>
        </div>
        <div class="two-col">
          <div class="panel">
            <h2 style="font-size:17px;margin-top:0">Delivery details</h2>
            <div class="field">
              <label for="customerName">Full name</label>
              <input id="customerName" value="">
            </div>
            <div class="field">
              <label for="customerPhone">Phone number</label>
              <input id="customerPhone" placeholder="+92 3XX XXXXXXX">
            </div>
            <div class="field">
              <label for="customerAddress">Delivery address</label>
              <textarea id="customerAddress" rows="3" placeholder="House, street, area, city"></textarea>
            </div>
            <div class="field">
              <label for="deliverySlot">Delivery slot</label>
              <select id="deliverySlot">${slotOptions}</select>
            </div>
            <h2 style="font-size:17px">Payment method</h2>
            <div class="field">
              <select id="paymentMethod" aria-label="Payment method" onchange="updatePaymentGatewayNote()">${paymentOptions}</select>
            </div>
            <div id="paymentGatewayNote" class="payment-note"></div>
          </div>
          <div class="panel">
            <h2 style="font-size:17px;margin-top:0">Your order</h2>
            <div id="checkoutSummary"></div>
            <button class="primary full" id="placeOrderBtn" onclick="placeOrder()">Place order →</button>
          </div>
        </div>
      </section>
    `;
  },

  render() {
    const catalog = getAllProducts();
    const summaryEl = document.getElementById('checkoutSummary');
    if (!summaryEl) return;

    const totals = cartTotals();
    const itemLines = Object.entries(appState.cart)
      .map(([id, qty]) => {
        const product = catalog.find(item => item.id === Number(id));
        if (!product) return '';
        return `<div class="total-line"><span>${esc(product.name)} × ${qty}</span><strong>${money(product.price * qty)}</strong></div>`;
      })
      .join('');

    summaryEl.innerHTML =
      itemLines +
      `<div class="total-line"><span>Subtotal</span><strong>${money(totals.subtotal)}</strong></div>` +
      `<div class="total-line"><span>Delivery</span><strong>${totals.delivery ? money(totals.delivery) : 'Free'}</strong></div>` +
      `<div class="total-line grand"><span>Total</span><strong>${money(totals.total)}</strong></div>`;

    updateCheckoutPaymentOptions();
    updatePaymentGatewayNote();
  }
};

function prefillCheckoutFromProfile(profile) {
  if (!profile) return;
  const nameEl = document.getElementById('customerName');
  const phoneEl = document.getElementById('customerPhone');
  const addressEl = document.getElementById('customerAddress');
  const fullName = [profile.first_name, profile.last_name].filter(Boolean).join(' ').trim();
  if (nameEl && !nameEl.value) nameEl.value = fullName || profile.username || '';
  if (phoneEl && !phoneEl.value && profile.phone) phoneEl.value = profile.phone;
  if (addressEl && !addressEl.value && profile.address) addressEl.value = profile.address;
}

function updateCheckoutPaymentOptions() {
  const select = document.getElementById('paymentMethod');
  if (!select) return;
  const methods = (appState.paymentConfig && appState.paymentConfig.methods) || PAYMENT_METHODS_DATA.map(m => ({ ...m, available: true }));
  const currentValue = select.value || 'cod';
  select.innerHTML = methods
    .map(m => `<option value="${esc(m.id)}">${esc(m.label)}${m.available === false ? ' (configure keys in .env)' : ''}</option>`)
    .join('');
  if (methods.some(m => m.id === currentValue)) {
    select.value = currentValue;
  }
}

function updatePaymentGatewayNote() {
  const noteEl = document.getElementById('paymentGatewayNote');
  const method = document.getElementById('paymentMethod')?.value || 'cod';
  if (!noteEl) return;

  if (method === 'card') {
    const gatewayReady = Boolean(appState.paymentConfig && appState.paymentConfig.configured);
    noteEl.textContent = gatewayReady
      ? 'Secure card payment powered by Stripe Payment Gateway API.'
      : 'Card payment requires STRIPE_SECRET_KEY and STRIPE_PUBLISHABLE_KEY in backend/.env.';
  } else {
    noteEl.textContent = isSignedIn()
      ? 'Pay in cash when your groceries arrive. Order is saved to your MySQL account.'
      : 'Cash on delivery. Sign in on Profile to sync orders with the MySQL backend.';
  }
}

function renderCheckout() {
  CheckoutScreen.render();
}

async function placeOrder() {
  if (!Object.keys(appState.cart).length) {
    toast('Your cart is empty');
    showPage('search');
    return;
  }

  const name = document.getElementById('customerName').value.trim();
  const phone = document.getElementById('customerPhone').value.trim();
  const address = document.getElementById('customerAddress').value.trim();
  const slot = document.getElementById('deliverySlot').value;
  const paymentMethod = document.getElementById('paymentMethod').value || 'cod';

  if (!name || !phone || !address) {
    toast('Please complete your delivery details');
    return;
  }

  // Signed-in backend flow (Django + DRF + MySQL + FCM + Stripe Payment Gateway)
  if (isSignedIn()) {
    try {
      let paymentIntentId = '';
      if (paymentMethod === 'card') {
        const intent = await SmartCartAPI.createPaymentIntent();
        paymentIntentId = intent.payment_intent_id;
        toast('Payment intent created. Complete Stripe Elements confirmation with publishable key.');
        const verification = await SmartCartAPI.verifyPayment(paymentIntentId);
        if (!verification.paid) {
          toast(`Payment status: ${verification.status}. Complete payment before finalizing.`);
          return;
        }
      }

      const res = await SmartCartAPI.createOrder({
        name,
        phone,
        address,
        slot,
        payment_method: paymentMethod,
        payment_intent_id: paymentIntentId
      });

      appState.orders.unshift(res.order);
      appState.activeOrder = res.order;
      appState.cart = (res.cart && res.cart.cart_map) || {};
      const notifs = await SmartCartAPI.getNotifications();
      appState.notifications = notifs || [];
      saveState();
      updateCartCount(true);
      toast('Order placed successfully');
      showPage('tracking');
      return;
    } catch (err) {
      toast(err.message || 'Could not place order');
      return;
    }
  }

  // Offline / guest local preview fallback
  const totals = cartTotals();
  const order = {
    id: 'SC' + Date.now().toString().slice(-7),
    date: new Date().toLocaleString(),
    items: { ...appState.cart },
    total: totals.total,
    status: ORDER_STAGES_DATA[1],
    name,
    phone,
    address,
    payment: paymentMethod === 'card' ? 'Card (Payment Gateway)' : 'Cash on delivery',
    slot
  };

  appState.orders.unshift(order);
  appState.activeOrder = order;
  appState.cart = {};
  appState.notifications.unshift({
    icon: 'check',
    title: 'Your order is confirmed',
    body: `Order ${order.id} · ${money(order.total)}`,
    time: 'Just now',
    read: false
  });

  saveState();
  updateCartCount();
  toast('Order saved locally (sign in to save to MySQL)');
  showPage('tracking');
}
