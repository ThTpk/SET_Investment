/* ==========================================================================
   SET Investment Platform — 3-Strategy Switcher & Long-Term / Hidden Gems UI
   Strategies:
     1. medium       -> ./data/pm_final_plan.json (managed by app.js)
     2. long-term    -> ./data/long_term_plan.json
     3. hidden-gems  -> ./data/hidden_gems_plan.json
   ========================================================================== */

(() => {
  'use strict';

  const S = {
    activeStrategy: 'medium',
    ltData: null,
    hgData: null,
    ltBudget: 100000,
    hgBudget: 100000,
    ltSymbol: 'ADVANC',
    ltTf: '6M',
    ltShowVal: true,
    ltShowEma: false,
    ltTab: 'moat_val',
    ltProjMetric: '1y',
    ltProjSc: 'all',
    ltProjStock: 'ALL',
    hgSymbol: 'VIH',
    hgTf: '6M',
    hgShowFv: true,
    hgShowEma: true,
    hgTab: 'audit',
    hgProjMetric: '1y',
    hgProjSc: 'all',
    hgProjStock: 'ALL',
    charts: {
      ltAlloc: null,
      ltMos: null,
      ltExplorer: null,
      ltMinis: {},
      ltProj: null,
      hgAlloc: null,
      hgAudit: null,
      hgExplorer: null,
      hgMinis: {},
      hgProj: null,
      customDrawer: null
    }
  };

  const PALETTE = ['#0d9488', '#0f4c81', '#2563eb', '#6366f1', '#d97706', '#059669', '#64748b'];
  const HG_PALETTE = ['#4f46e5', '#0d9488', '#2563eb', '#059669', '#d97706', '#7c3aed'];

  const NAV_BY_STRATEGY = {
    medium: [
      { href: '#overview', label: 'KPI' },
      { href: '#charts', label: 'กราฟพอร์ต' },
      { href: '#stock-prices', label: 'กราฟราคาหุ้น' },
      { href: '#core-portfolio', label: 'พอร์ตหลัก 6 หุ้น' },
      { href: '#wacc-indicators', label: 'WACC & Indicators' },
      { href: '#projections', label: 'Projection ปี 2570' },
      { href: '#watchlist', label: 'Watchlist & คัดออก' },
      { href: '#risk-roadmap', label: 'แผน 6 เดือน' },
      { href: '#macro-sources', label: 'มหภาค & อ้างอิง' }
    ],
    'long-term': [
      { href: '#lt-hero', label: 'งบ & สรุปพอร์ต' },
      { href: '#lt-kpi', label: 'KPI & MOS' },
      { href: '#lt-prices', label: 'กราฟราคา 10 หุ้น' },
      { href: '#lt-moat', label: 'Moat & Indicators' },
      { href: '#lt-projections', label: 'Projection 2570 & 3–5Y' }
    ],
    'hidden-gems': [
      { href: '#hg-hero', label: 'งบ & สภาพคล่อง' },
      { href: '#hg-kpi', label: 'KPI & Forensic' },
      { href: '#hg-prices', label: 'กราฟราคา 10 หุ้น' },
      { href: '#hg-audit', label: 'Audit 6 ด้าน & คัดออก' },
      { href: '#hg-projections', label: 'Projection 2570–2571' }
    ]
  };

  // ---------- Helpers ----------
  const U = () => window.SET_PLAN_SHARED;

  function esc(v) {
    return U() ? U().escapeHtml(v) : String(v ?? '');
  }
  function fmtThb(v, d = 0) {
    return U() ? U().fmtThb(v, d) : String(v ?? '—');
  }
  function fmtPrice(v) {
    return U() ? U().fmtPrice(v) : String(v ?? '—');
  }
  function fmtPct(v, plus = false, d = 2) {
    return U() ? U().fmtPct(v, plus, d) : String(v ?? '—');
  }
  function fmtRatio(v, suffix = 'x') {
    return U() ? U().fmtRatio(v, suffix) : String(v ?? '—');
  }
  function fmtThaiDate(s) {
    return U() ? U().fmtThaiDate(s) : String(s ?? '—');
  }
  function fmtShortDate(s) {
    return U() ? U().fmtShortDate(s) : String(s ?? '');
  }
  function addMonthsThai(isoStr, addMonths) {
    if (!isoStr) return '—';
    const parts = String(isoStr).split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return isoStr;
    const d = new Date(Date.UTC(parts[0], parts[1] - 1 + addMonths, parts[2]));
    const iso = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    return fmtThaiDate(iso);
  }
  function colors() {
    return U() ? U().getChartColors() : { text: '#334155', muted: '#64748b', grid: 'rgba(15,23,42,0.08)', tooltipBg: '#0f172a', tooltipBorder: '#1e293b', surface: '#ffffff' };
  }
  function fmtBn(v) {
    if (v === null || v === undefined || Number.isNaN(v)) return '—';
    return `${Number(v).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} พันลบ.`;
  }
  function fmtM(v, d = 1) {
    if (v === null || v === undefined || Number.isNaN(v)) return '—';
    return `${Number(v).toLocaleString('th-TH', { minimumFractionDigits: d, maximumFractionDigits: d })} ลบ.`;
  }
  function sliceTf(arr, tf) {
    const n = tf === '1M' ? 21 : tf === '3M' ? 63 : 126;
    if (!Array.isArray(arr) || arr.length <= n) return arr || [];
    return arr.slice(arr.length - n);
  }
  function destroyCh(key) {
    if (S.charts[key]) {
      S.charts[key].destroy();
      S.charts[key] = null;
    }
  }
  function destroyMap(mapKey) {
    Object.values(S.charts[mapKey] || {}).forEach((ch) => { if (ch) ch.destroy(); });
    S.charts[mapKey] = {};
  }

  function makeGuideLinesPlugin(id, guideLines, cTheme) {
    return {
      id,
      afterDatasetsDraw(chart) {
        const { ctx: c, chartArea, scales: { y } } = chart;
        if (!chartArea || !y || !guideLines.length) return;
        c.save();
        const items = guideLines
          .filter((g) => g.value !== null && g.value !== undefined && !Number.isNaN(g.value))
          .map((g) => ({ ...g, yRaw: y.getPixelForValue(g.value) }))
          .filter((g) => g.yRaw >= chartArea.top - 4 && g.yRaw <= chartArea.bottom + 4)
          .sort((a, b) => a.yRaw - b.yRaw);
        let lastY = chartArea.top + 10;
        items.forEach((g) => {
          c.beginPath();
          c.setLineDash(g.dash || [4, 4]);
          c.strokeStyle = g.color;
          c.lineWidth = g.dash && g.dash.length === 0 ? 1.25 : 1.4;
          c.moveTo(chartArea.left, g.yRaw);
          c.lineTo(chartArea.right, g.yRaw);
          c.stroke();

          if (g.label) {
            let ly = Math.max(g.yRaw - 3, lastY);
            if (ly > chartArea.bottom - 4) ly = chartArea.bottom - 4;
            lastY = ly + 13;
            c.setLineDash([]);
            c.font = '600 10px "JetBrains Mono", monospace';
            const tw = c.measureText(g.label).width;
            c.fillStyle = cTheme.surface;
            c.globalAlpha = 0.88;
            c.fillRect(chartArea.right - tw - 10, ly - 10, tw + 8, 13);
            c.globalAlpha = 1;
            c.fillStyle = g.color;
            c.textAlign = 'right';
            c.fillText(g.label, chartArea.right - 5, ly);
          }
        });
        c.restore();
      }
    };
  }

  // ---------- Strategy Switcher & Topbar Sync ----------
  function parseStrategyFromHash() {
    const h = (location.hash || '').replace(/^#/, '');
    if (h === 'strategy=long-term' || h.startsWith('lt-')) return 'long-term';
    if (h === 'strategy=hidden-gems' || h.startsWith('hg-')) return 'hidden-gems';
    if (h === 'strategy=medium') return 'medium';
    return null;
  }

  function updateTopbarNav(strategy) {
    const nav = document.getElementById('navLinks');
    const menuBtn = document.getElementById('mobileMenuBtn');
    if (!nav) return;
    const links = NAV_BY_STRATEGY[strategy] || NAV_BY_STRATEGY.medium;
    nav.innerHTML = links.map((l) => `<a href="${l.href}">${esc(l.label)}</a>`).join('');
    nav.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        nav.classList.remove('open');
        if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  async function switchStrategy(strategy, updateHash = true) {
    if (!['medium', 'long-term', 'hidden-gems'].includes(strategy)) strategy = 'medium';
    S.activeStrategy = strategy;

    // Close drawer if open
    if (U()) U().closeDrawer();

    // Update strategy switcher tabs
    document.querySelectorAll('.strategy-tab').forEach((btn) => {
      const active = btn.dataset.strategy === strategy;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    // Toggle strategy views
    document.getElementById('strategyViewMedium').classList.toggle('hidden', strategy !== 'medium');
    document.getElementById('strategyViewLongTerm').classList.toggle('hidden', strategy !== 'long-term');
    document.getElementById('strategyViewHiddenGems').classList.toggle('hidden', strategy !== 'hidden-gems');

    updateTopbarNav(strategy);

    if (updateHash) {
      const targetHash = `#strategy=${strategy}`;
      if (location.hash !== targetHash) {
        history.replaceState(null, '', targetHash);
      }
    }

    const errEl = document.getElementById('loadError');
    if (errEl) errEl.classList.add('hidden');

    if (strategy === 'long-term') {
      await ensureLongTermLoaded();
      renderLongTermAll();
    } else if (strategy === 'hidden-gems') {
      await ensureHiddenGemsLoaded();
      renderHiddenGemsAll();
    }
  }

  async function ensureLongTermLoaded() {
    if (S.ltData) return;
    const resp = await fetch('./data/long_term_plan.json', { cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ./data/long_term_plan.json`);
    S.ltData = await resp.json();
  }

  async function ensureHiddenGemsLoaded() {
    if (S.hgData) return;
    const resp = await fetch('./data/hidden_gems_plan.json', { cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ./data/hidden_gems_plan.json`);
    S.hgData = await resp.json();
  }

  // ==========================================================================
  // STRATEGY 2: LONG-TERM 3–5Y+ (QUALITY VALUE & ECONOMIC MOAT)
  // ==========================================================================
  function moatBadgeHtml(rating) {
    const r = (rating || '').toLowerCase();
    const cls = r === 'wide' ? 'moat-wide' : r.includes('wide') ? 'moat-narrow-wide' : 'moat-narrow';
    return `<span class="moat-badge ${cls}">${esc(rating)} Moat</span>`;
  }

  function renderLongTermAll() {
    if (!S.ltData) return;
    renderLtHeroAndKpi();
    renderLtAllocationAndMosCharts();
    renderLtStockSelector();
    renderLtExplorer();
    renderLtMiniCharts();
    renderLtCoreAndWatchlistCards();
    renderLtIndicatorsTable();
    renderLtProjChart();
    renderLtProjStockPills();
    renderLtProjCards();
  }

  function renderLtHeroAndKpi() {
    const d = S.ltData;
    const rp = d.recommended_portfolio;
    const m = rp.portfolio_weighted_metrics;
    const sc = m.scenario_expected_returns;

    document.getElementById('ltDateBadge').textContent = `ข้อมูล ณ ${fmtThaiDate(d.metadata.data_as_of_date)}`;
    document.getElementById('ltHeroSubtitle').textContent = rp.allocation_rationale;

    document.getElementById('ltHeroStrip').innerHTML = `
      <div class="set-strip-item">
        <span class="strip-label">โครงสร้างพอร์ต</span>
        <strong class="strip-value num">Core 6 (${m.equity_weight_pct}%) + Cash ${m.cash_reserve_pct}%</strong>
        <span class="strip-sub">Wide Moat ${m.wide_moat_share_of_equity_pct.toFixed(1)}% ของส่วนหุ้น</span>
      </div>
      <div class="set-strip-divider"></div>
      <div class="set-strip-item">
        <span class="strip-label">ROIC vs Blume WACC (Non-Bank)</span>
        <strong class="strip-value num">${m.weighted_roic_fy25_non_bank_pct.toFixed(2)}% vs ${m.weighted_dataset_wacc_blume_non_bank_pct.toFixed(2)}%</strong>
        <span class="strip-sub num">Weighted Moat Score ${m.weighted_moat_score_10.toFixed(2)}/10</span>
      </div>
      <div class="set-strip-divider"></div>
      <div class="set-strip-item">
        <span class="strip-label">Weighted MOS / 3Y CAGR (Base)</span>
        <strong class="strip-value num">MOS ${m.weighted_margin_of_safety_pct.toFixed(2)}% · CAGR +${sc.base.total_portfolio_3y_cagr_pct.toFixed(2)}%</strong>
        <span class="strip-sub num">SET Beta ${m.weighted_beta_set_official.toFixed(2)} (Blume ${m.weighted_beta_blume.toFixed(2)})</span>
      </div>
    `;

    updateLtBudgetUI();

    const ltNoteEl = document.getElementById('ltPortfolioNote');
    if (ltNoteEl) {
      const asOf = d.metadata?.data_as_of_date || '2026-12-18';
      const coreStr = (rp.core_holdings || []).map((h) => `${h.symbol} ${h.weight_pct}%`).join(', ');
      const watchStr = (d.watchlist || []).map((w) => w.symbol).join(', ');
      const startThai = fmtThaiDate(asOf);
      const m3Thai = addMonthsThai(asOf, 3);
      const m6Thai = addMonthsThai(asOf, 6);
      ltNoteEl.innerHTML = `
        <div class="port-note-head">
          <div class="port-note-title-wrap">
            <span class="port-note-kicker">Recommended Portfolio Note · พอร์ตระยะยาว 3–5 ปี+</span>
            <h3 class="port-note-title">📌 หมายเหตุพอร์ตแนะนำ (Quality Value &amp; Moat) &amp; รอบทบทวน 3 / 6 เดือน</h3>
          </div>
          <div class="port-note-milestones num">
            <span class="milestone-pill">เริ่มแผน: ${esc(startThai)}</span>
            <span class="milestone-pill milestone-pill-3m">เช็กผล 3 เดือน: ${esc(m3Thai)}</span>
            <span class="milestone-pill milestone-pill-6m">Rebalance 6 เดือน: ${esc(m6Thai)}</span>
          </div>
        </div>
        <div class="port-note-grid">
          <div class="port-note-col port-note-col-1">
            <div class="port-note-col-head">
              <span class="port-note-num">1</span>
              <h4 class="port-note-col-title">แนวทางจัดพอร์ตแนะนำ (Why &amp; How)</h4>
            </div>
            <p class="port-note-body">
              จัดสรร<strong>หุ้นหลักคุณภาพสูง &amp; คูเมืองแกร่ง ${m.equity_weight_pct}%</strong> (${esc(coreStr)}) คู่กับ<strong>เงินสด Dry Powder ${m.cash_reserve_pct}%</strong> เพื่อรับผลตอบแทนทบต้นระยะยาว โดยมี <strong>Margin of Safety เฉลี่ย ${m.weighted_margin_of_safety_pct.toFixed(2)}%</strong> และ <strong>ROIC−WACC Spread +${m.weighted_roic_minus_wacc_non_bank_pct.toFixed(2)}%</strong>
            </p>
            <p class="port-note-body">
              ทยอยสะสมเมื่อราคาเข้า <strong>Buy Zone</strong> รับปันผลปกติเฉลี่ย <span class="num">${m.weighted_regular_div_yield_equity_pct.toFixed(2)}%</span> (รวมเงินสด <span class="num">${m.weighted_regular_div_yield_total_port_pct.toFixed(2)}%</span>) และเก็บเงินสด ${m.cash_reserve_pct}% ไว้ซื้อเพิ่มช่วงตลาดปรับฐาน
            </p>
          </div>

          <div class="port-note-col port-note-col-2">
            <div class="port-note-col-head">
              <span class="port-note-num">2</span>
              <h4 class="port-note-col-title">เช็กพอยต์ครบ 3 เดือน &amp; 6 เดือน (Return vs Plan)</h4>
            </div>
            <ul class="port-note-list">
              <li>ตรวจ <strong>Total Return จริง (ราคา + ปันผล)</strong> เทียบแผน 1Y Base <strong class="num">${fmtPct(sc.base.total_portfolio_1y_fy2027e_roi_pct, true)}</strong> (Bull <span class="num">${fmtPct(sc.bull.total_portfolio_1y_fy2027e_roi_pct, true)}</span> / Bear <span class="num">${fmtPct(sc.bear.total_portfolio_1y_fy2027e_roi_pct, true)}</span>) และเส้นทางสู่ 3Y CAGR <strong class="num">${fmtPct(sc.base.total_portfolio_3y_cagr_pct, true)}</strong></li>
              <li>เทียบดัชนี <strong>SET Index</strong>, ตรวจงบ/ROIC รายไตรมาสว่าไม่เข้าเงื่อนไข Thesis Breakers และเช็ก Max Drawdown</li>
            </ul>
            <div class="port-note-callout">
              <strong>รอบ 3 เดือน (${esc(m3Thai)}):</strong> ใช้ตรวจติดตามผลและคุณภาพธุรกิจเป็นหลัก <strong>ยังไม่ปรับพอร์ตใหญ่</strong> หากคูเมืองธุรกิจและพื้นฐานไม่เปลี่ยน
            </div>
          </div>

          <div class="port-note-col port-note-col-3">
            <div class="port-note-col-head">
              <span class="port-note-num">3</span>
              <h4 class="port-note-col-title">กติกาปรับพอร์ตทุก 6 เดือน (Semi-Annual Rebalancing)</h4>
            </div>
            <ul class="port-note-list">
              <li>เมื่อครบ 6 เดือน (<strong>${esc(m6Thai)}</strong>) และ<strong>ทุกๆ 6 เดือนถัดไป</strong> ทำการ <strong>Rebalance พอร์ต</strong> ดึงน้ำหนักหุ้น/เงินสดกลับสู่กรอบ ${m.equity_weight_pct}/${m.cash_reserve_pct}</li>
              <li>ทยอยขายทำกำไรตัวที่ราคาวิ่งเกิน Base Fair Value หรือพื้นฐาน/คูเมืองอ่อนลง</li>
              <li>สับเปลี่ยนหุ้นจาก <strong>Watchlist (${esc(watchStr)})</strong> ที่ราคาย่อเข้า Buy Zone เข้ามาเสริมพอร์ต</li>
            </ul>
          </div>
        </div>
      `;
    }

    document.getElementById('ltWaccMetaNote').textContent =
      `Rf ${d.wacc_assumptions.risk_free_rate_pct.toFixed(2)}% · ERP ${d.wacc_assumptions.equity_risk_premium_pct.toFixed(2)}% · Discount Rate เฉลี่ย ${m.weighted_valuation_discount_rate_pct.toFixed(2)}%`;

    const kpis = [
      {
        label: 'Non-Bank ROIC vs Blume WACC',
        tag: `Spread Raw +${m.weighted_roic_minus_wacc_non_bank_pct.toFixed(2)}%`,
        tagCls: 'kpi-tag-emerald',
        accent: 'var(--emerald)',
        val: `${m.weighted_roic_fy25_non_bank_pct.toFixed(2)}% vs ${m.weighted_dataset_wacc_blume_non_bank_pct.toFixed(2)}%`,
        valCls: 'text-emerald',
        detail: `Raw WACC ${m.weighted_dataset_wacc_non_bank_pct.toFixed(2)}% · ROE เฉลี่ยทั้งหมด ${m.weighted_roe_fy25_all_pct.toFixed(2)}%`
      },
      {
        label: 'Weighted Margin of Safety (MOS)',
        tag: `Upside +${m.weighted_upside_to_base_fv_pct.toFixed(2)}%`,
        tagCls: 'kpi-tag-blue',
        accent: 'var(--blue)',
        val: `${m.weighted_margin_of_safety_pct.toFixed(2)}%`,
        valCls: 'text-blue',
        detail: `Forward P/E เฉลี่ย ${m.weighted_forward_pe.toFixed(2)}x · Moat Score เฉลี่ย ${m.weighted_moat_score_10.toFixed(2)} / 10`
      },
      {
        label: 'ปันผลปกติเฉลี่ย (Regular Yield)',
        tag: `พอร์ตรวม ${m.weighted_regular_div_yield_total_port_pct.toFixed(2)}%`,
        tagCls: 'kpi-tag-amber',
        accent: 'var(--amber)',
        val: `${m.weighted_regular_div_yield_equity_pct.toFixed(2)}%`,
        valCls: 'text-emerald',
        detail: `ส่วนหุ้น 90% (รวมเงินสด 10% ดอกเบี้ย ${m.cash_yield_assumption_pct.toFixed(1)}% = ${m.weighted_regular_div_yield_total_port_pct.toFixed(2)}%)`
      },
      {
        label: 'คาดการณ์ ROI ปีหน้า 2570 (พอร์ตรวม)',
        tag: `Bull +${sc.bull.total_portfolio_1y_fy2027e_roi_pct.toFixed(1)}%`,
        tagCls: 'kpi-tag-emerald',
        accent: 'var(--accent)',
        val: `+${sc.base.total_portfolio_1y_fy2027e_roi_pct.toFixed(1)}%`,
        valCls: 'text-emerald',
        detail: `Bear ${sc.bear.total_portfolio_1y_fy2027e_roi_pct.toFixed(1)}% / Base +${sc.base.total_portfolio_1y_fy2027e_roi_pct.toFixed(1)}% / Bull +${sc.bull.total_portfolio_1y_fy2027e_roi_pct.toFixed(1)}%`
      },
      {
        label: 'คาดการณ์ 3Y CAGR (พอร์ตรวม 2570–2572)',
        tag: `Bull +${sc.bull.total_portfolio_3y_cagr_pct.toFixed(1)}%`,
        tagCls: 'kpi-tag-emerald',
        accent: 'var(--emerald)',
        val: `+${sc.base.total_portfolio_3y_cagr_pct.toFixed(1)}%/ปี`,
        valCls: 'text-emerald',
        detail: `Bear +${sc.bear.total_portfolio_3y_cagr_pct.toFixed(1)}% / Base +${sc.base.total_portfolio_3y_cagr_pct.toFixed(1)}% / Bull +${sc.bull.total_portfolio_3y_cagr_pct.toFixed(1)}% (สะสม 3 ปี Base +${sc.base.total_portfolio_3y_cumulative_pct.toFixed(1)}%)`
      },
      {
        label: 'คาดการณ์ 5Y CAGR & Portfolio Beta',
        tag: `SET Beta ${m.weighted_beta_set_official.toFixed(2)}`,
        tagCls: 'kpi-tag-blue',
        accent: 'var(--primary)',
        val: `+${sc.base.total_portfolio_5y_cagr_pct.toFixed(2)}%/ปี`,
        valCls: '',
        detail: `5Y CAGR: Bear +${sc.bear.total_portfolio_5y_cagr_pct.toFixed(2)}% / Bull +${sc.bull.total_portfolio_5y_cagr_pct.toFixed(2)}%`
      }
    ];

    document.getElementById('ltKpiGrid').innerHTML = kpis.map((c) => `
      <article class="kpi-card" style="--kpi-accent:${c.accent}">
        <div class="kpi-top">
          <span class="kpi-label">${esc(c.label)}</span>
          <span class="kpi-tag ${c.tagCls} num">${esc(c.tag)}</span>
        </div>
        <div class="kpi-value num ${c.valCls}" style="font-size:1.38rem">${esc(c.val)}</div>
        <div class="kpi-detail">${esc(c.detail)}</div>
      </article>
    `).join('');
  }

  function updateLtBudgetUI() {
    if (!S.ltData) return;
    const m = S.ltData.recommended_portfolio.portfolio_weighted_metrics;
    const sc = m.scenario_expected_returns;
    const b = S.ltBudget;

    document.getElementById('ltCalcSummary').innerHTML = `
      <div class="calc-stat">
        <span class="calc-stat-label">ส่วนหุ้น Core 6 (${m.equity_weight_pct}%)</span>
        <strong class="calc-stat-val num">${fmtThb(b * (m.equity_weight_pct / 100))}</strong>
      </div>
      <div class="calc-stat">
        <span class="calc-stat-label">เงินสดสำรอง (${m.cash_reserve_pct}%)</span>
        <strong class="calc-stat-val num">${fmtThb(b * (m.cash_reserve_pct / 100))}</strong>
      </div>
      <div class="calc-stat">
        <span class="calc-stat-label">ปันผลปกติ/ปี (พอร์ตรวม ${m.weighted_regular_div_yield_total_port_pct.toFixed(2)}%)</span>
        <strong class="calc-stat-val num text-emerald">${fmtThb(b * (m.weighted_regular_div_yield_total_port_pct / 100))}</strong>
      </div>
      <div class="calc-stat">
        <span class="calc-stat-label">คาดการณ์มูลค่า 3 ปี (Base +${sc.base.total_portfolio_3y_cumulative_pct.toFixed(1)}%)</span>
        <strong class="calc-stat-val num text-emerald">${fmtThb(b * (1 + sc.base.total_portfolio_3y_cumulative_pct / 100))}</strong>
      </div>
    `;
    renderLtCoreAndWatchlistCards();
    renderLtAllocationAndMosCharts();
  }

  function renderLtAllocationAndMosCharts() {
    if (!S.ltData || typeof Chart === 'undefined') return;
    const cTheme = colors();

    // 1. Allocation Doughnut
    const ctx1 = document.getElementById('ltAllocationChart');
    if (ctx1) {
      destroyCh('ltAlloc');
      const core = S.ltData.recommended_portfolio.core_holdings;
      const cashPct = S.ltData.recommended_portfolio.cash_reserve.weight_pct;
      S.charts.ltAlloc = new Chart(ctx1, {
        type: 'doughnut',
        data: {
          labels: [...core.map((h) => `${h.symbol} (${h.weight_pct}%)`), `CASH (${cashPct}%)`],
          datasets: [{
            data: [...core.map((h) => h.weight_pct), cashPct],
            backgroundColor: PALETTE,
            borderColor: cTheme.surface,
            borderWidth: 3
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '58%',
          plugins: {
            legend: { position: 'right', labels: { color: cTheme.text, usePointStyle: true, font: { family: 'Noto Sans Thai', size: 12 } } },
            tooltip: {
              backgroundColor: cTheme.tooltipBg,
              callbacks: { label: (it) => ` ${it.label}: ${fmtThb(S.ltBudget * (it.parsed / 100))}` }
            }
          }
        }
      });
    }

    // 2. MOS & Upside Bar Chart (All 10)
    const ctx2 = document.getElementById('ltMosChart');
    if (ctx2) {
      destroyCh('ltMos');
      const comps = S.ltData.companies;
      S.charts.ltMos = new Chart(ctx2, {
        type: 'bar',
        data: {
          labels: comps.map((c) => c.tier === 'core' ? `${c.symbol} (${c.portfolio_weight_pct}%)` : `${c.symbol} (WL)`),
          datasets: [
            { label: 'Margin of Safety (%)', data: comps.map((c) => c.intrinsic_valuation.margin_of_safety_pct), backgroundColor: '#0d9488', borderRadius: 4 },
            { label: 'Upside สู่ Base FV (%)', data: comps.map((c) => c.intrinsic_valuation.upside_to_base_fv_pct), backgroundColor: '#2563eb', borderRadius: 4 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { position: 'top', align: 'start', labels: { color: cTheme.text, usePointStyle: true, font: { family: 'Noto Sans Thai', size: 11.5 } } },
            tooltip: {
              backgroundColor: cTheme.tooltipBg,
              callbacks: { label: (it) => ` ${it.dataset.label}: ${it.parsed.y.toFixed(2)}%` }
            }
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: cTheme.text, font: { family: 'JetBrains Mono', size: 10 } } },
            y: { grid: { color: cTheme.grid }, ticks: { color: cTheme.muted, callback: (v) => `${v}%`, font: { family: 'JetBrains Mono', size: 10.5 } } }
          }
        }
      });
    }
  }

  function renderLtStockSelector() {
    const wrap = document.getElementById('ltStockSelector');
    if (!wrap || !S.ltData) return;
    const core = S.ltData.companies.filter((c) => c.tier === 'core');
    const watch = S.ltData.companies.filter((c) => c.tier !== 'core');
    const mkBtn = (c) => `
      <button type="button" class="stock-pill-btn ${S.ltSymbol === c.symbol ? 'active' : ''}" data-lt-sym="${esc(c.symbol)}">
        ${esc(c.symbol)}${c.portfolio_weight_pct > 0 ? `<span class="stock-pill-wt">${c.portfolio_weight_pct}%</span>` : ''}
      </button>
    `;
    wrap.innerHTML = `
      <div class="selector-group-row"><span class="selector-group-label">Top 6 Core</span>${core.map(mkBtn).join('')}</div>
      <div class="selector-group-row"><span class="selector-group-label">Watchlist 4</span>${watch.map(mkBtn).join('')}</div>
    `;
    wrap.querySelectorAll('[data-lt-sym]').forEach((btn) => {
      btn.addEventListener('click', () => selectLtSymbol(btn.dataset.ltSym, false));
    });
  }

  function selectLtSymbol(sym, scrollToCard = false) {
    S.ltSymbol = sym;
    document.querySelectorAll('[data-lt-sym]').forEach((b) => b.classList.toggle('active', b.dataset.ltSym === sym));
    document.querySelectorAll('[data-lt-mini]').forEach((c) => c.classList.toggle('is-active', c.dataset.ltMini === sym));
    renderLtExplorer();
    if (scrollToCard) {
      const card = document.getElementById('ltPriceExplorerCard');
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function renderLtExplorer() {
    const ctx = document.getElementById('ltExplorerChart');
    if (!ctx || !S.ltData || typeof Chart === 'undefined') return;
    destroyCh('ltExplorer');

    const comp = S.ltData.companies.find((c) => c.symbol === S.ltSymbol) || S.ltData.companies[0];
    const cTheme = colors();
    const series = sliceTf(comp.daily_close_6m || [], S.ltTf);
    const closes = series.map((p) => p.close);
    const first = closes[0] || comp.latest_price_thb;
    const last = closes[closes.length - 1] || comp.latest_price_thb;
    const retPct = ((last - first) / first) * 100;
    const hi = Math.max(...closes);
    const lo = Math.min(...closes);
    const iv = comp.intrinsic_valuation;
    const ti = comp.technical_indicators;

    const guides = [];
    if (S.ltShowVal) {
      guides.push(
        { value: iv.base_fair_value_thb, label: `Base FV ${fmtPrice(iv.base_fair_value_thb)}`, short: 'Base FV', color: '#059669', dash: [5, 4] },
        { value: iv.buy_zone_thb[1], label: `Buy Top ${fmtPrice(iv.buy_zone_thb[1])}`, short: 'Buy Zone บน', color: '#0d9488', dash: [4, 4] },
        { value: iv.buy_zone_thb[0], label: `Buy Low ${fmtPrice(iv.buy_zone_thb[0])}`, short: 'Buy Zone ล่าง', color: '#d97706', dash: [4, 4] }
      );
    }
    if (S.ltShowEma && ti) {
      guides.push(
        { value: ti.ema20, label: `EMA20 ${fmtPrice(ti.ema20)}`, short: 'EMA20', color: '#06b6d4', dash: [] },
        { value: ti.ema50, label: `EMA50 ${fmtPrice(ti.ema50)}`, short: 'EMA50', color: '#8b5cf6', dash: [] },
        { value: ti.ema200, label: `EMA200 ${fmtPrice(ti.ema200)}`, short: 'EMA200', color: '#ec4899', dash: [6, 3] }
      );
    }

    document.getElementById('ltRefLegend').innerHTML = guides.length
      ? guides.map((g) => `<span class="ref-tag"><span class="ref-dot" style="background:${g.color}"></span>${esc(g.short)}: ฿${fmtPrice(g.value)}</span>`).join('')
      : '<span class="text-muted" style="font-size:0.76rem">ไม่ได้เปิดเส้นอ้างอิงเพิ่มเติม</span>';

    document.getElementById('ltExplorerSummary').innerHTML = `
      <div class="explorer-summary-metrics">
        <div class="exp-metric">
          <span class="exp-metric-label">${comp.tier === 'core' ? `Core ${comp.portfolio_weight_pct}%` : 'Watchlist'} · ${esc(comp.sector_th)}</span>
          <strong class="exp-metric-val num" style="color:var(--primary)">${esc(comp.symbol)} · ฿${fmtPrice(comp.latest_price_thb)}</strong>
        </div>
        <div class="exp-metric">
          <span class="exp-metric-label">เปลี่ยนแปลง (${esc(S.ltTf)})</span>
          <strong class="exp-metric-val num ${retPct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(retPct, true)}</strong>
        </div>
        <div class="exp-metric">
          <span class="exp-metric-label">High – Low (${esc(S.ltTf)})</span>
          <strong class="exp-metric-val num">฿${fmtPrice(lo)} – ฿${fmtPrice(hi)}</strong>
        </div>
        <div class="exp-metric">
          <span class="exp-metric-label">Base Fair Value / MOS</span>
          <strong class="exp-metric-val num text-emerald">฿${fmtPrice(iv.base_fair_value_thb)} (${iv.margin_of_safety_pct.toFixed(1)}%)</strong>
        </div>
        <div class="exp-metric">
          <span class="exp-metric-label">RSI(14) · Moat</span>
          <strong class="exp-metric-val num">${ti.rsi14.toFixed(1)} · ${esc(comp.moat_and_governance.moat_rating)}</strong>
        </div>
      </div>
      <button type="button" class="btn-detail" id="ltExpDrawerBtn">เปิด Detail Drawer (${esc(comp.symbol)}) →</button>
    `;
    document.getElementById('ltExpDrawerBtn').addEventListener('click', () => openLtDrawer(comp.symbol));

    const allV = [...closes, ...guides.map((g) => g.value)];
    const minV = Math.min(...allV);
    const maxV = Math.max(...allV);
    const pad = Math.max((maxV - minV) * 0.08, last * 0.015);

    S.charts.ltExplorer = new Chart(ctx, {
      type: 'line',
      data: {
        labels: series.map((p) => fmtShortDate(p.date)),
        datasets: [{
          data: closes,
          borderColor: '#0d9488',
          backgroundColor: 'rgba(13, 148, 136, 0.13)',
          borderWidth: 2.4,
          pointRadius: S.ltTf === '1M' ? 2.5 : 0,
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
            backgroundColor: cTheme.tooltipBg,
            callbacks: {
              title: (it) => fmtThaiDate(series[it[0].dataIndex].date),
              label: (it) => ` ราคาปิด: ฿${fmtPrice(it.parsed.y)}`
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: cTheme.muted, maxTicksLimit: 10, font: { family: 'Noto Sans Thai', size: 11 } } },
          y: { min: Math.max(0, minV - pad), max: maxV + pad, grid: { color: cTheme.grid }, ticks: { color: cTheme.muted, callback: (v) => `฿${Number(v).toFixed(v < 10 ? 2 : 0)}`, font: { family: 'JetBrains Mono', size: 11 } } }
        }
      },
      plugins: [makeGuideLinesPlugin('ltGuideLines', guides, cTheme)]
    });
  }

  function renderLtMiniCharts() {
    const grid = document.getElementById('ltMiniChartsGrid');
    if (!grid || !S.ltData || typeof Chart === 'undefined') return;
    destroyMap('ltMinis');
    const cTheme = colors();
    const core = S.ltData.companies.filter((c) => c.tier === 'core');

    grid.innerHTML = core.map((c) => {
      const ser = c.daily_close_6m || [];
      const ret6 = ser.length >= 2 ? ((ser[ser.length - 1].close - ser[0].close) / ser[0].close) * 100 : c.returns_pct['6m'];
      const iv = c.intrinsic_valuation;
      return `
        <article class="mini-chart-card ${S.ltSymbol === c.symbol ? 'is-active' : ''}" data-lt-mini="${esc(c.symbol)}" tabindex="0" role="button">
          <div class="mini-card-head">
            <div class="mini-card-left">
              <div class="mini-card-sym">
                <span>${esc(c.symbol)}</span>
                <span class="score-pill" style="font-size:0.72rem;padding:2px 6px">${c.portfolio_weight_pct}%</span>
                ${moatBadgeHtml(c.moat_and_governance.moat_rating)}
              </div>
              <span class="text-muted" style="font-size:0.73rem">${esc(c.sector_th)}</span>
            </div>
            <div class="mini-card-right num">
              <div class="mini-card-price">฿${fmtPrice(c.latest_price_thb)}</div>
              <div class="mini-card-ret ${ret6 >= 0 ? 'text-emerald' : 'text-rose'}">6M: ${fmtPct(ret6, true)}</div>
            </div>
          </div>
          <div class="chart-box chart-box-mini"><canvas id="ltMini_${esc(c.symbol)}"></canvas></div>
          <div class="mini-card-foot num">
            <span class="text-amber">Buy ฿${fmtPrice(iv.buy_zone_thb[0])}–${fmtPrice(iv.buy_zone_thb[1])}</span>
            <span class="text-emerald">FV ฿${fmtPrice(iv.base_fair_value_thb)} (MOS ${iv.margin_of_safety_pct.toFixed(1)}%)</span>
          </div>
        </article>
      `;
    }).join('');

    core.forEach((c) => {
      const card = grid.querySelector(`[data-lt-mini="${c.symbol}"]`);
      if (card) card.addEventListener('click', () => selectLtSymbol(c.symbol, true));
      const cv = document.getElementById(`ltMini_${c.symbol}`);
      if (!cv) return;
      const ser = c.daily_close_6m || [];
      const closes = ser.map((p) => p.close);
      const iv = c.intrinsic_valuation;
      const allV = [...closes, iv.buy_zone_thb[0], iv.buy_zone_thb[1]];
      S.charts.ltMinis[c.symbol] = new Chart(cv, {
        type: 'line',
        data: {
          labels: ser.map((p) => fmtShortDate(p.date)),
          datasets: [{
            data: closes,
            borderColor: '#0d9488',
            backgroundColor: 'rgba(13,148,136,0.12)',
            borderWidth: 1.8,
            pointRadius: 0,
            fill: true,
            tension: 0.16
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { backgroundColor: cTheme.tooltipBg, callbacks: { title: (it) => fmtThaiDate(ser[it[0].dataIndex].date), label: (it) => ` ฿${fmtPrice(it.parsed.y)}` } } },
          scales: {
            x: { display: false },
            y: { min: Math.min(...allV) * 0.985, max: Math.max(...allV) * 1.015, grid: { color: cTheme.grid }, ticks: { color: cTheme.muted, maxTicksLimit: 4, font: { family: 'JetBrains Mono', size: 9.5 } } }
          }
        },
        plugins: [makeGuideLinesPlugin(`ltMiniLn_${c.symbol}`, [
          { value: iv.buy_zone_thb[0], color: '#d97706', dash: [3, 3] },
          { value: iv.buy_zone_thb[1], color: '#059669', dash: [3, 3] }
        ], cTheme)]
      });
    });
  }

  function renderLtCoreAndWatchlistCards() {
    if (!S.ltData) return;
    const core = S.ltData.companies.filter((c) => c.tier === 'core');
    const watch = S.ltData.companies.filter((c) => c.tier !== 'core');

    const coreGrid = document.getElementById('ltCoreCardsGrid');
    if (coreGrid) {
      coreGrid.innerHTML = core.map((c) => {
        const iv = c.intrinsic_valuation;
        const mg = c.moat_and_governance;
        const alloc = S.ltBudget * (c.portfolio_weight_pct / 100);
        const divY = c.valuation.dividend.regular_dividend_yield_pct;
        return `
          <article class="stock-card">
            <div class="stock-card-head">
              <div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  <strong class="sym-code" style="font-size:1.1rem">${esc(c.symbol)}</strong>
                  <span class="score-pill">${c.portfolio_weight_pct}% · ${fmtThb(alloc)}</span>
                  ${moatBadgeHtml(mg.moat_rating)}
                </div>
                <div class="text-muted" style="font-size:0.76rem;margin-top:2px">${esc(c.sector_th)}</div>
              </div>
              <div class="num" style="text-align:right">
                <div style="font-weight:800">฿${fmtPrice(c.latest_price_thb)}</div>
                <div style="font-size:0.72rem;color:var(--emerald)">FV ฿${fmtPrice(iv.base_fair_value_thb)}</div>
              </div>
            </div>
            <div class="stock-card-metrics">
              <div class="metric-mini"><span>MOS / Moat</span><strong class="num text-blue">${iv.margin_of_safety_pct.toFixed(1)}% · ${mg.moat_score_10.toFixed(1)}</strong></div>
              <div class="metric-mini"><span>ปันผลปกติ</span><strong class="num text-emerald">${fmtPct(divY)}</strong></div>
              <div class="metric-mini"><span>3Y CAGR (Base)</span><strong class="num text-emerald">+${c.financial_projections_3_scenarios.base.horizon_3y_fy2029e.expected_roi_3y_cagr_pct.toFixed(1)}%</strong></div>
            </div>
            <div style="font-size:0.78rem;color:var(--text-secondary)">
              <div><strong>Buy Zone:</strong> <span class="num">฿${fmtPrice(iv.buy_zone_thb[0])} – ฿${fmtPrice(iv.buy_zone_thb[1])}</span> · <span class="text-emerald">${esc(iv.action_status_now)}</span></div>
              <div style="margin-top:3px"><strong>วิธีประเมิน:</strong> ${esc(iv.valuation_method)}</div>
            </div>
            <button type="button" class="btn-detail" style="width:100%;padding:8px" data-lt-drawer="${esc(c.symbol)}">ดู Moat · DCF Sensitivity · Projection 3–5 ปี →</button>
          </article>
        `;
      }).join('');
      coreGrid.querySelectorAll('[data-lt-drawer]').forEach((b) => b.addEventListener('click', () => openLtDrawer(b.dataset.ltDrawer)));
    }

    const wGrid = document.getElementById('ltWatchlistGrid');
    if (wGrid) {
      wGrid.innerHTML = watch.map((c) => {
        const iv = c.intrinsic_valuation;
        const mg = c.moat_and_governance;
        const wlMeta = (S.ltData.watchlist || []).find((x) => x.symbol === c.symbol);
        return `
          <article class="stock-card">
            <div class="stock-card-head">
              <div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  <strong class="sym-code">${esc(c.symbol)}</strong>
                  ${moatBadgeHtml(mg.moat_rating)}
                  ${c.wacc_roic.methodology_type === 'financial_roe_ke' ? '<span class="bank-badge">Financial Model</span>' : ''}
                </div>
                <div class="text-muted" style="font-size:0.75rem;margin-top:2px">${esc(c.sector_th)}</div>
              </div>
              <div class="num" style="text-align:right">
                <div style="font-weight:800">฿${fmtPrice(c.latest_price_thb)}</div>
                <div style="font-size:0.72rem;color:var(--emerald)">FV ฿${fmtPrice(iv.base_fair_value_thb)} (MOS ${iv.margin_of_safety_pct.toFixed(1)}%)</div>
              </div>
            </div>
            <div style="font-size:0.79rem;color:var(--text-secondary)">
              <div><strong>Buy Zone:</strong> <span class="num">฿${fmtPrice(iv.buy_zone_thb[0])} – ฿${fmtPrice(iv.buy_zone_thb[1])}</span> · RSI <span class="num">${c.technical_indicators.rsi14.toFixed(1)}</span></div>
              <p style="margin:6px 0 0">${esc(wlMeta?.why_watchlist || c.watchlist_reason || '')}</p>
            </div>
            <button type="button" class="btn-detail" style="width:100%;padding:8px" data-lt-drawer="${esc(c.symbol)}">ดูวิเคราะห์เต็ม &amp; Projection →</button>
          </article>
        `;
      }).join('');
      wGrid.querySelectorAll('[data-lt-drawer]').forEach((b) => b.addEventListener('click', () => openLtDrawer(b.dataset.ltDrawer)));
    }
  }

  function renderLtIndicatorsTable() {
    const thead = document.getElementById('ltIndicatorsHead');
    const tbody = document.getElementById('ltIndicatorsBody');
    if (!thead || !tbody || !S.ltData) return;

    const comps = S.ltData.companies;
    const isFin = (c) => c.wacc_roic.methodology_type === 'financial_roe_ke';

    const symCell = (c) => `
      <div class="sym-cell">
        <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
          <span class="sym-code">${esc(c.symbol)}</span>
          <span class="role-chip ${c.tier === 'core' ? 'role-chip-core' : 'role-chip-watch'}">${c.tier === 'core' ? `Core ${c.portfolio_weight_pct}%` : 'Watchlist'}</span>
          ${isFin(c) ? '<span class="bank-badge">Financial Model</span>' : ''}
        </div>
        <span class="text-muted" style="font-size:0.72rem">${esc(c.sector_th)}</span>
      </div>
    `;

    if (S.ltTab === 'moat_val') {
      thead.innerHTML = `
        <tr>
          <th>บริษัท / โมเดล</th>
          <th>Moat (/10)</th>
          <th class="num-col">ราคา / Base FV</th>
          <th class="num-col">MOS (%)</th>
          <th class="num-col">Buy Zone</th>
          <th class="num-col">Blume WACC / Ke</th>
          <th class="num-col">ROIC / ROE</th>
          <th class="num-col">Spread</th>
          <th class="num-col">3Y CAGR (Base)</th>
          <th class="action-col">เจาะลึก</th>
        </tr>
      `;
      tbody.innerHTML = comps.map((c) => {
        const wr = c.wacc_roic;
        const iv = c.intrinsic_valuation;
        const mg = c.moat_and_governance;
        const fin = isFin(c);
        const spread = fin ? wr.roe_minus_ke_pct : wr.roic_minus_wacc_blume_pct;
        return `
          <tr class="stock-row" data-lt-row="${esc(c.symbol)}">
            <td>${symCell(c)}</td>
            <td>${moatBadgeHtml(mg.moat_rating)}<div class="num text-muted" style="font-size:0.72rem;margin-top:2px">${mg.moat_score_10.toFixed(1)} / 10</div></td>
            <td class="num-col num"><div>฿${fmtPrice(c.latest_price_thb)}</div><div class="text-emerald" style="font-weight:700">FV ฿${fmtPrice(iv.base_fair_value_thb)}</div></td>
            <td class="num-col num text-blue" style="font-weight:700">${iv.margin_of_safety_pct.toFixed(1)}%</td>
            <td class="num-col num" style="font-size:0.78rem">฿${fmtPrice(iv.buy_zone_thb[0])}–${fmtPrice(iv.buy_zone_thb[1])}</td>
            <td class="num-col">${fin ? `<div class="num">${fmtPct(wr.cost_of_equity_blume_pct)}</div><div class="na-bank-text">Ke (Blume)</div>` : `<div class="num" style="font-weight:700">${fmtPct(wr.wacc_blume_adjusted_pct)}</div><div class="spread-basis">WACC Blume</div>`}</td>
            <td class="num-col"><div class="num" style="font-weight:700">${fin ? fmtPct(wr.roe_fy2025_parent_pct) : fmtPct(wr.roic_fy2025_pct)}</div><div class="spread-basis">${fin ? 'ROE FY25' : 'ROIC FY25'}</div></td>
            <td class="num-col num ${spread >= 0 ? 'text-emerald' : 'text-rose'}" style="font-weight:700">${fmtPct(spread, true)}<div class="spread-basis">${fin ? 'ROE−Ke' : 'ROIC−WACC'}</div></td>
            <td class="num-col num text-emerald" style="font-weight:700">+${c.financial_projections_3_scenarios.base.horizon_3y_fy2029e.expected_roi_3y_cagr_pct.toFixed(1)}%</td>
            <td class="action-col"><button type="button" class="btn-detail" data-lt-tdrawer="${esc(c.symbol)}">ดูรายละเอียด</button></td>
          </tr>
        `;
      }).join('');
    } else if (S.ltTab === 'fundamental') {
      thead.innerHTML = `
        <tr>
          <th>บริษัท</th>
          <th class="num-col">P/E · Fwd</th>
          <th class="num-col">P/BV</th>
          <th class="num-col">ปันผลปกติ</th>
          <th class="num-col">ROE FY25</th>
          <th class="num-col">ROA FY25</th>
          <th class="num-col">GM / OPM / NPM</th>
          <th class="num-col">D/E</th>
          <th class="num-col">Net Debt/EBITDA</th>
          <th class="num-col">FCF Yield</th>
          <th class="action-col">เจาะลึก</th>
        </tr>
      `;
      tbody.innerHTML = comps.map((c) => {
        const fs = c.fundamentals_summary;
        const v = c.valuation;
        const fin = isFin(c);
        const na = (val, fn) => (val === null || val === undefined) ? `<span class="na-bank-text">${fin ? 'N/A (Fin)' : '—'}</span>` : `<span class="num">${fn(val)}</span>`;
        return `
          <tr class="stock-row" data-lt-row="${esc(c.symbol)}">
            <td>${symCell(c)}</td>
            <td class="num-col num" style="font-size:0.78rem">${fmtRatio(v.pe_trailing_set)} / ${fmtRatio(v.forward_pe_yf)}</td>
            <td class="num-col num">${fmtRatio(v.pbv_set)}</td>
            <td class="num-col num text-emerald" style="font-weight:700">${fmtPct(v.dividend.regular_dividend_yield_pct)}</td>
            <td class="num-col">${na(fs.roe_fy2025_parent_pct, fmtPct)}</td>
            <td class="num-col">${na(fs.roa_fy2025_pct, fmtPct)}</td>
            <td class="num-col" style="font-size:0.76rem">${na(fs.gpm_fy2025_pct, fmtPct)} / ${na(fs.operating_margin_fy2025_pct, fmtPct)} / ${na(fs.npm_fy2025_pct, fmtPct)}</td>
            <td class="num-col">${na(fs.de_ratio_parent_fy2025, fmtRatio)}</td>
            <td class="num-col">${na(fs.net_debt_to_ebitda_fy2025, fmtRatio)}</td>
            <td class="num-col text-emerald" style="font-weight:700">${na(fs.fcf_yield_ttm_pct, fmtPct)}</td>
            <td class="action-col"><button type="button" class="btn-detail" data-lt-tdrawer="${esc(c.symbol)}">ดูรายละเอียด</button></td>
          </tr>
        `;
      }).join('');
    } else {
      thead.innerHTML = `
        <tr>
          <th>บริษัท</th>
          <th class="num-col">ราคาล่าสุด</th>
          <th class="num-col">EMA20 / 50 / 200</th>
          <th class="num-col">RSI(14)</th>
          <th class="num-col">MACD / Sig / Hist</th>
          <th class="num-col">Bollinger (L – U)</th>
          <th class="num-col">ATR14 (%)</th>
          <th class="num-col">Beta (SET/Blume)</th>
          <th class="num-col">Vol 6M / MDD 6M</th>
          <th class="action-col">เจาะลึก</th>
        </tr>
      `;
      tbody.innerHTML = comps.map((c) => {
        const t = c.technical_indicators;
        const m = t.macd_12_26_9;
        const bb = t.bollinger_bands_20_2sd;
        return `
          <tr class="stock-row" data-lt-row="${esc(c.symbol)}">
            <td>${symCell(c)}</td>
            <td class="num-col num" style="font-weight:700">฿${fmtPrice(c.latest_price_thb)}</td>
            <td class="num-col num" style="font-size:0.77rem">${fmtPrice(t.ema20)} / ${fmtPrice(t.ema50)} / ${fmtPrice(t.ema200)}</td>
            <td class="num-col num ${t.rsi14 >= 65 ? 'text-rose' : t.rsi14 <= 45 ? 'text-amber' : 'text-emerald'}" style="font-weight:700">${t.rsi14.toFixed(1)}</td>
            <td class="num-col num" style="font-size:0.77rem">${m.macd.toFixed(2)} / ${m.signal.toFixed(2)} / <span class="${m.histogram >= 0 ? 'text-emerald' : 'text-rose'}">${m.histogram >= 0 ? '+' : ''}${m.histogram.toFixed(2)}</span></td>
            <td class="num-col num" style="font-size:0.77rem">${fmtPrice(bb.lower_2sd)} – ${fmtPrice(bb.upper_2sd)}</td>
            <td class="num-col num">${t.atr14_pct_of_price.toFixed(2)}%</td>
            <td class="num-col num">${c.beta_set_official.toFixed(2)} / ${c.beta_blume_adjusted.toFixed(2)}</td>
            <td class="num-col num">${t.volatility_6m_annualized_pct.toFixed(1)}% / <span class="text-rose">${t.max_drawdown_6m_pct.toFixed(1)}%</span></td>
            <td class="action-col"><button type="button" class="btn-detail" data-lt-tdrawer="${esc(c.symbol)}">ดูรายละเอียด</button></td>
          </tr>
        `;
      }).join('');
    }

    tbody.querySelectorAll('[data-lt-row]').forEach((tr) => tr.addEventListener('click', () => openLtDrawer(tr.dataset.ltRow)));
    tbody.querySelectorAll('[data-lt-tdrawer]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); openLtDrawer(b.dataset.ltTdrawer); }));
  }

  function renderLtProjChart() {
    const ctx = document.getElementById('ltProjectionChart');
    if (!ctx || !S.ltData || typeof Chart === 'undefined') return;
    destroyCh('ltProj');
    const cTheme = colors();
    const comps = S.ltData.companies;
    const is1y = S.ltProjMetric === '1y';

    const getVal = (c, scKey) => {
      const sc = c.financial_projections_3_scenarios[scKey];
      return is1y ? sc.fy2027e_spotlight.expected_roi_1y_incl_div_pct : sc.horizon_3y_fy2029e.expected_roi_3y_cagr_pct;
    };

    S.charts.ltProj = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: comps.map((c) => c.tier === 'core' ? `${c.symbol} (${c.portfolio_weight_pct}%)` : `${c.symbol} (WL)`),
        datasets: [
          { label: 'ดี (Bull)', data: comps.map((c) => getVal(c, 'bull')), backgroundColor: '#059669', borderRadius: 4 },
          { label: 'ปานกลาง (Base)', data: comps.map((c) => getVal(c, 'base')), backgroundColor: '#2563eb', borderRadius: 4 },
          { label: 'แย่ (Bear)', data: comps.map((c) => getVal(c, 'bear')), backgroundColor: '#dc2626', borderRadius: 4 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top', align: 'start', labels: { color: cTheme.text, usePointStyle: true, font: { family: 'Noto Sans Thai', size: 12 } } },
          tooltip: {
            backgroundColor: cTheme.tooltipBg,
            callbacks: { label: (it) => ` ${it.dataset.label}: ${it.parsed.y > 0 ? '+' : ''}${it.parsed.y.toFixed(2)}%${is1y ? '' : '/ปี'}` }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: cTheme.text, font: { family: 'JetBrains Mono', size: 10.5 } } },
          y: { grid: { color: cTheme.grid }, ticks: { color: cTheme.muted, callback: (v) => `${v > 0 ? '+' : ''}${v}%`, font: { family: 'JetBrains Mono', size: 11 } } }
        }
      }
    });
  }

  function renderLtProjStockPills() {
    const wrap = document.getElementById('ltProjStockPills');
    if (!wrap || !S.ltData) return;
    const comps = S.ltData.companies;
    wrap.innerHTML = `
      <button type="button" class="stock-pill-btn compare-pill ${S.ltProjStock === 'ALL' ? 'active' : ''}" data-lt-ps="ALL">ครบทั้ง 10 บริษัท</button>
      ${comps.map((c) => `<button type="button" class="stock-pill-btn ${S.ltProjStock === c.symbol ? 'active' : ''}" data-lt-ps="${esc(c.symbol)}">${esc(c.symbol)}<span class="stock-pill-wt">${c.tier === 'core' ? `${c.portfolio_weight_pct}%` : 'WL'}</span></button>`).join('')}
    `;
    wrap.querySelectorAll('[data-lt-ps]').forEach((b) => {
      b.addEventListener('click', () => {
        S.ltProjStock = b.dataset.ltPs;
        wrap.querySelectorAll('[data-lt-ps]').forEach((x) => x.classList.toggle('active', x === b));
        renderLtProjCards();
      });
    });
  }

  function renderLtProjCards() {
    const stack = document.getElementById('ltProjectionCards');
    if (!stack || !S.ltData) return;
    const list = S.ltProjStock === 'ALL' ? S.ltData.companies : S.ltData.companies.filter((c) => c.symbol === S.ltProjStock);
    const scDefs = [
      { key: 'bull', label: 'ดี (Bull)', cls: 'text-emerald', rowCls: 'proj-row-bull', cardCls: 'driver-card-bull' },
      { key: 'base', label: 'ปานกลาง (Base)', cls: 'text-blue', rowCls: 'proj-row-base', cardCls: 'driver-card-base' },
      { key: 'bear', label: 'แย่ (Bear)', cls: 'text-rose', rowCls: 'proj-row-bear', cardCls: 'driver-card-bear' }
    ];

    stack.innerHTML = list.map((c) => {
      const fp = c.financial_projections_3_scenarios;
      const fy26 = c.fy2026e_current_year_base;

      let tableHtml = '';
      let driversHtml = '';

      if (S.ltProjSc === 'all') {
        tableHtml = `
          <table class="proj-table">
            <thead>
              <tr>
                <th>สถานการณ์ (FY2027E &amp; 3–5 ปี)</th>
                <th>Rev FY27E</th>
                <th>กำไร FY27E</th>
                <th>EPS / DPS 2570</th>
                <th>Fair Value 2570</th>
                <th>ROI 1Y (2570)</th>
                <th>3Y CAGR (2572)</th>
                <th>5Y CAGR (2574)</th>
              </tr>
            </thead>
            <tbody>
              ${scDefs.map((sd) => {
                const s = fp[sd.key];
                const sp = s.fy2027e_spotlight;
                const h3 = s.horizon_3y_fy2029e;
                const h5 = s.horizon_5y_fy2031e;
                return `
                  <tr class="${sd.rowCls}">
                    <td><strong class="${sd.cls}">${sd.label}</strong></td>
                    <td class="num">${fmtBn(sp.revenue_thb_bn)} <div class="text-muted" style="font-size:0.7rem">(${fmtPct(sp.revenue_yoy_vs_fy26e_pct, true)})</div></td>
                    <td class="num">${fmtBn(sp.net_income_thb_bn)}</td>
                    <td class="num">฿${fmtPrice(sp.eps_thb)} / <span class="text-emerald">฿${fmtPrice(sp.dps_thb)}</span></td>
                    <td class="num"><strong>฿${fmtPrice(sp.fair_value_thb)}</strong></td>
                    <td class="num ${sp.expected_roi_1y_incl_div_pct >= 0 ? 'text-emerald' : 'text-rose'}" style="font-weight:800">${fmtPct(sp.expected_roi_1y_incl_div_pct, true)}</td>
                    <td class="num ${h3.expected_roi_3y_cagr_pct >= 0 ? 'text-emerald' : 'text-rose'}" style="font-weight:700">${fmtPct(h3.expected_roi_3y_cagr_pct, true)}/ปี</td>
                    <td class="num ${h5.expected_roi_5y_cagr_pct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(h5.expected_roi_5y_cagr_pct, true)}/ปี</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        `;
        driversHtml = `<div class="proj-drivers-grid">${scDefs.map((sd) => `
          <div class="driver-card ${sd.cardCls}">
            <span class="driver-card-title ${sd.cls}">${sd.label}</span>
            <p class="driver-line">${esc(fp[sd.key].key_assumptions.driver_summary_th)}</p>
          </div>
        `).join('')}</div>`;
      } else {
        const sd = scDefs.find((x) => x.key === S.ltProjSc) || scDefs[1];
        const s = fp[sd.key];
        tableHtml = `
          <table class="proj-table">
            <thead>
              <tr>
                <th>ปีบัญชี (พ.ศ.) — ${sd.label}</th>
                <th>รายได้ (พันลบ.)</th>
                <th>โต YoY (%)</th>
                <th>กำไรสุทธิ (พันลบ.)</th>
                <th>EPS (฿)</th>
                <th>DPS ปกติ (฿)</th>
                <th>BVPS (฿)</th>
                <th>NPM / ROE (%)</th>
              </tr>
            </thead>
            <tbody>
              ${(s.yearly_projections_fy27_fy30 || []).map((yr) => `
                <tr class="${sd.rowCls}">
                  <td class="num"><strong>FY${yr.fiscal_year}E (${yr.thai_year})</strong></td>
                  <td class="num">${fmtBn(yr.revenue_thb_bn)}</td>
                  <td class="num ${yr.revenue_growth_pct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(yr.revenue_growth_pct, true)}</td>
                  <td class="num">${fmtBn(yr.net_income_thb_bn)}</td>
                  <td class="num"><strong>฿${fmtPrice(yr.eps_thb)}</strong></td>
                  <td class="num text-emerald">฿${fmtPrice(yr.dps_thb)}</td>
                  <td class="num">฿${fmtPrice(yr.bvps_thb)}</td>
                  <td class="num">${fmtPct(yr.npm_pct)} / ${fmtPct(yr.roe_pct)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
        driversHtml = `<div class="proj-drivers-grid single-col"><div class="driver-card ${sd.cardCls}"><span class="driver-card-title ${sd.cls}">สมมติฐานหลัก (${sd.label})</span><p class="driver-line">${esc(s.key_assumptions.driver_summary_th)}</p></div></div>`;
      }

      return `
        <article class="proj-stock-card" data-lt-pcard="${esc(c.symbol)}">
          <div class="proj-stock-head">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <strong class="sym-code" style="font-size:1.1rem">${esc(c.symbol)}</strong>
                <span class="role-chip ${c.tier === 'core' ? 'role-chip-core' : 'role-chip-watch'}">${c.tier === 'core' ? `Core ${c.portfolio_weight_pct}%` : 'Watchlist'}</span>
                ${moatBadgeHtml(c.moat_and_governance.moat_rating)}
                <span class="score-pill">ฐาน FY26E: Rev ${fmtBn(fy26.revenue_thb_bn)} · NP ${fmtBn(fy26.net_income_thb_bn)} · EPS ฿${fmtPrice(fy26.eps_thb)}</span>
              </div>
              <div class="text-muted" style="font-size:0.78rem;margin-top:3px">${esc(c.name)} · ราคา ฿${fmtPrice(c.latest_price_thb)} · Base FV ฿${fmtPrice(c.intrinsic_valuation.base_fair_value_thb)}</div>
            </div>
            <button type="button" class="btn-detail" data-lt-pdrawer="${esc(c.symbol)}">เปิด Detail Drawer →</button>
          </div>
          <div class="table-wrap">${tableHtml}</div>
          ${driversHtml}
        </article>
      `;
    }).join('');

    stack.querySelectorAll('[data-lt-pdrawer]').forEach((b) => b.addEventListener('click', () => openLtDrawer(b.dataset.ltPdrawer)));
  }

  function openLtDrawer(symbol) {
    if (!S.ltData || !U()) return;
    const c = S.ltData.companies.find((x) => x.symbol === symbol);
    if (!c) return;
    const mg = c.moat_and_governance;
    const iv = c.intrinsic_valuation;
    const wr = c.wacc_roic;
    const fin = wr.methodology_type === 'financial_roe_ke';
    const fp = c.financial_projections_3_scenarios;

    const sensRows = (iv.sensitivity_matrix || []).map((row) => {
      const cells = Object.entries(row.values_by_terminal_g || {}).map(([g, val]) => `<td class="num">฿${fmtPrice(val)}</td>`).join('');
      return `<tr><td class="num"><strong>${row.discount_rate_pct.toFixed(2)}%</strong></td>${cells}</tr>`;
    }).join('');
    const sensCols = Object.keys(iv.sensitivity_matrix?.[0]?.values_by_terminal_g || {}).map((g) => `<th>g = ${esc(g)}</th>`).join('');

    const bodyHtml = `
      <div class="drawer-section">
        <h3 class="drawer-section-title">กราฟราคา 6 เดือน (126 วัน) + Buy Zone &amp; Base Fair Value</h3>
        <div class="chart-box chart-box-sm"><canvas id="customDrawerChart"></canvas></div>
      </div>

      <div class="drawer-section">
        <h3 class="drawer-section-title">Economic Moat (${esc(mg.moat_rating)} · ${mg.moat_score_10.toFixed(1)}/10) &amp; Governance (${esc(mg.governance_rating)})</h3>
        <p style="margin:0 0 8px;font-size:0.8rem;color:var(--text-secondary)"><strong>แนวโน้ม Moat 3–5 ปี:</strong> ${esc(mg.moat_trend_3_5y)}</p>
        <ul class="drawer-list">${(mg.moat_sources || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <p style="margin:8px 0 0;font-size:0.78rem;color:var(--text-muted)">${esc(mg.roic_durability_assessment)}</p>
      </div>

      <div class="drawer-section">
        <h3 class="drawer-section-title">Intrinsic Valuation (${esc(iv.valuation_method)})</h3>
        <div class="drawer-kv-grid">
          <div class="drawer-kv"><span>Bear / Base / Bull FV</span><strong class="num" style="font-size:0.8rem">฿${fmtPrice(iv.bear_fair_value_thb)} / ฿${fmtPrice(iv.base_fair_value_thb)} / ฿${fmtPrice(iv.bull_fair_value_thb)}</strong></div>
          <div class="drawer-kv"><span>Margin of Safety</span><strong class="num text-blue">${iv.margin_of_safety_pct.toFixed(2)}%</strong></div>
          <div class="drawer-kv"><span>Buy Zone</span><strong class="num text-emerald">฿${fmtPrice(iv.buy_zone_thb[0])} – ฿${fmtPrice(iv.buy_zone_thb[1])}</strong></div>
          <div class="drawer-kv"><span>${fin ? 'Ke (Blume)' : 'WACC (Blume)'}</span><strong class="num">${fin ? fmtPct(wr.cost_of_equity_blume_pct) : fmtPct(wr.wacc_blume_adjusted_pct)}</strong></div>
          <div class="drawer-kv"><span>${fin ? 'ROE FY25' : 'ROIC FY25'}</span><strong class="num text-emerald">${fin ? fmtPct(wr.roe_fy2025_parent_pct) : fmtPct(wr.roic_fy2025_pct)}</strong></div>
          <div class="drawer-kv"><span>Spread (${fin ? 'ROE−Ke' : 'ROIC−WACC'})</span><strong class="num text-emerald">${fmtPct(fin ? wr.roe_minus_ke_pct : wr.roic_minus_wacc_blume_pct, true)}</strong></div>
        </div>
        ${sensRows ? `
          <div class="table-wrap" style="margin-top:10px">
            <table class="drawer-proj-table">
              <thead><tr><th>Discount Rate</th>${sensCols}</tr></thead>
              <tbody>${sensRows}</tbody>
            </table>
          </div>
        ` : ''}
      </div>

      <div class="drawer-section">
        <h3 class="drawer-section-title">Financial Projection รายปี (Base Case: FY27E–FY30E)</h3>
        <div class="table-wrap">
          <table class="drawer-proj-table">
            <thead><tr><th>ปี</th><th>Rev (พันลบ.)</th><th>NP (พันลบ.)</th><th>EPS</th><th>DPS</th><th>NPM / ROE</th></tr></thead>
            <tbody>
              ${(fp.base.yearly_projections_fy27_fy30 || []).map((yr) => `
                <tr>
                  <td class="num"><strong>${yr.thai_year}</strong></td>
                  <td class="num">${yr.revenue_thb_bn.toFixed(1)}</td>
                  <td class="num">${yr.net_income_thb_bn.toFixed(2)}</td>
                  <td class="num">฿${fmtPrice(yr.eps_thb)}</td>
                  <td class="num text-emerald">฿${fmtPrice(yr.dps_thb)}</td>
                  <td class="num">${fmtPct(yr.npm_pct)} / ${fmtPct(yr.roe_pct)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="drawer-section">
        <h3 class="drawer-section-title text-rose">Thesis Breakers (เงื่อนไขยกเลิกการถือครอง)</h3>
        <ul class="drawer-list">${(iv.thesis_breakers || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      </div>
    `;

    U().openCustomDrawer({
      badgesHtml: `<span class="score-pill">${c.tier === 'core' ? `Core ${c.portfolio_weight_pct}%` : 'Watchlist'}</span>${moatBadgeHtml(mg.moat_rating)}${fin ? '<span class="bank-badge">Financial Model</span>' : ''}`,
      title: `${c.symbol} — ${c.name}`,
      subtitle: `${c.sector_th} · ${iv.action_status_now}`,
      bodyHtml
    });

    renderCustomDrawerPriceChart(c.daily_close_6m || [], [
      { value: iv.base_fair_value_thb, label: `Base FV ${fmtPrice(iv.base_fair_value_thb)}`, color: '#059669', dash: [4, 4] },
      { value: iv.buy_zone_thb[1], label: `Buy Top ${fmtPrice(iv.buy_zone_thb[1])}`, color: '#0d9488', dash: [4, 4] },
      { value: iv.buy_zone_thb[0], label: `Buy Low ${fmtPrice(iv.buy_zone_thb[0])}`, color: '#d97706', dash: [4, 4] }
    ]);
  }

  // ==========================================================================
  // STRATEGY 3: HIDDEN GEMS & VALUE TRAP FORENSIC AUDIT
  // ==========================================================================
  function renderHiddenGemsAll() {
    if (!S.hgData) return;
    renderHgHeroAndKpi();
    renderHgSummaryCharts();
    renderHgStockSelector();
    renderHgExplorer();
    renderHgMiniCharts();
    renderHgAuditSection();
    renderHgIndicatorsTable();
    renderHgProjChart();
    renderHgProjStockPills();
    renderHgProjCards();
  }

  function renderHgHeroAndKpi() {
    const d = S.hgData;
    const pr = d.portfolio_recommendation;
    const liq = pr.liquidity_capacity_analysis;
    const es = d.executive_summary;

    document.getElementById('hgDateBadge').textContent = `ข้อมูล ณ ${fmtThaiDate(d.metadata.data_as_of_date)}`;

    document.getElementById('hgLiquidityBanner').innerHTML = `
      <div><strong>⚠️ เพดานสภาพคล่อง (Liquidity Cap):</strong> รองรับขนาดพอร์ตส่วน Hidden Gems สูงสุด <strong>~${liq.max_clean_portfolio_size_5d_thb_m.toFixed(1)} ล้านบาท (เข้า-ออกครบใน 5 วันทำการ)</strong> หรือ <strong>~${liq.max_clean_portfolio_size_10d_thb_m.toFixed(1)} ล้านบาท (10 วันทำการ)</strong> · จุดคอขวดอยู่ที่ <strong>${esc(liq.binding_bottleneck_stock)}</strong></div>
      <div>${esc(liq.recommended_retail_size_note)}</div>
      <div><strong>สัดส่วนแนะนำในพอร์ตหุ้นไทยรวม:</strong> ${esc(pr.recommended_total_portfolio_sleeve_pct)}</div>
    `;

    updateHgBudgetUI();

    const hgNoteEl = document.getElementById('hgPortfolioNote');
    if (hgNoteEl) {
      const asOf = d.metadata?.data_as_of_date || '2026-12-18';
      const allocStr = (pr.allocations || []).map((a) => `${a.symbol} ${a.weight_pct}%`).join(', ');
      const watchStr = (pr.watchlist_symbols || []).join(', ');
      const startThai = fmtThaiDate(asOf);
      const m3Thai = addMonthsThai(asOf, 3);
      const m6Thai = addMonthsThai(asOf, 6);
      const r1 = pr.portfolio_expected_roi_fy2027e_1y;
      const r2 = pr.portfolio_expected_roi_fy2028e_2y_cumulative;
      hgNoteEl.innerHTML = `
        <div class="port-note-head">
          <div class="port-note-title-wrap">
            <span class="port-note-kicker">Recommended Portfolio Note · พอร์ตหุ้นนอกสายตา (Hidden Gems)</span>
            <h3 class="port-note-title">📌 หมายเหตุพอร์ตแนะนำ (Hidden Gems นอก SET50) &amp; รอบทบทวน 3 / 6 เดือน</h3>
          </div>
          <div class="port-note-milestones num">
            <span class="milestone-pill">เริ่มแผน: ${esc(startThai)}</span>
            <span class="milestone-pill milestone-pill-3m">เช็กผล 3 เดือน: ${esc(m3Thai)}</span>
            <span class="milestone-pill milestone-pill-6m">Rebalance 6 เดือน: ${esc(m6Thai)}</span>
          </div>
        </div>
        <div class="port-note-grid">
          <div class="port-note-col port-note-col-1">
            <div class="port-note-col-head">
              <span class="port-note-num">1</span>
              <h4 class="port-note-col-title">แนวทางจัดพอร์ตแนะนำ (Why &amp; How)</h4>
            </div>
            <p class="port-note-body">
              คัด <strong>6 หุ้นนอก SET50 ผ่านการตรวจกับดัก 6 ด้าน</strong> (${esc(allocStr)} = 100% ของส่วนย่อย Hidden Gems) โดยแนะนำจัดสรรเป็น<strong>ส่วนเสริม 15%–25% ของพอร์ตรวม</strong> คุมน้ำหนักรายตัวไม่เกิน ${pr.max_single_stock_weight_pct}% และคุมขนาดพอร์ตตามสภาพคล่อง 5 วันทำการ <strong>~${liq.max_clean_portfolio_size_5d_thb_m.toFixed(1)} ลบ.</strong>
            </p>
            <p class="port-note-body">
              ใช้ <strong>Limit Order เสมอ</strong> เพื่อไม่ดันราคา Bid–Offer และกันเงินสดสำรองระดับพอร์ต <strong>20%–25%</strong> เมื่อ SET ต่ำกว่า 1,450 จุด พร้อมรับปันผลฐานคาดการณ์ <strong>~${pr.weighted_fy2027e_div_yield_base_pct.toFixed(2)}%</strong>
            </p>
          </div>

          <div class="port-note-col port-note-col-2">
            <div class="port-note-col-head">
              <span class="port-note-num">2</span>
              <h4 class="port-note-col-title">เช็กพอยต์ครบ 3 เดือน &amp; 6 เดือน (Return vs Plan)</h4>
            </div>
            <ul class="port-note-list">
              <li>ตรวจ <strong>Total Return จริง (ราคา + ปันผล)</strong> เทียบแผนปี 2570 Base <strong class="num">${fmtPct(r1.base_pct, true)}</strong> (Bull <span class="num">${fmtPct(r1.bull_pct, true)}</span> / Bear <span class="num">${fmtPct(r1.bear_pct, true)}</span>) และเป้าหมายสะสม 2 ปี <strong class="num">${fmtPct(r2.base_pct, true)}</strong></li>
              <li>เทียบดัชนี <strong>SET Index</strong>, ตรวจกระแสเงินสด (CFO/NI), สัญญาณ Red Flags รายตัว และ Max Drawdown</li>
            </ul>
            <div class="port-note-callout">
              <strong>รอบ 3 เดือน (${esc(m3Thai)}):</strong> ใช้ตรวจติดตามผลและคุณภาพงบเป็นหลัก <strong>ยังไม่ปรับพอร์ตใหญ่</strong> หากพื้นฐานไม่เปลี่ยนและไม่พบสัญญาณกับดักหรือหลุดจุดตัดขาดทุน
            </div>
          </div>

          <div class="port-note-col port-note-col-3">
            <div class="port-note-col-head">
              <span class="port-note-num">3</span>
              <h4 class="port-note-col-title">กติกาปรับพอร์ตทุก 6 เดือน (Semi-Annual Rebalancing)</h4>
            </div>
            <ul class="port-note-list">
              <li>เมื่อครบ 6 เดือน (<strong>${esc(m6Thai)}</strong>) และ<strong>ทุกๆ 6 เดือนถัดไป</strong> ทำการ <strong>Rebalance พอร์ต</strong> ดึงน้ำหนักหุ้นแต่ละตัวไม่ให้เกินเพดาน ${pr.max_single_stock_weight_pct}% และคุมสัดส่วนเงินสดตามเป้าหมาย</li>
              <li>ขายทำกำไรหุ้นที่ Re-rate เกินมูลค่าเหมาะสมหรือคุณภาพกำไร/สภาพคล่องเปลี่ยนไป</li>
              <li>พิจารณาหมุนหุ้นจาก <strong>Watchlist (${esc(watchStr)})</strong> เข้ามาแทนตัวที่ถูกลดน้ำหนักหรือถูกคัดออก</li>
            </ul>
          </div>
        </div>
      `;
    }

    const kpis = [
      {
        label: 'ผลการตรวจจับกับดัก 6 ด้าน (10 หุ้น)',
        tag: `คัดออก ${es.reject_count} หุ้นกับดัก`,
        tagCls: 'kpi-tag-rose',
        accent: '#4f46e5',
        val: `${es.pass_count} PASS · ${es.watchlist_count} WATCH · ${es.reject_count} REJECT`,
        valCls: '',
        detail: `Top 6: ${es.top_hidden_gems.join(', ')} | คัดออก: ${es.rejected_value_traps.join(', ')}`
      },
      {
        label: 'คาดการณ์ ROI ปี 2570 (1Y — Top 6)',
        tag: `Bull +${pr.portfolio_expected_roi_fy2027e_1y.bull_pct.toFixed(1)}%`,
        tagCls: 'kpi-tag-emerald',
        accent: 'var(--emerald)',
        val: `+${pr.portfolio_expected_roi_fy2027e_1y.base_pct.toFixed(1)}%`,
        valCls: 'text-emerald',
        detail: `Bull +${pr.portfolio_expected_roi_fy2027e_1y.bull_pct.toFixed(1)}% / Base +${pr.portfolio_expected_roi_fy2027e_1y.base_pct.toFixed(1)}% / Bear ${pr.portfolio_expected_roi_fy2027e_1y.bear_pct.toFixed(1)}%`
      },
      {
        label: 'คาดการณ์ ROI สะสม 2 ปี (ถึง 2571)',
        tag: `Bull +${pr.portfolio_expected_roi_fy2028e_2y_cumulative.bull_pct.toFixed(1)}%`,
        tagCls: 'kpi-tag-emerald',
        accent: 'var(--accent)',
        val: `+${pr.portfolio_expected_roi_fy2028e_2y_cumulative.base_pct.toFixed(1)}%`,
        valCls: 'text-emerald',
        detail: `Bull +${pr.portfolio_expected_roi_fy2028e_2y_cumulative.bull_pct.toFixed(1)}% / Base +${pr.portfolio_expected_roi_fy2028e_2y_cumulative.base_pct.toFixed(1)}% / Bear ${pr.portfolio_expected_roi_fy2028e_2y_cumulative.bear_pct.toFixed(1)}%`
      },
      {
        label: 'ปันผลเฉลี่ยคาดการณ์ FY2027E (Base)',
        tag: `Max ${pr.max_single_stock_weight_pct}%/ตัว`,
        tagCls: 'kpi-tag-amber',
        accent: 'var(--amber)',
        val: `${pr.weighted_fy2027e_div_yield_base_pct.toFixed(2)}%`,
        valCls: 'text-emerald',
        detail: 'ปันผลเงินสดช่วยกันกระแทกขาลง (FM 9.7%, ILM 7.4%, HUMAN 6.9%, TMAN 6.2%)'
      },
      {
        label: 'ขนาดพอร์ตที่รองรับสภาพคล่อง (5D / 10D)',
        tag: `คอขวด: ${liq.binding_bottleneck_stock}`,
        tagCls: 'kpi-tag-amber',
        accent: 'var(--amber)',
        val: `${liq.max_clean_portfolio_size_5d_thb_m.toFixed(1)} ลบ. / ${liq.max_clean_portfolio_size_10d_thb_m.toFixed(1)} ลบ.`,
        valCls: '',
        detail: 'เกณฑ์ ≤10% ของ 20D ADT ต่อวัน เพื่อลด Bid-Offer Impact และใช้ Limit Order เสมอ'
      },
      {
        label: 'สมมติฐาน WACC & อ้างอิงตลาด',
        tag: `Rf ${d.market_context.thai_10y_bond_yield_pct.toFixed(2)}%`,
        tagCls: 'kpi-tag-blue',
        accent: 'var(--blue)',
        val: `ERP ${d.market_context.equity_risk_premium_pct.toFixed(2)}%`,
        valCls: '',
        detail: `SET 1,467.22 · SET50 ${d.market_context.set50_index_close_2026_12_04} · กนง. ${d.market_context.bot_policy_rate_pct.toFixed(2)}%`
      }
    ];

    document.getElementById('hgKpiGrid').innerHTML = kpis.map((c) => `
      <article class="kpi-card" style="--kpi-accent:${c.accent}">
        <div class="kpi-top">
          <span class="kpi-label">${esc(c.label)}</span>
          <span class="kpi-tag ${c.tagCls} num">${esc(c.tag)}</span>
        </div>
        <div class="kpi-value num ${c.valCls}" style="font-size:1.34rem">${esc(c.val)}</div>
        <div class="kpi-detail">${esc(c.detail)}</div>
      </article>
    `).join('');

    document.getElementById('hgForensicList').innerHTML = (es.key_forensic_findings || []).map((f) => `<li>${esc(f)}</li>`).join('');
  }

  function updateHgBudgetUI() {
    if (!S.hgData) return;
    const pr = S.hgData.portfolio_recommendation;
    const b = S.hgBudget;
    const cap5d = pr.liquidity_capacity_analysis.max_clean_portfolio_size_5d_thb_m * 1e6;
    const utilPct = (b / cap5d) * 100;
    const overCap = b > cap5d;

    document.getElementById('hgCalcSummary').innerHTML = `
      <div class="calc-stat">
        <span class="calc-stat-label">ปันผลคาดการณ์ปี 2570 (${pr.weighted_fy2027e_div_yield_base_pct.toFixed(2)}%)</span>
        <strong class="calc-stat-val num text-emerald">${fmtThb(b * (pr.weighted_fy2027e_div_yield_base_pct / 100))}</strong>
      </div>
      <div class="calc-stat">
        <span class="calc-stat-label">กำไรคาดหวังปี 2570 (Base +${pr.portfolio_expected_roi_fy2027e_1y.base_pct.toFixed(1)}%)</span>
        <strong class="calc-stat-val num text-emerald">+${fmtThb(b * (pr.portfolio_expected_roi_fy2027e_1y.base_pct / 100))}</strong>
      </div>
      <div class="calc-stat">
        <span class="calc-stat-label">ความเสี่ยง Bear ปี 2570 (${pr.portfolio_expected_roi_fy2027e_1y.bear_pct.toFixed(1)}%)</span>
        <strong class="calc-stat-val num text-rose">${fmtThb(b * (pr.portfolio_expected_roi_fy2027e_1y.bear_pct / 100))}</strong>
      </div>
      <div class="calc-stat">
        <span class="calc-stat-label">เทียบเพดานสภาพคล่อง 5 วัน (8.0 ลบ.)</span>
        <strong class="calc-stat-val num ${overCap ? 'text-rose' : 'text-emerald'}">${utilPct.toFixed(1)}% ${overCap ? '(เกินเพดาน 5 วัน!)' : '(คล่องตัว)'}</strong>
      </div>
    `;
    renderHgAuditSection();
    renderHgSummaryCharts();
  }

  function renderHgSummaryCharts() {
    if (!S.hgData || typeof Chart === 'undefined') return;
    const cTheme = colors();

    const ctx1 = document.getElementById('hgAllocationChart');
    if (ctx1) {
      destroyCh('hgAlloc');
      const allocs = S.hgData.portfolio_recommendation.allocations;
      S.charts.hgAlloc = new Chart(ctx1, {
        type: 'doughnut',
        data: {
          labels: allocs.map((a) => `${a.symbol} (${a.weight_pct}%)`),
          datasets: [{
            data: allocs.map((a) => a.weight_pct),
            backgroundColor: HG_PALETTE,
            borderColor: cTheme.surface,
            borderWidth: 3
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '58%',
          plugins: {
            legend: { position: 'right', labels: { color: cTheme.text, usePointStyle: true, font: { family: 'Noto Sans Thai', size: 12 } } },
            tooltip: { backgroundColor: cTheme.tooltipBg, callbacks: { label: (it) => ` ${it.label}: ${fmtThb(S.hgBudget * (it.parsed / 100))}` } }
          }
        }
      });
    }

    const ctx2 = document.getElementById('hgAuditChart');
    if (ctx2) {
      destroyCh('hgAudit');
      const stocks = S.hgData.stocks;
      S.charts.hgAudit = new Chart(ctx2, {
        type: 'bar',
        data: {
          labels: stocks.map((s) => s.verdict === 'REJECT' ? `${s.symbol} [X]` : s.symbol),
          datasets: [
            { label: 'ROIC (%)', data: stocks.map((s) => s.wacc_roic.roic_primary_pct), backgroundColor: '#059669', borderRadius: 4 },
            { label: 'Blume WACC (%)', data: stocks.map((s) => s.wacc_roic.wacc_blume_pct), backgroundColor: '#d97706', borderRadius: 4 },
            { label: 'Audit Score (/10 × 2)', data: stocks.map((s) => Number((s.audit_score_10 * 2).toFixed(1))), backgroundColor: '#4f46e5', borderRadius: 4 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { position: 'top', align: 'start', labels: { color: cTheme.text, usePointStyle: true, font: { family: 'Noto Sans Thai', size: 11.5 } } },
            tooltip: {
              backgroundColor: cTheme.tooltipBg,
              callbacks: {
                label: (it) => it.datasetIndex === 2
                  ? ` Audit Score: ${stocks[it.dataIndex].audit_score_10.toFixed(1)} / 10 (${stocks[it.dataIndex].verdict})`
                  : ` ${it.dataset.label}: ${it.parsed.y.toFixed(2)}%`
              }
            }
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: cTheme.text, font: { family: 'JetBrains Mono', size: 10 } } },
            y: { grid: { color: cTheme.grid }, ticks: { color: cTheme.muted, font: { family: 'JetBrains Mono', size: 10.5 } } }
          }
        }
      });
    }
  }

  function renderHgStockSelector() {
    const wrap = document.getElementById('hgStockSelector');
    if (!wrap || !S.hgData) return;
    const passed = S.hgData.stocks.filter((s) => s.verdict === 'PASS');
    const watch = S.hgData.stocks.filter((s) => s.verdict === 'WATCHLIST');
    const rej = S.hgData.stocks.filter((s) => s.verdict === 'REJECT');
    const mkBtn = (s) => `
      <button type="button" class="stock-pill-btn ${S.hgSymbol === s.symbol ? 'active' : ''}" data-hg-sym="${esc(s.symbol)}">
        ${esc(s.symbol)}${s.recommended_weight_pct > 0 ? `<span class="stock-pill-wt">${s.recommended_weight_pct}%</span>` : ''}
      </button>
    `;
    wrap.innerHTML = `
      <div class="selector-group-row"><span class="selector-group-label">Top 6 Passed</span>${passed.map(mkBtn).join('')}</div>
      <div class="selector-group-row">
        <span class="selector-group-label">Watchlist</span>${watch.map(mkBtn).join('')}
        <span class="selector-group-label" style="margin-left:10px;min-width:auto;color:var(--rose)">คัดออก (REJECT)</span>${rej.map(mkBtn).join('')}
      </div>
    `;
    wrap.querySelectorAll('[data-hg-sym]').forEach((b) => b.addEventListener('click', () => selectHgSymbol(b.dataset.hgSym, false)));
  }

  function selectHgSymbol(sym, scrollToCard = false) {
    S.hgSymbol = sym;
    document.querySelectorAll('[data-hg-sym]').forEach((b) => b.classList.toggle('active', b.dataset.hgSym === sym));
    document.querySelectorAll('[data-hg-mini]').forEach((c) => c.classList.toggle('is-active', c.dataset.hgMini === sym));
    renderHgExplorer();
    if (scrollToCard) {
      const card = document.getElementById('hgPriceExplorerCard');
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function renderHgExplorer() {
    const ctx = document.getElementById('hgExplorerChart');
    if (!ctx || !S.hgData || typeof Chart === 'undefined') return;
    destroyCh('hgExplorer');

    const st = S.hgData.stocks.find((s) => s.symbol === S.hgSymbol) || S.hgData.stocks[0];
    const cTheme = colors();
    const ser = sliceTf(st.daily_close_6m || [], S.hgTf);
    const closes = ser.map((p) => p.close);
    const first = closes[0] || st.latest_price;
    const last = closes[closes.length - 1] || st.latest_price;
    const retPct = ((last - first) / first) * 100;
    const hi = Math.max(...closes);
    const lo = Math.min(...closes);
    const t = st.technicals;
    const baseFv = st.financial_projection?.scenarios?.base?.fy2027e_next_year?.fair_value_thb ?? null;

    const guides = [];
    if (S.hgShowFv && baseFv !== null) {
      guides.push({ value: baseFv, label: `Base FV 2570: ฿${fmtPrice(baseFv)}`, short: 'Base FV 2570', color: '#059669', dash: [5, 4] });
    }
    if (S.hgShowEma && t) {
      guides.push(
        { value: t.ema20, label: `EMA20 ${fmtPrice(t.ema20)}`, short: 'EMA20', color: '#06b6d4', dash: [] },
        { value: t.ema50, label: `EMA50 ${fmtPrice(t.ema50)}`, short: 'EMA50', color: '#8b5cf6', dash: [] },
        { value: t.ema200, label: `EMA200 ${fmtPrice(t.ema200)}`, short: 'EMA200', color: '#ec4899', dash: [6, 3] }
      );
    }

    document.getElementById('hgRefLegend').innerHTML = guides.length
      ? guides.map((g) => `<span class="ref-tag"><span class="ref-dot" style="background:${g.color}"></span>${esc(g.short)}: ฿${fmtPrice(g.value)}</span>`).join('')
      : '<span class="text-muted" style="font-size:0.76rem">ไม่มีเส้นอ้างอิงเพิ่มเติม</span>';

    const vCls = st.verdict === 'PASS' ? 'role-chip-core' : st.verdict === 'WATCHLIST' ? 'role-chip-watch' : 'role-chip-excl';
    document.getElementById('hgExplorerSummary').innerHTML = `
      <div class="explorer-summary-metrics">
        <div class="exp-metric">
          <span class="exp-metric-label"><span class="role-chip ${vCls}">${esc(st.verdict)}</span> · ${esc(st.name_th)}</span>
          <strong class="exp-metric-val num" style="color:var(--primary)">${esc(st.symbol)} · ฿${fmtPrice(st.latest_price)}</strong>
        </div>
        <div class="exp-metric">
          <span class="exp-metric-label">เปลี่ยนแปลง (${esc(S.hgTf)})</span>
          <strong class="exp-metric-val num ${retPct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(retPct, true)}</strong>
        </div>
        <div class="exp-metric">
          <span class="exp-metric-label">High – Low (${esc(S.hgTf)})</span>
          <strong class="exp-metric-val num">฿${fmtPrice(lo)} – ฿${fmtPrice(hi)}</strong>
        </div>
        <div class="exp-metric">
          <span class="exp-metric-label">Audit Score / ADT 20D</span>
          <strong class="exp-metric-val num">${st.audit_score_10.toFixed(1)}/10 · ${st.snapshot_metrics.adt_20d_thb_m.toFixed(2)} ลบ.</strong>
        </div>
        <div class="exp-metric">
          <span class="exp-metric-label">RSI(14) · Net Cash %</span>
          <strong class="exp-metric-val num">${t.rsi14.toFixed(1)} · ${fmtPct(st.snapshot_metrics.net_cash_to_mcap_pct, true, 1)}</strong>
        </div>
      </div>
      <button type="button" class="btn-detail" id="hgExpDrawerBtn">ดูผลตรวจ 6 ด้าน (${esc(st.symbol)}) →</button>
    `;
    document.getElementById('hgExpDrawerBtn').addEventListener('click', () => openHgDrawer(st.symbol));

    const allV = [...closes, ...guides.map((g) => g.value)];
    const minV = Math.min(...allV);
    const maxV = Math.max(...allV);
    const pad = Math.max((maxV - minV) * 0.08, last * 0.015);

    S.charts.hgExplorer = new Chart(ctx, {
      type: 'line',
      data: {
        labels: ser.map((p) => fmtShortDate(p.date)),
        datasets: [{
          data: closes,
          borderColor: st.verdict === 'REJECT' ? '#dc2626' : '#4f46e5',
          backgroundColor: st.verdict === 'REJECT' ? 'rgba(220,38,38,0.12)' : 'rgba(79,70,229,0.13)',
          borderWidth: 2.4,
          pointRadius: S.hgTf === '1M' ? 2.5 : 0,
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
            backgroundColor: cTheme.tooltipBg,
            callbacks: { title: (it) => fmtThaiDate(ser[it[0].dataIndex].date), label: (it) => ` ราคาปิด: ฿${fmtPrice(it.parsed.y)}` }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: cTheme.muted, maxTicksLimit: 10, font: { family: 'Noto Sans Thai', size: 11 } } },
          y: { min: Math.max(0, minV - pad), max: maxV + pad, grid: { color: cTheme.grid }, ticks: { color: cTheme.muted, callback: (v) => `฿${Number(v).toFixed(2)}`, font: { family: 'JetBrains Mono', size: 11 } } }
        }
      },
      plugins: [makeGuideLinesPlugin('hgGuideLines', guides, cTheme)]
    });
  }

  function renderHgMiniCharts() {
    const grid = document.getElementById('hgMiniChartsGrid');
    if (!grid || !S.hgData || typeof Chart === 'undefined') return;
    destroyMap('hgMinis');
    const cTheme = colors();
    const passed = S.hgData.stocks.filter((s) => s.verdict === 'PASS');

    grid.innerHTML = passed.map((s) => {
      const ser = s.daily_close_6m || [];
      const ret6 = ser.length >= 2 ? ((ser[ser.length - 1].close - ser[0].close) / ser[0].close) * 100 : s.returns_pct['6m'];
      const fv = s.financial_projection?.scenarios?.base?.fy2027e_next_year?.fair_value_thb;
      return `
        <article class="mini-chart-card ${S.hgSymbol === s.symbol ? 'is-active' : ''}" data-hg-mini="${esc(s.symbol)}" tabindex="0" role="button">
          <div class="mini-card-head">
            <div class="mini-card-left">
              <div class="mini-card-sym">
                <span>${esc(s.symbol)}</span>
                <span class="score-pill" style="font-size:0.72rem;padding:2px 6px">${s.recommended_weight_pct}%</span>
                <span class="role-chip role-chip-core">Audit ${s.audit_score_10.toFixed(1)}</span>
              </div>
              <span class="text-muted" style="font-size:0.73rem">${esc(s.sector_set)}</span>
            </div>
            <div class="mini-card-right num">
              <div class="mini-card-price">฿${fmtPrice(s.latest_price)}</div>
              <div class="mini-card-ret ${ret6 >= 0 ? 'text-emerald' : 'text-rose'}">6M: ${fmtPct(ret6, true)}</div>
            </div>
          </div>
          <div class="chart-box chart-box-mini"><canvas id="hgMini_${esc(s.symbol)}"></canvas></div>
          <div class="mini-card-foot num">
            <span>ADT ${s.snapshot_metrics.adt_20d_thb_m.toFixed(2)} ลบ.</span>
            <span class="text-emerald">Base FV 2570: ฿${fmtPrice(fv)}</span>
          </div>
        </article>
      `;
    }).join('');

    passed.forEach((s) => {
      const card = grid.querySelector(`[data-hg-mini="${s.symbol}"]`);
      if (card) card.addEventListener('click', () => selectHgSymbol(s.symbol, true));
      const cv = document.getElementById(`hgMini_${s.symbol}`);
      if (!cv) return;
      const ser = s.daily_close_6m || [];
      const closes = ser.map((p) => p.close);
      S.charts.hgMinis[s.symbol] = new Chart(cv, {
        type: 'line',
        data: {
          labels: ser.map((p) => fmtShortDate(p.date)),
          datasets: [{
            data: closes,
            borderColor: '#4f46e5',
            backgroundColor: 'rgba(79,70,229,0.12)',
            borderWidth: 1.8,
            pointRadius: 0,
            fill: true,
            tension: 0.16
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { backgroundColor: cTheme.tooltipBg, callbacks: { title: (it) => fmtThaiDate(ser[it[0].dataIndex].date), label: (it) => ` ฿${fmtPrice(it.parsed.y)}` } } },
          scales: {
            x: { display: false },
            y: { grid: { color: cTheme.grid }, ticks: { color: cTheme.muted, maxTicksLimit: 4, font: { family: 'JetBrains Mono', size: 9.5 } } }
          }
        }
      });
    });
  }

  function renderHgAuditSection() {
    if (!S.hgData) return;
    const passed = S.hgData.stocks.filter((s) => s.verdict === 'PASS');
    const watch = S.hgData.stocks.filter((s) => s.verdict === 'WATCHLIST');
    const rejected = S.hgData.stocks.filter((s) => s.verdict === 'REJECT');

    // Red Alert Box for Rejected Value Traps (NYT & SNC)
    const rejBox = document.getElementById('hgRejectAlertBox');
    if (rejBox) {
      rejBox.innerHTML = `
        <div class="reject-alert-header">
          <h3 class="reject-alert-title">🚨 กล่องเตือนแดง — คัดออกจากการลงทุน (REJECT: Value Traps / High Risk — 2 บริษัท)</h3>
          <span class="kpi-tag kpi-tag-rose">ไม่จัดทำ Financial Projection เพื่อหลีกเลี่ยงกับดักหุ้นถูก</span>
        </div>
        <div class="reject-cards-grid">
          ${rejected.map((s) => {
            const sm = s.snapshot_metrics;
            return `
              <article class="reject-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">
                  <div>
                    <strong class="num text-rose" style="font-size:1.1rem">${esc(s.symbol)} — ${esc(s.name_th)}</strong>
                    <div style="font-size:0.77rem;font-weight:700;color:var(--rose);margin-top:2px">${esc(s.verdict_label)}</div>
                  </div>
                  <span class="kpi-tag kpi-tag-rose num">Audit ${s.audit_score_10.toFixed(1)}/10</span>
                </div>
                <div class="compare-stats-row">
                  <div class="metric-mini"><span>ราคาล่าสุด</span><strong class="num">฿${fmtPrice(s.latest_price)}</strong></div>
                  <div class="metric-mini"><span>Div Yield</span><strong class="num">${fmtPct(sm.dividend_yield_set_pct)}</strong></div>
                  <div class="metric-mini"><span>Net Cash %</span><strong class="num text-rose">${fmtPct(sm.net_cash_to_mcap_pct, true, 1)}</strong></div>
                  <div class="metric-mini"><span>ADT 20D / 60D</span><strong class="num">${sm.adt_20d_thb_m.toFixed(2)} / ${sm.adt_60d_thb_m.toFixed(2)} ลบ.</strong></div>
                </div>
                <ul class="drawer-list" style="font-size:0.79rem">${(s.key_red_flags || []).map((rf) => `<li>${esc(rf)}</li>`).join('')}</ul>
                <p style="margin:0;font-size:0.78rem;color:var(--text-secondary)"><strong>คำแนะนำ:</strong> ${esc(s.entry_strategy)}</p>
                <button type="button" class="btn-detail" style="align-self:flex-start" data-hg-drawer="${esc(s.symbol)}">ดูผลตรวจ Forensic 6 ด้านเต็ม →</button>
              </article>
            `;
          }).join('')}
        </div>
      `;
      rejBox.querySelectorAll('[data-hg-drawer]').forEach((b) => b.addEventListener('click', () => openHgDrawer(b.dataset.hgDrawer)));
    }

    // Passed 6 Cards
    const pGrid = document.getElementById('hgPassedCardsGrid');
    if (pGrid) {
      pGrid.innerHTML = passed.map((s) => {
        const sm = s.snapshot_metrics;
        const alloc = S.hgBudget * (s.recommended_weight_pct / 100);
        const base27 = s.financial_projection?.scenarios?.base?.fy2027e_next_year;
        return `
          <article class="stock-card">
            <div class="stock-card-head">
              <div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  <strong class="sym-code" style="font-size:1.1rem">${esc(s.symbol)}</strong>
                  <span class="score-pill">${s.recommended_weight_pct}% · ${fmtThb(alloc)}</span>
                  <span class="role-chip role-chip-core">Audit ${s.audit_score_10.toFixed(1)}/10</span>
                </div>
                <div class="text-muted" style="font-size:0.75rem;margin-top:2px">${esc(s.name_th)} · ${esc(s.sector_set)}</div>
              </div>
              <div class="num" style="text-align:right">
                <div style="font-weight:800">฿${fmtPrice(s.latest_price)}</div>
                <div style="font-size:0.72rem;color:var(--emerald)">Base ROI +${base27 ? base27.expected_total_roi_1y_pct.toFixed(1) : '—'}%</div>
              </div>
            </div>
            <div class="stock-card-metrics">
              <div class="metric-mini"><span>ADT 20D</span><strong class="num">${sm.adt_20d_thb_m.toFixed(2)} ลบ.</strong></div>
              <div class="metric-mini"><span>ROIC / WACC</span><strong class="num text-emerald">${sm.roic_primary_pct.toFixed(1)}% / ${sm.wacc_blume_pct.toFixed(1)}%</strong></div>
              <div class="metric-mini"><span>Net Cash %</span><strong class="num ${sm.net_cash_to_mcap_pct >= 0 ? 'text-emerald' : 'text-amber'}">${fmtPct(sm.net_cash_to_mcap_pct, true, 1)}</strong></div>
            </div>
            <p class="stock-card-rationale" style="font-size:0.78rem"><strong>กลยุทธ์เข้าซื้อ:</strong> ${esc(s.entry_strategy)}</p>
            <button type="button" class="btn-detail" style="width:100%;padding:8px" data-hg-drawer="${esc(s.symbol)}">ดูผลตรวจ 6 ด้าน &amp; Projection 2570–71 →</button>
          </article>
        `;
      }).join('');
      pGrid.querySelectorAll('[data-hg-drawer]').forEach((b) => b.addEventListener('click', () => openHgDrawer(b.dataset.hgDrawer)));
    }

    // Watchlist 2 Cards
    const wGrid = document.getElementById('hgWatchlistGrid');
    if (wGrid) {
      wGrid.innerHTML = watch.map((s) => {
        const sm = s.snapshot_metrics;
        const base27 = s.financial_projection?.scenarios?.base?.fy2027e_next_year;
        return `
          <article class="compare-card">
            <div class="stock-card-head">
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  <strong class="sym-code" style="font-size:1.1rem">${esc(s.symbol)}</strong>
                  <span class="role-chip role-chip-watch">WATCHLIST · Audit ${s.audit_score_10.toFixed(1)}/10</span>
                </div>
                <div class="text-muted" style="font-size:0.77rem;margin-top:2px">${esc(s.name_th)} · ${esc(s.hidden_gem_theme)}</div>
              </div>
              <div class="num" style="text-align:right">
                <div style="font-weight:800">฿${fmtPrice(s.latest_price)}</div>
                <div style="font-size:0.73rem;color:var(--emerald)">Base ROI 2570: +${base27 ? base27.expected_total_roi_1y_pct.toFixed(1) : '—'}%</div>
              </div>
            </div>
            <div class="compare-stats-row">
              <div class="metric-mini"><span>P/E · Div</span><strong class="num">${fmtRatio(sm.pe_trailing_set)} · ${fmtPct(sm.dividend_yield_set_pct)}</strong></div>
              <div class="metric-mini"><span>Net Cash %</span><strong class="num text-emerald">${fmtPct(sm.net_cash_to_mcap_pct, true, 1)}</strong></div>
              <div class="metric-mini"><span>ADT 20D</span><strong class="num">${sm.adt_20d_thb_m.toFixed(2)} ลบ.</strong></div>
              <div class="metric-mini"><span>IAA Coverage</span><strong class="num">${sm.iaa_analyst_count} ราย</strong></div>
            </div>
            <div class="trigger-box"><strong>เงื่อนไข Watchlist:</strong> ${esc(s.entry_strategy)}</div>
            <button type="button" class="btn-detail" style="align-self:flex-start" data-hg-drawer="${esc(s.symbol)}">ดูผลตรวจ 6 ด้านเต็ม →</button>
          </article>
        `;
      }).join('');
      wGrid.querySelectorAll('[data-hg-drawer]').forEach((b) => b.addEventListener('click', () => openHgDrawer(b.dataset.hgDrawer)));
    }
  }

  function renderHgIndicatorsTable() {
    const thead = document.getElementById('hgIndicatorsHead');
    const tbody = document.getElementById('hgIndicatorsBody');
    if (!thead || !tbody || !S.hgData) return;

    const stocks = S.hgData.stocks;
    const vChip = (s) => {
      const cls = s.verdict === 'PASS' ? 'role-chip-core' : s.verdict === 'WATCHLIST' ? 'role-chip-watch' : 'role-chip-excl';
      return `<span class="role-chip ${cls}">${esc(s.verdict)}${s.recommended_weight_pct > 0 ? ` ${s.recommended_weight_pct}%` : ''}</span>`;
    };
    const symCell = (s) => `
      <div class="sym-cell">
        <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
          <span class="sym-code">${esc(s.symbol)}</span>${vChip(s)}
        </div>
        <span class="text-muted" style="font-size:0.72rem">${esc(s.name_th)}</span>
      </div>
    `;

    if (S.hgTab === 'audit') {
      thead.innerHTML = `
        <tr>
          <th>หุ้น / Verdict</th>
          <th class="num-col">Audit (/10)</th>
          <th class="num-col">ADT 20D</th>
          <th class="num-col">Blume WACC</th>
          <th class="num-col">ROIC</th>
          <th class="num-col">Spread</th>
          <th class="num-col">Net Cash %</th>
          <th class="num-col">IAA Analysts</th>
          <th class="num-col">ROI 2570 (Base)</th>
          <th class="action-col">ผลตรวจ 6 ด้าน</th>
        </tr>
      `;
      tbody.innerHTML = stocks.map((s) => {
        const sm = s.snapshot_metrics;
        const baseRoi = s.financial_projection?.scenarios?.base?.fy2027e_next_year?.expected_total_roi_1y_pct ?? null;
        return `
          <tr class="stock-row" data-hg-row="${esc(s.symbol)}">
            <td>${symCell(s)}</td>
            <td class="num-col"><span class="score-pill">${s.audit_score_10.toFixed(1)}</span></td>
            <td class="num-col num">${sm.adt_20d_thb_m.toFixed(2)} ลบ.</td>
            <td class="num-col num">${fmtPct(sm.wacc_blume_pct)}</td>
            <td class="num-col num" style="font-weight:700">${fmtPct(sm.roic_primary_pct)}</td>
            <td class="num-col num ${sm.roic_minus_wacc_blume_pct >= 0 ? 'text-emerald' : 'text-rose'}" style="font-weight:700">${fmtPct(sm.roic_minus_wacc_blume_pct, true)}</td>
            <td class="num-col num ${sm.net_cash_to_mcap_pct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(sm.net_cash_to_mcap_pct, true, 1)}</td>
            <td class="num-col num">${sm.iaa_analyst_count} ราย</td>
            <td class="num-col num ${baseRoi !== null && baseRoi >= 0 ? 'text-emerald' : 'text-muted'}" style="font-weight:700">${baseRoi !== null ? fmtPct(baseRoi, true, 1) : 'คัดออก'}</td>
            <td class="action-col"><button type="button" class="btn-detail" data-hg-tdrawer="${esc(s.symbol)}">ดู 6 ด้าน</button></td>
          </tr>
        `;
      }).join('');
    } else if (S.hgTab === 'fundamental') {
      thead.innerHTML = `
        <tr>
          <th>หุ้น / Verdict</th>
          <th class="num-col">P/E · P/BV</th>
          <th class="num-col">EV/EBITDA</th>
          <th class="num-col">Div Yield</th>
          <th class="num-col">ROE</th>
          <th class="num-col">GPM / NPM</th>
          <th class="num-col">D/E · CR</th>
          <th class="num-col">CFO/NP (9M/TTM)</th>
          <th class="num-col">FCF Yield</th>
          <th class="action-col">เจาะลึก</th>
        </tr>
      `;
      tbody.innerHTML = stocks.map((s) => {
        const sm = s.snapshot_metrics;
        const na = (v, fn) => (v === null || v === undefined) ? '—' : fn(v);
        return `
          <tr class="stock-row" data-hg-row="${esc(s.symbol)}">
            <td>${symCell(s)}</td>
            <td class="num-col num">${fmtRatio(sm.pe_trailing_set)} / ${fmtRatio(sm.pbv_set)}</td>
            <td class="num-col num">${na(sm.ev_to_ebitda, fmtRatio)}</td>
            <td class="num-col num text-emerald" style="font-weight:700">${fmtPct(sm.dividend_yield_set_pct)}</td>
            <td class="num-col num">${na(sm.roe_pct, fmtPct)}</td>
            <td class="num-col num">${na(sm.gpm_pct, fmtPct)} / ${na(sm.npm_pct, fmtPct)}</td>
            <td class="num-col num">${na(sm.de_ratio, fmtRatio)} · ${na(sm.current_ratio, fmtRatio)}</td>
            <td class="num-col num">${na(sm.cfo_to_np_9m2026, fmtRatio)} / ${na(sm.cfo_to_np_ttm, fmtRatio)}</td>
            <td class="num-col num text-emerald" style="font-weight:700">${na(sm.fcf_yield_pct, fmtPct)}</td>
            <td class="action-col"><button type="button" class="btn-detail" data-hg-tdrawer="${esc(s.symbol)}">ดู 6 ด้าน</button></td>
          </tr>
        `;
      }).join('');
    } else {
      thead.innerHTML = `
        <tr>
          <th>หุ้น / Verdict</th>
          <th class="num-col">ราคาล่าสุด</th>
          <th class="num-col">EMA20 / 50 / 200</th>
          <th class="num-col">RSI(14)</th>
          <th class="num-col">MACD / Sig / Hist</th>
          <th class="num-col">Bollinger (L – U)</th>
          <th class="num-col">ATR14 (%)</th>
          <th class="num-col">Beta (SET)</th>
          <th class="num-col">Vol 6M / MDD 6M</th>
          <th class="action-col">เจาะลึก</th>
        </tr>
      `;
      tbody.innerHTML = stocks.map((s) => {
        const t = s.technicals;
        const m = t.macd;
        const bb = t.bollinger_bands;
        return `
          <tr class="stock-row" data-hg-row="${esc(s.symbol)}">
            <td>${symCell(s)}</td>
            <td class="num-col num" style="font-weight:700">฿${fmtPrice(s.latest_price)}</td>
            <td class="num-col num" style="font-size:0.77rem">${fmtPrice(t.ema20)} / ${fmtPrice(t.ema50)} / ${fmtPrice(t.ema200)}</td>
            <td class="num-col num ${t.rsi14 >= 70 ? 'text-rose' : t.rsi14 <= 40 ? 'text-amber' : 'text-emerald'}" style="font-weight:700">${t.rsi14.toFixed(1)}</td>
            <td class="num-col num" style="font-size:0.77rem">${m.macd_line.toFixed(2)} / ${m.signal_line.toFixed(2)} / <span class="${m.histogram >= 0 ? 'text-emerald' : 'text-rose'}">${m.histogram >= 0 ? '+' : ''}${m.histogram.toFixed(2)}</span></td>
            <td class="num-col num" style="font-size:0.77rem">${fmtPrice(bb.lower)} – ${fmtPrice(bb.upper)}</td>
            <td class="num-col num">${t.atr14_pct.toFixed(2)}%</td>
            <td class="num-col num">${s.snapshot_metrics.beta_set.toFixed(2)}</td>
            <td class="num-col num">${s.snapshot_metrics.vol_6m_pct.toFixed(1)}% / <span class="text-rose">${s.snapshot_metrics.max_dd_6m_pct.toFixed(1)}%</span></td>
            <td class="action-col"><button type="button" class="btn-detail" data-hg-tdrawer="${esc(s.symbol)}">ดู 6 ด้าน</button></td>
          </tr>
        `;
      }).join('');
    }

    tbody.querySelectorAll('[data-hg-row]').forEach((tr) => tr.addEventListener('click', () => openHgDrawer(tr.dataset.hgRow)));
    tbody.querySelectorAll('[data-hg-tdrawer]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); openHgDrawer(b.dataset.hgTdrawer); }));
  }

  function renderHgProjChart() {
    const ctx = document.getElementById('hgProjectionChart');
    if (!ctx || !S.hgData || typeof Chart === 'undefined') return;
    destroyCh('hgProj');
    const cTheme = colors();
    const list = S.hgData.stocks.filter((s) => s.financial_projection);
    const is1y = S.hgProjMetric === '1y';

    const getV = (s, k) => {
      const sc = s.financial_projection.scenarios[k];
      return is1y ? sc.fy2027e_next_year.expected_total_roi_1y_pct : sc.fy2028e_year2.expected_total_roi_2y_cum_pct;
    };

    S.charts.hgProj = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: list.map((s) => s.verdict === 'PASS' ? `${s.symbol} (${s.recommended_weight_pct}%)` : `${s.symbol} (WL)`),
        datasets: [
          { label: 'ดี (Bull)', data: list.map((s) => getV(s, 'bull')), backgroundColor: '#059669', borderRadius: 4 },
          { label: 'ปานกลาง (Base)', data: list.map((s) => getV(s, 'base')), backgroundColor: '#4f46e5', borderRadius: 4 },
          { label: 'แย่ (Bear)', data: list.map((s) => getV(s, 'bear')), backgroundColor: '#dc2626', borderRadius: 4 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top', align: 'start', labels: { color: cTheme.text, usePointStyle: true, font: { family: 'Noto Sans Thai', size: 12 } } },
          tooltip: { backgroundColor: cTheme.tooltipBg, callbacks: { label: (it) => ` ${it.dataset.label}: ${it.parsed.y > 0 ? '+' : ''}${it.parsed.y.toFixed(1)}%` } }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: cTheme.text, font: { family: 'JetBrains Mono', size: 11 } } },
          y: { grid: { color: cTheme.grid }, ticks: { color: cTheme.muted, callback: (v) => `${v > 0 ? '+' : ''}${v}%`, font: { family: 'JetBrains Mono', size: 11 } } }
        }
      }
    });
  }

  function renderHgProjStockPills() {
    const wrap = document.getElementById('hgProjStockPills');
    if (!wrap || !S.hgData) return;
    const list = S.hgData.stocks.filter((s) => s.financial_projection);
    wrap.innerHTML = `
      <button type="button" class="stock-pill-btn compare-pill ${S.hgProjStock === 'ALL' ? 'active' : ''}" data-hg-ps="ALL">ครบทั้ง ${list.length} หุ้น</button>
      ${list.map((s) => `<button type="button" class="stock-pill-btn ${S.hgProjStock === s.symbol ? 'active' : ''}" data-hg-ps="${esc(s.symbol)}">${esc(s.symbol)}<span class="stock-pill-wt">${s.verdict === 'PASS' ? `${s.recommended_weight_pct}%` : 'WL'}</span></button>`).join('')}
    `;
    wrap.querySelectorAll('[data-hg-ps]').forEach((b) => {
      b.addEventListener('click', () => {
        S.hgProjStock = b.dataset.hgPs;
        wrap.querySelectorAll('[data-hg-ps]').forEach((x) => x.classList.toggle('active', x === b));
        renderHgProjCards();
      });
    });
  }

  function renderHgProjCards() {
    const stack = document.getElementById('hgProjectionCards');
    if (!stack || !S.hgData) return;
    const list = S.hgData.stocks.filter((s) => s.financial_projection && (S.hgProjStock === 'ALL' || s.symbol === S.hgProjStock));
    const scDefs = [
      { key: 'bull', label: 'ดี (Bull)', cls: 'text-emerald', rowCls: 'proj-row-bull', cardCls: 'driver-card-bull' },
      { key: 'base', label: 'ปานกลาง (Base)', cls: 'text-blue', rowCls: 'proj-row-base', cardCls: 'driver-card-base' },
      { key: 'bear', label: 'แย่ (Bear)', cls: 'text-rose', rowCls: 'proj-row-bear', cardCls: 'driver-card-bear' }
    ];
    const activeScs = S.hgProjSc === 'all' ? scDefs : scDefs.filter((x) => x.key === S.hgProjSc);

    stack.innerHTML = list.map((s) => {
      const fp = s.financial_projection;
      const b26 = fp.fy2026e_base;
      return `
        <article class="proj-stock-card" data-hg-pcard="${esc(s.symbol)}">
          <div class="proj-stock-head">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <strong class="sym-code" style="font-size:1.1rem">${esc(s.symbol)}</strong>
                <span class="role-chip ${s.verdict === 'PASS' ? 'role-chip-core' : 'role-chip-watch'}">${s.verdict === 'PASS' ? `PASS ${s.recommended_weight_pct}%` : 'WATCHLIST'}</span>
                <span class="score-pill">ฐาน 2569E: Rev ${fmtM(b26.revenue_thb_m, 0)} · Core NP ${fmtM(b26.net_profit_thb_m, 1)} · EPS ฿${b26.eps_thb.toFixed(3)}</span>
              </div>
              <div class="text-muted" style="font-size:0.76rem;margin-top:3px">${esc(b26.basis_note || '')}</div>
            </div>
            <button type="button" class="btn-detail" data-hg-pdrawer="${esc(s.symbol)}">ดูผลตรวจ 6 ด้าน →</button>
          </div>
          <div class="table-wrap">
            <table class="proj-table">
              <thead>
                <tr>
                  <th>สถานการณ์</th>
                  <th>2570E รายได้ (โต%)</th>
                  <th>2570E กำไรสุทธิ</th>
                  <th>2570E EPS / DPS</th>
                  <th>P/E เป้า · FV 2570</th>
                  <th>ROI 1Y (2570)</th>
                  <th>2571E กำไร · FV</th>
                  <th>ROI สะสม 2 ปี (2571)</th>
                </tr>
              </thead>
              <tbody>
                ${activeScs.map((sd) => {
                  const sc = fp.scenarios[sd.key];
                  const y1 = sc.fy2027e_next_year;
                  const y2 = sc.fy2028e_year2;
                  return `
                    <tr class="${sd.rowCls}">
                      <td><strong class="${sd.cls}">${sd.label}</strong></td>
                      <td class="num">${fmtM(y1.revenue_thb_m, 0)} <span class="${y1.rev_growth_pct >= 0 ? 'text-emerald' : 'text-rose'}">(${fmtPct(y1.rev_growth_pct, true, 1)})</span></td>
                      <td class="num">${fmtM(y1.net_profit_thb_m, 1)} <div class="text-muted" style="font-size:0.7rem">NPM ${y1.npm_pct.toFixed(1)}%</div></td>
                      <td class="num">฿${y1.eps_thb.toFixed(3)} / <span class="text-emerald">฿${fmtPrice(y1.dps_thb)}</span></td>
                      <td class="num">${y1.target_pe_x.toFixed(1)}x · <strong>฿${fmtPrice(y1.fair_value_thb)}</strong></td>
                      <td class="num ${y1.expected_total_roi_1y_pct >= 0 ? 'text-emerald' : 'text-rose'}" style="font-weight:800">${fmtPct(y1.expected_total_roi_1y_pct, true, 1)}</td>
                      <td class="num">${fmtM(y2.net_profit_thb_m, 1)} · <strong>฿${fmtPrice(y2.fair_value_thb)}</strong></td>
                      <td class="num ${y2.expected_total_roi_2y_cum_pct >= 0 ? 'text-emerald' : 'text-rose'}" style="font-weight:800">${fmtPct(y2.expected_total_roi_2y_cum_pct, true, 1)}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
          <div class="proj-drivers-grid ${activeScs.length === 1 ? 'single-col' : ''}">
            ${activeScs.map((sd) => `
              <div class="driver-card ${sd.cardCls}">
                <span class="driver-card-title ${sd.cls}">${sd.label}</span>
                <p class="driver-line">${esc(fp.scenarios[sd.key].assumptions_th)}</p>
              </div>
            `).join('')}
          </div>
        </article>
      `;
    }).join('');

    stack.querySelectorAll('[data-hg-pdrawer]').forEach((b) => b.addEventListener('click', () => openHgDrawer(b.dataset.hgPdrawer)));

    // Limitations & Sources
    const limEl = document.getElementById('hgLimitationsList');
    if (limEl) limEl.innerHTML = (S.hgData.data_limitations || []).map((x) => `<li>${esc(x)}</li>`).join('');
    const srcEl = document.getElementById('hgSourcesList');
    if (srcEl) {
      srcEl.innerHTML = (S.hgData.sources || []).map((src) => {
        if (typeof src === 'string') return `<li class="source-item"><span class="source-scope">${esc(src)}</span></li>`;
        return `<li class="source-item"><a class="source-link" href="${esc(src.url || '#')}" target="_blank" rel="noopener noreferrer">${esc(src.name || src.title || src.url)} ↗</a><p class="source-scope">${esc(src.scope || src.notes || '')}</p></li>`;
      }).join('');
    }
  }

  function openHgDrawer(symbol) {
    if (!S.hgData || !U()) return;
    const s = S.hgData.stocks.find((x) => x.symbol === symbol);
    if (!s) return;
    const sm = s.snapshot_metrics;
    const pillars = s.six_pillar_audit || {};
    const pillarLabels = {
      earnings_quality: '1. คุณภาพกำไรและกระแสเงินสด (Earnings Quality)',
      debt_and_dilution: '2. โครงสร้างหนี้สินและความเสี่ยง Dilution',
      trading_liquidity: '3. สภาพคล่องการซื้อขาย (Trading Liquidity)',
      governance_and_ownership: '4. ธรรมาภิบาลและโครงสร้างผู้ถือหุ้นใหญ่',
      business_durability_and_growth: '5. ความทนทานธุรกิจและศักยภาพเติบโต',
      rerating_catalysts_1_3y: '6. ตัวเร่ง Re-rating ระยะ 1–3 ปี'
    };

    const statusBadge = (st) => {
      const u = (st || '').toUpperCase();
      const cls = u === 'PASS' ? 'pillar-pass' : u.includes('FAIL') || u.includes('REJECT') ? 'pillar-fail' : 'pillar-watch';
      return `<span class="pillar-status ${cls}">${esc(st)}</span>`;
    };

    const fp = s.financial_projection;
    const projBlock = fp ? `
      <div class="drawer-section">
        <h3 class="drawer-section-title">Financial Projection ปี 2570–2571 (Bull / Base / Bear)</h3>
        <div class="table-wrap">
          <table class="drawer-proj-table">
            <thead><tr><th>สถานการณ์</th><th>2570E NP</th><th>FV 2570</th><th>ROI 1Y</th><th>FV 2571</th><th>ROI 2Y สะสม</th></tr></thead>
            <tbody>
              ${['bull', 'base', 'bear'].map((k) => {
                const sc = fp.scenarios[k];
                const y1 = sc.fy2027e_next_year;
                const y2 = sc.fy2028e_year2;
                return `
                  <tr class="proj-row-${k}">
                    <td><strong>${esc(k.toUpperCase())}</strong></td>
                    <td class="num">${fmtM(y1.net_profit_thb_m, 1)}</td>
                    <td class="num">฿${fmtPrice(y1.fair_value_thb)}</td>
                    <td class="num ${y1.expected_total_roi_1y_pct >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(y1.expected_total_roi_1y_pct, true, 1)}</strong></td>
                    <td class="num">฿${fmtPrice(y2.fair_value_thb)}</td>
                    <td class="num ${y2.expected_total_roi_2y_cum_pct >= 0 ? 'text-emerald' : 'text-rose'}"><strong>${fmtPct(y2.expected_total_roi_2y_cum_pct, true, 1)}</strong></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : `
      <div class="notice-banner" style="background:var(--rose-soft);border:1px solid var(--rose)">
        <span class="notice-icon">🚫</span>
        <div><strong>หุ้นคัดออก (REJECT):</strong> ไม่จัดทำ Financial Projection เนื่องจากมีความเสี่ยงเชิงโครงสร้าง/กับดักมูลค่าตามผลตรวจ 6 ด้าน</div>
      </div>
    `;

    const bodyHtml = `
      <div class="drawer-section">
        <h3 class="drawer-section-title">กราฟราคา 6 เดือน (126 วันทำการ)</h3>
        <div class="chart-box chart-box-sm"><canvas id="customDrawerChart"></canvas></div>
      </div>

      <div class="drawer-section">
        <h3 class="drawer-section-title">สรุปตัวชี้วัดสภาพคล่อง · WACC/ROIC · การประเมินมูลค่า</h3>
        <div class="drawer-kv-grid">
          <div class="drawer-kv"><span>Audit Score</span><strong class="num">${s.audit_score_10.toFixed(1)} / 10</strong></div>
          <div class="drawer-kv"><span>ADT 20D / 60D</span><strong class="num">${sm.adt_20d_thb_m.toFixed(2)} / ${sm.adt_60d_thb_m.toFixed(2)} ลบ.</strong></div>
          <div class="drawer-kv"><span>ROIC / Blume WACC</span><strong class="num text-emerald">${fmtPct(sm.roic_primary_pct)} / ${fmtPct(sm.wacc_blume_pct)}</strong></div>
          <div class="drawer-kv"><span>Net Cash % M.Cap</span><strong class="num ${sm.net_cash_to_mcap_pct >= 0 ? 'text-emerald' : 'text-rose'}">${fmtPct(sm.net_cash_to_mcap_pct, true, 1)}</strong></div>
          <div class="drawer-kv"><span>P/E · P/BV · Div</span><strong class="num" style="font-size:0.8rem">${fmtRatio(sm.pe_trailing_set)} · ${fmtRatio(sm.pbv_set)} · ${fmtPct(sm.dividend_yield_set_pct)}</strong></div>
          <div class="drawer-kv"><span>IAA Coverage / Free Float</span><strong class="num">${sm.iaa_analyst_count} ราย / ${sm.free_float_pct.toFixed(1)}%</strong></div>
        </div>
        <p style="margin:9px 0 0;font-size:0.8rem;color:var(--text-secondary)"><strong>กลยุทธ์เข้าซื้อ/คำแนะนำ:</strong> ${esc(s.entry_strategy)}</p>
      </div>

      <div class="drawer-section">
        <h3 class="drawer-section-title">ผลตรวจสอบ Value Trap ครบทั้ง 6 ด้าน (6-Pillar Forensic Audit)</h3>
        <div class="audit-pillars-grid">
          ${Object.entries(pillarLabels).map(([k, title]) => {
            const p = pillars[k];
            if (!p) return '';
            return `
              <div class="audit-pillar-card">
                <div class="audit-pillar-top">
                  <strong style="font-size:0.8rem">${esc(title)}</strong>
                  ${statusBadge(p.status)}
                </div>
                <p style="margin:0;font-size:0.78rem;color:var(--text-secondary)">${esc(p.summary)}</p>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      ${(s.key_red_flags || []).length ? `
        <div class="drawer-section">
          <h3 class="drawer-section-title text-rose">ประเด็นเฝ้าระวัง / Red Flags</h3>
          <ul class="drawer-list">${s.key_red_flags.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
      ` : ''}

      ${projBlock}
    `;

    const vCls = s.verdict === 'PASS' ? 'role-chip-core' : s.verdict === 'WATCHLIST' ? 'role-chip-watch' : 'role-chip-excl';
    U().openCustomDrawer({
      badgesHtml: `<span class="role-chip ${vCls}">${esc(s.verdict_label)}</span><span class="score-pill">Audit ${s.audit_score_10.toFixed(1)}/10</span>`,
      title: `${s.symbol} — ${s.name_th}`,
      subtitle: `${s.market} · ${s.sector_set} · ${s.hidden_gem_theme}`,
      bodyHtml
    });

    const fv = fp?.scenarios?.base?.fy2027e_next_year?.fair_value_thb ?? null;
    const guides = [{ value: s.technicals.ema200, label: `EMA200 ${fmtPrice(s.technicals.ema200)}`, color: '#ec4899', dash: [5, 3] }];
    if (fv !== null) guides.push({ value: fv, label: `Base FV ${fmtPrice(fv)}`, color: '#059669', dash: [4, 4] });
    renderCustomDrawerPriceChart(s.daily_close_6m || [], guides);
  }

  function renderCustomDrawerPriceChart(series, guides) {
    const cv = document.getElementById('customDrawerChart');
    if (!cv || typeof Chart === 'undefined') return;
    destroyCh('customDrawer');
    const cTheme = colors();
    const closes = series.map((p) => p.close);
    const allV = [...closes, ...guides.map((g) => g.value).filter((v) => v !== null && v !== undefined)];
    S.charts.customDrawer = new Chart(cv, {
      type: 'line',
      data: {
        labels: series.map((p) => fmtShortDate(p.date)),
        datasets: [{
          data: closes,
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37,99,235,0.12)',
          borderWidth: 2,
          pointRadius: 0,
          fill: true,
          tension: 0.15
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { backgroundColor: cTheme.tooltipBg, callbacks: { title: (it) => fmtThaiDate(series[it[0].dataIndex].date), label: (it) => ` ฿${fmtPrice(it.parsed.y)}` } } },
        scales: {
          x: { grid: { display: false }, ticks: { color: cTheme.muted, maxTicksLimit: 7, font: { family: 'Noto Sans Thai', size: 10.5 } } },
          y: { min: Math.min(...allV) * 0.97, max: Math.max(...allV) * 1.03, grid: { color: cTheme.grid }, ticks: { color: cTheme.muted, font: { family: 'JetBrains Mono', size: 10.5 } } }
        }
      },
      plugins: [makeGuideLinesPlugin('customDrawerGuides', guides, cTheme)]
    });
  }

  // ---------- Event Wiring ----------
  function bindEvents() {
    // Strategy Switcher Tabs
    document.querySelectorAll('.strategy-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchStrategy(btn.dataset.strategy, true));
    });

    // Hash navigation support
    window.addEventListener('hashchange', () => {
      const st = parseStrategyFromHash();
      if (st && st !== S.activeStrategy) switchStrategy(st, false);
    });

    // Theme change hook from app.js
    window.addEventListener('setplan:themechange', () => {
      if (S.activeStrategy === 'long-term' && S.ltData) {
        renderLtAllocationAndMosCharts();
        renderLtExplorer();
        renderLtMiniCharts();
        renderLtProjChart();
      } else if (S.activeStrategy === 'hidden-gems' && S.hgData) {
        renderHgSummaryCharts();
        renderHgExplorer();
        renderHgMiniCharts();
        renderHgProjChart();
      }
    });

    window.addEventListener('setplan:drawerclosed', () => destroyCh('customDrawer'));

    // LT Budget Calculator
    const ltInput = document.getElementById('ltBudgetInput');
    if (ltInput) {
      ltInput.addEventListener('input', (e) => {
        const v = Number(e.target.value);
        if (v >= 1000) {
          S.ltBudget = v;
          document.querySelectorAll('[data-lt-budget]').forEach((b) => b.classList.toggle('active', Number(b.dataset.ltBudget) === v));
          updateLtBudgetUI();
        }
      });
    }
    document.querySelectorAll('[data-lt-budget]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = Number(btn.dataset.ltBudget);
        S.ltBudget = v;
        if (ltInput) ltInput.value = v;
        document.querySelectorAll('[data-lt-budget]').forEach((b) => b.classList.toggle('active', b === btn));
        updateLtBudgetUI();
      });
    });

    // LT Explorer Timeframes & Toggles
    document.querySelectorAll('[data-lt-tf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        S.ltTf = btn.dataset.ltTf;
        document.querySelectorAll('[data-lt-tf]').forEach((b) => { b.classList.toggle('active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
        renderLtExplorer();
      });
    });
    document.getElementById('ltToggleValLines')?.addEventListener('change', (e) => { S.ltShowVal = e.target.checked; renderLtExplorer(); });
    document.getElementById('ltToggleEmaLines')?.addEventListener('change', (e) => { S.ltShowEma = e.target.checked; renderLtExplorer(); });

    // LT Indicator Tabs & Projection Controls
    document.querySelectorAll('[data-lt-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        S.ltTab = btn.dataset.ltTab;
        document.querySelectorAll('[data-lt-tab]').forEach((b) => { b.classList.toggle('active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
        renderLtIndicatorsTable();
      });
    });
    document.querySelectorAll('[data-lt-metric]').forEach((btn) => {
      btn.addEventListener('click', () => {
        S.ltProjMetric = btn.dataset.ltMetric;
        document.querySelectorAll('[data-lt-metric]').forEach((b) => { b.classList.toggle('active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
        renderLtProjChart();
      });
    });
    document.querySelectorAll('[data-lt-sc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        S.ltProjSc = btn.dataset.ltSc;
        document.querySelectorAll('[data-lt-sc]').forEach((b) => { b.classList.toggle('active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
        renderLtProjCards();
      });
    });

    // HG Budget Calculator
    const hgInput = document.getElementById('hgBudgetInput');
    if (hgInput) {
      hgInput.addEventListener('input', (e) => {
        const v = Number(e.target.value);
        if (v >= 1000) {
          S.hgBudget = v;
          document.querySelectorAll('[data-hg-budget]').forEach((b) => b.classList.toggle('active', Number(b.dataset.hgBudget) === v));
          updateHgBudgetUI();
        }
      });
    }
    document.querySelectorAll('[data-hg-budget]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = Number(btn.dataset.hgBudget);
        S.hgBudget = v;
        if (hgInput) hgInput.value = v;
        document.querySelectorAll('[data-hg-budget]').forEach((b) => b.classList.toggle('active', b === btn));
        updateHgBudgetUI();
      });
    });

    // HG Explorer Timeframes & Toggles
    document.querySelectorAll('[data-hg-tf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        S.hgTf = btn.dataset.hgTf;
        document.querySelectorAll('[data-hg-tf]').forEach((b) => { b.classList.toggle('active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
        renderHgExplorer();
      });
    });
    document.getElementById('hgToggleFvLine')?.addEventListener('change', (e) => { S.hgShowFv = e.target.checked; renderHgExplorer(); });
    document.getElementById('hgToggleEmaLines')?.addEventListener('change', (e) => { S.hgShowEma = e.target.checked; renderHgExplorer(); });

    // HG Indicator Tabs & Projection Controls
    document.querySelectorAll('[data-hg-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        S.hgTab = btn.dataset.hgTab;
        document.querySelectorAll('[data-hg-tab]').forEach((b) => { b.classList.toggle('active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
        renderHgIndicatorsTable();
      });
    });
    document.querySelectorAll('[data-hg-metric]').forEach((btn) => {
      btn.addEventListener('click', () => {
        S.hgProjMetric = btn.dataset.hgMetric;
        document.querySelectorAll('[data-hg-metric]').forEach((b) => { b.classList.toggle('active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
        renderHgProjChart();
      });
    });
    document.querySelectorAll('[data-hg-sc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        S.hgProjSc = btn.dataset.hgSc;
        document.querySelectorAll('[data-hg-sc]').forEach((b) => { b.classList.toggle('active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
        renderHgProjCards();
      });
    });
  }

  function init() {
    bindEvents();
    const initial = parseStrategyFromHash() || 'medium';
    if (initial !== 'medium') {
      switchStrategy(initial, false);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
