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
      upiName: process.env.UPI_NAME || 'Loopie Vibes',
      web3formsKey: process.env.WEB3FORMS_ACCESS_KEY || '',
    }),
  };
};
