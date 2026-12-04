// SolanaScope frontend — renders the /api/brief aggregate.
// Every number on the page comes from that response; a null section renders
// an honest "unavailable" note instead of placeholder numbers.
'use strict';

const $ = (id) => document.getElementById(id);

function fmtPrice(x) {
  if (x == null || !isFinite(x)) return '—';
  if (Math.abs(x) >= 1)
    return `$${x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (Math.abs(x) >= 0.01) return `$${x.toFixed(4)}`;
  return `$${Number(x.toPrecision(3))}`;
}

function fmtUsd(x) {
  if (x == null || !isFinite(x)) return '—';
  if (Math.abs(x) >= 1e9) return `$${(x / 1e9).toFixed(2)}B`;
  if (Math.abs(x) >= 1e6) return `$${(x / 1e6).toFixed(1)}M`;
  if (Math.abs(x) >= 1e3) return `$${(x / 1e3).toFixed(1)}K`;
  return `$${x.toFixed(0)}`;
}

function fmtPct(x) {
  if (x == null || !isFinite(x)) return '—';
  return `${x > 0 ? '+' : ''}${x.toFixed(1)}%`;
}

function fmtTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `updated ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function fmtDate(iso) {
  const d = iso ? new Date(iso) : new Date();
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function fmtAge(createdAt) {
  if (!createdAt) return '';
  const mins = Math.max(0, Math.floor((Date.now() - Date.parse(createdAt)) / 60000));
  if (mins < 60) return `${mins} min old`;
  if (mins < 24 * 60) {
    const h = Math.floor(mins / 60);
    return `${h}h ${mins % 60}m old`;
  }
  return `${Math.floor(mins / (24 * 60))}d old`;
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function unavailable(msg) {
  return el('p', 'unavailable', msg || 'Data unavailable right now — please try again in a few minutes.');
}

// --- Sections ---------------------------------------------------------------

function renderHero(b) {
  if (!b.sol && !b.ecosystem) {
    $('heroError').hidden = false;
    $('heroError').textContent =
      'Market data is unavailable right now. Please try again in a few minutes.';
    return;
  }
  if (b.sol) {
    $('solPrice').textContent = fmtPrice(b.sol.price);
    const chg = $('solChange');
    chg.textContent = fmtPct(b.sol.change24h);
    chg.classList.add(b.sol.change24h != null && b.sol.change24h >= 0 ? 'up' : 'down');
    $('solMcap').textContent = fmtUsd(b.sol.marketCap);
    $('solVol').textContent = fmtUsd(b.sol.volume24h);
    $('solVerified').hidden = !b.sol.verifiedOnSolana;
    $('heroUpdated').textContent = fmtTime(b.sol.updatedAt);
  }
  if (b.ecosystem) {
    $('ecoMcap').textContent = fmtUsd(b.ecosystem.combinedMarketCap);
    const ec = $('ecoChange');
    ec.textContent = fmtPct(b.ecosystem.weightedChange24h);
    ec.classList.add(
      b.ecosystem.weightedChange24h != null && b.ecosystem.weightedChange24h >= 0 ? 'up' : 'down'
    );
    $('ecoVol').textContent = fmtUsd(b.ecosystem.combinedVolume24h);
    $('ecoBreadth').textContent =
      b.ecosystem.establishedCount > 0
        ? `${b.ecosystem.upCount} of ${b.ecosystem.establishedCount}`
        : '—';
    if (!b.sol) $('heroUpdated').textContent = fmtTime(b.ecosystem.updatedAt);
  }
}

function renderInsights(b) {
  const box = $('insightBox');
  box.innerHTML = '';
  if (!b.insights || !b.insights.length) {
    box.appendChild(unavailable('Not enough live data right now to summarize the day.'));
    return;
  }
  for (const s of b.insights) box.appendChild(el('p', 'insight', s));
}

function moverRow(m) {
  const row = el('div', 'mover-row');
  const left = el('div');
  const title = el('div', 'mover-name', `${m.name} `);
  title.appendChild(el('span', 'mover-symbol', m.symbol));
  left.appendChild(title);
  const sub = el(
    'div',
    'mover-sub',
    `Market cap ${fmtUsd(m.marketCap)}${m.verifiedOnSolana ? ' · ✓ Verified on Solana' : ''}`
  );
  left.appendChild(sub);
  const right = el('div', 'mover-right');
  right.appendChild(el('div', 'mover-price', fmtPrice(m.price)));
  const chg = el(
    'div',
    `mover-chg ${m.change24h != null && m.change24h >= 0 ? 'up' : 'down'}`,
    fmtPct(m.change24h)
  );
  right.appendChild(chg);
  row.appendChild(left);
  row.appendChild(right);
  return row;
}

function renderMovers(b) {
  const g = $('gainersList');
  const l = $('losersList');
  g.innerHTML = '';
  l.innerHTML = '';
  if (!b.gainers || !b.losers) {
    g.appendChild(unavailable());
    l.appendChild(unavailable());
    return;
  }
  for (const m of b.gainers) g.appendChild(moverRow(m));
  for (const m of b.losers) l.appendChild(moverRow(m));
  if (b.ecosystem) $('moversUpdated').textContent = fmtTime(b.ecosystem.updatedAt);
}

function renderPools(b) {
  const list = $('poolsList');
  list.innerHTML = '';
  if (!b.newPools) {
    list.appendChild(
      unavailable(b.notes && b.notes.pools ? b.notes.pools : undefined)
    );
    return;
  }
  for (const p of b.newPools) {
    const row = el('div', 'pool-row');
    const left = el('div');
    left.appendChild(el('div', 'pool-name', p.name));
    left.appendChild(
      el(
        'div',
        'pool-sub',
        `${fmtAge(p.createdAt)}${p.dex ? ` · on ${p.dex}` : ''}${p.verifiedOnSolana ? ' · ✓ Token verified on Solana' : ''}`
      )
    );
    row.appendChild(left);
    const right = el('div', 'pool-right');
    right.appendChild(el('div', 'pool-reserve', `${fmtUsd(p.reserveUsd)} liquidity`));
    right.appendChild(el('span', 'caution', p.caution || 'New pool'));
    row.appendChild(right);
    list.appendChild(row);
  }
  $('poolsUpdated').textContent = fmtTime(b.fetchedAt);
}

function renderTrending(b) {
  const list = $('trendingList');
  list.innerHTML = '';
  if (!b.trending) {
    list.appendChild(
      unavailable(b.notes && b.notes.pools ? b.notes.pools : undefined)
    );
    return;
  }
  for (const p of b.trending) {
    const row = el('div', 'pool-row');
    const left = el('div');
    left.appendChild(el('div', 'pool-name', p.name));
    left.appendChild(
      el(
        'div',
        'pool-sub',
        `${fmtUsd(p.reserveUsd)} liquidity${p.dex ? ` · on ${p.dex}` : ''}${p.verifiedOnSolana ? ' · ✓ Token verified on Solana' : ''}`
      )
    );
    row.appendChild(left);
    const right = el('div', 'pool-right');
    right.appendChild(el('div', 'pool-reserve', fmtPrice(p.priceUsd)));
    const chg = el(
      'div',
      `mover-chg ${p.change24h != null && p.change24h >= 0 ? 'up' : 'down'}`,
      fmtPct(p.change24h)
    );
    right.appendChild(chg);
    row.appendChild(right);
    list.appendChild(row);
  }
  $('trendingUpdated').textContent = fmtTime(b.fetchedAt);
}

async function load() {
  try {
    const res = await fetch('/api/brief');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const b = await res.json();
    $('dateLine').textContent = `${fmtDate(b.fetchedAt)} · ${b.mode === 'full' ? 'Full' : 'Basic'} edition`;
    renderHero(b);
    renderInsights(b);
    renderMovers(b);
    renderPools(b);
    renderTrending(b);
    // Force the card to match this refresh (server cache is 5 minutes).
    $('cardImg').src = `/api/card?t=${encodeURIComponent(b.fetchedAt)}`;
  } catch (e) {
    $('dateLine').textContent = fmtDate(null);
    $('heroError').hidden = false;
    $('heroError').textContent =
      'The briefing could not be loaded. Please check your connection and try again.';
    $('insightBox').innerHTML = '';
    $('insightBox').appendChild(unavailable());
  }
}

$('refreshBtn').addEventListener('click', load);
load();
