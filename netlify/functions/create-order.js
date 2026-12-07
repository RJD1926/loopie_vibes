const {
  readOrders,
  writeOrders,
  validateAndBuildOrder,
} = require('./_lib/orders-core');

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
    const existingOrders = await readOrders(event);
    const { error, order } = validateAndBuildOrder(payload, existingOrders);

    if (error) {
      return {
        statusCode: 400,
        headers: JSON_HEADERS,
        body: JSON.stringify({ error }),
      };
    }

    const updated = [order, ...existingOrders];
    await writeOrders(updated, event);

    return {
      statusCode: 201,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        success: true,
        orderId: order.orderId,
        subtotal: order.subtotal,
        shipping: order.shipping,
        total: order.total,
      }),
    };
  } catch (err) {
    console.error('Create order error:', err && err.stack ? err.stack : err);
    return {
      statusCode: 500,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Unable to save order right now.' }),
    };
  }
};
