// SolanaScope — Netlify Function wrapper around lib/brief.js.
// Netlify serves this at /.netlify/functions/brief; netlify.toml rewrites
// /api/brief to it so the frontend path matches the Node server.
'use strict';

const { getBrief } = require('../../lib/brief');

exports.handler = async () => {
  try {
    const payload = await getBrief();
    return {
      statusCode: 200,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ error: 'The briefing is unavailable right now. Please try again in a moment.' }),
    };
  }
};
