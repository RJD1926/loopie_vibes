const {
  readOrders,
  filterOrdersForRole,
  verifyPasscode,
} = require('./_lib/orders-core');

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
};

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  const params = event.queryStringParameters || {};
  const role = params.role === 'maker' ? 'maker' : params.role === 'delivery' ? 'delivery' : null;
  const passcode = params.passcode || event.headers['x-portal-passcode'];

  if (!role) {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Invalid role. Use maker or delivery.' }),
    };
  }

  if (!verifyPasscode(role, passcode)) {
    return {
      statusCode: 401,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Incorrect passcode.' }),
    };
  }

  const orders = await readOrders(event);
  return {
    statusCode: 200,
    headers: JSON_HEADERS,
    body: JSON.stringify({
      role,
      orders: filterOrdersForRole(orders, role),
    }),
  };
};
