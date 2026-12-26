function findProductFromText(text) {
  const catalog = getAllProducts();
  const normalized = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const exact = catalog
    .slice()
    .sort((a, b) => b.name.length - a.name.length)
    .find(product => normalized.includes(product.name.toLowerCase()));

  if (exact) return exact;

  const sortedAliases = Object.entries(ASSISTANT_DATA.productAliases).sort(
    (a, b) => b[0].length - a[0].length
  );

  for (const [alias, name] of sortedAliases) {
    const pattern = new RegExp('\\b' + alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
    if (pattern.test(normalized)) {
      return catalog.find(product => product.name === name) || null;
    }
  }

  return null;
}

function addAssistantMessage(text, role = 'bot') {
  appState.assistantMessages.push({ role, text: String(text) });
  if (appState.assistantMessages.length > ASSISTANT_DATA.maxMessages) {
    appState.assistantMessages = appState.assistantMessages.slice(-ASSISTANT_DATA.maxMessages);
  }
  saveState();
  renderAssistantMessages();
}

async function startNewAssistantChat() {
  if (isSignedIn()) {
    try {
      const history = await SmartCartAPI.clearAssistantHistory();
      appState.assistantMessages = history.map(m => ({ role: m.role, text: m.text }));
      saveState();
      renderAssistantMessages();
      const mainInput = document.getElementById('chatInput');
      const quickInput = document.getElementById('quickChatInput');
      if (mainInput) mainInput.value = '';
      if (quickInput) quickInput.value = '';
      toast('Started a new chat');
      return;
    } catch (err) {
      console.warn('Could not clear server chat history:', err);
    }
  }

  appState.assistantMessages = [{ role: 'bot', text: ASSISTANT_DATA.welcome }];
  saveState();
  renderAssistantMessages();

  const mainInput = document.getElementById('chatInput');
  const quickInput = document.getElementById('quickChatInput');
  if (mainInput) mainInput.value = '';
  if (quickInput) quickInput.value = '';
  toast('Started a new chat');
}

function assistantReply(query) {
  const catalog = getAllProducts();
  const s = query.toLowerCase().trim();
  const product = findProductFromText(s);
  const quantityMatch = s.match(/\b(\d{1,2})\b/);
  const quantity = quantityMatch ? Math.min(99, Number(quantityMatch[1])) : 1;
  const removeIntent = /\b(remove|delete|take out|subtract)\b/.test(s);
  const addIntent = /\b(add|buy|put|include|order)\b/.test(s);
  const setIntent = /\b(set|make|change|update)\b/.test(s) && /\b(quantity|qty|items?)\b/.test(s);

  if (product && (removeIntent || addIntent || setIntent)) {
    if (removeIntent) {
      const before = appState.cart[product.id] || 0;
      if (!before) return `${product.name} is not currently in your cart.`;

      if (/\b(all|everything)\b/.test(s)) {
        delete appState.cart[product.id];
        updateCartCount();
        if (document.getElementById('page-cart').classList.contains('active')) renderCart();
        return `Removed all ${product.name} from your cart.`;
      }

      const removed = Math.min(before, quantity);
      setCartQty(product.id, before - removed);
      return `Removed ${removed} ${product.name} from your cart.${
        appState.cart[product.id]
          ? ' ' + appState.cart[product.id] + ' remain.'
          : ' It is no longer in your cart.'
      }`;
    }

    if (setIntent) {
      setCartQty(product.id, quantity);
      return `Updated ${product.name} to ${quantity} in your cart.`;
    }

    addToCart(product.id, quantity);
    const totalCount = Object.values(appState.cart).reduce((sum, q) => sum + q, 0);
    return `Added ${quantity} ${product.name} to your cart. Your cart now has ${totalCount} item(s).`;
  }

  const clearCartPattern =
    /\b(clear|empty)\s+(my\s+)?(cart|basket)\b|\b(remove|delete)\s+(all|everything)\s+(items?|products?)\s+(from\s+)?(my\s+)?(cart|basket)\b|\b(remove|delete)\s+everything\s+from\s+(my\s+)?(cart|basket)\b/;
  if (clearCartPattern.test(s)) {
    appState.cart = {};
    updateCartCount();
    if (document.getElementById('page-cart').classList.contains('active')) renderCart();
    return 'Your cart is now empty.';
  }

  if (/\b(cart|basket|total|subtotal)\b/.test(s)) {
    const entries = Object.entries(appState.cart).filter(([, qty]) => qty > 0);
    if (!entries.length) {
      return 'Your cart is empty. You can ask me to add a product, for example: “Add 2 apples to my cart.”';
    }
    const totals = cartTotals();
    const lines = entries.map(([id, qty]) => {
      const item = catalog.find(p => p.id === Number(id));
      return `${item.name} × ${qty} — ${money(item.price * qty)}`;
    });
    return `Your cart has ${entries.reduce((n, [, qty]) => n + qty, 0)} item(s):\n${lines.join('\n')}\nSubtotal: ${money(totals.subtotal)}\nDelivery: ${totals.delivery ? money(totals.delivery) : 'Free'}\nEstimated total: ${money(totals.total)}.`;
  }

  if (/\b(hi|hello|hey|good morning|good evening)\b/.test(s)) {
    return 'Hello! I can chat with you, help find groceries, suggest meals, check your cart and add or remove products. Try “Add 2 apples” or “What is in my cart?”';
  }

  if (/\b(order|track|delivery|status)\b/.test(s)) {
    return appState.activeOrder
      ? `Your latest order ${appState.activeOrder.id} is marked “${appState.activeOrder.status}”.`
      : 'There is no order yet. Add products to your cart and complete checkout to create an order.';
  }

  const amountMatch = s.replace(/,/g, '').match(/(?:rs\.?\s*|pkr\s*|under\s*|below\s*)(\d{2,6})/);
  if (/\b(budget|under|below|within)\b/.test(s)) {
    const budget = amountMatch ? Number(amountMatch[1]) : 2000;
    const candidates = catalog
      .filter(p => p.category === 'Vegetables' || p.category === 'Fruits')
      .sort((a, b) => a.price - b.price);
    let total = 0;
    const chosen = [];
    for (const item of candidates) {
      if (total + item.price <= budget) {
        chosen.push(item);
        total += item.price;
      }
    }
    return chosen.length
      ? `These items fit within ${money(budget)}:\n${chosen.map(p => `• ${p.name} — ${money(p.price)}`).join('\n')}\nEstimated total: ${money(total)}.`
      : `No fruit or vegetable combination found under ${money(budget)}. Try a higher budget.`;
  }

  if (/\b(healthy|meal|cook|recipe|ingredients|food idea)\b/.test(s)) {
    return 'A simple vegetable rice idea: use Red Onion, Mustard Greens and Basmati Rice. You can ask me to add any of these items to your cart.';
  }

  if (product || /\b(price|cost|available|find|search|show|browse)\b/.test(s)) {
    const matches = product
      ? [product]
      : catalog.filter(p =>
          `${p.name} ${p.category} ${p.desc || p.description || ''}`
            .toLowerCase()
            .split(/\s+/)
            .some(word => word.length > 3 && s.includes(word))
        );

    return matches.length
      ? `I found these products:\n${matches.slice(0, 6).map(p => `${p.name} — ${money(p.price)} (${p.desc || p.description || ''})`).join('\n')}\nYou can say “Add ${matches[0].name} to my cart” to add it.`
      : 'Try a product name or category such as apples, milk, vegetables or bakery.';
  }

  return 'I can help with your groceries, cart, meal ideas and orders. Connect the Django backend with OPENAI_API_KEY for full AI responses.';
}

async function handleAssistantSend(inputId) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const query = input.value.trim();
  if (!query) return;

  input.value = '';
  addAssistantMessage(query, 'user');

  // Prefer live Django + OpenAI API backend when available
  if (appState.backendOnline) {
    try {
      const res = await SmartCartAPI.sendAssistantChat(query);
      if (res.cart && res.cart.cart_map) {
        appState.cart = res.cart.cart_map;
        updateCartCount(true);
        if (document.getElementById('page-cart')?.classList.contains('active')) {
          renderCart();
        }
      } else if (!isSignedIn() && Array.isArray(res.actions) && res.actions.length) {
        res.actions.forEach(action => {
          if (action.type === 'clear_cart') {
            appState.cart = {};
            updateCartCount(true);
          } else if (action.type === 'add_item' && action.product_id) {
            addToCart(action.product_id, action.quantity || 1);
          } else if (action.type === 'remove_item' && action.product_id) {
            const current = appState.cart[action.product_id] || 0;
            setCartQty(action.product_id, current - (action.quantity || 1));
          } else if (action.type === 'set_qty' && action.product_id) {
            setCartQty(action.product_id, action.quantity || 0);
          }
        });
      }
      addAssistantMessage(res.reply, 'bot');
      return;
    } catch (err) {
      console.warn('Assistant API request failed, using local fallback:', err);
    }
  }

  const reply = assistantReply(query);
  addAssistantMessage(reply, 'bot');
}
