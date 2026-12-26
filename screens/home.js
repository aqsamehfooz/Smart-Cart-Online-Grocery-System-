const HomeScreen = {
  template() {
    return `
      <section class="page active" id="page-home">
        <div class="hero">
          <div class="hero-copy">
            <div class="eyebrow" style="color:#a8edc1"></div>
            <h2>Groceries for<br>everyday living</h2>
            <p>Shop fresh produce, pantry essentials and daily groceries in one place.</p>
            <button class="primary" onclick="showPage('search')">Shop now&nbsp; →</button>
          </div>
          <div class="hero-art" aria-hidden="true"></div>
        </div>
        <div class="section-head">
          <div><h2>Shop by category</h2></div>
          <button class="text-btn" onclick="showPage('search')">View all →</button>
        </div>
        <div class="category-row" id="homeCategories"></div>
        <div class="section-head">
          <div><h2>Popular groceries</h2></div>
          <button class="text-btn" onclick="showPage('search')">See all →</button>
        </div>
        <div class="products" id="homeProducts"></div>
      </section>
    `;
  },

  render() {
    const categoriesEl = document.getElementById('homeCategories');
    if (categoriesEl) {
      categoriesEl.innerHTML = getAllCategories().map(categoryCard).join('');
    }
    const productsEl = document.getElementById('homeProducts');
    if (productsEl) {
      const products = getAllProducts();
      const popular = products.filter(p => p.is_popular);
      const shown = popular.length ? popular.slice(0, 4) : products.slice(0, 4);
      productsEl.innerHTML = shown.map(productCard).join('');
    }
  }
};

function renderHome() {
  HomeScreen.render();
}
