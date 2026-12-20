const { readOrders } = require('./_lib/orders-core');

exports.handler = async (event) => {
  try {
    const pathParts = String(event.path || '').split('/').filter(Boolean);
    const fromQuery = event.queryStringParameters && event.queryStringParameters.orderId;
    const orderId = String(fromQuery || pathParts[pathParts.length - 1] || '').trim().toUpperCase();
    if (!orderId || orderId === 'PAYMENT-PROOF') {
      return { statusCode: 400, body: 'Order ID required.' };
    }

    const orders = await readOrders(event);
    const order = orders.find((o) => String(o.orderId || '').toUpperCase() === orderId);
    const dataUrl = order && typeof order.paymentScreenshot === 'string' ? order.paymentScreenshot : '';
    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return { statusCode: 404, body: 'Payment screenshot not found.' };
    }

    return {
      statusCode: 200,
      isBase64Encoded: true,
      headers: {
        'Content-Type': match[1],
        'Cache-Control': 'public, max-age=86400',
        'Access-Control-Allow-Origin': '*',
      },
      body: match[2],
    };
  } catch (err) {
    console.error('Payment proof error:', err);
    return { statusCode: 500, body: 'Unable to load payment screenshot.' };
  }
};
