/**
 * Groww Trader Pro - Application Coordinator
 * Handles search, data fetching, JEV decision engine updates, order book simulations,
 * and user interactions.
 */

document.addEventListener("DOMContentLoaded", () => {
  // Application State
  const state = {
    currentSymbol: "RELIANCE.NS",
    currentMarket: "ALL",
    currentView: "home", // 'home' | 'detail'
    currentTimeframe: "1M",
    chartType: "candles",
    stockData: null,
    indicatorsData: null,
    jevDecision: null,
    chartController: null,
    searchDebounceTimer: null
  };

  // Initialize Chart Controller
  state.chartController = new TraderChartController("tv-main-chart");

  // Clear any browser-restored or autofilled value in the search bar
  const initialSearchInput = document.getElementById("company-search-input");
  if (initialSearchInput && initialSearchInput.value) {
    initialSearchInput.value = "";
  }

  // DOM Elements Cache
  const els = {
    searchInput: document.getElementById("company-search-input"),
    searchDropdown: document.getElementById("search-dropdown"),
    searchDropdownList: document.getElementById("search-dropdown-list"),
    searchClearBtn: document.getElementById("search-clear-btn"),
    searchBoxWrapper: document.getElementById("search-box-wrapper"),
    
    // Hero Stock Info
    companyName: document.getElementById("stock-company-name"),
    symbolBadge: document.getElementById("stock-symbol-badge"),
    exchangeBadge: document.getElementById("stock-exchange-badge"),
    sectorBadge: document.getElementById("stock-sector-badge"),
    currentPrice: document.getElementById("stock-current-price"),
    currencyTag: document.getElementById("stock-currency"),
    priceChange: document.getElementById("stock-price-change"),
    percentChange: document.getElementById("stock-percent-change"),
    lastUpdated: document.getElementById("stock-last-updated"),

    // Range Sliders
    dayRangeFill: document.getElementById("day-range-fill"),
    dayRangeMarker: document.getElementById("day-range-marker"),
    dayLowVal: document.getElementById("day-low-val"),
    dayHighVal: document.getElementById("day-high-val"),
    dayCurrentVal: document.getElementById("day-current-val"),

    yearRangeFill: document.getElementById("year-range-fill"),
    yearRangeMarker: document.getElementById("year-range-marker"),
    yearLowVal: document.getElementById("year-low-val"),
    yearHighVal: document.getElementById("year-high-val"),
    yearCurrentVal: document.getElementById("year-current-val"),

    // Hero Stats
    statHeroVolume: document.getElementById("stat-hero-volume"),
    statHeroPrevClose: document.getElementById("stat-hero-prev-close"),
    statHeroMktcap: document.getElementById("stat-hero-mktcap"),

    // JEV Decision Station
    jevCard: document.getElementById("jev-decision-card"),
    jevActionBadge: document.getElementById("jev-action-badge"),
    jevRecText: document.getElementById("jev-rec-text"),
    jevRecIcon: document.getElementById("jev-rec-icon"),
    gaugeNeedle: document.getElementById("gauge-needle"),
    gaugeScoreDisplay: document.getElementById("gauge-score-display"),
    jevConfidenceVal: document.getElementById("jev-confidence-val"),
    jevConfidenceFill: document.getElementById("jev-confidence-fill"),
    jevEntryZone: document.getElementById("jev-entry-zone"),
    jevTarget1: document.getElementById("jev-target-1"),
    jevTarget1Pct: document.getElementById("jev-target-1-pct"),
    jevTarget2: document.getElementById("jev-target-2"),
    jevTarget2Pct: document.getElementById("jev-target-2-pct"),
    jevStopLoss: document.getElementById("jev-stop-loss"),
    jevStopLossPct: document.getElementById("jev-stop-loss-pct"),
    jevRrRatio: document.getElementById("jev-rr-ratio"),
    jevTimeHorizon: document.getElementById("jev-time-horizon"),
    jevRationaleText: document.getElementById("jev-rationale-text"),
    jevEngineModeText: document.getElementById("jev-engine-mode-text"),
    jevStatusDot: document.getElementById("jev-status-dot"),
    btnRefreshJev: document.getElementById("btn-refresh-jev"),

    // Quantitative Signals Breakdown
    matrixRsiStatus: document.getElementById("matrix-rsi-status"),
    matrixTrendStatus: document.getElementById("matrix-trend-status"),
    matrixMacdStatus: document.getElementById("matrix-macd-status"),
    matrixBbStatus: document.getElementById("matrix-bb-status"),

    // Pivots
    pivotR3: document.getElementById("pivot-r3"),
    pivotR2: document.getElementById("pivot-r2"),
    pivotR1: document.getElementById("pivot-r1"),
    pivotCentral: document.getElementById("pivot-central"),
    pivotS1: document.getElementById("pivot-s1"),
    pivotS2: document.getElementById("pivot-s2"),
    pivotS3: document.getElementById("pivot-s3"),

    // Fundamentals
    fundMktcap: document.getElementById("fund-mktcap"),
    fundPe: document.getElementById("fund-pe"),
    fundFpe: document.getElementById("fund-fpe"),
    fundPb: document.getElementById("fund-pb"),
    fundEps: document.getElementById("fund-eps"),
    fundDiv: document.getElementById("fund-div"),
    fundBeta: document.getElementById("fund-beta"),
    fundAvgvol: document.getElementById("fund-avgvol"),
    companyAboutText: document.getElementById("company-about-text"),
    metaIndustry: document.getElementById("meta-industry"),
    metaExchange: document.getElementById("meta-exchange"),
    metaWebsite: document.getElementById("meta-website"),

    // JEV Config Modal
    jevModal: document.getElementById("jev-config-modal"),
    btnOpenJevModal: document.getElementById("btn-open-jev-modal"),
    btnPlugApi: document.getElementById("btn-plug-api"),
    modalCloseBtn: document.getElementById("modal-close-btn"),
    btnModalCancel: document.getElementById("btn-modal-cancel"),
    btnModalSave: document.getElementById("btn-modal-save"),
    inputJevUrl: document.getElementById("input-jev-url"),
    inputJevKey: document.getElementById("input-jev-key"),
    btnModeMock: document.getElementById("btn-mode-mock"),
    btnModeReal: document.getElementById("btn-mode-real"),
    apiFeedbackMsg: document.getElementById("api-feedback-msg"),
    headerApiModeTag: document.getElementById("header-api-mode-tag"),

    // Controls
    btnChartCandles: document.getElementById("btn-chart-candles"),
    btnChartLine: document.getElementById("btn-chart-line"),
    timeframeSelector: document.getElementById("timeframe-selector"),
    themeToggleBtn: document.getElementById("theme-toggle-btn")
  };

  // ==============================================================================
  // HOME TIPS VIEW VS STOCK DETAIL VIEW
  // ==============================================================================
  const homeTipsView = document.getElementById("home-tips-view");
  const stockDetailView = document.getElementById("stock-detail-view");
  const moversGrid = document.getElementById("movers-grid");
  const rowsNse = document.getElementById("rows-nse");
  const rowsIpo = document.getElementById("rows-ipo");
  const rowsBse = document.getElementById("rows-bse");
  const rowsGlobal = document.getElementById("rows-global");
  const boxNse = document.getElementById("box-nse");
  const boxIpo = document.getElementById("box-ipo");
  const boxBse = document.getElementById("box-bse");
  const boxGlobal = document.getElementById("box-global");
  const ipoCountBadge = document.getElementById("ipo-count-badge");
  const btnBackToTips = document.getElementById("btn-back-to-tips");
  let cachedTips = [];
  let cachedNse = [];
  let cachedBse = [];
  let cachedGlobal = [];
  let cachedIpos = [];
  let lastTipsMarket = "";
  let activeCategory = "ALL";
  let activeMoverFilter = "GAINERS";

  function showHomeView(options = {}) {
    const pushHistory = options.pushHistory !== false;
    state.currentView = "home";
    if (homeTipsView) homeTipsView.style.display = "flex";
    if (stockDetailView) stockDetailView.style.display = "none";
    document.querySelectorAll(".tape-item").forEach(i => i.classList.remove("active"));
    if (pushHistory && window.location.search) {
      history.pushState({ view: "home" }, "", "/");
    }
    if (cachedTips.length > 0 && lastTipsMarket === state.currentMarket) {
      renderMoversGrid();
      filterAndRenderTips();
      loadMarketTips(state.currentMarket, true);
    } else {
      loadMarketTips(state.currentMarket, false);
    }
    loadMarketNews("");
  }

  function showDetailView() {
    state.currentView = "detail";
    if (homeTipsView) homeTipsView.style.display = "none";
    if (stockDetailView) stockDetailView.style.display = "block";
    if (state.chartController && state.chartController.chart && state.chartController.container) {
      state.chartController.chart.applyOptions({
        width: state.chartController.container.clientWidth
      });
    }
  }

  function getMonogram(sym) {
    const clean = String(sym || "").replace(/^\^/, "").replace(/\.(NS|BO|L|T|DE)$/i, "");
    return clean.slice(0, 4);
  }

  function renderMoversGrid() {
    if (!moversGrid) return;
    const pool = [...cachedTips, ...cachedIpos];
    if (pool.length === 0) {
      moversGrid.innerHTML = `<div class="tips-loading-state">Loading top movers...</div>`;
      return;
    }

    let items = pool;
    if (activeMoverFilter === "GAINERS") {
      items = [...pool].sort((a, b) => b.change_percent - a.change_percent);
    } else if (activeMoverFilter === "LOSERS") {
      items = [...pool].sort((a, b) => a.change_percent - b.change_percent);
    }

    moversGrid.innerHTML = items.slice(0, 4).map(t => {
      const isPos = t.change >= 0;
      const sign = isPos ? "+" : "";
      const curr = t.currency_symbol || "$";
      return `
        <article class="mover-card" data-symbol="${escapeHtml(t.symbol)}">
          <div class="stock-logo-badge">${escapeHtml(getMonogram(t.symbol))}</div>
          <div>
            <div class="mover-card-name">${escapeHtml(t.name)}</div>
          </div>
          <div>
            <div class="mover-card-price">${escapeHtml(curr)}${Number(t.current_price).toFixed(2)}</div>
            <div class="mover-card-chg ${isPos ? "positive" : "negative"}">${sign}${Number(t.change).toFixed(2)} (${sign}${Number(t.change_percent).toFixed(2)}%)</div>
          </div>
        </article>
      `;
    }).join("");

    moversGrid.querySelectorAll(".mover-card").forEach(card => {
      card.addEventListener("click", () => {
        const sym = card.getAttribute("data-symbol");
        if (sym) loadStock(sym);
      });
    });
  }

  function applyCategoryFilter(list) {
    return list.filter(t => {
      if (activeCategory === "ALL" || activeCategory === "NSE" || activeCategory === "BSE" || activeCategory === "GLOBAL" || activeCategory === "IPO") return true;
      if (activeCategory === "BUY") return String(t.decision || "").toUpperCase().includes("BUY");
      if (activeCategory === "INTRADAY") return true;
      if (activeCategory === "BANKING") return /bank|financ/i.test(t.sector || "");
      if (activeCategory === "TECH") return /tech|semi|soft|it|commun/i.test(t.sector || "");
      if (activeCategory === "ENERGY") return /energy|auto|consum/i.test(t.sector || "");
      return true;
    });
  }

  function renderBoxRows(container, list) {
    if (!container) return;
    let items = applyCategoryFilter(list);
    if (activeCategory === "INTRADAY") {
      items = [...items].sort((a, b) => Math.abs(b.change_percent) - Math.abs(a.change_percent));
    }

    if (items.length === 0) {
      container.innerHTML = `<div class="tips-loading-state">No matching shares in this bracket.</div>`;
      return;
    }

    container.innerHTML = items.map(t => {
      const isPos = t.change >= 0;
      const sign = isPos ? "+" : "";
      const dec = t.decision || "HOLD";
      const sigClass = dec.includes("BUY") ? "bullish" : (dec.includes("SELL") ? "bearish" : "neutral");
      const curr = t.currency_symbol || "$";
      const profitSign = (t.profit_pct || 0) >= 0 ? "+" : "";
      return `
        <div class="stock-list-row" data-symbol="${escapeHtml(t.symbol)}">
          <div class="stock-row-left">
            <div class="stock-logo-badge">${escapeHtml(getMonogram(t.symbol))}</div>
            <div class="stock-row-info">
              <div class="stock-row-name">${escapeHtml(t.name)}</div>
              <div class="stock-row-meta">
                <span class="stock-row-sym">${escapeHtml(t.symbol)}</span>
                <span>&bull; ${escapeHtml(t.exchange)}</span>
                <span class="stock-row-signal ${sigClass}">${escapeHtml(dec)}</span>
              </div>
              <div class="stock-row-news">${escapeHtml(t.news_tip || "Active market momentum")}</div>
            </div>
          </div>
          <div class="stock-row-profit" data-hinglish="Estimated profit booking target aur nuksan rokne ka Stop Loss (SL) level">
            <div class="profit-target-val">Target ${escapeHtml(curr)}${Number(t.target_1).toFixed(2)} (${profitSign}${Number(t.profit_pct || 0).toFixed(1)}%)</div>
            <div class="profit-sl-sub">SL ${escapeHtml(curr)}${Number(t.stop_loss).toFixed(2)}</div>
          </div>
          <div class="stock-row-right">
            <div class="stock-row-price">${escapeHtml(curr)}${Number(t.current_price).toFixed(2)}</div>
            <div class="stock-row-chg ${isPos ? "positive" : "negative"}">${sign}${Number(t.change).toFixed(2)} (${sign}${Number(t.change_percent).toFixed(2)}%)</div>
          </div>
        </div>
      `;
    }).join("");

    container.querySelectorAll(".stock-list-row").forEach(row => {
      row.addEventListener("click", () => {
        const sym = row.getAttribute("data-symbol");
        if (sym) loadStock(sym);
      });
    });
  }

  function filterAndRenderTips() {
    if (boxNse) boxNse.style.display = (activeCategory === "BSE" || activeCategory === "GLOBAL" || activeCategory === "IPO") ? "none" : "flex";
    if (boxIpo) boxIpo.style.display = (activeCategory === "BSE" || activeCategory === "GLOBAL") ? "none" : "flex";
    if (boxBse) boxBse.style.display = (activeCategory === "NSE" || activeCategory === "GLOBAL" || activeCategory === "IPO") ? "none" : "flex";
    if (boxGlobal) boxGlobal.style.display = (activeCategory === "NSE" || activeCategory === "BSE" || activeCategory === "IPO") ? "none" : "flex";

    renderBoxRows(rowsNse, cachedNse);
    renderBoxRows(rowsIpo, cachedIpos);
    renderBoxRows(rowsBse, cachedBse);
    renderBoxRows(rowsGlobal, cachedGlobal);
  }

  async function loadMarketTips(market = "ALL", silent = false) {
    if (!silent && rowsNse) {
      rowsNse.innerHTML = `<div class="tips-loading-state">Loading NSE stocks...</div>`;
    }
    try {
      const res = await fetch(`/api/tips?market=${encodeURIComponent(market)}`).then(r => r.json());
      if (res.success) {
        cachedTips = Array.isArray(res.tips) ? res.tips : [];
        cachedNse = Array.isArray(res.nse) ? res.nse : [];
        cachedBse = Array.isArray(res.bse) ? res.bse : [];
        cachedGlobal = Array.isArray(res.global) ? res.global : [];
        cachedIpos = Array.isArray(res.ipos) ? res.ipos : [];
        lastTipsMarket = market;
        if (ipoCountBadge && cachedIpos.length > 0) {
          ipoCountBadge.textContent = String(cachedIpos.length);
        }
        renderMoversGrid();
        filterAndRenderTips();
      }
    } catch (err) {
      console.error("Tips load error:", err);
    }
  }

  document.querySelectorAll(".tool-tile").forEach(tile => {
    tile.addEventListener("click", () => {
      document.querySelectorAll(".tool-tile").forEach(t => t.classList.remove("active"));
      tile.classList.add("active");
      const tool = tile.getAttribute("data-tool") || "ALL";
      activeCategory = tool;
      if (["ALL", "NSE", "BSE", "GLOBAL"].includes(tool) && tool !== state.currentMarket) {
        state.currentMarket = tool;
        refreshTickerTape(tool);
        loadMarketTips(tool, false);
      } else {
        filterAndRenderTips();
      }
    });
  });

  document.querySelectorAll(".mover-pill").forEach(pill => {
    pill.addEventListener("click", () => {
      document.querySelectorAll(".mover-pill").forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      activeMoverFilter = pill.getAttribute("data-mover") || "GAINERS";
      renderMoversGrid();
    });
  });

  if (btnBackToTips) {
    btnBackToTips.addEventListener("click", showHomeView);
  }

  // ==============================================================================
  // DATA FETCHING & RENDERING
  // ==============================================================================

  /**
   * Main function to load all data for a company/symbol
   */
  async function loadStock(symbol, options = {}) {
    if (!symbol) return;
    const pushHistory = options.pushHistory !== false;
    const cleanSym = symbol.trim().toUpperCase();
    state.currentSymbol = cleanSym;
    if (pushHistory) {
      history.pushState({ view: "detail", symbol: cleanSym }, "", `/?symbol=${encodeURIComponent(cleanSym)}`);
    }
    showDetailView();

    // Show chart loading spinner
    const loader = document.getElementById("chart-loader");
    if (loader) loader.style.display = "flex";

    // Update active state in ticker tape
    document.querySelectorAll(".tape-item").forEach(item => {
      if (item.getAttribute("data-symbol") === cleanSym) {
        item.classList.add("active");
      } else {
        item.classList.remove("active");
      }
    });

    try {
      // 1. Fetch Profile & Quote
      const profilePromise = fetch(`/api/stock/${cleanSym}`).then(r => r.json());
      // 2. Fetch History Candles
      const historyPromise = fetch(`/api/stock/${cleanSym}/history?timeframe=${state.currentTimeframe}`).then(r => r.json());
      // 3. Fetch Indicators
      const indicatorsPromise = fetch(`/api/stock/${cleanSym}/indicators`).then(r => r.json());
      // 4. Fetch JEV Model Decision
      const jevPromise = fetch(`/api/stock/${cleanSym}/jev-decision`).then(r => r.json());

      const [profileRes, historyRes, indRes, jevRes] = await Promise.all([
        profilePromise,
        historyPromise,
        indicatorsPromise,
        jevPromise
      ]);

      if (profileRes.success && profileRes.data) {
        state.stockData = profileRes.data;
        renderStockHero(profileRes.data);
        renderFundamentals(profileRes.data);
        renderSimulatedMarketDepth(profileRes.data);
      }

      if (historyRes.success && historyRes.data) {
        state.chartController.loadData(historyRes.data.candles, historyRes.data.volumes, {
          initialBars: INITIAL_VISIBLE_BARS[state.currentTimeframe]
        });
      }

      if (indRes.success && indRes.data) {
        state.indicatorsData = indRes.data;
        renderPivots(indRes.data);
        state.chartController.renderSubChart(state.chartController.currentSubTab, indRes.data);
      }

      if (jevRes.success && jevRes.decision) {
        state.jevDecision = jevRes.decision;
        renderJEVDecision(jevRes.decision, profileRes.data);
      }

      loadMarketNews(cleanSym);
    } catch (err) {
      console.error("Error loading stock data:", err);
    }
  }

  /**
   * Render Hero Section: Company name, price, change, day & 52w range sliders
   */
  function renderStockHero(data) {
    els.companyName.textContent = `${data.symbol} • ${data.name}`;
    els.symbolBadge.textContent = data.symbol;
    els.exchangeBadge.textContent = data.exchange || "NASDAQ";
    els.sectorBadge.textContent = data.sector || "Equities";

    const curr = data.currency_symbol || "$";
    els.currentPrice.textContent = `${curr}${data.current_price.toFixed(2)}`;
    els.currencyTag.textContent = data.currency || "USD";

    const isPositive = data.change >= 0;
    const sign = isPositive ? "+" : "";
    els.priceChange.textContent = `${sign}${curr}${data.change.toFixed(2)}`;
    els.percentChange.textContent = `(${sign}${data.change_percent.toFixed(2)}%)`;

    els.priceChange.className = `price-change ${isPositive ? 'positive' : 'negative'}`;
    els.percentChange.className = `percent-change ${isPositive ? 'positive' : 'negative'}`;
    els.lastUpdated.textContent = data.timestamp ? `Updated ${data.timestamp.split(' ')[1]}` : "Today";

    // Day Range Slider Calculations
    const dayLow = data.day_low || (data.current_price * 0.985);
    const dayHigh = data.day_high || (data.current_price * 1.015);
    const dayRange = Math.max(dayHigh - dayLow, 0.01);
    const dayPercent = Math.min(100, Math.max(0, ((data.current_price - dayLow) / dayRange) * 100));

    els.dayLowVal.textContent = `${curr}${dayLow.toFixed(2)}`;
    els.dayHighVal.textContent = `${curr}${dayHigh.toFixed(2)}`;
    els.dayCurrentVal.textContent = `${curr}${data.current_price.toFixed(2)}`;
    els.dayRangeMarker.style.left = `${dayPercent}%`;
    els.dayRangeFill.style.width = `${dayPercent}%`;

    // 52-Week Range Slider Calculations
    const yearLow = data.year_low || (data.current_price * 0.7);
    const yearHigh = data.year_high || (data.current_price * 1.35);
    const yearRange = Math.max(yearHigh - yearLow, 0.01);
    const yearPercent = Math.min(100, Math.max(0, ((data.current_price - yearLow) / yearRange) * 100));

    els.yearLowVal.textContent = `${curr}${yearLow.toFixed(2)}`;
    els.yearHighVal.textContent = `${curr}${yearHigh.toFixed(2)}`;
    els.yearCurrentVal.textContent = `${curr}${data.current_price.toFixed(2)}`;
    els.yearRangeMarker.style.left = `${yearPercent}%`;
    els.yearRangeFill.style.width = `${yearPercent}%`;

    // Hero Stats
    els.statHeroVolume.textContent = (data.volume || 0).toLocaleString();
    els.statHeroPrevClose.textContent = `${curr}${data.previous_close.toFixed(2)}`;
    els.statHeroMktcap.textContent = formatMarketCap(data.market_cap, curr);
  }

  /**
   * Render JEV Model Trading Decision Station
   */
  function renderJEVDecision(decision, stockData) {
    const curr = (stockData && stockData.currency_symbol) || "$";
    const dec = decision.decision || "BUY";
    const score = decision.gauge_score !== undefined ? decision.gauge_score : 50;

    // 1. Recommendation Badge Styling
    els.jevRecText.textContent = dec;
    let badgeClass = "neutral";
    let cardClass = "";

    if (dec.includes("BUY")) {
      badgeClass = "bullish";
      cardClass = "bullish";
    } else if (dec.includes("SELL")) {
      badgeClass = "bearish";
      cardClass = "bearish";
    }

    els.jevActionBadge.className = `rec-badge ${badgeClass}`;
    els.jevCard.className = `card jev-card ${cardClass}`;

    // 2. Speedometer Gauge Rotation (-100 => -90deg, 0 => 0deg, +100 => +90deg)
    const angle = (score / 100.0) * 85.0; // clamp angle between -85 and +85 deg
    els.gaugeNeedle.style.transform = `translateX(-50%) rotate(${angle}deg)`;
    const sign = score > 0 ? "+" : "";
    els.gaugeScoreDisplay.textContent = `${sign}${score} / 100`;
    els.gaugeScoreDisplay.style.color = score > 15 ? "var(--groww-green)" : (score < -15 ? "var(--trader-red)" : "var(--trader-amber)");

    // 3. Confidence Bar
    const conf = decision.confidence || 75.0;
    els.jevConfidenceVal.textContent = `${conf.toFixed(1)}%`;
    els.jevConfidenceFill.style.width = `${conf}%`;

    // 4. Execution Levels
    if (decision.entry_zone) {
      els.jevEntryZone.textContent = `${curr}${decision.entry_zone[0].toFixed(2)} - ${curr}${decision.entry_zone[1].toFixed(2)}`;
    }
    els.jevTarget1.textContent = `${curr}${decision.target_1.toFixed(2)}`;
    els.jevTarget2.textContent = `${curr}${decision.target_2.toFixed(2)}`;
    els.jevStopLoss.textContent = `${curr}${decision.stop_loss.toFixed(2)}`;

    const t1Chg = decision.target_1_change_pct;
    const slChg = decision.stop_loss_pct;
    els.jevTarget1Pct.textContent = `${t1Chg >= 0 ? '+' : ''}${t1Chg}% Upside`;
    els.jevTarget2Pct.textContent = `Extended Target`;
    els.jevStopLossPct.textContent = `${slChg}% Risk Level`;

    els.jevRrRatio.textContent = decision.risk_reward_ratio || "1 : 2.5";
    els.jevTimeHorizon.textContent = decision.time_horizon || "Swing";

    // 5. Signals Breakdown
    if (decision.signals) {
      const sig = decision.signals;
      if (sig.rsi) {
        els.matrixRsiStatus.textContent = `${sig.rsi.interpretation} (${sig.rsi.value})`;
        els.matrixRsiStatus.className = `matrix-status ${sig.rsi.sentiment === 'bullish' ? 'positive' : (sig.rsi.sentiment === 'bearish' ? 'negative' : 'neutral')}`;
      }
      if (sig.trend) {
        els.matrixTrendStatus.textContent = `${sig.trend.price_vs_sma20} 20 SMA (20: ${curr}${sig.trend.sma_20})`;
        els.matrixTrendStatus.className = `matrix-status ${sig.trend.sentiment === 'bullish' ? 'positive' : 'negative'}`;
      }
      if (sig.macd) {
        els.matrixMacdStatus.textContent = `${sig.macd.interpretation}`;
        els.matrixMacdStatus.className = `matrix-status ${sig.macd.sentiment === 'bullish' ? 'positive' : 'negative'}`;
      }
      if (sig.volatility) {
        els.matrixBbStatus.textContent = `${sig.volatility.interpretation}`;
      }
    }

    // 6. Rationale
    els.jevRationaleText.textContent = decision.rationale || "Calculated using TradeTracker quantitative signals.";

    // Mode Tag
    if (els.jevEngineModeText) {
      els.jevEngineModeText.textContent = "Quantitative Signal Engine";
    }
  }

  /**
   * Render Pivot Points Table
   */
  function renderPivots(pivots) {
    const curr = (state.stockData && state.stockData.currency_symbol) || "$";
    if (els.pivotR3) els.pivotR3.textContent = `${curr}${pivots.resistance_3.toFixed(2)}`;
    if (els.pivotR2) els.pivotR2.textContent = `${curr}${pivots.resistance_2.toFixed(2)}`;
    if (els.pivotR1) els.pivotR1.textContent = `${curr}${pivots.resistance_1.toFixed(2)}`;
    if (els.pivotCentral) els.pivotCentral.textContent = `${curr}${pivots.pivot.toFixed(2)}`;
    if (els.pivotS1) els.pivotS1.textContent = `${curr}${pivots.support_1.toFixed(2)}`;
    if (els.pivotS2) els.pivotS2.textContent = `${curr}${pivots.support_2.toFixed(2)}`;
    if (els.pivotS3) els.pivotS3.textContent = `${curr}${pivots.support_3.toFixed(2)}`;
  }

  /**
   * Render Company Fundamentals & Profile
   */
  function renderFundamentals(data) {
    const curr = data.currency_symbol || "$";
    els.fundMktcap.textContent = formatMarketCap(data.market_cap, curr);
    els.fundPe.textContent = data.pe_ratio !== "N/A" ? data.pe_ratio : "--";
    els.fundFpe.textContent = data.forward_pe !== "N/A" ? data.forward_pe : "--";
    els.fundPb.textContent = data.pb_ratio !== "N/A" ? data.pb_ratio : "--";
    els.fundEps.textContent = data.eps !== "N/A" ? `${curr}${data.eps}` : "--";
    els.fundDiv.textContent = `${data.dividend_yield}%`;
    els.fundBeta.textContent = data.beta || "1.00";
    els.fundAvgvol.textContent = (data.avg_volume || 0).toLocaleString();

    els.companyAboutText.textContent = data.description || "Leading listed enterprise with strong presence across its core market segments.";
    els.metaIndustry.textContent = data.industry || "General Markets";
    els.metaExchange.textContent = data.exchange || "NASDAQ";
    if (data.website) {
      els.metaWebsite.textContent = data.website.replace("https://", "").replace("http://", "");
      els.metaWebsite.href = data.website;
    } else {
      els.metaWebsite.textContent = "--";
    }
  }

  /**
   * Render simulated Market Depth (Level 2 Bids and Asks matching live stock price)
   */
  function renderSimulatedMarketDepth(data) {
    const p = data.current_price;
    const curr = data.currency_symbol || "$";
    const bidsContainer = document.getElementById("bids-rows");
    const asksContainer = document.getElementById("asks-rows");
    if (!bidsContainer || !asksContainer) return;

    let bidsHtml = "";
    let asksHtml = "";
    let totalBids = 0;
    let totalAsks = 0;

    for (let i = 1; i <= 4; i++) {
      const bidP = (p - (i * 0.01)).toFixed(2);
      const askP = (p + (i * 0.01)).toFixed(2);
      const bQty = Math.floor(1000 + Math.random() * 3000);
      const aQty = Math.floor(1000 + Math.random() * 3000);
      totalBids += bQty;
      totalAsks += aQty;

      bidsHtml += `
        <div class="depth-row">
          <span class="qty mono">${bQty.toLocaleString()}</span>
          <span class="prc mono positive">${curr}${bidP}</span>
          <div class="depth-bar-fill green-fill" style="width:${Math.min(100, (bQty / 4000) * 100)}%"></div>
        </div>
      `;

      asksHtml += `
        <div class="depth-row">
          <span class="prc mono negative">${curr}${askP}</span>
          <span class="qty mono">${aQty.toLocaleString()}</span>
          <div class="depth-bar-fill red-fill" style="width:${Math.min(100, (aQty / 4000) * 100)}%"></div>
        </div>
      `;
    }

    bidsContainer.innerHTML = bidsHtml;
    asksContainer.innerHTML = asksHtml;
    document.getElementById("bids-total").textContent = totalBids.toLocaleString();
    document.getElementById("asks-total").textContent = totalAsks.toLocaleString();
  }

  // ==============================================================================
  // SEARCH & AUTOCOMPLETE
  // ==============================================================================

  els.searchInput.addEventListener("input", e => {
    const q = e.target.value.trim();
    if (q.length > 0) {
      els.searchClearBtn.style.display = "block";
    } else {
      els.searchClearBtn.style.display = "none";
    }

    clearTimeout(state.searchDebounceTimer);
    state.searchDebounceTimer = setTimeout(() => {
      fetchSearchResults(q);
    }, 180);
  });

  els.searchInput.addEventListener("focus", () => {
    fetchSearchResults(els.searchInput.value.trim());
  });

  els.searchClearBtn.addEventListener("click", () => {
    els.searchInput.value = "";
    els.searchClearBtn.style.display = "none";
    els.searchDropdown.style.display = "none";
    els.searchInput.focus();
  });

  // Close search dropdown on click outside
  document.addEventListener("click", e => {
    if (!els.searchBoxWrapper.contains(e.target) && !els.searchDropdown.contains(e.target)) {
      els.searchDropdown.style.display = "none";
    }
  });

  async function fetchSearchResults(query) {
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&market=${encodeURIComponent(state.currentMarket)}`);
      const data = await res.json();
      if (data.success && data.results && data.results.length > 0) {
        renderSearchDropdown(data.results);
        els.searchDropdown.style.display = "block";
      } else {
        els.searchDropdown.style.display = "none";
      }
    } catch (err) {
      console.error("Search error:", err);
    }
  }

  function renderSearchDropdown(items) {
    els.searchDropdownList.innerHTML = "";
    items.forEach(item => {
      const row = document.createElement("div");
      row.className = "search-item";
      row.innerHTML = `
        <div class="search-item-left">
          <span class="search-item-sym">${escapeHtml(item.symbol)}</span>
          <div class="search-item-info">
            <span class="search-item-name">${escapeHtml(item.name)}</span>
            <span class="search-item-sector">${escapeHtml(item.sector || "")}</span>
          </div>
        </div>
        <span class="search-item-badge">${escapeHtml(item.exchange || "EQUITY")}</span>
      `;
      row.addEventListener("click", () => {
        els.searchInput.value = item.name;
        els.searchDropdown.style.display = "none";
        loadStock(item.symbol);
      });
      els.searchDropdownList.appendChild(row);
    });
  }

  // Keyboard navigation for search
  els.searchInput.addEventListener("keydown", e => {
    if (e.key === "Enter") {
      const firstItem = els.searchDropdownList.querySelector(".search-item");
      if (firstItem) {
        firstItem.click();
      } else if (els.searchInput.value.trim()) {
        loadStock(els.searchInput.value.trim());
        els.searchDropdown.style.display = "none";
      }
    } else if (e.key === "Escape") {
      els.searchDropdown.style.display = "none";
    }
  });

  // Global shortcut (⌘K or / to focus search)
  document.addEventListener("keydown", e => {
    if ((e.metaKey || e.ctrlKey) && e.key === "k") {
      e.preventDefault();
      els.searchInput.focus();
      els.searchInput.select();
    } else if (e.key === "/" && document.activeElement !== els.searchInput) {
      e.preventDefault();
      els.searchInput.focus();
    }
  });

  // ==============================================================================
  // TIMEFRAMES & CHART CONTROLS
  // ==============================================================================

  // Timeframe Buttons
  const TIMEFRAME_ORDER = ["1m", "5m", "1H", "1D", "5D", "1M", "6M", "1Y", "5Y", "ALL"];
  const INITIAL_VISIBLE_BARS = {
    "1m": 45,
    "5m": 48,
    "1H": 48,
    "1D": 36,
    "5D": 60,
    "1M": 24,
    "6M": 128,
    "1Y": 252
  };

  function setActiveTimeframeButton(tf) {
    els.timeframeSelector.querySelectorAll(".tf-btn").forEach(b => {
      b.classList.toggle("active", b.getAttribute("data-tf") === tf);
    });
  }

  // Smoothly expand history only when user zooms/scrolls far past the oldest loaded candle
  state.chartController.onZoomOutPastStart = async () => {
    const idx = TIMEFRAME_ORDER.indexOf(state.currentTimeframe);
    if (idx === -1 || idx >= TIMEFRAME_ORDER.length - 1) return;

    const nextTf = TIMEFRAME_ORDER[idx + 1];
    state.chartController.isExpanding = true;
    state.currentTimeframe = nextTf;
    setActiveTimeframeButton(nextTf);

    try {
      const res = await fetch(`/api/stock/${state.currentSymbol}/history?timeframe=${encodeURIComponent(nextTf)}`).then(r => r.json());
      if (res.success && res.data && res.data.candles && res.data.candles.length > 0) {
        state.chartController.loadData(res.data.candles, res.data.volumes, { preserveVisibleRange: true });
      }
    } catch (err) {
      console.error("Error expanding chart timeframe:", err);
    } finally {
      state.chartController.isExpanding = false;
    }
  };

  els.timeframeSelector.querySelectorAll(".tf-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.currentTimeframe = btn.getAttribute("data-tf");
      setActiveTimeframeButton(state.currentTimeframe);
      
      // Fetch new candles
      const loader = document.getElementById("chart-loader");
      if (loader) loader.style.display = "flex";
      fetch(`/api/stock/${state.currentSymbol}/history?timeframe=${encodeURIComponent(state.currentTimeframe)}`)
        .then(r => r.json())
        .then(res => {
          if (res.success && res.data) {
            state.chartController.loadData(res.data.candles, res.data.volumes, {
              initialBars: INITIAL_VISIBLE_BARS[state.currentTimeframe]
            });
          }
        });
    });
  });

  // Chart Type (Candles vs Line)
  els.btnChartCandles.addEventListener("click", () => {
    els.btnChartCandles.classList.add("active");
    els.btnChartLine.classList.remove("active");
    state.chartController.setChartType("candles");
  });

  els.btnChartLine.addEventListener("click", () => {
    els.btnChartLine.classList.add("active");
    els.btnChartCandles.classList.remove("active");
    state.chartController.setChartType("line");
  });

  // Indicator Toggles
  document.getElementById("toggle-sma20").addEventListener("click", e => {
    const btn = e.currentTarget;
    btn.classList.toggle("active");
    state.chartController.toggleIndicator("sma20");
  });

  document.getElementById("toggle-sma50").addEventListener("click", e => {
    const btn = e.currentTarget;
    btn.classList.toggle("active");
    state.chartController.toggleIndicator("sma50");
  });

  document.getElementById("toggle-ema200").addEventListener("click", e => {
    const btn = e.currentTarget;
    btn.classList.toggle("active");
    state.chartController.toggleIndicator("ema200");
  });

  document.getElementById("toggle-bollinger").addEventListener("click", e => {
    const btn = e.currentTarget;
    btn.classList.toggle("active");
    state.chartController.toggleIndicator("bollinger");
  });

  // Sub-Indicator Tabs (RSI, MACD, Volume Profile)
  const subTabs = [
    { id: "subtab-rsi", type: "rsi" },
    { id: "subtab-macd", type: "macd" },
    { id: "subtab-volume", type: "volume" }
  ];

  subTabs.forEach(tab => {
    const tabEl = document.getElementById(tab.id);
    if (tabEl) {
      tabEl.addEventListener("click", () => {
        document.querySelectorAll(".sub-tab").forEach(t => t.classList.remove("active"));
        tabEl.classList.add("active");
        state.chartController.renderSubChart(tab.type, state.indicatorsData);
      });
    }
  });

  // Market Tabs (All / NSE / BSE / World) & Ticker Tape
  const tapeTrack = document.getElementById("tape-track");

  function bindTapeClicks() {
    if (!tapeTrack) return;
    tapeTrack.querySelectorAll(".tape-item").forEach(item => {
      item.addEventListener("click", () => {
        const sym = item.getAttribute("data-symbol");
        if (sym) loadStock(sym);
      });
    });
  }

  async function refreshTickerTape(market = "ALL") {
    if (!tapeTrack) return;
    try {
      const res = await fetch(`/api/market/ticker-tape?market=${encodeURIComponent(market)}`).then(r => r.json());
      if (res.success && Array.isArray(res.ticker_tape) && res.ticker_tape.length > 0) {
        const itemsHtml = res.ticker_tape.map(item => {
          const isPos = item.change >= 0;
          const sign = isPos ? "+" : "";
          const activeClass = item.symbol === state.currentSymbol ? " active" : "";
          const label = item.symbol === "^NSEI" ? "NIFTY 50" : (item.symbol === "^BSESN" ? "SENSEX" : item.symbol);
          return `
            <div class="tape-item${activeClass}" data-symbol="${escapeHtml(item.symbol)}">
              <span class="sym">${escapeHtml(label)}</span>
              <span class="val">${escapeHtml(item.currency_symbol)}${Number(item.price).toFixed(2)}</span>
              <span class="chg ${isPos ? "positive" : "negative"}">${sign}${Number(item.change_percent).toFixed(2)}%</span>
            </div>
          `;
        }).join("");
        // Duplicate track once for seamless continuous marquee loop
        tapeTrack.innerHTML = itemsHtml + itemsHtml;
        bindTapeClicks();
      }
    } catch (err) {
      console.error("Ticker tape refresh error:", err);
    }
  }

  document.querySelectorAll(".market-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".market-tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      state.currentMarket = tab.getAttribute("data-market") || "ALL";
      refreshTickerTape(state.currentMarket);
      if (state.currentView === "home") {
        loadMarketTips(state.currentMarket);
      }
      if (els.searchDropdown && els.searchDropdown.style.display === "block") {
        fetchSearchResults(els.searchInput.value.trim());
      }
    });
  });

  bindTapeClicks();

  // Refresh JEV Signals Button
  els.btnRefreshJev.addEventListener("click", async () => {
    els.btnRefreshJev.style.transform = "rotate(360deg)";
    try {
      const res = await fetch(`/api/stock/${state.currentSymbol}/jev-decision`);
      const data = await res.json();
      if (data.success && data.decision) {
        renderJEVDecision(data.decision, state.stockData);
      }
    } catch (e) {
      console.error(e);
    }
    setTimeout(() => {
      els.btnRefreshJev.style.transform = "none";
    }, 600);
  });

  // Brand Logo Click (Return to Home Market Tips)
  document.getElementById("brand-home").addEventListener("click", () => {
    showHomeView();
  });

  // Theme Toggle (Dark / Light)
  els.themeToggleBtn.addEventListener("click", () => {
    const currentTheme = document.documentElement.getAttribute("data-theme") || "dark";
    const newTheme = currentTheme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("groww_theme", newTheme);
  });

  // ==============================================================================
  // JEV MODEL API CONFIGURATION MODAL
  // ==============================================================================

  function openJevModal() {
    els.apiFeedbackMsg.style.display = "none";
    // Load current config from server
    fetch("/api/jev/config")
      .then(r => r.json())
      .then(res => {
        if (res.success && res.config) {
          els.inputJevUrl.value = res.config.api_url || "";
          if (res.config.use_mock) {
            setModalMode(true);
          } else {
            setModalMode(false);
          }
        }
      });
    els.jevModal.style.display = "flex";
  }

  function closeJevModal() {
    els.jevModal.style.display = "none";
  }

  function setModalMode(useMock) {
    if (useMock) {
      els.btnModeMock.classList.add("active");
      els.btnModeReal.classList.remove("active");
    } else {
      els.btnModeReal.classList.add("active");
      els.btnModeMock.classList.remove("active");
    }
  }

  els.btnOpenJevModal.addEventListener("click", openJevModal);
  els.btnPlugApi.addEventListener("click", openJevModal);
  els.modalCloseBtn.addEventListener("click", closeJevModal);
  els.btnModalCancel.addEventListener("click", closeJevModal);

  els.btnModeMock.addEventListener("click", () => setModalMode(true));
  els.btnModeReal.addEventListener("click", () => setModalMode(false));

  els.btnModalSave.addEventListener("click", async () => {
    const isMock = els.btnModeMock.classList.contains("active");
    const apiUrl = els.inputJevUrl.value.trim();
    const apiKey = els.inputJevKey.value.trim();

    try {
      const res = await fetch("/api/jev/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          use_mock: isMock,
          api_url: apiUrl,
          api_key: apiKey || undefined
        })
      });

      const data = await res.json();
      if (data.success) {
        els.apiFeedbackMsg.className = "api-feedback-msg success";
        els.apiFeedbackMsg.textContent = "✓ JEV Model settings updated! Recalculating signals...";
        els.apiFeedbackMsg.style.display = "block";

        setTimeout(() => {
          closeJevModal();
          // Reload JEV decision with updated config
          loadStock(state.currentSymbol);
        }, 900);
      }
    } catch (err) {
      els.apiFeedbackMsg.className = "api-feedback-msg";
      els.apiFeedbackMsg.style.color = "var(--trader-red)";
      els.apiFeedbackMsg.textContent = "Error saving settings: " + err.message;
      els.apiFeedbackMsg.style.display = "block";
    }
  });

  // Helpers
  function formatMarketCap(cap, curr) {
    if (!cap || isNaN(cap)) return "--";
    const num = Number(cap);
    if (num >= 1e12) return `${curr}${(num / 1e12).toFixed(2)}T`;
    if (num >= 1e9) return `${curr}${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `${curr}${(num / 1e6).toFixed(2)}M`;
    return `${curr}${num.toLocaleString()}`;
  }

  // Load Saved Theme
  const savedTheme = localStorage.getItem("groww_theme");
  if (savedTheme) {
    document.documentElement.setAttribute("data-theme", savedTheme);
  }

  // ==============================================================================
  // INSHORTS-STYLE NEWS FEED & RELATED NEWS SEARCH POPUP
  // ==============================================================================
  const newsFeedTrack = document.getElementById("news-feed-track");
  const newsContextLabel = document.getElementById("news-context-label");
  const btnRefreshNews = document.getElementById("btn-refresh-news");
  const newsSearchInput = document.getElementById("news-search-input");
  const newsSearchClear = document.getElementById("news-search-clear");
  const newsSearchPopup = document.getElementById("news-search-popup");
  const newsPopupTitle = document.getElementById("news-popup-title");
  const newsPopupList = document.getElementById("news-popup-list");
  const newsPopupClose = document.getElementById("news-popup-close");
  let newsDebounceTimer = null;
  let isNewsFetching = false;
  let knownNewsUrls = new Set();
  let lastNewsContext = "";

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const newsStoryModal = document.getElementById("news-story-modal");
  const storyModalSource = document.getElementById("story-modal-source");
  const storyModalTime = document.getElementById("story-modal-time");
  const storyModalTitle = document.getElementById("story-modal-title");
  const storyModalText = document.getElementById("story-modal-text");
  const storyModalPoints = document.getElementById("story-modal-points");
  const storyModalLink = document.getElementById("story-modal-link");
  const storyModalClose = document.getElementById("story-modal-close");
  const storyModalDone = document.getElementById("story-modal-done");
  const articleStore = new Map();
  let activeStoryId = 0;

  function safeHttpUrl(url) {
    const u = String(url || "").trim();
    return /^https?:\/\//i.test(u) ? u : "#";
  }

  async function openNewsStoryModal(art) {
    if (!newsStoryModal || !art) return;
    const reqId = ++activeStoryId;
    if (storyModalSource) storyModalSource.textContent = art.source || "Market Wire";
    if (storyModalTime) storyModalTime.textContent = art.published_at || "Recent";
    if (storyModalTitle) storyModalTitle.textContent = art.title || "";
    if (storyModalText) storyModalText.textContent = "Hinglish short story tayyar ho rahi hai...";
    if (storyModalPoints) storyModalPoints.innerHTML = "";
    if (storyModalLink) storyModalLink.href = safeHttpUrl(art.url);
    newsStoryModal.style.display = "flex";

    try {
      const res = await fetch("/api/news/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: art.url,
          title: art.title,
          summary: art.summary,
          source: art.source
        })
      }).then(r => r.json());

      if (reqId !== activeStoryId) return;

      if (res.success && res.story) {
        if (storyModalText) storyModalText.textContent = res.story.story;
        if (storyModalPoints && Array.isArray(res.story.points)) {
          storyModalPoints.innerHTML = res.story.points
            .map(pt => `<li>${escapeHtml(pt)}</li>`)
            .join("");
        }
      }
    } catch (err) {
      if (reqId !== activeStoryId) return;
      if (storyModalText) storyModalText.textContent = art.summary || art.title;
    }
  }

  function closeNewsStoryModal() {
    activeStoryId++;
    if (newsStoryModal) newsStoryModal.style.display = "none";
  }

  if (storyModalClose) storyModalClose.addEventListener("click", closeNewsStoryModal);
  if (storyModalDone) storyModalDone.addEventListener("click", closeNewsStoryModal);
  if (newsStoryModal) {
    newsStoryModal.addEventListener("click", e => {
      if (!e.target.closest(".news-story-modal-card")) closeNewsStoryModal();
    });
  }
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && newsStoryModal && newsStoryModal.style.display === "flex") {
      closeNewsStoryModal();
    }
  });

  function renderNewsCardHtml(art) {
    if (art && art.url) articleStore.set(art.url, art);
    return `
      <button type="button" class="news-short-card" data-news-url="${escapeHtml(art.url)}">
        <div class="news-short-meta">
          <span class="news-source-tag">${escapeHtml(art.source)}</span>
          <span class="mono">${escapeHtml(art.published_at)}</span>
        </div>
        <h3 class="news-short-title">${escapeHtml(art.title)}</h3>
        <p class="news-short-summary">${escapeHtml(art.summary)}</p>
        <div class="news-short-footer">
          <span>Read Hinglish short story</span>
          <span>&rarr;</span>
        </div>
      </button>
    `;
  }

  if (newsFeedTrack) {
    newsFeedTrack.addEventListener("click", e => {
      const card = e.target.closest(".news-short-card");
      if (!card) return;
      const url = card.getAttribute("data-news-url");
      const art = articleStore.get(url);
      if (art) openNewsStoryModal(art);
    });
  }

  async function loadMarketNews(symbol = "", silent = false) {
    if (!newsFeedTrack || isNewsFetching) return;
    isNewsFetching = true;
    const sym = symbol !== undefined ? symbol : (state.currentView === "detail" ? state.currentSymbol : "");
    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    if (newsContextLabel) {
      newsContextLabel.textContent = sym ? `${sym} · Live RSS · ${nowTime}` : `Market · Live RSS · ${nowTime}`;
    }
    try {
      const res = await fetch(`/api/news?symbol=${encodeURIComponent(sym)}&limit=20`).then(r => r.json());
      if (res.success && Array.isArray(res.articles) && res.articles.length > 0) {
        const contextChanged = lastNewsContext !== sym;
        if (contextChanged || !silent || knownNewsUrls.size === 0) {
          lastNewsContext = sym;
          knownNewsUrls = new Set(res.articles.map(a => a.url));
          newsFeedTrack.innerHTML = res.articles.map(renderNewsCardHtml).join("");
        } else {
          // Auto-prepend only newly arrived articles without disturbing scroll
          const freshArticles = res.articles.filter(a => a.url && !knownNewsUrls.has(a.url));
          if (freshArticles.length > 0) {
            freshArticles.forEach(a => knownNewsUrls.add(a.url));
            const html = freshArticles.map(renderNewsCardHtml).join("");
            newsFeedTrack.insertAdjacentHTML("afterbegin", html);
          }
        }
      } else if (!silent) {
        newsFeedTrack.innerHTML = `<div class="news-empty-state">No recent stories found.</div>`;
      }
    } catch (err) {
      console.error("News load error:", err);
      if (!silent) {
        newsFeedTrack.innerHTML = `<div class="news-empty-state">Unable to load news feed right now.</div>`;
      }
    } finally {
      isNewsFetching = false;
    }
  }

  let isTickFetching = false;
  async function pollLiveStockMovement() {
    if (state.currentView !== "detail" || !state.currentSymbol || isTickFetching) return;
    isTickFetching = true;
    try {
      const res = await fetch(`/api/stock/${encodeURIComponent(state.currentSymbol)}/live`).then(r => r.json());
      if (res.success && res.tick) {
        const t = res.tick;
        const curr = t.currency_symbol || "$";
        const isPos = t.change >= 0;
        const sign = isPos ? "+" : "";

        if (els.currentPrice) els.currentPrice.textContent = `${curr}${Number(t.current_price).toFixed(2)}`;
        if (els.priceChange) {
          els.priceChange.textContent = `${sign}${curr}${Number(t.change).toFixed(2)}`;
          els.priceChange.className = `price-change ${isPos ? "positive" : "negative"}`;
        }
        if (els.percentChange) {
          els.percentChange.textContent = `(${sign}${Number(t.change_percent).toFixed(2)}%)`;
          els.percentChange.className = `percent-change ${isPos ? "positive" : "negative"}`;
        }
        if (els.lastUpdated && t.timestamp) {
          els.lastUpdated.textContent = `Live ${t.timestamp.split(" ")[1]}`;
        }
        if (els.statHeroVolume && t.volume) {
          els.statHeroVolume.textContent = Number(t.volume).toLocaleString();
        }
        if (els.dayCurrentVal) els.dayCurrentVal.textContent = `${curr}${Number(t.current_price).toFixed(2)}`;
        if (els.dayHighVal && t.day_high) els.dayHighVal.textContent = `${curr}${Number(t.day_high).toFixed(2)}`;
        if (els.dayLowVal && t.day_low) els.dayLowVal.textContent = `${curr}${Number(t.day_low).toFixed(2)}`;
        if (els.dayRangeMarker && els.dayRangeFill && t.day_high && t.day_low) {
          const dRange = Math.max(t.day_high - t.day_low, 0.01);
          const dPct = Math.min(100, Math.max(0, ((t.current_price - t.day_low) / dRange) * 100));
          els.dayRangeMarker.style.left = `${dPct}%`;
          els.dayRangeFill.style.width = `${dPct}%`;
        }
        if (state.chartController) {
          state.chartController.updateLiveTick(Number(t.current_price));
        }
        if (state.stockData) {
          state.stockData.current_price = Number(t.current_price);
          renderSimulatedMarketDepth(state.stockData);
        }
      }
    } catch (err) {
      // Ignore transient tick errors
    } finally {
      isTickFetching = false;
    }
  }

  let isQuotesFetching = false;
  async function pollLiveMarketQuotes() {
    if (isQuotesFetching) return;
    const tapeSyms = Array.from(document.querySelectorAll(".tape-item"))
      .map(el => el.getAttribute("data-symbol"))
      .filter(Boolean);
    const boxSyms = [...cachedNse, ...cachedBse, ...cachedGlobal, ...cachedIpos].map(x => x.symbol);
    const allSyms = Array.from(new Set([...tapeSyms, ...boxSyms])).slice(0, 30);
    if (allSyms.length === 0) return;

    isQuotesFetching = true;
    try {
      const res = await fetch(`/api/live/quotes?symbols=${encodeURIComponent(allSyms.join(","))}`).then(r => r.json());
      if (!res.success || !res.quotes) return;
      const qMap = res.quotes;

      // 1. Update Ticker Tape items in-place
      document.querySelectorAll(".tape-item").forEach(item => {
        const sym = item.getAttribute("data-symbol");
        const q = qMap[sym];
        if (!q) return;
        const isPos = q.change >= 0;
        const sign = isPos ? "+" : "";
        const valEl = item.querySelector(".val");
        const chgEl = item.querySelector(".chg");
        if (valEl) valEl.textContent = `${q.currency_symbol}${Number(q.current_price).toFixed(2)}`;
        if (chgEl) {
          chgEl.textContent = `${sign}${Number(q.change_percent).toFixed(2)}%`;
          chgEl.className = `chg ${isPos ? "positive" : "negative"}`;
        }
      });

      // 2. Update cached lists + visible Home cards/rows in-place
      [cachedNse, cachedBse, cachedGlobal, cachedIpos, cachedTips].forEach(arr => {
        arr.forEach(item => {
          const q = qMap[item.symbol];
          if (q) {
            item.current_price = q.current_price;
            item.change = q.change;
            item.change_percent = q.change_percent;
          }
        });
      });

      if (state.currentView === "home") {
        document.querySelectorAll(".stock-list-row, .mover-card").forEach(el => {
          const sym = el.getAttribute("data-symbol");
          const q = qMap[sym];
          if (!q) return;
          const isPos = q.change >= 0;
          const sign = isPos ? "+" : "";
          const priceEl = el.querySelector(".stock-row-price, .mover-card-price");
          const chgEl = el.querySelector(".stock-row-chg, .mover-card-chg");
          if (priceEl) priceEl.textContent = `${q.currency_symbol}${Number(q.current_price).toFixed(2)}`;
          if (chgEl) {
            chgEl.textContent = `${sign}${Number(q.change).toFixed(2)} (${sign}${Number(q.change_percent).toFixed(2)}%)`;
            chgEl.className = `${el.classList.contains("mover-card") ? "mover-card-chg" : "stock-row-chg"} ${isPos ? "positive" : "negative"}`;
          }
        });
      }
    } catch (err) {
      // Ignore transient quote polling errors
    } finally {
      isQuotesFetching = false;
    }
  }

  // Auto-update RSS news and active stock movement every 1 second
  setInterval(() => {
    const sym = state.currentView === "detail" ? state.currentSymbol : "";
    loadMarketNews(sym, true);
    if (state.currentView === "detail") {
      pollLiveStockMovement();
    }
  }, 1000);

  // Continuously update all ticker tape, movers, and share box prices/percentages every 2 seconds
  setInterval(() => {
    pollLiveMarketQuotes();
  }, 2000);

  if (btnRefreshNews) {
    btnRefreshNews.addEventListener("click", () => loadMarketNews(state.currentSymbol));
  }

  if (newsSearchInput && newsSearchPopup && newsPopupList) {
    newsSearchInput.addEventListener("input", () => {
      const q = newsSearchInput.value.trim();
      if (newsSearchClear) newsSearchClear.style.display = q ? "block" : "none";

      clearTimeout(newsDebounceTimer);
      if (!q) {
        newsSearchPopup.style.display = "none";
        return;
      }

      newsDebounceTimer = setTimeout(async () => {
        if (newsPopupTitle) newsPopupTitle.textContent = `Related news: "${q}"`;
        newsPopupList.innerHTML = `<div class="news-empty-state">Searching related news...</div>`;
        newsSearchPopup.style.display = "block";

        try {
          const res = await fetch(`/api/news?q=${encodeURIComponent(q)}&limit=10`).then(r => r.json());
          if (res.success && Array.isArray(res.articles) && res.articles.length > 0) {
            res.articles.forEach(a => { if (a.url) articleStore.set(a.url, a); });
            newsPopupList.innerHTML = res.articles.map(art => `
              <a class="news-popup-item" href="${escapeHtml(art.url)}" data-news-url="${escapeHtml(art.url)}">
                <div class="news-popup-item-title">${escapeHtml(art.title)}</div>
                <div class="news-popup-item-meta">
                  <span>${escapeHtml(art.source)} &bull; ${escapeHtml(art.published_at)}</span>
                  <span style="color: var(--groww-green-ink);">Short story &rarr;</span>
                </div>
              </a>
            `).join("");
            newsPopupList.querySelectorAll(".news-popup-item").forEach(item => {
              item.addEventListener("click", ev => {
                ev.preventDefault();
                const art = articleStore.get(item.getAttribute("data-news-url"));
                if (art) {
                  newsSearchPopup.style.display = "none";
                  openNewsStoryModal(art);
                }
              });
            });
          } else {
            newsPopupList.innerHTML = `<div class="news-empty-state">No related news found for "${escapeHtml(q)}".</div>`;
          }
        } catch (err) {
          newsPopupList.innerHTML = `<div class="news-empty-state">Search failed. Try again.</div>`;
        }
      }, 260);
    });

    if (newsSearchClear) {
      newsSearchClear.addEventListener("click", () => {
        newsSearchInput.value = "";
        newsSearchClear.style.display = "none";
        newsSearchPopup.style.display = "none";
        newsSearchInput.focus();
      });
    }

    if (newsPopupClose) {
      newsPopupClose.addEventListener("click", () => {
        newsSearchPopup.style.display = "none";
      });
    }

    document.addEventListener("click", e => {
      if (!e.target.closest(".news-search-wrapper")) {
        newsSearchPopup.style.display = "none";
      }
    });
  }

  // Support Chrome Back / Forward navigation
  window.addEventListener("popstate", e => {
    const st = e.state;
    const urlSym = new URLSearchParams(window.location.search).get("symbol");
    if (st && st.view === "detail" && st.symbol) {
      loadStock(st.symbol, { pushHistory: false });
    } else if (urlSym) {
      loadStock(urlSym, { pushHistory: false });
    } else {
      showHomeView({ pushHistory: false });
    }
  });

  // ==============================================================================
  // HINGLISH HOVER TOOLTIP SYSTEM
  // ==============================================================================
  const tooltipEl = document.createElement("div");
  tooltipEl.className = "hinglish-tooltip";
  tooltipEl.setAttribute("role", "tooltip");
  document.body.appendChild(tooltipEl);

  function positionTooltip(targetEl) {
    const rect = targetEl.getBoundingClientRect();
    const ttRect = tooltipEl.getBoundingClientRect();
    let left = rect.left + rect.width / 2 - ttRect.width / 2;
    left = Math.max(12, Math.min(left, window.innerWidth - ttRect.width - 12));
    let top = rect.top - ttRect.height - 8;
    if (top < 12) {
      top = rect.bottom + 8;
    }
    tooltipEl.style.left = `${Math.round(left)}px`;
    tooltipEl.style.top = `${Math.round(top)}px`;
  }

  document.addEventListener("mouseover", e => {
    const target = e.target.closest("[data-hinglish]");
    if (!target) return;
    const text = target.getAttribute("data-hinglish");
    if (!text) return;
    tooltipEl.textContent = text;
    tooltipEl.classList.add("visible");
    positionTooltip(target);
  });

  document.addEventListener("mouseout", e => {
    const target = e.target.closest("[data-hinglish]");
    if (!target) return;
    if (!e.relatedTarget || !target.contains(e.relatedTarget)) {
      tooltipEl.classList.remove("visible");
    }
  });

  // INITIAL LOAD: Check URL ?symbol=... or show Home View + Live Ticker Tape
  const initialUrlSymbol = new URLSearchParams(window.location.search).get("symbol");
  if (initialUrlSymbol) {
    const cleanInitSym = initialUrlSymbol.trim().toUpperCase();
    history.replaceState({ view: "detail", symbol: cleanInitSym }, "", `/?symbol=${encodeURIComponent(cleanInitSym)}`);
    loadStock(cleanInitSym, { pushHistory: false });
  } else {
    history.replaceState({ view: "home" }, "", "/");
    showHomeView({ pushHistory: false });
  }
  refreshTickerTape("ALL");
});
