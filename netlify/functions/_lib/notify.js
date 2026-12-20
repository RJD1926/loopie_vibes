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
    'New Crochet Order to Make! (Loopie Vibes)',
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

async function notifyNewOrder(order) {
  const emails = await sendSplitEmails(order);
  return { emails };
}

module.exports = {
  buildMakerEmailText: buildMakerMessage,
  buildDeliveryEmailText: buildDeliveryMessage,
  buildMakerMessage,
  buildDeliveryMessage,
  notifyNewOrder,
};
