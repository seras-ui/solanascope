// SolanaScope — Vercel serverless function: GET /api/brief
// Logic lives in lib/brief.js (shared with the standalone server.js).
'use strict';

const { getBrief } = require('../lib/brief');

module.exports = async (req, res) => {
  try {
    const payload = await getBrief();
    res.status(200).json(payload);
  } catch (err) {
    res.status(502).json({ error: 'The briefing is unavailable right now. Please try again in a moment.' });
  }
};
