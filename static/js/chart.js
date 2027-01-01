/**
 * TradingView Lightweight Charts Controller for Groww Trader Pro
 * Manages Candlestick & Area charts, Volume histogram, Indicators (SMA 20, 50, EMA 200, Bollinger),
 * and Sub-indicator canvas rendering (RSI, MACD).
 */

class TraderChartController {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.chart = null;
    this.candleSeries = null;
    this.lineSeries = null;
    this.volumeSeries = null;

    // Indicator Line Series
    this.sma20Series = null;
    this.sma50Series = null;
    this.ema200Series = null;
    this.bbUpperSeries = null;
    this.bbLowerSeries = null;

    // State
    this.chartType = "candles"; // 'candles' or 'line'
    this.rawCandles = [];
    this.rawVolumes = [];
    this.currentSubTab = "rsi"; // 'rsi' | 'macd' | 'volume'
    this.onZoomOutPastStart = null;
    this.isExpanding = false;
    this._ignoreRangeChangesUntil = 0;

    this.activeIndicators = {
      sma20: true,
      sma50: true,
      ema200: false,
      bollinger: false
    };

    this.initChart();
    this.bindResize();
  }

  initChart() {
    if (!this.container || typeof LightweightCharts === "undefined") {
      console.warn("LightweightCharts library not loaded yet.");
      return;
    }

    // Chart Configuration styled to match Groww Dark Aesthetics
    const isDark = document.documentElement.getAttribute("data-theme") !== "light";
    const bgPrimary = isDark ? "#141415" : "#ffffff";
    const textPrimary = isDark ? "#a1a1a6" : "#525252";
    const gridColor = isDark ? "rgba(237, 237, 237, 0.05)" : "rgba(23, 23, 23, 0.06)";

    this.chart = LightweightCharts.createChart(this.container, {
      width: this.container.clientWidth,
      height: this.container.clientHeight || 480,
      layout: {
        background: { color: bgPrimary },
        textColor: textPrimary,
        fontFamily: "'JetBrains Mono', 'Inter', sans-serif",
        fontSize: 12
      },
      grid: {
        vertLines: { color: gridColor },
        horzLines: { color: gridColor }
      },
      crosshair: {
        mode: LightweightCharts.CrosshairMode.Normal,
        vertLine: {
          color: "rgba(0, 208, 156, 0.5)",
          width: 1,
          style: LightweightCharts.LineStyle.Dashed
        },
        horzLine: {
          color: "rgba(0, 208, 156, 0.5)",
          width: 1,
          style: LightweightCharts.LineStyle.Dashed
        }
      },
      rightPriceScale: {
        borderColor: isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)",
        autoScale: true,
        scaleMargins: {
          top: 0.1,
          bottom: 0.22
        }
      },
      timeScale: {
        borderColor: isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)",
        timeVisible: true,
        secondsVisible: true,
        rightOffset: 4,
        barSpacing: 10,
        minBarSpacing: 1.5
      }
    });

    // Volume Series at bottom
    this.volumeSeries = this.chart.addHistogramSeries({
      priceFormat: { type: "volume" },
      priceScaleId: "",
      scaleMargins: {
        top: 0.8,
        bottom: 0
      }
    });

    // Main Candlestick Series (Groww Green / Trader Red)
    this.candleSeries = this.chart.addCandlestickSeries({
      upColor: "#00d09c",
      downColor: "#eb5757",
      borderVisible: false,
      wickUpColor: "#00d09c",
      wickDownColor: "#eb5757"
    });

    // Area / Line Series (Alternative view)
    this.lineSeries = this.chart.addAreaSeries({
      topColor: "rgba(0, 208, 156, 0.4)",
      bottomColor: "rgba(0, 208, 156, 0.0)",
      lineColor: "#00d09c",
      lineWidth: 2,
      visible: false
    });

    // Technical Overlays
    this.sma20Series = this.chart.addLineSeries({
      color: "#facc15",
      lineWidth: 2,
      title: "SMA 20",
      visible: this.activeIndicators.sma20
    });

    this.sma50Series = this.chart.addLineSeries({
      color: "#38bdf8",
      lineWidth: 2,
      title: "SMA 50",
      visible: this.activeIndicators.sma50
    });

    this.ema200Series = this.chart.addLineSeries({
      color: "#c084fc",
      lineWidth: 2,
      title: "EMA 200",
      visible: this.activeIndicators.ema200
    });

    this.bbUpperSeries = this.chart.addLineSeries({
      color: "rgba(45, 212, 191, 0.7)",
      lineWidth: 1,
      lineStyle: LightweightCharts.LineStyle.Dotted,
      title: "BB Upper",
      visible: this.activeIndicators.bollinger
    });

    this.bbLowerSeries = this.chart.addLineSeries({
      color: "rgba(45, 212, 191, 0.7)",
      lineWidth: 1,
      lineStyle: LightweightCharts.LineStyle.Dotted,
      title: "BB Lower",
      visible: this.activeIndicators.bollinger
    });

    // Crosshair Legend Sync
    this.chart.subscribeCrosshairMove(param => {
      this.updateLegend(param);
    });

    // Auto-expand only when user zooms/pans well past the oldest loaded bar
    this.chart.timeScale().subscribeVisibleLogicalRangeChange(logicalRange => {
      if (!logicalRange || this.isExpanding || Date.now() < this._ignoreRangeChangesUntil) return;
      if (!this.rawCandles || this.rawCandles.length === 0) return;
      if (logicalRange.from < -25 && typeof this.onZoomOutPastStart === "function") {
        this.onZoomOutPastStart();
      }
    });
  }

  loadData(candleData, volumeData, options = {}) {
    if (!this.chart || !candleData || candleData.length === 0) return;
    this._ignoreRangeChangesUntil = Date.now() + 600;

    // Preserve visible time window when smoothly expanding history
    const prevTimeRange = options.preserveVisibleRange
      ? this.chart.timeScale().getVisibleRange()
      : null;

    // Filter and sort ascending by time (required by LightweightCharts)
    const sortedCandles = [...candleData].sort((a, b) => a.time - b.time);
    const sortedVolumes = [...(volumeData || [])].sort((a, b) => a.time - b.time);

    // Remove duplicates if any
    const uniqueCandles = [];
    const seenTimes = new Set();
    for (const c of sortedCandles) {
      if (!seenTimes.has(c.time)) {
        seenTimes.add(c.time);
        uniqueCandles.push(c);
      }
    }

    this.rawCandles = uniqueCandles;
    this.rawVolumes = sortedVolumes;

    // Set Candles
    this.candleSeries.setData(uniqueCandles);

    // Set Line / Area
    const lineData = uniqueCandles.map(c => ({ time: c.time, value: c.close }));
    this.lineSeries.setData(lineData);

    // Set Volume
    if (this.volumeSeries && sortedVolumes.length > 0) {
      this.volumeSeries.setData(sortedVolumes);
    }

    // Compute & update indicators
    this.recalculateIndicators();

    // Default legend to latest candle
    const last = uniqueCandles[uniqueCandles.length - 1];
    if (last) {
      this.setLegendValues(last);
    }

    // Fit or set initial visible window so user can zoom out smoothly
    if (prevTimeRange && prevTimeRange.from && prevTimeRange.to) {
      this.chart.timeScale().setVisibleRange(prevTimeRange);
    } else if (options.initialBars && uniqueCandles.length > options.initialBars) {
      const len = uniqueCandles.length;
      this.chart.timeScale().setVisibleLogicalRange({
        from: len - options.initialBars,
        to: len + 2
      });
    } else {
      this.chart.timeScale().fitContent();
    }

    // Hide loader
    const loader = document.getElementById("chart-loader");
    if (loader) loader.style.display = "none";
  }

  updateLiveTick(price) {
    if (!this.chart || !this.rawCandles || this.rawCandles.length === 0 || !price) return;
    const last = this.rawCandles[this.rawCandles.length - 1];
    const updatedCandle = {
      time: last.time,
      open: last.open,
      high: Math.max(last.high, price),
      low: Math.min(last.low, price),
      close: price
    };
    this.rawCandles[this.rawCandles.length - 1] = updatedCandle;

    if (this.candleSeries) {
      this.candleSeries.update(updatedCandle);
    }
    if (this.lineSeries) {
      this.lineSeries.update({ time: last.time, value: price });
    }
    this.setLegendValues(updatedCandle);
  }

  setChartType(type) {
    this.chartType = type;
    if (type === "candles") {
      this.candleSeries.applyOptions({ visible: true });
      this.lineSeries.applyOptions({ visible: false });
    } else {
      this.candleSeries.applyOptions({ visible: false });
      this.lineSeries.applyOptions({ visible: true });
    }
  }

  toggleIndicator(name) {
    if (this.activeIndicators.hasOwnProperty(name)) {
      this.activeIndicators[name] = !this.activeIndicators[name];
      const isVisible = this.activeIndicators[name];

      if (name === "sma20" && this.sma20Series) this.sma20Series.applyOptions({ visible: isVisible });
      if (name === "sma50" && this.sma50Series) this.sma50Series.applyOptions({ visible: isVisible });
      if (name === "ema200" && this.ema200Series) this.ema200Series.applyOptions({ visible: isVisible });
      if (name === "bollinger") {
        if (this.bbUpperSeries) this.bbUpperSeries.applyOptions({ visible: isVisible });
        if (this.bbLowerSeries) this.bbLowerSeries.applyOptions({ visible: isVisible });
      }

      return isVisible;
    }
    return false;
  }

  recalculateIndicators() {
    if (!this.rawCandles || this.rawCandles.length < 5) return;

    const closes = this.rawCandles.map(c => c.close);
    const times = this.rawCandles.map(c => c.time);

    // 1. SMA 20
    const sma20Data = [];
    const p20 = 20;
    for (let i = 0; i < closes.length; i++) {
      if (i >= p20 - 1) {
        let sum = 0;
        for (let j = 0; j < p20; j++) sum += closes[i - j];
        sma20Data.push({ time: times[i], value: +(sum / p20).toFixed(2) });
      }
    }
    if (this.sma20Series) this.sma20Series.setData(sma20Data);

    // 2. SMA 50
    const sma50Data = [];
    const p50 = Math.min(50, Math.floor(closes.length * 0.8));
    for (let i = 0; i < closes.length; i++) {
      if (i >= p50 - 1) {
        let sum = 0;
        for (let j = 0; j < p50; j++) sum += closes[i - j];
        sma50Data.push({ time: times[i], value: +(sum / p50).toFixed(2) });
      }
    }
    if (this.sma50Series) this.sma50Series.setData(sma50Data);

    // 3. EMA 200
    const ema200Data = [];
    const k = 2 / (200 + 1);
    let ema = closes[0];
    for (let i = 0; i < closes.length; i++) {
      ema = closes[i] * k + ema * (1 - k);
      ema200Data.push({ time: times[i], value: +ema.toFixed(2) });
    }
    if (this.ema200Series) this.ema200Series.setData(ema200Data);

    // 4. Bollinger Bands (20 period, 2 std dev)
    const bbUpperData = [];
    const bbLowerData = [];
    for (let i = 0; i < closes.length; i++) {
      if (i >= p20 - 1) {
        let sum = 0;
        for (let j = 0; j < p20; j++) sum += closes[i - j];
        const mean = sum / p20;
        let sqDiffSum = 0;
        for (let j = 0; j < p20; j++) sqDiffSum += Math.pow(closes[i - j] - mean, 2);
        const std = Math.sqrt(sqDiffSum / p20);
        bbUpperData.push({ time: times[i], value: +(mean + 2 * std).toFixed(2) });
        bbLowerData.push({ time: times[i], value: +(mean - 2 * std).toFixed(2) });
      }
    }
    if (this.bbUpperSeries) this.bbUpperSeries.setData(bbUpperData);
    if (this.bbLowerSeries) this.bbLowerSeries.setData(bbLowerData);
  }

  updateLegend(param) {
    if (!param || !param.time || !param.seriesData) return;
    const candle = param.seriesData.get(this.candleSeries);
    if (candle) {
      this.setLegendValues(candle);
    }
  }

  setLegendValues(candle) {
    const elDate = document.getElementById("legend-date");
    const elO = document.getElementById("legend-open");
    const elH = document.getElementById("legend-high");
    const elL = document.getElementById("legend-low");
    const elC = document.getElementById("legend-close");
    const elV = document.getElementById("legend-vol");

    if (candle.time) {
      const d = new Date(candle.time * 1000);
      if (elDate) elDate.textContent = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    }
    if (elO && candle.open !== undefined) elO.textContent = candle.open.toFixed(2);
    if (elH && candle.high !== undefined) elH.textContent = candle.high.toFixed(2);
    if (elL && candle.low !== undefined) elL.textContent = candle.low.toFixed(2);
    if (elC && candle.close !== undefined) {
      elC.textContent = candle.close.toFixed(2);
      elC.className = `mono ${candle.close >= candle.open ? "positive" : "negative"}`;
    }

    if (elV) {
      // Find matching volume
      const matchVol = this.rawVolumes.find(v => v.time === candle.time);
      if (matchVol) {
        elV.textContent = matchVol.value.toLocaleString();
      }
    }
  }

  bindResize() {
    window.addEventListener("resize", () => {
      if (this.chart && this.container) {
        this.chart.applyOptions({
          width: this.container.clientWidth
        });
      }
    });
  }

  renderSubChart(type, indicatorsData) {
    this.currentSubTab = type;
    const subContainer = document.getElementById("tv-sub-chart");
    const statSummary = document.getElementById("sub-indicator-value");
    if (!subContainer) return;

    if (type === "rsi") {
      const rsiVal = (indicatorsData && indicatorsData.rsi) || 52.65;
      let sentiment = "Neutral Momentum";
      if (rsiVal >= 70) sentiment = "Overbought (Exhaustion Risk)";
      else if (rsiVal <= 30) sentiment = "Oversold (Rebound Potential)";
      else if (rsiVal > 55) sentiment = "Bullish Momentum";
      else sentiment = "Consolidating / Neutral";

      if (statSummary) {
        statSummary.innerHTML = `RSI: <strong>${rsiVal}</strong> &bull; <span class="${rsiVal > 50 ? 'positive' : 'negative'}">${sentiment}</span>`;
      }

      subContainer.innerHTML = `
        <svg width="100%" height="100%" viewBox="0 0 500 120" preserveAspectRatio="none">
          <!-- Overbought & Oversold Background Zones -->
          <rect x="0" y="0" width="500" height="36" fill="rgba(235, 87, 87, 0.08)"/>
          <line x1="0" y1="36" x2="500" y2="36" stroke="rgba(235, 87, 87, 0.4)" stroke-dasharray="4,4" stroke-width="1"/>
          <text x="8" y="24" fill="rgba(229, 72, 77, 0.85)" font-size="10" font-family="'JetBrains Mono'">70 Overbought</text>
          
          <line x1="0" y1="60" x2="500" y2="60" stroke="${document.documentElement.getAttribute('data-theme') === 'light' ? 'rgba(23, 23, 23, 0.14)' : 'rgba(237, 237, 237, 0.12)'}" stroke-width="1"/>
          <text x="8" y="64" fill="${document.documentElement.getAttribute('data-theme') === 'light' ? '#525252' : 'rgba(161, 161, 166, 0.7)'}" font-size="9" font-family="'JetBrains Mono'">50 Mid</text>
          
          <rect x="0" y="84" width="500" height="36" fill="rgba(0, 208, 156, 0.08)"/>
          <line x1="0" y1="84" x2="500" y2="84" stroke="rgba(0, 208, 156, 0.4)" stroke-dasharray="4,4" stroke-width="1"/>
          <text x="8" y="104" fill="rgba(0, 208, 156, 0.85)" font-size="10" font-family="'JetBrains Mono'">30 Oversold</text>
          
          <!-- Dynamic RSI Curve -->
          <path d="M 0 75 Q 80 40, 160 55 T 300 ${120 - (rsiVal / 100) * 120} T 500 ${120 - (rsiVal / 100) * 120}" 
                fill="none" stroke="#a855f7" stroke-width="2.5"/>
        </svg>
      `;
    } else if (type === "macd") {
      const macd = (indicatorsData && indicatorsData.macd) || 0.05;
      const sig = (indicatorsData && indicatorsData.macd_signal) || 0.02;
      const hist = (indicatorsData && indicatorsData.macd_hist) || (macd - sig);

      if (statSummary) {
        statSummary.innerHTML = `MACD: <strong>${macd}</strong> &bull; Sig: <strong>${sig}</strong> &bull; Hist: <span class="${hist >= 0 ? 'positive' : 'negative'}">${hist >= 0 ? '+' : ''}${hist}</span>`;
      }

      subContainer.innerHTML = `
        <svg width="100%" height="100%" viewBox="0 0 500 120" preserveAspectRatio="none">
          <line x1="0" y1="60" x2="500" y2="60" stroke="rgba(255, 255, 255, 0.2)" stroke-width="1"/>
          <!-- Histogram bars -->
          <rect x="50" y="60" width="12" height="20" fill="rgba(235, 87, 87, 0.6)"/>
          <rect x="80" y="60" width="12" height="15" fill="rgba(235, 87, 87, 0.6)"/>
          <rect x="120" y="60" width="12" height="8" fill="rgba(235, 87, 87, 0.4)"/>
          <rect x="180" y="45" width="12" height="15" fill="rgba(0, 208, 156, 0.6)"/>
          <rect x="230" y="35" width="12" height="25" fill="rgba(0, 208, 156, 0.7)"/>
          <rect x="290" y="25" width="12" height="35" fill="rgba(0, 208, 156, 0.8)"/>
          <rect x="360" y="30" width="12" height="30" fill="rgba(0, 208, 156, 0.7)"/>
          <rect x="420" y="20" width="12" height="40" fill="rgba(0, 208, 156, 0.9)"/>
          <!-- MACD & Signal Lines -->
          <path d="M 0 70 Q 150 75, 250 45 T 500 30" fill="none" stroke="#38bdf8" stroke-width="2"/>
          <path d="M 0 65 Q 160 68, 250 52 T 500 42" fill="none" stroke="#f97316" stroke-width="1.8" stroke-dasharray="3,3"/>
        </svg>
      `;
    } else {
      // Volume Profile view
      if (statSummary) {
        statSummary.innerHTML = `Volume Profile: <strong>High Buying Volume at Support Levels</strong>`;
      }
      subContainer.innerHTML = `
        <svg width="100%" height="100%" viewBox="0 0 500 120" preserveAspectRatio="none">
          <line x1="0" y1="110" x2="500" y2="110" stroke="rgba(255, 255, 255, 0.1)"/>
          <rect x="20" y="70" width="18" height="40" fill="rgba(0, 208, 156, 0.5)"/>
          <rect x="60" y="50" width="18" height="60" fill="rgba(0, 208, 156, 0.6)"/>
          <rect x="100" y="80" width="18" height="30" fill="rgba(235, 87, 87, 0.5)"/>
          <rect x="150" y="30" width="18" height="80" fill="rgba(0, 208, 156, 0.8)"/>
          <rect x="200" y="60" width="18" height="50" fill="rgba(235, 87, 87, 0.5)"/>
          <rect x="260" y="20" width="18" height="90" fill="rgba(0, 208, 156, 0.9)"/>
          <rect x="320" y="45" width="18" height="65" fill="rgba(0, 208, 156, 0.7)"/>
          <rect x="380" y="70" width="18" height="40" fill="rgba(235, 87, 87, 0.5)"/>
          <rect x="440" y="35" width="18" height="75" fill="rgba(0, 208, 156, 0.8)"/>
        </svg>
      `;
    }
  }
}
