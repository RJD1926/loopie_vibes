(function () {
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(iso) {
    return new Date(iso).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const role = document.body.dataset.role;
    if (!role) return;

    const loginCard = document.getElementById('portal-login');
    const dashboard = document.getElementById('portal-dashboard');
    const form = document.getElementById('portal-login-form');
    const passcodeInput = document.getElementById('portal-passcode');
    const errorEl = document.getElementById('portal-error');
    const tbody = document.getElementById('portal-table-body');
    const countEl = document.getElementById('portal-order-count');
    const downloadBtn = document.getElementById('btn-download-excel');
    const refreshBtn = document.getElementById('btn-refresh-orders');

    let activePasscode = '';
    const isLocalAltPort =
      window.location.protocol === 'file:' ||
      ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
        window.location.port !== '3000' &&
        window.location.port !== '8888');
    const apiBase = isLocalAltPort ? 'http://localhost:3000' : '';

    async function loadOrders() {
      const res = await fetch(
        `${apiBase}/api/list-orders?role=${encodeURIComponent(role)}&passcode=${encodeURIComponent(activePasscode)}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Access denied.');
      }
      renderOrders(data.orders || []);
    }

    function renderOrders(orders) {
      if (countEl) countEl.textContent = String(orders.length);
      if (!tbody) return;

      if (orders.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="7" class="text-center py-12 text-sm text-brandBrown-muted">
              No orders booked yet. New orders will appear here automatically.
            </td>
          </tr>
        `;
        return;
      }

      if (role === 'maker') {
        tbody.innerHTML = orders
          .map((o) => {
            const itemsHtml = o.items
              .map((i) => `<div class="font-medium">${escapeHtml(i.name)} &times; ${i.quantity}</div>`)
              .join('');
            return `
              <tr class="border-b border-cream-200 hover:bg-cream-50/70">
                <td class="py-3.5 px-4 font-bold text-rose-dusty whitespace-nowrap">${escapeHtml(o.orderId)}</td>
                <td class="py-3.5 px-4 text-xs text-brandBrown-muted whitespace-nowrap">${escapeHtml(formatDate(o.createdAt))}</td>
                <td class="py-3.5 px-4 text-sm text-brandBrown">${itemsHtml}</td>
                <td class="py-3.5 px-4 text-xs text-brandBrown-light">${escapeHtml(o.customNote || '-')}</td>
                <td class="py-3.5 px-4">
                  <span class="inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                    ${escapeHtml(o.makingStatus || 'Pending')}
                  </span>
                </td>
              </tr>
            `;
          })
          .join('');
      } else {
        tbody.innerHTML = orders
          .map((o) => {
            const itemsHtml = o.items
              .map((i) => `<div>${escapeHtml(i.name)} &times; ${i.quantity}</div>`)
              .join('');
            return `
              <tr class="border-b border-cream-200 hover:bg-cream-50/70">
                <td class="py-3.5 px-4 font-bold text-rose-dusty whitespace-nowrap">${escapeHtml(o.orderId)}</td>
                <td class="py-3.5 px-4 text-xs text-brandBrown-muted whitespace-nowrap">${escapeHtml(formatDate(o.createdAt))}</td>
                <td class="py-3.5 px-4 text-xs">
                  <div class="font-bold text-brandBrown">${escapeHtml(o.customer.name)}</div>
                  <div class="text-brandBrown-muted">${escapeHtml(o.customer.phone)}</div>
                </td>
                <td class="py-3.5 px-4 text-xs text-brandBrown-light max-w-xs">
                  ${escapeHtml(o.customer.address)}, ${escapeHtml(o.customer.city)} - ${escapeHtml(o.customer.pincode)}
                </td>
                <td class="py-3.5 px-4 text-xs text-brandBrown">${itemsHtml}</td>
                <td class="py-3.5 px-4 text-xs text-brandBrown-light">${escapeHtml(o.customNote || '-')}</td>
                <td class="py-3.5 px-4 font-bold text-brandBrown whitespace-nowrap">₹${Number(o.total)}</td>
                <td class="py-3.5 px-4 text-xs whitespace-nowrap space-y-1">
                  <span class="inline-block px-2 py-0.5 rounded-full font-semibold bg-emerald-100 text-emerald-800">${escapeHtml(o.paymentStatus || 'PAID (UPI)')}</span>
                  ${
                    typeof o.paymentScreenshot === 'string' && o.paymentScreenshot.startsWith('data:image/')
                      ? `<div><img src="${o.paymentScreenshot}" alt="Payment screenshot for ${escapeHtml(o.orderId)}" class="w-14 h-14 object-cover rounded-lg border border-cream-300 mt-1 cursor-pointer" data-proof-preview="${escapeHtml(o.orderId)}" title="Payment Screenshot Uploaded" /></div>`
                      : ''
                  }
                </td>
              </tr>
            `;
          })
          .join('');
      }
    }

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      activePasscode = passcodeInput?.value.trim() || '';
      if (errorEl) errorEl.classList.add('hidden');

      try {
        await loadOrders();
        loginCard?.classList.add('hidden');
        dashboard?.classList.remove('hidden');
      } catch (err) {
        if (errorEl) {
          errorEl.textContent = err.message || 'Incorrect passcode.';
          errorEl.classList.remove('hidden');
        }
      }
    });

    downloadBtn?.addEventListener('click', () => {
      if (!activePasscode) return;
      window.location.href = `${apiBase}/api/download-excel?role=${encodeURIComponent(role)}&passcode=${encodeURIComponent(activePasscode)}`;
    });

    refreshBtn?.addEventListener('click', () => {
      if (activePasscode) loadOrders().catch(() => {});
    });
  });
})();
