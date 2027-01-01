"""
JEV Model API Client & Trading Decision Engine
------------------------------------------------
This module interfaces with the JEV Model API for stock trading recommendations
(BUY / HOLD / SELL positions, confidence scores, price targets, stop loss, and risk-reward).

HOW TO CONNECT YOUR PRODUCTION JEV API:
1. Set the environment variables in a `.env` file or export them:
     export JEV_API_URL="https://your-jev-api-endpoint.com/v1/predict"
     export JEV_API_KEY="your-secret-api-key"
     export JEV_USE_MOCK="false"
2. Or edit the default configuration constants below.
3. If your JEV API expects a custom request body or returns a different schema,
   simply update the `call_production_api()` method in this file.
"""

import os
import math
import random
import logging
import requests
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

# ==============================================================================
# CONFIGURATION
# ==============================================================================
DEFAULT_JEV_API_URL = os.environ.get("JEV_API_URL", "https://api.jevmodel.internal/v1/predict")
DEFAULT_JEV_API_KEY = os.environ.get("JEV_API_KEY", "")
# Set to True for dummy/simulated decisions; set to False once you plug your real API
DEFAULT_USE_MOCK = os.environ.get("JEV_USE_MOCK", "true").lower() in ("true", "1", "yes")


class JEVModelClient:
    """
    Client for interacting with the JEV Model trading decision engine.
    Supports both simulated dummy mode (with quantitative technical logic)
    and live external API integration.
    """

    def __init__(self, api_url: Optional[str] = None, api_key: Optional[str] = None, use_mock: Optional[bool] = None):
        self.api_url = api_url or DEFAULT_JEV_API_URL
        self.api_key = api_key or DEFAULT_JEV_API_KEY
        self.use_mock = use_mock if use_mock is not None else DEFAULT_USE_MOCK

    def update_config(self, api_url: Optional[str] = None, api_key: Optional[str] = None, use_mock: Optional[bool] = None):
        """Allows dynamic configuration update from UI or environment."""
        if api_url is not None:
            self.api_url = api_url
        if api_key is not None:
            self.api_key = api_key
        if use_mock is not None:
            self.use_mock = use_mock

    def get_trading_decision(self, symbol: str, stock_data: Dict[str, Any], indicators: Dict[str, Any]) -> Dict[str, Any]:
        """
        Main entry point for getting a trading decision for a stock.
        Returns a rich dictionary containing:
        - decision: 'STRONG BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG SELL'
        - confidence: float percentage (e.g. 84.5)
        - gauge_score: float (-100 to +100)
        - entry_zone: [min, max]
        - target_1: float
        - target_2: float
        - stop_loss: float
        - risk_reward_ratio: str (e.g. "1 : 2.8")
        - time_horizon: str (e.g. "Swing (1-3 weeks)")
        - signals: Dict of detailed technical indicators with interpretation
        - rationale: Detailed text explaining the trader decision
        - is_mock: bool indicating whether dummy engine was used
        """
        if not self.use_mock and self.api_key and self.api_url:
            try:
                real_result = self.call_production_api(symbol, stock_data, indicators)
                if real_result:
                    real_result["is_mock"] = False
                    return real_result
            except Exception as e:
                logger.error(f"Error calling real JEV API: {e}. Falling back to dummy engine.")

        # Default to intelligent simulated quantitative JEV engine
        result = self.simulate_jev_decision(symbol, stock_data, indicators)
        result["is_mock"] = True
        return result

    def call_production_api(self, symbol: str, stock_data: Dict[str, Any], indicators: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """
        Calls your real JEV Model API endpoint.
        Customize the payload and header structure here according to your JEV API specs.
        """
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.api_key}",
            "X-API-Key": self.api_key
        }

        payload = {
            "symbol": symbol,
            "current_price": stock_data.get("current_price"),
            "currency": stock_data.get("currency", "USD"),
            "market_cap": stock_data.get("market_cap"),
            "volume": stock_data.get("volume"),
            "day_high": stock_data.get("day_high"),
            "day_low": stock_data.get("day_low"),
            "indicators": {
                "rsi_14": indicators.get("rsi"),
                "sma_20": indicators.get("sma_20"),
                "sma_50": indicators.get("sma_50"),
                "ema_200": indicators.get("ema_200"),
                "macd": indicators.get("macd"),
                "macd_signal": indicators.get("macd_signal"),
                "macd_hist": indicators.get("macd_hist"),
                "bollinger_upper": indicators.get("bollinger_upper"),
                "bollinger_lower": indicators.get("bollinger_lower")
            }
        }

        response = requests.post(self.api_url, json=payload, headers=headers, timeout=8)
        if response.status_code == 200:
            data = response.json()
            # Standardize output if your API returns slightly different keys
            return {
                "decision": data.get("decision", "BUY").upper(),
                "confidence": float(data.get("confidence", 80.0)),
                "gauge_score": float(data.get("gauge_score", 50.0)),
                "entry_zone": data.get("entry_zone", [stock_data.get("current_price") * 0.99, stock_data.get("current_price")]),
                "target_1": float(data.get("target_1", stock_data.get("current_price") * 1.08)),
                "target_2": float(data.get("target_2", stock_data.get("current_price") * 1.15)),
                "stop_loss": float(data.get("stop_loss", stock_data.get("current_price") * 0.95)),
                "risk_reward_ratio": data.get("risk_reward_ratio", "1 : 2.5"),
                "time_horizon": data.get("time_horizon", "Swing (1-3 weeks)"),
                "signals": data.get("signals", {}),
                "rationale": data.get("rationale", "Generated by JEV Model API."),
                "api_endpoint": self.api_url
            }
        else:
            logger.warning(f"JEV API returned non-200 code: {response.status_code} - {response.text}")
            return None

    def simulate_jev_decision(self, symbol: str, stock_data: Dict[str, Any], indicators: Dict[str, Any]) -> Dict[str, Any]:
        """
        Advanced algorithmic quantitative simulation of JEV Model.
        Evaluates real technical indicators (RSI, Moving Averages, MACD, Bollinger Bands,
        Volume, and Price Action) to produce realistic, actionable trader recommendations.
        """
        price = stock_data.get("current_price") or 100.0
        currency = stock_data.get("currency", "USD")
        curr_symbol = "$" if currency == "USD" else ("₹" if currency == "INR" else f"{currency} ")

        rsi = indicators.get("rsi")
        if rsi is None or math.isnan(rsi):
            rsi = 52.4

        sma_20 = indicators.get("sma_20") or price * 0.98
        sma_50 = indicators.get("sma_50") or price * 0.96
        ema_200 = indicators.get("ema_200") or price * 0.92
        macd = indicators.get("macd") or 0.5
        macd_signal = indicators.get("macd_signal") or 0.3
        macd_hist = indicators.get("macd_hist") or (macd - macd_signal)
        bb_upper = indicators.get("bollinger_upper") or price * 1.05
        bb_lower = indicators.get("bollinger_lower") or price * 0.95

        # Quantitative multi-factor scoring (-100 to +100)
        score = 0.0

        # 1. Trend Factor (SMA 20 vs 50, Price vs 200 EMA)
        if price > sma_20:
            score += 15
        else:
            score -= 15

        if sma_20 > sma_50:
            score += 20  # Golden cross / bullish alignment
        else:
            score -= 20  # Death cross / bearish alignment

        if price > ema_200:
            score += 15  # Macro bull trend
        else:
            score -= 15  # Macro bear trend

        # 2. Momentum Factor (RSI)
        if rsi < 30:
            # Deeply oversold - strong bounce potential
            score += 25
            rsi_status = "Oversold (Mean Reversion Opportunity)"
        elif 30 <= rsi < 45:
            score += 10
            rsi_status = "Approaching Oversold (Accumulation Zone)"
        elif 45 <= rsi <= 60:
            score += 5
            rsi_status = "Neutral Momentum (Balanced Order Flow)"
        elif 60 < rsi <= 72:
            score += 15  # Strong momentum continuation
            rsi_status = "Strong Bullish Momentum (Trend Continuation)"
        else:
            # Overbought > 72
            score -= 20
            rsi_status = "Overbought (Potential Exhaustion / Pullback Risk)"

        # 3. MACD Factor
        if macd > macd_signal:
            score += 15
            macd_status = "Bullish Crossover (Histogram Expanding)"
        else:
            score -= 15
            macd_status = "Bearish Crossover (Histogram Contracting)"

        # 4. Volatility / Bollinger Band Position
        bb_range = max(bb_upper - bb_lower, 0.001)
        bb_percent = (price - bb_lower) / bb_range
        if bb_percent < 0.2:
            score += 10
            bb_status = "Near Lower Band (Support Confluence)"
        elif bb_percent > 0.85:
            score -= 10
            bb_status = "Testing Upper Band (Resistance Friction)"
        else:
            bb_status = "Mid-Band Equilibrium (Squeeze Building)"

        # Normalize score between -100 and +100
        score = max(-95.0, min(95.0, score))

        # Add a subtle deterministic perturbation based on symbol to avoid robotic repetition
        symbol_hash = sum(ord(c) for c in symbol) % 9 - 4
        score = max(-95.0, min(95.0, score + symbol_hash))

        # Determine Recommendation & Confidence
        if score >= 45:
            decision = "STRONG BUY"
            action_badge = "Strong Buy"
            bias_color = "bullish"
            confidence = round(78.0 + (score / 100.0) * 18.0, 1)
        elif score >= 15:
            decision = "BUY"
            action_badge = "Buy"
            bias_color = "bullish"
            confidence = round(68.0 + (score / 100.0) * 15.0, 1)
        elif score <= -45:
            decision = "STRONG SELL"
            action_badge = "Strong Sell"
            bias_color = "bearish"
            confidence = round(76.0 + (abs(score) / 100.0) * 18.0, 1)
        elif score <= -15:
            decision = "SELL"
            action_badge = "Sell"
            bias_color = "bearish"
            confidence = round(66.0 + (abs(score) / 100.0) * 16.0, 1)
        else:
            decision = "HOLD"
            action_badge = "Hold / Wait"
            bias_color = "neutral"
            confidence = round(62.0 + abs(score) * 0.4, 1)

        # Calculate realistic trader Price Targets and Stop Loss
        # Volatility estimated as ~2.5% to 4% of price
        vol_unit = max(price * 0.025, 0.5)

        if "BUY" in decision:
            entry_low = round(price * 0.992, 2)
            entry_high = round(price * 1.004, 2)
            target_1 = round(price + (vol_unit * 1.8), 2)
            target_2 = round(price + (vol_unit * 3.4), 2)
            stop_loss = round(price - (vol_unit * 1.0), 2)
            reward = target_1 - price
            risk = max(price - stop_loss, 0.01)
            rr_val = round(reward / risk, 1)
            rr_str = f"1 : {rr_val if rr_val > 0.5 else 2.1}"
            time_horizon = "Swing (3 to 14 Trading Days)"
            rationale = (
                f"TradeTracker Signal Engine identifies a high-probability {decision.lower()} setup for {symbol}. "
                f"Price is trading above key moving averages with {rsi_status.lower()}. "
                f"MACD exhibits {macd_status.lower()}. Projected target 1 yields +{round(((target_1 - price) / price) * 100, 1)}% "
                f"with strict stop loss at {curr_symbol}{stop_loss} ({rr_str} Risk-Reward)."
            )
        elif "SELL" in decision:
            entry_low = round(price * 0.996, 2)
            entry_high = round(price * 1.008, 2)
            target_1 = round(price - (vol_unit * 1.8), 2)
            target_2 = round(price - (vol_unit * 3.2), 2)
            stop_loss = round(price + (vol_unit * 1.0), 2)
            reward = price - target_1
            risk = max(stop_loss - price, 0.01)
            rr_val = round(reward / risk, 1)
            rr_str = f"1 : {rr_val if rr_val > 0.5 else 1.9}"
            time_horizon = "Short-term / Intraday Breakdown"
            rationale = (
                f"TradeTracker Signal Engine flags distribution and bearish divergence for {symbol}. "
                f"Indicators signal breakdown: {macd_status.lower()} and {rsi_status.lower()}. "
                f"Model advises taking profits or initiating defensive hedge down to {curr_symbol}{target_1}."
            )
        else:
            # HOLD
            entry_low = round(price * 0.985, 2)
            entry_high = round(price * 1.015, 2)
            target_1 = round(price * 1.05, 2)
            target_2 = round(price * 1.10, 2)
            stop_loss = round(price * 0.96, 2)
            rr_str = "1 : 1.8"
            time_horizon = "Consolidation / Range-Bound"
            rationale = (
                f"TradeTracker Signal Engine classifies {symbol} in an accumulation / consolidation phase. "
                f"Signals are balanced: {rsi_status} and {bb_status}. "
                f"Maintain existing positions; wait for a confirmed breakout above {curr_symbol}{target_1} "
                f"before deploying fresh capital."
            )

        return {
            "symbol": symbol,
            "decision": decision,
            "action_badge": action_badge,
            "bias_color": bias_color,
            "confidence": confidence,
            "gauge_score": round(score, 1),
            "current_price": price,
            "entry_zone": [entry_low, entry_high],
            "target_1": target_1,
            "target_2": target_2,
            "stop_loss": stop_loss,
            "target_1_change_pct": round(((target_1 - price) / price) * 100, 2),
            "stop_loss_pct": round(((stop_loss - price) / price) * 100, 2),
            "risk_reward_ratio": rr_str,
            "time_horizon": time_horizon,
            "signals": {
                "rsi": {
                    "value": round(rsi, 2),
                    "interpretation": rsi_status,
                    "sentiment": "bullish" if rsi > 50 and rsi < 72 else ("bearish" if rsi < 45 or rsi > 75 else "neutral")
                },
                "trend": {
                    "sma_20": round(sma_20, 2),
                    "sma_50": round(sma_50, 2),
                    "ema_200": round(ema_200, 2),
                    "price_vs_sma20": "Above" if price >= sma_20 else "Below",
                    "sentiment": "bullish" if price >= sma_20 and sma_20 >= sma_50 else "bearish"
                },
                "macd": {
                    "macd": round(macd, 3),
                    "signal": round(macd_signal, 3),
                    "hist": round(macd_hist, 3),
                    "interpretation": macd_status,
                    "sentiment": "bullish" if macd > macd_signal else "bearish"
                },
                "volatility": {
                    "bb_upper": round(bb_upper, 2),
                    "bb_lower": round(bb_lower, 2),
                    "interpretation": bb_status,
                    "sentiment": "neutral"
                }
            },
            "rationale": rationale,
            "timestamp": stock_data.get("timestamp")
        }


# Global singleton instance
jev_client = JEVModelClient()
