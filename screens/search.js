const SearchScreen = {
  template() {
    return `
      <section class="page" id="page-search">
        <div class="welcome">
          <div>
            <div class="eyebrow"></div>
            <h1>Browse groceries</h1>
          </div>
        </div>
        <div class="panel" style="margin-bottom:18px">
          <div class="field" style="margin:0">
            <label for="pageSearch">Search products</label>
            <input
              id="pageSearch"
              placeholder="Try apple, milk, spinach..."
              oninput="document.getElementById('globalSearch').value=this.value;renderProducts()"
            >
          </div>
          <div class="chip-row" id="searchFilterChips"></div>
        </div>
        <div class="section-head">
          <div><h2 id="searchHeading">All groceries</h2></div>
          <select id="sortSelect" class="sort-select" onchange="renderProducts()" aria-label="Sort products">
            <option value="popular">Popular</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </div>
        <div class="products" id="searchProducts"></div>
      </section>
    `;
  },

  renderChips() {
    const chipsEl = document.getElementById('searchFilterChips');
    if (!chipsEl) return;
    chipsEl.innerHTML = [
      `<button class="pill" onclick="filterCategory('All')">All</button>`,
      ...getAllCategories().map(cat => {
        const value = cat.filterValue || cat.name;
        return `<button class="pill" onclick="filterCategory('${esc(value)}')">${esc(value)}</button>`;
      })
    ].join('');
  },

  render() {
    this.renderChips();
    const searchInput = document.getElementById('pageSearch');
    const query = (searchInput ? searchInput.value : '').toLowerCase();
    const list = getAllProducts().filter(
      product =>
        (appState.activeCategory === 'All' || product.category === appState.activeCategory) &&
        `${product.name} ${product.desc || product.description || ''} ${product.category}`
          .toLowerCase()
          .includes(query)
    );

    const sort = document.getElementById('sortSelect')?.value;
    if (sort === 'low') list.sort((a, b) => a.price - b.price);
    if (sort === 'high') list.sort((a, b) => b.price - a.price);

    const heading = document.getElementById('searchHeading');
    if (heading) {
      heading.textContent = appState.activeCategory === 'All' ? 'All groceries' : appState.activeCategory;
    }

    const container = document.getElementById('searchProducts');
    if (container) {
      container.innerHTML = list.length
        ? list.map(productCard).join('')
        : `<div class="empty" style="grid-column:1/-1"><div class="big">${ICON_DATA.search}</div>No matching groceries found.</div>`;
    }
  }
};

function renderProducts() {
  SearchScreen.render();
}

function filterCategory(category) {
  appState.activeCategory = category;
  showPage('search');
  renderProducts();
}
