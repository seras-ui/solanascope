// SolanaScope — Netlify Function wrapper around lib/brief.js.
// Netlify serves this at /.netlify/functions/card; netlify.toml rewrites
// /api/card to it so the frontend path matches the Node server.
'use strict';

const { getCardSvg } = require('../../lib/brief');

exports.handler = async () => {
  try {
    const svg = await getCardSvg();
    return {
      statusCode: 200,
      headers: { 'content-type': 'image/svg+xml; charset=utf-8' },
      body: svg,
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers: { 'content-type': 'text/plain' },
      body: 'The daily card is unavailable right now.',
    };
  }
};
