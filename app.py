"""
Groww-Inspired Trading & Analysis Platform with JEV Model Integration
----------------------------------------------------------------------
Flask Web Application providing real-time stock quotes, interactive TradingView charts,
technical indicators, and JEV Model algorithmic BUY / HOLD / SELL trading decisions.
"""

import os
import hmac
import json
import secrets
import logging
from urllib.parse import urlparse
from concurrent.futures import ThreadPoolExecutor
from flask import Flask, render_template, request, jsonify
from stock_service import StockService, POPULAR_STOCKS
from jev_model import jev_client

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY") or secrets.token_hex(32)


@app.route("/")
def index():
    """Renders the TradeTracker NSE, BSE & Global trading platform."""
    default_symbol = request.args.get("symbol", "RELIANCE.NS").upper()
    return render_template("index.html", default_symbol=default_symbol)


@app.route("/api/search")
def api_search():
    """Autocomplete search endpoint for NSE, BSE, and Global tickers."""
    query = request.args.get("q", "").strip()
    market = request.args.get("market", "ALL").strip().upper()
    results = StockService.search(query, market=market)
    return jsonify({"success": True, "query": query, "market": market, "results": results})


@app.route("/api/stock/<symbol>")
def api_stock_profile(symbol: str):
    """Returns company profile and live market quote."""
    data = StockService.get_stock_profile(symbol)
    return jsonify({"success": True, "data": data})


@app.route("/api/stock/<symbol>/live")
def api_stock_live_tick(symbol: str):
    """Returns fast 1-second live price tick for auto-updating stock movement."""
    tick = StockService.get_live_tick(symbol)
    return jsonify({"success": True, "tick": tick})


@app.route("/api/live/quotes")
def api_batch_live_quotes():
    """Returns continuous live prices & % changes for ticker tape and all home boxes."""
    raw = request.args.get("symbols", "").strip()
    symbols = [s.strip() for s in raw.split(",") if s.strip()][:30]
    quotes = StockService.get_batch_live_quotes(symbols)
    return jsonify({"success": True, "count": len(quotes), "quotes": quotes})


@app.route("/api/stock/<symbol>/history")
def api_stock_history(symbol: str):
    """Returns OHLCV candlestick and volume data for TradingView charts."""
    timeframe = request.args.get("timeframe", "1M").strip()
    data = StockService.get_historical_candles(symbol, timeframe)
    return jsonify({"success": True, "data": data})


@app.route("/api/stock/<symbol>/indicators")
def api_stock_indicators(symbol: str):
    """Returns calculated technical indicators (RSI, MACD, Bollinger Bands, Moving Averages)."""
    data = StockService.calculate_technical_indicators(symbol)
    return jsonify({"success": True, "data": data})


@app.route("/api/stock/<symbol>/jev-decision")
def api_jev_decision(symbol: str):
    """Returns the TradeTracker Signal Engine recommendation: BUY / HOLD / SELL."""
    profile = StockService.get_stock_profile(symbol)
    indicators = StockService.calculate_technical_indicators(symbol)
    decision = jev_client.get_trading_decision(symbol, profile, indicators)
    return jsonify({
        "success": True,
        "symbol": symbol.upper(),
        "decision": decision,
        "is_mock": decision.get("is_mock", True)
    })


@app.route("/api/jev/config", methods=["GET", "POST"])
def api_jev_config():
    """
    Get or update the Signal Engine API configuration.
    If JEV_ADMIN_TOKEN is configured in environment, POST requires X-Admin-Token.
    """
    if request.method == "POST":
        admin_token = os.environ.get("JEV_ADMIN_TOKEN", "")
        if admin_token:
            provided = request.headers.get("X-Admin-Token", "")
            if not hmac.compare_digest(provided, admin_token):
                return jsonify({"success": False, "error": "Unauthorized"}), 401

        body = request.get_json() or {}
        api_url = body.get("api_url")
        api_key = body.get("api_key")
        use_mock = body.get("use_mock")

        if api_url is not None:
            parsed = urlparse(str(api_url).strip())
            if parsed.scheme not in ("http", "https") or not parsed.netloc:
                return jsonify({"success": False, "error": "Invalid API URL"}), 400

        jev_client.update_config(api_url=api_url, api_key=api_key, use_mock=use_mock)

        return jsonify({
            "success": True,
            "message": "Configuration updated successfully.",
            "config": {
                "api_key_set": bool(jev_client.api_key),
                "use_mock": jev_client.use_mock
            }
        })

    return jsonify({
        "success": True,
        "config": {
            "api_key_set": bool(jev_client.api_key),
            "use_mock": jev_client.use_mock
        }
    })


@app.route("/api/market/ticker-tape")
def api_ticker_tape():
    """Returns active ticker items for NSE, BSE, and Global markets in parallel."""
    market = request.args.get("market", "ALL").strip().upper()
    market_lists = {
        "NSE": ["^NSEI", "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "TATAMOTORS.NS", "ICICIBANK.NS", "SBIN.NS"],
        "BSE": ["^BSESN", "RELIANCE.BO", "TCS.BO", "HDFCBANK.BO", "INFY.BO", "SBIN.BO"],
        "GLOBAL": ["AAPL", "NVDA", "MSFT", "TSLA", "GOOGL", "AMZN", "HSBA.L", "7203.T", "SAP.DE"],
        "ALL": [
            "^NSEI", "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "TATAMOTORS.NS", "ICICIBANK.NS", "SBIN.NS",
            "^BSESN", "RELIANCE.BO", "TCS.BO", "SBIN.BO",
            "SWIGGY.NS", "HYUNDAI.NS", "NTPCGREEN.NS", "WAAREEENER.NS", "BAJAJHFL.NS",
            "AAPL", "NVDA", "MSFT", "TSLA", "GOOGL", "AMZN", "HSBA.L", "7203.T", "SAP.DE"
        ]
    }
    ticker_symbols = market_lists.get(market, market_lists["ALL"])

    def fetch_tape_item(sym):
        try:
            p = StockService.get_stock_profile(sym)
            return {
                "symbol": sym,
                "name": p.get("name", sym),
                "exchange": p.get("exchange", ""),
                "price": p.get("current_price"),
                "currency_symbol": p.get("currency_symbol", "$"),
                "change": p.get("change", 0.0),
                "change_percent": p.get("change_percent", 0.0)
            }
        except Exception:
            return None

    with ThreadPoolExecutor(max_workers=8) as executor:
        tape = [item for item in executor.map(fetch_tape_item, ticker_symbols) if item]

    return jsonify({"success": True, "market": market, "ticker_tape": tape})


@app.route("/api/tips")
def api_market_tips():
    """Returns grouped NSE, BSE, IPO, and Global share lists with profit-booking targets and live news context."""
    market = request.args.get("market", "ALL").strip().upper()
    nse_symbols = ["RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "TATAMOTORS.NS", "SBIN.NS"]
    bse_symbols = ["RELIANCE.BO", "TCS.BO", "HDFCBANK.BO", "INFY.BO", "SBIN.BO"]
    global_symbols = ["AAPL", "NVDA", "MSFT", "TSLA", "HSBA.L", "7203.T"]
    ipo_symbols = ["SWIGGY.NS", "HYUNDAI.NS", "NTPCGREEN.NS", "WAAREEENER.NS", "BAJAJHFL.NS"]

    all_syms = list(dict.fromkeys(nse_symbols + bse_symbols + global_symbols + ipo_symbols))

    def build_tip(sym):
        try:
            profile = StockService.get_stock_profile(sym)
            indicators = StockService.calculate_technical_indicators(sym)
            decision = jev_client.get_trading_decision(sym, profile, indicators)
            curr_p = float(profile.get("current_price") or 0)
            t1 = float(decision.get("target_1") or curr_p)
            profit_pct = round(((t1 - curr_p) / curr_p) * 100, 1) if curr_p > 0 else 0.0
            return {
                "symbol": sym,
                "name": profile.get("name", sym),
                "exchange": profile.get("exchange", ""),
                "sector": profile.get("sector", "Equities"),
                "currency_symbol": profile.get("currency_symbol", "$"),
                "current_price": curr_p,
                "change": profile.get("change", 0.0),
                "change_percent": profile.get("change_percent", 0.0),
                "decision": decision.get("decision", "HOLD"),
                "confidence": decision.get("confidence", 70.0),
                "target_1": t1,
                "profit_pct": profit_pct,
                "stop_loss": decision.get("stop_loss"),
                "risk_reward_ratio": decision.get("risk_reward_ratio", "1 : 2.0"),
                "time_horizon": decision.get("time_horizon", "Swing"),
                "rationale": decision.get("rationale", "")
            }
        except Exception:
            return None

    with ThreadPoolExecutor(max_workers=14) as executor:
        news_future = executor.submit(StockService.get_market_news, "", "", 30)
        results = dict(zip(all_syms, executor.map(build_tip, all_syms)))
        try:
            live_news = news_future.result(timeout=4)
        except Exception:
            live_news = []

    def attach_news(item):
        if not item:
            return None
        sym_base = item["symbol"].split(".")[0].lower()
        name_word = (item["name"].split()[0] if item["name"] else sym_base).lower()
        matched_headline = None
        for art in live_news:
            title_low = (art.get("title") or "").lower()
            if (len(sym_base) >= 3 and sym_base in title_low) or (len(name_word) >= 4 and name_word in title_low):
                matched_headline = art.get("title")
                break
        if not matched_headline:
            # Concise news/catalyst fallback from JEV rationale first sentence
            rat = item.get("rationale") or ""
            matched_headline = rat.split(".")[0].strip() if rat else "Active institutional & technical momentum"
        item["news_tip"] = matched_headline
        return item

    nse_list = [attach_news(results[s]) for s in nse_symbols if results.get(s)]
    bse_list = [attach_news(results[s]) for s in bse_symbols if results.get(s)]
    global_list = [attach_news(results[s]) for s in global_symbols if results.get(s)]
    ipo_list = [attach_news(results[s]) for s in ipo_symbols if results.get(s)]

    combined = nse_list + bse_list + global_list
    if market == "NSE":
        combined = nse_list
    elif market == "BSE":
        combined = bse_list
    elif market == "GLOBAL":
        combined = global_list

    return jsonify({
        "success": True,
        "market": market,
        "count": len(combined),
        "tips": combined,
        "nse": nse_list,
        "bse": bse_list,
        "global": global_list,
        "ipos": ipo_list
    })


@app.route("/api/news")
def api_market_news():
    """Returns updated Inshorts-style market and stock news articles."""
    query = request.args.get("q", "").strip()
    symbol = request.args.get("symbol", "").strip()
    try:
        limit = max(1, min(int(request.args.get("limit", 20)), 40))
    except (TypeError, ValueError):
        limit = 20
    articles = StockService.get_market_news(query=query, symbol=symbol, limit=limit)
    return jsonify({
        "success": True,
        "query": query,
        "symbol": symbol,
        "count": len(articles),
        "articles": articles
    })


@app.route("/api/news/story", methods=["POST"])
def api_news_story():
    """Converts a clicked news article into a short, easy-to-read Hinglish story."""
    body = request.get_json() or {}
    story_data = StockService.get_hinglish_news_story(
        url=body.get("url", ""),
        title=body.get("title", ""),
        summary=body.get("summary", ""),
        source=body.get("source", "Market Wire")
    )
    return jsonify({"success": True, "story": story_data})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug_mode = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    print(f"TradeTracker running at http://127.0.0.1:{port}")
    app.run(host="0.0.0.0", port=port, debug=debug_mode)
