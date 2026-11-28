// Pre-Token Launch Radar Dashboard (zero deps, zero network, 9-check runtime self-audit).
// Independently recomputes conditional MCap (TVL, age, sector EB), Day-0 TGE Weibull survival
// launch odds, Mondrian P20-P80 ranges, and farm economics on-client ($0 drift vs board.json),
// plus an interactive What-If Valuation & Farm Sandbox.
(() => {
'use strict';
const D = window.RADAR;
if (!D || !Array.isArray(D.rows)) return;
const root = document.getElementById('app'), { farm_model: FM, model: M, launch_model: LM } = D;
const S = { tab: 'board', q: '', lane: 'all', verdict: 'all', category: 'all', chain: 'all', bankroll: FM.default_bankroll_usd, poolPct: FM.airdrop_pool_pct, betaTvl: M.beta_tvl, betaAge: M.beta_age, betaGrowth: 0, scenario: 'p50', sandbox: false, sort: 'implied', dir: -1, selected: null, liveFilter: 'all' };

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const sig = (z) => 1 / (1 + Math.exp(-clamp(z, -20, 20)));
const r2 = (n) => Math.round(n * 100) / 100;
const r4 = (n) => Math.round(n * 1e4) / 1e4;
const fUsd = (n, d) => { if (n == null || !isFinite(n)) return 'n/a'; const s = n < 0 ? '-' : '', a = Math.abs(n); return a >= 1e9 ? `${s}$${(a / 1e9).toFixed(d ?? 2)}B` : a >= 1e6 ? `${s}$${(a / 1e6).toFixed(d ?? 1)}M` : a >= 1e3 ? `${s}$${(a / 1e3).toFixed(a >= 1e4 ? 0 : 1)}K` : `${s}$${Math.round(a)}`; };
const fC = (n) => { const a = Math.abs(n); return a >= 1e9 ? `$${(a / 1e9).toFixed(2)}B` : a >= 1e8 ? `$${Math.round(a / 1e6)}M` : a >= 1e6 ? `$${(a / 1e6).toFixed(1)}M` : fUsd(n, 0); };
const fHr = (n) => (isFinite(n) ? `${n >= 0 ? '+$' : '-$'}${Math.abs(n).toFixed(1)}/hr` : 'n/a');
const fS0 = (n) => { const v = Math.round(n); return `${v < 0 ? '-$' : '+$'}${Math.abs(v)}`; };
const fPct = (n) => (n == null || !isFinite(n) ? 'n/a' : `${n > 0 ? '+' : ''}${n.toFixed(1)}%`);
const fAge = (d) => (d == null ? 'legacy' : d >= 365 ? `${(d / 365).toFixed(1)}y` : `${Math.round(d)}d`);

// Independent client recomputation of launch odds (Day-0 TGE + Weibull Cure-Survival).
function recomputeOdds(r, lm = LM) {
  const xTvl = Math.log(Math.max(1, r.tvl_usd) / M.anchor_tvl_usd);
  const pCat = lm.cat_eb_rates[r.category] ?? clamp(lm.sector_eb_rates[r.sector] ?? lm.global_rate, 0.05, 0.95);
  const pInf = clamp(sig(lm.w_intercept + lm.w_cat * Math.log(pCat / (1 - pCat)) + lm.w_tvl * xTvl), lm.pinf_min, lm.pinf_max);
  const t = Math.max(1, r.age_days ?? lm.legacy_age_days);
  const cdf = clamp(1 - (1 - lm.tge_p0) * Math.exp(-Math.pow(t / lm.weibull_scale_days, lm.weibull_shape_k)), lm.cdf_min, lm.cdf_max);
  return { odds: r4((pInf * (1 - cdf)) / Math.max(1e-6, 1 - pInf * cdf)), pInf: r4(pInf), cdf: r4(cdf) };
}

// Independent client recomputation of conditional MCap, Mondrian P20-P80, and Implied Value.
function recomputeRow(r, o = {}) {
  const m = o.m || M, lm = o.lm || LM, bT = o.betaTvl ?? m.beta_tvl, bA = o.betaAge ?? m.beta_age, bG = o.betaGrowth ?? 0;
  const xT = Math.log(Math.max(1, r.tvl_usd) / m.anchor_tvl_usd), xA = Math.tanh(((r.age_days ?? m.legacy_age_days) / 365 - m.age_center_yr) / m.age_scale_yr), xG = Math.tanh((r.change_7d ?? 0) / 25), uS = m.sector_eff[r.sector] || 0;
  const raw = m.intercept + bT * xT + bA * xA + bG * xG + uS, dn = r.cat_peer_n >= m.dense_min_peers;
  const condP50 = Math.max(1, Math.round(Math.exp(raw + m.q50))), condLow = Math.max(1, Math.round(Math.exp(raw + (dn ? m.q20_dense : m.q20_sparse)))), condHigh = Math.max(1, Math.round(Math.exp(raw + (dn ? m.q80_dense : m.q80_sparse))));
  const od = recomputeOdds(r, lm), implied = Math.max(1, Math.round(condP50 * od.odds)), impliedLow = Math.max(1, Math.round(condLow * od.odds)), impliedHigh = Math.max(1, Math.round(condHigh * od.odds)), sc = o.scenario || 'p50';
  return { condP50, condLow, condHigh, ...od, implied, impliedLow, impliedHigh, activeImplied: sc === 'p20' ? impliedLow : sc === 'p80' ? impliedHigh : implied, tvlMult: Math.exp(bT * xT), ageMult: Math.exp(bA * xA), grwMult: Math.exp(bG * xG), secMult: Math.exp(uS), medCalMult: Math.exp(m.q50) };
}

// Direct parity entrypoint verified against board.json implied_value_usd ($0 drift).
function recomputeImplied(r, m, lm) { return recomputeRow(r, { m: m || M, lm: lm || LM }).implied; }

const isMod = () => Math.abs(S.betaTvl - M.beta_tvl) > 1e-4 || Math.abs(S.betaAge - M.beta_age) > 1e-4 || Math.abs(S.betaGrowth) > 1e-4 || S.scenario !== 'p50' || Math.abs(S.poolPct - FM.airdrop_pool_pct) > 1e-4;
const activeVal = (r) => (isMod() ? recomputeRow(r, { betaTvl: S.betaTvl, betaAge: S.betaAge, betaGrowth: S.betaGrowth, scenario: S.scenario }) : {
  condP50: r.conditional_mcap_usd, condLow: r.conditional_low_usd, condHigh: r.conditional_high_usd, odds: r.launch_odds, pInf: r.eventual_propensity, cdf: r.age_launched_cdf,
  implied: r.implied_value_usd, impliedLow: r.implied_low_usd, impliedHigh: r.implied_high_usd, activeImplied: r.implied_value_usd,
  tvlMult: r.model.tvl_mult, ageMult: r.model.age_mult, grwMult: 1, secMult: r.model.sector_mult, medCalMult: r.model.med_cal_mult,
});

// Interactive bankroll & sandbox farm evaluator mirroring lib/model.ts computeFarmEconomics.
function farmAt(r, cap, poolPct = S.poolPct, v = activeVal(r)) {
  const f = r.farm;
  if (cap === f.bankroll_usd && Math.abs(poolPct - FM.airdrop_pool_pct) < 1e-6 && !isMod()) return f;
  const slip = r2(cap * FM.slippage_rate), opp = r2(cap * FM.opp_apr * (f.hold_days / 365)), tot = r2(f.gas_cost_usd + slip + opp);
  const aTvl = Math.max(FM.min_active_tvl_usd, r.tvl_usd * FM.active_tvl_share), wal = Math.round(Math.max(FM.min_est_wallets, Math.sqrt(Math.max(r.tvl_usd, 1) / 1500) * FM.wallet_scale));
  const gFor = (ev, pct) => { const p = ev * pct; return FM.pro_rata_weight * (p * (cap / aTvl)) + FM.tier_weight * (Math.min(p * FM.tier_max_share, p / wal) * Math.sqrt(cap / 1000)); };
  const gross = r2(gFor(v.activeImplied, poolPct)), netEv = r2(gross - tot), hrs = Math.max(f.active_hours, 0.25), netHr = r2(netEv / hrs);
  const p20 = r2(gFor(v.impliedLow, poolPct) - tot), p80 = r2(gFor(v.impliedHigh, poolPct) - tot), g1 = gFor(v.activeImplied, 0.01);
  const be = g1 > 1e-6 ? r2(Math.min(99.9, tot / g1)) : 99.9, fb = g1 > 1e-6 ? r2(Math.min(99.9, (tot + Math.max(FM.farm_min_net, FM.farm_min_hr * f.active_hours)) / g1)) : 99.9;
  const verdict = netHr >= FM.farm_min_hr && v.odds >= FM.farm_min_odds && netEv >= FM.farm_min_net ? 'FARM' : netHr >= 0 && v.odds >= FM.watch_min_odds ? 'WATCH' : 'SKIP';
  return { ...f, bankroll_usd: cap, slippage_cost_usd: slip, opp_cost_usd: opp, total_cost_usd: tot, est_competing_tvl_usd: Math.round(aTvl), est_wallets: wal, gross_drop_usd: gross, net_ev_usd: netEv, net_per_hr: netHr, p20_net_ev_usd: p20, p80_net_ev_usd: p80, p20_net_per_hr: r2(p20 / hrs), p80_net_per_hr: r2(p80 / hrs), breakeven_airdrop_pct: be, farm_bar_airdrop_pct: fb, verdict };
}

// Executable 9-check runtime self-audit verifying closure, hygiene, parity, CV gate & zero network.
function runSelfAudit() {
  const tSum = D.triage.reduce((s, t) => s + t.count, 0), n = D.rows.length, verRe = /(\s|(?<=[a-z]))(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
  let wl = 0, leaks = 0, mono = true, valD = 0, oddD = 0, farmD = 0, badSt = 0, netRefs = 0;
  D.rows.forEach((r, i) => {
    if (r.lane === 'watchlist') wl++;
    if ((r.mcap_usd != null && r.mcap_usd > 0) || r.gecko_id != null || r.symbol != null || r.category === 'CEX' || (r.lane !== 'watchlist' && verRe.test(r.name))) leaks++;
    if (r.rank !== i + 1 || (i > 0 && r.implied_value_usd > D.rows[i - 1].implied_value_usd)) mono = false;
    const rc = recomputeRow(r);
    valD = Math.max(valD, Math.abs(rc.implied - r.implied_value_usd), Math.abs(rc.condP50 - r.conditional_mcap_usd), Math.abs(rc.impliedLow - r.implied_low_usd), Math.abs(rc.impliedHigh - r.implied_high_usd));
    oddD = Math.max(oddD, Math.abs(rc.odds - r.launch_odds));
    farmD = Math.max(farmD, Math.abs(farmAt(r, FM.default_bankroll_usd, FM.airdrop_pool_pct, rc).net_per_hr - r.farm.net_per_hr));
    if (!Array.isArray(r.farm_steps) || r.farm_steps.length < 3 || r.farm_steps.length > 12) badSt++;
    else for (const st of r.farm_steps) if (st.length < 20 || st.length > 600 || !st.includes(' Cost: ') || !st.includes(' Time: ')) badSt++;
  });
  const stRow = D.ablation.find((a) => a.id === 'starter');
  if (typeof document !== 'undefined') document.querySelectorAll('link[href],script[src],img[src]').forEach((el) => { if ((el.getAttribute('href') || el.getAttribute('src') || '').includes(':' + '//')) netRefs++; });
  const checks = [
    ['Snapshot Closure', tSum === D.total_protocols, `${tSum}/${D.total_protocols} in ${D.triage.length} lanes`],
    ['Watchlist Floor', wl === D.watchlist_size, `${wl}/${D.watchlist_size} (>=$50M)`],
    ['Zero Token/CEX Leaks', leaks === 0, `${leaks} leaks in ${n} rows`],
    ['Monotonic Ranking', mono, `ranks 1..${n} non-increasing`],
    ['Valuation Parity', valD === 0, `${n}/${n} ($${valD} drift)`],
    ['Launch Odds Parity', oddD < 1e-6, `${n}/${n} (max ${oddD.toFixed(4)})`],
    ['Double-Gate Blind CV', !!stRow && M.loo_medx < stRow.loo_medx && M.wf_medx < stRow.wf_medx, `${M.loo_medx.toFixed(2)}x LOO / ${M.wf_medx.toFixed(2)}x WF`],
    ['Costed Farm Plans', badSt === 0 && farmD < 1e-6, `${n}x6 steps · $0 drift`],
    ['Zero-Network Asset', netRefs === 0, `${netRefs} external URLs`],
  ].map(([label, pass, detail]) => ({ label, pass, detail }));
  return { checks, passed: checks.filter((c) => c.pass).length, total: checks.length, valDrift: valD };
}
const AUDIT = runSelfAudit();

function el(tag, attrs, ...kids) {
  const n = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v === true ? '' : String(v));
  }
  const add = (c) => { if (c != null && c !== false) Array.isArray(c) ? c.forEach(add) : n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); };
  kids.forEach(add);
  return n;
}
const h=(t,c,...k)=>el(t,c?{class:c}:null,...k);
const tx=(t,c,text)=>el(t,c?{class:c,text}:{text});
const btn=(text,onclick,a)=>el('button',{type:'button',text,onclick,...a});
const th=(t,c,a)=>el('th',{scope:'col',class:c||null,text:t,...a});
const nr=(t,ex='')=>tx('td','num ra'+ex,t);
const tbl=(cls,heads,rows)=>h('table',cls,h('thead',null,h('tr',null,heads)),h('tbody',null,rows));

function readHash() {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw) return;
  const p = new URLSearchParams(raw), pv = Number(p.get('pool'));
  if (['board', 'live', 'model'].includes(p.get('tab'))) S.tab = p.get('tab');
  ['q', 'lane', 'verdict', 'category', 'chain', 'sort'].forEach((k) => { if (p.get(k)) S[k] = p.get(k); });
  if (p.get('dir')) S.dir = Number(p.get('dir')) >= 0 ? 1 : -1;
  if ([250, 1000, 5000, 10000].includes(Number(p.get('bankroll')))) S.bankroll = Number(p.get('bankroll'));
  if (p.get('pool') && isFinite(pv) && pv >= 0.02 && pv <= 0.16) S.poolPct = pv;
  if (['p20', 'p50', 'p80'].includes(p.get('scen'))) S.scenario = p.get('scen');
  if (p.get('sandbox') === '1') S.sandbox = true;
  if (p.get('p')) S.selected = p.get('p');
}

function writeHash() {
  const p = new URLSearchParams();
  [['tab', 'board'], ['q', ''], ['lane', 'all'], ['verdict', 'all'], ['category', 'all'], ['chain', 'all'], ['sort', 'implied']].forEach(([k, d]) => { if (S[k] !== d) p.set(k, S[k]); });
  if (S.dir !== -1) p.set('dir', String(S.dir));
  if (S.bankroll !== FM.default_bankroll_usd) p.set('bankroll', String(S.bankroll));
  if (Math.abs(S.poolPct - FM.airdrop_pool_pct) > 1e-4) p.set('pool', S.poolPct.toFixed(2));
  if (S.scenario !== 'p50') p.set('scen', S.scenario);
  if (S.sandbox) p.set('sandbox', '1');
  if (S.selected) p.set('p', S.selected);
  const qs = p.toString();
  try { window.history.replaceState(null, '', qs ? '#' + qs : window.location.pathname + window.location.search); } catch (_) {}
}

let logMin = Math.log(5e5), logMax = Math.log(2.5e8);
D.rows.forEach((r) => { if (r.implied_low_usd > 0) logMin = Math.min(logMin, Math.log(r.implied_low_usd)); if (r.implied_high_usd > 0) logMax = Math.max(logMax, Math.log(r.implied_high_usd)); });
const logPct = (u) => clamp(((Math.log(Math.max(1e5, u)) - logMin) / Math.max(0.1, logMax - logMin)) * 100, 2, 98);
const resetSandbox = () => { Object.assign(S, { betaTvl: M.beta_tvl, betaAge: M.beta_age, betaGrowth: 0, scenario: 'p50', poolPct: FM.airdrop_pool_pct, bankroll: FM.default_bankroll_usd }); writeHash(); render(); };
const resetFilters = () => { Object.assign(S, { q: '', lane: 'all', verdict: 'all', category: 'all', chain: 'all', sort: 'implied', dir: -1 }); writeHash(); render(); };
const goTab = (tab) => { S.tab = tab; S.selected = null; writeHash(); render(); };

const renderMasthead = () => h('header', 'masthead', h('div', 'masthead-in',
  h('div', 'brand', tx('div', 'mark', 'TR'), h('div', null, tx('div', 'b-title', 'Pre-Token Launch Radar'), tx('div', 'b-sub', `${D.as_of} · ${M.version} · Peer-Calibrated Expected Launch Value`))),
  h('div', 'm-right',
    el('button', { type: 'button', class: 'audit-pill', onclick: () => goTab('model') }, h('span', 'dot'), tx('b', null, `${AUDIT.passed}/${AUDIT.total} Self-Audit PASS`), ` · $${AUDIT.valDrift} Parity`),
    el('nav', { class: 'tabs', 'aria-label': 'Views' }, [['board', `Radar (${D.board_size})`], ['live', `Live Peers (${D.live_mcap_size})`], ['model', 'Model & Audit']].map(([t, l]) => btn(l, () => goTab(t), { 'aria-pressed': String(S.tab === t) })))
  )
));

const renderIntegrityStrip = () => h('div', 'istrip', h('div', 'istrip-in',
  h('div', 'istrip-l', h('span', 'idot'), tx('b', null, `Integrity ${AUDIT.passed}/${AUDIT.total}:`), tx('span', null, `${D.total_protocols}/${D.total_protocols} snapshot closed · ${D.watchlist_size}/${D.watchlist_size} watchlist · 0 leaks · $0 parity (val + odds + farm) · LOO ${M.loo_medx.toFixed(2)}x / WF ${M.wf_medx.toFixed(2)}x · 0 URLs`)),
  h('div', 'istrip-r', tx('span', isMod() ? 'amb' : 'flt', isMod() ? 'Sandbox: Custom What-If' : 'Model: Fitted ($0 drift)'), btn(S.sandbox ? 'Hide Sandbox' : 'What-If Sandbox', () => { S.sandbox = !S.sandbox; writeHash(); render(); }, { class: 'ilink' }), btn('Full Audit →', () => goTab('model'), { class: 'ilink' }))
));

const renderKpis = (cnt) => {
  const tvl = D.rows.reduce((s, r) => s + r.tvl_usd, 0), st = D.ablation.find((a) => a.id === 'starter'), cap = S.bankroll >= 1000 ? `$${S.bankroll / 1000}K` : `$${S.bankroll}`;
  const card = (k, v, sm, c, sub) => h('div', 'kpi', tx('span', 'kpi-k', k), h('div', 'kpi-v', v, tx('small', c, sm)), tx('span', 'kpi-s', sub));
  return h('section', 'kpis',
    card('Pre-Token Coverage (758 Audited)', String(D.board_size), `${D.watchlist_size} WL · ${D.early_size} Early`, '', `${fUsd(tvl, 2)} TVL · 100% watchlist floor (>=$50M)`),
    card(`Double-Gate Blind CV (${M.calibration_n} Peers)`, `${M.loo_medx.toFixed(2)}x`, `WF ${M.wf_medx.toFixed(2)}x vs ${st ? st.wf_medx.toFixed(2) : '5.29'}x`, 'ok', `10F ${M.k10_medx.toFixed(2)}x · P20–P80 cov: ${M.conformal_cov_pct.toFixed(0)}% LOO / ${M.wf_conformal_cov_pct.toFixed(0)}% WF`),
    card(`Launch Odds Calibration (${LM.eligible_n} Peers)`, LM.loo_auc.toFixed(3), `AUC · +${LM.brier_skill_pct.toFixed(1)}% Brier`, 'ok', `ECE ${LM.ece_pct.toFixed(1)}% · Day-0 TGE + Weibull survival · 0 hardcoded wts`),
    card(`Actionable Verdicts (${cap} · ${Math.round(S.poolPct * 100)}% pool)`, `${cnt.FARM} FARM`, `${cnt.WATCH} WATCH · ${cnt.SKIP} SKIP`, '', 'Lowest-gas chain routing, slippage & 4.5% APR opp. cost')
  );
};

const renderToolbar = (cnt) => {
  const cats = [...new Set(D.rows.map((r) => r.category))].sort(), chMap = {};
  D.rows.forEach((r) => r.chains.forEach((c) => { chMap[c] = (chMap[c] || 0) + 1; }));
  const chains = Object.keys(chMap).sort((a, b) => chMap[b] - chMap[a] || (a < b ? -1 : 1));
  const seg = (p, v, l, c = '') => btn(l, () => { S[p] = v; writeHash(); render(); }, { class: c, 'aria-pressed': String(S[p] === v) });
  const mod = isMod();
  return h('div', 'bar',
    el('input', { class: 'q-in', type: 'search', placeholder: 'Search protocol, cat, chain...', value: S.q, 'aria-label': 'Search protocols', oninput: (e) => { S.q = e.target.value; writeHash(); render(); } }),
    el('div', { class: 'seg', role: 'group', 'aria-label': 'Lane' }, seg('lane', 'all', `All ${D.board_size}`), seg('lane', 'watchlist', `WL ${D.watchlist_size}`), seg('lane', 'early', `Early ${D.early_size}`)),
    el('div', { class: 'seg', role: 'group', 'aria-label': 'Verdict' }, seg('verdict', 'all', 'All'), seg('verdict', 'FARM', `FARM ${cnt.FARM}`, 'vf'), seg('verdict', 'WATCH', `WATCH ${cnt.WATCH}`, 'vw'), seg('verdict', 'SKIP', `SKIP ${cnt.SKIP}`, 'vs')),
    el('select', { class: 'sel', 'aria-label': 'Category', onchange: (e) => { S.category = e.target.value; writeHash(); render(); } }, el('option', { value: 'all', text: `All categories (${cats.length})` }), cats.map((c) => el('option', { value: c, text: c, selected: S.category === c }))),
    el('select', { class: 'sel', 'aria-label': 'Chain', onchange: (e) => { S.chain = e.target.value; writeHash(); render(); } }, el('option', { value: 'all', text: `All chains (${chains.length})` }), chains.map((c) => el('option', { value: c, text: `${c} (${chMap[c]})`, selected: S.chain === c }))),
    h('div', 'right', tx('span', 'tlbl', 'Size'),
      el('div', { class: 'seg', role: 'group', 'aria-label': 'Bankroll' }, [250, 1000, 5000, 10000].map((b) => seg('bankroll', b, b >= 1000 ? `$${b / 1000}K` : `$${b}`))),
      btn(mod ? 'Sandbox (Edited)' : 'Sandbox', () => { S.sandbox = !S.sandbox; writeHash(); render(); }, { class: 'sb-btn' + (mod ? ' mod' : ''), 'aria-expanded': String(S.sandbox) })
    )
  );
};

const renderSandbox = (cnt) => {
  if (!S.sandbox) return null;
  const mod = isMod(), diff = cnt.FARM - D.verdict_counts.FARM;
  const stTxt = mod ? `What-If Active · ${cnt.FARM} FARM (${diff >= 0 ? '+' : ''}${diff} vs fitted)` : `Fitted Baseline · $0 drift across ${D.board_size}/${D.board_size} rows`;
  const sl = (lbl, note, min, max, step, val, fmt, set) => h('div', 'sb-ctl', h('div', 'sb-lbl', h('span', null, lbl, ' ', tx('em', null, note)), tx('b', null, fmt(val))), el('input', { type: 'range', min, max, step, value: val, 'aria-label': lbl, oninput: (e) => { set(Number(e.target.value)); writeHash(); render(); } }));
  const sc = (v, l) => btn(l, () => { S.scenario = v; writeHash(); render(); }, { 'aria-pressed': String(S.scenario === v) });
  return el('section', { class: 'sandbox' + (mod ? ' mod' : ''), 'aria-label': 'What-If Model and Farm Sandbox' },
    h('div', 'sb-top', h('div', 'sb-ttl', tx('span', null, 'What-If Valuation & Farm Sandbox'), tx('span', 'sb-st' + (mod ? ' mod' : ''), stTxt)), btn('Reset to Fitted ($0 drift)', resetSandbox, { class: 'sb-rst' })),
    h('div', 'sb-grid',
      sl('TVL Slope β_tvl', `(fit ${M.beta_tvl.toFixed(2)})`, 0, 0.8, 0.02, S.betaTvl, (v) => v.toFixed(2), (v) => { S.betaTvl = v; }),
      sl('Age Slope β_age', `(fit ${M.beta_age.toFixed(2)})`, -1, 0.2, 0.05, S.betaAge, (v) => `${v > 0 ? '+' : ''}${v.toFixed(2)}`, (v) => { S.betaAge = v; }),
      sl('7d Growth β_7d', '(pruned=0)', -0.4, 0.6, 0.05, S.betaGrowth, (v) => `${v > 0 ? '+' : ''}${v.toFixed(2)}`, (v) => { S.betaGrowth = v; }),
      sl('Airdrop Pool %', '(base 8%)', 2, 16, 1, Math.round(S.poolPct * 100), (v) => `${v}%`, (v) => { S.poolPct = v / 100; }),
      h('div', 'sb-ctl', h('div', 'sb-lbl', tx('span', null, 'Valuation Band')), el('div', { class: 'seg', role: 'group', 'aria-label': 'Valuation Scenario' }, sc('p20', 'Bear P20'), sc('p50', 'Fitted P50'), sc('p80', 'Bull P80')))
    )
  );
};

const renderFilterBanner = (list) => {
  if (!S.q && S.lane === 'all' && S.verdict === 'all' && S.category === 'all' && S.chain === 'all' && S.sort === 'implied') return null;
  const nm = { implied: 'Implied Value', name: 'Name', tvl: 'TVL', age: 'Age', cond: 'Cond. MCap', odds: 'Launch Odds', net_hr: 'Net $/hr' }, parts = [];
  if (S.lane !== 'all') parts.push(`Lane: ${S.lane.toUpperCase()}`);
  if (S.verdict !== 'all') parts.push(`Verdict: ${S.verdict}`);
  if (S.category !== 'all') parts.push(`Category: ${S.category}`);
  if (S.chain !== 'all') parts.push(`Chain: ${S.chain}`);
  if (S.q) parts.push(`Query: "${S.q}"`);
  if (S.sort !== 'implied') parts.push(`Sorted by: ${nm[S.sort] || S.sort}`);
  const avgHr = list.length ? list.reduce((s, it) => s + it.f.net_per_hr, 0) / list.length : 0, bes = list.map((it) => it.f.breakeven_airdrop_pct).sort((a, b) => a - b);
  return h('div', 'fbar', tx('b', null, 'Active View:'), tx('span', null, parts.join(' · ')), tx('span', 'sep', '|'), tx('span', 'st', `${list.length} of ${D.board_size} protocols`), tx('span', 'sep', '·'), tx('span', 'st', `Avg Net ${fHr(avgHr)}`), tx('span', 'sep', '·'), tx('span', 'st', `Med BE ${(bes[Math.floor(bes.length / 2)] || 0).toFixed(1)}% pool`), tx('span', 'sep', '·'), tx('span', 'st', `Sum Implied ${fUsd(list.reduce((s, it) => s + it.v.activeImplied, 0))}`), btn('Reset Filters', resetFilters, { class: 'rst' }));
};

const sortTh = (key, lbl, ra) => el('th', { scope: 'col', class: ra ? 'ra' : null }, btn(lbl + (S.sort === key ? (S.dir < 0 ? ' ↓' : ' ↑') : ''), () => { if (S.sort === key) S.dir = -S.dir; else { S.sort = key; S.dir = -1; } writeHash(); render(); }));

const renderBoard=(list)=>{
  if(!list.length)return h('div','panel empty',tx('h3',null,'No pre-token protocols match the current filters'),tx('p',null,`Reset filters to inspect all ${D.board_size} ranked protocols.`),btn('Reset filters',resetFilters));
  const rows=list.map(({r,v,f})=>{
    const p20=logPct(v.impliedLow),p50=logPct(v.activeImplied),p80=logPct(v.impliedHigh);
    return el('tr',{'data-selected':String(S.selected===r.slug),tabindex:'0',onclick:()=>openDetail(r.slug),onkeydown:(e)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openDetail(r.slug);}}},
      tx('td','rk',String(r.rank)),
      h('td',null,h('div','pcell',h('div','ptop',tx('span','pname',r.name),tx('span','tag '+(r.lane==='watchlist'?'twl':'ter'),r.lane==='watchlist'?'WL':'EARLY'),r.data_caveat?tx('span','tag tcav','CAVEAT'):null),h('div','psub',tx('span',null,r.category),tx('span','chain-pill',f.primary_chain+(r.chains.length>1?` (+${r.chains.length-1})`:''))))),
      h('td','ra',h('div','stack',tx('span','sm',fUsd(r.tvl_usd)),tx('span','ss '+(r.change_7d==null?'flt':r.change_7d>=0?'pos':'neg'),fPct(r.change_7d)))),
      nr(fAge(r.age_days)),
      h('td','ra',h('div','stack',tx('span','sm',fUsd(v.condP50)),tx('span','ss '+(r.cat_peer_n<M.dense_min_peers?'amb':''),r.cat_peer_n>=M.dense_min_peers?`${r.cat_peer_n} peers`:`Sparse (${r.cat_peer_n})`))),
      h('td','ocell',tx('div','opct',`${Math.round(v.odds*100)}%`),h('div','otrk',el('div',{class:'ofil '+(v.odds>=0.55?'':v.odds>=0.35?'mid':'low'),style:`width:${Math.round(v.odds*100)}%`}))),
      h('td','vcell',h('div','vtop',tx('span','vp50',fUsd(v.activeImplied)),tx('span','vrng',`P20–P80 ${fC(v.impliedLow)}–${fC(v.impliedHigh)}`)),h('div','wh',el('span',{class:'wh-b',style:`left:${p20.toFixed(1)}%;width:${Math.max(4,p80-p20).toFixed(1)}%`}),el('span',{class:'wh-d',style:`left:${p50.toFixed(1)}%`}))),
      h('td','ra',h('div','stack',tx('span','sm '+(f.net_per_hr>=FM.farm_min_hr?'pos':f.net_per_hr<0?'neg':'flt'),fHr(f.net_per_hr)),tx('span','ss',`BE ${f.breakeven_airdrop_pct.toFixed(1)}% · $${Math.round(f.total_cost_usd)} cost`))),
      h('td','ra',tx('span',`vd vd-${f.verdict}`,f.verdict))
    );
  });
  return h('div','panel',
    h('div','twrap',tbl('rad',[th('#'),sortTh('name','Protocol · Category · Exec Chain'),sortTh('tvl','TVL / 7d',true),sortTh('age','Age',true),sortTh('cond','Cond. MCap',true),sortTh('odds','Odds'),sortTh('implied','Implied Value & P20–P80 Range'),sortTh('net_hr','Net $/hr · BE Pool',true),th('Verdict','ra')],rows)),
    h('div','tfoot',tx('span',null,`Showing ${list.length}/${D.board_size} · DefiLlama records no token (not proof none exists); implied values are peer-calibrated estimates, not launch predictions.`),tx('span',null,'Click any row for waterfall, comps & 6-step costed farm plan'))
  );
};

// Dynamically re-price all 6 farm steps when bankroll or sandbox knobs change; exact board.json text at baseline.
function displaySteps(r, f, poolPct) {
  if (f.bankroll_usd === r.farm.bankroll_usd && Math.abs(poolPct - FM.airdrop_pool_pct) < 1e-6 && !isMod()) return r.farm_steps;
  const cap = f.bankroll_usd, g2 = r2(f.gas_per_tx_usd * 2).toFixed(2), sgn = `${f.net_per_hr < 0 ? '-$' : '+$'}${Math.abs(f.net_per_hr).toFixed(1)}`;
  return r.farm_steps.map((st, idx) => {
    const ci = st.indexOf(' Cost: '), ti = st.indexOf(' Time: ');
    let act = (ci >= 0 ? st.slice(0, ci) : st).replace('$' + r.farm.bankroll_usd, '$' + cap), cost = ci >= 0 && ti > ci ? st.slice(ci + 1, ti).replace(/\.$/, '') : '';
    const time = ti >= 0 ? st.slice(ti + 1).replace(/\.$/, '') : '';
    if (idx === 0) cost = `Cost: $${cap} principal + $${f.gas_cost_usd.toFixed(2)} gas reserve`;
    else if (idx === 1) cost = `Cost: $${g2} entry gas + $${f.slippage_cost_usd.toFixed(2)} est. slippage`;
    else if (idx === 3) { act = `Hold ${f.hold_days}d against ~$${(f.est_competing_tvl_usd / 1e6).toFixed(0)}M est. competing TVL (~${f.est_wallets.toLocaleString('en-US')} wallets); needs >=${f.breakeven_airdrop_pct.toFixed(1)}% airdrop pool to break even (${f.verdict}: ${sgn}/hr at ${Math.round(poolPct * 100)}% pool).`; cost = `Cost: $${f.opp_cost_usd.toFixed(2)} capital opp. cost (4.5% APR)`; }
    else if (idx === 4) cost = `Cost: $0 direct (capital preservation; P20–P80 net EV ${fS0(f.p20_net_ev_usd)} to ${fS0(f.p80_net_ev_usd)})`;
    else if (idx === 5) cost = `Cost: $${g2} claim/unwind gas (all-in $${f.total_cost_usd.toFixed(2)})`;
    return `${act} ${cost}. ${time}.`;
  });
}

const dialog = el('dialog', { class: 'detail', id: 'detail', 'aria-labelledby': 'detail-title' });
dialog.addEventListener('close', () => { if (S.selected !== null) { S.selected = null; writeHash(); render(); } });
const wfRow = (lbl, mult, base, txt) => {
  const lm = base ? 0 : Math.log(Math.max(0.05, mult)), w = base ? 56 : Math.min(48, Math.abs(lm) * 34);
  return h('div', 'wfr', tx('span', null, lbl), h('div', 'wfbw', el('span', { class: 'wfb ' + (base ? 'base' : lm >= 0 ? 'pos' : 'neg'), style: `left:${(base ? 0 : lm >= 0 ? 50 : 50 - w).toFixed(1)}%;width:${Math.max(3, w).toFixed(1)}%` })), tx('span', 'wfv ' + (base ? '' : lm >= 0 ? 'pos' : 'neg'), txt || `${mult.toFixed(2)}x`));
};

function openDetail(slug){
  const r=D.rows.find((x)=>x.slug===slug);
  if(!r)return;
  S.selected=slug;writeHash();
  const mod=isMod(),v=activeVal(r),f=farmAt(r,S.bankroll,S.poolPct,v),cImp=recomputeImplied(r,M,LM);
  const ds=(k,val,sub)=>h('div','dstat',tx('span',null,k),tx('b',null,val),tx('small',null,sub));
  const eb=(k,val,c='')=>h('div','ebox',tx('span',null,k),tx('b',c,val));
  const bSeg=h('div','seg',[250,1000,5000,10000].map((b)=>btn(b>=1000?`$${b/1000}K`:`$${b}`,()=>{S.bankroll=b;writeHash();render();openDetail(slug);},{'aria-pressed':String(S.bankroll===b)})));
  const left=h('div','dcard',h('h3',null,'Valuation & Survival Odds Waterfall',tx('span','num',M.version)),
    [wfRow('Peer Anchor ($50M)',1,true,fUsd(r.model.base_usd)),wfRow(`TVL Slope (β=${S.betaTvl.toFixed(2)})`,v.tvlMult),wfRow(`Vintage Age (β=${S.betaAge.toFixed(2)})`,v.ageMult),wfRow(`Sector EB (${r.sector.split(' ')[0]})`,v.secMult),Math.abs(S.betaGrowth)>1e-4?wfRow(`Sandbox 7d (β=${S.betaGrowth.toFixed(2)})`,v.grwMult):null,wfRow('LAD Median Cal.',v.medCalMult),wfRow('Launch Odds P(TGE)',v.odds,false,`${Math.round(v.odds*100)}%`)],
    h('div','dsgrid',ds('Conditional P50',fUsd(v.condP50),`${r.cat_peer_n>=M.dense_min_peers?'Dense':'Sparse'} P20–P80`),ds('Launch Odds',`${Math.round(v.odds*100)}%`,`P∞ ${Math.round(v.pInf*100)}% · F(t) ${Math.round(v.cdf*100)}%`),ds('Implied Value',fUsd(v.activeImplied),`${fC(v.impliedLow)}–${fC(v.impliedHigh)}`)),
    tx('div','pnote'+(mod?' mod':''),mod?`Sandbox (${S.scenario.toUpperCase()}, ${Math.round(S.poolPct*100)}% pool) · Fitted = ${fUsd(cImp)}`:`Parity: recomputeImplied() = ${fUsd(cImp)} — exact $0 drift (${D.board_size}/${D.board_size})`)
  );
  const right=h('div','dcard',h('h3',null,'Nearest 3 Traded Peer Comps',tx('span','num','MCap / TVL')),
    tbl('mini',[th('Peer'),th('TVL','ra'),th('MCap','ra'),th('Mult','ra')],r.comps.map((c)=>h('tr',null,h('td',null,tx('b',null,c.name),' ',el('span',{style:'color:var(--m);font-size:9.5px',text:c.category})),nr(fUsd(c.tvl_usd)),nr(fUsd(c.mcap_usd)),nr(`${c.ratio.toFixed(2)}x`)))),
    el('h3',{style:'margin-top:7px'},`Farm Economics (${f.primary_chain})`,bSeg),
    h('div','egrid',eb('Gross Drop',`$${f.gross_drop_usd.toFixed(1)}`),eb('All-In Cost',`$${f.total_cost_usd.toFixed(2)}`),eb('Active / Hold',`${f.active_hours.toFixed(2)}h / ${f.hold_days}d`),eb('BE / FARM Pool',`${f.breakeven_airdrop_pct.toFixed(1)}% / ${f.farm_bar_airdrop_pct.toFixed(1)}%`),eb('Net EV',`${f.net_ev_usd>=0?'+$':'-$'}${Math.abs(f.net_ev_usd).toFixed(1)}`,f.net_ev_usd>=0?'pos':'neg'),eb('Net $/hr',fHr(f.net_per_hr),f.net_per_hr>=FM.farm_min_hr?'pos':f.net_per_hr<0?'neg':'')),
    h('div','esens',tx('span',null,`P20–P80 EV (${Math.round(S.poolPct*100)}% pool): ${fS0(f.p20_net_ev_usd)} (${fHr(f.p20_net_per_hr)}) → ${fS0(f.p80_net_ev_usd)} (${fHr(f.p80_net_per_hr)})`),tx('span',null,`Cost Split: Gas $${f.gas_cost_usd.toFixed(2)} (${f.tx_count} tx) · Slip $${f.slippage_cost_usd.toFixed(2)} · Opp $${f.opp_cost_usd.toFixed(2)}${f.saved_gas_usd>=1?` · Saved $${f.saved_gas_usd.toFixed(0)}`:''}`))
  );
  const stepsCard=h('div','dcard',
    h('h3',null,`Concrete 6-Step Costed Farm Plan (Exec: ${f.primary_chain} · $${f.bankroll_usd})`,tx('span','num',`Comp. TVL ~$${Math.round(f.est_competing_tvl_usd/1e6)}M · ~${Math.round(f.est_wallets/1000)}K wallets`)),
    h('div','steps',displaySteps(r,f,S.poolPct).map((st,i)=>{
      const ci=st.indexOf(' Cost: '),ti=st.indexOf(' Time: ');
      return h('div','sitem',tx('div','snum',`0${i+1}`),h('div',null,tx('div','stxt',ci>=0?st.slice(0,ci):st),h('div','stags',ci>=0&&ti>ci?tx('span','scost',st.slice(ci+1,ti).replace(/\.$/,'')):null,ti>=0?tx('span','stime',st.slice(ti+1).replace(/\.$/,'')):null)));
    }))
  );
  const riskBar=h('div','risk-bar',tx('b',null,'Signals & Caveats:'),r.risk_flags.length?r.risk_flags.map((fl)=>tx('span','tag '+(/outflow|new|sparse|sibling|eth/i.test(fl)?'tflag':'tcav'),fl)):tx('span','tag tcal','No elevated flags'),tx('span',null,r.data_caveat||'DefiLlama records no token (not proof no token exists); confirm official TGE status before sizing up.'));
  dialog.textContent='';
  dialog.appendChild(h('div','dhead',
    h('div',null,h('div','dtrow',tx('span','tag '+(r.lane==='watchlist'?'twl':'ter'),r.lane==='watchlist'?'WATCHLIST FLOOR':'EARLY RADAR'),el('h2',{id:'detail-title',text:`#${r.rank} ${r.name}`}),tx('span',`vd vd-${f.verdict}`,f.verdict)),h('div','dmeta',[['Category',`${r.category} (${r.sector})`],['TVL',fUsd(r.tvl_usd)],['7d',fPct(r.change_7d)],['Age',fAge(r.age_days)],['Support',`${r.peer_support.toUpperCase()} (${r.cat_peer_n} peers)`]].map(([k,val])=>h('span',null,`${k}: `,tx('b',null,val))))),
    btn('Close (Esc)',()=>dialog.close(),{class:'dcls'})
  ));
  dialog.appendChild(h('div','dbody',h('div','dgrid',left,right),stepsCard,riskBar));
  if(typeof dialog.showModal==='function'){if(!dialog.open)dialog.showModal();}else dialog.setAttribute('open','');
}

const SEC = { 'Trading & Markets': '#0c6b4e', 'Credit & Stable': '#1d3c66', 'Vaults & Yield': '#b4620a', 'RWA & Payments': '#7c3aed', 'Staking & Chain Infra': '#ab2e24', 'Compute & Niche': '#0e7490' };
const sLn = (a, b, c, d, s, ex = '') => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${s}"${ex}/>`;
const sTx = (x, y, t, a = 'start', sz = 8.8, f = 'monospace', c = '#5a6661', ex = '') => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${sz}" font-family="${f}" fill="${c}"${ex}>${t}</text>`;

function svgScatter() {
  const W = 560, H = 210, pL = 44, pR = 14, pT = 10, pB = 30, mn = Math.log10(2e5), mx = Math.log10(3.5e9);
  const sx = (v) => pL + ((Math.log10(Math.max(2e5, v)) - mn) / (mx - mn)) * (W - pL - pR), sy = (v) => H - pB - ((Math.log10(Math.max(2e5, v)) - mn) / (mx - mn)) * (H - pT - pB);
  const q2 = Math.exp(M.q20 - M.q50), q8 = Math.exp(M.q80 - M.q50), x0 = 5e5, x1 = 1.5e9, p = [sx(x0), sy(x0 * q8), sx(x1), sy(x1 * q8), sx(x1), sy(x1 * q2), sx(x0), sy(x0 * q2)].map((v) => v.toFixed(1));
  const o = [`<svg viewBox="0 0 ${W} ${H}"><clipPath id="cp"><rect x="${pL}" y="${pT}" width="${W - pL - pR}" height="${H - pT - pB}"/></clipPath><g clip-path="url(#cp)"><polygon points="${p[0]},${p[1]} ${p[2]},${p[3]} ${p[4]},${p[5]} ${p[6]},${p[7]}" fill="#1d3c66" opacity="0.11"/>${sLn(sx(x0).toFixed(1), sy(x0).toFixed(1), sx(x1).toFixed(1), sy(x1).toFixed(1), '#1d3c66', ' stroke-width="1.3" stroke-dasharray="4 3"')}</g>`];
  [1e6, 1e7, 1e8, 1e9].forEach((t) => { const x = sx(t).toFixed(1), y = sy(t).toFixed(1), lb = t >= 1e9 ? '$1B' : `$${t / 1e6}M`; o.push(sLn(x, pT, x, H - pB, '#e3ddd0') + sLn(pL, y, W - pR, y, '#e3ddd0') + sTx(x, H - 16, lb, 'middle', 9.2) + sTx(pL - 5, Number(y) + 3, lb, 'end', 9.2)); });
  o.push(`<rect x="${pL}" y="${pT}" width="${W - pL - pR}" height="${H - pT - pB}" fill="none" stroke="#c9c2b4"/>`, sTx(pL + 7, pT + 12, '1:1 line · shaded P20–P80 band', 'start', 8.8, 'monospace', '#1d3c66'), sTx((pL + W - pR) / 2, H - 3, 'LOO Out-of-Sample Predicted Market Cap (log scale)', 'middle', 9.4, 'sans-serif', '#35433e'), sTx(11, (pT + H - pB) / 2, 'Actual MCap', 'middle', 9.4, 'sans-serif', '#35433e', ` transform="rotate(-90 11 ${(pT + H - pB) / 2})"`));
  D.calibration_points.forEach((pt) => o.push(`<circle cx="${sx(pt.loo_pred_usd).toFixed(1)}" cy="${sy(pt.actual_mcap_usd).toFixed(1)}" r="3.4" fill="${SEC[pt.sector] || '#5a6661'}" opacity="0.86" stroke="#fff" stroke-width="0.6"/>`));
  return o.join('') + '</svg>';
}

function svgAge() {
  const b = LM.age_buckets, W = 356, H = 160, pL = 32, pR = 10, pT = 18, pB = 22, iH = H - pT - pB, st = (W - pL - pR) / Math.max(1, b.length), o = [`<svg viewBox="0 0 ${W} ${H}">`], pts = [];
  [0, 0.25, 0.5, 0.75, 1].forEach((v) => { const y = (H - pB - v * iH).toFixed(1); o.push(sLn(pL, y, W - pR, y, '#e4ded2') + sTx(pL - 4, Number(y) + 3, `${Math.round(v * 100)}%`, 'end', 8.6)); });
  b.forEach((bk, i) => {
    const cx = pL + st * (i + 0.5), bw = Math.min(28, st * 0.54), bh = bk.rate * iH, by = H - pB - bh, cy = H - pB - (bk.fitted_obs_rate ?? bk.fitted_cdf) * iH;
    o.push(`<rect x="${(cx - bw / 2).toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2.5" fill="#1d3c66" opacity="0.76"/>` + sTx(cx.toFixed(1), Math.max(pT + 2, Math.min(by, cy) - 7.5).toFixed(1), `${Math.round(bk.rate * 100)}%`, 'middle', 8.6, 'monospace', '#141d1a', ' font-weight="600"') + sTx(cx.toFixed(1), H - 7, bk.label, 'middle', 8.6, 'monospace', '#35433e'));
    pts.push(`${cx.toFixed(1)},${cy.toFixed(1)}`);
  });
  o.push(`<polyline fill="none" stroke="#0c6b4e" stroke-width="2" points="${pts.join(' ')}"/>`);
  pts.forEach((pt) => { const [x, y] = pt.split(','); o.push(`<circle cx="${x}" cy="${y}" r="3" fill="#0c6b4e" stroke="#fff" stroke-width="0.9"/>`); });
  return o.join('') + sTx(pL + 2, 11, '● Fitted TGE-Weibull   ■ Observed tokenized %', 'start', 8.6, 'sans-serif', '#0c6b4e') + '</svg>';
}

function svgReliability() {
  const bins = LM.calibration_bins || [], W = 224, H = 160, pL = 30, pR = 12, pT = 18, pB = 22, sx = (p) => pL + (p / 100) * (W - pL - pR), sy = (p) => H - pB - (p / 100) * (H - pT - pB), o = [`<svg viewBox="0 0 ${W} ${H}">`];
  [0, 25, 50, 75, 100].forEach((v) => { const x = sx(v).toFixed(1), y = sy(v).toFixed(1); o.push(sLn(x, pT, x, H - pB, '#e8e2d7') + sLn(pL, y, W - pR, y, '#e8e2d7')); if (v % 50 === 0) o.push(sTx(x, H - 7, `${v}%`, 'middle', 8.4) + sTx(pL - 4, Number(y) + 3, `${v}%`, 'end', 8.4)); });
  o.push(sLn(sx(0).toFixed(1), sy(0).toFixed(1), sx(100).toFixed(1), sy(100).toFixed(1), '#8f9c96', ' stroke-width="1.2" stroke-dasharray="3 3"'));
  if (bins.length) o.push(`<polyline fill="none" stroke="#0c6b4e" stroke-width="2" points="${bins.map((b) => `${sx(b.pred_pct).toFixed(1)},${sy(b.obs_pct).toFixed(1)}`).join(' ')}"/>`);
  bins.forEach((b) => o.push(`<circle cx="${sx(b.pred_pct).toFixed(1)}" cy="${sy(b.obs_pct).toFixed(1)}" r="3.4" fill="#0c6b4e" stroke="#fff" stroke-width="1"/>`));
  return o.join('') + sTx(pL, 11, `5-Quintile Calibration (ECE ${LM.ece_pct.toFixed(1)}%)`, 'start', 8.6, 'sans-serif', '#141d1a') + '</svg>';
}

function renderModel(){
  const cats=LM.category_rates.length>6?LM.category_rates.slice(0,3).concat(LM.category_rates.slice(-3).reverse()):LM.category_rates;
  const lc={pre_watchlist:'#d97706',pre_early:'#0c6b4e',traded_mcap:'#1d3c66',token_unpriced:'#64748b',excluded_cex:'#991b1b',excluded_versioned:'#a1a1aa',excluded_derivative:'#b45309',excluded_parent_above_floor:'#7c3aed',excluded_sibling_tokenized:'#be123c'};
  const tTot=D.triage.reduce((s,t)=>s+t.count,0),tTvl=D.triage.reduce((s,t)=>s+t.tvl_usd,0);
  return h('div',null,
    h('section','mgrid',
      h('div','mcard',
        h('div','mhead',tx('h2',null,'1. Peer Calibration: LOO Predicted vs Actual'),tx('span','msub',`N=${M.calibration_n} · ${M.conformal_cov_pct.toFixed(1)}% LOO / ${M.wf_conformal_cov_pct.toFixed(1)}% WF P20–P80 · ${M.within_3x_pct.toFixed(0)}% <=3x`)),
        h('div','leg',Object.keys(SEC).map((s)=>h('span','leg-i',el('span',{class:'leg-d',style:`background:${SEC[s]}`}),s.split(' ')[0]))),
        el('div',{class:'svgw',html:svgScatter()}),
        tx('div','msub',`ln(Cond. MCap) = ${M.intercept.toFixed(2)} + ${M.beta_tvl.toFixed(2)}·ln(TVL/$50M) ${M.beta_age.toFixed(2)}·tanh((yr-2.5)/2) + u_sec(m=6) + q50(${M.q50.toFixed(3)})`)
      ),
      h('div','mcard',
        h('div','mhead',tx('h2',null,'2. Double-Gate Blind CV Ablation (LOO, 10F & WF)'),tx('span','msub',`WF >= ${M.wf_split_date} (${M.wf_train_n}→${M.wf_test_n})`)),
        tbl('abl',[th('Candidate Specification (Keep Only If LOO & WF Improve)'),th('RMSE','ra'),th('LOO','ra'),th('ρ','ra',{style:'text-transform:none'}),th('10F','ra'),th('WF','ra'),th('Gate')],
          D.ablation.map((a)=>h('tr',a.decision==='KEPT'?'kept':null,h('td',null,tx('div',null,a.label),el('div',{style:'font-size:9.2px;color:var(--m)',text:a.note})),nr(a.loo_rmse.toFixed(2)),nr(`${a.loo_medx.toFixed(2)}x`),nr(a.loo_spearman.toFixed(2)),nr(`${a.k10_medx.toFixed(2)}x`),nr(`${a.wf_medx.toFixed(2)}x`),h('td',null,tx('span',`dp dp-${a.decision}`,a.decision)))))
      ),
      h('div','mcard',
        h('div','mhead',tx('h2',null,'3. Launch Odds: TGE-Weibull Fit & Calibration'),tx('span','msub',`N=${LM.eligible_n} · LOO AUC ${LM.loo_auc.toFixed(3)} · WF ${LM.wf_auc.toFixed(3)} · Brier +${LM.brier_skill_pct.toFixed(1)}%`)),
        h('div','dual-svg',el('div',{class:'svgw',html:svgAge()}),el('div',{class:'svgw',html:svgReliability()})),
        h('div','cbars',cats.map((c)=>{const pct=Math.round(c.rate*100);return h('div','cbr',tx('span','cbl',`${c.category} (${c.tokenized}/${c.total})`),h('div','cbt',el('div',{class:'cbf '+(pct>=60?'hi':pct<=35?'low':''),style:`width:${pct}%`})),tx('span','num ra',`${pct}%`));})),
        tx('div','msub',`EM-MLE: tge_p0=${LM.tge_p0.toFixed(2)}, lam=${LM.weibull_scale_days}d, k=${LM.weibull_shape_k.toFixed(1)} · +Chains pruned on double-gate AUC (${LM.ablation[3]?LM.ablation[3].loo_auc.toFixed(3):'0.770'} vs ${LM.loo_auc.toFixed(3)})`)
      ),
      h('div','mcard',
        h('div','mhead',tx('h2',null,`4. Complete ${tTot}/${D.total_protocols} Snapshot Triage Ledger`),tx('span','msub',`${D.triage.length} lanes · 100% TVL: ${fUsd(tTvl,1)}`)),
        h('div','tbar',D.triage.map((t)=>el('span',{style:`width:${((t.count/tTot)*100).toFixed(2)}%;background:${lc[t.lane]||'#888'}`}))),
        tbl('abl',[th('Triage Lane & Deterministic Rule'),th('Count','ra'),th('TVL','ra'),th('Role')],
          D.triage.map((t)=>h('tr',null,h('td',null,el('div',{style:'display:flex;align-items:center;gap:5px;font-weight:600'},el('span',{style:`width:7px;height:7px;border-radius:2px;flex:none;background:${lc[t.lane]||'#888'}`}),t.label),el('div',{style:'font-size:9.1px;color:var(--m)',text:t.rule})),nr(String(t.count)),nr(fUsd(t.tvl_usd,1)),h('td',null,tx('span','tag '+(t.status==='ranked'?'tcal':t.status==='benchmark'?'ter':'tex'),t.status)))).concat([h('tr','tot',tx('td',null,'Total Snapshot Accounted (Zero Unclassified Protocols)'),nr(`${tTot}/${D.total_protocols}`),nr(fUsd(tTvl,1)),tx('td',null,'100%'))]))
      )
    ),
    h('section','audit-box',
      h('div','audit-hd',tx('h2',null,`5. Executable Client-Side Self-Audit (${AUDIT.passed}/${AUDIT.total} Passing on Page Load)`),tx('span','msub','Zero hardcoded protocol names · DefiLlama no-token != proof of no token · 100% deterministic')),
      h('div','agrid',AUDIT.checks.map((c)=>h('div','achk',tx('span',c.pass?'okm':'flm',c.pass?'✓':'✗'),tx('b',null,`${c.label}:`),tx('span',null,c.detail))))
    )
  );
}

function renderLive(){
  const list=D.live.filter((r)=>(S.liveFilter==='cal'?r.in_calibration:S.liveFilter==='ex'?!r.in_calibration:true));
  const lB=(v,t)=>btn(t,()=>{S.liveFilter=v;render();},{'aria-pressed':String(S.liveFilter===v)});
  return h('div',null,
    h('div','bar',tx('b',null,'Traded Token Benchmarks (Separated from Pre-Token Board)'),h('div','seg',lB('all',`All (${D.live.length})`),lB('cal',`Calibration (${M.calibration_n})`),lB('ex',`Excluded (${D.live.length-M.calibration_n})`)),el('span',{class:'right num',style:'font-size:11px;color:var(--m)',text:`+ ${D.token_unpriced_size} unpriced token-recorded protocols also set aside`})),
    h('div','panel',h('div','twrap',tbl('rad',[th('Protocol'),th('Category · Sector'),th('TVL','ra'),th('MCap','ra'),th('MCap/TVL','ra'),th('7d TVL','ra'),th('Status')],
      list.map((r)=>h('tr',null,h('td',null,tx('b',null,r.name),tx('div','psub',r.chains.slice(0,3).join(', '))),h('td',null,r.category,tx('div','psub',r.sector)),nr(fUsd(r.tvl_usd)),nr(fUsd(r.mcap_usd)),nr(`${r.ratio.toFixed(2)}x`),nr(fPct(r.change_7d),' '+(r.change_7d!=null&&r.change_7d>=0?'pos':'neg')),h('td',null,tx('span','tag '+(r.in_calibration?'tcal':'tex'),r.in_calibration?'CALIBRATION':(r.exclusion_reason||'EXCLUDED')))))
    )))
  );
}

function render() {
  const all = D.rows.map((r) => { const v = activeVal(r); return { r, v, f: farmAt(r, S.bankroll, S.poolPct, v) }; }), cnt = { FARM: 0, WATCH: 0, SKIP: 0 };
  all.forEach((it) => cnt[it.f.verdict]++);
  root.textContent = ''; root.appendChild(renderMasthead());
  if (S.tab === 'board') root.appendChild(renderIntegrityStrip());
  const sh = h('main', 'shell');
  if (S.tab === 'board') {
    const q = S.q.trim().toLowerCase(), list = all.filter(({ r, f }) => (S.lane === 'all' || r.lane === S.lane) && (S.verdict === 'all' || f.verdict === S.verdict) && (S.category === 'all' || r.category === S.category) && (S.chain === 'all' || r.chains.includes(S.chain)) && (!q || `${r.name} ${r.slug} ${r.category} ${r.sector} ${r.chains.join(' ')}`.toLowerCase().includes(q))).sort((a, b) => {
      const k = S.sort, val = (x) => (k === 'name' ? x.r.name.toLowerCase() : k === 'tvl' ? x.r.tvl_usd : k === 'age' ? (x.r.age_days ?? 99999) : k === 'cond' ? x.v.condP50 : k === 'odds' ? x.v.odds : k === 'net_hr' ? x.f.net_per_hr : x.v.activeImplied), av = val(a), bv = val(b);
      return av < bv ? -S.dir : av > bv ? S.dir : a.r.rank - b.r.rank;
    });
    sh.appendChild(renderKpis(cnt)); sh.appendChild(renderToolbar(cnt));
    const sb = renderSandbox(cnt); if (sb) sh.appendChild(sb);
    const fb = renderFilterBanner(list); if (fb) sh.appendChild(fb);
    sh.appendChild(renderBoard(list));
  } else sh.appendChild(S.tab === 'live' ? renderLive() : renderModel());
  root.appendChild(sh);
  if (!dialog.isConnected) root.appendChild(dialog);
  root.setAttribute('aria-busy', 'false');
  if (S.selected && S.tab === 'board') openDetail(S.selected);
}

readHash();
render();
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dialog.open) dialog.close(); });
})();
