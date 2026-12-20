exports.handler = async () => {
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify({
      upiId: process.env.UPI_ID || '',
      upiName: process.env.UPI_NAME || 'Growvora Marketing Agency',
      emailjsServiceId: process.env.EMAILJS_SERVICE_ID || 'service_5xopxzb',
      emailjsTemplateId: process.env.EMAILJS_TEMPLATE_ID || 'template_srjtgfb',
      emailjsPublicKey: process.env.EMAILJS_PUBLIC_KEY || 'Wd7QirkW855VcS2-h',
    }),
  };
};
