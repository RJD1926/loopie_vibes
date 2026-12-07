const {
  readOrders,
  buildWorkbookBuffer,
  verifyPasscode,
} = require('./_lib/orders-core');

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, body: 'Method not allowed' };
  }

  const params = event.queryStringParameters || {};
  const role = params.role === 'maker' ? 'maker' : params.role === 'delivery' ? 'delivery' : null;
  const passcode = params.passcode || event.headers['x-portal-passcode'];

  if (!role) {
    return { statusCode: 400, body: 'Invalid role. Use maker or delivery.' };
  }

  if (!verifyPasscode(role, passcode)) {
    return { statusCode: 401, body: 'Incorrect passcode.' };
  }

  const orders = await readOrders(event);
  const buffer = await buildWorkbookBuffer(orders, role);
  const filename =
    role === 'maker' ? 'maker_orders.xlsx' : 'delivery_admin_orders.xlsx';

  return {
    statusCode: 200,
    headers: {
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
    body: Buffer.from(buffer).toString('base64'),
    isBase64Encoded: true,
  };
};
