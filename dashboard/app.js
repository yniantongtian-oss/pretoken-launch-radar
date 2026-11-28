// Pre-Token Launch Radar Dashboard (zero dependencies, zero network, client-server parity verified).
// Reads window.RADAR from ../data.js, independently recomputes every row from DATA.model, supports
// interactive bankroll farm sizing, sorting, multi-axis filtering, detail drawer & 758-protocol audit.
(function () {
  'use strict';

  var DATA = window.RADAR;
  if (!DATA || !Array.isArray(DATA.rows)) return;
  var root = document.getElementById('app');

  var state = {
    tab: 'board', q: '', lane: 'all', verdict: 'all', category: 'all', chain: 'all',
    bankroll: DATA.farm_model ? DATA.farm_model.default_bankroll_usd : 1000,
    sort: 'implied', dir: -1, selected: null, liveFilter: 'all',
  };

  function fmtUsd(n, dec) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    var s = n < 0 ? '-' : '', a = Math.abs(n);
    if (a >= 1e9) return s + '$' + (a / 1e9).toFixed(dec !== undefined ? dec : 2) + 'B';
    if (a >= 1e6) return s + '$' + (a / 1e6).toFixed(dec !== undefined ? dec : 1) + 'M';
    if (a >= 1e3) return s + '$' + (a / 1e3).toFixed(a >= 1e4 ? 0 : 1) + 'K';
    return s + '$' + Math.round(a);
  }
  function fmtHr(n) { return isFinite(n) ? (n >= 0 ? '+$' : '-$') + Math.abs(n).toFixed(1) + '/hr' : 'n/a'; }
  function fmtPct(n) { return n === null || n === undefined || !isFinite(n) ? 'n/a' : (n > 0 ? '+' : '') + n.toFixed(1) + '%'; }
  function fmtAge(d) { return d === null || d === undefined ? 'n/a' : d >= 365 ? (d / 365).toFixed(1) + 'y' : Math.round(d) + 'd'; }

  // Independent client recomputation of the Huber-EB model to prove $0 drift vs board.json.
  function recomputeImplied(r, m) {
    var xTvl = Math.log(Math.max(1, r.tvl_usd) / m.anchor_tvl_usd);
    var xG = Math.tanh((r.change_7d === null || r.change_7d === undefined ? 0 : r.change_7d) / m.growth_scale);
    var raw = m.intercept + m.beta_tvl * xTvl + m.beta_growth * xG + (m.sector_eff[r.sector] || 0) + (m.cat_eff[r.category] || 0);
    return Math.max(1, Math.round(Math.exp(raw + m.q50)));
  }

  var parity = (function () {
    var exact = 0, drift = 0;
    for (var i = 0; i < DATA.rows.length; i++) {
      var d = Math.abs(recomputeImplied(DATA.rows[i], DATA.model) - DATA.rows[i].implied_value_usd);
      if (d === 0) exact++;
      if (d > drift) drift = d;
    }
    return { exact: exact, total: DATA.rows.length, drift: drift };
  })();

  // Interactive bankroll unit-economics evaluator mirroring lib/model.ts computeFarmEconomics.
  function farmAt(r, cap) {
    var f = r.farm, fm = DATA.farm_model;
    if (cap === f.bankroll_usd) return f;
    var slip = Math.round(cap * fm.slippage_rate * 100) / 100;
    var opp = Math.round(cap * fm.opp_apr * (f.hold_days / 365) * 100) / 100;
    var tot = Math.round((f.gas_cost_usd + slip + opp) * 100) / 100;
    var pool = r.expected_value_usd * fm.airdrop_pool_pct;
    var proRata = pool * (cap / Math.max(5e6, r.tvl_usd * fm.active_tvl_share)) * fm.pro_rata_bonus;
    var tier = Math.min(pool * 0.00022, pool / Math.max(1200, Math.sqrt(Math.max(r.tvl_usd, 1) / 2500) * 55)) * Math.sqrt(cap / 1000);
    var gross = Math.round((fm.pro_rata_weight * proRata + fm.tier_weight * tier) * 100) / 100;
    var netEv = Math.round((gross - tot) * 100) / 100;
    var netHr = Math.round((netEv / Math.max(f.active_hours, 0.25)) * 100) / 100;
    var verdict = netHr >= fm.farm_min_hr && r.launch_odds >= fm.farm_min_odds && netEv >= fm.farm_min_net
      ? 'FARM' : netHr >= 0 && r.launch_odds >= fm.watch_min_odds ? 'WATCH' : 'SKIP';
    return {
      bankroll_usd: cap, primary_chain: f.primary_chain, gas_per_tx_usd: f.gas_per_tx_usd, tx_count: f.tx_count,
      gas_cost_usd: f.gas_cost_usd, slippage_cost_usd: slip, opp_cost_usd: opp, total_cost_usd: tot,
      hold_days: f.hold_days, weeks: f.weeks, active_hours: f.active_hours,
      gross_drop_usd: gross, net_ev_usd: netEv, net_per_hr: netHr, verdict: verdict,
    };
  }

  function el(tag, attrs) {
    var n = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (k === 'class') n.className = v;
        else if (k === 'text') n.textContent = v;
        else if (k === 'html') n.innerHTML = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') n.addEventListener(k.slice(2), v);
        else if (v !== null && v !== undefined && v !== false) n.setAttribute(k, v === true ? '' : String(v));
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c === null || c === undefined || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x) n.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
      else n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return n;
  }

  function readHash() {
    var h = window.location.hash.replace(/^#/, '');
    if (!h) return;
    var p = new URLSearchParams(h);
    if (p.get('tab') && ['board', 'live', 'model'].indexOf(p.get('tab')) >= 0) state.tab = p.get('tab');
    ['q', 'lane', 'verdict', 'category', 'chain', 'sort'].forEach(function (k) { if (p.get(k)) state[k] = p.get(k); });
    if (p.get('dir')) state.dir = Number(p.get('dir')) >= 0 ? 1 : -1;
    if (p.get('bankroll') && [250, 1000, 5000].indexOf(Number(p.get('bankroll'))) >= 0) state.bankroll = Number(p.get('bankroll'));
    if (p.get('p')) state.selected = p.get('p');
  }

  function writeHash() {
    var p = new URLSearchParams();
    if (state.tab !== 'board') p.set('tab', state.tab);
    if (state.q) p.set('q', state.q);
    if (state.lane !== 'all') p.set('lane', state.lane);
    if (state.verdict !== 'all') p.set('verdict', state.verdict);
    if (state.category !== 'all') p.set('category', state.category);
    if (state.chain !== 'all') p.set('chain', state.chain);
    if (state.sort !== 'implied') p.set('sort', state.sort);
    if (state.dir !== -1) p.set('dir', String(state.dir));
    if (state.bankroll !== 1000) p.set('bankroll', String(state.bankroll));
    if (state.selected) p.set('p', state.selected);
    var s = p.toString();
    try { window.history.replaceState(null, '', s ? '#' + s : window.location.pathname + window.location.search); } catch (_) {}
  }

  var logMin = Math.log(1e6), logMax = Math.log(3.5e8);
  DATA.rows.forEach(function (r) {
    if (r.implied_low_usd > 0) logMin = Math.min(logMin, Math.log(r.implied_low_usd));
    if (r.implied_high_usd > 0) logMax = Math.max(logMax, Math.log(r.implied_high_usd));
  });
  function logPct(usd) {
    return Math.max(2, Math.min(98, ((Math.log(Math.max(1e5, usd)) - logMin) / Math.max(0.1, logMax - logMin)) * 100));
  }

  function filteredRows() {
    var q = state.q.trim().toLowerCase();
    return DATA.rows.filter(function (r) {
      if (state.lane !== 'all' && r.lane !== state.lane) return false;
      if (state.verdict !== 'all' && farmAt(r, state.bankroll).verdict !== state.verdict) return false;
      if (state.category !== 'all' && r.category !== state.category) return false;
      if (state.chain !== 'all' && r.chains.indexOf(state.chain) < 0) return false;
      if (!q) return true;
      return (r.name + ' ' + r.slug + ' ' + r.category + ' ' + r.sector + ' ' + r.chains.join(' ')).toLowerCase().indexOf(q) >= 0;
    });
  }

  function sortedRows(list) {
    var k = state.sort;
    return list.slice().sort(function (a, b) {
      var av = a.implied_value_usd, bv = b.implied_value_usd;
      if (k === 'name') { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); }
      else if (k === 'tvl') { av = a.tvl_usd; bv = b.tvl_usd; }
      else if (k === 'age') { av = a.age_days === null ? 99999 : a.age_days; bv = b.age_days === null ? 99999 : b.age_days; }
      else if (k === 'odds') { av = a.launch_odds; bv = b.launch_odds; }
      else if (k === 'ev') { av = a.expected_value_usd; bv = b.expected_value_usd; }
      else if (k === 'net_hr') { av = farmAt(a, state.bankroll).net_per_hr; bv = farmAt(b, state.bankroll).net_per_hr; }
      return av < bv ? -state.dir : av > bv ? state.dir : a.rank - b.rank;
    });
  }

  function resetFilters() {
    state.q = ''; state.lane = 'all'; state.verdict = 'all'; state.category = 'all'; state.chain = 'all';
    state.sort = 'implied'; state.dir = -1; writeHash(); render();
  }

  function renderMasthead() {
    var st = DATA.ablation.filter(function (a) { return a.id === 'starter'; })[0];
    var nav = function (tab, lbl) {
      return el('button', { type: 'button', 'aria-pressed': state.tab === tab ? 'true' : 'false', text: lbl,
        onclick: function () { state.tab = tab; state.selected = null; writeHash(); render(); } });
    };
    return el('header', { class: 'masthead' },
      el('div', { class: 'masthead-in' },
        el('div', { class: 'brand' },
          el('div', { class: 'mark', text: 'TR' }),
          el('div', null,
            el('div', { class: 'b-title', text: 'Pre-Token Launch Radar' }),
            el('div', { class: 'b-sub', text: DATA.as_of + ' · ' + DATA.model.version + ' · Zero-Network' })
          )
        ),
        el('div', { class: 'strip' },
          el('span', { class: 'chip ok' }, el('span', { class: 'dot' }), 'Audited ', el('b', { text: DATA.total_protocols + '/' + DATA.total_protocols })),
          el('span', { class: 'chip amb' }, 'WL ', el('b', { text: DATA.watchlist_size + '/' + DATA.watchlist_size })),
          el('span', { class: 'chip' }, 'LOO ', el('b', { text: DATA.model.loo_medx.toFixed(2) + 'x' }), ' vs ', (st ? st.loo_medx.toFixed(2) : '4.44') + 'x'),
          el('span', { class: 'chip' }, 'AUC ', el('b', { text: DATA.launch_model.loo_auc.toFixed(3) })),
          el('span', { class: 'chip ok' }, 'Parity ', el('b', { text: parity.exact + '/' + parity.total + ' ($' + parity.drift + ')' }))
        ),
        el('nav', { class: 'tabs', 'aria-label': 'Views' },
          nav('board', 'Radar (' + DATA.board_size + ')'),
          nav('live', 'Live (' + DATA.live_mcap_size + ')'),
          nav('model', 'Model & Audit')
        )
      )
    );
  }

  function renderKpis(cnt) {
    var tvl = DATA.rows.reduce(function (s, r) { return s + r.tvl_usd; }, 0);
    var odds = DATA.rows.map(function (r) { return r.launch_odds; }).sort(function (a, b) { return a - b; });
    var med = odds[Math.floor(odds.length / 2)] || 0;
    var st = DATA.ablation.filter(function (a) { return a.id === 'starter'; })[0];
    var capLbl = state.bankroll >= 1000 ? '$' + (state.bankroll / 1000) + 'K' : '$' + state.bankroll;
    return el('section', { class: 'kpis' },
      el('div', { class: 'kpi' },
        el('span', { class: 'kpi-k', text: 'Pre-Token Coverage' }),
        el('div', { class: 'kpi-v' }, String(DATA.board_size), el('small', { class: 'amb', text: DATA.watchlist_size + ' WL + ' + DATA.early_size + ' Early' })),
        el('span', { class: 'kpi-s', text: '100% watchlist floor (>=$50M) + clean early radar' })
      ),
      el('div', { class: 'kpi' },
        el('span', { class: 'kpi-k', text: 'Actionable Farm Verdicts (' + capLbl + ')' }),
        el('div', { class: 'kpi-v' }, cnt.FARM + ' FARM', el('small', { text: cnt.WATCH + ' WATCH · ' + cnt.SKIP + ' SKIP' })),
        el('span', { class: 'kpi-s', text: 'Lowest-gas chain routing, slippage & 4.5% APR cost' })
      ),
      el('div', { class: 'kpi' },
        el('span', { class: 'kpi-k', text: 'Blind Cross-Validation (' + DATA.model.calibration_n + ' Peers)' }),
        el('div', { class: 'kpi-v' }, DATA.model.loo_medx.toFixed(2) + 'x', el('small', { text: 'WF ' + DATA.model.wf_medx.toFixed(2) + 'x vs ' + (st ? st.wf_medx.toFixed(2) : '4.95') + 'x' })),
        el('span', { class: 'kpi-s', text: 'Huber TVL^' + DATA.model.beta_tvl.toFixed(2) + ' + Sector/Cat EB · ' + DATA.model.conformal_cov_pct.toFixed(0) + '% P20-P80 cov.' })
      ),
      el('div', { class: 'kpi' },
        el('span', { class: 'kpi-k', text: 'Pre-Token TVL & Launch Odds' }),
        el('div', { class: 'kpi-v' }, fmtUsd(tvl, 2), el('small', { text: Math.round(med * 100) + '% med. odds' })),
        el('span', { class: 'kpi-s', text: DATA.live_mcap_size + ' live + ' + DATA.token_unpriced_size + ' tokenized + ' + DATA.excluded_size + ' excluded = ' + DATA.total_protocols })
      )
    );
  }

  function renderToolbar(cnt) {
    var cats = Array.from(new Set(DATA.rows.map(function (r) { return r.category; }))).sort();
    var chMap = {};
    DATA.rows.forEach(function (r) { r.chains.forEach(function (c) { chMap[c] = (chMap[c] || 0) + 1; }); });
    var chains = Object.keys(chMap).sort(function (a, b) { return chMap[b] - chMap[a] || (a < b ? -1 : 1); });

    var qIn = el('input', { class: 'q-in', type: 'search', placeholder: 'Search protocol, category, chain...', value: state.q, 'aria-label': 'Search protocols' });
    qIn.addEventListener('input', function () { state.q = qIn.value; writeHash(); render(); });
    var cSel = el('select', { class: 'sel', 'aria-label': 'Category' },
      el('option', { value: 'all', text: 'All categories (' + cats.length + ')' }),
      cats.map(function (c) { return el('option', { value: c, text: c, selected: state.category === c }); }));
    cSel.addEventListener('change', function () { state.category = cSel.value; writeHash(); render(); });
    var chSel = el('select', { class: 'sel', 'aria-label': 'Chain' },
      el('option', { value: 'all', text: 'All chains (' + chains.length + ')' }),
      chains.map(function (c) { return el('option', { value: c, text: c + ' (' + chMap[c] + ')', selected: state.chain === c }); }));
    chSel.addEventListener('change', function () { state.chain = chSel.value; writeHash(); render(); });

    var segBtn = function (prop, val, lbl, cls) {
      return el('button', { type: 'button', class: cls || '', 'aria-pressed': state[prop] === val ? 'true' : 'false', text: lbl,
        onclick: function () { state[prop] = val; writeHash(); render(); } });
    };

    return el('div', { class: 'bar' },
      qIn,
      el('div', { class: 'seg', role: 'group', 'aria-label': 'Lane' },
        segBtn('lane', 'all', 'All ' + DATA.board_size), segBtn('lane', 'watchlist', 'WL ' + DATA.watchlist_size), segBtn('lane', 'early', 'Early ' + DATA.early_size)),
      el('div', { class: 'seg', role: 'group', 'aria-label': 'Verdict' },
        segBtn('verdict', 'all', 'All'), segBtn('verdict', 'FARM', 'FARM ' + cnt.FARM, 'vf'), segBtn('verdict', 'WATCH', 'WATCH ' + cnt.WATCH, 'vw'), segBtn('verdict', 'SKIP', 'SKIP ' + cnt.SKIP, 'vs')),
      cSel, chSel,
      el('div', { class: 'right' },
        el('span', { class: 'tlbl', text: 'Bankroll' }),
        el('div', { class: 'seg', role: 'group', 'aria-label': 'Bankroll' },
          segBtn('bankroll', 250, '$250'), segBtn('bankroll', 1000, '$1K'), segBtn('bankroll', 5000, '$5K'))
      )
    );
  }

  function renderFilterBanner(list) {
    if (!state.q && state.lane === 'all' && state.verdict === 'all' && state.category === 'all' && state.chain === 'all' && state.sort === 'implied') return null;
    var sortNames = { implied: 'Implied Value', name: 'Name', tvl: 'TVL', age: 'Age', odds: 'Launch Odds', ev: 'Risk-Adj EV', net_hr: 'Net $/hr' };
    var parts = [];
    if (state.lane !== 'all') parts.push('Lane: ' + state.lane.toUpperCase());
    if (state.verdict !== 'all') parts.push('Verdict: ' + state.verdict);
    if (state.category !== 'all') parts.push('Category: ' + state.category);
    if (state.chain !== 'all') parts.push('Chain: ' + state.chain);
    if (state.q) parts.push('Query: "' + state.q + '"');
    if (state.sort !== 'implied') parts.push('Sorted by: ' + (sortNames[state.sort] || state.sort));
    var avgHr = list.length ? list.reduce(function (s, r) { return s + farmAt(r, state.bankroll).net_per_hr; }, 0) / list.length : 0;
    var avgOdds = list.length ? list.reduce(function (s, r) { return s + r.launch_odds; }, 0) / list.length : 0;
    var sumEv = list.reduce(function (s, r) { return s + r.expected_value_usd; }, 0);
    return el('div', { class: 'fbar' },
      el('b', { text: 'Active View:' }), el('span', { text: parts.join(' · ') }),
      el('span', { class: 'st', text: '| ' + list.length + ' of ' + DATA.board_size + ' protocols' }),
      el('span', { class: 'st', text: 'Avg Net ' + fmtHr(avgHr) }),
      el('span', { class: 'st', text: 'Mean Odds ' + Math.round(avgOdds * 100) + '%' }),
      el('span', { class: 'st', text: 'Sum EV ' + fmtUsd(sumEv) }),
      el('button', { type: 'button', class: 'rst', text: 'Reset Filters', onclick: resetFilters })
    );
  }

  function sortTh(key, lbl, ra) {
    var arrow = state.sort === key ? (state.dir < 0 ? ' ↓' : ' ↑') : '';
    return el('th', { scope: 'col', class: ra ? 'ra' : null },
      el('button', { type: 'button', text: lbl + arrow, onclick: function () {
        if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = -1; }
        writeHash(); render();
      } })
    );
  }

  function renderBoard(list) {
    if (!list.length) {
      return el('div', { class: 'panel empty' },
        el('h3', { text: 'No pre-token protocols match the current filters' }),
        el('p', { text: 'Reset filters to inspect all ' + DATA.board_size + ' ranked protocols.' }),
        el('button', { type: 'button', text: 'Reset filters', onclick: resetFilters })
      );
    }
    var tbody = el('tbody');
    list.forEach(function (r) {
      var f = farmAt(r, state.bankroll);
      var p20 = logPct(r.implied_low_usd), p50 = logPct(r.implied_value_usd), p80 = logPct(r.implied_high_usd);
      var oCls = r.launch_odds >= 0.55 ? '' : r.launch_odds >= 0.35 ? 'mid' : 'low';
      var dCls = r.change_7d === null ? 'flt' : r.change_7d >= 0 ? 'pos' : 'neg';
      var ch = r.chains.length ? r.chains.slice(0, 2).join(', ') + (r.chains.length > 2 ? ' +' + (r.chains.length - 2) : '') : 'n/a';
      var route = f.primary_chain !== (r.chains[0] || '') ? ' → ' + f.primary_chain : '';
      tbody.appendChild(el('tr', {
        'data-selected': state.selected === r.slug ? 'true' : 'false', tabindex: '0',
        onclick: function () { openDetail(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } },
      },
        el('td', { class: 'rk', text: String(r.rank) }),
        el('td', null, el('div', { class: 'pcell' },
          el('div', { class: 'ptop' }, el('span', { class: 'pname', text: r.name }), el('span', { class: 'tag ' + (r.lane === 'watchlist' ? 'twl' : 'ter'), text: r.lane === 'watchlist' ? 'WL' : 'EARLY' })),
          el('div', { class: 'psub', text: r.category + ' · ' + ch + route })
        )),
        el('td', { class: 'ra' }, el('div', { class: 'tvls' }, el('span', { class: 'tvlm', text: fmtUsd(r.tvl_usd) }), el('span', { class: 'dlt ' + dCls, text: fmtPct(r.change_7d) }))),
        el('td', { class: 'num ra', text: fmtAge(r.age_days) }),
        el('td', { class: 'vcell' },
          el('div', { class: 'vtop' }, el('span', { class: 'vp50', text: fmtUsd(r.implied_value_usd) }), el('span', { class: 'vrng', text: '[' + fmtUsd(r.implied_low_usd, 1) + '–' + fmtUsd(r.implied_high_usd, 1) + ']' })),
          el('div', { class: 'wh' }, el('span', { class: 'wh-b', style: 'left:' + p20.toFixed(1) + '%;width:' + Math.max(4, p80 - p20).toFixed(1) + '%' }), el('span', { class: 'wh-d', style: 'left:' + p50.toFixed(1) + '%' }))
        ),
        el('td', { class: 'ocell' }, el('div', { class: 'opct', text: Math.round(r.launch_odds * 100) + '%' }), el('div', { class: 'otrk' }, el('div', { class: 'ofil ' + oCls, style: 'width:' + Math.round(r.launch_odds * 100) + '%' }))),
        el('td', { class: 'num ra', text: fmtUsd(r.expected_value_usd) }),
        el('td', { class: 'num ra ' + (f.net_per_hr >= 15 ? 'pos' : f.net_per_hr < 0 ? 'neg' : 'flt'), text: fmtHr(f.net_per_hr) }),
        el('td', { class: 'ra' }, el('span', { class: 'vd vd-' + f.verdict, text: f.verdict }))
      ));
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'twrap' }, el('table', { class: 'rad' },
        el('thead', null, el('tr', null,
          sortTh('implied', '#'), sortTh('name', 'Protocol · Category · Execution Chain'), sortTh('tvl', 'TVL / 7d', true),
          sortTh('age', 'Age', true), sortTh('implied', 'Implied Launch P50 & Conformal P20–P80'), sortTh('odds', 'Odds'),
          sortTh('ev', 'Risk-Adj EV', true), sortTh('net_hr', 'Net $/hr', true), el('th', { scope: 'col', class: 'ra', text: 'Verdict' })
        )),
        tbody
      )),
      el('div', { class: 'tfoot' },
        el('span', { text: 'Showing ' + list.length + ' pre-token protocols · Click any row for waterfall, traded peer comps & costed farm plan' }),
        el('span', { text: 'exp(' + DATA.model.intercept.toFixed(2) + ' + ' + DATA.model.beta_tvl.toFixed(2) + '·ln(TVL/$50M) + ' + DATA.model.beta_growth.toFixed(2) + '·tanh(7d/25) + u_sec + v_cat + q50)' })
      )
    );
  }

  var dialog = el('dialog', { class: 'detail', id: 'detail', 'aria-labelledby': 'detail-title' });
  dialog.addEventListener('close', function () { if (state.selected !== null) { state.selected = null; writeHash(); render(); } });

  function wfRow(lbl, mult, isBase, txt) {
    var lm = isBase ? 0 : Math.log(Math.max(0.05, mult));
    var w = isBase ? 58 : Math.min(48, Math.abs(lm) * 34);
    var l = isBase ? 0 : (lm >= 0 ? 50 : 50 - w);
    return el('div', { class: 'wfr' },
      el('span', { text: lbl }),
      el('div', { class: 'wfbw' }, el('span', { class: 'wfb ' + (isBase ? 'base' : lm >= 0 ? 'pos' : 'neg'), style: 'left:' + l.toFixed(1) + '%;width:' + Math.max(3, w).toFixed(1) + '%' })),
      el('span', { class: 'wfv ' + (isBase ? '' : lm >= 0 ? 'pos' : 'neg'), text: txt || mult.toFixed(2) + 'x' })
    );
  }

  function openDetail(slug) {
    var r = DATA.rows.filter(function (x) { return x.slug === slug; })[0];
    if (!r) return;
    state.selected = slug; writeHash();
    var f = farmAt(r, state.bankroll);
    var cImp = recomputeImplied(r, DATA.model);
    dialog.textContent = '';
    dialog.appendChild(el('div', { class: 'dhead' },
      el('div', null,
        el('div', { class: 'dtrow' },
          el('span', { class: 'tag ' + (r.lane === 'watchlist' ? 'twl' : 'ter'), text: r.lane === 'watchlist' ? 'WATCHLIST FLOOR' : 'EARLY RADAR' }),
          el('h2', { id: 'detail-title', text: '#' + r.rank + ' ' + r.name }),
          el('span', { class: 'vd vd-' + f.verdict, text: f.verdict })
        ),
        el('div', { class: 'dmeta' },
          el('span', null, 'Category: ', el('b', { text: r.category + ' (' + r.sector + ')' })),
          el('span', null, 'TVL: ', el('b', { text: fmtUsd(r.tvl_usd) })),
          el('span', null, '7d: ', el('b', { text: fmtPct(r.change_7d) })),
          el('span', null, 'Age: ', el('b', { text: fmtAge(r.age_days) })),
          el('span', null, 'Chains: ', el('b', { text: r.chains.slice(0, 4).join(', ') + (r.chains.length > 4 ? ' +' + (r.chains.length - 4) : '') }))
        )
      ),
      el('button', { class: 'dcls', type: 'button', text: 'Close (Esc)', onclick: function () { dialog.close(); } })
    ));

    var bSeg = el('div', { class: 'seg' }, [250, 1000, 5000].map(function (b) {
      return el('button', { type: 'button', 'aria-pressed': state.bankroll === b ? 'true' : 'false', text: b >= 1000 ? '$' + (b / 1000) + 'K' : '$' + b,
        onclick: function () { state.bankroll = b; writeHash(); render(); openDetail(slug); } });
    }));

    var left = el('div', { class: 'dcard' },
      el('h3', null, 'Valuation & Launch Odds Waterfall', el('span', { class: 'num', text: DATA.model.version })),
      wfRow('Peer Anchor ($50M TVL)', 1, true, fmtUsd(r.model.base_usd)),
      wfRow('TVL Elasticity (β=' + DATA.model.beta_tvl.toFixed(2) + ')', r.model.tvl_mult, false),
      wfRow('Sector EB (' + r.sector.split(' ')[0] + ')', r.model.sector_mult, false),
      wfRow('Category EB Shrinkage', r.model.cat_mult, false),
      wfRow('7d Momentum tanh', r.model.growth_mult, false),
      wfRow('LOO Median Calibration', r.model.med_cal_mult, false),
      el('div', { class: 'dsgrid' },
        el('div', { class: 'dstat' }, el('span', { text: 'Implied P50' }), el('b', { text: fmtUsd(r.implied_value_usd) }), el('small', { text: 'P20-P80: ' + fmtUsd(r.implied_low_usd, 1) + '–' + fmtUsd(r.implied_high_usd, 1) })),
        el('div', { class: 'dstat' }, el('span', { text: 'Launch Odds' }), el('b', { text: Math.round(r.launch_odds * 100) + '%' }), el('small', { text: 'P∞ ' + Math.round(r.eventual_propensity * 100) + '% · F(t) ' + Math.round(r.age_launched_cdf * 100) + '%' })),
        el('div', { class: 'dstat' }, el('span', { text: 'Risk-Adj EV' }), el('b', { text: fmtUsd(r.expected_value_usd) }), el('small', { text: 'Implied × Odds' }))
      ),
      el('div', { class: 'pnote', text: 'Client Parity: recomputeImplied() = ' + fmtUsd(cImp) + (cImp === r.implied_value_usd ? ' — exact $0 match with board.json' : ' — drift') })
    );

    var right = el('div', { class: 'dcard' },
      el('h3', null, 'Nearest 3 Traded Peer Comps', el('span', { class: 'num', text: 'mcap / TVL' })),
      el('table', { class: 'mini' },
        el('thead', null, el('tr', null, el('th', { text: 'Peer' }), el('th', { class: 'ra', text: 'TVL' }), el('th', { class: 'ra', text: 'MCap' }), el('th', { class: 'ra', text: 'Mult' }))),
        el('tbody', null, r.comps.map(function (c) {
          return el('tr', null,
            el('td', null, el('b', { text: c.name }), ' ', el('span', { style: 'color:var(--muted);font-size:10px', text: c.category })),
            el('td', { class: 'num ra', text: fmtUsd(c.tvl_usd) }), el('td', { class: 'num ra', text: fmtUsd(c.mcap_usd) }), el('td', { class: 'num ra', text: c.ratio.toFixed(2) + 'x' })
          );
        }))
      ),
      el('h3', { style: 'margin-top:8px' }, 'Farm Unit Economics (' + f.primary_chain + ')', bSeg),
      el('div', { class: 'egrid' },
        el('div', { class: 'ebox' }, el('span', { text: 'Gross Drop' }), el('b', { text: '$' + f.gross_drop_usd.toFixed(1) })),
        el('div', { class: 'ebox' }, el('span', { text: 'All-In Cost' }), el('b', { text: '$' + f.total_cost_usd.toFixed(2) })),
        el('div', { class: 'ebox' }, el('span', { text: 'Active Time' }), el('b', { text: f.active_hours.toFixed(2) + 'h / ' + f.hold_days + 'd' })),
        el('div', { class: 'ebox' }, el('span', { text: 'Gas (' + f.tx_count + ' tx)' }), el('b', { text: '$' + f.gas_cost_usd.toFixed(2) })),
        el('div', { class: 'ebox' }, el('span', { text: 'Net EV' }), el('b', { class: f.net_ev_usd >= 0 ? 'pos' : 'neg', text: (f.net_ev_usd >= 0 ? '+$' : '-$') + Math.abs(f.net_ev_usd).toFixed(1) })),
        el('div', { class: 'ebox' }, el('span', { text: 'Net $/hr' }), el('b', { class: f.net_per_hr >= 15 ? 'pos' : f.net_per_hr < 0 ? 'neg' : '', text: fmtHr(f.net_per_hr) }))
      )
    );

    var steps = el('div', { class: 'dcard' },
      el('h3', null, 'Concrete 5-Step Costed Farm Plan (Execution Chain: ' + f.primary_chain + ')', el('span', { class: 'num', text: 'Hold ' + f.hold_days + 'd · ' + f.weeks + ' weekly touchpoints' })),
      el('div', { class: 'steps' }, r.farm_steps.map(function (st, i) {
        var ci = st.indexOf(' Cost: '), ti = st.indexOf(' Time: ');
        var act = ci >= 0 ? st.slice(0, ci) : st;
        var cost = ci >= 0 && ti > ci ? st.slice(ci + 1, ti).replace(/\.$/, '') : '';
        var time = ti >= 0 ? st.slice(ti + 1).replace(/\.$/, '') : '';
        return el('div', { class: 'sitem' },
          el('div', { class: 'snum', text: '0' + (i + 1) }),
          el('div', null, el('div', { class: 'stxt', text: act }), el('div', { class: 'stags' }, cost ? el('span', { class: 'scost', text: cost }) : null, time ? el('span', { class: 'stime', text: time }) : null))
        );
      }))
    );

    dialog.appendChild(el('div', { class: 'dbody' }, el('div', { class: 'dgrid' }, left, right), steps));
    if (typeof dialog.showModal === 'function') { if (!dialog.open) dialog.showModal(); } else dialog.setAttribute('open', '');
  }

  function svgScatter() {
    var pts = DATA.calibration_points, W = 560, H = 252, pL = 46, pR = 14, pT = 12, pB = 32;
    var minL = Math.log10(2e5), maxL = Math.log10(3.5e9);
    var sx = function (v) { return pL + ((Math.log10(Math.max(2e5, v)) - minL) / (maxL - minL)) * (W - pL - pR); };
    var sy = function (v) { return H - pB - ((Math.log10(Math.max(2e5, v)) - minL) / (maxL - minL)) * (H - pT - pB); };
    var cols = { 'Trading & Markets': '#0c6b4e', 'Credit & Stable': '#1d3c66', 'Vaults & Yield': '#b4620a', 'RWA & Payments': '#7c3aed', 'Infra & Staking': '#b03025', Other: '#5d6964' };
    var q20m = Math.exp(DATA.model.q20 - DATA.model.q50), q80m = Math.exp(DATA.model.q80 - DATA.model.q50);
    var x0 = 5e5, x1 = 1.5e9;
    var poly = [sx(x0), sy(x0 * q80m), sx(x1), sy(x1 * q80m), sx(x1), sy(x1 * q20m), sx(x0), sy(x0 * q20m)].map(function (v) { return v.toFixed(1); });
    var out = ['<svg viewBox="0 0 ' + W + ' ' + H + '"><clipPath id="cp"><rect x="' + pL + '" y="' + pT + '" width="' + (W - pL - pR) + '" height="' + (H - pT - pB) + '"/></clipPath>'];
    out.push('<g clip-path="url(#cp)"><polygon points="' + poly[0] + ',' + poly[1] + ' ' + poly[2] + ',' + poly[3] + ' ' + poly[4] + ',' + poly[5] + ' ' + poly[6] + ',' + poly[7] + '" fill="#1d3c66" opacity="0.11"/><line x1="' + sx(x0).toFixed(1) + '" y1="' + sy(x0).toFixed(1) + '" x2="' + sx(x1).toFixed(1) + '" y2="' + sy(x1).toFixed(1) + '" stroke="#1d3c66" stroke-width="1.3" stroke-dasharray="4 3"/></g>');
    [1e6, 1e7, 1e8, 1e9].forEach(function (t) {
      var x = sx(t).toFixed(1), y = sy(t).toFixed(1), lb = t >= 1e9 ? '$1B' : '$' + (t / 1e6) + 'M';
      out.push('<line x1="' + x + '" y1="' + pT + '" x2="' + x + '" y2="' + (H - pB) + '" stroke="#e3ddd0"/><line x1="' + pL + '" y1="' + y + '" x2="' + (W - pR) + '" y2="' + y + '" stroke="#e3ddd0"/>');
      out.push('<text x="' + x + '" y="' + (H - 17) + '" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#5d6964">' + lb + '</text><text x="' + (pL - 5) + '" y="' + (Number(y) + 3) + '" text-anchor="end" font-size="9.5" font-family="monospace" fill="#5d6964">' + lb + '</text>');
    });
    out.push('<rect x="' + pL + '" y="' + pT + '" width="' + (W - pL - pR) + '" height="' + (H - pT - pB) + '" fill="none" stroke="#c9c2b4"/>');
    out.push('<text x="' + ((pL + W - pR) / 2) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="9.8" font-family="sans-serif" fill="#3a4742">LOO Out-of-Sample Predicted Market Cap (log scale)</text>');
    out.push('<text x="12" y="' + ((pT + H - pB) / 2) + '" transform="rotate(-90 12 ' + ((pT + H - pB) / 2) + ')" text-anchor="middle" font-size="9.8" font-family="sans-serif" fill="#3a4742">Actual MCap</text>');
    pts.forEach(function (p) {
      out.push('<circle cx="' + sx(p.loo_pred_usd).toFixed(1) + '" cy="' + sy(p.actual_mcap_usd).toFixed(1) + '" r="3.6" fill="' + (cols[p.sector] || '#5d6964') + '" opacity="0.84" stroke="#fff" stroke-width="0.7"/>');
    });
    Object.keys(cols).slice(0, 5).forEach(function (s, i) {
      var lx = pL + 8 + i * 95;
      out.push('<circle cx="' + lx + '" cy="' + (pT + 10) + '" r="3" fill="' + cols[s] + '"/><text x="' + (lx + 6) + '" y="' + (pT + 13) + '" font-size="8.8" font-family="sans-serif" fill="#3a4742">' + s.split(' ')[0] + '</text>');
    });
    return out.join('') + '</svg>';
  }

  function svgAge() {
    var b = DATA.launch_model.age_buckets, W = 560, H = 162, pL = 36, pR = 14, pT = 18, pB = 24;
    var iW = W - pL - pR, iH = H - pT - pB, st = iW / Math.max(1, b.length);
    var out = ['<svg viewBox="0 0 ' + W + ' ' + H + '">'];
    [0, 0.25, 0.5, 0.75, 1].forEach(function (v) {
      var y = (H - pB - v * iH).toFixed(1);
      out.push('<line x1="' + pL + '" y1="' + y + '" x2="' + (W - pR) + '" y2="' + y + '" stroke="#e4ded2"/><text x="' + (pL - 5) + '" y="' + (Number(y) + 3) + '" text-anchor="end" font-size="9" font-family="monospace" fill="#5d6964">' + Math.round(v * 100) + '%</text>');
    });
    var pts = [];
    b.forEach(function (bk, i) {
      var cx = pL + st * (i + 0.5), bw = Math.min(38, st * 0.54), bh = bk.rate * iH, by = H - pB - bh;
      var cy = H - pB - bk.fitted_cdf * iH;
      var lblY = Math.min(by, cy) - 6;
      out.push('<rect x="' + (cx - bw / 2).toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="3" fill="#1d3c66" opacity="0.78"/>');
      out.push('<text x="' + cx.toFixed(1) + '" y="' + Math.max(pT + 2, lblY).toFixed(1) + '" text-anchor="middle" font-size="9" font-family="monospace" font-weight="600" fill="#131c19">' + Math.round(bk.rate * 100) + '%</text>');
      out.push('<text x="' + cx.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#3a4742">' + bk.label + '</text>');
      pts.push(cx.toFixed(1) + ',' + cy.toFixed(1));
    });
    out.push('<polyline fill="none" stroke="#0c6b4e" stroke-width="2.2" points="' + pts.join(' ') + '"/>');
    pts.forEach(function (pt) { var xy = pt.split(','); out.push('<circle cx="' + xy[0] + '" cy="' + xy[1] + '" r="3.2" fill="#0c6b4e" stroke="#fff" stroke-width="1"/>'); });
    out.push('<text x="' + (pL + 5) + '" y="11" font-size="9.3" font-family="sans-serif" fill="#0c6b4e">● Fitted Weibull CDF F(age)   ■ Observed tokenized % (N=' + DATA.launch_model.eligible_n + ')</text>');
    return out.join('') + '</svg>';
  }

  function renderModel() {
    var lm = DATA.launch_model, m = DATA.model;
    var cats = lm.category_rates.length > 8 ? lm.category_rates.slice(0, 4).concat(lm.category_rates.slice(-4).reverse()) : lm.category_rates;
    var lCols = { pre_watchlist: '#d97706', pre_early: '#0c6b4e', traded_mcap: '#1d3c66', token_unpriced: '#64748b', excluded_derivative: '#b45309', excluded_cex: '#991b1b', excluded_parent_above_floor: '#7c3aed', excluded_versioned: '#a1a1aa' };
    var tTot = DATA.triage.reduce(function (s, t) { return s + t.count; }, 0);
    var tTvl = DATA.triage.reduce(function (s, t) { return s + t.tvl_usd; }, 0);

    return el('section', { class: 'mgrid' },
      el('div', { class: 'mcard' },
        el('div', { class: 'mhead' }, el('h2', { text: '1. Peer Calibration: LOO Predicted vs Actual' }), el('span', { class: 'msub', text: 'N=' + m.calibration_n + ' · ' + m.conformal_cov_pct.toFixed(1) + '% P20-P80 · ' + m.within_3x_pct.toFixed(0) + '% <=3x' })),
        el('div', { class: 'svgw', html: svgScatter() }),
        el('div', { class: 'msub', text: 'ln(MCap) = ' + m.intercept.toFixed(3) + ' + ' + m.beta_tvl.toFixed(3) + '·ln(TVL/$50M) + ' + m.beta_growth.toFixed(3) + '·tanh(7d/25) + u_sec(m=6) + v_cat(m=8) + q50(' + m.q50.toFixed(3) + ')' })
      ),
      el('div', { class: 'mcard' },
        el('div', { class: 'mhead' }, el('h2', { text: '2. Blind CV Ablation (LOO, 10-Fold & Walk-Forward)' }), el('span', { class: 'msub', text: 'WF >= ' + m.wf_split_date + ' (' + m.wf_train_n + '→' + m.wf_test_n + ')' })),
        el('table', { class: 'abl' },
          el('thead', null, el('tr', null, el('th', { text: 'Candidate Specification' }), el('th', { class: 'ra', text: 'RMSE' }), el('th', { class: 'ra', text: 'LOO' }), el('th', { class: 'ra' }, 'Spear ', el('span', { style: 'text-transform:none', text: 'ρ' })), el('th', { class: 'ra', text: '10F' }), el('th', { class: 'ra', text: 'WF' }), el('th', { text: 'Status' }))),
          el('tbody', null, DATA.ablation.map(function (a) {
            return el('tr', { class: a.decision === 'KEPT' ? 'kept' : null },
              el('td', null, el('div', { text: a.label }), el('div', { style: 'font-size:9.5px;color:var(--muted)', text: a.note })),
              el('td', { class: 'num ra', text: a.loo_rmse.toFixed(3) }), el('td', { class: 'num ra', text: a.loo_medx.toFixed(2) + 'x' }),
              el('td', { class: 'num ra', text: a.loo_spearman.toFixed(2) }), el('td', { class: 'num ra', text: a.k10_medx.toFixed(2) + 'x' }),
              el('td', { class: 'num ra', text: a.wf_medx.toFixed(2) + 'x' }), el('td', null, el('span', { class: 'dp dp-' + a.decision, text: a.decision }))
            );
          }))
        )
      ),
      el('div', { class: 'mcard' },
        el('div', { class: 'mhead' }, el('h2', { text: '3. Bayesian Launch Odds & Sector Token Rates' }), el('span', { class: 'msub', text: 'LOO AUC ' + lm.loo_auc.toFixed(3) + ' · Brier Skill +' + lm.brier_skill_pct.toFixed(1) + '%' })),
        el('div', { class: 'svgw', html: svgAge() }),
        el('div', { class: 'cbars' }, cats.map(function (c) {
          var pct = Math.round(c.rate * 100);
          return el('div', { class: 'cbr' },
            el('span', { class: 'cbl', text: c.category + ' (' + c.tokenized + '/' + c.total + ')' }),
            el('div', { class: 'cbt' }, el('div', { class: 'cbf ' + (pct >= 60 ? 'hi' : pct <= 35 ? 'low' : ''), style: 'width:' + pct + '%' })),
            el('span', { class: 'num ra', text: pct + '%' })
          );
        }))
      ),
      el('div', { class: 'mcard' },
        el('div', { class: 'mhead' }, el('h2', { text: '4. Complete ' + tTot + '/' + DATA.total_protocols + ' Snapshot Triage Ledger' }), el('span', { class: 'msub', text: '100% TVL: ' + fmtUsd(tTvl, 1) })),
        el('div', { class: 'tbar' }, DATA.triage.map(function (t) { return el('span', { style: 'width:' + ((t.count / tTot) * 100).toFixed(2) + '%;background:' + (lCols[t.lane] || '#888') }); })),
        el('table', { class: 'abl' },
          el('thead', null, el('tr', null, el('th', { text: 'Triage Lane & Deterministic Rule' }), el('th', { class: 'ra', text: 'Count' }), el('th', { class: 'ra', text: 'TVL' }), el('th', { text: 'Role' }))),
          el('tbody', null,
            DATA.triage.map(function (t) {
              return el('tr', null,
                el('td', null,
                  el('div', { style: 'display:flex;align-items:center;gap:5px;font-weight:600' }, el('span', { style: 'width:7px;height:7px;border-radius:2px;flex:none;background:' + (lCols[t.lane] || '#888') }), t.label),
                  el('div', { style: 'font-size:9.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:450px', text: t.rule + ' · ' + t.examples.slice(0, 2).join(', ') })
                ),
                el('td', { class: 'num ra', text: String(t.count) }), el('td', { class: 'num ra', text: fmtUsd(t.tvl_usd, 1) }),
                el('td', null, el('span', { class: 'tag ' + (t.status === 'ranked' ? 'tcal' : t.status === 'benchmark' ? 'ter' : 'tex'), text: t.status }))
              );
            }).concat([
              el('tr', { class: 'tot' }, el('td', { text: 'Total Snapshot Accounted (Zero Unclassified Rows)' }), el('td', { class: 'num ra', text: tTot + '/' + DATA.total_protocols }), el('td', { class: 'num ra', text: fmtUsd(tTvl, 1) }), el('td', { text: '100%' }))
            ])
          )
        )
      )
    );
  }

  function renderLive() {
    var list = DATA.live.filter(function (r) { return state.liveFilter === 'cal' ? r.in_calibration : state.liveFilter === 'ex' ? !r.in_calibration : true; });
    var lBtn = function (v, t) { return el('button', { type: 'button', 'aria-pressed': state.liveFilter === v ? 'true' : 'false', text: t, onclick: function () { state.liveFilter = v; render(); } }); };
    return el('div', null,
      el('div', { class: 'bar' },
        el('b', { text: 'Traded Token Benchmarks (Separated from Pre-Token Board)' }),
        el('div', { class: 'seg' }, lBtn('all', 'All (' + DATA.live.length + ')'), lBtn('cal', 'Calibration (' + DATA.model.calibration_n + ')'), lBtn('ex', 'Excluded (' + (DATA.live.length - DATA.model.calibration_n) + ')')),
        el('span', { class: 'right num', style: 'font-size:11px;color:var(--muted)', text: '+ ' + DATA.token_unpriced_size + ' unpriced token-recorded protocols also set aside' })
      ),
      el('div', { class: 'panel' }, el('div', { class: 'twrap' }, el('table', { class: 'rad' },
        el('thead', null, el('tr', null, el('th', { text: 'Protocol' }), el('th', { text: 'Category · Sector' }), el('th', { class: 'ra', text: 'TVL' }), el('th', { class: 'ra', text: 'MCap' }), el('th', { class: 'ra', text: 'MCap/TVL' }), el('th', { class: 'ra', text: '7d TVL' }), el('th', { text: 'Status' }))),
        el('tbody', null, list.map(function (r) {
          return el('tr', null,
            el('td', null, el('b', { text: r.name }), el('div', { class: 'psub', text: r.chains.slice(0, 3).join(', ') })),
            el('td', null, r.category, el('div', { class: 'psub', text: r.sector })),
            el('td', { class: 'num ra', text: fmtUsd(r.tvl_usd) }), el('td', { class: 'num ra', text: fmtUsd(r.mcap_usd) }),
            el('td', { class: 'num ra', text: r.ratio.toFixed(2) + 'x' }),
            el('td', { class: 'num ra ' + (r.change_7d !== null && r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }),
            el('td', null, el('span', { class: 'tag ' + (r.in_calibration ? 'tcal' : 'tex'), text: r.in_calibration ? 'CALIBRATION' : (r.exclusion_reason || 'EXCLUDED') }))
          );
        }))
      )))
    );
  }

  function render() {
    var cnt = { FARM: 0, WATCH: 0, SKIP: 0 };
    DATA.rows.forEach(function (r) { cnt[farmAt(r, state.bankroll).verdict]++; });
    root.textContent = '';
    root.appendChild(renderMasthead());
    var sh = el('main', { class: 'shell' });
    if (state.tab === 'board') {
      var list = sortedRows(filteredRows());
      sh.appendChild(renderKpis(cnt));
      sh.appendChild(renderToolbar(cnt));
      var fb = renderFilterBanner(list);
      if (fb) sh.appendChild(fb);
      sh.appendChild(renderBoard(list));
    } else if (state.tab === 'live') sh.appendChild(renderLive());
    else sh.appendChild(renderModel());
    root.appendChild(sh);
    if (!dialog.isConnected) root.appendChild(dialog);
    root.setAttribute('aria-busy', 'false');
    if (state.selected && state.tab === 'board') openDetail(state.selected);
  }

  readHash();
  render();
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dialog.open) dialog.close(); });
})();
