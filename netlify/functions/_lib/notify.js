const nodemailer = require('nodemailer');

function formatIstDate(iso) {
  return new Date(iso).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

function buildMakerMessage(order) {
  const itemLines = order.items
    .map((i) => `- ${i.name} x ${i.quantity}`)
    .join('\n');

  return [
    '🧶 New Crochet Order to Make! (Loopie Vibes)',
    `Order ID: ${order.orderId}`,
    `Date: ${formatIstDate(order.createdAt)}`,
    '',
    'Items to Make:',
    itemLines,
    '',
    `Custom Note: ${order.customNote || '-'}`,
    `Payment: ${order.paymentStatus || 'PAID (UPI)'}`,
    `Status: ${order.makingStatus || 'Pending'}`,
  ].join('\n');
}

function buildDeliveryMessage(order) {
  const itemLines = order.items
    .map((i) => `- ${i.name} x ${i.quantity} (₹${i.price * i.quantity})`)
    .join('\n');

  return [
    '📦 New Parcel & Delivery Order! (Loopie Vibes)',
    `Order ID: ${order.orderId}`,
    `Date: ${formatIstDate(order.createdAt)}`,
    '',
    'Customer Details:',
    `Name: ${order.customer.name}`,
    `Mobile: ${order.customer.phone}`,
    `Address: ${order.customer.address}, ${order.customer.city} - ${order.customer.pincode}`,
    `Delivery Zone: ${order.deliveryZone || 'Surat City'}`,
    '',
    'Order Items:',
    itemLines,
    '',
    `Custom Note: ${order.customNote || '-'}`,
    `Payment Status: ${order.paymentStatus || 'PAID (UPI)'}`,
    `UTR / Ref No.: ${order.utrNumber || '-'}`,
    `Subtotal: ₹${order.subtotal}`,
    `Courier: ₹${order.shipping}`,
    `Total: ₹${order.total}`,
  ].join('\n');
}

async function sendSplitEmails(order) {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  if (!smtpUser || !smtpPass) {
    return { skipped: true, reason: 'SMTP_USER or SMTP_PASS not configured.' };
  }

  const makerEmail = process.env.MAKER_EMAIL || 'mansipatel3200@gmail.com';
  const deliveryEmail = process.env.DELIVERY_EMAIL || 'novamanagement819@gmail.com';

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: smtpUser, pass: smtpPass },
  });

  const results = { maker: null, delivery: null };

  try {
    await transporter.sendMail({
      from: `"Loopie Vibes" <${smtpUser}>`,
      to: makerEmail,
      subject: `New Crochet Order to Make #${order.orderId}`,
      text: buildMakerMessage(order),
    });
    results.maker = { sent: true };
  } catch (err) {
    console.error('Maker email error:', err && err.message ? err.message : err);
    results.maker = { error: err.message };
  }

  try {
    await transporter.sendMail({
      from: `"Loopie Vibes" <${smtpUser}>`,
      to: deliveryEmail,
      subject: `New Delivery Order #${order.orderId} - ${order.customer.name}`,
      text: buildDeliveryMessage(order),
    });
    results.delivery = { sent: true };
  } catch (err) {
    console.error('Delivery email error:', err && err.message ? err.message : err);
    results.delivery = { error: err.message };
  }

  return results;
}

async function sendCallMeBot(phone, apiKey, text) {
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  if (!cleanPhone || !apiKey) {
    return { skipped: true };
  }
  const url = `https://api.callmebot.com/whatsapp.php?phone=${cleanPhone}&text=${encodeURIComponent(
    text
  )}&apikey=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`CallMeBot (${res.status})`);
  }
  return { sent: true };
}

async function sendUltraMsg(phone, text) {
  const instanceId = process.env.ULTRAMSG_INSTANCE_ID;
  const token = process.env.ULTRAMSG_TOKEN;
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  if (!instanceId || !token || !cleanPhone) {
    return { skipped: true };
  }
  const url = `https://api.ultramsg.com/${encodeURIComponent(instanceId)}/messages/chat`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      token,
      to: `+${cleanPhone}`,
      body: text,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`UltraMsg (${res.status}): ${JSON.stringify(data)}`);
  }
  return { sent: true };
}

async function sendDualWhatsAppAlerts(order) {
  const makerPhone = process.env.MAKER_WHATSAPP || '919909435837';
  const deliveryPhone = process.env.DELIVERY_WHATSAPP || '918141953998';
  const makerMsg = buildMakerMessage(order);
  const deliveryMsg = buildDeliveryMessage(order);

  const results = { maker: null, delivery: null };

  // Prefer UltraMsg if configured, otherwise use CallMeBot per-recipient keys
  const hasUltraMsg = Boolean(process.env.ULTRAMSG_INSTANCE_ID && process.env.ULTRAMSG_TOKEN);

  try {
    results.maker = hasUltraMsg
      ? await sendUltraMsg(makerPhone, makerMsg)
      : await sendCallMeBot(makerPhone, process.env.CALLMEBOT_MAKER_KEY, makerMsg);
  } catch (err) {
    console.error('Maker WhatsApp alert error:', err && err.message ? err.message : err);
    results.maker = { error: err.message };
  }

  try {
    results.delivery = hasUltraMsg
      ? await sendUltraMsg(deliveryPhone, deliveryMsg)
      : await sendCallMeBot(deliveryPhone, process.env.CALLMEBOT_DELIVERY_KEY, deliveryMsg);
  } catch (err) {
    console.error('Delivery WhatsApp alert error:', err && err.message ? err.message : err);
    results.delivery = { error: err.message };
  }

  return results;
}

async function sendOptionalTelegramAlert(order) {
  const tgToken = process.env.TELEGRAM_BOT_TOKEN;
  const tgChatId = process.env.TELEGRAM_CHAT_ID;
  if (!tgToken || !tgChatId) return { skipped: true };

  try {
    const msg = `🧶 New Loopie Vibes Order #${order.orderId}\nItems: ${order.items
      .map((i) => `${i.name} x${i.quantity}`)
      .join(', ')}\nCustomer: ${order.customer.name} (${order.customer.city})\nTotal: ₹${
      order.total
    } (${order.paymentMethod})`;
    await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: tgChatId, text: msg }),
    });
    return { sent: true };
  } catch (err) {
    console.error('Telegram alert error:', err && err.message ? err.message : err);
    return { error: err.message };
  }
}

async function notifyNewOrder(order) {
  const [emails, whatsapp, telegram] = await Promise.all([
    sendSplitEmails(order),
    sendDualWhatsAppAlerts(order),
    sendOptionalTelegramAlert(order),
  ]);
  return { emails, whatsapp, telegram };
}

module.exports = {
  buildMakerEmailText: buildMakerMessage,
  buildDeliveryEmailText: buildDeliveryMessage,
  buildMakerMessage,
  buildDeliveryMessage,
  notifyNewOrder,
};
