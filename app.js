/* ==========================================================================
   SET Medium-Term Investment Plan Dashboard — Main Application
   Loads ./data/pm_final_plan.json (Single Source of Truth)
   ========================================================================== */

(() => {
  'use strict';

  const STATE = {
    data: null,
    budget: 100000,
    sortBy: 'weight_pct',
    priceChartMode: 'pct',
    explorerSymbol: 'ADVANC',
    explorerTimeframe: '6M',
    showPlanLines: true,
    showConsensusLine: true,
    showEmaLines: false,
    waccChartScope: 'core6',
    indicatorTab: 'wacc_roi',
    projBasis: 'cost',
    projScenario: 'all',
    projStockFilter: 'ALL',
    activeDrawerSymbol: null,
    charts: {
      equity: null,
      allocation: null,
      sector: null,
      priceLevels: null,
      explorer: null,
      miniCharts: {},
      waccSpread: null,
      roiPlan: null,
      projRoi: null,
      drawerStock: null
    }
  };

  const PALETTE = [
    '#0f4c81', // ADVANC
    '#0d9488', // BDMS
    '#2563eb', // CPN
    '#6366f1', // BBL
    '#0284c7', // KTB
    '#d97706', // WHA
    '#64748b'  // CASH
  ];

  // ---------- Formatters & Helpers ----------
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtThb(val, decimals = 0) {
    if (val === null || val === undefined || Number.isNaN(val)) return '—';
    const sign = val < 0 ? '-' : '';
    const abs = Math.abs(val);
    return `${sign}฿${abs.toLocaleString('th-TH', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    })}`;
  }

  function fmtPrice(val) {
    if (val === null || val === undefined || Number.isNaN(val)) return '—';
    return Number(val).toLocaleString('th-TH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function fmtPct(val, showPlus = false, decimals = 2) {
    if (val === null || val === undefined || Number.isNaN(val)) return '—';
    const num = Number(val);
    const prefix = showPlus && num > 0 ? '+' : '';
    return `${prefix}${num.toFixed(decimals)}%`;
  }

  function fmtRatio(val, suffix = 'x') {
    if (val === null || val === undefined || Number.isNaN(val)) return '—';
    return `${Number(val).toFixed(2)}${suffix}`;
  }

  function fmtMillions(val) {
    if (val === null || val === undefined || Number.isNaN(val)) return '—';
    return `${Math.round(Number(val)).toLocaleString('th-TH')} ลบ.`;
  }

  function fmtThaiDate(isoStr) {
    if (!isoStr) return '—';
    const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    const parts = isoStr.split('-');
    if (parts.length !== 3) return isoStr;
    const y = Number(parts[0]) + 543;
    const m = months[Number(parts[1]) - 1] || parts[1];
    const d = Number(parts[2]);
    return `${d} ${m} ${y}`;
  }

  function fmtShortDate(isoStr) {
    if (!isoStr) return '';
    const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    const parts = isoStr.split('-');
    if (parts.length !== 3) return isoStr;
    return `${Number(parts[2])} ${months[Number(parts[1]) - 1]}`;
  }

  function addMonthsThai(isoStr, addMonths) {
    if (!isoStr) return '—';
    const parts = String(isoStr).split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return isoStr;
    const d = new Date(Date.UTC(parts[0], parts[1] - 1 + addMonths, parts[2]));
    const iso = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    return fmtThaiDate(iso);
  }

  function renderMediumPortfolioNote() {
    const el = document.getElementById('medPortfolioNote');
    if (!el || !STATE.data) return;
    const d = STATE.data;
    const asOf = d.metadata?.as_of_date || '2026-12-18';
    const ps = d.portfolio_summary || {};
    const setClose = d.set_index?.latest_close;
    const proj = d.medium_term_projections_summary || {};
    const coreStr = (d.core_portfolio || []).map((s) => `${s.symbol} ${s.weight_pct}%`).join(', ');
    const watchStr = (d.watchlist || []).map((s) => s.symbol).join(', ');
    const startThai = fmtThaiDate(asOf);
    const m3Thai = addMonthsThai(asOf, 3);
    const m6Thai = addMonthsThai(asOf, 6);

    el.innerHTML = `
      <div class="port-note-head">
        <div class="port-note-title-wrap">
          <span class="port-note-kicker">Recommended Portfolio Note · วินัยการลงทุนและรอบทบทวน</span>
          <h3 class="port-note-title">📌 หมายเหตุพอร์ตแนะนำ (ระยะกลาง 6 เดือน) &amp; รอบทบทวน 3 / 6 เดือน</h3>
        </div>
        <div class="port-note-milestones num">
          <span class="milestone-pill">เริ่มแผน: ${escapeHtml(startThai)}</span>
          <span class="milestone-pill milestone-pill-3m">เช็กผล 3 เดือน: ${escapeHtml(m3Thai)}</span>
          <span class="milestone-pill milestone-pill-6m">Rebalance 6 เดือน: ${escapeHtml(m6Thai)}</span>
        </div>
      </div>
      <div class="port-note-grid">
        <div class="port-note-col port-note-col-1">
          <div class="port-note-col-head">
            <span class="port-note-num">1</span>
            <h4 class="port-note-col-title">แนวทางจัดพอร์ตแนะนำ (Why &amp; How)</h4>
          </div>
          <p class="port-note-body">
            จัดสรร<strong>หุ้นหลัก 6 ตัว ${ps.equity_weight_pct}%</strong> (${escapeHtml(coreStr)}) คู่กับ<strong>เงินสดสำรองฐาน ${ps.cash_weight_pct}%</strong> เพื่อสร้างสมดุลระหว่างเติบโต–ปันผลปกติ (${fmtPct(ps.expected_regular_div_yield_total_pct)}) และกันชนความผันผวน โดยตามนโยบายเงินสดเชิงรุกเมื่อ SET ปิดหลุด 1,450 จุด (ล่าสุด <span class="num">${setClose ? setClose.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'}</span> จุด) ให้สำรองเงินสดเพิ่มเป็น <strong>20%–25%</strong>
          </p>
          <p class="port-note-body">
            ทยอยเข้าซื้อ <strong>3 ไม้ตามแนวรับ</strong> ไม่ทุ่มซื้อไม้เดียว พร้อมกำหนดจุด Stop Loss ชัดเจนทุกตัวเพื่อคุมเพดาน Max Drawdown พอร์ตไม่เกิน <strong>${fmtPct(ps.max_drawdown_ceiling_pct)}</strong>
          </p>
        </div>

        <div class="port-note-col port-note-col-2">
          <div class="port-note-col-head">
            <span class="port-note-num">2</span>
            <h4 class="port-note-col-title">เช็กพอยต์ครบ 3 เดือน &amp; 6 เดือน (Return vs Plan)</h4>
          </div>
          <ul class="port-note-list">
            <li>ตรวจ <strong>Total Return จริง (ราคา + ปันผล)</strong> เทียบแผน 12M Base <strong class="num">${fmtPct(ps.expected_1y_total_return_total_pct, true)}</strong> (เฉพาะหุ้น ${fmtPct(ps.expected_1y_total_return_equity_pct, true)}) และกรอบปี 2570 จากราคาปิด (Bull <span class="num">${fmtPct(proj.bull?.total_portfolio_100pct_roi_from_spot_pct, true)}</span> / Base <span class="num">${fmtPct(proj.base?.total_portfolio_100pct_roi_from_spot_pct, true)}</span> / Bear <span class="num">${fmtPct(proj.bear?.total_portfolio_100pct_roi_from_spot_pct, true)}</span>)</li>
            <li>เปรียบเทียบผลตอบแทนเทียบดัชนี <strong>SET Index</strong>, ตรวจงบ/กำไรรายไตรมาส และเช็ก <strong>Max Drawdown</strong></li>
          </ul>
          <div class="port-note-callout">
            <strong>รอบ 3 เดือน (${escapeHtml(m3Thai)}):</strong> ใช้ตรวจติดตามผลเทียบแผนเป็นหลัก <strong>ยังไม่ปรับพอร์ตใหญ่</strong> หากพื้นฐานไม่เปลี่ยนและราคาไม่หลุด Stop Loss
          </div>
        </div>

        <div class="port-note-col port-note-col-3">
          <div class="port-note-col-head">
            <span class="port-note-num">3</span>
            <h4 class="port-note-col-title">กติกาปรับพอร์ตทุก 6 เดือน (Semi-Annual Rebalancing)</h4>
          </div>
          <ul class="port-note-list">
            <li>เมื่อครบ 6 เดือน (<strong>${escapeHtml(m6Thai)}</strong>) และ<strong>ทุกๆ 6 เดือนถัดไป</strong> จึงทำการ <strong>Rebalance พอร์ต</strong> ดึงน้ำหนักหุ้นหลักและเงินสดสำรองกลับสู่สัดส่วนเป้าหมาย</li>
            <li>ขายทำกำไรหุ้นที่ราคาวิ่งเกินมูลค่าเหมาะสม (TP2 / Fair Value) หรือพื้นฐานเปลี่ยนไปจากสมมติฐาน</li>
            <li>สับเปลี่ยนหุ้นจาก <strong>Watchlist (${escapeHtml(watchStr)})</strong> เข้ามาแทนตัวที่ถูกลดน้ำหนักหรือถูกตัดออก</li>
          </ul>
        </div>
      </div>
    `;
  }

  function getTrendClass(status) {
    const s = (status || '').toLowerCase();
    if (s.includes('up')) return 'trend-uptrend';
    if (s.includes('side')) return 'trend-sideways';
    if (s.includes('pull')) return 'trend-pullback';
    return 'trend-downtrend';
  }

  function getSpecialDivNote(stock) {
    if (stock?.valuation?.dividend_note) return stock.valuation.dividend_note;
    const specialRule = (STATE.data?.risk_management_rules || []).find((r) => r.includes('ปันผลพิเศษ'));
    if (stock.symbol === 'ADVANC') {
      return specialRule || 'ไม่นำ SET Trailing Yield ที่รวมปันผลพิเศษของ ADVANC (10.30%) มาคำนวณ — ใช้ปันผลปกติ 5.22% เท่านั้น';
    }
    if (stock.symbol === 'GULF') {
      return specialRule || 'ไม่นำ SET Trailing Yield ที่รวมปันผลพิเศษของ GULF (5.42%) มาคำนวณ — ใช้ปันผลปกติ 1.75% เท่านั้น';
    }
    return null;
  }

  function getAllStocks() {
    if (!STATE.data) return [];
    return [
      ...(STATE.data.core_portfolio || []),
      ...(STATE.data.watchlist || []),
      ...(STATE.data.excluded || [])
    ];
  }

  function getChartColors() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      text: dark ? '#cbd5e1' : '#334155',
      muted: dark ? '#94a3b8' : '#64748b',
      grid: dark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)',
      tooltipBg: dark ? '#0f172a' : '#0f172a',
      tooltipBorder: dark ? '#334155' : '#1e293b',
      surface: dark ? '#131d31' : '#ffffff'
    };
  }

  // ---------- Theme Handling ----------
  function initTheme() {
    const saved = localStorage.getItem('set_plan_theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    applyTheme(theme, false);

    const toggleBtn = document.getElementById('themeToggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        applyTheme(next, true);
      });
    }
  }

  function applyTheme(theme, rerenderCharts = true) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('set_plan_theme', theme);
    const label = document.querySelector('#themeToggle .theme-label');
    if (label) {
      label.textContent = theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด';
    }
    if (rerenderCharts && STATE.data) {
      renderAllCharts();
      if (STATE.activeDrawerSymbol) {
        const st = getAllStocks().find((s) => s.symbol === STATE.activeDrawerSymbol);
        if (st) renderDrawerStockChart(st);
      }
    }
    if (rerenderCharts) {
      window.dispatchEvent(new CustomEvent('setplan:themechange', { detail: { theme } }));
    }
  }

  // ---------- Render Hero & Calculator ----------
  function renderHero() {
    const { metadata, set_index } = STATE.data;
    document.getElementById('planTitle').textContent = metadata.plan_title;
    document.getElementById('planSubtitle').textContent = metadata.subtitle;
    const verifiedSuffix = metadata.market_status_note && metadata.as_of_date === '2026-12-18'
      ? ' (อัปเดตระหว่างวัน 14:40 น. · SET < 1,450)'
      : '';
    document.getElementById('heroDateBadge').textContent = `ข้อมูล ณ ${fmtThaiDate(metadata.as_of_date)}${verifiedSuffix}`;
    document.getElementById('heroHorizonBadge').textContent = `กรอบลงทุน ${metadata.horizon_months} เดือน (${metadata.horizon_window_th})`;
    document.getElementById('heroStrategyBadge').textContent = `หุ้นหลัก ${STATE.data.portfolio_summary.equity_weight_pct}% + เงินสด ${STATE.data.portfolio_summary.cash_weight_pct}%`;

    // SET Index Strip
    document.getElementById('setClose').textContent = fmtPrice(set_index.latest_close);
    document.getElementById('set6mRet').textContent = `6M: ${fmtPct(set_index.returns_pct['6m'], true)} | 1Y: ${fmtPct(set_index.returns_pct['1y'], true)}`;
    document.getElementById('setValuation').textContent = `P/E ${fmtRatio(set_index.valuation.pe_trailing)} · P/BV ${fmtRatio(set_index.valuation.pbv)}`;
    document.getElementById('setDivYield').textContent = `SET Div Yield ${fmtPct(set_index.valuation.dividend_yield_pct)} (ณ ${fmtThaiDate(set_index.valuation.as_of_date)})`;
    document.getElementById('setRsi').textContent = `RSI14: ${set_index.indicators.rsi14.toFixed(2)} | EMA200: ${fmtPrice(set_index.indicators.ema200)}`;
    document.getElementById('setLevels').textContent = `แนวรับ ${fmtPrice(set_index.key_levels.support_1)} / ${fmtPrice(set_index.key_levels.support_2)} · แนวต้าน ${fmtPrice(set_index.key_levels.resistance_major[1])}`;

    // Disclaimer & Repo Link
    document.getElementById('disclaimerText').textContent = metadata.disclaimer_th;
    const repoLink = document.getElementById('repoFooterLink');
    if (repoLink && metadata.repository_url) {
      repoLink.href = metadata.repository_url;
    }
  }

  function updateBudgetDependentUI() {
    const ps = STATE.data.portfolio_summary;
    const budget = STATE.budget;

    const equityThb = budget * (ps.equity_weight_pct / 100);
    const cashThb = budget * (ps.cash_weight_pct / 100);
    const estDivThb = budget * (ps.expected_regular_div_yield_total_pct / 100);
    const maxSlThb = budget * (ps.worst_case_simultaneous_sl_pct / 100);

    document.getElementById('calcEquityThb').textContent = fmtThb(equityThb);
    document.getElementById('calcCashThb').textContent = fmtThb(cashThb);
    document.getElementById('calcDivThb').textContent = fmtThb(estDivThb);
    document.getElementById('calcRiskThb').textContent = fmtThb(maxSlThb);
    document.getElementById('trancheBudgetEcho').textContent = fmtThb(budget);

    renderCoreTableAndCards();
    renderCashPolicy();
    renderAllocationChart();

    if (STATE.activeDrawerSymbol) {
      openDrawer(STATE.activeDrawerSymbol, true);
    }
  }

  function initCalculatorEvents() {
    const input = document.getElementById('budgetInput');
    const presets = document.querySelectorAll('.preset-btn');

    const setBudget = (val) => {
      const clean = Math.max(1000, Math.min(1000000000, Number(val) || 0));
      if (clean <= 0) return;
      STATE.budget = clean;
      presets.forEach((btn) => {
        btn.classList.toggle('active', Number(btn.dataset.budget) === clean);
      });
      updateBudgetDependentUI();
    };

    input.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      if (val >= 1000) {
        setBudget(val);
      }
    });

    presets.forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.budget);
        input.value = val;
        setBudget(val);
      });
    });
  }

  // ---------- Render KPI Cards ----------
  function renderKpiCards() {
    const ps = STATE.data.portfolio_summary;
    const setRisk = STATE.data.set_index.risk_6m;

    document.getElementById('weightedScoreNote').textContent =
      `คะแนนพื้นฐานถ่วงน้ำหนักพอร์ต: ${ps.weighted_fundamental_score_100.toFixed(2)} / 100`;

    const cards = [
      {
        label: 'ผลตอบแทนย้อนหลัง 6 เดือน (Backtest)',
        tag: `Alpha ${fmtPct(ps.backtest_6m_alpha_pct, true)}`,
        tagClass: 'kpi-tag-emerald',
        accent: 'var(--emerald)',
        value: fmtPct(ps.backtest_6m_return_pct, true),
        valueClass: 'text-emerald',
        detail: `เทียบดัชนี SET ${fmtPct(ps.set_6m_return_pct, true)} (ข้อมูลจริง 126 วันทำการ)`
      },
      {
        label: 'Max Drawdown ย้อนหลัง 6 เดือน',
        tag: `เพดาน ${fmtPct(ps.max_drawdown_ceiling_pct)}`,
        tagClass: 'kpi-tag-blue',
        accent: 'var(--blue)',
        value: fmtPct(ps.backtest_6m_max_drawdown_pct),
        valueClass: '',
        detail: `ต่ำกว่าเกณฑ์ควบคุม -10.00% และดีกว่า SET (${fmtPct(setRisk.max_drawdown_6m_pct)})`
      },
      {
        label: 'Portfolio Beta (6 เดือน)',
        tag: `Vol ${ps.backtest_6m_volatility_ann_pct.toFixed(2)}%`,
        tagClass: 'kpi-tag-blue',
        accent: 'var(--accent)',
        value: ps.portfolio_beta_6m.toFixed(2),
        valueClass: '',
        detail: `ผันผวนต่ำกว่าตลาดชัดเจน (SET Vol ${setRisk.annualized_volatility_6m_pct.toFixed(2)}%)`
      },
      {
        label: 'ปันผลปกติเฉลี่ย (Regular Yield)',
        tag: `พอร์ตรวม ${fmtPct(ps.expected_regular_div_yield_total_pct)}`,
        tagClass: 'kpi-tag-amber',
        accent: 'var(--amber)',
        value: fmtPct(ps.expected_regular_div_yield_equity_pct),
        valueClass: 'text-emerald',
        detail: `เฉพาะส่วนหุ้น 85% (ไม่รวมปันผลพิเศษครั้งเดียวของ ADVANC)`
      },
      {
        label: 'คาดการณ์ Total Return 12 เดือน',
        tag: `พอร์ตรวม ${fmtPct(ps.expected_1y_total_return_total_pct, true)}`,
        tagClass: 'kpi-tag-emerald',
        accent: 'var(--emerald)',
        value: fmtPct(ps.expected_1y_total_return_equity_pct, true),
        valueClass: 'text-emerald',
        detail: `ส่วนหุ้น 85% (Consensus Upside พอร์ตรวม ${fmtPct(ps.expected_price_upside_total_pct, true)} + ปันผลปกติ)`
      },
      {
        label: 'งบความเสี่ยง Stop Loss พร้อมกันทุกตัว',
        tag: `Worst Case`,
        tagClass: 'kpi-tag-rose',
        accent: 'var(--rose)',
        value: fmtPct(ps.worst_case_simultaneous_sl_pct),
        valueClass: 'text-rose',
        detail: `ขาดทุนรวมกรณีโดน SL ทั้ง 6 หุ้นพร้อมกัน (จำกัดไม่เกิน ~1.1% ต่อตัว)`
      }
    ];

    const grid = document.getElementById('kpiGrid');
    grid.innerHTML = cards.map((c) => `
      <article class="kpi-card" style="--kpi-accent: ${c.accent}">
        <div class="kpi-top">
          <span class="kpi-label">${escapeHtml(c.label)}</span>
          <span class="kpi-tag ${c.tagClass} num">${escapeHtml(c.tag)}</span>
        </div>
        <div class="kpi-value num ${c.valueClass}">${escapeHtml(c.value)}</div>
        <div class="kpi-detail">${escapeHtml(c.detail)}</div>
      </article>
    `).join('');
  }

  // ---------- Charts (Chart.js) ----------
  function destroyChart(key) {
    if (STATE.charts[key]) {
      STATE.charts[key].destroy();
      STATE.charts[key] = null;
    }
  }

  function renderAllCharts() {
    if (typeof Chart === 'undefined') return;
    renderEquityCurveChart();
    renderAllocationChart();
    renderSectorChart();
    renderPriceLevelsChart();
    renderStockPriceExplorer();
    renderCoreMiniCharts();
    renderWaccSpreadChart();
    renderRoiPlanChart();
    renderProjectionRoiChart();
  }

  function renderEquityCurveChart() {
    const ctx = document.getElementById('equityCurveChart');
    if (!ctx || typeof Chart === 'undefined') return;
    destroyChart('equity');

    const ec = STATE.data.equity_curve_6m;
    const ps = STATE.data.portfolio_summary;
    const colors = getChartColors();

    const badgesEl = document.getElementById('equityLegendBadges');
    if (badgesEl) {
      badgesEl.innerHTML = `
        <span class="kpi-tag kpi-tag-emerald num">PM Core 6 + Cash 15%: ${ec.portfolio_base100[ec.portfolio_base100.length - 1].toFixed(2)} (${fmtPct(ps.backtest_6m_return_pct, true)})</span>
        <span class="kpi-tag kpi-tag-rose num">SET Index: ${ec.set_base100[ec.set_base100.length - 1].toFixed(2)} (${fmtPct(ps.set_6m_return_pct, true)})</span>
        <span class="kpi-tag kpi-tag-blue num">Alpha: ${fmtPct(ps.backtest_6m_alpha_pct, true)}</span>
      `;
    }

    STATE.charts.equity = new Chart(ctx, {
      type: 'line',
      data: {
        labels: ec.dates.map(fmtShortDate),
        datasets: [
          {
            label: 'พอร์ต PM Core 6 + เงินสด 15% (Base=100)',
            data: ec.portfolio_base100,
            borderColor: '#0d9488',
            backgroundColor: 'rgba(13, 148, 136, 0.14)',
            borderWidth: 2.5,
            pointRadius: 0,
            pointHoverRadius: 5,
            fill: true,
            tension: 0.2
          },
          {
            label: 'ดัชนี SET Index (Base=100)',
            data: ec.set_base100,
            borderColor: '#dc2626',
            backgroundColor: 'transparent',
            borderWidth: 2,
            borderDash: [5, 4],
            pointRadius: 0,
            pointHoverRadius: 5,
            fill: false,
            tension: 0.2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'top',
            align: 'start',
            labels: { color: colors.text, usePointStyle: true, boxWidth: 10, font: { family: 'Noto Sans Thai', size: 12 } }
          },
          tooltip: {
            backgroundColor: colors.tooltipBg,
            borderColor: colors.tooltipBorder,
            borderWidth: 1,
            padding: 11,
            titleFont: { family: 'Noto Sans Thai', weight: '700' },
            bodyFont: { family: 'JetBrains Mono', size: 12 },
            callbacks: {
              title: (items) => {
                const idx = items[0].dataIndex;
                return fmtThaiDate(ec.dates[idx]);
              },
              afterBody: (items) => {
                if (items.length >= 2) {
                  const diff = items[0].parsed.y - items[1].parsed.y;
                  const sign = diff >= 0 ? '+' : '';
                  return `\nส่วนต่าง Alpha สะสม: ${sign}${diff.toFixed(2)} จุด`;
                }
                return '';
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: colors.muted, maxTicksLimit: 10, font: { family: 'Noto Sans Thai', size: 11 } }
          },
          y: {
            grid: { color: colors.grid },
            ticks: { color: colors.muted, font: { family: 'JetBrains Mono', size: 11 } }
          }
        }
      }
    });
  }

  function renderAllocationChart() {
    const ctx = document.getElementById('allocationChart');
    if (!ctx || typeof Chart === 'undefined') return;
    destroyChart('allocation');

    const core = STATE.data.core_portfolio;
    const cashPct = STATE.data.portfolio_summary.cash_weight_pct;
    const colors = getChartColors();

    const labels = [...core.map((s) => `${s.symbol} (${s.weight_pct}%)`), `CASH (${cashPct}%)`];
    const values = [...core.map((s) => s.weight_pct), cashPct];

    STATE.charts.allocation = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: PALETTE,
          borderColor: colors.surface,
          borderWidth: 3,
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '58%',
        plugins: {
          legend: {
            position: 'right',
            labels: {
              color: colors.text,
              usePointStyle: true,
              padding: 12,
              font: { family: 'Noto Sans Thai', size: 12 }
            }
          },
          tooltip: {
            backgroundColor: colors.tooltipBg,
            padding: 11,
            bodyFont: { family: 'JetBrains Mono', size: 12 },
            callbacks: {
              label: (item) => {
                const pct = item.parsed;
                const thb = STATE.budget * (pct / 100);
                return ` ${item.label}: ${fmtThb(thb)}`;
              }
            }
          }
        }
      }
    });
  }

  function renderSectorChart() {
    const ctx = document.getElementById('sectorChart');
    if (!ctx || typeof Chart === 'undefined') return;
    destroyChart('sector');

    const sectorMap = STATE.data.portfolio_summary.sector_allocation_pct;
    const entries = Object.entries(sectorMap).sort((a, b) => b[1] - a[1]);
    const colors = getChartColors();

    const barColors = entries.map(([label]) =>
      label.toLowerCase().includes('cash') ? '#64748b' : '#0f4c81'
    );

    STATE.charts.sector = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: entries.map(([k]) => k),
        datasets: [{
          label: 'น้ำหนัก (%)',
          data: entries.map(([, v]) => v),
          backgroundColor: barColors,
          borderRadius: 6,
          barThickness: 22
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: colors.tooltipBg,
            padding: 10,
            bodyFont: { family: 'JetBrains Mono', size: 12 },
            callbacks: {
              label: (item) => ` ${item.parsed.x}% (${fmtThb(STATE.budget * (item.parsed.x / 100))})`
            }
          }
        },
        scales: {
          x: {
            max: 30,
            grid: { color: colors.grid },
            ticks: {
              color: colors.muted,
              callback: (v) => `${v}%`,
              font: { family: 'JetBrains Mono', size: 11 }
            }
          },
          y: {
            grid: { display: false },
            ticks: { color: colors.text, font: { family: 'Noto Sans Thai', size: 11.5 } }
          }
        }
      }
    });
  }

  function renderPriceLevelsChart() {
    const ctx = document.getElementById('priceLevelsChart');
    if (!ctx || typeof Chart === 'undefined') return;
    destroyChart('priceLevels');

    const core = STATE.data.core_portfolio;
    const colors = getChartColors();
    const labels = core.map((s) => `${s.symbol} (฿${fmtPrice(s.latest_price)})`);
    const subtitleEl = document.getElementById('priceChartSubtitle');

    if (STATE.priceChartMode === 'pct') {
      if (subtitleEl) {
        subtitleEl.textContent = 'แสดงระยะห่าง % จากราคาล่าสุด (0%) ของ Stop Loss, ทุนเฉลี่ย 3 ไม้, TP1, TP2 และ Analyst Consensus (ชี้ที่แท่งเพื่อดูราคาบาทจริง)';
      }

      const pctDiff = (target, base) => Number((((target - base) / base) * 100).toFixed(2));

      const slData = core.map((s) => pctDiff(s.trade_plan.stop_loss, s.latest_price));
      const avgData = core.map((s) => pctDiff(s.trade_plan.planned_avg_entry, s.latest_price));
      const tp1Data = core.map((s) => pctDiff(s.trade_plan.take_profit_1, s.latest_price));
      const tp2Data = core.map((s) => pctDiff(s.trade_plan.take_profit_2, s.latest_price));
      const consData = core.map((s) => pctDiff(s.valuation.consensus_target_mean, s.latest_price));

      const rawPrices = [
        core.map((s) => s.trade_plan.stop_loss),
        core.map((s) => s.trade_plan.planned_avg_entry),
        core.map((s) => s.trade_plan.take_profit_1),
        core.map((s) => s.trade_plan.take_profit_2),
        core.map((s) => s.valuation.consensus_target_mean)
      ];

      STATE.charts.priceLevels = new Chart(ctx, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            { label: 'Stop Loss', data: slData, backgroundColor: '#dc2626', borderRadius: 4 },
            { label: 'ทุนเฉลี่ย 3 ไม้', data: avgData, backgroundColor: '#f59e0b', borderRadius: 4 },
            { label: 'Take Profit 1', data: tp1Data, backgroundColor: '#0d9488', borderRadius: 4 },
            { label: 'Take Profit 2', data: tp2Data, backgroundColor: '#059669', borderRadius: 4 },
            { label: 'Consensus Mean', data: consData, backgroundColor: '#2563eb', borderRadius: 4 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: {
              position: 'top',
              labels: { color: colors.text, usePointStyle: true, font: { family: 'Noto Sans Thai', size: 12 } }
            },
            tooltip: {
              backgroundColor: colors.tooltipBg,
              padding: 11,
              bodyFont: { family: 'JetBrains Mono', size: 12 },
              callbacks: {
                label: (item) => {
                  const thb = rawPrices[item.datasetIndex][item.dataIndex];
                  const sign = item.parsed.y > 0 ? '+' : '';
                  return ` ${item.dataset.label}: ฿${fmtPrice(thb)} (${sign}${item.parsed.y.toFixed(2)}%)`;
                }
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: colors.text, font: { family: 'JetBrains Mono', size: 11.5, weight: '600' } }
            },
            y: {
              grid: { color: colors.grid },
              ticks: {
                color: colors.muted,
                callback: (v) => `${v > 0 ? '+' : ''}${v}%`,
                font: { family: 'JetBrains Mono', size: 11 }
              }
            }
          }
        }
      });
    } else {
      if (subtitleEl) {
        subtitleEl.textContent = 'เปรียบเทียบอัตราส่วนผลตอบแทนต่อความเสี่ยง (Risk : Reward) จากทุนเฉลี่ยแผน 3 ไม้ไปยัง TP1, Blended และ TP2';
      }

      STATE.charts.priceLevels = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: core.map((s) => s.symbol),
          datasets: [
            { label: 'R:R (TP1)', data: core.map((s) => s.trade_plan.rr_tp1), backgroundColor: '#0d9488', borderRadius: 5 },
            { label: 'R:R (Blended)', data: core.map((s) => s.trade_plan.rr_blended), backgroundColor: '#2563eb', borderRadius: 5 },
            { label: 'R:R (TP2)', data: core.map((s) => s.trade_plan.rr_tp2), backgroundColor: '#059669', borderRadius: 5 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: {
              position: 'top',
              labels: { color: colors.text, usePointStyle: true, font: { family: 'Noto Sans Thai', size: 12 } }
            },
            tooltip: {
              backgroundColor: colors.tooltipBg,
              padding: 11,
              bodyFont: { family: 'JetBrains Mono', size: 12 },
              callbacks: {
                label: (item) => ` ${item.dataset.label}: ${item.parsed.y.toFixed(2)} : 1`
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: colors.text, font: { family: 'JetBrains Mono', size: 12, weight: '700' } }
            },
            y: {
              beginAtZero: true,
              grid: { color: colors.grid },
              ticks: {
                color: colors.muted,
                callback: (v) => `${v}:1`,
                font: { family: 'JetBrains Mono', size: 11 }
              }
            }
          }
        }
      });
    }
  }

  function initPriceChartToggle() {
    const btns = document.querySelectorAll('.segmented-control .seg-btn');
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.priceChartMode = btn.dataset.mode;
        btns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        renderPriceLevelsChart();
      });
    });
  }

  // ---------- Core Portfolio Table & Cards ----------
  function getSortedCore() {
    const list = [...STATE.data.core_portfolio];
    const key = STATE.sortBy;
    list.sort((a, b) => {
      const getVal = (s) => {
        if (key === 'weight_pct') return s.weight_pct;
        if (key === 'fundamental_score_100') return s.fundamental_score_100;
        if (key === 'regular_dividend_yield_pct') return s.valuation.regular_dividend_yield_pct;
        if (key === 'expected_1y_total_return_pct') return s.valuation.expected_1y_total_return_pct;
        if (key === 'rr_tp2') return s.trade_plan.rr_tp2;
        return s.weight_pct;
      };
      return getVal(b) - getVal(a);
    });
    return list;
  }

  function renderCoreTableAndCards() {
    const core = getSortedCore();
    const cashPct = STATE.data.portfolio_summary.cash_weight_pct;
    const cashThb = STATE.budget * (cashPct / 100);

    // Special Dividend Notice Banner
    const specialRule = (STATE.data.risk_management_rules || []).find((r) => r.includes('ปันผลพิเศษ'));
    const bannerEl = document.getElementById('specialDivBannerText');
    if (bannerEl && specialRule) {
      bannerEl.innerHTML = `<strong>ข้อควรระวังเรื่องปันผลปกติ vs ปันผลพิเศษ:</strong> ${escapeHtml(specialRule.replace(/^หมายเหตุปันผลพิเศษ:\s*/, ''))}`;
    }

    // Table Rows
    const tbody = document.getElementById('coreTableBody');
    const stockRows = core.map((s) => {
      const allocThb = STATE.budget * (s.weight_pct / 100);
      const tp = s.trade_plan;
      const val = s.valuation;
      const specialNote = getSpecialDivNote(s);
      const xdShort = (s.xd_window || '').split('(')[0].trim();

      const tranchesHtml = tp.entry_tranches.map((tr) => {
        const trThb = allocThb * (tr.allocation_pct / 100);
        return `
          <div class="tranche-mini-item">
            <span class="num">ไม้ ${tr.tranche} (${tr.allocation_pct}%): <strong>${fmtPrice(tr.price_zone[0])}–${fmtPrice(tr.price_zone[1])}</strong></span>
            <span class="num text-muted">${fmtThb(trThb)}</span>
          </div>
        `;
      }).join('');

      return `
        <tr class="stock-row" data-symbol="${escapeHtml(s.symbol)}">
          <td>
            <div class="sym-cell">
              <span class="sym-code">${escapeHtml(s.symbol)}</span>
              <span class="sym-pillar">${escapeHtml(s.pillar)}</span>
              <span class="text-muted" style="font-size:0.74rem">${escapeHtml(s.name_th)}</span>
            </div>
          </td>
          <td class="num-col">
            <div class="num" style="font-weight:700;font-size:0.95rem">${s.weight_pct}%</div>
            <div class="num text-muted" style="font-size:0.8rem">${fmtThb(allocThb)}</div>
          </td>
          <td class="num-col">
            <span class="score-pill">${s.fundamental_score_100.toFixed(1)}</span>
            <div class="text-muted" style="font-size:0.72rem;margin-top:3px">อันดับ #${s.fundamental_rank}</div>
          </td>
          <td class="num-col">
            <div class="num" style="font-weight:700">฿${fmtPrice(s.latest_price)}</div>
            <span class="trend-badge ${getTrendClass(s.trend_status)}">${escapeHtml(s.trend_status)}</span>
            <div class="num text-muted" style="font-size:0.72rem;margin-top:2px">RSI ${s.indicators.rsi14.toFixed(1)}</div>
          </td>
          <td class="num-col">
            <div class="num" style="font-size:0.78rem">P/E: ${fmtRatio(val.pe_set)}</div>
            <div class="num" style="font-size:0.78rem">Fwd: ${fmtRatio(val.forward_pe_yf)}</div>
            <div class="num" style="font-size:0.78rem;font-weight:700">P/BV: ${fmtRatio(val.pbv_set)}</div>
          </td>
          <td class="num-col">
            <div class="num text-emerald" style="font-weight:700">${fmtPct(val.regular_dividend_yield_pct)}</div>
            ${specialNote ? `<div class="div-warn-badge" title="${escapeHtml(specialNote)}">⚠️ ไม่รวมปันผลพิเศษ</div>` : ''}
            <div class="text-muted" style="font-size:0.73rem;margin-top:4px">${escapeHtml(xdShort)}</div>
          </td>
          <td>
            <div class="tranche-mini-list">
              ${tranchesHtml}
              <div class="num text-muted" style="font-size:0.72rem;padding-left:2px">ทุนเฉลี่ยแผน: <strong>฿${fmtPrice(tp.planned_avg_entry)}</strong></div>
            </div>
          </td>
          <td class="num-col">
            <div class="num text-rose" style="font-weight:700;font-size:0.8rem">SL ${fmtPrice(tp.stop_loss)} (${fmtPct(tp.risk_from_avg_entry_pct)})</div>
            <div class="num text-emerald" style="font-size:0.79rem;margin-top:3px">TP1 ${fmtPrice(tp.take_profit_1)}</div>
            <div class="num text-emerald" style="font-weight:700;font-size:0.79rem">TP2 ${fmtPrice(tp.take_profit_2)}</div>
          </td>
          <td class="num-col">
            <div class="num" style="font-weight:800;font-size:0.92rem;color:var(--primary)">${tp.rr_tp2.toFixed(2)}:1</div>
            <div class="num text-muted" style="font-size:0.72rem">TP1 ${tp.rr_tp1.toFixed(2)}:1</div>
            <div class="num text-emerald" style="font-size:0.73rem;margin-top:2px">TR ${fmtPct(val.expected_1y_total_return_pct, true)}</div>
          </td>
          <td class="action-col">
            <button type="button" class="btn-detail" data-open-drawer="${escapeHtml(s.symbol)}">ดูแผน &amp; กราฟ</button>
          </td>
        </tr>
      `;
    }).join('');

    const cashRow = `
      <tr class="cash-row">
        <td>
          <div class="sym-cell">
            <span class="sym-code" style="color:var(--text-muted)">CASH</span>
            <span class="sym-pillar">เงินสดสำรองเชิงกลยุทธ์ (Tactical Cash)</span>
          </div>
        </td>
        <td class="num-col">
          <div class="num" style="font-weight:700;font-size:0.95rem">${cashPct}%</div>
          <div class="num text-muted" style="font-size:0.8rem">${fmtThb(cashThb)}</div>
        </td>
        <td class="num-col text-muted">—</td>
        <td class="num-col text-muted">สภาพคล่อง</td>
        <td class="num-col text-muted">—</td>
        <td class="num-col text-muted">กันกระแทกพอร์ต</td>
        <td colspan="3" style="font-size:0.8rem;color:var(--text-secondary)">
          ปรับสัดส่วน 10%–40% อัตโนมัติตามระดับดัชนี SET (ปัจจุบัน SET 1,467.22 → คงเงินสด 15% รอจังหวะย่อซื้อหรือดึง Watchlist)
        </td>
        <td class="action-col"><a href="#risk-roadmap" class="btn-detail" style="text-decoration:none">ดูนโยบาย</a></td>
      </tr>
    `;

    tbody.innerHTML = stockRows + cashRow;

    // Bind row click & button click
    tbody.querySelectorAll('tr.stock-row').forEach((tr) => {
      tr.addEventListener('click', () => openDrawer(tr.dataset.symbol));
    });
    tbody.querySelectorAll('[data-open-drawer]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openDrawer(btn.dataset.openDrawer);
      });
    });

    // Core Quick Cards Grid
    const cardsGrid = document.getElementById('coreCardsGrid');
    cardsGrid.innerHTML = core.map((s) => {
      const allocThb = STATE.budget * (s.weight_pct / 100);
      const tp = s.trade_plan;
      const val = s.valuation;
      const specialNote = getSpecialDivNote(s);

      return `
        <article class="stock-card">
          <div class="stock-card-head">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <strong class="sym-code" style="font-size:1.1rem">${escapeHtml(s.symbol)}</strong>
                <span class="score-pill">${s.weight_pct}% · ${fmtThb(allocThb)}</span>
                <span class="trend-badge ${getTrendClass(s.trend_status)}">${escapeHtml(s.trend_status)}</span>
              </div>
              <div class="text-muted" style="font-size:0.78rem;margin-top:2px">${escapeHtml(s.name_th)}</div>
            </div>
            <div class="num" style="text-align:right">
              <div style="font-weight:800;font-size:1.02rem">฿${fmtPrice(s.latest_price)}</div>
              <div style="font-size:0.72rem;color:var(--emerald)">เป้า ${fmtPrice(val.consensus_target_mean)} (${fmtPct(val.consensus_upside_pct, true)})</div>
            </div>
          </div>

          <div class="stock-card-metrics">
            <div class="metric-mini">
              <span>ปันผลปกติ</span>
              <strong class="num text-emerald">${fmtPct(val.regular_dividend_yield_pct)}</strong>
            </div>
            <div class="metric-mini">
              <span>ทุนเฉลี่ยแผน</span>
              <strong class="num">฿${fmtPrice(tp.planned_avg_entry)}</strong>
            </div>
            <div class="metric-mini">
              <span>Stop Loss / R:R</span>
              <strong class="num text-rose">฿${fmtPrice(tp.stop_loss)} · ${tp.rr_tp2.toFixed(1)}x</strong>
            </div>
          </div>

          ${specialNote ? `<div class="div-warn-badge" style="white-space:normal">⚠️ ไม่รวมปันผลพิเศษ — ใช้ Regular Yield ${fmtPct(val.regular_dividend_yield_pct)} เท่านั้น</div>` : ''}

          <div class="tranche-bars">
            ${tp.entry_tranches.map((tr) => {
              const trThb = allocThb * (tr.allocation_pct / 100);
              return `
                <div class="tranche-bar-row">
                  <span class="num">ไม้ ${tr.tranche} (${tr.allocation_pct}%): <strong>฿${fmtPrice(tr.price_zone[0])}–${fmtPrice(tr.price_zone[1])}</strong></span>
                  <strong class="num" style="color:var(--primary)">${fmtThb(trThb)}</strong>
                </div>
              `;
            }).join('')}
          </div>

          <p class="stock-card-rationale">${escapeHtml(s.pm_rationale)}</p>

          <button type="button" class="btn-detail" style="width:100%;padding:9px" data-card-drawer="${escapeHtml(s.symbol)}">
            ดูแผนละเอียด · Catalysts · กราฟ 6 เดือน →
          </button>
        </article>
      `;
    }).join('');

    cardsGrid.querySelectorAll('[data-card-drawer]').forEach((btn) => {
      btn.addEventListener('click', () => openDrawer(btn.dataset.cardDrawer));
    });
  }

  // ---------- Watchlist & Excluded ----------
  function renderWatchlistAndExcluded() {
    const renderCompareCard = (s, isExcluded) => {
      const val = s.valuation;
      const risk = s.risk_profile;
      const specialNote = getSpecialDivNote(s);
      return `
        <article class="compare-card">
          <div class="stock-card-head">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <strong class="sym-code" style="font-size:1.1rem">${escapeHtml(s.symbol)}</strong>
                <span class="score-pill">คะแนน ${s.fundamental_score_100.toFixed(1)} (#${s.fundamental_rank})</span>
                <span class="trend-badge ${getTrendClass(s.trend_status)}">${escapeHtml(s.trend_status)}</span>
              </div>
              <div class="text-muted" style="font-size:0.79rem;margin-top:2px">${escapeHtml(s.name_th)} · ${escapeHtml(s.pillar)}</div>
            </div>
            <div class="num" style="text-align:right">
              <div style="font-weight:800;font-size:1.02rem">฿${fmtPrice(s.latest_price)}</div>
              <div style="font-size:0.73rem;color:var(--text-muted)">RSI ${s.indicators.rsi14.toFixed(1)}</div>
            </div>
          </div>

          <div class="compare-stats-row">
            <div class="metric-mini">
              <span>ปันผลปกติ</span>
              <strong class="num text-emerald">${fmtPct(val.regular_dividend_yield_pct)}</strong>
            </div>
            <div class="metric-mini">
              <span>Upside เป้า</span>
              <strong class="num text-blue">${fmtPct(val.consensus_upside_pct, true)}</strong>
            </div>
            <div class="metric-mini">
              <span>Vol / MDD 6M</span>
              <strong class="num text-rose">${risk.volatility_6m_ann_pct.toFixed(1)}% / ${risk.max_drawdown_6m_pct.toFixed(1)}%</strong>
            </div>
            <div class="metric-mini">
              <span>Beta (Downside)</span>
              <strong class="num">${risk.beta_set_official.toFixed(2)} (${risk.downside_beta_6m_vs_set.toFixed(2)})</strong>
            </div>
          </div>

          ${specialNote ? `<div class="div-warn-badge" style="white-space:normal">⚠️ หมายเหตุปันผลพิเศษ: ${escapeHtml(specialNote)}</div>` : ''}

          <div class="trigger-box ${isExcluded ? 'trigger-box-rose' : ''}">
            <strong>${isExcluded ? 'เหตุผลที่คัดออก:' : 'เหตุผล PM & เงื่อนไขดึงเข้าพอร์ต:'}</strong>
            ${escapeHtml(s.pm_rationale)}
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <span class="text-muted" style="font-size:0.78rem">จังหวะเทคนิค: ${escapeHtml(s.entry_timing)}</span>
            <button type="button" class="btn-detail" data-compare-drawer="${escapeHtml(s.symbol)}">ดูกราฟ 6M &amp; ข้อมูลเต็ม →</button>
          </div>
        </article>
      `;
    };

    const watchEl = document.getElementById('watchlistGrid');
    watchEl.innerHTML = STATE.data.watchlist.map((s) => renderCompareCard(s, false)).join('');

    const exclEl = document.getElementById('excludedGrid');
    exclEl.innerHTML = STATE.data.excluded.map((s) => renderCompareCard(s, true)).join('');

    document.querySelectorAll('[data-compare-drawer]').forEach((btn) => {
      btn.addEventListener('click', () => openDrawer(btn.dataset.compareDrawer));
    });
  }

  // ---------- Cash Policy, Risk Rules, Roadmap, XD Calendar ----------
  function renderCashPolicy() {
    const container = document.getElementById('cashPolicyList');
    const policies = STATE.data.dynamic_cash_policy || [];

    const calcRangeThb = (pctStr) => {
      const nums = (pctStr.match(/\d+/g) || []).map(Number);
      if (nums.length === 1) return fmtThb(STATE.budget * (nums[0] / 100));
      if (nums.length >= 2) return `${fmtThb(STATE.budget * (nums[0] / 100))} – ${fmtThb(STATE.budget * (nums[1] / 100))}`;
      return '';
    };

    container.innerHTML = policies.map((p) => {
      const isCurrent = p.regime.includes('ปัจจุบัน');
      return `
        <div class="cash-regime-card ${isCurrent ? 'is-current' : ''}">
          <div class="cash-regime-top">
            <span class="cash-regime-title">
              ${isCurrent ? '📍 ' : ''}${escapeHtml(p.regime)}
            </span>
            <span class="cash-target-pill">
              เงินสด ${escapeHtml(p.target_cash_pct)} · ${calcRangeThb(p.target_cash_pct)}
            </span>
          </div>
          <p class="cash-regime-action">${escapeHtml(p.action)}</p>
        </div>
      `;
    }).join('');
  }

  function renderRiskRulesAndRoadmap() {
    const rulesEl = document.getElementById('riskRulesList');
    rulesEl.innerHTML = (STATE.data.risk_management_rules || []).map((rule, idx) => {
      const isSpecial = rule.includes('ปันผลพิเศษ');
      return `
        <li class="risk-rule-item ${isSpecial ? 'is-special' : ''}">
          <span class="rule-num">${idx + 1}</span>
          <span>${escapeHtml(rule)}</span>
        </li>
      `;
    }).join('');

    const roadmapEl = document.getElementById('roadmapGrid');
    roadmapEl.innerHTML = (STATE.data.execution_roadmap_6m || []).map((step) => `
      <div class="timeline-step">
        <span class="timeline-period">${escapeHtml(step.period)}</span>
        <p class="timeline-focus">${escapeHtml(step.focus)}</p>
      </div>
    `).join('');

    // XD Calendar grouped by expected month (Feb / Mar / Apr / May)
    const buckets = [
      { key: 'ก.พ.', title: 'กุมภาพันธ์ 2570', stocks: [] },
      { key: 'มี.ค.', title: 'มีนาคม 2570', stocks: [] },
      { key: 'เม.ย.', title: 'เมษายน 2570', stocks: [] },
      { key: 'พ.ค.', title: 'พฤษภาคม 2570', stocks: [] }
    ];

    STATE.data.core_portfolio.forEach((s) => {
      const xd = s.xd_window || '';
      const found = buckets.find((b) => xd.includes(b.key));
      if (found) found.stocks.push(s);
    });

    const xdEl = document.getElementById('xdCalendarGrid');
    xdEl.innerHTML = buckets.map((b) => `
      <div class="xd-month-card">
        <div class="xd-month-title">📅 ${escapeHtml(b.title)}</div>
        ${b.stocks.map((s) => `
          <div class="xd-stock-entry">
            <div class="xd-stock-head">
              <strong class="num" style="color:var(--primary)">${escapeHtml(s.symbol)} (${s.weight_pct}%)</strong>
              <span class="num text-emerald" style="font-weight:700">${fmtPct(s.valuation.regular_dividend_yield_pct)}</span>
            </div>
            <span class="text-muted" style="font-size:0.75rem">${escapeHtml(s.xd_window)}</span>
          </div>
        `).join('')}
      </div>
    `).join('');
  }

  // ---------- Macro, Glossary, Sources, Team ----------
  function renderMacroAndReferences() {
    const m = STATE.data.macro_backdrop;
    const macroCards = [
      {
        kicker: 'อัตราดอกเบี้ยนโยบาย (กนง.)',
        big: `${m.policy_rate.current_rate_pct.toFixed(2)}%`,
        desc: `${m.policy_rate.last_decision} ประชุมรอบถัดไป: ${m.policy_rate.next_meeting_date}`,
        source: m.policy_rate.stance
      },
      {
        kicker: 'คาดการณ์ GDP & เงินเฟ้อไทย',
        big: `GDP ${m.gdp_forecast.year_2026_pct}% / ${m.gdp_forecast.year_2027_pct}%`,
        desc: `ปี 2569 โต ${m.gdp_forecast.year_2026_pct}% · ปี 2570 โต ${m.gdp_forecast.year_2027_pct}% | เงินเฟ้อทั่วไป ${m.inflation.headline_2026_pct}% → ${m.inflation.headline_2027_pct}% (กรอบเป้า ${m.inflation.target_range_pct}%)`,
        source: m.gdp_forecast.source
      },
      {
        kicker: 'คำขอ BOI FDI & Data Center (9M/69)',
        big: `+${m.fdi_and_data_center.boi_9m2026_fdi_yoy_pct}% YoY`,
        desc: `FDI ${m.fdi_and_data_center.boi_9m2026_fdi_thb_trillion} ล้านล้านบาท (รวม ${m.fdi_and_data_center.boi_9m2026_total_applications_thb_trillion} ล้านล้านบาท, ${m.fdi_and_data_center.boi_9m2026_projects.toLocaleString('th-TH')} โครงการ) · ดิจิทัล/Data Center ${m.fdi_and_data_center.boi_9m2026_digital_sector_thb_trillion} ล้านล้านบาท`,
        source: m.fdi_and_data_center.source
      },
      {
        kicker: 'นักท่องเที่ยวต่างชาติ (YTD 28 พ.ย. 69)',
        big: `${m.tourism.ytd_arrivals_million} ล้านคน`,
        desc: `${fmtPct(m.tourism.ytd_yoy_pct, true)} YoY (เป้าปี 2569 ปรับเป็น ${m.tourism.full_year_2026_adjusted_target_million} ล้านคน) เน้นกลุ่มใช้จ่ายสูง Medical/Wellness หนุน BDMS & CPN`,
        source: m.tourism.source
      }
    ];

    document.getElementById('macroGrid').innerHTML = macroCards.map((c) => `
      <article class="macro-card">
        <span class="macro-kicker">${escapeHtml(c.kicker)}</span>
        <div class="macro-big num">${escapeHtml(c.big)}</div>
        <p class="macro-desc">${escapeHtml(c.desc)}</p>
        <span class="macro-source">${escapeHtml(c.source)}</span>
      </article>
    `).join('');

    document.getElementById('macroRisksList').innerHTML = (m.key_risks || [])
      .map((r) => `<li>${escapeHtml(r)}</li>`)
      .join('');

    document.getElementById('glossaryGrid').innerHTML = (STATE.data.glossary_th || [])
      .map((g) => `
        <div class="glossary-item">
          <div class="glossary-term">${escapeHtml(g.term)}</div>
          <p class="glossary-meaning">${escapeHtml(g.meaning)}</p>
        </div>
      `).join('');

    document.getElementById('sourcesList').innerHTML = (STATE.data.sources || [])
      .map((src) => `
        <li class="source-item">
          <a class="source-link" href="${escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(src.name)} ↗</a>
          <p class="source-scope">${escapeHtml(src.scope)}</p>
        </li>
      `).join('');

    document.getElementById('teamList').innerHTML = (STATE.data.metadata.team || [])
      .map((t) => `
        <li class="team-item">
          <div class="team-role">${escapeHtml(t.role)}</div>
          <p class="team-resp">${escapeHtml(t.responsibility)}</p>
        </li>
      `).join('');
  }

  // ---------- Stock Detail Drawer + 6M Individual Chart ----------
  function openDrawer(symbol, isRefresh = false) {
    const stock = getAllStocks().find((s) => s.symbol === symbol);
    if (!stock) return;

    STATE.activeDrawerSymbol = symbol;

    const drawer = document.getElementById('stockDrawer');
    const backdrop = document.getElementById('drawerBackdrop');
    const tp = stock.trade_plan;
    const val = stock.valuation;
    const ind = stock.indicators;
    const risk = stock.risk_profile;
    const allocThb = stock.weight_pct > 0 ? STATE.budget * (stock.weight_pct / 100) : 0;
    const specialNote = getSpecialDivNote(stock);

    const roleLabel = stock.role === 'core'
      ? `Core ${stock.weight_pct}% (${fmtThb(allocThb)})`
      : stock.role === 'watchlist'
        ? 'Watchlist (0%)'
        : 'Excluded (0%)';

    document.getElementById('drawerBadges').innerHTML = `
      <span class="score-pill">${escapeHtml(roleLabel)}</span>
      <span class="score-pill">คะแนนพื้นฐาน ${stock.fundamental_score_100.toFixed(1)} (#${stock.fundamental_rank})</span>
      <span class="trend-badge ${getTrendClass(stock.trend_status)}">${escapeHtml(stock.trend_status)}</span>
    `;
    document.getElementById('drawerTitle').textContent = `${stock.symbol} — ${stock.name_th}`;
    document.getElementById('drawerSubtitle').textContent = `${stock.name_en} · ${stock.sector_set} · ${stock.pillar}`;

    const trancheRows = tp.entry_tranches.map((tr) => {
      const trThb = allocThb > 0 ? allocThb * (tr.allocation_pct / 100) : null;
      const estShares = trThb && tr.midpoint ? Math.floor(trThb / tr.midpoint) : null;
      return `
        <tr>
          <td class="num"><strong>ไม้ ${tr.tranche}</strong> (${tr.allocation_pct}%)</td>
          <td class="num">฿${fmtPrice(tr.price_zone[0])} – ฿${fmtPrice(tr.price_zone[1])}</td>
          <td class="num">${trThb !== null ? `<strong>${fmtThb(trThb)}</strong>${estShares !== null ? `<div class="text-muted" style="font-size:0.7rem">~${estShares.toLocaleString('th-TH')} หุ้น</div>` : ''}` : '—'}</td>
          <td>${escapeHtml(tr.note)}</td>
        </tr>
      `;
    }).join('');

    const wri = stock.wacc_roi_indicators || null;
    const isBank = !!(wri && wri.is_bank);
    const wr = wri?.wacc_and_roic || null;
    const roiPlan = wri?.roi_plan_6m_and_1y || null;
    const ki = wri?.key_indicators || null;
    const fmtNullBank = (v, formatter) => {
      if (v === null || v === undefined) return isBank ? 'N/A (Bank)' : '—';
      return formatter(v);
    };

    const waccDrawerHtml = wri && wr && roiPlan && ki ? `
      <!-- WACC / Ke, Economic Spread & Expected ROI -->
      <div class="drawer-section">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <h3 class="drawer-section-title" style="margin:0">${isBank ? 'Cost of Equity (Ke), ROE Spread &amp; Expected ROI' : 'WACC, ROIC Spread &amp; Expected ROI'}</h3>
          ${isBank ? '<span class="bank-badge">Bank Model (ไม่ใช้ WACC/ROIC)</span>' : `<span class="score-pill">${escapeHtml(wr.economic_spread_basis || 'ROIC − WACC')}</span>`}
        </div>
        <div class="drawer-kv-grid">
          ${isBank ? `
            <div class="drawer-kv"><span>Cost of Equity (Ke)</span><strong class="num">${fmtPct(wr.ke_pct)}</strong></div>
            <div class="drawer-kv"><span>ROE (TTM)</span><strong class="num text-emerald">${fmtPct(wr.roe_pct)}</strong></div>
            <div class="drawer-kv"><span>Economic Spread (ROE − Ke)</span><strong class="num ${wr.economic_spread_pct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(wr.economic_spread_pct, true)}</strong></div>
          ` : `
            <div class="drawer-kv"><span>WACC (Ke ${fmtPct(wr.ke_pct)} · Kd ${fmtPct(wr.kd_after_tax_pct)})</span><strong class="num">${fmtPct(wr.wacc_pct)}</strong></div>
            <div class="drawer-kv"><span>ROIC (TTM)</span><strong class="num text-emerald">${fmtPct(wr.roic_pct)}</strong></div>
            <div class="drawer-kv"><span>Economic Spread (ROIC − WACC)</span><strong class="num ${wr.economic_spread_pct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(wr.economic_spread_pct, true)}</strong></div>
          `}
          <div class="drawer-kv"><span>Expected ROI @ TP1 (+6M XD)</span><strong class="num text-emerald">${fmtPct(roiPlan.expected_roi_tp1_with_6m_xd_pct, true)}</strong></div>
          <div class="drawer-kv"><span>Expected ROI @ TP2 (+6M XD)</span><strong class="num text-emerald">${fmtPct(roiPlan.expected_roi_tp2_with_6m_xd_pct, true)}</strong></div>
          <div class="drawer-kv"><span>Blended 6M / 1Y Plan ROI</span><strong class="num text-blue">${fmtPct(roiPlan.expected_roi_blended_50_50_with_6m_xd_pct, true)} / ${fmtPct(roiPlan.expected_1y_roi_from_avg_cost_pct, true)}</strong></div>
        </div>
        <p style="margin:9px 0 0;font-size:0.76rem;color:var(--text-muted)">${escapeHtml(wr.methodology_note || '')}</p>
        ${(wri.analyst_notes || []).length ? `<p style="margin:6px 0 0;font-size:0.78rem;color:var(--text-secondary)"><strong>หมายเหตุนักวิเคราะห์:</strong> ${escapeHtml(wri.analyst_notes.join(' '))}</p>` : ''}
      </div>

      <!-- Fundamental Key Indicators -->
      <div class="drawer-section">
        <h3 class="drawer-section-title">Fundamental Key Indicators (งบ TTM)</h3>
        <div class="drawer-kv-grid">
          <div class="drawer-kv"><span>ROE / ROA</span><strong class="num">${fmtNullBank(ki.roe_pct, fmtPct)} / ${fmtNullBank(ki.roa_pct, fmtPct)}</strong></div>
          <div class="drawer-kv"><span>Gross Margin</span><strong class="num">${fmtNullBank(ki.gross_margin_pct, fmtPct)}</strong></div>
          <div class="drawer-kv"><span>Operating / Net Margin</span><strong class="num">${fmtNullBank(ki.operating_margin_pct, fmtPct)} / ${fmtNullBank(ki.net_profit_margin_pct, fmtPct)}</strong></div>
          <div class="drawer-kv"><span>D/E / Net Debt÷EBITDA</span><strong class="num">${fmtNullBank(ki.debt_to_equity_x, fmtRatio)} / ${fmtNullBank(ki.net_debt_to_ebitda_x, fmtRatio)}</strong></div>
          <div class="drawer-kv"><span>EV/EBITDA / FCF Yield</span><strong class="num">${fmtNullBank(ki.ev_to_ebitda_x, fmtRatio)} / ${fmtNullBank(ki.fcf_yield_pct, fmtPct)}</strong></div>
          <div class="drawer-kv"><span>Payout Ratio / Mkt Cap</span><strong class="num">${fmtNullBank(ki.payout_ratio_pct, fmtPct)} / ${val.market_cap_bn_thb ? `${val.market_cap_bn_thb.toFixed(1)}B` : '—'}</strong></div>
        </div>
        ${ki.null_fields_reason ? `<p style="margin:8px 0 0;font-size:0.75rem;color:var(--text-muted)">${escapeHtml(ki.null_fields_reason)}</p>` : ''}
      </div>
    ` : '';

    const fp = stock.financial_projection || null;
    const projDrawerHtml = fp ? (() => {
      const ttm = fp.baseline_ttm_q3_2026_actual;
      const fy26 = fp.baseline_fy2026e_consensus;
      const pw = fp.probability_weighted_summary_25_50_25;
      const scKeys = [
        { key: 'bull', tag: 'ดี (Bull 25%)', cls: 'text-emerald', rowCls: 'proj-row-bull' },
        { key: 'base', tag: 'กลาง (Base 50%)', cls: 'text-blue', rowCls: 'proj-row-base' },
        { key: 'bear', tag: 'แย่ (Bear 25%)', cls: 'text-rose', rowCls: 'proj-row-bear' }
      ];
      const rows = scKeys.map(({ key, tag, cls, rowCls }) => {
        const sc = fp.scenarios[key];
        const f = sc.fy2027e_financials;
        const v = sc.valuation_and_roi;
        return `
          <tr class="${rowCls}">
            <td><strong class="${cls}">${tag}</strong></td>
            <td class="num">${fmtPct(f.revenue_growth_yoy_vs_fy26e_pct, true)}</td>
            <td class="num">${Math.round(f.net_income_thb_m).toLocaleString('th-TH')}</td>
            <td class="num">${fmtPrice(f.eps_thb)}</td>
            <td class="num">${fmtPct(f.net_margin_pct)} / ${fmtPct(f.roe_pct)}</td>
            <td class="num">฿${fmtPrice(f.regular_dps_thb)}</td>
            <td class="num">${v.target_pe_fy27e_x.toFixed(1)}x / ${v.target_pbv_fy27e_x.toFixed(2)}x</td>
            <td class="num"><strong>฿${fmtPrice(v.target_fair_value_thb)}</strong></td>
            <td class="num ${v.expected_roi_from_3tranche_cost_pct >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(v.expected_roi_from_3tranche_cost_pct, true)}</strong></td>
          </tr>
        `;
      }).join('');
      const driverNotes = scKeys.map(({ key, tag, cls }) => {
        const kd = fp.scenarios[key].key_drivers;
        return `<li><strong class="${cls}">${tag}:</strong> ${escapeHtml(kd.growth_driver)} · ${escapeHtml(kd.margin_driver)} · ${escapeHtml(kd.multiple_driver)}</li>`;
      }).join('');
      return `
        <!-- FY2027E Financial Projection (Bull / Base / Bear) -->
        <div class="drawer-section">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
            <h3 class="drawer-section-title" style="margin:0">Financial Projection ปี 2570 (ดี / ปานกลาง / แย่)</h3>
            <span class="score-pill">ถ่วงน้ำหนัก 25/50/25: ฿${fmtPrice(pw.expected_fair_value_thb)} (${fmtPct(pw.expected_roi_from_3tranche_cost_pct, true)})</span>
          </div>
          <p style="margin:0 0 10px;font-size:0.76rem;color:var(--text-muted)">
            <strong>ฐาน TTM:</strong> ${escapeHtml(fp.revenue_metric_label_th)} ${fmtMillions(ttm.revenue_or_operating_income_thb_m)}, กำไร ${fmtMillions(ttm.net_income_thb_m)}, EPS ฿${fmtPrice(ttm.eps_thb)} ·
            <strong>FY2026E:</strong> ${fmtMillions(fy26.revenue_or_operating_income_thb_m)}, กำไร ${fmtMillions(fy26.net_income_thb_m)}, EPS ฿${fmtPrice(fy26.eps_thb)}
          </p>
          <div class="table-wrap" style="margin-bottom:10px">
            <table class="drawer-proj-table">
              <thead>
                <tr>
                  <th>สถานการณ์</th>
                  <th>Rev YoY</th>
                  <th>กำไร (ลบ.)</th>
                  <th>EPS (฿)</th>
                  <th>NPM / ROE</th>
                  <th>DPS ปกติ</th>
                  <th>P/E · P/BV</th>
                  <th>เป้าปี 70</th>
                  <th>ROI 3 ไม้</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
          <ul class="drawer-list" style="font-size:0.78rem">${driverNotes}</ul>
          ${ttm.note ? `<p style="margin:8px 0 0;font-size:0.74rem;color:var(--text-muted)">${escapeHtml(ttm.note)}</p>` : ''}
        </div>
      `;
    })() : '';

    document.getElementById('drawerBody').innerHTML = `
      <!-- 6M Price Chart -->
      <div class="drawer-section">
        <h3 class="drawer-section-title">กราฟราคาปิดย้อนหลัง 6 เดือน (126 วันทำการ) + แนวแผนเทรด</h3>
        <div class="chart-box chart-box-sm">
          <canvas id="drawerStockChart" aria-label="กราฟราคา 6 เดือนของ ${escapeHtml(stock.symbol)}"></canvas>
        </div>
      </div>

      <!-- Price Ladder -->
      <div class="drawer-section">
        <h3 class="drawer-section-title">กรอบราคาสำคัญ (บาท/หุ้น)</h3>
        <div class="price-ladder">
          <div class="ladder-stop">
            <span>Stop Loss</span>
            <strong class="num text-rose">฿${fmtPrice(tp.stop_loss)}</strong>
            <span class="num">${fmtPct(tp.risk_from_avg_entry_pct)}</span>
          </div>
          <div class="ladder-stop">
            <span>ทุนเฉลี่ยแผน</span>
            <strong class="num text-amber">฿${fmtPrice(tp.planned_avg_entry)}</strong>
            <span>3 ไม้</span>
          </div>
          <div class="ladder-stop" style="border-color:var(--primary)">
            <span>ราคาล่าสุด</span>
            <strong class="num">฿${fmtPrice(stock.latest_price)}</strong>
            <span>${fmtShortDate(stock.price_date)}</span>
          </div>
          <div class="ladder-stop">
            <span>TP1</span>
            <strong class="num text-emerald">฿${fmtPrice(tp.take_profit_1)}</strong>
            <span class="num">R:R ${tp.rr_tp1.toFixed(2)}</span>
          </div>
          <div class="ladder-stop">
            <span>TP2</span>
            <strong class="num text-emerald">฿${fmtPrice(tp.take_profit_2)}</strong>
            <span class="num">R:R ${tp.rr_tp2.toFixed(2)}</span>
          </div>
          <div class="ladder-stop">
            <span>Consensus</span>
            <strong class="num text-blue">฿${fmtPrice(val.consensus_target_mean)}</strong>
            <span class="num">${fmtPct(val.consensus_upside_pct, true)}</span>
          </div>
        </div>
      </div>

      <!-- Special Dividend Warning if applicable -->
      ${specialNote ? `
        <div class="notice-banner notice-amber">
          <span class="notice-icon">⚠️</span>
          <div><strong>หมายเหตุปันผลพิเศษ (${escapeHtml(stock.symbol)}):</strong> ${escapeHtml(specialNote)}</div>
        </div>
      ` : ''}

      <!-- 3-Tranche Plan -->
      <div class="drawer-section">
        <h3 class="drawer-section-title">แผนเข้าซื้อ 3 ไม้ ${allocThb > 0 ? `(วงเงิน ${fmtThb(allocThb)} จากงบ ${fmtThb(STATE.budget)})` : '(ยังไม่ได้จัดสรรน้ำหนัก)'}</h3>
        <p style="margin:0 0 10px;font-size:0.8rem;color:var(--text-muted)">
          <strong>จังหวะเข้าซื้อ:</strong> ${escapeHtml(stock.entry_timing)} · <strong>สถานะเทรนด์:</strong> ${escapeHtml(stock.trend_label_th)}
        </p>
        <div class="table-wrap">
          <table class="drawer-tranche-table">
            <thead>
              <tr>
                <th>ไม้ / สัดส่วน</th>
                <th>โซนราคา</th>
                <th>วงเงิน / หุ้นโดยประมาณ</th>
                <th>เงื่อนไข / แนวรับ</th>
              </tr>
            </thead>
            <tbody>${trancheRows}</tbody>
          </table>
        </div>
        <div style="margin-top:10px;font-size:0.79rem;color:var(--text-secondary);display:flex;flex-direction:column;gap:4px">
          <div><strong class="text-rose">เกณฑ์ Stop Loss (฿${fmtPrice(tp.stop_loss)}):</strong> ${escapeHtml(tp.stop_loss_basis)}</div>
          <div><strong class="text-emerald">TP1 (฿${fmtPrice(tp.take_profit_1)}):</strong> ${escapeHtml(tp.take_profit_1_basis)}</div>
          <div><strong class="text-emerald">TP2 (฿${fmtPrice(tp.take_profit_2)}):</strong> ${escapeHtml(tp.take_profit_2_basis)}</div>
        </div>
      </div>

      <!-- Valuation, Technical & Risk Grid -->
      <div class="drawer-section">
        <h3 class="drawer-section-title">ข้อมูล Valuation · ปันผล · เทคนิคและความเสี่ยง</h3>
        <div class="drawer-kv-grid">
          <div class="drawer-kv"><span>P/E (SET) / Fwd P/E</span><strong class="num">${fmtRatio(val.pe_set)} / ${fmtRatio(val.forward_pe_yf)}</strong></div>
          <div class="drawer-kv"><span>P/BV (SET)</span><strong class="num">${fmtRatio(val.pbv_set)}</strong></div>
          <div class="drawer-kv"><span>ปันผลปกติ (Regular)</span><strong class="num text-emerald">${fmtPct(val.regular_dividend_yield_pct)}</strong></div>
          <div class="drawer-kv"><span>Total Return 12M</span><strong class="num text-emerald">${fmtPct(val.expected_1y_total_return_pct, true)}</strong></div>
          <div class="drawer-kv"><span>EMA 20 / 50 / 200</span><strong class="num" style="font-size:0.8rem">${fmtPrice(ind.ema20)} / ${fmtPrice(ind.ema50)} / ${fmtPrice(ind.ema200)}</strong></div>
          <div class="drawer-kv"><span>RSI14 / ATR14 (฿ · %)</span><strong class="num">${ind.rsi14.toFixed(2)} / ${fmtPrice(ind.c2c_atr14)} (${ind.c2c_atr14_pct.toFixed(2)}%)</strong></div>
          <div class="drawer-kv"><span>MACD / Sig / Hist</span><strong class="num" style="font-size:0.78rem">${ind.macd_12_26.toFixed(2)} / ${ind.macd_signal_9.toFixed(2)} / ${ind.macd_histogram.toFixed(2)}</strong></div>
          <div class="drawer-kv"><span>Bollinger (Lower – Upper)</span><strong class="num" style="font-size:0.8rem">${fmtPrice(ind.bb20_lower)} – ${fmtPrice(ind.bb20_upper)}</strong></div>
          <div class="drawer-kv"><span>Vol 6M / MDD 6M</span><strong class="num text-rose">${risk.volatility_6m_ann_pct.toFixed(1)}% / ${risk.max_drawdown_6m_pct.toFixed(1)}%</strong></div>
          <div class="drawer-kv"><span>Beta / Downside Beta</span><strong class="num">${risk.beta_set_official.toFixed(2)} / ${risk.downside_beta_6m_vs_set.toFixed(2)}</strong></div>
          <div class="drawer-kv"><span>ผลตอบแทน 6M / 1Y</span><strong class="num">${fmtPct(stock.returns_pct['6m'], true)} / ${fmtPct(stock.returns_pct['1y'], true)}</strong></div>
          <div class="drawer-kv"><span>Market Cap (พันล้าน฿)</span><strong class="num">${val.market_cap_bn_thb ? `${val.market_cap_bn_thb.toFixed(2)}B` : '—'}</strong></div>
        </div>
        <p style="margin:10px 0 0;font-size:0.79rem;color:var(--text-secondary)">
          <strong>ช่วงคาดการณ์ XD:</strong> ${escapeHtml(stock.xd_window)}
        </p>
      </div>

      ${waccDrawerHtml}

      ${projDrawerHtml}

      <!-- PM Rationale -->
      <div class="drawer-section">
        <h3 class="drawer-section-title">เหตุผลตัดสินใจของ Investment PM</h3>
        <p style="margin:0;font-size:0.84rem;color:var(--text-secondary)">${escapeHtml(stock.pm_rationale)}</p>
      </div>

      <!-- Catalysts & Risks -->
      <div class="drawer-section">
        <h3 class="drawer-section-title text-emerald">ปัจจัยบวก 6 เดือนข้างหน้า (Catalysts)</h3>
        <ul class="drawer-list">
          ${(stock.catalysts_6m || []).map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
        </ul>
      </div>

      <div class="drawer-section">
        <h3 class="drawer-section-title text-rose">ความเสี่ยงสำคัญ (Key Risks)</h3>
        <ul class="drawer-list">
          ${(stock.key_risks || []).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
        </ul>
      </div>
    `;

    if (!isRefresh) {
      backdrop.classList.remove('hidden');
      drawer.classList.add('open');
      drawer.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }

    renderDrawerStockChart(stock);
  }

  function closeDrawer() {
    STATE.activeDrawerSymbol = null;
    const drawer = document.getElementById('stockDrawer');
    const backdrop = document.getElementById('drawerBackdrop');
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    backdrop.classList.add('hidden');
    document.body.style.overflow = '';
    destroyChart('drawerStock');
    window.dispatchEvent(new CustomEvent('setplan:drawerclosed'));
  }

  window.SET_PLAN_SHARED = {
    openCustomDrawer({ badgesHtml, title, subtitle, bodyHtml }) {
      STATE.activeDrawerSymbol = null;
      destroyChart('drawerStock');
      document.getElementById('drawerBadges').innerHTML = badgesHtml || '';
      document.getElementById('drawerTitle').textContent = title || '—';
      document.getElementById('drawerSubtitle').textContent = subtitle || '';
      document.getElementById('drawerBody').innerHTML = bodyHtml || '';
      const drawer = document.getElementById('stockDrawer');
      const backdrop = document.getElementById('drawerBackdrop');
      backdrop.classList.remove('hidden');
      drawer.classList.add('open');
      drawer.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    },
    closeDrawer,
    getChartColors,
    escapeHtml,
    fmtThb,
    fmtPrice,
    fmtPct,
    fmtRatio,
    fmtThaiDate,
    fmtShortDate
  };

  function renderDrawerStockChart(stock) {
    const ctx = document.getElementById('drawerStockChart');
    if (!ctx || typeof Chart === 'undefined') return;
    destroyChart('drawerStock');

    const series = stock.daily_close_6m || [];
    const tp = stock.trade_plan;
    const colors = getChartColors();

    const guideLines = [
      { value: tp.stop_loss, label: `SL ${fmtPrice(tp.stop_loss)}`, color: '#dc2626' },
      { value: tp.planned_avg_entry, label: `Avg ${fmtPrice(tp.planned_avg_entry)}`, color: '#d97706' },
      { value: tp.take_profit_1, label: `TP1 ${fmtPrice(tp.take_profit_1)}`, color: '#0d9488' },
      { value: tp.take_profit_2, label: `TP2 ${fmtPrice(tp.take_profit_2)}`, color: '#059669' }
    ];

    const allVals = [...series.map((p) => p.close), ...guideLines.map((g) => g.value)];
    const minVal = Math.min(...allVals) * 0.97;
    const maxVal = Math.max(...allVals) * 1.03;

    const priceLinesPlugin = {
      id: 'priceLinesPlugin',
      afterDatasetsDraw(chart) {
        const { ctx: c, chartArea, scales: { y } } = chart;
        if (!chartArea || !y) return;
        c.save();
        guideLines.forEach((g) => {
          const yPos = y.getPixelForValue(g.value);
          if (yPos < chartArea.top || yPos > chartArea.bottom) return;
          c.beginPath();
          c.setLineDash([4, 4]);
          c.strokeStyle = g.color;
          c.lineWidth = 1.4;
          c.moveTo(chartArea.left, yPos);
          c.lineTo(chartArea.right, yPos);
          c.stroke();

          c.setLineDash([]);
          c.fillStyle = g.color;
          c.font = '600 10px "JetBrains Mono", monospace';
          c.textAlign = 'right';
          c.fillText(g.label, chartArea.right - 4, yPos - 4);
        });
        c.restore();
      }
    };

    STATE.charts.drawerStock = new Chart(ctx, {
      type: 'line',
      data: {
        labels: series.map((p) => fmtShortDate(p.date)),
        datasets: [{
          label: `${stock.symbol} ราคาปิด (บาท)`,
          data: series.map((p) => p.close),
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37, 99, 235, 0.12)',
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 4,
          fill: true,
          tension: 0.15
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: colors.tooltipBg,
            padding: 9,
            callbacks: {
              title: (items) => fmtThaiDate(series[items[0].dataIndex].date),
              label: (item) => ` ราคาปิด: ฿${fmtPrice(item.parsed.y)}`
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: colors.muted, maxTicksLimit: 7, font: { family: 'Noto Sans Thai', size: 10.5 } }
          },
          y: {
            min: minVal,
            max: maxVal,
            grid: { color: colors.grid },
            ticks: { color: colors.muted, font: { family: 'JetBrains Mono', size: 10.5 } }
          }
        }
      },
      plugins: [priceLinesPlugin]
    });
  }

  function initUIEvents() {
    // Sort dropdown
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        STATE.sortBy = e.target.value;
        renderCoreTableAndCards();
      });
    }

    // Drawer close events
    document.getElementById('drawerCloseBtn').addEventListener('click', closeDrawer);
    document.getElementById('drawerBackdrop').addEventListener('click', closeDrawer);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.getElementById('stockDrawer').classList.contains('open')) closeDrawer();
    });

    // Mobile nav toggle
    const menuBtn = document.getElementById('mobileMenuBtn');
    const navLinks = document.getElementById('navLinks');
    if (menuBtn && navLinks) {
      menuBtn.addEventListener('click', () => {
        const open = navLinks.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', String(open));
      });
      navLinks.querySelectorAll('a').forEach((a) => {
        a.addEventListener('click', () => {
          navLinks.classList.remove('open');
          menuBtn.setAttribute('aria-expanded', 'false');
        });
      });
    }
  }

  // ---------- Interactive Stock Price Explorer & Core 6 Mini Charts ----------
  function getTimeframeBars(tf) {
    if (tf === '1M') return 21;
    if (tf === '3M') return 63;
    return 126;
  }

  function sliceByTimeframe(arr, tf) {
    const n = getTimeframeBars(tf);
    if (!Array.isArray(arr) || arr.length <= n) return arr || [];
    return arr.slice(arr.length - n);
  }

  function renderExplorerSelector() {
    const wrap = document.getElementById('explorerStockSelector');
    if (!wrap || !STATE.data) return;

    const core = STATE.data.core_portfolio || [];
    const watch = STATE.data.watchlist || [];
    const excl = STATE.data.excluded || [];

    const mkBtn = (s) => {
      const active = STATE.explorerSymbol === s.symbol ? 'active' : '';
      const wt = s.weight_pct > 0 ? `<span class="stock-pill-wt">${s.weight_pct}%</span>` : '';
      return `<button type="button" class="stock-pill-btn ${active}" data-explorer-symbol="${escapeHtml(s.symbol)}">${escapeHtml(s.symbol)}${wt}</button>`;
    };

    const compareActive = STATE.explorerSymbol === 'COMPARE_CORE6' ? 'active' : '';

    wrap.innerHTML = `
      <div class="selector-group-row">
        <span class="selector-group-label">โหมดเปรียบเทียบ</span>
        <button type="button" class="stock-pill-btn compare-pill ${compareActive}" data-explorer-symbol="COMPARE_CORE6">
          📊 เปรียบเทียบพอร์ตหลัก 6 ตัว vs SET (Base=100)
        </button>
      </div>
      <div class="selector-group-row">
        <span class="selector-group-label">พอร์ตหลัก 6 ตัว</span>
        ${core.map(mkBtn).join('')}
      </div>
      <div class="selector-group-row">
        <span class="selector-group-label">Watchlist</span>
        ${watch.map(mkBtn).join('')}
        <span class="selector-group-label" style="margin-left:10px;min-width:auto">คัดออก</span>
        ${excl.map(mkBtn).join('')}
      </div>
    `;

    wrap.querySelectorAll('[data-explorer-symbol]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectExplorerSymbol(btn.dataset.explorerSymbol, false);
      });
    });
  }

  function selectExplorerSymbol(sym, scrollIntoView = false) {
    STATE.explorerSymbol = sym;
    document.querySelectorAll('[data-explorer-symbol]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.explorerSymbol === sym);
    });
    document.querySelectorAll('.mini-chart-card').forEach((card) => {
      card.classList.toggle('is-active', card.dataset.miniSymbol === sym);
    });
    renderStockPriceExplorer();
    if (scrollIntoView) {
      const card = document.getElementById('priceExplorerCard');
      if (card) {
        const rect = card.getBoundingClientRect();
        if (rect.top < 60 || rect.top > window.innerHeight * 0.6) {
          card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    }
  }

  function initStockPriceExplorerEvents() {
    document.querySelectorAll('.timeframe-control .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.explorerTimeframe = btn.dataset.timeframe;
        document.querySelectorAll('.timeframe-control .seg-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        renderStockPriceExplorer();
      });
    });

    const planCb = document.getElementById('togglePlanLines');
    const consCb = document.getElementById('toggleConsensusLine');
    const emaCb = document.getElementById('toggleEmaLines');

    if (planCb) {
      planCb.addEventListener('change', (e) => {
        STATE.showPlanLines = e.target.checked;
        renderStockPriceExplorer();
      });
    }
    if (consCb) {
      consCb.addEventListener('change', (e) => {
        STATE.showConsensusLine = e.target.checked;
        renderStockPriceExplorer();
      });
    }
    if (emaCb) {
      emaCb.addEventListener('change', (e) => {
        STATE.showEmaLines = e.target.checked;
        renderStockPriceExplorer();
      });
    }
  }

  function renderStockPriceExplorer() {
    const ctx = document.getElementById('stockExplorerChart');
    const summaryBar = document.getElementById('explorerSummaryBar');
    const toggleRow = document.getElementById('explorerToggleRow');
    const refLegend = document.getElementById('explorerRefLegend');
    if (!ctx || !STATE.data || typeof Chart === 'undefined') return;

    destroyChart('explorer');
    const colors = getChartColors();
    const tf = STATE.explorerTimeframe;

    if (STATE.explorerSymbol === 'COMPARE_CORE6') {
      // Compare Mode: Core 6 Stocks vs SET Index (Re-indexed Base = 100 at start of timeframe)
      if (toggleRow) toggleRow.classList.add('hidden');

      const ec = STATE.data.equity_curve_6m;
      const dates = sliceByTimeframe(ec.dates, tf);
      const setRaw = sliceByTimeframe(ec.set_base100, tf);
      const setBase = setRaw[0] || 100;
      const setNorm = setRaw.map((v) => Number(((v / setBase) * 100).toFixed(2)));
      const setRet = setNorm[setNorm.length - 1] - 100;

      const core = STATE.data.core_portfolio || [];
      const stockStats = [];
      const datasets = core.map((s, idx) => {
        const sliced = sliceByTimeframe(s.daily_close_6m, tf);
        const base = sliced[0]?.close || 1;
        const norm = sliced.map((p) => Number(((p.close / base) * 100).toFixed(2)));
        const retPct = norm[norm.length - 1] - 100;
        stockStats.push({ symbol: s.symbol, retPct });
        return {
          label: `${s.symbol} (${s.weight_pct}%)`,
          data: norm,
          borderColor: PALETTE[idx % PALETTE.length],
          backgroundColor: 'transparent',
          borderWidth: 2.2,
          pointRadius: 0,
          pointHoverRadius: 4,
          tension: 0.16
        };
      });

      datasets.push({
        label: 'SET Index',
        data: setNorm,
        borderColor: '#dc2626',
        backgroundColor: 'transparent',
        borderWidth: 2.4,
        borderDash: [6, 4],
        pointRadius: 0,
        pointHoverRadius: 4,
        tension: 0.16
      });

      stockStats.sort((a, b) => b.retPct - a.retPct);
      const best = stockStats[0];
      const worst = stockStats[stockStats.length - 1];
      const beatCount = stockStats.filter((x) => x.retPct > setRet).length;

      if (summaryBar) {
        summaryBar.innerHTML = `
          <div class="explorer-summary-metrics">
            <div class="exp-metric">
              <span class="exp-metric-label">โหมดแสดงผล (${escapeHtml(tf)})</span>
              <strong class="exp-metric-val">พอร์ตหลัก 6 หุ้น vs SET (Base = 100)</strong>
            </div>
            <div class="exp-metric">
              <span class="exp-metric-label">นำตลาดช่วง ${escapeHtml(tf)}</span>
              <strong class="exp-metric-val num text-emerald">${escapeHtml(best.symbol)} ${fmtPct(best.retPct, true)}</strong>
            </div>
            <div class="exp-metric">
              <span class="exp-metric-label">อ่อนสุดช่วง ${escapeHtml(tf)}</span>
              <strong class="exp-metric-val num ${worst.retPct >= 0 ? 'text-emerald' : 'text-rose'}">${escapeHtml(worst.symbol)} ${fmtPct(worst.retPct, true)}</strong>
            </div>
            <div class="exp-metric">
              <span class="exp-metric-label">SET Index (${escapeHtml(tf)})</span>
              <strong class="exp-metric-val num ${setRet >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(setRet, true)}</strong>
            </div>
            <div class="exp-metric">
              <span class="exp-metric-label">ชนะ SET</span>
              <strong class="exp-metric-val num text-blue">${beatCount} / ${core.length} หุ้น</strong>
            </div>
          </div>
          <button type="button" class="btn-detail" id="explorerInspectBestBtn">เจาะลึก ${escapeHtml(best.symbol)} →</button>
        `;
        const bestBtn = document.getElementById('explorerInspectBestBtn');
        if (bestBtn) {
          bestBtn.addEventListener('click', () => selectExplorerSymbol(best.symbol, false));
        }
      }

      STATE.charts.explorer = new Chart(ctx, {
        type: 'line',
        data: {
          labels: dates.map(fmtShortDate),
          datasets
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: {
              position: 'top',
              align: 'start',
              labels: { color: colors.text, usePointStyle: true, boxWidth: 10, font: { family: 'Noto Sans Thai', size: 11.5 } }
            },
            tooltip: {
              backgroundColor: colors.tooltipBg,
              borderColor: colors.tooltipBorder,
              borderWidth: 1,
              padding: 11,
              itemSort: (a, b) => b.parsed.y - a.parsed.y,
              bodyFont: { family: 'JetBrains Mono', size: 11.5 },
              callbacks: {
                title: (items) => fmtThaiDate(dates[items[0].dataIndex]),
                label: (item) => {
                  const diff = item.parsed.y - 100;
                  const sign = diff >= 0 ? '+' : '';
                  return ` ${item.dataset.label}: ${item.parsed.y.toFixed(2)} (${sign}${diff.toFixed(2)}%)`;
                }
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: colors.muted, maxTicksLimit: 10, font: { family: 'Noto Sans Thai', size: 11 } }
            },
            y: {
              grid: { color: colors.grid },
              ticks: { color: colors.muted, font: { family: 'JetBrains Mono', size: 11 } }
            }
          }
        }
      });
      return;
    }

    // Single-Stock Explorer Mode
    const stock = getAllStocks().find((s) => s.symbol === STATE.explorerSymbol) || STATE.data.core_portfolio[0];
    if (!stock) return;
    if (toggleRow) toggleRow.classList.remove('hidden');

    const series = sliceByTimeframe(stock.daily_close_6m || [], tf);
    const closes = series.map((p) => p.close);
    const firstClose = closes[0] || stock.latest_price;
    const lastClose = closes[closes.length - 1] || stock.latest_price;
    const periodRetPct = ((lastClose - firstClose) / firstClose) * 100;
    const periodHigh = Math.max(...closes);
    const periodLow = Math.min(...closes);

    const tp = stock.trade_plan;
    const val = stock.valuation;
    const ind = stock.indicators;

    const guideLines = [];
    if (STATE.showPlanLines) {
      guideLines.push(
        { value: tp.take_profit_2, label: `TP2 ${fmtPrice(tp.take_profit_2)}`, short: 'TP2', color: '#059669', dash: [5, 4] },
        { value: tp.take_profit_1, label: `TP1 ${fmtPrice(tp.take_profit_1)}`, short: 'TP1', color: '#0d9488', dash: [5, 4] },
        { value: tp.planned_avg_entry, label: `Avg ${fmtPrice(tp.planned_avg_entry)}`, short: 'ทุนเฉลี่ย', color: '#d97706', dash: [4, 4] },
        { value: tp.stop_loss, label: `SL ${fmtPrice(tp.stop_loss)}`, short: 'Stop Loss', color: '#dc2626', dash: [5, 3] }
      );
    }
    if (STATE.showConsensusLine && val.consensus_target_mean) {
      guideLines.push({
        value: val.consensus_target_mean,
        label: `Consensus ${fmtPrice(val.consensus_target_mean)}`,
        short: 'Consensus',
        color: '#2563eb',
        dash: [2, 3]
      });
    }
    if (STATE.showEmaLines && ind) {
      guideLines.push(
        { value: ind.ema20, label: `EMA20 ${fmtPrice(ind.ema20)}`, short: 'EMA20', color: '#06b6d4', dash: [] },
        { value: ind.ema50, label: `EMA50 ${fmtPrice(ind.ema50)}`, short: 'EMA50', color: '#8b5cf6', dash: [] },
        { value: ind.ema200, label: `EMA200 ${fmtPrice(ind.ema200)}`, short: 'EMA200', color: '#ec4899', dash: [6, 3] }
      );
    }

    if (refLegend) {
      refLegend.innerHTML = guideLines.length
        ? guideLines.map((g) => `
            <span class="ref-tag">
              <span class="ref-dot" style="background:${g.color}"></span>
              ${escapeHtml(g.short)}: ฿${fmtPrice(g.value)}
            </span>
          `).join('')
        : '<span class="text-muted" style="font-size:0.76rem">ไม่ได้เปิดเส้นอ้างอิงเพิ่มเติม</span>';
    }

    const roleText = stock.role === 'core'
      ? `Core ${stock.weight_pct}%`
      : stock.role === 'watchlist'
        ? 'Watchlist'
        : 'คัดออก';

    if (summaryBar) {
      summaryBar.innerHTML = `
        <div class="explorer-summary-metrics">
          <div class="exp-metric">
            <span class="exp-metric-label">${escapeHtml(roleText)} · ${escapeHtml(stock.name_th)}</span>
            <strong class="exp-metric-val num" style="color:var(--primary)">${escapeHtml(stock.symbol)} · ฿${fmtPrice(stock.latest_price)}</strong>
          </div>
          <div class="exp-metric">
            <span class="exp-metric-label">เปลี่ยนแปลง (${escapeHtml(tf)})</span>
            <strong class="exp-metric-val num ${periodRetPct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(periodRetPct, true)}</strong>
          </div>
          <div class="exp-metric">
            <span class="exp-metric-label">ช่วง High – Low (${escapeHtml(tf)})</span>
            <strong class="exp-metric-val num">฿${fmtPrice(periodLow)} – ฿${fmtPrice(periodHigh)}</strong>
          </div>
          <div class="exp-metric">
            <span class="exp-metric-label">RSI(14)</span>
            <strong class="exp-metric-val num">${ind.rsi14.toFixed(2)}</strong>
          </div>
          <div class="exp-metric">
            <span class="exp-metric-label">แนวโน้ม</span>
            <span class="trend-badge ${getTrendClass(stock.trend_status)}" style="margin-top:0">${escapeHtml(stock.trend_status)}</span>
          </div>
        </div>
        <button type="button" class="btn-detail" id="explorerOpenDrawerBtn">เปิด Detail Drawer (${escapeHtml(stock.symbol)}) →</button>
      `;
      const drawerBtn = document.getElementById('explorerOpenDrawerBtn');
      if (drawerBtn) {
        drawerBtn.addEventListener('click', () => openDrawer(stock.symbol));
      }
    }

    const allVals = [...closes, ...guideLines.map((g) => g.value)];
    const minVal = Math.min(...allVals);
    const maxVal = Math.max(...allVals);
    const pad = Math.max((maxVal - minVal) * 0.08, lastClose * 0.015);

    const explorerGuideLinesPlugin = {
      id: 'explorerGuideLinesPlugin',
      afterDatasetsDraw(chart) {
        const { ctx: c, chartArea, scales: { y } } = chart;
        if (!chartArea || !y || !guideLines.length) return;
        c.save();

        // Compute Y positions and nudge overlapping right-edge labels
        const items = guideLines
          .map((g) => ({ ...g, yRaw: y.getPixelForValue(g.value) }))
          .filter((g) => g.yRaw >= chartArea.top - 4 && g.yRaw <= chartArea.bottom + 4)
          .sort((a, b) => a.yRaw - b.yRaw);

        let lastLabelY = chartArea.top + 10;
        items.forEach((g) => {
          c.beginPath();
          c.setLineDash(g.dash);
          c.strokeStyle = g.color;
          c.lineWidth = g.dash.length ? 1.4 : 1.3;
          c.moveTo(chartArea.left, g.yRaw);
          c.lineTo(chartArea.right, g.yRaw);
          c.stroke();

          let labelY = Math.max(g.yRaw - 3, lastLabelY);
          if (labelY > chartArea.bottom - 4) labelY = chartArea.bottom - 4;
          lastLabelY = labelY + 13;

          c.setLineDash([]);
          c.font = '600 10.5px "JetBrains Mono", monospace';
          const tw = c.measureText(g.label).width;
          const bx = chartArea.right - tw - 10;
          const by = labelY - 10;
          c.fillStyle = colors.surface;
          c.globalAlpha = 0.88;
          c.fillRect(bx, by, tw + 8, 13);
          c.globalAlpha = 1;
          c.fillStyle = g.color;
          c.textAlign = 'right';
          c.fillText(g.label, chartArea.right - 5, labelY);
        });
        c.restore();
      }
    };

    const lineColor = periodRetPct >= 0 ? '#0d9488' : '#2563eb';
    const fillColor = periodRetPct >= 0 ? 'rgba(13, 148, 136, 0.13)' : 'rgba(37, 99, 235, 0.12)';

    STATE.charts.explorer = new Chart(ctx, {
      type: 'line',
      data: {
        labels: series.map((p) => fmtShortDate(p.date)),
        datasets: [{
          label: `${stock.symbol} ราคาปิด (บาท)`,
          data: closes,
          borderColor: lineColor,
          backgroundColor: fillColor,
          borderWidth: 2.4,
          pointRadius: tf === '1M' ? 2.5 : 0,
          pointHoverRadius: 5,
          fill: true,
          tension: 0.14
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: colors.tooltipBg,
            borderColor: colors.tooltipBorder,
            borderWidth: 1,
            padding: 10,
            bodyFont: { family: 'JetBrains Mono', size: 12 },
            callbacks: {
              title: (items) => fmtThaiDate(series[items[0].dataIndex].date),
              label: (item) => {
                const v = item.parsed.y;
                const diffPct = ((v - firstClose) / firstClose) * 100;
                const sign = diffPct >= 0 ? '+' : '';
                return ` ราคาปิด: ฿${fmtPrice(v)} (${sign}${diffPct.toFixed(2)}% จากต้นช่วง ${tf})`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: colors.muted, maxTicksLimit: tf === '1M' ? 7 : 10, font: { family: 'Noto Sans Thai', size: 11 } }
          },
          y: {
            min: Math.max(0, minVal - pad),
            max: maxVal + pad,
            grid: { color: colors.grid },
            ticks: {
              color: colors.muted,
              callback: (v) => `฿${Number(v).toFixed(v < 10 ? 2 : 0)}`,
              font: { family: 'JetBrains Mono', size: 11 }
            }
          }
        }
      },
      plugins: [explorerGuideLinesPlugin]
    });
  }

  function renderCoreMiniCharts() {
    const grid = document.getElementById('coreMiniChartsGrid');
    if (!grid || !STATE.data || typeof Chart === 'undefined') return;

    // Destroy existing mini Chart instances before rebuilding
    Object.values(STATE.charts.miniCharts).forEach((ch) => {
      if (ch) ch.destroy();
    });
    STATE.charts.miniCharts = {};

    const core = STATE.data.core_portfolio || [];
    const colors = getChartColors();

    grid.innerHTML = core.map((s) => {
      const series = s.daily_close_6m || [];
      const ret6m = series.length >= 2
        ? ((series[series.length - 1].close - series[0].close) / series[0].close) * 100
        : s.returns_pct['6m'];
      const isUp = ret6m >= 0;
      const isActive = STATE.explorerSymbol === s.symbol;
      const tp = s.trade_plan;

      return `
        <article class="mini-chart-card ${isActive ? 'is-active' : ''}" data-mini-symbol="${escapeHtml(s.symbol)}" tabindex="0" role="button" aria-label="เลือกดูกราฟราคา ${escapeHtml(s.symbol)}">
          <div class="mini-card-head">
            <div class="mini-card-left">
              <div class="mini-card-sym">
                <span>${escapeHtml(s.symbol)}</span>
                <span class="score-pill" style="font-size:0.72rem;padding:2px 6px">${s.weight_pct}%</span>
              </div>
              <span class="text-muted" style="font-size:0.73rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(s.pillar)}</span>
            </div>
            <div class="mini-card-right num">
              <div class="mini-card-price">฿${fmtPrice(s.latest_price)}</div>
              <div class="mini-card-ret ${isUp ? 'text-emerald' : 'text-rose'}">6M: ${fmtPct(ret6m, true)}</div>
            </div>
          </div>

          <div class="chart-box chart-box-mini">
            <canvas id="miniChart_${escapeHtml(s.symbol)}" aria-label="กราฟราคา 6 เดือน ${escapeHtml(s.symbol)}"></canvas>
          </div>

          <div class="mini-card-foot num">
            <span class="text-rose">SL ฿${fmtPrice(tp.stop_loss)}</span>
            <span class="text-amber">Avg ฿${fmtPrice(tp.planned_avg_entry)}</span>
            <span class="text-emerald">TP2 ฿${fmtPrice(tp.take_profit_2)}</span>
          </div>
        </article>
      `;
    }).join('');

    core.forEach((s) => {
      const card = grid.querySelector(`[data-mini-symbol="${s.symbol}"]`);
      if (card) {
        const activate = () => selectExplorerSymbol(s.symbol, true);
        card.addEventListener('click', activate);
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            activate();
          }
        });
      }

      const canvas = document.getElementById(`miniChart_${s.symbol}`);
      if (!canvas) return;

      const series = s.daily_close_6m || [];
      const closes = series.map((p) => p.close);
      const ret6m = closes.length >= 2 ? closes[closes.length - 1] - closes[0] : 0;
      const isUp = ret6m >= 0;
      const tp = s.trade_plan;

      const allVals = [...closes, tp.stop_loss, tp.planned_avg_entry];
      const minVal = Math.min(...allVals) * 0.985;
      const maxVal = Math.max(...allVals) * 1.015;

      const miniLinesPlugin = {
        id: `miniLines_${s.symbol}`,
        afterDatasetsDraw(chart) {
          const { ctx: c, chartArea, scales: { y } } = chart;
          if (!chartArea || !y) return;
          c.save();
          [
            { val: tp.stop_loss, color: '#dc2626' },
            { val: tp.planned_avg_entry, color: '#d97706' }
          ].forEach((ln) => {
            const yPos = y.getPixelForValue(ln.val);
            if (yPos < chartArea.top || yPos > chartArea.bottom) return;
            c.beginPath();
            c.setLineDash([3, 3]);
            c.strokeStyle = ln.color;
            c.lineWidth = 1.2;
            c.moveTo(chartArea.left, yPos);
            c.lineTo(chartArea.right, yPos);
            c.stroke();
          });
          c.restore();
        }
      };

      STATE.charts.miniCharts[s.symbol] = new Chart(canvas, {
        type: 'line',
        data: {
          labels: series.map((p) => fmtShortDate(p.date)),
          datasets: [{
            data: closes,
            borderColor: isUp ? '#059669' : '#2563eb',
            backgroundColor: isUp ? 'rgba(5, 150, 105, 0.12)' : 'rgba(37, 99, 235, 0.11)',
            borderWidth: 1.8,
            pointRadius: 0,
            pointHoverRadius: 3,
            fill: true,
            tension: 0.18
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: colors.tooltipBg,
              padding: 7,
              bodyFont: { family: 'JetBrains Mono', size: 11 },
              callbacks: {
                title: (items) => fmtThaiDate(series[items[0].dataIndex].date),
                label: (item) => ` ฿${fmtPrice(item.parsed.y)}`
              }
            }
          },
          scales: {
            x: { display: false },
            y: {
              min: minVal,
              max: maxVal,
              grid: { color: colors.grid },
              ticks: {
                color: colors.muted,
                maxTicksLimit: 4,
                font: { family: 'JetBrains Mono', size: 9.5 }
              }
            }
          }
        },
        plugins: [miniLinesPlugin]
      });
    });
  }

  // ---------- WACC, ROI & Key Indicators Section (#wacc-indicators) ----------
  function initWaccIndicatorEvents() {
    document.querySelectorAll('.wacc-scope-control .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.waccChartScope = btn.dataset.waccScope;
        document.querySelectorAll('.wacc-scope-control .seg-btn').forEach((b) => {
          const active = b.dataset.waccScope === STATE.waccChartScope;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        renderWaccSpreadChart();
        renderRoiPlanChart();
      });
    });

    document.querySelectorAll('.ind-tabs-control .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.indicatorTab = btn.dataset.indTab;
        document.querySelectorAll('.ind-tabs-control .seg-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        renderIndicatorsTable();
      });
    });
  }

  function renderWaccIndicatorsOverview() {
    const assump = STATE.data.wacc_roi_assumptions;
    const summary = STATE.data.wacc_roi_portfolio_summary;
    if (!assump || !summary) return;

    const stripEl = document.getElementById('waccAssumptionsStrip');
    if (stripEl) {
      stripEl.innerHTML = `
        <span class="assump-item"><strong>Risk-Free Rate (Rf):</strong> <span class="num">${assump.risk_free_rate_rf_pct.toFixed(2)}%</span> (พันธบัตรรัฐบาลไทย 10 ปี ณ 4 ธ.ค. 2569)</span>
        <span class="assump-item"><strong>Equity Risk Premium (ERP):</strong> <span class="num">${assump.equity_risk_premium_erp_pct.toFixed(2)}%</span> (Damodaran Jan 2026)</span>
        <span class="assump-item"><strong>CAPM:</strong> <span class="num">Ke = Rf + Beta × ERP</span></span>
        <span class="assump-item"><span class="bank-badge">Bank Model</span> กลุ่มธนาคาร (BBL, KTB, SCB) ประเมินด้วย <strong>ROE − Ke</strong> ไม่ใช้ WACC/ROIC</span>
      `;
    }

    const eq = summary.equity_sleeve_weighted_avg;
    const tot = summary.total_portfolio_with_15pct_cash_0pct_return;
    const kpiCards = [
      {
        label: 'Non-Bank ROIC vs WACC (พอร์ตหลัก)',
        tag: `Spread ${fmtPct(eq.economic_spread_non_banks_pct, true)}`,
        tagClass: 'kpi-tag-emerald',
        accent: 'var(--emerald)',
        value: `${fmtPct(eq.roic_non_banks_only_pct)} vs ${fmtPct(eq.wacc_non_banks_only_pct)}`,
        valueClass: 'text-emerald',
        detail: 'ค่าเฉลี่ยถ่วงน้ำหนักหุ้น Non-Bank 4 ตัว (ADVANC, BDMS, CPN, WHA) — สร้างมูลค่าเพิ่มสูงกว่าต้นทุนทุนชัดเจน'
      },
      {
        label: 'Bank Model ROE vs Ke (BBL + KTB)',
        tag: `Spread ${fmtPct(eq.economic_spread_banks_pct, true)}`,
        tagClass: 'kpi-tag-blue',
        accent: 'var(--blue)',
        value: `${fmtPct(eq.roe_banks_only_pct)} vs ${fmtPct(eq.ke_banks_only_pct)}`,
        valueClass: 'text-blue',
        detail: 'ค่าเฉลี่ยถ่วงน้ำหนักหุ้นธนาคาร 2 ตัวในพอร์ตหลัก (ไม่ใช้ WACC/ROIC ตามมาตรฐานวิเคราะห์ธนาคาร)'
      },
      {
        label: 'Expected 6M Blended ROI (แผน 3 ไม้ + XD)',
        tag: `พอร์ตรวม ${fmtPct(tot.expected_roi_blended_6m_pct, true)}`,
        tagClass: 'kpi-tag-emerald',
        accent: 'var(--accent)',
        value: fmtPct(eq.expected_roi_blended_6m_pct, true),
        valueClass: 'text-emerald',
        detail: `ส่วนหุ้น 85%: @TP1 ${fmtPct(eq.expected_roi_tp1_with_6m_xd_pct, true)} | @TP2 ${fmtPct(eq.expected_roi_tp2_with_6m_xd_pct, true)} (รวมปันผล XD รอบ 6 เดือน)`
      },
      {
        label: 'Expected 1Y Plan ROI (จากทุนเฉลี่ย 3 ไม้)',
        tag: `พอร์ตรวม ${fmtPct(tot.expected_1y_roi_from_avg_cost_pct, true)}`,
        tagClass: 'kpi-tag-amber',
        accent: 'var(--amber)',
        value: fmtPct(eq.expected_1y_roi_from_avg_cost_pct, true),
        valueClass: '',
        detail: `ส่วนหุ้น 85% (Consensus Mean + ปันผลปกติรายปี) · Ke เฉลี่ยส่วนหุ้น ${fmtPct(eq.ke_pct)}`
      }
    ];

    const grid = document.getElementById('waccKpiGrid');
    if (grid) {
      grid.innerHTML = kpiCards.map((c) => `
        <article class="kpi-card" style="--kpi-accent:${c.accent}">
          <div class="kpi-top">
            <span class="kpi-label">${escapeHtml(c.label)}</span>
            <span class="kpi-tag ${c.tagClass} num">${escapeHtml(c.tag)}</span>
          </div>
          <div class="kpi-value num ${c.valueClass}" style="font-size:1.38rem">${escapeHtml(c.value)}</div>
          <div class="kpi-detail">${escapeHtml(c.detail)}</div>
        </article>
      `).join('');
    }
  }

  function getWaccScopedStocks() {
    if (!STATE.data) return [];
    const list = STATE.waccChartScope === 'all10' ? getAllStocks() : (STATE.data.core_portfolio || []);
    return list.filter((s) => s.wacc_roi_indicators);
  }

  function renderWaccSpreadChart() {
    const ctx = document.getElementById('waccSpreadChart');
    if (!ctx || !STATE.data || typeof Chart === 'undefined') return;
    destroyChart('waccSpread');

    const stocks = getWaccScopedStocks();
    const colors = getChartColors();

    const labels = stocks.map((s) => s.wacc_roi_indicators.is_bank ? `${s.symbol} [Bank]` : s.symbol);
    const returnVals = stocks.map((s) => {
      const wr = s.wacc_roi_indicators.wacc_and_roic;
      return s.wacc_roi_indicators.is_bank ? wr.roe_pct : wr.roic_pct;
    });
    const costVals = stocks.map((s) => {
      const wr = s.wacc_roi_indicators.wacc_and_roic;
      return s.wacc_roi_indicators.is_bank ? wr.ke_pct : wr.wacc_pct;
    });
    const spreadVals = stocks.map((s) => s.wacc_roi_indicators.wacc_and_roic.economic_spread_pct);
    const spreadColors = spreadVals.map((v) => v >= 0 ? '#2563eb' : '#dc2626');

    STATE.charts.waccSpread = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'ผลตอบแทนทุน (ROIC / Bank ROE)',
            data: returnVals,
            backgroundColor: '#059669',
            borderRadius: 4
          },
          {
            label: 'ต้นทุนทุน (WACC / Bank Ke)',
            data: costVals,
            backgroundColor: '#d97706',
            borderRadius: 4
          },
          {
            label: 'Economic Spread (ROIC−WACC / ROE−Ke)',
            data: spreadVals,
            backgroundColor: spreadColors,
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'top',
            align: 'start',
            labels: { color: colors.text, usePointStyle: true, font: { family: 'Noto Sans Thai', size: 11.5 } }
          },
          tooltip: {
            backgroundColor: colors.tooltipBg,
            padding: 11,
            bodyFont: { family: 'JetBrains Mono', size: 11.5 },
            callbacks: {
              label: (item) => {
                const st = stocks[item.dataIndex];
                const bank = st.wacc_roi_indicators.is_bank;
                const dsIdx = item.datasetIndex;
                let tag = item.dataset.label;
                if (dsIdx === 0) tag = bank ? 'ROE (Bank Model)' : 'ROIC';
                if (dsIdx === 1) tag = bank ? 'Ke (Bank Model)' : 'WACC';
                if (dsIdx === 2) tag = bank ? 'Spread (ROE − Ke)' : 'Spread (ROIC − WACC)';
                const v = item.parsed.y;
                const sign = dsIdx === 2 && v > 0 ? '+' : '';
                return ` ${tag}: ${sign}${v.toFixed(2)}%`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: colors.text, font: { family: 'JetBrains Mono', size: 10.5, weight: '600' } }
          },
          y: {
            grid: { color: colors.grid },
            ticks: {
              color: colors.muted,
              callback: (v) => `${v}%`,
              font: { family: 'JetBrains Mono', size: 11 }
            }
          }
        }
      }
    });
  }

  function renderRoiPlanChart() {
    const ctx = document.getElementById('roiPlanChart');
    if (!ctx || !STATE.data || typeof Chart === 'undefined') return;
    destroyChart('roiPlan');

    const stocks = getWaccScopedStocks();
    const colors = getChartColors();

    const labels = stocks.map((s) => s.symbol);
    const tp1Roi = stocks.map((s) => s.wacc_roi_indicators.roi_plan_6m_and_1y.expected_roi_tp1_with_6m_xd_pct);
    const tp2Roi = stocks.map((s) => s.wacc_roi_indicators.roi_plan_6m_and_1y.expected_roi_tp2_with_6m_xd_pct);
    const y1Roi = stocks.map((s) => s.wacc_roi_indicators.roi_plan_6m_and_1y.expected_1y_roi_from_avg_cost_pct);

    STATE.charts.roiPlan = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'ROI @ TP1 (+6M XD)',
            data: tp1Roi,
            backgroundColor: '#0d9488',
            borderRadius: 4
          },
          {
            label: 'ROI @ TP2 (+6M XD)',
            data: tp2Roi,
            backgroundColor: '#059669',
            borderRadius: 4
          },
          {
            label: 'Expected 1Y Plan ROI',
            data: y1Roi,
            backgroundColor: '#2563eb',
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'top',
            align: 'start',
            labels: { color: colors.text, usePointStyle: true, font: { family: 'Noto Sans Thai', size: 11.5 } }
          },
          tooltip: {
            backgroundColor: colors.tooltipBg,
            padding: 11,
            bodyFont: { family: 'JetBrains Mono', size: 11.5 },
            callbacks: {
              label: (item) => ` ${item.dataset.label}: +${item.parsed.y.toFixed(2)}%`
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: colors.text, font: { family: 'JetBrains Mono', size: 11, weight: '600' } }
          },
          y: {
            beginAtZero: true,
            grid: { color: colors.grid },
            ticks: {
              color: colors.muted,
              callback: (v) => `+${v}%`,
              font: { family: 'JetBrains Mono', size: 11 }
            }
          }
        }
      }
    });
  }

  function renderIndicatorsTable() {
    const thead = document.getElementById('indicatorsTableHead');
    const tbody = document.getElementById('indicatorsTableBody');
    const footnote = document.getElementById('indicatorsFootnote');
    if (!thead || !tbody || !STATE.data) return;

    const allStocks = getAllStocks();
    const tab = STATE.indicatorTab;

    const roleBadge = (s) => {
      if (s.role === 'core') return `<span class="role-chip role-chip-core">Core ${s.weight_pct}%</span>`;
      if (s.role === 'watchlist') return '<span class="role-chip role-chip-watch">Watchlist</span>';
      return '<span class="role-chip role-chip-excl">คัดออก</span>';
    };

    const symCellHtml = (s) => {
      const isBank = !!s.wacc_roi_indicators?.is_bank;
      return `
        <div class="sym-cell">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span class="sym-code">${escapeHtml(s.symbol)}</span>
            ${roleBadge(s)}
            ${isBank ? '<span class="bank-badge">Bank Model</span>' : ''}
          </div>
          <span class="text-muted" style="font-size:0.73rem">${escapeHtml(s.name_th)}</span>
        </div>
      `;
    };

    if (tab === 'wacc_roi') {
      thead.innerHTML = `
        <tr>
          <th>หุ้น / โมเดล</th>
          <th class="num-col">Ke (%)</th>
          <th class="num-col">WACC (%)</th>
          <th class="num-col">ROIC / ROE (%)</th>
          <th class="num-col">Economic Spread</th>
          <th class="num-col">ROI @ TP1 (+XD)</th>
          <th class="num-col">ROI @ TP2 (+XD)</th>
          <th class="num-col">Blended 6M</th>
          <th class="num-col">1Y Plan ROI</th>
          <th class="action-col">เจาะลึก</th>
        </tr>
      `;
      tbody.innerHTML = allStocks.map((s) => {
        const wri = s.wacc_roi_indicators;
        const isBank = !!wri?.is_bank;
        const wr = wri.wacc_and_roic;
        const roi = wri.roi_plan_6m_and_1y;
        const spreadPos = wr.economic_spread_pct >= 0;

        return `
          <tr class="stock-row" data-ind-symbol="${escapeHtml(s.symbol)}">
            <td>${symCellHtml(s)}</td>
            <td class="num-col num">${fmtPct(wr.ke_pct)}</td>
            <td class="num-col">${isBank ? '<span class="na-bank-text">N/A (Bank)</span>' : `<span class="num" style="font-weight:700">${fmtPct(wr.wacc_pct)}</span>`}</td>
            <td class="num-col">
              <div class="num" style="font-weight:700">${isBank ? fmtPct(wr.roe_pct) : fmtPct(wr.roic_pct)}</div>
              <div class="spread-basis">${isBank ? 'ROE' : 'ROIC'}</div>
            </td>
            <td class="num-col">
              <div class="spread-pill">
                <strong class="num ${spreadPos ? 'text-emerald' : 'text-rose'}">${fmtPct(wr.economic_spread_pct, true)}</strong>
                <span class="spread-basis">${escapeHtml(wr.economic_spread_basis)}</span>
              </div>
            </td>
            <td class="num-col num text-emerald">${fmtPct(roi.expected_roi_tp1_with_6m_xd_pct, true)}</td>
            <td class="num-col num text-emerald" style="font-weight:700">${fmtPct(roi.expected_roi_tp2_with_6m_xd_pct, true)}</td>
            <td class="num-col num">${fmtPct(roi.expected_roi_blended_50_50_with_6m_xd_pct, true)}</td>
            <td class="num-col num text-blue" style="font-weight:700">${fmtPct(roi.expected_1y_roi_from_avg_cost_pct, true)}</td>
            <td class="action-col"><button type="button" class="btn-detail" data-ind-drawer="${escapeHtml(s.symbol)}">ดูรายละเอียด</button></td>
          </tr>
        `;
      }).join('');
    } else if (tab === 'fundamental') {
      thead.innerHTML = `
        <tr>
          <th>หุ้น / โมเดล</th>
          <th class="num-col">ROE (%)</th>
          <th class="num-col">ROA (%)</th>
          <th class="num-col">Gross Margin</th>
          <th class="num-col">Op Margin</th>
          <th class="num-col">Net Margin</th>
          <th class="num-col">D/E (x)</th>
          <th class="num-col">Net Debt/EBITDA</th>
          <th class="num-col">EV/EBITDA</th>
          <th class="num-col">FCF Yield</th>
          <th class="num-col">Payout (%)</th>
          <th class="action-col">เจาะลึก</th>
        </tr>
      `;
      tbody.innerHTML = allStocks.map((s) => {
        const isBank = !!s.wacc_roi_indicators?.is_bank;
        const ki = s.wacc_roi_indicators.key_indicators;
        const cell = (v, fn) => {
          if (v === null || v === undefined) {
            return isBank ? '<span class="na-bank-text">N/A (Bank)</span>' : '<span class="text-muted">—</span>';
          }
          return `<span class="num">${fn(v)}</span>`;
        };
        return `
          <tr class="stock-row" data-ind-symbol="${escapeHtml(s.symbol)}">
            <td>${symCellHtml(s)}</td>
            <td class="num-col" style="font-weight:700">${cell(ki.roe_pct, fmtPct)}</td>
            <td class="num-col">${cell(ki.roa_pct, fmtPct)}</td>
            <td class="num-col">${cell(ki.gross_margin_pct, fmtPct)}</td>
            <td class="num-col">${cell(ki.operating_margin_pct, fmtPct)}</td>
            <td class="num-col">${cell(ki.net_profit_margin_pct, fmtPct)}</td>
            <td class="num-col">${cell(ki.debt_to_equity_x, fmtRatio)}</td>
            <td class="num-col">${cell(ki.net_debt_to_ebitda_x, fmtRatio)}</td>
            <td class="num-col">${cell(ki.ev_to_ebitda_x, fmtRatio)}</td>
            <td class="num-col text-emerald" style="font-weight:700">${cell(ki.fcf_yield_pct, fmtPct)}</td>
            <td class="num-col">${cell(ki.payout_ratio_pct, fmtPct)}</td>
            <td class="action-col"><button type="button" class="btn-detail" data-ind-drawer="${escapeHtml(s.symbol)}">ดูรายละเอียด</button></td>
          </tr>
        `;
      }).join('');
    } else {
      // technical tab
      thead.innerHTML = `
        <tr>
          <th>หุ้น / แนวโน้ม</th>
          <th class="num-col">ราคาล่าสุด</th>
          <th class="num-col">EMA20 / 50 / 200</th>
          <th class="num-col">RSI(14)</th>
          <th class="num-col">MACD / Sig / Hist</th>
          <th class="num-col">Bollinger (L – U)</th>
          <th class="num-col">ATR14 (฿ / %)</th>
          <th class="num-col">Beta (SET)</th>
          <th class="num-col">Vol 6M</th>
          <th class="num-col">Max DD 6M</th>
          <th class="action-col">เจาะลึก</th>
        </tr>
      `;
      tbody.innerHTML = allStocks.map((s) => {
        const ind = s.indicators;
        const risk = s.risk_profile;
        const rsiClass = ind.rsi14 >= 65 ? 'text-rose' : ind.rsi14 <= 45 ? 'text-amber' : 'text-emerald';
        const histClass = ind.macd_histogram >= 0 ? 'text-emerald' : 'text-rose';
        return `
          <tr class="stock-row" data-ind-symbol="${escapeHtml(s.symbol)}">
            <td>
              <div class="sym-cell">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  <span class="sym-code">${escapeHtml(s.symbol)}</span>
                  ${roleBadge(s)}
                  <span class="trend-badge ${getTrendClass(s.trend_status)}" style="margin-top:0">${escapeHtml(s.trend_status)}</span>
                </div>
                <span class="text-muted" style="font-size:0.73rem">${escapeHtml(s.name_th)}</span>
              </div>
            </td>
            <td class="num-col num" style="font-weight:700">฿${fmtPrice(s.latest_price)}</td>
            <td class="num-col num" style="font-size:0.78rem">${fmtPrice(ind.ema20)} / ${fmtPrice(ind.ema50)} / ${fmtPrice(ind.ema200)}</td>
            <td class="num-col num ${rsiClass}" style="font-weight:700">${ind.rsi14.toFixed(2)}</td>
            <td class="num-col num" style="font-size:0.78rem">
              ${ind.macd_12_26.toFixed(2)} / ${ind.macd_signal_9.toFixed(2)} / <span class="${histClass}" style="font-weight:700">${ind.macd_histogram >= 0 ? '+' : ''}${ind.macd_histogram.toFixed(2)}</span>
            </td>
            <td class="num-col num" style="font-size:0.78rem">${fmtPrice(ind.bb20_lower)} – ${fmtPrice(ind.bb20_upper)}</td>
            <td class="num-col num" style="font-size:0.78rem">${fmtPrice(ind.c2c_atr14)} (${ind.c2c_atr14_pct.toFixed(2)}%)</td>
            <td class="num-col num">${risk.beta_set_official.toFixed(2)}</td>
            <td class="num-col num">${risk.volatility_6m_ann_pct.toFixed(1)}%</td>
            <td class="num-col num text-rose" style="font-weight:700">${risk.max_drawdown_6m_pct.toFixed(1)}%</td>
            <td class="action-col"><button type="button" class="btn-detail" data-ind-drawer="${escapeHtml(s.symbol)}">ดูรายละเอียด</button></td>
          </tr>
        `;
      }).join('');
    }

    // Bind row & button click -> open Detail Drawer
    tbody.querySelectorAll('tr.stock-row').forEach((tr) => {
      tr.addEventListener('click', () => openDrawer(tr.dataset.indSymbol));
    });
    tbody.querySelectorAll('[data-ind-drawer]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openDrawer(btn.dataset.indDrawer);
      });
    });

    if (footnote) {
      const f = STATE.data.wacc_roi_assumptions?.formulas || {};
      footnote.innerHTML = `
        <div><strong>Bank Model (BBL, KTB, SCB):</strong> ธนาคารใช้เงินฝากและหนี้สินเป็นวัตถุดิบทางการเงิน จึงไม่ใช้ WACC, ROIC, Gross Margin, D/E, Net Debt/EBITDA, EV/EBITDA และ FCF Yield — ประเมินด้วย <strong>Ke</strong> และ <strong>Economic Spread = ROE − Ke</strong> แทน</div>
        <div><strong>สูตรอ้างอิง:</strong> <span class="num">${escapeHtml(f.wacc_non_banks || '')}</span> · <span class="num">${escapeHtml(f.expected_roi_tp2 || '')}</span> · <strong>หมายเหตุ ADVANC:</strong> ROE (83.05%) และ D/E (6.90x) สูงจากผลจ่ายปันผลพิเศษ ก.พ. 2569 ควรดูควบคู่ ROIC (20.62%) และ Net Debt/EBITDA (2.35x)</div>
      `;
    }
  }

  // ---------- FY2027E Financial Projection Section (#projections) ----------
  function getProjectedStocks() {
    if (!STATE.data) return [];
    return [...(STATE.data.core_portfolio || []), ...(STATE.data.watchlist || [])]
      .filter((s) => s.financial_projection);
  }

  function initProjectionEvents() {
    document.querySelectorAll('.proj-basis-control .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.projBasis = btn.dataset.projBasis;
        document.querySelectorAll('.proj-basis-control .seg-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        renderProjectionRoiChart();
      });
    });

    document.querySelectorAll('.proj-scenario-filter .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.projScenario = btn.dataset.projScenario;
        document.querySelectorAll('.proj-scenario-filter .seg-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        renderProjectionCards();
      });
    });
  }

  function renderProjectionsOverview() {
    const assump = STATE.data.medium_term_projections_assumptions;
    const sum = STATE.data.medium_term_projections_summary;
    if (!assump || !sum) return;

    const fw = assump.scenario_framework || {};
    const fwEl = document.getElementById('scenarioFrameworkGrid');
    if (fwEl) {
      const items = [
        { key: 'bull', title: '🟢 สถานการณ์ดี (Bull Case)', prob: 'น้ำหนัก 25%', color: 'var(--emerald)', badgeCls: 'kpi-tag-emerald', text: fw.bull },
        { key: 'base', title: '🔵 สถานการณ์ปานกลาง (Base Case)', prob: 'น้ำหนัก 50%', color: 'var(--blue)', badgeCls: 'kpi-tag-blue', text: fw.base },
        { key: 'bear', title: '🔴 สถานการณ์แย่ (Bear Case)', prob: 'น้ำหนัก 25%', color: 'var(--rose)', badgeCls: 'kpi-tag-rose', text: fw.bear }
      ];
      fwEl.innerHTML = items.map((it) => `
        <article class="scenario-fw-card" style="--fw-color:${it.color}">
          <div class="scenario-fw-head">
            <span class="scenario-fw-title">${it.title}</span>
            <span class="kpi-tag ${it.badgeCls} num">${it.prob}</span>
          </div>
          <p class="scenario-fw-body">${escapeHtml(it.text || '')}</p>
        </article>
      `).join('');
    }

    const kpiEl = document.getElementById('projectionKpiGrid');
    if (kpiEl) {
      const kpis = [
        {
          label: 'พอร์ตหลักปี 2570 — ดี (Bull 25%)',
          tag: `ส่วนหุ้น 85%: ${fmtPct(sum.bull.equity_sleeve_85pct_roi_from_3tranche_cost_pct, true)}`,
          tagCls: 'kpi-tag-emerald',
          accent: 'var(--emerald)',
          val: fmtPct(sum.bull.total_portfolio_100pct_roi_from_3tranche_cost_pct, true),
          valCls: 'text-emerald',
          detail: `พอร์ตรวมจากทุน 3 ไม้ (เทียบราคา 4 ธ.ค. 69: พอร์ตรวม ${fmtPct(sum.bull.total_portfolio_100pct_roi_from_spot_pct, true)} / ส่วนหุ้น ${fmtPct(sum.bull.equity_sleeve_85pct_roi_from_spot_pct, true)}) · ปันผลปกติพอร์ตรวม ${fmtPct(sum.bull.total_portfolio_regular_div_yield_on_cost_pct)}`
        },
        {
          label: 'พอร์ตหลักปี 2570 — ปานกลาง (Base 50%)',
          tag: `ส่วนหุ้น 85%: ${fmtPct(sum.base.equity_sleeve_85pct_roi_from_3tranche_cost_pct, true)}`,
          tagCls: 'kpi-tag-blue',
          accent: 'var(--blue)',
          val: fmtPct(sum.base.total_portfolio_100pct_roi_from_3tranche_cost_pct, true),
          valCls: 'text-blue',
          detail: `พอร์ตรวมจากทุน 3 ไม้ (เทียบราคา 4 ธ.ค. 69: พอร์ตรวม ${fmtPct(sum.base.total_portfolio_100pct_roi_from_spot_pct, true)} / ส่วนหุ้น ${fmtPct(sum.base.equity_sleeve_85pct_roi_from_spot_pct, true)}) · ปันผลปกติพอร์ตรวม ${fmtPct(sum.base.total_portfolio_regular_div_yield_on_cost_pct)}`
        },
        {
          label: 'พอร์ตหลักปี 2570 — แย่ (Bear 25%)',
          tag: `ส่วนหุ้น 85%: ${fmtPct(sum.bear.equity_sleeve_85pct_roi_from_3tranche_cost_pct, true)}`,
          tagCls: 'kpi-tag-rose',
          accent: 'var(--rose)',
          val: fmtPct(sum.bear.total_portfolio_100pct_roi_from_3tranche_cost_pct, true),
          valCls: 'text-rose',
          detail: `พอร์ตรวมจากทุน 3 ไม้ (เทียบราคา 4 ธ.ค. 69: พอร์ตรวม ${fmtPct(sum.bear.total_portfolio_100pct_roi_from_spot_pct, true)} / ส่วนหุ้น ${fmtPct(sum.bear.equity_sleeve_85pct_roi_from_spot_pct, true)}) · ปันผลปกติช่วยกันกระแทก ${fmtPct(sum.bear.total_portfolio_regular_div_yield_on_cost_pct)}`
        },
        {
          label: 'ค่าคาดหวังถ่วงน้ำหนัก (25 / 50 / 25)',
          tag: `ส่วนหุ้น 85%: ${fmtPct(sum.probability_weighted_25_50_25.equity_sleeve_85pct_roi_from_3tranche_cost_pct, true)}`,
          tagCls: 'kpi-tag-emerald',
          accent: 'var(--accent)',
          val: fmtPct(sum.probability_weighted_25_50_25.total_portfolio_100pct_roi_from_3tranche_cost_pct, true),
          valCls: 'text-emerald',
          detail: `พอร์ตรวมจากทุน 3 ไม้ (เทียบราคา 4 ธ.ค. 69: พอร์ตรวม ${fmtPct(sum.probability_weighted_25_50_25.total_portfolio_100pct_roi_from_spot_pct, true)} / ส่วนหุ้น ${fmtPct(sum.probability_weighted_25_50_25.equity_sleeve_85pct_roi_from_spot_pct, true)}) · ปันผลปกติพอร์ตรวม ${fmtPct(sum.probability_weighted_25_50_25.total_portfolio_regular_div_yield_on_cost_pct)}`
        }
      ];
      kpiEl.innerHTML = kpis.map((c) => `
        <article class="kpi-card" style="--kpi-accent:${c.accent}">
          <div class="kpi-top">
            <span class="kpi-label">${escapeHtml(c.label)}</span>
            <span class="kpi-tag ${c.tagCls} num">${escapeHtml(c.tag)}</span>
          </div>
          <div class="kpi-value num ${c.valCls}">${escapeHtml(c.val)}</div>
          <div class="kpi-detail">${escapeHtml(c.detail)}</div>
        </article>
      `).join('');
    }

    const convEl = document.getElementById('projConventionsCard');
    if (convEl) {
      convEl.innerHTML = `
        <strong style="font-size:0.86rem;color:var(--text)">สมมติฐานทางบัญชีและแหล่งข้อมูลประมาณการ (Accounting Conventions)</strong>
        <ul class="proj-conventions-list">
          ${(assump.accounting_conventions || []).map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
        </ul>
      `;
    }
  }

  function renderProjectionRoiChart() {
    const ctx = document.getElementById('projectionRoiChart');
    if (!ctx || !STATE.data || typeof Chart === 'undefined') return;
    destroyChart('projRoi');

    const stocks = getProjectedStocks();
    const colors = getChartColors();
    const isCost = STATE.projBasis === 'cost';

    const subEl = document.getElementById('projectionChartSub');
    if (subEl) {
      subEl.textContent = isCost
        ? 'แสดงผลตอบแทนคาดหวังปี 2570 (รวมปันผลปกติ) เทียบกับต้นทุนเฉลี่ยแผน 3 ไม้ (ชี้ที่แท่งเพื่อดูราคาเป้าหมาย Fair Value และปันผล)'
        : 'แสดงผลตอบแทนคาดหวังปี 2570 (รวมปันผลปกติ) เทียบกับราคาปิดล่าสุด ณ 4 ธ.ค. 2569 (ชี้ที่แท่งเพื่อดูราคาเป้าหมาย Fair Value และปันผล)';
    }

    const roiKey = isCost ? 'expected_roi_from_3tranche_cost_pct' : 'expected_roi_from_spot_pct';
    const upKey = isCost ? 'price_upside_from_3tranche_cost_pct' : 'price_upside_from_spot_pct';
    const divKey = isCost ? 'regular_div_yield_on_3tranche_cost_pct' : 'regular_div_yield_on_spot_pct';

    const labels = stocks.map((s) => s.role === 'watchlist' ? `${s.symbol} (WL)` : `${s.symbol} (${s.weight_pct}%)`);
    const scKeys = ['bull', 'base', 'bear'];

    STATE.charts.projRoi = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'ดี (Bull · 25%)',
            data: stocks.map((s) => s.financial_projection.scenarios.bull.valuation_and_roi[roiKey]),
            backgroundColor: '#059669',
            borderRadius: 4
          },
          {
            label: 'ปานกลาง (Base · 50%)',
            data: stocks.map((s) => s.financial_projection.scenarios.base.valuation_and_roi[roiKey]),
            backgroundColor: '#2563eb',
            borderRadius: 4
          },
          {
            label: 'แย่ (Bear · 25%)',
            data: stocks.map((s) => s.financial_projection.scenarios.bear.valuation_and_roi[roiKey]),
            backgroundColor: '#dc2626',
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'top',
            align: 'start',
            labels: { color: colors.text, usePointStyle: true, font: { family: 'Noto Sans Thai', size: 12 } }
          },
          tooltip: {
            backgroundColor: colors.tooltipBg,
            padding: 11,
            bodyFont: { family: 'JetBrains Mono', size: 11.5 },
            callbacks: {
              label: (item) => {
                const st = stocks[item.dataIndex];
                const scKey = scKeys[item.datasetIndex];
                const vr = st.financial_projection.scenarios[scKey].valuation_and_roi;
                const val = item.parsed.y;
                const sign = val > 0 ? '+' : '';
                return ` ${item.dataset.label}: ${sign}${val.toFixed(2)}% (เป้า ฿${fmtPrice(vr.target_fair_value_thb)} · ราคา ${fmtPct(vr[upKey], true)} + ปันผล ${fmtPct(vr[divKey])})`;
              },
              afterBody: (items) => {
                const st = stocks[items[0].dataIndex];
                const pw = st.financial_projection.probability_weighted_summary_25_50_25;
                const pwRoi = isCost ? pw.expected_roi_from_3tranche_cost_pct : pw.expected_roi_from_spot_pct;
                return `\nถ่วงน้ำหนัก 25/50/25: ${fmtPct(pwRoi, true)} (Fair Value ฿${fmtPrice(pw.expected_fair_value_thb)})`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: colors.text, font: { family: 'JetBrains Mono', size: 11, weight: '600' } }
          },
          y: {
            grid: { color: colors.grid },
            ticks: {
              color: colors.muted,
              callback: (v) => `${v > 0 ? '+' : ''}${v}%`,
              font: { family: 'JetBrains Mono', size: 11 }
            }
          }
        }
      }
    });
  }

  function renderProjectionStockPills() {
    const wrap = document.getElementById('projStockPills');
    if (!wrap || !STATE.data) return;

    const stocks = getProjectedStocks();
    const allActive = STATE.projStockFilter === 'ALL' ? 'active' : '';
    wrap.innerHTML = `
      <button type="button" class="stock-pill-btn compare-pill ${allActive}" data-proj-stock="ALL">ครบทั้ง ${stocks.length} หุ้นแนะนำ</button>
      ${stocks.map((s) => {
        const active = STATE.projStockFilter === s.symbol ? 'active' : '';
        const tag = s.role === 'core' ? `${s.weight_pct}%` : 'WL';
        return `<button type="button" class="stock-pill-btn ${active}" data-proj-stock="${escapeHtml(s.symbol)}">${escapeHtml(s.symbol)}<span class="stock-pill-wt">${tag}</span></button>`;
      }).join('')}
    `;

    wrap.querySelectorAll('[data-proj-stock]').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.projStockFilter = btn.dataset.projStock;
        wrap.querySelectorAll('[data-proj-stock]').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        renderProjectionCards();
      });
    });
  }

  function renderProjectionCards() {
    const stack = document.getElementById('projectionCardsStack');
    if (!stack || !STATE.data) return;

    const allProj = getProjectedStocks();
    const filteredStocks = STATE.projStockFilter === 'ALL'
      ? allProj
      : allProj.filter((s) => s.symbol === STATE.projStockFilter);

    const scDefs = [
      { key: 'bull', label: 'ดี (Bull · 25%)', cls: 'text-emerald', rowCls: 'proj-row-bull', cardCls: 'driver-card-bull' },
      { key: 'base', label: 'ปานกลาง (Base · 50%)', cls: 'text-blue', rowCls: 'proj-row-base', cardCls: 'driver-card-base' },
      { key: 'bear', label: 'แย่ (Bear · 25%)', cls: 'text-rose', rowCls: 'proj-row-bear', cardCls: 'driver-card-bear' }
    ];
    const activeScs = STATE.projScenario === 'all'
      ? scDefs
      : scDefs.filter((x) => x.key === STATE.projScenario);

    stack.innerHTML = filteredStocks.map((s) => {
      const fp = s.financial_projection;
      const ttm = fp.baseline_ttm_q3_2026_actual;
      const fy26 = fp.baseline_fy2026e_consensus;
      const pw = fp.probability_weighted_summary_25_50_25;
      const rp = fp.reference_prices;

      const roleChip = s.role === 'core'
        ? `<span class="role-chip role-chip-core">Core ${s.weight_pct}%</span>`
        : '<span class="role-chip role-chip-watch">Watchlist</span>';

      const rowsHtml = activeScs.map((scDef) => {
        const sc = fp.scenarios[scDef.key];
        const f = sc.fy2027e_financials;
        const v = sc.valuation_and_roi;
        const roiCostPos = v.expected_roi_from_3tranche_cost_pct >= 0;
        const roiSpotPos = v.expected_roi_from_spot_pct >= 0;

        return `
          <tr class="${scDef.rowCls}">
            <td><strong class="${scDef.cls}">${scDef.label}</strong></td>
            <td class="num ${f.revenue_growth_yoy_vs_fy26e_pct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(f.revenue_growth_yoy_vs_fy26e_pct, true)}</td>
            <td class="num">${fmtMillions(f.revenue_or_operating_income_thb_m)}</td>
            <td class="num">${fmtMillions(f.net_income_thb_m)}</td>
            <td class="num">
              <strong>฿${fmtPrice(f.eps_thb)}</strong>
              <div style="font-size:0.7rem" class="${f.eps_growth_yoy_vs_fy26e_pct >= 0 ? 'text-emerald' : 'text-rose'}">(${fmtPct(f.eps_growth_yoy_vs_fy26e_pct, true)})</div>
            </td>
            <td class="num">${fmtPct(f.net_margin_pct)} / ${fmtPct(f.roe_pct)}</td>
            <td class="num text-emerald">฿${fmtPrice(f.regular_dps_thb)}</td>
            <td class="num">
              <div>P/E ${v.target_pe_fy27e_x.toFixed(1)}x</div>
              <div class="text-muted" style="font-size:0.7rem">P/BV ${v.target_pbv_fy27e_x.toFixed(2)}x</div>
            </td>
            <td class="num"><strong>฿${fmtPrice(v.target_fair_value_thb)}</strong></td>
            <td class="num ${roiCostPos ? 'text-emerald' : 'text-rose'}" style="font-weight:800">${fmtPct(v.expected_roi_from_3tranche_cost_pct, true)}</td>
            <td class="num ${roiSpotPos ? 'text-emerald' : 'text-rose'}">${fmtPct(v.expected_roi_from_spot_pct, true)}</td>
          </tr>
        `;
      }).join('');

      const driversHtml = activeScs.map((scDef) => {
        const kd = fp.scenarios[scDef.key].key_drivers;
        return `
          <div class="driver-card ${scDef.cardCls}">
            <span class="driver-card-title ${scDef.cls}">${scDef.label}</span>
            <p class="driver-line"><strong>รายได้/การเติบโต:</strong> ${escapeHtml(kd.growth_driver)}</p>
            <p class="driver-line"><strong>กำไร/มาร์จิ้น:</strong> ${escapeHtml(kd.margin_driver)}</p>
            <p class="driver-line"><strong>กรอบประเมินมูลค่า:</strong> ${escapeHtml(kd.multiple_driver)}</p>
          </div>
        `;
      }).join('');

      return `
        <article class="proj-stock-card" data-proj-card="${escapeHtml(s.symbol)}">
          <div class="proj-stock-head">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <strong class="sym-code" style="font-size:1.12rem">${escapeHtml(s.symbol)}</strong>
                ${roleChip}
                ${fp.is_bank ? '<span class="bank-badge">Bank Model</span>' : ''}
                <span class="score-pill">ถ่วงน้ำหนัก 25/50/25: เป้า ฿${fmtPrice(pw.expected_fair_value_thb)} · ROI 3 ไม้ ${fmtPct(pw.expected_roi_from_3tranche_cost_pct, true)}</span>
              </div>
              <div class="text-muted" style="font-size:0.78rem;margin-top:3px">
                ${escapeHtml(s.name_th)} · ฐานรายได้: ${escapeHtml(fp.revenue_metric_label_th)} · ราคา 4 ธ.ค.: <span class="num">฿${fmtPrice(rp.latest_price_2026_12_04_thb)}</span> · ทุนแผน 3 ไม้: <span class="num">฿${fmtPrice(rp.planned_avg_entry_3tranche_thb)}</span>
              </div>
            </div>
            <button type="button" class="btn-detail" data-proj-drawer="${escapeHtml(s.symbol)}">เปิด Detail Drawer →</button>
          </div>

          <div class="proj-baseline-strip">
            <div class="baseline-box">
              <span class="baseline-box-title">ฐานงบจริง TTM (${escapeHtml(ttm.as_of)})</span>
              <div class="baseline-metrics num">
                <span>รายได้: <strong>${fmtMillions(ttm.revenue_or_operating_income_thb_m)}</strong></span>
                <span>กำไรสุทธิ: <strong>${fmtMillions(ttm.net_income_thb_m)}</strong></span>
                <span>EPS: <strong>฿${fmtPrice(ttm.eps_thb)}</strong></span>
                <span>NPM / ROE: <strong>${fmtPct(ttm.net_margin_pct)} / ${fmtPct(ttm.roe_pct)}</strong></span>
              </div>
            </div>
            <div class="baseline-box">
              <span class="baseline-box-title">ฐานประมาณการ FY2026E Consensus (ปี 2569)</span>
              <div class="baseline-metrics num">
                <span>รายได้: <strong>${fmtMillions(fy26.revenue_or_operating_income_thb_m)}</strong></span>
                <span>กำไรสุทธิ: <strong>${fmtMillions(fy26.net_income_thb_m)}</strong></span>
                <span>EPS: <strong>฿${fmtPrice(fy26.eps_thb)}</strong></span>
                <span>NPM / ROE: <strong>${fmtPct(fy26.net_margin_pct)} / ${fmtPct(fy26.roe_pct)}</strong></span>
                <span>DPS ปกติ: <strong class="text-emerald">฿${fmtPrice(fy26.regular_dps_thb)}</strong></span>
              </div>
            </div>
          </div>

          <div class="table-wrap">
            <table class="proj-table">
              <thead>
                <tr>
                  <th>สถานการณ์ FY2027E (ปี 2570)</th>
                  <th>โต YoY (%)</th>
                  <th>รายได้รวม</th>
                  <th>กำไรสุทธิ</th>
                  <th>EPS (YoY)</th>
                  <th>Net Margin / ROE</th>
                  <th>ปันผลปกติ/หุ้น</th>
                  <th>Target Multiple</th>
                  <th>ราคาเป้าหมาย</th>
                  <th>ROI ทุน 3 ไม้</th>
                  <th>ROI ราคา 4 ธ.ค.</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>

          <div class="proj-drivers-grid ${activeScs.length === 1 ? 'single-col' : ''}">
            ${driversHtml}
          </div>

          ${ttm.note ? `<div class="proj-note-strip"><strong>หมายเหตุฐานงบ:</strong> ${escapeHtml(ttm.note)}</div>` : ''}
        </article>
      `;
    }).join('');

    stack.querySelectorAll('[data-proj-drawer]').forEach((btn) => {
      btn.addEventListener('click', () => openDrawer(btn.dataset.projDrawer));
    });
  }

  // ---------- Bootstrap ----------
  async function init() {
    initTheme();
    initUIEvents();
    initPriceChartToggle();
    initStockPriceExplorerEvents();
    initWaccIndicatorEvents();
    initProjectionEvents();

    try {
      const resp = await fetch('./data/pm_final_plan.json', { cache: 'no-store' });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} while loading ./data/pm_final_plan.json`);
      }
      STATE.data = await resp.json();
      STATE.budget = STATE.data.metadata?.sample_capital_thb || 100000;
      const budgetInput = document.getElementById('budgetInput');
      if (budgetInput) budgetInput.value = STATE.budget;

      renderHero();
      renderMediumPortfolioNote();
      renderKpiCards();
      renderExplorerSelector();
      renderWaccIndicatorsOverview();
      renderIndicatorsTable();
      renderProjectionsOverview();
      renderProjectionStockPills();
      renderProjectionCards();
      renderWatchlistAndExcluded();
      renderRiskRulesAndRoadmap();
      renderMacroAndReferences();
      initCalculatorEvents();
      updateBudgetDependentUI();
      renderAllCharts();
    } catch (err) {
      console.error('Failed to load investment plan data:', err);
      const errEl = document.getElementById('loadError');
      if (errEl) {
        errEl.textContent = `ไม่สามารถโหลดไฟล์ข้อมูลแผนการลงทุน (./data/pm_final_plan.json): ${err.message} — โปรดเปิดผ่าน HTTP Server หรือ GitHub Pages`;
        errEl.classList.remove('hidden');
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
