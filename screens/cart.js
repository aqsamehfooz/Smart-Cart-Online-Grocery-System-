const CartScreen = {
  template() {
    return `
      <section class="page" id="page-cart">
        <div class="welcome">
          <div>
            <div class="eyebrow"></div>
            <h1>My shopping cart</h1>
          </div>
        </div>
        <div class="two-col">
          <div class="panel"><div id="cartItems"></div></div>
          <div class="panel">
            <h2 style="font-size:17px;margin-top:0">Order summary</h2>
            <div id="cartSummary"></div>
            <button class="primary full" id="checkoutBtn" onclick="showPage('checkout')">Continue to checkout →</button>
            <button class="text-btn full" onclick="showPage('search')">Continue shopping</button>
          </div>
        </div>
      </section>
    `;
  },

  render() {
    const catalog = getAllProducts();
    const entries = Object.entries(appState.cart).filter(([, qty]) => qty > 0);
    const box = document.getElementById('cartItems');
    if (!box) return;

    if (!entries.length) {
      box.innerHTML = `
        <div class="empty">
          <div class="big">${ICON_DATA.cartLg}</div>
          <strong>Your cart is waiting for something fresh.</strong>
          <p>Add a few favourites to get started.</p>
          <button class="primary" onclick="showPage('search')">Explore groceries</button>
        </div>
      `;
    } else {
      const totalItems = entries.reduce((sum, [, qty]) => sum + qty, 0);
      box.innerHTML = `
        <h2 style="font-size:17px;margin-top:0">Cart items (${totalItems})</h2>
        <div class="product-list">
          ${entries.map(([id, qty]) => {
            const product = catalog.find(item => item.id === Number(id));
            if (!product) return '';
            const safeName = esc(product.name);
            const safeInitials = esc(initials(product.name));
            return `
              <div class="list-row">
                <div class="list-thumb">
                  <img
                    src="${esc(resolveProductImage(product, 240))}"
                    alt="${safeName}"
                    loading="lazy"
                    onerror="this.style.display='none';this.parentElement.textContent='${safeInitials}'"
                  >
                </div>
                <div class="list-info">
                  <strong>${safeName}</strong>
                  <small>${esc(product.desc || product.description || '')}</small>
                  <b class="price">${money(product.price * qty)}</b>
                </div>
                <div class="qty">
                  <button onclick="changeQty(${id}, -1)" aria-label="Decrease quantity of ${safeName}">−</button>
                  ${qty}
                  <button onclick="changeQty(${id}, 1)" aria-label="Increase quantity of ${safeName}">+</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    const totals = cartTotals();
    const summaryEl = document.getElementById('cartSummary');
    if (summaryEl) {
      summaryEl.innerHTML = `
        <div class="total-line"><span>Subtotal</span><strong>${money(totals.subtotal)}</strong></div>
        <div class="total-line"><span>Delivery</span><strong>${totals.delivery ? money(totals.delivery) : totals.subtotal ? 'Free' : '—'}</strong></div>
        <div class="total-line grand"><span>Total</span><strong>${money(totals.total)}</strong></div>
        <p class="muted">Free delivery on orders of ${money(DELIVERY_CONFIG.freeThreshold)} or more.</p>
      `;
    }

    const checkoutBtn = document.getElementById('checkoutBtn');
    if (checkoutBtn) {
      checkoutBtn.disabled = !entries.length;
      checkoutBtn.style.opacity = entries.length ? 1 : 0.5;
    }
  }
};

function cartTotals() {
  const catalog = getAllProducts();
  const subtotal = Object.entries(appState.cart).reduce((sum, [id, qty]) => {
    const product = catalog.find(item => item.id === Number(id));
    return sum + (product ? product.price * qty : 0);
  }, 0);
  const delivery = subtotal ? (subtotal >= DELIVERY_CONFIG.freeThreshold ? 0 : DELIVERY_CONFIG.standardFee) : 0;
  return { subtotal, delivery, total: subtotal + delivery };
}

function updateCartCount(skipSave = false) {
  if (!skipSave) saveState();
  const count = Object.values(appState.cart).reduce((sum, qty) => sum + qty, 0);
  const sideBadge = document.getElementById('cartCountSide');
  if (sideBadge) sideBadge.textContent = count;

  document.querySelectorAll('.mobile-nav [data-page="cart"]').forEach(btn => {
    btn.innerHTML = `<span class="m-ico">${ICON_DATA.cart}</span>Cart ${count ? `(${count})` : ''}`;
  });
}

async function addToCart(id, quantity = 1) {
  const product = getAllProducts().find(item => item.id === Number(id));
  if (!product) return false;
  const qty = Math.max(1, Number(quantity) || 1);

  if (isSignedIn()) {
    try {
      const res = await SmartCartAPI.addCartItem(id, qty);
      appState.cart = res.cart_map || {};
      updateCartCount();
      if (document.getElementById('page-cart')?.classList.contains('active')) renderCart();
      toast(product.name + ' added to cart');
      return true;
    } catch (err) {
      toast(err.message || 'Could not update cart');
      return false;
    }
  }

  appState.cart[id] = (appState.cart[id] || 0) + qty;
  updateCartCount();
  if (document.getElementById('page-cart')?.classList.contains('active')) renderCart();
  toast(product.name + ' added to cart');
  return true;
}

async function changeQty(id, delta) {
  const nextQty = (appState.cart[id] || 0) + delta;
  await setCartQty(id, nextQty);
}

async function setCartQty(id, quantity) {
  const product = getAllProducts().find(item => item.id === Number(id));
  if (!product) return false;
  const clamped = Math.max(0, Math.min(99, Number(quantity) || 0));

  if (isSignedIn()) {
    try {
      const res = await SmartCartAPI.updateCartItem(id, clamped);
      appState.cart = res.cart_map || {};
      updateCartCount();
      if (document.getElementById('page-cart')?.classList.contains('active')) renderCart();
      return true;
    } catch (err) {
      toast(err.message || 'Could not update quantity');
      return false;
    }
  }

  if (clamped) appState.cart[id] = clamped;
  else delete appState.cart[id];
  updateCartCount();
  if (document.getElementById('page-cart')?.classList.contains('active')) renderCart();
  return true;
}

function renderCart() {
  CartScreen.render();
}
