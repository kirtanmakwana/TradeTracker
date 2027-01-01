# Groww Trader Pro & JEV Model Decision Platform

A stock trading analysis platform built with **Flask**, designed with **Groww** aesthetics (sleek dark mode, emerald green accents, high-performance financial charts), real-time stock quotes, technical indicator analytics, and an integrated **JEV Model Trading Decision Station** (Buy / Hold / Sell recommendations, confidence scores, target prices, stop-loss, and risk-reward ratios).

---

## 🌟 Key Features

1. **Groww-Inspired Design & Trader UX**:
   - Signature fintech dark theme (`#0B0E14` obsidian palette with `#00D09C` emerald accents)
   - Real-time stock quotes, day change, % change, and market indicators
   - Interactive Day's Range and 52-Week Range sliders
   - Top trending ticker tape with 1-click stock switching (`GROW`, `AAPL`, `NVDA`, `TSLA`, `MSFT`, `RELIANCE`, `TCS`)
   - Intelligent company autocomplete search (`⌘K` or `/`) supporting both company names (e.g., "Grow", "Apple", "Tesla", "Reliance") and ticker symbols

2. **TradingView Lightweight Charts Integration**:
   - Interactive Candlestick and Area/Line charts
   - Multiple timeframes: **1D**, **5D**, **1M**, **6M**, **1Y**, **5Y**, **ALL**
   - Technical Overlay Indicators: **SMA 20**, **SMA 50**, **EMA 200**, **Bollinger Bands**
   - Sub-Indicator Panels: **RSI (14)** with overbought/oversold zones, **MACD (12, 26, 9)** histogram & signal lines, and **Volume Profile**
   - High-DPI crosshair tooltips syncing exact Date, Open, High, Low, Close, and Volume

3. **JEV Model Trading Decision Station**:
   - **Recommendation Badge**: Glowing `STRONG BUY`, `BUY`, `HOLD`, `SELL`, or `STRONG SELL`
   - **Interactive Speedometer Gauge**: Visual needle pointing from -100 to +100 based on quantitative score
   - **Model Confidence Meter**: Dynamic radial progress percentage (e.g., `84.5%`)
   - **Trader Action Plan**:
     - 📍 Optimal Entry Zone (Accumulation range)
     - 🎯 Target 1 (Primary short-term target with projected % upside)
     - 🚀 Target 2 (Extended target)
     - 🛑 Strict Stop Loss (Risk management level with % drawdown buffer)
     - ⚖️ Risk / Reward Ratio (e.g., `1 : 2.9`)
     - ⏱️ Suggested Time Horizon (Intraday, Swing 3–14 days)
   - **Quantitative Factors Matrix**: Breakdown of RSI momentum, Trend alignment, MACD velocity, and Bollinger volatility
   - **AI Trader Rationale**: Clear narrative synthesizing technical signals for traders

4. **Trader Analytics & Valuation**:
   - Simulated Level 2 Market Depth (Bids vs Asks order book ladder)
   - Classic Floor Pivot Points (R3, R2, R1, Pivot, S1, S2, S3)
   - Fundamental Valuation Metrics: Market Cap, P/E (Trailing & Forward), P/B, EPS, Dividend Yield, Beta, 10-Day Avg Volume
   - Company Profile & Business Summary

---

## ⚡ How to Connect Your Real JEV API

The platform currently runs on the **JEV Model Simulation Engine v2.4 (Dummy API)**.

When you have your production JEV API ready, you can connect it in two easy ways:

### Option A: From the UI (No restart required!)
1. Click the **"⚡ JEV Model API"** button in the top navigation bar or the **"Configure API"** button in the JEV card.
2. Select **"⚡ Production JEV API"**.
3. Enter your **JEV API Endpoint URL** (e.g., `https://your-api.com/v1/predict`) and your **API Key**.
4. Click **"Save & Apply Configuration"**. The platform will immediately begin sending live market data to your model!

### Option B: Via Environment Variables or Code
Edit `.env` or set environment variables:
```bash
export JEV_USE_MOCK=false
export JEV_API_URL="https://your-api.com/v1/predict"
export JEV_API_KEY="your-production-key"
```
Or customize the request/response mapping in [`jev_model/client.py`](file:///home/user/Downloads/Project1/jev_model/client.py).

---

## 🚀 Running the Project

### 1. Activate Environment
```bash
cd /home/user/Downloads/Project1
source venv/bin/activate
```

### 2. Start the Server
```bash
python app.py
```
Open your browser and navigate to:
**`http://127.0.0.1:5000`**

Default view loads company **"GROW"** (U.S. Global Investors, Inc.) with full charts and JEV signals.
