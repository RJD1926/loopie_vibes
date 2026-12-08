const Razorpay = require('razorpay');
const { validateAndBuildOrder } = require('./_lib/orders-core');

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: JSON_HEADERS, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return {
        statusCode: 500,
        headers: JSON_HEADERS,
        body: JSON.stringify({
          error: 'Online payment is not configured yet (missing Razorpay keys).',
        }),
      };
    }

    const payload = JSON.parse(event.body || '{}');
    const { error, order } = validateAndBuildOrder(payload, []);
    if (error) {
      return {
        statusCode: 400,
        headers: JSON_HEADERS,
        body: JSON.stringify({ error }),
      };
    }

    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const amountPaise = Math.round(order.total * 100);
    const rpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `lv_${Date.now()}`,
      notes: {
        customerName: order.customer.name,
        phone: order.customer.phone,
        deliveryZone: order.deliveryZone,
      },
    });

    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        razorpayOrderId: rpOrder.id,
        amount: rpOrder.amount,
        currency: rpOrder.currency,
        keyId,
        subtotal: order.subtotal,
        shipping: order.shipping,
        total: order.total,
      }),
    };
  } catch (err) {
    console.error('Create payment order error:', err && err.stack ? err.stack : err);
    return {
      statusCode: 500,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Unable to initiate payment right now.' }),
    };
  }
};
