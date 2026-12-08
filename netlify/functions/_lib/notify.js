const nodemailer = require('nodemailer');

function formatIstDate(iso) {
  return new Date(iso).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

function buildMakerEmailText(order) {
  const itemLines = order.items
    .map((i) => `- ${i.name} x ${i.quantity}`)
    .join('\n');

  return [
    'New Crochet Order to Make! (Loopie Vibes)',
    `Order ID: ${order.orderId}`,
    `Date: ${formatIstDate(order.createdAt)}`,
    '',
    'Items to Make:',
    itemLines,
    '',
    `Custom Note: ${order.customNote || '-'}`,
    `Status: ${order.makingStatus || 'Pending'}`,
  ].join('\n');
}

function buildDeliveryEmailText(order) {
  const itemLines = order.items
    .map((i) => `- ${i.name} x ${i.quantity} (₹${i.price * i.quantity})`)
    .join('\n');

  return [
    'New Parcel & Delivery Order! (Loopie Vibes)',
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
    `Payment Method: ${order.paymentMethod || 'Cash on Delivery (COD)'}`,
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
      text: buildMakerEmailText(order),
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
      text: buildDeliveryEmailText(order),
    });
    results.delivery = { sent: true };
  } catch (err) {
    console.error('Delivery email error:', err && err.message ? err.message : err);
    results.delivery = { error: err.message };
  }

  return results;
}

async function sendOptionalPhoneAlerts(order) {
  const results = {};

  // Optional Telegram Bot Alert (Zero KYC)
  const tgToken = process.env.TELEGRAM_BOT_TOKEN;
  const tgChatId = process.env.TELEGRAM_CHAT_ID;
  if (tgToken && tgChatId) {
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
      results.telegram = { sent: true };
    } catch (err) {
      console.error('Telegram alert error:', err && err.message ? err.message : err);
      results.telegram = { error: err.message };
    }
  }

  // Optional CallMeBot WhatsApp Alert (Zero KYC)
  const cmbPhone = process.env.CALLMEBOT_PHONE;
  const cmbKey = process.env.CALLMEBOT_API_KEY;
  if (cmbPhone && cmbKey) {
    try {
      const cleanPhone = String(cmbPhone).replace(/\D/g, '');
      const text = encodeURIComponent(
        `New Loopie Vibes Order ${order.orderId}: ${order.items
          .map((i) => `${i.name} x${i.quantity}`)
          .join(', ')}${order.customNote && order.customNote !== '-' ? ` | Note: ${order.customNote}` : ''}`
      );
      await fetch(
        `https://api.callmebot.com/whatsapp.php?phone=${cleanPhone}&text=${text}&apikey=${encodeURIComponent(
          cmbKey
        )}`
      );
      results.callmebot = { sent: true };
    } catch (err) {
      console.error('CallMeBot alert error:', err && err.message ? err.message : err);
      results.callmebot = { error: err.message };
    }
  }

  return results;
}

async function notifyNewOrder(order) {
  const [emails, alerts] = await Promise.all([
    sendSplitEmails(order),
    sendOptionalPhoneAlerts(order),
  ]);
  return { emails, alerts };
}

module.exports = {
  buildMakerEmailText,
  buildDeliveryEmailText,
  notifyNewOrder,
};
