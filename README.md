# TradeTracker

**TradeTracker** is a real-time equity analysis and trading terminal covering **NSE**, **BSE**, **IPO listings**, and **Global markets** with interactive TradingView Lightweight Charts, live RSS news with Hinglish short-story summaries, and a quantitative Signal Engine.

---

## Screenshots

### Market Overview, IPOs & Live RSS News
![TradeTracker Home Dashboard](static/images/dashboard-home.jpg)

### Interactive Chart, Signal Engine & Hinglish Tooltips
![TradeTracker Chart and Signal Engine](static/images/dashboard-chart.png)

---

## Key Features

- **NSE, BSE, IPO & Global Coverage**: Multi-box market overview (`Popular NSE`, `Active & Recent IPOs`, `Popular BSE`, `US & World`) with currency-aware formatting (`₹`, `$`, `£`, `¥`, `€`).
- **Continuous Live Updates**:
  - **1s Live Stock Movement**: Auto-updating price, `%` change, day range, volume, and live candlestick updates.
  - **2s Batch Quotes & Running Ticker**: Continuously scrolling 26-symbol market ribbon (pauses on hover).
  - **1s Live RSS News**: Auto-prepending Google News RSS feed with topic search popup and click-to-read **Hinglish Short Story** modal.
- **Interactive Charts**: TradingView Lightweight Charts (`1m`, `5m`, `1H`, `1D`, `5D`, `1M`, `6M`, `1Y`, `5Y`, `ALL`) with smooth zoom, `SMA 20/50`, `EMA 200`, `Bollinger Bands`, `RSI`, `MACD`, `Volume Profile`, and Pivot Points.
- **Signal Engine**: Quantitative `BUY` / `HOLD` / `SELL` scoring with confidence %, entry zone, `Target 1/2`, `Stop Loss`, and `Risk / Reward`.
- **Hinglish Hover Tooltips**: Hover over any trading metric or indicator (`P/E`, `RSI`, `Stop Loss`, `Beta`, etc.) for a plain Hinglish explanation.

---

## Quick Start

```bash
git clone https://github.com/kirtanmakwana/TradeTracker.git
cd TradeTracker

python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
python app.py
```

Open `http://127.0.0.1:5000` in your browser.

---

## Tech Stack & API Endpoints

- **Backend**: Python, Flask, `yfinance`, `pandas`, `numpy`, Google News RSS
- **Frontend**: HTML5, CSS3 (Dark & Light themes), Vanilla JS, TradingView Lightweight Charts

| Endpoint | Description |
| --- | --- |
| `GET /api/tips?market=ALL` | Grouped NSE, BSE, Global & IPO setups with news catalysts |
| `GET /api/stock/<symbol>` | Company profile, fundamentals & quote |
| `GET /api/stock/<symbol>/live` | 1-second live price tick |
| `GET /api/stock/<symbol>/history?timeframe=1M` | OHLCV candlestick & volume data |
| `GET /api/stock/<symbol>/indicators` | RSI, MACD, Moving Averages, Bollinger & Pivots |
| `GET /api/news?q=...&symbol=...` | Live RSS market & stock news |
| `POST /api/news/story` | Hinglish short-story summary for any news article |
