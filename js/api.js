const API_BASE_URL =
  window.SMARTCART_API_BASE ||
  (window.location.protocol.startsWith('http')
    ? `${window.location.origin}/api`
    : 'http://127.0.0.1:8000/api');

async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body = null, isFormData = false, auth = true } = options;
  const headers = {};

  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth && appState.authToken) {
    headers['Authorization'] = `Token ${appState.authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const message =
      (data && (data.detail || Object.values(data).flat().join(' '))) ||
      `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

const SmartCartAPI = {
  baseUrl: API_BASE_URL,

  // Health & Config
  health: () => apiRequest('/health/', { auth: false }),
  getPaymentConfig: () => apiRequest('/payments/config/', { auth: false }),

  // Django Authentication & Profile
  register: payload => apiRequest('/auth/register/', { method: 'POST', body: payload, auth: false }),
  login: payload => apiRequest('/auth/login/', { method: 'POST', body: payload, auth: false }),
  logout: () => apiRequest('/auth/logout/', { method: 'POST' }),
  getProfile: () => apiRequest('/auth/profile/'),
  updateProfile: payload => apiRequest('/auth/profile/', { method: 'PATCH', body: payload }),
  uploadAvatar: file => {
    const formData = new FormData();
    formData.append('image', file);
    return apiRequest('/auth/profile/avatar/', { method: 'POST', body: formData, isFormData: true });
  },

  // Catalogue
  getCategories: () => apiRequest('/categories/', { auth: false }),
  getProducts: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.category && params.category !== 'All') qs.set('category', params.category);
    if (params.search) qs.set('search', params.search);
    if (params.ordering) qs.set('ordering', params.ordering);
    if (params.popular) qs.set('popular', '1');
    const query = qs.toString();
    return apiRequest(`/products/${query ? '?' + query : ''}`, { auth: false });
  },

  // Cart
  getCart: () => apiRequest('/cart/'),
  addCartItem: (productId, quantity = 1) =>
    apiRequest('/cart/items/', { method: 'POST', body: { product_id: Number(productId), quantity } }),
  updateCartItem: (productId, quantity) =>
    apiRequest(`/cart/items/${Number(productId)}/`, { method: 'PATCH', body: { quantity } }),
  removeCartItem: productId => apiRequest(`/cart/items/${Number(productId)}/`, { method: 'DELETE' }),
  clearCart: () => apiRequest('/cart/', { method: 'DELETE' }),

  // Orders
  getOrders: () => apiRequest('/orders/'),
  createOrder: payload => apiRequest('/orders/', { method: 'POST', body: payload }),
  advanceOrder: orderCode => apiRequest(`/orders/${encodeURIComponent(orderCode)}/advance/`, { method: 'POST' }),
  reorder: orderCode => apiRequest(`/orders/${encodeURIComponent(orderCode)}/reorder/`, { method: 'POST' }),

  // Payment Gateway API (Stripe)
  createPaymentIntent: () => apiRequest('/payments/create-intent/', { method: 'POST' }),
  verifyPayment: paymentIntentId =>
    apiRequest('/payments/verify/', { method: 'POST', body: { payment_intent_id: paymentIntentId } }),

  // Notifications & Firebase Cloud Messaging (FCM)
  getNotifications: () => apiRequest('/notifications/'),
  markNotificationsRead: () => apiRequest('/notifications/mark-read/', { method: 'POST' }),
  registerDeviceToken: (token, platform = 'web') =>
    apiRequest('/notifications/device-token/', { method: 'POST', body: { token, platform } }),
  sendTestNotification: () => apiRequest('/notifications/test/', { method: 'POST' }),

  // OpenAI AI Virtual Assistant
  getAssistantHistory: () => apiRequest('/assistant/history/'),
  clearAssistantHistory: () => apiRequest('/assistant/history/', { method: 'DELETE' }),
  sendAssistantChat: message => apiRequest('/assistant/chat/', { method: 'POST', body: { message } })
};
