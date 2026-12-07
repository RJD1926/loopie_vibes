const {
  readReviews,
  writeReviews,
  validateAndBuildReview,
} = require('./_lib/orders-core');

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: JSON_HEADERS, body: '' };
  }

  if (event.httpMethod === 'GET') {
    const reviews = await readReviews(event);
    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({ reviews }),
    };
  }

  if (event.httpMethod === 'POST') {
    try {
      const payload = JSON.parse(event.body || '{}');
      const { error, review } = validateAndBuildReview(payload);
      if (error) {
        return {
          statusCode: 400,
          headers: JSON_HEADERS,
          body: JSON.stringify({ error }),
        };
      }
      const existing = await readReviews(event);
      const updated = [review, ...existing].slice(0, 50);
      await writeReviews(updated, event);
      return {
        statusCode: 201,
        headers: JSON_HEADERS,
        body: JSON.stringify({ success: true, review, reviews: updated }),
      };
    } catch (err) {
      console.error('Review save error:', err && err.stack ? err.stack : err);
      return {
        statusCode: 500,
        headers: JSON_HEADERS,
        body: JSON.stringify({ error: 'Unable to save review right now.' }),
      };
    }
  }

  return {
    statusCode: 405,
    headers: JSON_HEADERS,
    body: JSON.stringify({ error: 'Method not allowed' }),
  };
};
