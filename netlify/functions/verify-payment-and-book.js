const {
  readOrders,
  writeOrders,
  validateAndBuildOrder,
  verifyRazorpaySignature,
} = require('./_lib/orders-core');
const { sendOrderWhatsAppNotifications } = require('./_lib/whatsapp');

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
    const payload = JSON.parse(event.body || '{}');
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderData,
    } = payload;

    let isValid = false;
    try {
      isValid = verifyRazorpaySignature({
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      });
    } catch (sigErr) {
      console.error('Signature config error:', sigErr.message);
      return {
        statusCode: 500,
        headers: JSON_HEADERS,
        body: JSON.stringify({ error: 'Payment verification is not configured.' }),
      };
    }

    if (!isValid) {
      return {
        statusCode: 400,
        headers: JSON_HEADERS,
        body: JSON.stringify({ error: 'Payment verification failed. Invalid signature.' }),
      };
    }

    const existingOrders = await readOrders(event);
    const { error, order } = validateAndBuildOrder(orderData, existingOrders, {
      paymentStatus: 'PAID',
      paymentId: razorpay_payment_id,
      razorpayOrderId: razorpay_order_id,
    });

    if (error) {
      return {
        statusCode: 400,
        headers: JSON_HEADERS,
        body: JSON.stringify({ error }),
      };
    }

    const updated = [order, ...existingOrders];
    await writeOrders(updated, event);

    // Trigger automatic dual WhatsApp notifications without blocking/rolling back paid order
    const whatsappResult = await sendOrderWhatsAppNotifications(order);

    return {
      statusCode: 201,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        success: true,
        orderId: order.orderId,
        paymentId: order.paymentId,
        paymentStatus: order.paymentStatus,
        subtotal: order.subtotal,
        shipping: order.shipping,
        total: order.total,
        whatsapp: whatsappResult,
      }),
    };
  } catch (err) {
    console.error('Verify payment & book error:', err && err.stack ? err.stack : err);
    return {
      statusCode: 500,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Unable to complete booking right now.' }),
    };
  }
};
