function formatIstDate(iso) {
  return new Date(iso).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

function buildMakerMessage(order) {
  const itemLines = order.items
    .map((i) => `• ${i.name} × ${i.quantity}`)
    .join('\n');

  return [
    '🧶 *New Crochet Order to Make!*',
    `Order ID: ${order.orderId}`,
    `Date: ${formatIstDate(order.createdAt)}`,
    '',
    '*Items to Make:*',
    itemLines,
    '',
    `Custom Note: ${order.customNote || '-'}`,
    `Payment Status: ${order.paymentStatus || 'PAID'}`,
    `Making Status: ${order.makingStatus || 'Pending'}`,
  ].join('\n');
}

function buildDeliveryMessage(order) {
  const itemLines = order.items
    .map((i) => `• ${i.name} × ${i.quantity} (₹${i.price * i.quantity})`)
    .join('\n');

  return [
    '📦 *New Paid Parcel & Delivery Order!*',
    `Order ID: ${order.orderId}`,
    `Date: ${formatIstDate(order.createdAt)}`,
    '',
    '*Customer Details:*',
    `Name: ${order.customer.name}`,
    `Mobile: ${order.customer.phone}`,
    `Address: ${order.customer.address}, ${order.customer.city} - ${order.customer.pincode}`,
    `Delivery Zone: ${order.deliveryZone || 'Surat City'}`,
    '',
    '*Order Items:*',
    itemLines,
    '',
    `Custom Note: ${order.customNote || '-'}`,
    `Subtotal: ₹${order.subtotal}`,
    `Courier: ₹${order.shipping}`,
    `*Total Paid: ₹${order.total}*`,
    `Payment ID: ${order.paymentId || '-'}`,
    `Payment Status: ${order.paymentStatus || 'PAID'}`,
  ].join('\n');
}

async function sendWhatsAppText(toNumber, bodyText) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    return { skipped: true, reason: 'WHATSAPP_TOKEN or WHATSAPP_PHONE_NUMBER_ID not configured.' };
  }

  const cleanTo = String(toNumber || '').replace(/\D/g, '');
  if (!cleanTo) {
    return { skipped: true, reason: 'Invalid recipient WhatsApp number.' };
  }

  const url = `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: cleanTo,
      type: 'text',
      text: { body: bodyText },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`WhatsApp API (${res.status}): ${JSON.stringify(data)}`);
  }
  return { sent: true, messageId: data?.messages?.[0]?.id || null };
}

async function sendOrderWhatsAppNotifications(order) {
  const makerNumber = process.env.MAKER_WHATSAPP || '919909435837';
  const deliveryNumber = process.env.DELIVERY_WHATSAPP || '918141953998';

  const results = { maker: null, delivery: null };

  try {
    results.maker = await sendWhatsAppText(makerNumber, buildMakerMessage(order));
  } catch (err) {
    console.error('Maker WhatsApp send error:', err && err.message ? err.message : err);
    results.maker = { error: err.message || 'Failed to send maker WhatsApp' };
  }

  try {
    results.delivery = await sendWhatsAppText(deliveryNumber, buildDeliveryMessage(order));
  } catch (err) {
    console.error('Delivery WhatsApp send error:', err && err.message ? err.message : err);
    results.delivery = { error: err.message || 'Failed to send delivery WhatsApp' };
  }

  return results;
}

module.exports = {
  buildMakerMessage,
  buildDeliveryMessage,
  sendOrderWhatsAppNotifications,
};
