// SolanaScope — a daily Solana market briefing from live CoinGecko data.
// Zero dependencies: Node built-in http + fetch only. Run: node server.js
// Briefing logic lives in lib/brief.js (shared with api/ and netlify/functions/).
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const { getBrief, getCardSvg } = require('./lib/brief');

const PORT = process.env.PORT || 8793;
const CG_KEY = process.env.COINGECKO_API_KEY || '';
const PUBLIC_DIR = path.join(__dirname, 'public');

function sendJson(res, status, obj) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(obj));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === '/api/brief') {
    try {
      const payload = await getBrief();
      sendJson(res, 200, payload);
    } catch (err) {
      sendJson(res, 502, { error: 'The briefing is unavailable right now. Please try again in a moment.' });
    }
    return;
  }

  if (url.pathname === '/api/card') {
    try {
      const svg = await getCardSvg();
      res.writeHead(200, { 'content-type': 'image/svg+xml; charset=utf-8' });
      res.end(svg);
    } catch (err) {
      res.writeHead(502, { 'content-type': 'text/plain' });
      res.end('The daily card is unavailable right now.');
    }
    return;
  }

  // Static files: try public/ first, then the project root (flat layout)
  const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
  };
  const rel = url.pathname === '/' ? '/index.html' : url.pathname;
  const candidates = [
    path.normalize(path.join(PUBLIC_DIR, rel)),
    path.normalize(path.join(__dirname, rel)),
  ];
  const safe = candidates.filter(
    (p) => p.startsWith(PUBLIC_DIR) || p.startsWith(__dirname + path.sep)
  );
  if (!safe.length) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  const tryRead = (i) => {
    if (i >= safe.length) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('Not found');
      return;
    }
    fs.readFile(safe[i], (err, data) => {
      if (err) return tryRead(i + 1);
      res.writeHead(200, { 'content-type': MIME[path.extname(safe[i])] || 'application/octet-stream' });
      res.end(data);
    });
  };
  tryRead(0);
});

server.listen(PORT, () => {
  console.log(
    `SolanaScope running at http://localhost:${PORT} (mode: ${CG_KEY ? 'full' : 'basic, no CoinGecko key'})`
  );
});
