(function (L) {
  let selectedCategory = 'all';
  const productImageIndex = {};

  function getGalleryImages(product) {
    return Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : [product.image];
  }

  function stepProductImage(productId, delta) {
    const product = L.PRODUCTS.find((p) => p.id === productId);
    if (!product) return;
    const gallery = getGalleryImages(product);
    if (gallery.length <= 1) return;
    const current = productImageIndex[productId] || 0;
    productImageIndex[productId] = (current + delta + gallery.length) % gallery.length;
    renderProducts();
  }

  function setCategory(cat, shouldScroll) {
    selectedCategory = cat;
    renderProducts();
    renderFilterPills();
    if (shouldScroll) {
      const elem = document.getElementById('products');
      if (elem) elem.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function renderHeroGallery() {
    const container = document.getElementById('hero-gallery-grid');
    if (!container) return;

    container.innerHTML = L.HERO_GALLERY.map(
      (item) => `
      <a href="#products" class="group relative aspect-[4/4.2] overflow-hidden rounded-2xl shadow-md bg-cream-100 block transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated">
        <img src="${item.image}" alt="${L.escapeHtml(item.title)}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="eager" />
        <div class="absolute inset-0 bg-gradient-to-t from-brandBrown/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2.5">
          <span class="text-white text-[11px] font-medium truncate">${L.escapeHtml(item.hoverLabel)}</span>
        </div>
      </a>
    `
    ).join('');
  }

  function renderProducts() {
    const grid = document.getElementById('product-grid');
    if (!grid) return;

    const filtered =
      selectedCategory === 'all'
        ? L.PRODUCTS
        : L.PRODUCTS.filter((p) =>
            p.category.toLowerCase().includes(selectedCategory.toLowerCase())
          );

    const recentId = L.getRecentAddedId();

    grid.innerHTML = filtered
      .map((product) => {
        const wishlisted = L.isWishlisted(product.id);
        const isAdded = recentId === product.id;
        const badgeColor = product.badgeColor || 'bg-rose-dusty';
        const gallery = getGalleryImages(product);
        const activeIdx = productImageIndex[product.id] || 0;
        const activeImg = gallery[activeIdx] || product.image;
        const hasMultiple = gallery.length > 1;

        return `
        <article class="group relative bg-[#FBF5EF] rounded-2xl p-3 border border-cream-200/90 shadow-card hover:shadow-elevated transition-all duration-300 flex flex-col justify-between hover:-translate-y-1.5">
          <div class="relative aspect-square w-full rounded-xl overflow-hidden bg-[#F5EDE4] mb-3">
            <img src="${activeImg}" alt="${L.escapeHtml(product.name)}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />

            <!-- Colored Price Pill top-right -->
            <div class="absolute top-2.5 right-2.5 ${badgeColor} text-white px-2.5 py-0.5 rounded-full shadow-sm text-xs font-semibold tracking-wide z-10">
              ₹${product.price}
            </div>

            ${
              hasMultiple
                ? `
            <!-- Prev / Next Image Flip Buttons -->
            <button type="button" data-img-prev="${product.id}" aria-label="Previous image of ${L.escapeHtml(product.name)}" class="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-brandBrown shadow-md flex items-center justify-center transition-all hover:scale-110 active:scale-95 z-10">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
            </button>
            <button type="button" data-img-next="${product.id}" aria-label="Next image of ${L.escapeHtml(product.name)}" class="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-brandBrown shadow-md flex items-center justify-center transition-all hover:scale-110 active:scale-95 z-10">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
            </button>

            <!-- Carousel Dots -->
            <div class="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-brandBrown/35 backdrop-blur-xs px-2 py-1 rounded-full z-10">
              ${gallery
                .map(
                  (_, idx) =>
                    `<button type="button" data-img-dot="${product.id}" data-idx="${idx}" aria-label="View image ${idx + 1}" class="w-1.5 h-1.5 rounded-full transition-all ${
                      idx === activeIdx ? 'bg-white w-3' : 'bg-white/60 hover:bg-white/90'
                    }"></button>`
                )
                .join('')}
            </div>
            `
                : ''
            }

            <!-- Decorative Sparkle top-left -->
            <div class="absolute top-3 left-3 pointer-events-none text-brandBrown/80">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0L14.59 8.41L23 11L14.59 13.59L12 22L9.41 13.59L1 11L9.41 8.41L12 0Z"/>
              </svg>
            </div>

            <!-- Decorative Sparkles bottom-right -->
            <div class="absolute bottom-2.5 right-2.5 pointer-events-none text-rose-dusty/80">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0L14.59 8.41L23 11L14.59 13.59L12 22L9.41 13.59L1 11L9.41 8.41L12 0Z"/>
              </svg>
            </div>

            <!-- Interactive Wishlist Heart bottom-left -->
            <button type="button" data-wishlist-toggle="${product.id}" aria-label="${wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}" class="absolute bottom-2.5 left-2.5 w-8 h-8 rounded-full bg-white/85 backdrop-blur-sm shadow-sm flex items-center justify-center transition-transform hover:scale-110 active:scale-95 z-10">
              <svg class="w-4 h-4 transition-colors ${wishlisted ? 'text-rose-dusty fill-rose-dusty' : 'text-rose-muted fill-rose-muted/40'}" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5">
                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
              </svg>
            </button>
          </div>

          <div class="flex flex-col flex-grow justify-between px-1">
            <div class="flex items-start justify-between gap-2 mb-3 min-h-[2.75rem]">
              <h3 class="font-sans text-sm sm:text-[15px] font-medium text-brandBrown group-hover:text-rose-dusty transition-colors leading-snug">
                ${L.escapeHtml(product.name)}
              </h3>
              <span class="text-brandBrown/70 shrink-0 mt-0.5">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0L14.59 8.41L23 11L14.59 13.59L12 22L9.41 13.59L1 11L9.41 8.41L12 0Z"/>
                </svg>
              </span>
            </div>

            <div class="flex items-center justify-between gap-2 pt-1">
              <span class="text-base sm:text-lg font-bold text-brandBrown">₹${product.price}</span>

              <button type="button" data-add-cart="${product.id}" aria-label="Add ${L.escapeHtml(product.name)} to cart" class="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold shadow-sm transition-all duration-300 transform active:scale-95 ${
                isAdded ? 'bg-emerald-600 text-white' : 'bg-rose-dusty hover:bg-rose-dark text-white hover:shadow-md'
              }">
                ${
                  isAdded
                    ? `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg><span>Added</span>`
                    : `<span>Add to Cart</span>`
                }
              </button>
            </div>
          </div>
        </article>
      `;
      })
      .join('');
  }

  function renderFilterPills() {
    const container = document.getElementById('category-filter-pills');
    if (!container) return;

    const filters = ['All', 'Keychains', 'Hair Clips'];
    container.innerHTML = filters
      .map((cat) => {
        const value = cat === 'All' ? 'all' : cat;
        const isActive = selectedCategory === value;
        return `
        <button type="button" data-filter-cat="${value}" class="px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
          isActive
            ? 'bg-rose-dusty text-white shadow-sm'
            : 'bg-white text-brandBrown hover:bg-cream-200 border border-cream-200'
        }">
          ${cat}
        </button>
      `;
      })
      .join('');
  }

  function renderCategories() {
    const grid = document.getElementById('category-grid');
    if (!grid) return;

    grid.innerHTML = L.CATEGORIES.map(
      (cat) => `
      <button type="button" data-category-card="${cat.filterKey}" class="group cursor-pointer bg-white rounded-2xl sm:rounded-3xl p-3 border border-cream-200 shadow-sm hover:shadow-card transition-all duration-300 hover:-translate-y-1 text-center w-full">
        <div class="aspect-[4/3] rounded-xl sm:rounded-2xl overflow-hidden mb-3 bg-cream-100">
          <img src="${cat.image}" alt="${L.escapeHtml(cat.name)}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
        </div>
        <h3 class="font-serif text-sm sm:text-base font-semibold text-brandBrown group-hover:text-rose-dusty transition-colors">
          ${L.escapeHtml(cat.name)}
        </h3>
        <p class="text-[11px] text-brandBrown-muted mt-0.5">${cat.count} Handcrafted Items</p>
      </button>
    `
    ).join('');
  }

  const REVIEWS_STORAGE_KEY = 'loopie_vibes_reviews';
  let customerReviews = [];
  let selectedReviewRating = 5;

  function getApiBaseUrl() {
    const isLocalAltPort =
      window.location.protocol === 'file:' ||
      ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
        window.location.port !== '3000' &&
        window.location.port !== '8888');
    return isLocalAltPort ? 'http://localhost:3000' : '';
  }

  function renderTestimonials() {
    const grid = document.getElementById('testimonials-grid');
    if (!grid) return;

    if (!customerReviews.length) {
      grid.innerHTML = `
        <div class="md:col-span-3 text-center bg-cardBg/80 border border-dashed border-cream-300 rounded-3xl py-8 px-4">
          <p class="font-serif text-base font-semibold text-brandBrown">No customer reviews yet</p>
          <p class="text-xs text-brandBrown-muted mt-1">Be the first to share your experience below!</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = customerReviews
      .map(
        (t) => `
      <div class="bg-cardBg p-6 rounded-3xl border border-cream-200 shadow-sm hover:shadow-card transition-all flex flex-col justify-between">
        <div>
          <div class="flex text-amber-500 mb-3 gap-0.5">
            ${Array.from({ length: Number(t.rating) || 5 })
              .map(
                () =>
                  `<svg class="w-4 h-4 fill-amber-400 text-amber-400" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`
              )
              .join('')}
          </div>
          <p class="text-sm text-brandBrown-light italic leading-relaxed mb-4">"${L.escapeHtml(t.comment)}"</p>
        </div>
        <div class="pt-3 border-t border-cream-200 flex justify-between items-center text-xs">
          <span class="font-bold text-brandBrown font-serif">${L.escapeHtml(t.name)}</span>
          <span class="text-rose-dusty font-medium">${L.escapeHtml(t.location || 'Verified Customer')}</span>
        </div>
      </div>
    `
      )
      .join('');
  }

  function renderReviewStars() {
    const container = document.getElementById('review-stars');
    if (!container) return;
    container.innerHTML = [1, 2, 3, 4, 5]
      .map(
        (star) => `
      <button type="button" data-review-star="${star}" aria-label="${star} star" class="p-1 transition-transform hover:scale-110">
        <svg class="w-6 h-6 ${
          star <= selectedReviewRating ? 'fill-amber-400 text-amber-400' : 'fill-none text-cream-300'
        }" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
      </button>
    `
      )
      .join('');
  }

  async function loadCustomerReviews() {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/reviews`);
      if (res.ok) {
        const data = await res.json();
        customerReviews = Array.isArray(data.reviews) ? data.reviews : [];
        localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(customerReviews));
        renderTestimonials();
        return;
      }
    } catch {}

    try {
      const cached = JSON.parse(localStorage.getItem(REVIEWS_STORAGE_KEY) || '[]');
      customerReviews = Array.isArray(cached) ? cached : [];
    } catch {
      customerReviews = [];
    }
    renderTestimonials();
  }

  function initReviewForm() {
    renderReviewStars();
    loadCustomerReviews();

    const starsWrap = document.getElementById('review-stars');
    starsWrap?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-review-star]');
      if (!btn) return;
      selectedReviewRating = Number(btn.dataset.reviewStar) || 5;
      renderReviewStars();
    });

    const form = document.getElementById('review-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('review-name')?.value.trim() || '';
      const location = document.getElementById('review-location')?.value.trim() || '';
      const comment = document.getElementById('review-comment')?.value.trim() || '';
      const errorEl = document.getElementById('review-error');
      const successEl = document.getElementById('review-success');
      const submitBtn = document.getElementById('btn-submit-review');

      if (errorEl) errorEl.classList.add('hidden');
      if (successEl) successEl.classList.add('hidden');

      if (name.length < 2) {
        if (errorEl) {
          errorEl.textContent = 'Please enter your name.';
          errorEl.classList.remove('hidden');
        }
        return;
      }
      if (comment.length < 5) {
        if (errorEl) {
          errorEl.textContent = 'Please write a short review (at least 5 characters).';
          errorEl.classList.remove('hidden');
        }
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Posting...';
      }

      try {
        const res = await fetch(`${getApiBaseUrl()}/api/reviews`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            location,
            rating: selectedReviewRating,
            comment,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not post review.');
        customerReviews = Array.isArray(data.reviews) ? data.reviews : [data.review, ...customerReviews];
        localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(customerReviews));
      } catch {
        // Fallback so review still appears locally if backend is offline
        const localReview = {
          id: Date.now(),
          name,
          location: location || 'Verified Customer',
          rating: selectedReviewRating,
          comment,
          createdAt: new Date().toISOString(),
        };
        customerReviews = [localReview, ...customerReviews];
        localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(customerReviews));
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Post Review';
        }
      }

      form.reset();
      selectedReviewRating = 5;
      renderReviewStars();
      renderTestimonials();
      if (successEl) {
        successEl.textContent = 'Thank you! Your review has been posted.';
        successEl.classList.remove('hidden');
      }
    });
  }

  function renderInstagramGrid() {
    const grid = document.getElementById('instagram-grid');
    if (!grid) return;

    grid.innerHTML = L.INSTAGRAM_GALLERY.map(
      (img, idx) => `
      <a href="https://www.instagram.com/loopie.vibes?hvrq=MTB2NTJ5aXFuMWlm" target="_blank" rel="noreferrer" class="group relative aspect-square rounded-2xl overflow-hidden shadow-sm block">
        <img src="${img}" alt="Loopie Vibes Instagram post ${idx + 1}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" />
        <div class="absolute inset-0 bg-brandBrown/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
          <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
        </div>
      </a>
    `
    ).join('');
  }

  function initHeaderNavigation() {
    const header = document.getElementById('site-header');
    if (header) {
      window.addEventListener('scroll', () => {
        header.classList.toggle('is-scrolled', window.scrollY > 20);
      });
    }

    document.querySelectorAll('[data-dropdown]').forEach((wrapper) => {
      const trigger = wrapper.querySelector('[data-dropdown-trigger]');
      const menu = wrapper.querySelector('[data-dropdown-menu]');
      const chevron = wrapper.querySelector('[data-dropdown-chevron]');
      if (!trigger || !menu) return;

      const setOpen = (open) => {
        menu.classList.toggle('hidden', !open);
        if (chevron) {
          chevron.classList.toggle('rotate-180', open);
          chevron.classList.toggle('text-rose-dusty', open);
        }
      };

      wrapper.addEventListener('mouseenter', () => setOpen(true));
      wrapper.addEventListener('mouseleave', () => setOpen(false));
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        setOpen(menu.classList.contains('hidden'));
      });
    });

    const mobileToggle = document.getElementById('mobile-menu-toggle');
    const mobileMenu = document.getElementById('mobile-menu');
    const iconOpen = document.getElementById('mobile-icon-open');
    const iconClose = document.getElementById('mobile-icon-close');

    const setMobileMenu = (open) => {
      if (!mobileMenu) return;
      mobileMenu.classList.toggle('hidden', !open);
      if (iconOpen) iconOpen.classList.toggle('hidden', open);
      if (iconClose) iconClose.classList.toggle('hidden', !open);
    };

    if (mobileToggle && mobileMenu) {
      mobileToggle.addEventListener('click', () => {
        setMobileMenu(mobileMenu.classList.contains('hidden'));
      });
    }

    mobileMenu?.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMobileMenu(false));
    });
  }

  function initNewsletter() {
    const form = document.getElementById('newsletter-form');
    const emailInput = document.getElementById('newsletter-email');
    const errorEl = document.getElementById('newsletter-error');
    const successEl = document.getElementById('newsletter-success');
    if (!form || !emailInput) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = emailInput.value.trim();

      if (!val || !val.includes('@') || !val.includes('.')) {
        if (errorEl) {
          errorEl.textContent = 'Please enter a valid email address.';
          errorEl.classList.remove('hidden');
        }
        return;
      }

      if (errorEl) errorEl.classList.add('hidden');
      form.classList.add('hidden');
      if (successEl) successEl.classList.remove('hidden');
    });
  }

  function initGlobalInteractions() {
    document.addEventListener('click', (e) => {
      const prevImgBtn = e.target.closest('[data-img-prev]');
      if (prevImgBtn) {
        e.stopPropagation();
        stepProductImage(Number(prevImgBtn.dataset.imgPrev), -1);
        return;
      }

      const nextImgBtn = e.target.closest('[data-img-next]');
      if (nextImgBtn) {
        e.stopPropagation();
        stepProductImage(Number(nextImgBtn.dataset.imgNext), 1);
        return;
      }

      const dotBtn = e.target.closest('[data-img-dot]');
      if (dotBtn) {
        e.stopPropagation();
        productImageIndex[Number(dotBtn.dataset.imgDot)] = Number(dotBtn.dataset.idx);
        renderProducts();
        return;
      }

      const wishlistBtn = e.target.closest('[data-wishlist-toggle]');
      if (wishlistBtn) {
        e.stopPropagation();
        L.toggleWishlistItem(Number(wishlistBtn.dataset.wishlistToggle));
        renderProducts();
        return;
      }

      const addCartBtn = e.target.closest('[data-add-cart]');
      if (addCartBtn) {
        L.addToCart(Number(addCartBtn.dataset.addCart), renderProducts);
        return;
      }

      const filterBtn = e.target.closest('[data-filter-cat]');
      if (filterBtn) {
        setCategory(filterBtn.dataset.filterCat, false);
        return;
      }

      const catCard = e.target.closest('[data-category-card]');
      if (catCard) {
        setCategory(catCard.dataset.categoryCard, true);
        return;
      }

      const navCatLink = e.target.closest('[data-nav-category]');
      if (navCatLink) {
        setCategory(navCatLink.dataset.navCategory, true);
        document.querySelectorAll('[data-dropdown-menu]').forEach((m) => m.classList.add('hidden'));
        return;
      }

      const removeCartBtn = e.target.closest('[data-cart-remove]');
      if (removeCartBtn) {
        L.removeFromCart(Number(removeCartBtn.dataset.cartRemove));
        return;
      }

      const qtyBtn = e.target.closest('[data-cart-qty]');
      if (qtyBtn) {
        L.updateCartQuantity(Number(qtyBtn.dataset.cartQty), Number(qtyBtn.dataset.qty));
        return;
      }

      if (e.target.closest('[data-cart-close]')) {
        L.closeCartDrawer();
        return;
      }

      const searchAddBtn = e.target.closest('[data-search-add]');
      if (searchAddBtn) {
        L.addToCart(Number(searchAddBtn.dataset.searchAdd), renderProducts);
        L.closeSearchModal();
      }
    });

    document.getElementById('btn-open-cart')?.addEventListener('click', L.openCartDrawer);
    document.getElementById('btn-open-search')?.addEventListener('click', L.openSearchModal);
    document.getElementById('btn-open-wishlist')?.addEventListener('click', () => setCategory('all', true));

    document.getElementById('cart-delivery-zone')?.addEventListener('change', (e) => {
      L.setDeliveryZone(e.target.value);
    });

    document.getElementById('cart-backdrop')?.addEventListener('click', L.closeCartDrawer);
    document.getElementById('btn-checkout')?.addEventListener('click', () => {
      L.closeCartDrawer();
      openBookingModal();
    });

    document.getElementById('booking-backdrop')?.addEventListener('click', closeBookingModal);
    document.getElementById('btn-close-booking')?.addEventListener('click', closeBookingModal);
    document.getElementById('btn-booking-done')?.addEventListener('click', closeBookingModal);
    document.getElementById('btn-print-receipt')?.addEventListener('click', () => window.print());
    document.getElementById('btn-toast-view-cart')?.addEventListener('click', () => {
      document.getElementById('cart-toast')?.classList.add('hidden');
      L.openCartDrawer();
    });

    document.getElementById('search-backdrop')?.addEventListener('click', L.closeSearchModal);
    document.getElementById('btn-close-search')?.addEventListener('click', L.closeSearchModal);
    document.getElementById('search-input')?.addEventListener('input', (e) => {
      L.renderSearchResults(e.target.value);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        L.closeCartDrawer();
        L.closeSearchModal();
        closeBookingModal();
      }
    });
  }

  function updateBookingSummary() {
    const items = L.getCartItems();
    const summaryEl = document.getElementById('booking-summary-items');
    const totalEl = document.getElementById('booking-total-display');
    const zoneLabelEl = document.getElementById('booking-zone-label');
    const totals = L.getCartTotals();

    if (zoneLabelEl) zoneLabelEl.textContent = totals.zoneLabel;
    if (summaryEl) {
      summaryEl.innerHTML =
        items
          .map(
            (item) =>
              `<div class="flex justify-between gap-2"><span class="truncate">${L.escapeHtml(
                item.name
              )} &times; ${item.quantity}</span><span class="font-semibold shrink-0">₹${
                item.price * item.quantity
              }</span></div>`
          )
          .join('') +
        `<div class="flex justify-between gap-2 pt-1 border-t border-cream-200 text-brandBrown-muted"><span>Courier (${L.escapeHtml(
          totals.zoneLabel
        )}, ${totals.totalQty} item${totals.totalQty > 1 ? 's' : ''})</span><span class="font-semibold shrink-0">₹${
          totals.shipping
        }</span></div>`;
    }
    if (totalEl) totalEl.textContent = `₹${totals.total}`;
  }

  function openBookingModal() {
    const items = L.getCartItems();
    if (!items.length) return;

    const modal = document.getElementById('booking-modal');
    const form = document.getElementById('booking-form');
    const payStep = document.getElementById('booking-payment-step');
    const success = document.getElementById('booking-success');
    const errorEl = document.getElementById('booking-error');
    if (!modal || !form || !success) return;

    updateBookingSummary();
    if (errorEl) errorEl.classList.add('hidden');

    form.classList.remove('hidden');
    if (payStep) payStep.classList.add('hidden');
    success.classList.add('hidden');
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeBookingModal() {
    const modal = document.getElementById('booking-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function initBookingForm() {
    const form = document.getElementById('booking-form');
    const payStep = document.getElementById('booking-payment-step');
    const backBtn = document.getElementById('btn-back-to-details');
    const completeBtn = document.getElementById('btn-complete-booking');
    if (!form) return;

    let pendingOrderDetails = null;
    let cachedUpiConfig = null;
    let activeUpiTab = 'gpay';
    let uploadedPaymentScreenshot = '';
    let uploadedPaymentScreenshotName = '';

    const UPI_METHODS = {
      gpay: {
        label: 'GPay',
        holder: 'Growvora Marketing Agency',
        upiId: 'harshilpawar092@oksbi',
        qr: './src/assets/images/upi-gpay.jpg',
      },
      phonepe: {
        label: 'PhonePe',
        holder: 'Growvora Marketing Agency',
        upiId: '',
        qr: './src/assets/images/upi-phonepe.jpg',
      },
      paytm: {
        label: 'Paytm',
        holder: 'Growvora Marketing Agency',
        upiId: '8141953998@ptyes',
        qr: './src/assets/images/upi-paytm.jpg',
      },
      fam: {
        label: 'FamPay',
        holder: 'Growvora Marketing Agency',
        upiId: '8141953998@fam',
        qr: './src/assets/images/upi-fam.jpg',
      },
    };

    function renderUpiMethod(tabKey, totalAmount) {
      activeUpiTab = UPI_METHODS[tabKey] ? tabKey : 'gpay';
      const method = UPI_METHODS[activeUpiTab];
      const qrImg = document.getElementById('upi-qr-img');
      const holderEl = document.getElementById('upi-holder-name');
      const idRow = document.getElementById('upi-id-row');
      const upiIdText = document.getElementById('upi-id-text');
      const upiLink = document.getElementById('btn-open-upi-app');
      const amt = totalAmount ?? pendingOrderDetails?.totals?.total ?? 0;

      if (qrImg) {
        qrImg.src = method.qr;
        qrImg.alt = `${method.label} QR Code for ${method.holder}`;
      }
      if (holderEl) holderEl.textContent = method.holder;

      if (method.upiId) {
        if (idRow) idRow.classList.remove('hidden');
        if (upiIdText) upiIdText.textContent = method.upiId;
        if (upiLink) {
          upiLink.classList.remove('hidden');
          upiLink.href = `upi://pay?pa=${encodeURIComponent(method.upiId)}&pn=${encodeURIComponent(
            method.holder
          )}&am=${amt}&cu=INR&tn=${encodeURIComponent('Loopie Vibes Crochet Order')}`;
        }
      } else {
        if (idRow) idRow.classList.add('hidden');
        if (upiLink) upiLink.classList.add('hidden');
      }

      document.querySelectorAll('[data-upi-tab]').forEach((btn) => {
        const isActive = btn.dataset.upiTab === activeUpiTab;
        btn.classList.toggle('bg-rose-dusty', isActive);
        btn.classList.toggle('text-white', isActive);
        btn.classList.toggle('bg-cream-100', !isActive);
        btn.classList.toggle('text-brandBrown', !isActive);
      });
    }

    document.getElementById('upi-qr-tabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-upi-tab]');
      if (!btn) return;
      renderUpiMethod(btn.dataset.upiTab);
    });

    document.getElementById('btn-copy-upi')?.addEventListener('click', async () => {
      const upiId = UPI_METHODS[activeUpiTab]?.upiId;
      const copyBtn = document.getElementById('btn-copy-upi');
      if (!upiId || !copyBtn) return;
      try {
        await navigator.clipboard.writeText(upiId);
        copyBtn.textContent = 'Copied!';
        setTimeout(() => {
          copyBtn.textContent = 'Copy';
        }, 1500);
      } catch {
        copyBtn.textContent = 'Copy';
      }
    });

    async function loadUpiConfig() {
      if (cachedUpiConfig) return cachedUpiConfig;
      try {
        const res = await fetch(`${getApiBaseUrl()}/api/payment-config`);
        if (res.ok) {
          cachedUpiConfig = await res.json();
          return cachedUpiConfig;
        }
      } catch {}
      return { upiId: '', upiName: 'Growvora Marketing Agency' };
    }

    // Step 1: Validate customer details -> proceed to Payment Step (do NOT book yet)
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errorEl = document.getElementById('booking-error');
      const payErrorEl = document.getElementById('payment-error');
      const name = document.getElementById('booking-name')?.value.trim() || '';
      const phone = (document.getElementById('booking-phone')?.value || '').replace(/\D/g, '');
      const address = document.getElementById('booking-address')?.value.trim() || '';
      const city = document.getElementById('booking-city')?.value.trim() || '';
      const pincode = document.getElementById('booking-pincode')?.value.trim() || '';
      const customNote = document.getElementById('booking-note')?.value.trim() || '';

      const showError = (msg) => {
        if (!errorEl) return;
        errorEl.textContent = msg;
        errorEl.classList.remove('hidden');
      };

      if (name.length < 2) return showError('Please enter your full name.');
      if (phone.length < 10 || phone.length > 12) return showError('Please enter a valid 10-digit mobile number.');
      if (address.length < 5) return showError('Please enter your complete delivery address.');
      if (city.length < 2) return showError('Please enter your city.');
      if (!/^\d{5,6}$/.test(pincode)) return showError('Please enter a valid 5 or 6-digit pincode.');

      const items = L.getCartItems();
      if (!items.length) return showError('Your shopping bag is empty.');
      if (errorEl) errorEl.classList.add('hidden');
      if (payErrorEl) payErrorEl.classList.add('hidden');

      const totals = L.getCartTotals();
      pendingOrderDetails = {
        name,
        phone,
        address,
        city,
        pincode,
        deliveryZone: L.getDeliveryZone(),
        customNote,
        items,
        totals,
      };

      const amountEl = document.getElementById('payment-amount-display');
      if (amountEl) amountEl.textContent = `₹${totals.total}`;

      renderUpiMethod(activeUpiTab, totals.total);
      loadUpiConfig().catch(() => {});

      form.classList.add('hidden');
      if (payStep) payStep.classList.remove('hidden');
    });

    const paidCheckEl = document.getElementById('booking-paid-check');
    const screenshotInputEl = document.getElementById('booking-payment-screenshot');
    const screenshotPreviewWrap = document.getElementById('screenshot-preview-wrap');
    const screenshotPreviewImg = document.getElementById('screenshot-preview-img');
    const screenshotFileNameEl = document.getElementById('screenshot-file-name');
    const removeScreenshotBtn = document.getElementById('btn-remove-screenshot');

    const syncCompleteButtonState = () => {
      if (!completeBtn) return;
      completeBtn.disabled = !(Boolean(paidCheckEl?.checked) && Boolean(uploadedPaymentScreenshot));
    };

    function resetScreenshotState() {
      uploadedPaymentScreenshot = '';
      uploadedPaymentScreenshotName = '';
      if (screenshotInputEl) screenshotInputEl.value = '';
      if (screenshotPreviewWrap) screenshotPreviewWrap.classList.add('hidden');
      if (screenshotPreviewImg) screenshotPreviewImg.src = '';
      if (screenshotFileNameEl) screenshotFileNameEl.textContent = '';
      syncCompleteButtonState();
    }

    function compressImageToDataUrl(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read the selected image file.'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('Invalid image file. Please upload a valid screenshot.'));
          img.onload = () => {
            const maxDim = 900;
            let { width, height } = img;
            if (width > maxDim || height > maxDim) {
              if (width >= height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) return reject(new Error('Browser could not process the image.'));
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.72));
          };
          img.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
      });
    }

    screenshotInputEl?.addEventListener('change', async (e) => {
      const payErrorEl = document.getElementById('payment-error');
      const file = e.target.files?.[0];
      if (!file) {
        resetScreenshotState();
        return;
      }
      if (!file.type || !file.type.startsWith('image/')) {
        resetScreenshotState();
        if (payErrorEl) {
          payErrorEl.textContent = 'Please upload a valid image screenshot (JPG, PNG, or WebP).';
          payErrorEl.classList.remove('hidden');
        }
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        resetScreenshotState();
        if (payErrorEl) {
          payErrorEl.textContent = 'Screenshot is too large (max 10MB). Please select a smaller image.';
          payErrorEl.classList.remove('hidden');
        }
        return;
      }

      if (payErrorEl) payErrorEl.classList.add('hidden');
      try {
        const compressed = await compressImageToDataUrl(file);
        uploadedPaymentScreenshot = compressed;
        uploadedPaymentScreenshotName = file.name || 'payment-screenshot.jpg';
        if (screenshotPreviewImg) screenshotPreviewImg.src = compressed;
        if (screenshotFileNameEl) screenshotFileNameEl.textContent = uploadedPaymentScreenshotName;
        if (screenshotPreviewWrap) screenshotPreviewWrap.classList.remove('hidden');
        syncCompleteButtonState();
      } catch (imgErr) {
        resetScreenshotState();
        if (payErrorEl) {
          payErrorEl.textContent = imgErr.message || 'Could not process payment screenshot.';
          payErrorEl.classList.remove('hidden');
        }
      }
    });

    removeScreenshotBtn?.addEventListener('click', () => {
      resetScreenshotState();
    });

    paidCheckEl?.addEventListener('change', syncCompleteButtonState);

    backBtn?.addEventListener('click', () => {
      if (payStep) payStep.classList.add('hidden');
      form.classList.remove('hidden');
    });

    // Step 2: Confirm Paid checkbox + Uploaded Payment Screenshot -> ONLY THEN book order & generate bill
    completeBtn?.addEventListener('click', async () => {
      if (!pendingOrderDetails) return;
      const paidCheck = document.getElementById('booking-paid-check');
      const payErrorEl = document.getElementById('payment-error');
      const successEl = document.getElementById('booking-success');
      const orderIdEl = document.getElementById('booking-order-id');

      const showPayError = (msg) => {
        if (!payErrorEl) return;
        payErrorEl.textContent = msg;
        payErrorEl.classList.remove('hidden');
      };

      if (!uploadedPaymentScreenshot) {
        return showPayError('Please upload your payment screenshot before proceeding. Bill cannot be generated without payment proof.');
      }
      if (!paidCheck?.checked) {
        return showPayError('Please confirm that you have completed the UPI payment.');
      }

      if (payErrorEl) payErrorEl.classList.add('hidden');
      completeBtn.disabled = true;
      completeBtn.textContent = 'Booking Order...';

      const { name, phone, address, city, pincode, deliveryZone, customNote, items } = pendingOrderDetails;

      try {
        const res = await fetch(`${getApiBaseUrl()}/api/create-order`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            phone,
            address,
            city,
            pincode,
            deliveryZone,
            customNote,
            paymentCompleted: true,
            paymentScreenshot: uploadedPaymentScreenshot,
            paymentScreenshotName: uploadedPaymentScreenshotName,
            items: items.map((i) => ({ id: i.id, quantity: i.quantity })),
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not place order.');
        }

        const zoneLabel = L.getDeliveryZoneLabel(deliveryZone);
        const itemLines = items.map((i) => `- ${i.name} x${i.quantity} (₹${i.price * i.quantity})`).join('\n');
        const orderDateText = new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

        // Build public origin for Gmail-compatible product photos & payment screenshot URL
        const isLocalOrigin =
          window.location.protocol === 'file:' ||
          window.location.hostname === 'localhost' ||
          window.location.hostname === '127.0.0.1';
        const publicSiteOrigin = isLocalOrigin ? 'https://loopie-vibes.vercel.app' : window.location.origin;

        const orderedItemsHtml = items
          .map((i) => {
            const rawImg = String(i.image || '').replace(/^\.\//, '');
            const absImgUrl = rawImg.startsWith('http') ? rawImg : `${publicSiteOrigin}/${rawImg}`;
            return `<tr>
              <td style="padding:10px 8px;border-bottom:1px solid #f0e4db;width:64px;vertical-align:middle;">
                <img src="${L.escapeHtml(absImgUrl)}" alt="${L.escapeHtml(i.name)}" width="54" height="54" style="display:block;width:54px;height:54px;object-fit:cover;border-radius:10px;border:1px solid #ebdcce;" />
              </td>
              <td style="padding:10px 8px;border-bottom:1px solid #f0e4db;vertical-align:middle;font-family:'Plus Jakarta Sans',Arial,sans-serif;font-size:13px;color:#321b16;">
                <strong style="display:block;margin-bottom:2px;">${L.escapeHtml(i.name)}</strong>
                <span style="font-size:12px;color:#8a6860;">Qty: ${Number(i.quantity)} &times; ₹${Number(i.price)}</span>
              </td>
              <td style="padding:10px 8px;border-bottom:1px solid #f0e4db;vertical-align:middle;text-align:right;font-family:'Plus Jakarta Sans',Arial,sans-serif;font-size:13px;font-weight:700;color:#b96c78;white-space:nowrap;">
                ₹${Number(i.price) * Number(i.quantity)}
              </td>
            </tr>`;
          })
          .join('');

        const paymentScreenshotUrl = `${publicSiteOrigin}/api/payment-proof/${encodeURIComponent(data.orderId)}`;

        // Send ALL full order details to delivery/management friend via EmailJS
        const config = await loadUpiConfig();
        const emailjsServiceId = config.emailjsServiceId || 'service_5xopxzb';
        const emailjsTemplateId = config.emailjsTemplateId || 'template_srjtgfb';
        const emailjsPublicKey = config.emailjsPublicKey || 'Wd7QirkW855VcS2-h';

        if (window.emailjs && emailjsPublicKey) {
          try {
            await window.emailjs.send(
              emailjsServiceId,
              emailjsTemplateId,
              {
                to_email: 'novamanagement819@gmail.com',
                email: 'novamanagement819@gmail.com',
                to: 'novamanagement819@gmail.com',
                recipient: 'novamanagement819@gmail.com',
                user_email: 'novamanagement819@gmail.com',
                reply_to: 'novamanagement819@gmail.com',
                order_id: data.orderId,
                order_date: orderDateText,
                customer_name: name,
                mobile_number: phone.slice(-10),
                delivery_address: `${address}, ${city} - ${pincode}`,
                delivery_zone: zoneLabel,
                ordered_items: itemLines,
                ordered_items_html: orderedItemsHtml,
                payment_screenshot_url: paymentScreenshotUrl,
                payment_proof_link: paymentScreenshotUrl,
                custom_note: customNote || '-',
                payment_status: data.paymentStatus || 'PAID (UPI)',
                utr_number: 'Screenshot Uploaded',
                subtotal: `₹${data.subtotal}`,
                courier_charges: `₹${data.shipping}`,
                total_amount: `₹${data.total}`,
              },
              { publicKey: emailjsPublicKey }
            );
          } catch (emailErr) {
            console.error('EmailJS send failed:', emailErr);
          }
        } else {
          console.warn('EmailJS skipped: EMAILJS_PUBLIC_KEY is not configured in environment variables.');
        }

        if (orderIdEl) orderIdEl.textContent = data.orderId;

        const setEl = (id, val) => {
          const el = document.getElementById(id);
          if (el) el.textContent = val;
        };
        setEl('receipt-date', orderDateText);
        setEl('receipt-customer', name);
        setEl('receipt-phone', phone.slice(-10));
        setEl('receipt-address', `${address}, ${city} - ${pincode}`);
        setEl('receipt-payment-status', data.paymentStatus || 'PAID (UPI)');
        const receiptScreenshotRow = document.getElementById('receipt-screenshot-row');
        const receiptScreenshotImg = document.getElementById('receipt-screenshot-img');
        if (receiptScreenshotRow && receiptScreenshotImg && uploadedPaymentScreenshot) {
          receiptScreenshotImg.src = uploadedPaymentScreenshot;
          receiptScreenshotRow.classList.remove('hidden');
        }
        const noteRow = document.getElementById('receipt-note-row');
        if (noteRow) {
          noteRow.classList.toggle('hidden', !customNote);
          setEl('receipt-note', customNote);
        }
        const receiptItemsEl = document.getElementById('receipt-items');
        if (receiptItemsEl) {
          receiptItemsEl.innerHTML = items
            .map(
              (i) =>
                `<div class="flex justify-between gap-2 text-brandBrown"><span>${L.escapeHtml(
                  i.name
                )} &times; ${i.quantity}</span><span class="font-semibold shrink-0">₹${
                  i.price * i.quantity
                }</span></div>`
            )
            .join('');
        }
        setEl('receipt-subtotal', `₹${data.subtotal}`);
        setEl('receipt-shipping-label', `Courier (${zoneLabel})`);
        setEl('receipt-shipping', `₹${data.shipping}`);
        setEl('receipt-total', `₹${data.total}`);

        L.clearCart();
        form.reset();
        if (paidCheck) paidCheck.checked = false;
        resetScreenshotState();
        pendingOrderDetails = null;
        if (payStep) payStep.classList.add('hidden');
        if (successEl) successEl.classList.remove('hidden');
      } catch (err) {
        const msg =
          err && err.message === 'Failed to fetch'
            ? 'Backend server is not running. Please run "npm start" in terminal and try again.'
            : err.message || 'Server error. Please try again.';
        showPayError(msg);
      } finally {
        syncCompleteButtonState();
        completeBtn.textContent = 'Confirm Payment & Book Order';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderHeroGallery();
    renderProducts();
    renderFilterPills();
    renderCategories();
    renderTestimonials();
    renderInstagramGrid();
    L.renderCart();
    L.updateWishlistBadge();
    initHeaderNavigation();
    initNewsletter();
    initReviewForm();
    initBookingForm();
    initGlobalInteractions();
    const yearEl = document.getElementById('footer-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  });
})(window.Loopie);
