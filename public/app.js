const form        = document.getElementById('searchForm');
const input       = document.getElementById('symbolInput');
const results     = document.getElementById('results');
const errorBox    = document.getElementById('error');
const loading     = document.getElementById('loading');

// Quick-symbol chips
document.querySelectorAll('.chip').forEach(chip => {
  chip.addEventListener('click', () => {
    input.value = chip.dataset.symbol;
    fetchStock(chip.dataset.symbol);
  });
});

form.addEventListener('submit', e => {
  e.preventDefault();
  const sym = input.value.trim();
  if (sym) fetchStock(sym);
});

async function fetchStock(symbol) {
  setLoading(true);
  hideAll();

  try {
    const res  = await fetch(`/api/stock/${encodeURIComponent(symbol)}`);
    const data = await res.json();

    if (!res.ok) {
      showError(data.error || 'Unknown error');
      return;
    }

    renderCard(data);
  } catch (err) {
    showError('Network error — is the server running?');
  } finally {
    setLoading(false);
  }
}

function renderCard(d) {
  const fmt = (n, dec = 2) =>
    n != null ? Number(n).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : '—';

  const sign      = n => (n > 0 ? '+' : '');
  const cls       = n => (n > 0 ? 'positive' : n < 0 ? 'negative' : '');

  // 52-week position (0–100 %)
  const range     = d.high52w - d.low52w;
  const position  = range > 0 ? ((d.currentPrice - d.low52w) / range) * 100 : 50;

  const marketLabel = { REGULAR: 'Open', PRE: 'Pre-market', POST: 'After-hours', CLOSED: 'Closed', POSTPOST: 'After-hours' };
  const marketCls   = { REGULAR: 'regular', PRE: 'pre', POST: 'post', CLOSED: 'closed', POSTPOST: 'post' };

  results.innerHTML = `
    <div class="stock-card">
      <div class="card-header">
        <div>
          <div class="symbol">${d.symbol}</div>
          <div class="name">${d.name}</div>
        </div>
        <span class="market-badge ${marketCls[d.marketState] || 'closed'}">
          ${marketLabel[d.marketState] || d.marketState || ''}
        </span>
      </div>

      <div class="price-row">
        <span class="current-price">${d.currency === 'USD' ? '$' : d.currency + ' '}${fmt(d.currentPrice)}</span>
        <span class="price-change ${cls(d.changePercent)}">
          ${sign(d.change)}${fmt(d.change)} (${sign(d.changePercent)}${fmt(d.changePercent)}%)
        </span>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="label">52-Week High</div>
          <div class="value">${d.currency === 'USD' ? '$' : ''}${fmt(d.high52w)}</div>
          <div class="pct ${cls(+d.pctFromHigh)}">
            ${sign(+d.pctFromHigh)}${d.pctFromHigh}% from high
          </div>
        </div>

        <div class="stat-card">
          <div class="label">52-Week Low</div>
          <div class="value">${d.currency === 'USD' ? '$' : ''}${fmt(d.low52w)}</div>
          <div class="pct ${cls(+d.pctFromLow)}">
            ${sign(+d.pctFromLow)}${d.pctFromLow}% from low
          </div>
        </div>

        <div class="stat-card">
          <div class="label">Previous Close</div>
          <div class="value">${d.currency === 'USD' ? '$' : ''}${fmt(d.previousClose)}</div>
        </div>
      </div>

      <div class="week52-bar-wrap">
        <div class="bar-labels">
          <span>52-Wk Low&nbsp;&nbsp;$${fmt(d.low52w)}</span>
          <span>52-Wk High&nbsp;&nbsp;$${fmt(d.high52w)}</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${Math.min(Math.max(position, 0), 100)}%"></div>
          <div class="bar-marker" style="left:${Math.min(Math.max(position, 0), 100)}%"
               title="Current: $${fmt(d.currentPrice)}"></div>
        </div>
        <div style="text-align:center; margin-top:.6rem; font-size:.8rem; color:var(--muted)">
          Current price is in the <strong style="color:var(--text)">${fmt(position, 1)}th percentile</strong>
          of its 52-week range
        </div>
      </div>
    </div>
  `;

  results.hidden = false;
}

function showError(msg) {
  errorBox.textContent = `Error: ${msg}`;
  errorBox.hidden = false;
}

function hideAll() {
  results.hidden  = true;
  errorBox.hidden = true;
}

function setLoading(on) {
  loading.hidden = !on;
}
