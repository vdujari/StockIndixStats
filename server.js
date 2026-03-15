import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(join(__dirname, 'public')));

// Yahoo Finance v8 chart endpoint — no API key required
const YF_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart';
const YF_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (compatible; StockStats/1.0)',
  Accept: 'application/json',
};

app.get('/api/stock/:symbol', async (req, res) => {
  const symbol = req.params.symbol.toUpperCase().trim();

  try {
    // Fetch 5-day chart data — the response meta block includes
    // regularMarketPrice, fiftyTwoWeekHigh, fiftyTwoWeekLow, etc.
    const url = `${YF_BASE}/${encodeURIComponent(symbol)}?interval=1d&range=5d`;
    const response = await fetch(url, { headers: YF_HEADERS });

    if (!response.ok) {
      const status = response.status;
      if (status === 404 || status === 400) {
        return res.status(404).json({ error: `Symbol "${symbol}" not found` });
      }
      return res.status(502).json({ error: `Yahoo Finance returned HTTP ${status}` });
    }

    const body = await response.json();
    const chart = body?.chart;

    if (chart?.error) {
      return res.status(404).json({ error: chart.error.description || `Symbol "${symbol}" not found` });
    }

    const meta = chart?.result?.[0]?.meta;
    if (!meta) {
      return res.status(404).json({ error: `No data for symbol "${symbol}"` });
    }

    const currentPrice = meta.regularMarketPrice;
    const high52w     = meta.fiftyTwoWeekHigh;
    const low52w      = meta.fiftyTwoWeekLow;

    const pctFromHigh = high52w != null && currentPrice != null
      ? (((currentPrice - high52w) / high52w) * 100).toFixed(2)
      : null;
    const pctFromLow  = low52w  != null && currentPrice != null
      ? (((currentPrice - low52w)  / low52w)  * 100).toFixed(2)
      : null;

    res.json({
      symbol:        meta.symbol,
      name:          meta.longName || meta.shortName || symbol,
      currentPrice,
      high52w,
      low52w,
      pctFromHigh,
      pctFromLow,
      currency:      meta.currency || 'USD',
      marketState:   meta.marketState,
      previousClose: meta.chartPreviousClose ?? meta.previousClose,
      change:        currentPrice != null && meta.chartPreviousClose != null
                       ? currentPrice - meta.chartPreviousClose
                       : null,
      changePercent: currentPrice != null && meta.chartPreviousClose != null
                       ? ((currentPrice - meta.chartPreviousClose) / meta.chartPreviousClose) * 100
                       : null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Failed to fetch stock data' });
  }
});

app.listen(PORT, () => {
  console.log(`Stock Stats server running at http://localhost:${PORT}`);
});
