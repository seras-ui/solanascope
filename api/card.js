// SolanaScope — Vercel serverless function: GET /api/card (SVG daily card)
// Logic lives in lib/brief.js (shared with the standalone server.js).
'use strict';

const { getCardSvg } = require('../lib/brief');

module.exports = async (req, res) => {
  try {
    const svg = await getCardSvg();
    res.setHeader('content-type', 'image/svg+xml; charset=utf-8');
    res.status(200).send(svg);
  } catch (err) {
    res.status(502).send('The daily card is unavailable right now.');
  }
};
