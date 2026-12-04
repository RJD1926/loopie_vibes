(function (L) {
  L.openSearchModal = function () {
    const modal = document.getElementById('search-modal');
    const input = document.getElementById('search-input');
    if (!modal) return;
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    L.renderSearchResults(input ? input.value : '');
    if (input) setTimeout(() => input.focus(), 50);
  };

  L.closeSearchModal = function () {
    const modal = document.getElementById('search-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  };

  L.renderSearchResults = function (searchTerm) {
    const container = document.getElementById('search-results');
    if (!container) return;

    const query = (searchTerm || '').trim().toLowerCase();
    const filtered = L.PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query)
    );

    if (filtered.length === 0) {
      container.innerHTML = `
        <p class="text-center text-xs text-brandBrown-muted py-8">
          No handcrafted items found matching "${L.escapeHtml(searchTerm)}".
        </p>
      `;
      return;
    }

    container.innerHTML = filtered
      .map(
        (item) => `
      <div class="flex items-center justify-between p-3 hover:bg-cream-100 rounded-2xl transition-colors gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <img src="${item.image}" alt="${L.escapeHtml(item.name)}" class="w-12 h-12 object-cover rounded-xl bg-cream-200 shrink-0" />
          <div class="min-w-0">
            <h5 class="font-serif text-sm font-semibold text-brandBrown truncate">${L.escapeHtml(item.name)}</h5>
            <span class="text-xs text-rose-dusty font-bold">₹${item.price}</span>
          </div>
        </div>
        <button type="button" data-search-add="${item.id}" class="px-3.5 py-1.5 bg-rose-dusty hover:bg-rose-dark text-white rounded-full text-xs font-semibold shadow-sm flex items-center gap-1.5 shrink-0 transition-colors">
          <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          <span>Add</span>
        </button>
      </div>
    `
      )
      .join('');
  };
})(window.Loopie);
