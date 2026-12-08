require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const Razorpay = require('razorpay');
const {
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
} = require('./netlify/functions/_lib/orders-core');
const { sendOrderWhatsAppNotifications } = require('./netlify/functions/_lib/whatsapp');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

app.post('/api/create-payment-order', async (req, res) => {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return res.status(500).json({
        error: 'Online payment is not configured yet (missing Razorpay keys).',
      });
    }

    const { error, order } = validateAndBuildOrder(req.body, []);
    if (error) return res.status(400).json({ error });

    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const rpOrder = await razorpay.orders.create({
      amount: Math.round(order.total * 100),
      currency: 'INR',
      receipt: `lv_${Date.now()}`,
      notes: {
        customerName: order.customer.name,
        phone: order.customer.phone,
        deliveryZone: order.deliveryZone,
      },
    });

    res.json({
      razorpayOrderId: rpOrder.id,
      amount: rpOrder.amount,
      currency: rpOrder.currency,
      keyId,
      subtotal: order.subtotal,
      shipping: order.shipping,
      total: order.total,
    });
  } catch (err) {
    console.error('Create payment order error:', err && err.stack ? err.stack : err);
    res.status(500).json({ error: 'Unable to initiate payment right now.' });
  }
});

app.post('/api/verify-payment-and-book', async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderData,
    } = req.body || {};

    let isValid = false;
    try {
      isValid = verifyRazorpaySignature({
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      });
    } catch (sigErr) {
      console.error('Signature config error:', sigErr.message);
      return res.status(500).json({ error: 'Payment verification is not configured.' });
    }

    if (!isValid) {
      return res.status(400).json({ error: 'Payment verification failed. Invalid signature.' });
    }

    const existingOrders = await readOrders();
    const { error, order } = validateAndBuildOrder(orderData, existingOrders, {
      paymentStatus: 'PAID',
      paymentId: razorpay_payment_id,
      razorpayOrderId: razorpay_order_id,
    });
    if (error) return res.status(400).json({ error });

    const updated = [order, ...existingOrders];
    await writeOrders(updated);
    const whatsappResult = await sendOrderWhatsAppNotifications(order);

    res.status(201).json({
      success: true,
      orderId: order.orderId,
      paymentId: order.paymentId,
      paymentStatus: order.paymentStatus,
      subtotal: order.subtotal,
      shipping: order.shipping,
      total: order.total,
      whatsapp: whatsappResult,
    });
  } catch (err) {
    console.error('Verify payment & book error:', err && err.stack ? err.stack : err);
    res.status(500).json({ error: 'Unable to complete booking right now.' });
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
