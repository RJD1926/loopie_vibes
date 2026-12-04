(function (L) {
  let wishlistIds = [2];

  L.isWishlisted = function (productId) {
    return wishlistIds.includes(productId);
  };

  L.toggleWishlistItem = function (productId) {
    if (wishlistIds.includes(productId)) {
      wishlistIds = wishlistIds.filter((id) => id !== productId);
    } else {
      wishlistIds = [...wishlistIds, productId];
    }
    L.updateWishlistBadge();
    return wishlistIds;
  };

  L.updateWishlistBadge = function () {
    const badge = document.getElementById('wishlist-badge');
    const icon = document.getElementById('header-wishlist-icon');
    const count = wishlistIds.length;

    if (badge) {
      badge.textContent = String(count);
      badge.classList.toggle('hidden', count === 0);
      badge.classList.toggle('flex', count > 0);
    }

    if (icon) {
      icon.classList.toggle('text-rose-dusty', count > 0);
      icon.classList.toggle('fill-rose-dusty', count > 0);
    }
  };
})(window.Loopie);
