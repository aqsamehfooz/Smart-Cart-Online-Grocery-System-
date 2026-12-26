function productCard(product) {
  const safeName = esc(product.name);
  const safeInitials = esc(initials(product.name));
  const imageUrl = esc(resolveProductImage(product, 600));
  return `
    <article class="product">
      ${product.discount ? `<span class="discount">${esc(product.discount)}</span>` : ''}
      <div class="product-art">
        <img
          src="${imageUrl}"
          alt="${safeName}"
          loading="lazy"
          onerror="this.style.display='none';this.parentElement.textContent='${safeInitials}'"
        >
      </div>
      <h3>${safeName}</h3>
      <div class="sub">${esc(product.desc || product.description || '')}</div>
      <div class="product-bottom">
        <div class="price">${money(product.price)}</div>
        <button class="add-btn" onclick="addToCart(${product.id})" aria-label="Add ${safeName}">+</button>
      </div>
    </article>
  `;
}

function categoryCard(category) {
  const label = category.label || category.name;
  const filterVal = category.filterValue || category.name;
  const image = category.image || category.image_url || '';
  return `
    <button class="category" onclick="filterCategory('${esc(filterVal)}')">
      <div class="category-photo">
        <img src="${esc(image)}" alt="${esc(label)}" loading="lazy">
      </div>
      <strong>${esc(label)}</strong>
    </button>
  `;
}

function buildSidebarNav() {
  return SIDEBAR_NAV_DATA.map(section => `
    <div class="nav-label">${esc(section.label)}</div>
    ${section.items.map(item => `
      <button
        class="nav-item${item.page === 'home' ? ' active' : ''}"
        data-page="${esc(item.page)}"
        onclick="showPage('${esc(item.page)}')"
      >
        <span class="nav-ico">${ICON_DATA[item.icon] || ''}</span>
        ${esc(item.label)}
        ${item.badgeId ? `<span id="${esc(item.badgeId)}" class="pill" style="margin-left:auto">0</span>` : ''}
      </button>
    `).join('')}
  `).join('') + '<div class="nav-spacer"></div>';
}

function buildMobileNav() {
  return MOBILE_NAV_DATA.map(item => `
    <button
      class="${item.page === 'home' ? 'active' : ''}"
      data-page="${esc(item.page)}"
      onclick="showPage('${esc(item.page)}')"
    >
      <span class="m-ico">${ICON_DATA[item.icon] || ''}</span>
      ${esc(item.label)}
    </button>
  `).join('');
}
