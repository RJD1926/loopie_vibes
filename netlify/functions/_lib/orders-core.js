const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ExcelJS = require('exceljs');

const ZONE_BASE_RATES = {
  surat: { label: 'Surat City', base: 50 },
  india: { label: 'Outside Surat / All Over India', base: 109 },
};

function calculateCourier(totalQty, zone) {
  if (totalQty <= 0) return 0;
  const rate = (ZONE_BASE_RATES[zone] || ZONE_BASE_RATES.surat).base;
  const extraTier = totalQty >= 6 ? 40 : totalQty >= 3 ? 20 : 0;
  return rate + extraTier;
}

const CATALOG = {
  1: { name: 'Sunflower Keychain', price: 129 },
  2: { name: 'Morpankh Keychain', price: 149 },
  3: { name: 'Bow Hairclip', price: 129 },
  4: { name: 'Strawberry Hairclip', price: 100 },
  5: { name: 'Flower Embroidery Hairclip', price: 149 },
  6: { name: 'Mini Hair Clip', price: 69 },
  11: { name: 'Crochet Bike Keychain', price: 300 },
  12: { name: 'Letter Keychain', price: 100 },
  13: { name: 'Cute Penguin (Single)', price: 199 },
  14: { name: 'Happy Flower Charm', price: 149 },
  15: { name: 'Crochet Bow Hair Clip', price: 169 },
  16: { name: 'Cute Penguin (Double Set)', price: 379 },
  17: { name: 'Moon & Star Keychain', price: 199 },
};

const LOCAL_DATA_DIR = path.join(process.cwd(), 'orders_data');
const LOCAL_JSON_PATH = path.join(LOCAL_DATA_DIR, 'orders.json');
const LOCAL_REVIEWS_PATH = path.join(LOCAL_DATA_DIR, 'reviews.json');
const LOCAL_MAKER_XLSX = path.join(LOCAL_DATA_DIR, 'maker_orders.xlsx');
const LOCAL_DELIVERY_XLSX = path.join(LOCAL_DATA_DIR, 'delivery_admin_orders.xlsx');

function isNetlifyEnv() {
  return Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);
}

async function getBlobStore(event) {
  const { getStore, connectLambda } = await import('@netlify/blobs');
  if (event && typeof connectLambda === 'function') {
    connectLambda(event);
  }
  return getStore('loopie-vibes-orders');
}

async function readOrders(event) {
  if (isNetlifyEnv()) {
    try {
      const store = await getBlobStore(event);
      const data = await store.get('orders', { type: 'json' });
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.error('Netlify Blobs readOrders error:', err && err.stack ? err.stack : err);
      throw err;
    }
  }

  if (!fs.existsSync(LOCAL_JSON_PATH)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(LOCAL_JSON_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeOrders(orders, event) {
  if (isNetlifyEnv()) {
    const store = await getBlobStore(event);
    await store.setJSON('orders', orders);
    return;
  }

  fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
  fs.writeFileSync(LOCAL_JSON_PATH, JSON.stringify(orders, null, 2), 'utf8');
  await syncLocalExcelFiles(orders);
}

function sanitizeText(val, maxLen = 200) {
  return String(val || '').trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

function verifyRazorpaySignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    throw new Error('RAZORPAY_KEY_SECRET is not configured.');
  }
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(String(razorpay_signature), 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function validateAndBuildOrder(payload, existingOrders, paymentInfo = null) {
  if (!payload || typeof payload !== 'object') {
    return { error: 'Invalid order payload.' };
  }

  const customerName = sanitizeText(payload.name, 80);
  const phoneDigits = String(payload.phone || '').replace(/\D/g, '');
  const address = sanitizeText(payload.address, 250);
  const city = sanitizeText(payload.city, 80);
  const pincode = sanitizeText(payload.pincode, 12);
  const customNote = sanitizeText(payload.customNote, 250);

  if (customerName.length < 2) return { error: 'Please enter your full name.' };
  if (phoneDigits.length < 10 || phoneDigits.length > 12) {
    return { error: 'Please enter a valid 10-digit mobile number.' };
  }
  if (address.length < 5) return { error: 'Please enter your complete delivery address.' };
  if (city.length < 2) return { error: 'Please enter your city.' };
  if (!/^\d{5,6}$/.test(pincode)) return { error: 'Please enter a valid 5 or 6-digit pincode.' };

  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    return { error: 'Your shopping bag is empty.' };
  }

  const normalizedItems = [];
  for (const rawItem of payload.items) {
    const id = Number(rawItem.id);
    const qty = Math.max(1, Math.min(50, Math.floor(Number(rawItem.quantity) || 1)));
    const catalogItem = CATALOG[id];
    if (!catalogItem) {
      return { error: `Unknown product ID: ${id}` };
    }
    normalizedItems.push({
      id,
      name: catalogItem.name,
      price: catalogItem.price,
      quantity: qty,
    });
  }

  const totalQty = normalizedItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = normalizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const deliveryZone = payload.deliveryZone === 'surat' ? 'surat' : payload.deliveryZone ? 'india' : 'surat';
  const shipping = calculateCourier(totalQty, deliveryZone);
  const total = subtotal + shipping;

  const nextNum = 1001 + existingOrders.length;
  const orderId = `LV-${nextNum}`;
  const createdAt = new Date().toISOString();

  return {
    order: {
      orderId,
      createdAt,
      customer: {
        name: customerName,
        phone: phoneDigits.slice(-10),
        address,
        city,
        pincode,
      },
      deliveryZone: ZONE_BASE_RATES[deliveryZone].label,
      items: normalizedItems,
      customNote: customNote || '-',
      subtotal,
      shipping,
      total,
      paymentStatus: paymentInfo?.paymentStatus || 'PAID',
      paymentId: paymentInfo?.paymentId || '-',
      razorpayOrderId: paymentInfo?.razorpayOrderId || '-',
      makingStatus: 'Pending',
      deliveryStatus: 'New',
    },
  };
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

async function buildWorkbookBuffer(orders, role) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Loopie Vibes';
  workbook.created = new Date();

  if (role === 'maker') {
    const sheet = workbook.addWorksheet('Maker Production List');
    sheet.columns = [
      { header: 'Order ID', key: 'orderId', width: 14 },
      { header: 'Order Date', key: 'date', width: 22 },
      { header: 'Product Name', key: 'product', width: 34 },
      { header: 'Quantity', key: 'qty', width: 12 },
      { header: 'Custom Note', key: 'note', width: 32 },
      { header: 'Making Status', key: 'status', width: 16 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB96C78' } };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 24;

    orders.forEach((order) => {
      order.items.forEach((item) => {
        sheet.addRow({
          orderId: order.orderId,
          date: formatDate(order.createdAt),
          product: item.name,
          qty: item.quantity,
          note: order.customNote || '-',
          status: order.makingStatus || 'Pending',
        });
      });
    });
  } else {
    const sheet = workbook.addWorksheet('Delivery & Admin Orders');
    sheet.columns = [
      { header: 'Order ID', key: 'orderId', width: 14 },
      { header: 'Order Date', key: 'date', width: 22 },
      { header: 'Customer Name', key: 'name', width: 22 },
      { header: 'Phone', key: 'phone', width: 15 },
      { header: 'Address', key: 'address', width: 34 },
      { header: 'City', key: 'city', width: 16 },
      { header: 'Pincode', key: 'pincode', width: 12 },
      { header: 'Items & Qty', key: 'items', width: 38 },
      { header: 'Custom Note', key: 'note', width: 26 },
      { header: 'Subtotal (₹)', key: 'subtotal', width: 13 },
      { header: 'Courier (₹)', key: 'shipping', width: 13 },
      { header: 'Total (₹)', key: 'total', width: 13 },
      { header: 'Payment Status', key: 'paymentStatus', width: 16 },
      { header: 'Payment ID', key: 'paymentId', width: 24 },
      { header: 'Delivery Status', key: 'status', width: 16 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF321B16' } };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 24;

    orders.forEach((order) => {
      const itemsText = order.items.map((i) => `${i.name} x${i.quantity}`).join(', ');
      sheet.addRow({
        orderId: order.orderId,
        date: formatDate(order.createdAt),
        name: order.customer.name,
        phone: order.customer.phone,
        address: order.customer.address,
        city: order.customer.city,
        pincode: order.customer.pincode,
        items: itemsText,
        note: order.customNote || '-',
        subtotal: Number(order.subtotal.toFixed(2)),
        shipping: Number(order.shipping.toFixed(2)),
        total: Number(order.total.toFixed(2)),
        paymentStatus: order.paymentStatus || 'PAID',
        paymentId: order.paymentId || '-',
        status: order.deliveryStatus || 'New',
      });
    });
  }

  return workbook.xlsx.writeBuffer();
}

async function syncLocalExcelFiles(orders) {
  if (isNetlifyEnv()) return;
  fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
  const makerBuf = await buildWorkbookBuffer(orders, 'maker');
  const deliveryBuf = await buildWorkbookBuffer(orders, 'delivery');
  fs.writeFileSync(LOCAL_MAKER_XLSX, Buffer.from(makerBuf));
  fs.writeFileSync(LOCAL_DELIVERY_XLSX, Buffer.from(deliveryBuf));
}

async function ensureLocalExcelFiles() {
  if (isNetlifyEnv()) return;
  const orders = await readOrders();
  if (!fs.existsSync(LOCAL_MAKER_XLSX) || !fs.existsSync(LOCAL_DELIVERY_XLSX)) {
    await syncLocalExcelFiles(orders);
  }
}

function filterOrdersForRole(orders, role) {
  if (role === 'maker') {
    return orders.map((o) => ({
      orderId: o.orderId,
      createdAt: o.createdAt,
      items: o.items.map((i) => ({ name: i.name, quantity: i.quantity })),
      customNote: o.customNote,
      makingStatus: o.makingStatus || 'Pending',
    }));
  }
  return orders;
}

function verifyPasscode(role, passcode) {
  const expected =
    role === 'maker'
      ? process.env.MAKER_PASSCODE || 'maker2026'
      : process.env.DELIVERY_PASSCODE || 'delivery2026';
  return String(passcode || '').trim() === String(expected).trim();
}

async function readReviews(event) {
  if (isNetlifyEnv()) {
    try {
      const store = await getBlobStore(event);
      const data = await store.get('reviews', { type: 'json' });
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.error('Netlify Blobs readReviews error:', err && err.stack ? err.stack : err);
      return [];
    }
  }
  if (!fs.existsSync(LOCAL_REVIEWS_PATH)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(LOCAL_REVIEWS_PATH, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeReviews(reviews, event) {
  if (isNetlifyEnv()) {
    const store = await getBlobStore(event);
    await store.setJSON('reviews', reviews);
    return;
  }
  fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
  fs.writeFileSync(LOCAL_REVIEWS_PATH, JSON.stringify(reviews, null, 2), 'utf8');
}

function validateAndBuildReview(payload) {
  if (!payload || typeof payload !== 'object') {
    return { error: 'Invalid review payload.' };
  }
  const name = sanitizeText(payload.name, 60);
  const location = sanitizeText(payload.location, 60) || 'Verified Customer';
  const comment = sanitizeText(payload.comment, 400);
  const rating = Math.max(1, Math.min(5, Math.floor(Number(payload.rating) || 5)));

  if (name.length < 2) return { error: 'Please enter your name.' };
  if (comment.length < 5) return { error: 'Please write a short review (at least 5 characters).' };

  return {
    review: {
      id: Date.now(),
      name,
      location,
      rating,
      comment,
      createdAt: new Date().toISOString(),
    },
  };
}

module.exports = {
  readOrders,
  writeOrders,
  validateAndBuildOrder,
  verifyRazorpaySignature,
  buildWorkbookBuffer,
  ensureLocalExcelFiles,
  filterOrdersForRole,
  verifyPasscode,
  readReviews,
  writeReviews,
  validateAndBuildReview,
  LOCAL_MAKER_XLSX,
  LOCAL_DELIVERY_XLSX,
};
