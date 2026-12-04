(function (L) {
  const ZONE_BASE_RATES = {
    surat: { label: 'Surat City', base: 50 },
    gujarat: { label: 'Outside Surat (Gujarat)', base: 80 },
    india: { label: 'Rest of India', base: 100 },
  };
  const STORAGE_KEY = 'loopie_vibes_cart';
  const ZONE_STORAGE_KEY = 'loopie_vibes_zone';

  let deliveryZone = (function () {
    try {
      const z = localStorage.getItem(ZONE_STORAGE_KEY);
      if (z && ZONE_BASE_RATES[z]) return z;
    } catch {}
    return 'surat';
  })();

  L.getDeliveryZone = function () {
    return deliveryZone;
  };

  L.getDeliveryZoneLabel = function (zone) {
    return (ZONE_BASE_RATES[zone || deliveryZone] || ZONE_BASE_RATES.surat).label;
  };

  L.setDeliveryZone = function (zone) {
    if (!ZONE_BASE_RATES[zone]) return;
    deliveryZone = zone;
    try {
      localStorage.setItem(ZONE_STORAGE_KEY, zone);
    } catch {}
    L.renderCart();
  };

  L.calculateCourier = function (totalQty, zone) {
    if (totalQty <= 0) return 0;
    const rate = (ZONE_BASE_RATES[zone || deliveryZone] || ZONE_BASE_RATES.surat).base;
    const extraTier = totalQty >= 6 ? 40 : totalQty >= 3 ? 20 : 0;
    return rate + extraTier;
  };

  function loadInitialCart() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Always sync names and INR prices from current catalog
          return parsed
            .map((savedItem) => {
              const latest = L.PRODUCTS.find((p) => p.id === Number(savedItem.id));
              if (!latest) return null;
              return { ...latest, quantity: Math.max(1, Number(savedItem.quantity) || 1) };
            })
            .filter(Boolean);
        }
      }
    } catch {}
    return [{ ...L.PRODUCTS[0], quantity: 1 }];
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cartItems));
    } catch {}
  }

  let cartItems = loadInitialCart();
  let recentAddedId = null;
  let recentAddedTimer = null;
  let toastTimer = null;

  function showCartToast(productName, qty) {
    const toast = document.getElementById('cart-toast');
    const textEl = document.getElementById('cart-toast-text');
    if (!toast || !textEl) return;
    textEl.textContent = `${productName} in bag (Qty: ${qty})`;
    toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add('hidden');
    }, 3000);
  }

  L.getRecentAddedId = function () {
    return recentAddedId;
  };

  L.getCartCount = function () {
    return cartItems.reduce((acc, item) => acc + item.quantity, 0);
  };

  L.getCartItems = function () {
    return cartItems.map((item) => ({ ...item }));
  };

  L.getCartTotals = function () {
    const totalQty = L.getCartCount();
    const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const shipping = L.calculateCourier(totalQty, deliveryZone);
    return {
      totalQty,
      deliveryZone,
      zoneLabel: L.getDeliveryZoneLabel(deliveryZone),
      subtotal,
      shipping,
      total: subtotal + shipping,
    };
  };

  L.clearCart = function () {
    cartItems = [];
    saveCart();
    L.renderCart();
  };

  L.addToCart = function (productId, onUpdateUI) {
    const product = L.PRODUCTS.find((p) => p.id === productId);
    if (!product) return;

    const existing = cartItems.find((item) => item.id === productId);
    let newQty = 1;
    if (existing) {
      existing.quantity += 1;
      newQty = existing.quantity;
    } else {
      cartItems.push({ ...product, quantity: 1 });
    }

    saveCart();
    recentAddedId = productId;
    clearTimeout(recentAddedTimer);
    recentAddedTimer = setTimeout(() => {
      recentAddedId = null;
      if (onUpdateUI) onUpdateUI();
    }, 1500);

    L.renderCart();
    showCartToast(product.name, newQty);
    if (onUpdateUI) onUpdateUI();
  };

  L.updateCartQuantity = function (productId, newQuantity) {
    if (newQuantity <= 0) {
      L.removeFromCart(productId);
      return;
    }
    cartItems = cartItems.map((item) =>
      item.id === productId ? { ...item, quantity: newQuantity } : item
    );
    saveCart();
    L.renderCart();
  };

  L.removeFromCart = function (productId) {
    cartItems = cartItems.filter((item) => item.id !== productId);
    saveCart();
    L.renderCart();
  };

  L.openCartDrawer = function () {
    const overlay = document.getElementById('cart-drawer-overlay');
    if (!overlay) return;
    overlay.classList.remove('hidden');
    void overlay.offsetWidth;
    overlay.classList.add('cart-drawer-open');
    document.body.style.overflow = 'hidden';
  };

  L.closeCartDrawer = function () {
    const overlay = document.getElementById('cart-drawer-overlay');
    if (!overlay) return;
    overlay.classList.remove('cart-drawer-open');
    document.body.style.overflow = '';
    setTimeout(() => {
      if (!overlay.classList.contains('cart-drawer-open')) {
        overlay.classList.add('hidden');
      }
    }, 280);
  };

  L.renderCart = function () {
    const count = L.getCartCount();
    const { subtotal, shipping, total, zoneLabel } = L.getCartTotals();

    const headerBadge = document.getElementById('cart-badge');
    if (headerBadge) {
      headerBadge.textContent = String(count);
      headerBadge.classList.toggle('hidden', count === 0);
      headerBadge.classList.toggle('flex', count > 0);
    }

    const drawerCount = document.getElementById('cart-drawer-count');
    if (drawerCount) drawerCount.textContent = String(count);

    const zoneSelect = document.getElementById('cart-delivery-zone');
    if (zoneSelect && zoneSelect.value !== deliveryZone) {
      zoneSelect.value = deliveryZone;
    }

    const shippingText = document.getElementById('cart-shipping-text');
    if (shippingText) {
      const extraNote = count >= 3 ? ' (includes multi-item parcel pack)' : '';
      shippingText.innerHTML = `<span>🚚 <strong>${zoneLabel}: ₹${shipping}</strong>${extraNote} &bull; 1–2 items base rate, 3–5 items +₹20, 6+ items +₹40</span>`;
    }

    const courierLabelEl = document.getElementById('cart-shipping-label');
    if (courierLabelEl) {
      courierLabelEl.textContent = `Courier (${zoneLabel})`;
    }

    const listEl = document.getElementById('cart-items-list');
    const footerEl = document.getElementById('cart-footer');
    if (!listEl || !footerEl) return;

    if (cartItems.length === 0) {
      listEl.innerHTML = `
        <div class="text-center py-16">
          <span class="text-5xl block mb-3">🧺</span>
          <p class="font-serif text-lg font-medium text-brandBrown">Your bag is empty</p>
          <p class="text-xs text-brandBrown-muted mt-1 max-w-xs mx-auto">
            Looks like you haven't added any handcrafted pieces yet.
          </p>
          <button type="button" data-cart-close class="mt-5 px-6 py-2.5 bg-rose-dusty text-white rounded-full text-xs font-semibold shadow-sm hover:bg-rose-dark transition-colors">
            Start Exploring
          </button>
        </div>
      `;
      footerEl.classList.add('hidden');
      return;
    }

    listEl.innerHTML = cartItems
      .map(
        (item) => `
      <div class="flex gap-4 p-3 bg-white rounded-2xl border border-cream-200 shadow-sm">
        <img src="${item.image}" alt="${L.escapeHtml(item.name)}" class="w-20 h-20 object-cover rounded-xl bg-cream-100 shrink-0" />
        <div class="flex-1 flex flex-col justify-between min-w-0">
          <div>
            <div class="flex justify-between items-start gap-2">
              <h4 class="font-serif text-sm font-semibold text-brandBrown line-clamp-1">${L.escapeHtml(item.name)}</h4>
              <button type="button" data-cart-remove="${item.id}" aria-label="Remove ${L.escapeHtml(item.name)}" class="text-brandBrown-muted hover:text-red-500 transition-colors p-0.5 shrink-0">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
              </button>
            </div>
            <span class="text-xs text-rose-dusty font-medium">₹${item.price} each</span>
          </div>
          <div class="flex items-center justify-between mt-2">
            <div class="flex items-center border border-cream-300 rounded-full bg-cream-50 px-1.5 py-0.5">
              <button type="button" data-cart-qty="${item.id}" data-qty="${item.quantity - 1}" aria-label="Decrease quantity" class="w-7 h-7 flex items-center justify-center text-brandBrown hover:text-rose-dusty rounded-full hover:bg-cream-200/60">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M5 12h14"/></svg>
              </button>
              <span class="px-2.5 text-xs font-bold text-brandBrown">${item.quantity}</span>
              <button type="button" data-cart-qty="${item.id}" data-qty="${item.quantity + 1}" aria-label="Increase quantity" class="w-7 h-7 flex items-center justify-center text-brandBrown hover:text-rose-dusty rounded-full hover:bg-cream-200/60">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
              </button>
            </div>
            <span class="text-sm font-bold text-brandBrown font-serif">₹${item.price * item.quantity}</span>
          </div>
        </div>
      </div>
    `
      )
      .join('');

    footerEl.classList.remove('hidden');
    document.getElementById('cart-subtotal').textContent = `₹${subtotal}`;
    document.getElementById('cart-shipping-cost').textContent = `₹${shipping}`;
    document.getElementById('cart-total').textContent = `₹${total}`;
  };
})(window.Loopie);
