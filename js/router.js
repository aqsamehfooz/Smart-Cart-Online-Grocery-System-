function showPage(page) {
  document.querySelectorAll('.page').forEach(section => section.classList.remove('active'));
  const target = document.getElementById('page-' + page);
  if (target) target.classList.add('active');

  document.querySelectorAll('[data-page]').forEach(navEl => {
    navEl.classList.toggle('active', navEl.dataset.page === page);
  });

  const screenRenderers = {
    home: renderHome,
    cart: renderCart,
    checkout: renderCheckout,
    tracking: renderTracking,
    orders: renderOrders,
    notifications: renderNotifications,
    search: renderProducts,
    profile: renderProfile
  };

  if (screenRenderers[page]) {
    screenRenderers[page]();
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}
