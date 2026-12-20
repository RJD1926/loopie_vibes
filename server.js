require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const {
  readOrders,
  writeOrders,
  validateAndBuildOrder,
  buildWorkbookBuffer,
  ensureLocalExcelFiles,
  filterOrdersForRole,
  verifyPasscode,
  readReviews,
  writeReviews,
  validateAndBuildReview,
} = require('./netlify/functions/_lib/orders-core');
const { notifyNewOrder } = require('./netlify/functions/_lib/notify');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));
if (!process.env.VERCEL) {
  app.use(express.static(path.join(__dirname)));
}

app.get('/api/payment-config', (req, res) => {
  res.json({
    upiId: process.env.UPI_ID || '',
    upiName: process.env.UPI_NAME || 'Growvora Marketing Agency',
    emailjsServiceId: process.env.EMAILJS_SERVICE_ID || 'service_5xopxzb',
    emailjsTemplateId: process.env.EMAILJS_TEMPLATE_ID || 'template_srjtgfb',
    emailjsPublicKey: process.env.EMAILJS_PUBLIC_KEY || 'Wd7QirkW855VcS2-h',
  });
});

app.post('/api/create-order', async (req, res) => {
  try {
    const existingOrders = await readOrders();
    const { error, order } = validateAndBuildOrder(req.body, existingOrders);
    if (error) return res.status(400).json({ error });

    const updated = [order, ...existingOrders];
    await writeOrders(updated);
    const notifications = await notifyNewOrder(order);

    res.status(201).json({
      success: true,
      orderId: order.orderId,
      paymentStatus: order.paymentStatus,
      subtotal: order.subtotal,
      shipping: order.shipping,
      total: order.total,
      notifications,
    });
  } catch (err) {
    console.error('Create order error:', err && err.stack ? err.stack : err);
    res.status(500).json({ error: 'Unable to save order right now.' });
  }
});

app.get('/api/payment-proof/:orderId', async (req, res) => {
  try {
    const orderId = String(req.params.orderId || '').trim().toUpperCase();
    if (!orderId) return res.status(400).send('Order ID required.');

    const orders = await readOrders();
    const order = orders.find((o) => String(o.orderId || '').toUpperCase() === orderId);
    const dataUrl = order && typeof order.paymentScreenshot === 'string' ? order.paymentScreenshot : '';
    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return res.status(404).send('Payment screenshot not found.');
    }

    const mimeType = match[1];
    const imageBuffer = Buffer.from(match[2], 'base64');
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(imageBuffer);
  } catch (err) {
    console.error('Payment proof fetch error:', err);
    res.status(500).send('Unable to load payment screenshot.');
  }
});

app.get('/api/list-orders', async (req, res) => {
  const role = req.query.role === 'maker' ? 'maker' : req.query.role === 'delivery' ? 'delivery' : null;
  const passcode = req.query.passcode || req.headers['x-portal-passcode'];
  if (!role) return res.status(400).json({ error: 'Invalid role.' });
  if (!verifyPasscode(role, passcode)) return res.status(401).json({ error: 'Incorrect passcode.' });

  const orders = await readOrders();
  res.json({ role, orders: filterOrdersForRole(orders, role) });
});

app.get('/api/download-excel', async (req, res) => {
  const role = req.query.role === 'maker' ? 'maker' : req.query.role === 'delivery' ? 'delivery' : null;
  const passcode = req.query.passcode || req.headers['x-portal-passcode'];
  if (!role) return res.status(400).send('Invalid role.');
  if (!verifyPasscode(role, passcode)) return res.status(401).send('Incorrect passcode.');

  const orders = await readOrders();
  const buffer = await buildWorkbookBuffer(orders, role);
  const filename = role === 'maker' ? 'maker_orders.xlsx' : 'delivery_admin_orders.xlsx';
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(Buffer.from(buffer));
});

app.get('/api/reviews', async (req, res) => {
  const reviews = await readReviews();
  res.json({ reviews });
});

app.post('/api/reviews', async (req, res) => {
  try {
    const { error, review } = validateAndBuildReview(req.body);
    if (error) return res.status(400).json({ error });
    const existing = await readReviews();
    const updated = [review, ...existing].slice(0, 50);
    await writeReviews(updated);
    res.status(201).json({ success: true, review, reviews: updated });
  } catch (err) {
    console.error('Review save error:', err);
    res.status(500).json({ error: 'Unable to save review right now.' });
  }
});

if (require.main === module) {
  ensureLocalExcelFiles()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Loopie Vibes running at http://localhost:${PORT}`);
        console.log('Auto Excel files ready in ./orders_data/');
      });
    })
    .catch((err) => {
      console.error('Startup error:', err);
      process.exit(1);
    });
}

module.exports = app;
