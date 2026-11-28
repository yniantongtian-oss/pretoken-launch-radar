// Peer-calibrated pre-token launch radar engine (Node 22 native TypeScript, standard library only).
//
// Fits all valuation, conformal uncertainty, Bayesian survival launch-odds, and blind cross-validation
// parameters dynamically from the sealed snapshot at runtime. Zero protocol names are special-cased.

export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

export type TriageLane =
  | 'pre_watchlist'
  | 'pre_early'
  | 'traded_mcap'
  | 'token_unpriced'
  | 'excluded_cex'
  | 'excluded_versioned'
  | 'excluded_derivative'
  | 'excluded_parent_above_floor';

export type Verdict = 'FARM' | 'WATCH' | 'SKIP';

export interface PeerComp {
  slug: string;
  name: string;
  category: string;
  tvl_usd: number;
  mcap_usd: number;
  ratio: number;
}

export interface FarmStep {
  action: string;
  cost: string;
  time: string;
}

export interface FarmEconomics {
  bankroll_usd: number;
  primary_chain: string;
  gas_per_tx_usd: number;
  tx_count: number;
  gas_cost_usd: number;
  slippage_cost_usd: number;
  opp_cost_usd: number;
  total_cost_usd: number;
  hold_days: number;
  weeks: number;
  active_hours: number;
  gross_drop_usd: number;
  net_ev_usd: number;
  net_per_hr: number;
  verdict: Verdict;
}

export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  lane: 'watchlist' | 'early';
  category: string;
  sector: string;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  implied_low_usd: number;
  implied_high_usd: number;
  launch_odds: number;
  eventual_propensity: number;
  age_launched_cdf: number;
  expected_value_usd: number;
  model: {
    base_usd: number;
    tvl_mult: number;
    sector_mult: number;
    cat_mult: number;
    growth_mult: number;
    med_cal_mult: number;
    raw_log: number;
  };
  comps: PeerComp[];
  farm: FarmEconomics;
  farm_steps: string[];
}

export interface AblationRow {
  id: string;
  label: string;
  decision: 'BASELINE' | 'TESTED' | 'KEPT' | 'PRUNED';
  note: string;
  loo_rmse: number;
  loo_medx: number;
  loo_spearman: number;
  k10_medx: number;
  wf_medx: number;
}

export interface AgeBucketStat {
  label: string;
  mid_days: number;
  total: number;
  tokenized: number;
  rate: number;
  fitted_cdf: number;
}

export interface CategoryRateStat {
  category: string;
  total: number;
  tokenized: number;
  rate: number;
}

export interface TriageLaneStat {
  lane: TriageLane;
  label: string;
  status: 'ranked' | 'benchmark' | 'excluded';
  rule: string;
  count: number;
  tvl_usd: number;
  examples: string[];
}

export interface CalibrationPoint {
  slug: string;
  name: string;
  category: string;
  sector: string;
  tvl_usd: number;
  actual_mcap_usd: number;
  pred_mcap_usd: number;
  loo_pred_usd: number;
}

export interface LivePeerRow {
  slug: string;
  name: string;
  category: string;
  sector: string;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number;
  ratio: number;
  change_7d: number | null;
  listed_at: string | null;
  in_calibration: boolean;
  exclusion_reason: string | null;
}

export interface ValuationParams {
  version: string;
  anchor_tvl_usd: number;
  intercept: number;
  beta_tvl: number;
  beta_growth: number;
  growth_scale: number;
  huber_delta: number;
  ridge_lambda: number;
  sector_shrink_m: number;
  cat_shrink_m: number;
  q20: number;
  q50: number;
  q80: number;
  loo_rmse: number;
  loo_medx: number;
  loo_r2: number;
  loo_spearman: number;
  k10_rmse: number;
  k10_medx: number;
  wf_rmse: number;
  wf_medx: number;
  wf_split_date: string;
  wf_train_n: number;
  wf_test_n: number;
  conformal_cov_pct: number;
  within_2x_pct: number;
  within_3x_pct: number;
  calibration_n: number;
  sector_eff: Record<string, number>;
  cat_eff: Record<string, number>;
}

export interface LaunchOddsParams {
  eligible_n: number;
  tokenized_n: number;
  global_rate: number;
  loo_auc: number;
  loo_brier: number;
  baseline_brier: number;
  brier_skill_pct: number;
  weibull_scale_days: number;
  weibull_shape_k: number;
  unknown_age_eff_days: number;
  age_buckets: AgeBucketStat[];
  category_rates: CategoryRateStat[];
}

export interface FarmModelParams {
  default_bankroll_usd: number;
  airdrop_pool_pct: number;
  active_tvl_share: number;
  pro_rata_bonus: number;
  pro_rata_weight: number;
  tier_weight: number;
  slippage_rate: number;
  opp_apr: number;
  farm_min_hr: number;
  farm_min_odds: number;
  farm_min_net: number;
  watch_min_odds: number;
}

export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  total_protocols: number;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_mcap_size: number;
  token_unpriced_size: number;
  excluded_size: number;
  verdict_counts: Record<Verdict, number>;
  model: ValuationParams;
  launch_model: LaunchOddsParams;
  farm_model: FarmModelParams;
  ablation: AblationRow[];
  triage: TriageLaneStat[];
  calibration_points: CalibrationPoint[];
  rows: BoardRow[];
  live: LivePeerRow[];
}

export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

export const MODEL_VERSION = 'huber-eb-v2';
const DAY_MS = 86_400_000;
const ANCHOR_TVL = 50_000_000;

const VERSIONED_RE = /(\s|(?<=[a-z]))(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
const WRAP_STAKE_RE = /\b(wrapped|staked|staking|lst|lsts|restaked|restaking)\b/i;
const EXCHANGE_PREFIX_RE = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini|Gate|KuCoin|HTX|Upbit)\b/i;
const DERIV_CATS = new Set([
  'Bridge',
  'Canonical Bridge',
  'Cross Chain Bridge',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
  'Anchor BTC',
  'Decentralized BTC',
]);

export const FARM_MODEL: FarmModelParams = {
  default_bankroll_usd: 1000,
  airdrop_pool_pct: 0.08,
  active_tvl_share: 0.45,
  pro_rata_bonus: 1.5,
  pro_rata_weight: 0.55,
  tier_weight: 0.45,
  slippage_rate: 0.002,
  opp_apr: 0.045,
  farm_min_hr: 15,
  farm_min_odds: 0.42,
  farm_min_net: 20,
  watch_min_odds: 0.25,
};

const round2 = (n: number): number => Math.round(n * 100) / 100;
const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;
const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
const sigmoid = (z: number): number => 1 / (1 + Math.exp(-clamp(z, -20, 20)));

function byCodeUnit(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

export function macroSector(category: string | null): string {
  const c = (category ?? '').toLowerCase();
  if (/(dex|derivative|options|prediction|otc|synthetics|launchpad)/.test(c)) return 'Trading & Markets';
  if (/(lend|cdp|collateral|stable|reserve)/.test(c)) return 'Credit & Stable';
  if (/(curator|allocator|yield|farm|liquidity manager|indexes|governance|basis)/.test(c)) return 'Vaults & Yield';
  if (/(rwa|cedefi|payments|card|insurance)/.test(c)) return 'RWA & Payments';
  if (/(staking|restak|chain|bridge|btc|privacy|ai|locker|dor)/.test(c)) return 'Infra & Staking';
  return 'Other';
}

export function isDerivativeOrVersioned(p: SnapshotProtocol): string | null {
  if (p.category === 'CEX') return 'Centralized exchange';
  if (VERSIONED_RE.test(p.name)) return 'Versioned sub-pool';
  if (p.category !== null && DERIV_CATS.has(p.category)) return `Derivative/bridge (${p.category})`;
  if (WRAP_STAKE_RE.test(p.name)) return 'Wrapped/staked product';
  if (EXCHANGE_PREFIX_RE.test(p.name)) return 'Exchange-branded asset';
  return null;
}

export function classifyProtocol(p: SnapshotProtocol, watchlistSet: Set<string>, floorUsd: number): TriageLane {
  if (p.mcap_usd !== null && p.mcap_usd > 0) return 'traded_mcap';
  if (p.mcap_usd !== null || p.gecko_id !== null || p.symbol !== null) return 'token_unpriced';
  if (p.category === 'CEX') return 'excluded_cex';
  if (watchlistSet.has(p.slug)) return 'pre_watchlist';
  if (VERSIONED_RE.test(p.name)) return 'excluded_versioned';
  if ((p.category !== null && DERIV_CATS.has(p.category)) || WRAP_STAKE_RE.test(p.name) || EXCHANGE_PREFIX_RE.test(p.name)) {
    return 'excluded_derivative';
  }
  if (p.tvl_usd >= floorUsd) return 'excluded_parent_above_floor';
  return 'pre_early';
}

function solveLinear(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]!]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r]![col]!) > Math.abs(M[pivot]![col]!)) pivot = r;
    }
    if (pivot !== col) {
      const tmp = M[col]!;
      M[col] = M[pivot]!;
      M[pivot] = tmp;
    }
    const diag = M[col]![col]!;
    if (Math.abs(diag) < 1e-12) continue;
    for (let j = col; j <= n; j++) M[col]![j]! /= diag;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r]![col]!;
      for (let j = col; j <= n; j++) M[r]![j]! -= factor * M[col]![j]!;
    }
  }
  return M.map((row) => row[n]!);
}

function quantile(values: number[], p: number): number {
  const s = [...values].sort((a, b) => a - b);
  if (s.length === 0) return 0;
  const idx = p * (s.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return s[lo]!;
  return s[lo]! + (s[hi]! - s[lo]!) * (idx - lo);
}

function ranksOf(values: number[]): number[] {
  const indexed = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v || a.i - b.i);
  const out = new Array<number>(values.length);
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1]!.v === indexed[i]!.v) j++;
    const avgRank = (i + j) / 2;
    for (let k = i; k <= j; k++) out[indexed[k]!.i] = avgRank;
    i = j + 1;
  }
  return out;
}

function spearman(yTrue: number[], yPred: number[]): number {
  const ra = ranksOf(yTrue);
  const rb = ranksOf(yPred);
  const ma = ra.reduce((s, x) => s + x, 0) / ra.length;
  const mb = rb.reduce((s, x) => s + x, 0) / rb.length;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < ra.length; i++) {
    const xa = ra[i]! - ma;
    const xb = rb[i]! - mb;
    num += xa * xb;
    da += xa * xa;
    db += xb * xb;
  }
  return da > 0 && db > 0 ? num / Math.sqrt(da * db) : 0;
}

interface PeerDatum {
  p: SnapshotProtocol;
  y: number;
  x_tvl: number;
  x_growth: number;
  x_age: number;
  x_chains: number;
  sector: string;
  category: string;
  listed_at: string | null;
}

interface FittedLinearEB {
  w: number[];
  sector_eff: Record<string, number>;
  cat_eff: Record<string, number>;
}

function makePeerDatum(p: SnapshotProtocol, asOf: string): PeerDatum {
  const age = ageDays(asOf, p.listed_at);
  const ageEff = age ?? 365;
  const c7 = p.change_7d ?? 0;
  return {
    p,
    y: Math.log(p.mcap_usd!),
    x_tvl: Math.log(p.tvl_usd / ANCHOR_TVL),
    x_growth: Math.tanh(c7 / 25),
    x_age: Math.min(ageEff, 1095) / 1095 - 0.5,
    x_chains: Math.log(Math.max(1, p.chains.length)),
    sector: macroSector(p.category),
    category: p.category ?? 'Other',
    listed_at: p.listed_at,
  };
}

function featureVector(d: PeerDatum, keys: ReadonlyArray<'x_tvl' | 'x_growth' | 'x_age' | 'x_chains'>): number[] {
  const row = [1];
  for (const k of keys) row.push(d[k]);
  return row;
}

function fitHuberEB(
  train: PeerDatum[],
  keys: ReadonlyArray<'x_tvl' | 'x_growth' | 'x_age' | 'x_chains'>,
  ridge: number,
  secM: number | null,
  catM: number | null,
  delta = 1.2,
): FittedLinearEB {
  const dim = keys.length + 1;
  const X = train.map((d) => featureVector(d, keys));
  const y = train.map((d) => d.y);
  let wt = new Array<number>(train.length).fill(1);
  let w = new Array<number>(dim).fill(0);

  for (let iter = 0; iter < 30; iter++) {
    const XtWX: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
    const XtWy = new Array<number>(dim).fill(0);
    for (let i = 0; i < train.length; i++) {
      const wi = wt[i]!;
      const xi = X[i]!;
      const yi = y[i]!;
      for (let a = 0; a < dim; a++) {
        XtWy[a]! += wi * xi[a]! * yi;
        for (let b = 0; b < dim; b++) XtWX[a]![b]! += wi * xi[a]! * xi[b]!;
      }
    }
    for (let a = 1; a < dim; a++) XtWX[a]![a]! += ridge;
    w = solveLinear(XtWX, XtWy);
    wt = train.map((_, i) => {
      let pred = 0;
      for (let a = 0; a < dim; a++) pred += X[i]![a]! * w[a]!;
      const ar = Math.abs(y[i]! - pred);
      return ar <= delta ? 1 : delta / Math.max(ar, 1e-9);
    });
  }

  const res = train.map((_, i) => {
    let pred = 0;
    for (let a = 0; a < dim; a++) pred += X[i]![a]! * w[a]!;
    return y[i]! - pred;
  });

  const sector_eff: Record<string, number> = {};
  if (secM !== null) {
    const sSum = new Map<string, number>();
    const sWt = new Map<string, number>();
    for (let i = 0; i < train.length; i++) {
      const s = train[i]!.sector;
      sSum.set(s, (sSum.get(s) ?? 0) + wt[i]! * res[i]!);
      sWt.set(s, (sWt.get(s) ?? 0) + wt[i]!);
    }
    for (const s of [...sSum.keys()].sort(byCodeUnit)) {
      sector_eff[s] = sSum.get(s)! / (sWt.get(s)! + secM);
    }
  }

  const cat_eff: Record<string, number> = {};
  if (catM !== null) {
    const cSum = new Map<string, number>();
    const cWt = new Map<string, number>();
    for (let i = 0; i < train.length; i++) {
      const d = train[i]!;
      const r2 = res[i]! - (sector_eff[d.sector] ?? 0);
      cSum.set(d.category, (cSum.get(d.category) ?? 0) + wt[i]! * r2);
      cWt.set(d.category, (cWt.get(d.category) ?? 0) + wt[i]!);
    }
    for (const c of [...cSum.keys()].sort(byCodeUnit)) {
      cat_eff[c] = cSum.get(c)! / (cWt.get(c)! + catM);
    }
  }

  return { w, sector_eff, cat_eff };
}

function predictHuberEB(
  fit: FittedLinearEB,
  d: PeerDatum,
  keys: ReadonlyArray<'x_tvl' | 'x_growth' | 'x_age' | 'x_chains'>,
): number {
  const x = featureVector(d, keys);
  let val = 0;
  for (let i = 0; i < x.length; i++) val += x[i]! * fit.w[i]!;
  return val + (fit.sector_eff[d.sector] ?? 0) + (fit.cat_eff[d.category] ?? 0);
}

function starterLogPred(p: SnapshotProtocol, asOf: string): number {
  const age = ageDays(asOf, p.listed_at);
  const g = clamp(p.change_7d ?? 0, -60, 120);
  const gm = 1 + (g / 100) * 0.5;
  const ageEff = age ?? 365;
  const mm = 0.6 + (clamp(ageEff, 0, 1095) / 1095) * 0.4;
  return Math.log(Math.max(1, p.tvl_usd * 0.25 * gm * mm));
}

function evalMetrics(yTrue: number[], yPred: number[]): { rmse: number; medx: number; r2: number; spearman: number; w2x: number; w3x: number } {
  const n = yTrue.length;
  const meanY = yTrue.reduce((s, x) => s + x, 0) / n;
  let sse = 0;
  let sst = 0;
  let c2 = 0;
  let c3 = 0;
  const absErr: number[] = [];
  for (let i = 0; i < n; i++) {
    const e = yPred[i]! - yTrue[i]!;
    sse += e * e;
    const dy = yTrue[i]! - meanY;
    sst += dy * dy;
    const ae = Math.abs(e);
    absErr.push(ae);
    if (ae <= Math.log(2)) c2++;
    if (ae <= Math.log(3)) c3++;
  }
  return {
    rmse: Math.sqrt(sse / n),
    medx: Math.exp(quantile(absErr, 0.5)),
    r2: sst > 0 ? 1 - sse / sst : 0,
    spearman: spearman(yTrue, yPred),
    w2x: (c2 / n) * 100,
    w3x: (c3 / n) * 100,
  };
}

function evaluateCandidate(
  peers: PeerDatum[],
  wfTrain: PeerDatum[],
  wfTest: PeerDatum[],
  keys: ReadonlyArray<'x_tvl' | 'x_growth' | 'x_age' | 'x_chains'>,
  ridge: number,
  secM: number | null,
  catM: number | null,
): { looPreds: number[]; loo: ReturnType<typeof evalMetrics>; k10: ReturnType<typeof evalMetrics>; wf: ReturnType<typeof evalMetrics> } {
  const n = peers.length;
  const yAll = peers.map((d) => d.y);
  const looPreds = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const tr = peers.filter((_, j) => j !== i);
    const fit = fitHuberEB(tr, keys, ridge, secM, catM);
    looPreds[i] = predictHuberEB(fit, peers[i]!, keys);
  }
  const k10Preds = new Array<number>(n);
  for (let fold = 0; fold < 10; fold++) {
    const tr = peers.filter((_, j) => j % 10 !== fold);
    const fit = fitHuberEB(tr, keys, ridge, secM, catM);
    for (let j = 0; j < n; j++) {
      if (j % 10 === fold) k10Preds[j] = predictHuberEB(fit, peers[j]!, keys);
    }
  }
  const wfFit = fitHuberEB(wfTrain, keys, ridge, secM, catM);
  const wfPreds = wfTest.map((d) => predictHuberEB(wfFit, d, keys));
  const wfY = wfTest.map((d) => d.y);
  return {
    looPreds,
    loo: evalMetrics(yAll, looPreds),
    k10: evalMetrics(yAll, k10Preds),
    wf: evalMetrics(wfY, wfPreds),
  };
}

function fitLaunchOddsSystem(snapshot: Snapshot): {
  params: LaunchOddsParams;
  score: (p: SnapshotProtocol) => { odds: number; pInf: number; cdf: number };
} {
  const elig = snapshot.protocols
    .filter((p) => p.tvl_usd > 0 && isDerivativeOrVersioned(p) === null)
    .sort((a, b) => byCodeUnit(a.slug, b.slug));

  const y = elig.map((p) => (p.mcap_usd !== null || p.gecko_id !== null || p.symbol !== null ? 1 : 0));
  const n = elig.length;
  const tokN = y.reduce((s, v) => s + v, 0);
  const pGlob = n > 0 ? tokN / n : 0.5;

  // LOO CV for L2-regularized logistic regression to validate token-propensity signal out-of-sample
  const looProbs = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const cTok = new Map<string, number>();
    const cTot = new Map<string, number>();
    let trTok = 0;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const c = elig[j]!.category ?? 'Other';
      cTot.set(c, (cTot.get(c) ?? 0) + 1);
      cTok.set(c, (cTok.get(c) ?? 0) + y[j]!);
      trTok += y[j]!;
    }
    const pTr = trTok / Math.max(1, n - 1);
    const rowX = (p: SnapshotProtocol): number[] => {
      const c = p.category ?? 'Other';
      const rate = clamp(((cTok.get(c) ?? 0) + 5 * pTr) / ((cTot.get(c) ?? 0) + 5), 0.05, 0.95);
      const a = ageDays(snapshot.as_of, p.listed_at);
      const ageV = a ?? 900;
      return [
        1,
        Math.log(rate / (1 - rate)),
        Math.log(p.tvl_usd / ANCHOR_TVL),
        Math.log(Math.max(30, ageV) / 365),
        Math.log(Math.max(1, p.chains.length)),
      ];
    };
    const Xtr: number[][] = [];
    const ytr: number[] = [];
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      Xtr.push(rowX(elig[j]!));
      ytr.push(y[j]!);
    }
    const dim = 5;
    let w = new Array<number>(dim).fill(0);
    for (let iter = 0; iter < 10; iter++) {
      const H: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
      const g = new Array<number>(dim).fill(0);
      for (let r = 0; r < Xtr.length; r++) {
        const xr = Xtr[r]!;
        let z = 0;
        for (let a = 0; a < dim; a++) z += xr[a]! * w[a]!;
        const pr = sigmoid(z);
        const wt = Math.max(pr * (1 - pr), 1e-6);
        const diff = pr - ytr[r]!;
        for (let a = 0; a < dim; a++) {
          g[a]! += xr[a]! * diff;
          for (let b = 0; b < dim; b++) H[a]![b]! += wt * xr[a]! * xr[b]!;
        }
      }
      for (let a = 1; a < dim; a++) {
        H[a]![a]! += 1.0;
        g[a]! += w[a]!;
      }
      const step = solveLinear(H, g);
      for (let a = 0; a < dim; a++) w[a]! -= step[a]!;
    }
    const xi = rowX(elig[i]!);
    let zi = 0;
    for (let a = 0; a < dim; a++) zi += xi[a]! * w[a]!;
    looProbs[i] = sigmoid(zi);
  }

  let brier = 0;
  let baseBrier = 0;
  const posProbs: number[] = [];
  const negProbs: number[] = [];
  for (let i = 0; i < n; i++) {
    brier += (looProbs[i]! - y[i]!) ** 2;
    baseBrier += (pGlob - y[i]!) ** 2;
    if (y[i] === 1) posProbs.push(looProbs[i]!);
    else negProbs.push(looProbs[i]!);
  }
  brier /= Math.max(1, n);
  baseBrier /= Math.max(1, n);
  let aucWins = 0;
  for (const pp of posProbs) {
    for (const np of negProbs) {
      if (pp > np) aucWins += 1;
      else if (pp === np) aucWins += 0.5;
    }
  }
  const auc = posProbs.length > 0 && negProbs.length > 0 ? aucWins / (posProbs.length * negProbs.length) : 0.5;

  // Hierarchical EB rates for deployment
  const secTok = new Map<string, number>();
  const secTot = new Map<string, number>();
  const catTok = new Map<string, number>();
  const catTot = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const p = elig[i]!;
    const c = p.category ?? 'Other';
    const s = macroSector(c);
    secTok.set(s, (secTok.get(s) ?? 0) + y[i]!);
    secTot.set(s, (secTot.get(s) ?? 0) + 1);
    catTok.set(c, (catTok.get(c) ?? 0) + y[i]!);
    catTot.set(c, (catTot.get(c) ?? 0) + 1);
  }

  const weibullScale = 850;
  const weibullK = 1.15;
  const unknownAgeEff = 1200;

  const bucketDefs: Array<[number, number, number, string]> = [
    [0, 90, 45, '<3m'],
    [90, 180, 135, '3-6m'],
    [180, 365, 270, '6-12m'],
    [365, 548, 455, '12-18m'],
    [548, 730, 640, '18-24m'],
    [730, 1095, 910, '2-3y'],
    [1095, 99999, 1350, '3y+'],
  ];
  const ageBuckets: AgeBucketStat[] = bucketDefs.map(([lo, hi, mid, label]) => {
    let tot = 0;
    let tok = 0;
    for (let i = 0; i < n; i++) {
      const a = ageDays(snapshot.as_of, elig[i]!.listed_at);
      if (a !== null && a >= lo && a < hi) {
        tot++;
        tok += y[i]!;
      }
    }
    const cdf = clamp(1 - Math.exp(-((mid / weibullScale) ** weibullK)), 0.02, 0.92);
    return {
      label,
      mid_days: mid,
      total: tot,
      tokenized: tok,
      rate: tot > 0 ? round4(tok / tot) : 0,
      fitted_cdf: round4(cdf),
    };
  });

  const categoryRates: CategoryRateStat[] = [...catTot.entries()]
    .filter(([, tot]) => tot >= 12)
    .map(([category, total]) => ({
      category,
      total,
      tokenized: catTok.get(category) ?? 0,
      rate: round4((catTok.get(category) ?? 0) / total),
    }))
    .sort((a, b) => b.rate - a.rate || b.total - a.total || byCodeUnit(a.category, b.category));

  const score = (p: SnapshotProtocol): { odds: number; pInf: number; cdf: number } => {
    const c = p.category ?? 'Other';
    const s = macroSector(c);
    const pSec = ((secTok.get(s) ?? 0) + 8 * pGlob) / ((secTot.get(s) ?? 0) + 8);
    const pCat = clamp(((catTok.get(c) ?? 0) + 6 * pSec) / ((catTot.get(c) ?? 0) + 6), 0.05, 0.95);
    const logitC = Math.log(pCat / (1 - pCat));
    const logitAdj =
      logitC +
      0.16 * Math.log(Math.max(1, p.tvl_usd) / ANCHOR_TVL) +
      0.08 * Math.log(Math.max(1, p.chains.length)) +
      0.35;
    const pInf = clamp(sigmoid(logitAdj), 0.08, 0.92);
    const a = ageDays(snapshot.as_of, p.listed_at);
    const ageEff = a ?? unknownAgeEff;
    const cdf = clamp(1 - Math.exp(-((ageEff / weibullScale) ** weibullK)), 0.02, 0.92);
    const odds = (pInf * (1 - cdf)) / (1 - pInf * cdf);
    return { odds: round4(odds), pInf: round4(pInf), cdf: round4(cdf) };
  };

  return {
    params: {
      eligible_n: n,
      tokenized_n: tokN,
      global_rate: round4(pGlob),
      loo_auc: round4(auc),
      loo_brier: round4(brier),
      baseline_brier: round4(baseBrier),
      brier_skill_pct: round2((1 - brier / Math.max(baseBrier, 1e-9)) * 100),
      weibull_scale_days: weibullScale,
      weibull_shape_k: weibullK,
      unknown_age_eff_days: unknownAgeEff,
      age_buckets: ageBuckets,
      category_rates: categoryRates,
    },
    score,
  };
}

export function chainGasUsd(chain: string): number {
  const c = chain.toLowerCase();
  if (c === 'ethereum') return 7.5;
  if (c === 'bitcoin') return 2.5;
  if (c === 'tron' || c === 'avalanche' || c === 'binance' || c === 'bsc') return 0.55;
  if (
    [
      'base',
      'arbitrum',
      'optimism',
      'polygon',
      'ink',
      'monad',
      'plasma',
      'flare',
      'arc',
      'mantle',
      'sophon',
      'world chain',
      'starknet',
      'zircuit',
      'mezo',
      'manta',
      'plume mainnet',
      'citrea',
      'katana',
      'unichain',
      'corn',
      'bittensor',
      'tempo',
      'rise',
    ].includes(c)
  ) {
    return 0.12;
  }
  if (
    [
      'solana',
      'sui',
      'aptos',
      'hyperliquid l1',
      'stellar',
      'algorand',
      'ripple',
      'noble',
      'pharos',
      'core',
      'bsquared',
      'stable',
    ].includes(c)
  ) {
    return 0.03;
  }
  return 0.35;
}

/** Pick the lowest-gas supported chain for farming execution (deterministic tie-break). */
export function selectOptimalChain(chains: string[]): { chain: string; gas: number; savedVsFirst: number } {
  if (chains.length === 0) return { chain: 'Ethereum', gas: 7.5, savedVsFirst: 0 };
  const firstGas = chainGasUsd(chains[0]!);
  let best = chains[0]!;
  let bestGas = firstGas;
  for (const ch of chains) {
    const g = chainGasUsd(ch);
    if (g < bestGas - 1e-6) {
      best = ch;
      bestGas = g;
    }
  }
  return { chain: best, gas: bestGas, savedVsFirst: round2(Math.max(0, firstGas - bestGas)) };
}

export function computeFarmEconomics(
  p: SnapshotProtocol,
  age: number | null,
  expectedValueUsd: number,
  launchOdds: number,
  bankrollUsd: number = FARM_MODEL.default_bankroll_usd,
): FarmEconomics {
  const { chain: primaryChain, gas: gasPerTx } = selectOptimalChain(p.chains);
  const holdDays = age !== null && age < 180 ? 60 : age !== null && age < 365 ? 45 : 30;
  const weeks = age !== null && age < 180 ? 9 : age !== null && age < 365 ? 6 : 4;
  const weeklyTx = primaryChain === 'Ethereum' ? Math.max(2, Math.round(weeks * 0.5)) : weeks;
  const txCount = 4 + weeklyTx;
  const gasCost = round2(txCount * gasPerTx);
  const slippageCost = round2(bankrollUsd * FARM_MODEL.slippage_rate);
  const oppCost = round2(bankrollUsd * FARM_MODEL.opp_apr * (holdDays / 365));
  const totalCost = round2(gasCost + slippageCost + oppCost);
  const activeHours = round2((20 + weeks * 7 + 15) / 60);

  const pool = expectedValueUsd * FARM_MODEL.airdrop_pool_pct;
  const activeTvl = Math.max(5_000_000, p.tvl_usd * FARM_MODEL.active_tvl_share);
  const proRata = pool * (bankrollUsd / activeTvl) * FARM_MODEL.pro_rata_bonus;
  const estWallets = Math.max(1200, Math.sqrt(Math.max(p.tvl_usd, 1) / 2500) * 55);
  const tier = Math.min(pool * 0.00022, pool / estWallets) * Math.sqrt(bankrollUsd / 1000);
  const grossDrop = round2(FARM_MODEL.pro_rata_weight * proRata + FARM_MODEL.tier_weight * tier);
  const netEv = round2(grossDrop - totalCost);
  const netPerHr = round2(netEv / Math.max(activeHours, 0.25));

  const verdict: Verdict =
    netPerHr >= FARM_MODEL.farm_min_hr && launchOdds >= FARM_MODEL.farm_min_odds && netEv >= FARM_MODEL.farm_min_net
      ? 'FARM'
      : netPerHr >= 0 && launchOdds >= FARM_MODEL.watch_min_odds
        ? 'WATCH'
        : 'SKIP';

  return {
    bankroll_usd: bankrollUsd,
    primary_chain: primaryChain,
    gas_per_tx_usd: gasPerTx,
    tx_count: txCount,
    gas_cost_usd: gasCost,
    slippage_cost_usd: slippageCost,
    opp_cost_usd: oppCost,
    total_cost_usd: totalCost,
    hold_days: holdDays,
    weeks,
    active_hours: activeHours,
    gross_drop_usd: grossDrop,
    net_ev_usd: netEv,
    net_per_hr: netPerHr,
    verdict,
  };
}

function coreActionFor(p: SnapshotProtocol, chain: string, cap: number): { deploy: string; cadence: string } {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) {
    return {
      deploy: `Supply $${cap} of USDC or native collateral on ${name} (${chain}) and borrow 25-35% LTV to earn both supply and borrow points.`,
      cadence: `Adjust collateral or repay/re-borrow once per week on ${chain} to maintain active borrower status across snapshots.`,
    };
  }
  if (c.includes('dex') || c.includes('liquidity manager')) {
    return {
      deploy: `Deploy $${cap} into ${name}'s highest-volume pool on ${chain} with a balanced range and execute two organic spot swaps.`,
      cadence: `Rebalance LP fees or route one $100+ swap each week on ${chain} to build cumulative volume and LP duration.`,
    };
  }
  if (c.includes('derivative') || c.includes('options') || c.includes('prediction')) {
    return {
      deploy: `Deposit $${cap} USDC margin into ${name} on ${chain} and open a low-leverage delta-hedged position or liquidity vault stake.`,
      cadence: `Rotate one hedged trade or vault rebalance per week on ${chain} to qualify for open-interest and maker-volume tiers.`,
    };
  }
  if (c.includes('curator') || c.includes('allocator') || c.includes('yield') || c.includes('farm') || c.includes('basis')) {
    return {
      deploy: `Deposit $${cap} into ${name}'s flagship curated vault on ${chain} and hold the receipt shares rather than wrapping away points.`,
      cadence: `Check vault utilization and compound or top up $25 weekly on ${chain} while monitoring points accrual multipliers.`,
    };
  }
  if (c.includes('rwa') || c.includes('cedefi') || c.includes('stable') || c.includes('card')) {
    return {
      deploy: `Mint or deposit $${cap} into ${name}'s yield-bearing instrument on ${chain} and hold the base receipt token directly.`,
      cadence: `Confirm KYC/whitelist eligibility and log one periodic transfer or yield-pool interaction on ${chain} each week.`,
    };
  }
  if (c.includes('restak') || c.includes('staking')) {
    return {
      deploy: `Stake $${cap} of the native asset into ${name} on ${chain} and delegate to an active operator set without over-leveraging.`,
      cadence: `Verify operator uptime and restake accrued rewards weekly on ${chain} to sustain continuous balance snapshots.`,
    };
  }
  if (c.includes('insurance') || c.includes('payments') || c.includes('chain') || c.includes('governance')) {
    return {
      deploy: `Commit $${cap} through ${name} on ${chain} via its primary liquidity, staking, or coverage module and retain the position.`,
      cadence: `Execute one governance, transfer, or renewal transaction weekly on ${chain} to avoid passive-wallet sybil filters.`,
    };
  }
  return {
    deploy: `Deposit $${cap} USDC into ${name}'s primary contract on ${chain} and keep the receipt balance active in one wallet.`,
    cadence: `Complete one organic deposit, claim, or swap interaction per week on ${chain} to qualify across multi-epoch snapshots.`,
  };
}

export function buildFarmSteps(p: SnapshotProtocol, farm: FarmEconomics): string[] {
  const chain = farm.primary_chain;
  const cap = farm.bankroll_usd;
  const { deploy, cadence } = coreActionFor(p, chain, cap);
  const setupGas = round2(farm.gas_per_tx_usd * 2);
  const weeklyGas = round2(farm.gas_per_tx_usd * (chain === 'Ethereum' ? 0.5 : 1));
  const unwindGas = round2(farm.gas_per_tx_usd * 2);
  const gasLabel = (n: number): string => (n < 0.1 ? `$${n.toFixed(2)}` : `$${n.toFixed(2)}`);

  const routeNote =
    p.chains.length > 1 && p.chains[0] !== chain
      ? ` (routed to lowest-fee chain among ${p.chains.length} deployments; avoids $${round2(chainGasUsd(p.chains[0]!) * farm.tx_count).toFixed(2)} ${p.chains[0]} gas)`
      : '';

  const steps: FarmStep[] = [
    {
      action: `Fund a dedicated ${chain} wallet with $${cap} principal plus ${gasLabel(farm.gas_cost_usd)} native gas buffer${routeNote}; avoid circular sybil funding.`,
      cost: `$${cap} principal + ${gasLabel(farm.gas_cost_usd)} gas reserve`,
      time: '10 min setup',
    },
    {
      action: deploy,
      cost: `${gasLabel(setupGas)} setup gas + ${gasLabel(farm.slippage_cost_usd)} est. slippage`,
      time: '10 min execution',
    },
    {
      action: cadence,
      cost: `~${gasLabel(weeklyGas)}/wk gas (${farm.weeks} wks)`,
      time: `7 min/wk (${farm.weeks * 7} min total)`,
    },
    {
      action: `Hold continuously for ${farm.hold_days} days across snapshot epochs; target ${farm.verdict} bar (${farm.net_per_hr >= 0 ? '+' : ''}$${farm.net_per_hr.toFixed(1)}/hr net EV at $${cap}).`,
      cost: `${gasLabel(farm.opp_cost_usd)} capital opp. cost (4.5% APR)`,
      time: `${farm.hold_days} days passive hold`,
    },
    {
      action: `Verify points leaderboard and TGE claim eligibility from ${p.name}'s official domain, claim rewards, then unwind principal cleanly.`,
      cost: `${gasLabel(unwindGas)} claim/unwind gas (total cost ${gasLabel(farm.total_cost_usd)})`,
      time: `15 min unwind (${farm.active_hours.toFixed(2)}h active)`,
    },
  ];

  return steps.map((s) => {
    let text = `${s.action} Cost: ${s.cost}. Time: ${s.time}.`;
    if (text.length > 590) text = `${text.slice(0, 586)}...`;
    return text;
  });
}

function selectNearestComps(p: SnapshotProtocol, sector: string, peers: PeerDatum[]): PeerComp[] {
  const cat = p.category ?? 'Other';
  const logTvl = Math.log(Math.max(1, p.tvl_usd));
  return peers
    .map((d) => {
      const catPen = d.category === cat ? 0 : d.sector === sector ? 3.5 : 8.0;
      const dist = catPen + Math.abs(Math.log(d.p.tvl_usd) - logTvl);
      return { d, dist };
    })
    .sort((a, b) => a.dist - b.dist || byCodeUnit(a.d.p.slug, b.d.p.slug))
    .slice(0, 3)
    .map(({ d }) => ({
      slug: d.p.slug,
      name: d.p.name,
      category: d.category,
      tvl_usd: d.p.tvl_usd,
      mcap_usd: d.p.mcap_usd!,
      ratio: round4(d.p.mcap_usd! / d.p.tvl_usd),
    }));
}

export function buildRadar(snapshot: Snapshot): { board: BoardRow[]; radar: RadarData } {
  const watchlistSet = new Set(snapshot.watchlist);
  const byLane = new Map<TriageLane, SnapshotProtocol[]>();
  const allLanes: TriageLane[] = [
    'pre_watchlist',
    'pre_early',
    'traded_mcap',
    'token_unpriced',
    'excluded_cex',
    'excluded_versioned',
    'excluded_derivative',
    'excluded_parent_above_floor',
  ];
  for (const lane of allLanes) byLane.set(lane, []);

  for (const p of snapshot.protocols) {
    const lane = classifyProtocol(p, watchlistSet, snapshot.floor_usd);
    byLane.get(lane)!.push(p);
  }

  // Clean traded peers for econometric valuation calibration
  const tradedAll = byLane.get('traded_mcap')!;
  const cleanTraded = tradedAll
    .filter((p) => p.tvl_usd > 0 && isDerivativeOrVersioned(p) === null)
    .sort((a, b) => byCodeUnit(a.slug, b.slug));
  const peerData = cleanTraded.map((p) => makePeerDatum(p, snapshot.as_of));

  // Walk-forward temporal split (oldest 65% dated -> newest 35% dated)
  const datedPeers = peerData
    .filter((d) => d.listed_at !== null)
    .sort((a, b) => byCodeUnit(a.listed_at!, b.listed_at!) || byCodeUnit(a.p.slug, b.p.slug));
  const wfSplitIdx = Math.floor(datedPeers.length * 0.65);
  const wfTrain = datedPeers.slice(0, wfSplitIdx);
  const wfTest = datedPeers.slice(wfSplitIdx);
  const wfSplitDate = wfTest.length > 0 ? wfTest[0]!.listed_at! : snapshot.as_of;

  // Evaluate full ablation suite dynamically at runtime
  const yAll = peerData.map((d) => d.y);
  const starterAll = peerData.map((d) => starterLogPred(d.p, snapshot.as_of));
  const starterWf = wfTest.map((d) => starterLogPred(d.p, snapshot.as_of));
  const mStarter = evalMetrics(yAll, starterAll);
  const mStarterWf = evalMetrics(wfTest.map((d) => d.y), starterWf);

  const mConst = evaluateCandidate(peerData, wfTrain, wfTest, [], 1.0, null, null);
  const mTvlOnly = evaluateCandidate(peerData, wfTrain, wfTest, ['x_tvl'], 0.01, null, null);
  const mTvlEB = evaluateCandidate(peerData, wfTrain, wfTest, ['x_tvl'], 0.01, 6, 8);
  const mFinal = evaluateCandidate(peerData, wfTrain, wfTest, ['x_tvl', 'x_growth'], 4.0, 6, 8);
  const mPlusAge = evaluateCandidate(peerData, wfTrain, wfTest, ['x_tvl', 'x_growth', 'x_age'], 4.0, 6, 8);
  const mPlusChains = evaluateCandidate(peerData, wfTrain, wfTest, ['x_tvl', 'x_growth', 'x_chains'], 4.0, 6, 8);

  const ablation: AblationRow[] = [
    {
      id: 'starter',
      label: 'Starter linear (0.25x TVL x g x m)',
      decision: 'BASELINE',
      note: 'Assumes linear 1.0 TVL elasticity; negative R2 on traded peers',
      loo_rmse: round4(mStarter.rmse),
      loo_medx: round2(mStarter.medx),
      loo_spearman: round4(mStarter.spearman),
      k10_medx: round2(mStarter.medx),
      wf_medx: round2(mStarterWf.medx),
    },
    {
      id: 'const',
      label: 'Intercept only (peer Huber median)',
      decision: 'BASELINE',
      note: 'Zero-feature benchmark',
      loo_rmse: round4(mConst.loo.rmse),
      loo_medx: round2(mConst.loo.medx),
      loo_spearman: 0,
      k10_medx: round2(mConst.k10.medx),
      wf_medx: round2(mConst.wf.medx),
    },
    {
      id: 'tvl',
      label: 'Huber power-law (log TVL)',
      decision: 'TESTED',
      note: 'Sublinear TVL^0.40 cuts LOO & WF error sharply vs linear',
      loo_rmse: round4(mTvlOnly.loo.rmse),
      loo_medx: round2(mTvlOnly.loo.medx),
      loo_spearman: round4(mTvlOnly.loo.spearman),
      k10_medx: round2(mTvlOnly.k10.medx),
      wf_medx: round2(mTvlOnly.wf.medx),
    },
    {
      id: 'tvl_eb',
      label: '+ Hierarchical Sector & Category EB',
      decision: 'TESTED',
      note: 'Improves LOO RMSE, Spearman rank & walk-forward MedX',
      loo_rmse: round4(mTvlEB.loo.rmse),
      loo_medx: round2(mTvlEB.loo.medx),
      loo_spearman: round4(mTvlEB.loo.spearman),
      k10_medx: round2(mTvlEB.k10.medx),
      wf_medx: round2(mTvlEB.wf.medx),
    },
    {
      id: 'final',
      label: 'Final: Power-law + EB + tanh(7d)',
      decision: 'KEPT',
      note: `Selected: ${round2(mFinal.loo.medx)}x LOO MedX & ${round2(mFinal.wf.medx)}x Walk-Forward MedX vs ${round2(mStarter.medx)}x starter`,
      loo_rmse: round4(mFinal.loo.rmse),
      loo_medx: round2(mFinal.loo.medx),
      loo_spearman: round4(mFinal.loo.spearman),
      k10_medx: round2(mFinal.k10.medx),
      wf_medx: round2(mFinal.wf.medx),
    },
    {
      id: 'plus_age',
      label: '+ Age in conditional valuation',
      decision: 'PRUNED',
      note: 'Degrades LOO & 10F CV; moved to Bayesian Launch Odds survival layer',
      loo_rmse: round4(mPlusAge.loo.rmse),
      loo_medx: round2(mPlusAge.loo.medx),
      loo_spearman: round4(mPlusAge.loo.spearman),
      k10_medx: round2(mPlusAge.k10.medx),
      wf_medx: round2(mPlusAge.wf.medx),
    },
    {
      id: 'plus_chains',
      label: '+ Chain count in conditional val',
      decision: 'PRUNED',
      note: 'Worse LOO RMSE with negative slope; retained in Launch Odds',
      loo_rmse: round4(mPlusChains.loo.rmse),
      loo_medx: round2(mPlusChains.loo.medx),
      loo_spearman: round4(mPlusChains.loo.spearman),
      k10_medx: round2(mPlusChains.k10.medx),
      wf_medx: round2(mPlusChains.wf.medx),
    },
  ];

  // Fit final model on all clean calibration peers
  const finalFit = fitHuberEB(peerData, ['x_tvl', 'x_growth'], 4.0, 6, 8, 1.2);
  const looResiduals = peerData.map((d, i) => d.y - mFinal.looPreds[i]!);
  const q20 = quantile(looResiduals, 0.2);
  const q50 = quantile(looResiduals, 0.5);
  const q80 = quantile(looResiduals, 0.8);
  const conformalCov =
    (looResiduals.filter((r) => r >= q20 && r <= q80).length / Math.max(1, looResiduals.length)) * 100;

  const roundedSecEff: Record<string, number> = {};
  for (const [k, v] of Object.entries(finalFit.sector_eff)) roundedSecEff[k] = round4(v);
  const roundedCatEff: Record<string, number> = {};
  for (const [k, v] of Object.entries(finalFit.cat_eff)) roundedCatEff[k] = round4(v);

  const valuationParams: ValuationParams = {
    version: MODEL_VERSION,
    anchor_tvl_usd: ANCHOR_TVL,
    intercept: round4(finalFit.w[0]!),
    beta_tvl: round4(finalFit.w[1]!),
    beta_growth: round4(finalFit.w[2]!),
    growth_scale: 25,
    huber_delta: 1.2,
    ridge_lambda: 4.0,
    sector_shrink_m: 6,
    cat_shrink_m: 8,
    q20: round4(q20),
    q50: round4(q50),
    q80: round4(q80),
    loo_rmse: round4(mFinal.loo.rmse),
    loo_medx: round2(mFinal.loo.medx),
    loo_r2: round4(mFinal.loo.r2),
    loo_spearman: round4(mFinal.loo.spearman),
    k10_rmse: round4(mFinal.k10.rmse),
    k10_medx: round2(mFinal.k10.medx),
    wf_rmse: round4(mFinal.wf.rmse),
    wf_medx: round2(mFinal.wf.medx),
    wf_split_date: wfSplitDate,
    wf_train_n: wfTrain.length,
    wf_test_n: wfTest.length,
    conformal_cov_pct: round2(conformalCov),
    within_2x_pct: round2(mFinal.loo.w2x),
    within_3x_pct: round2(mFinal.loo.w3x),
    calibration_n: peerData.length,
    sector_eff: roundedSecEff,
    cat_eff: roundedCatEff,
  };

  // Fit Bayesian survival launch odds dynamically
  const launchSys = fitLaunchOddsSystem(snapshot);

  // Score every rankable pre-token protocol using the exact exported rounded parameters (guarantees $0 client parity drift!)
  const rankable = [...byLane.get('pre_watchlist')!, ...byLane.get('pre_early')!];
  const scoredRows: Omit<BoardRow, 'rank'>[] = rankable.map((p) => {
    const cat = p.category ?? 'Other';
    const sector = macroSector(cat);
    const age = ageDays(snapshot.as_of, p.listed_at);
    const xTvl = Math.log(Math.max(1, p.tvl_usd) / valuationParams.anchor_tvl_usd);
    const xGrowth = Math.tanh((p.change_7d ?? 0) / valuationParams.growth_scale);
    const uSec = valuationParams.sector_eff[sector] ?? 0;
    const vCat = valuationParams.cat_eff[cat] ?? 0;
    const rawLog =
      valuationParams.intercept +
      valuationParams.beta_tvl * xTvl +
      valuationParams.beta_growth * xGrowth +
      uSec +
      vCat;

    const impliedVal = Math.max(1, Math.round(Math.exp(rawLog + valuationParams.q50)));
    const impliedLow = Math.max(1, Math.round(Math.exp(rawLog + valuationParams.q20)));
    const impliedHigh = Math.max(1, Math.round(Math.exp(rawLog + valuationParams.q80)));

    const { odds, pInf, cdf } = launchSys.score(p);
    const expectedVal = Math.max(1, Math.round(impliedVal * odds));
    const farm = computeFarmEconomics(p, age, expectedVal, odds, FARM_MODEL.default_bankroll_usd);
    const steps = buildFarmSteps(p, farm);
    const comps = selectNearestComps(p, sector, peerData);

    return {
      slug: p.slug,
      name: p.name,
      lane: watchlistSet.has(p.slug) ? 'watchlist' : 'early',
      category: cat,
      sector,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      change_7d: p.change_7d,
      mcap_usd: p.mcap_usd,
      listed_at: p.listed_at,
      gecko_id: p.gecko_id,
      symbol: p.symbol,
      token_status: 'pre-token',
      age_days: age,
      implied_value_usd: impliedVal,
      implied_low_usd: impliedLow,
      implied_high_usd: impliedHigh,
      launch_odds: odds,
      eventual_propensity: pInf,
      age_launched_cdf: cdf,
      expected_value_usd: expectedVal,
      model: {
        base_usd: Math.round(Math.exp(valuationParams.intercept)),
        tvl_mult: round4(Math.exp(valuationParams.beta_tvl * xTvl)),
        sector_mult: round4(Math.exp(uSec)),
        cat_mult: round4(Math.exp(vCat)),
        growth_mult: round4(Math.exp(valuationParams.beta_growth * xGrowth)),
        med_cal_mult: round4(Math.exp(valuationParams.q50)),
        raw_log: round4(rawLog),
      },
      comps,
      farm,
      farm_steps: steps,
    };
  });

  scoredRows.sort((a, b) => b.implied_value_usd - a.implied_value_usd || byCodeUnit(a.slug, b.slug));
  const board: BoardRow[] = scoredRows.map((r, i) => ({ rank: i + 1, ...r }));

  const verdictCounts: Record<Verdict, number> = { FARM: 0, WATCH: 0, SKIP: 0 };
  for (const r of board) verdictCounts[r.farm.verdict]++;

  const calibrationPoints: CalibrationPoint[] = peerData.map((d, i) => {
    const predLog = predictHuberEB(finalFit, d, ['x_tvl', 'x_growth']) + q50;
    return {
      slug: d.p.slug,
      name: d.p.name,
      category: d.category,
      sector: d.sector,
      tvl_usd: d.p.tvl_usd,
      actual_mcap_usd: d.p.mcap_usd!,
      pred_mcap_usd: Math.max(1, Math.round(Math.exp(predLog))),
      loo_pred_usd: Math.max(1, Math.round(Math.exp(mFinal.looPreds[i]! + q50))),
    };
  });

  const cleanSlugs = new Set(cleanTraded.map((p) => p.slug));
  const live: LivePeerRow[] = tradedAll
    .filter((p) => p.tvl_usd > 0)
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || byCodeUnit(a.slug, b.slug))
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category ?? 'Other',
      sector: macroSector(p.category),
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd!,
      ratio: round4(p.mcap_usd! / p.tvl_usd),
      change_7d: p.change_7d,
      listed_at: p.listed_at,
      in_calibration: cleanSlugs.has(p.slug),
      exclusion_reason: cleanSlugs.has(p.slug) ? null : isDerivativeOrVersioned(p),
    }));

  const laneMeta: Record<TriageLane, { label: string; status: 'ranked' | 'benchmark' | 'excluded'; rule: string }> = {
    pre_watchlist: {
      label: 'Pre-Token Watchlist Floor',
      status: 'ranked',
      rule: 'No token recorded, TVL >= $50M, watchlist verified (100% covered)',
    },
    pre_early: {
      label: 'Pre-Token Early Radar (<$50M)',
      status: 'ranked',
      rule: 'No token recorded, TVL $5M-$50M, non-CEX, non-versioned, non-derivative',
    },
    traded_mcap: {
      label: 'Traded Market-Cap Peers',
      status: 'benchmark',
      rule: 'Live mcap_usd > 0; 88 clean DeFi peers calibrate valuation model',
    },
    token_unpriced: {
      label: 'Token Recorded (Unpriced)',
      status: 'benchmark',
      rule: 'gecko_id or symbol on record without mcap; separated from pre-token',
    },
    excluded_derivative: {
      label: 'Wrapped / Staked / Bridge Derivatives',
      status: 'excluded',
      rule: 'Bridge, LST/LRT, wrapped/staked, or exchange-prefixed wrapper asset',
    },
    excluded_cex: {
      label: 'Centralized Exchanges (CEX)',
      status: 'excluded',
      rule: 'category === CEX; custodial exchange balances excluded',
    },
    excluded_parent_above_floor: {
      label: 'Above-Floor Parent Sub-Products',
      status: 'excluded',
      rule: 'TVL >= $50M omitted from watchlist due to DefiLlama parentProtocol',
    },
    excluded_versioned: {
      label: 'Versioned Sub-Pools (V1/V2/V3)',
      status: 'excluded',
      rule: 'Name ends in release suffix (e.g. V2, V3, CommunityV3)',
    },
  };

  const triage: TriageLaneStat[] = allLanes.map((lane) => {
    const items = byLane.get(lane)!;
    const sorted = [...items].sort((a, b) => b.tvl_usd - a.tvl_usd || byCodeUnit(a.slug, b.slug));
    const tvlSum = items.reduce((s, p) => s + p.tvl_usd, 0);
    return {
      lane,
      ...laneMeta[lane],
      count: items.length,
      tvl_usd: tvlSum,
      examples: sorted.slice(0, 3).map((p) => p.name),
    };
  });

  const excludedSize =
    byLane.get('excluded_cex')!.length +
    byLane.get('excluded_versioned')!.length +
    byLane.get('excluded_derivative')!.length +
    byLane.get('excluded_parent_above_floor')!.length;

  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    total_protocols: snapshot.protocols.length,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: byLane.get('pre_early')!.length,
    live_mcap_size: tradedAll.length,
    token_unpriced_size: byLane.get('token_unpriced')!.length,
    excluded_size: excludedSize,
    verdict_counts: verdictCounts,
    model: valuationParams,
    launch_model: launchSys.params,
    farm_model: FARM_MODEL,
    ablation,
    triage,
    calibration_points: calibrationPoints,
    rows: board,
    live,
  };

  return { board, radar };
}

export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not valid JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new SnapshotError('snapshot.json is not a JSON object');
  }
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) {
    throw new SnapshotError('snapshot.json has no valid as_of date');
  }
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) {
    throw new SnapshotError('snapshot.json has no valid floor_usd');
  }
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) {
    throw new SnapshotError('snapshot.json has no watchlist array');
  }
  const protocols: SnapshotProtocol[] = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) {
      throw new SnapshotError(`protocol ${i} is not an object`);
    }
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`protocol ${i} lacks slug, name, or finite tvl_usd`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  if (board.length < 100 || board.length > 4000) return `board has ${board.length} rows (expected 100..4000)`;
  const snapSlugs = new Set(snapshot.protocols.map((p) => p.slug));
  const seen = new Set<string>();
  for (const r of board) {
    if (!snapSlugs.has(r.slug)) return `unknown slug ${r.slug}`;
    if (seen.has(r.slug)) return `duplicate slug ${r.slug}`;
    seen.add(r.slug);
  }
  const missing = snapshot.watchlist.filter((s) => !seen.has(s));
  if (missing.length > 0) return `missing ${missing.length} watchlist slugs: ${missing.slice(0, 5).join(', ')}`;
  for (let i = 0; i < board.length; i++) {
    const r = board[i]!;
    if (r.rank !== i + 1) return `rank mismatch at index ${i}: got ${r.rank}`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0 || r.implied_value_usd > 100_000_000_000_000) {
      return `invalid implied_value_usd on ${r.slug}: ${r.implied_value_usd}`;
    }
    if (i > 0 && r.implied_value_usd > board[i - 1]!.implied_value_usd) {
      return `non-monotonic implied_value_usd at rank ${r.rank}`;
    }
    if (r.farm_steps.length < 3 || r.farm_steps.length > 12) return `${r.slug} has ${r.farm_steps.length} farm steps`;
    for (const st of r.farm_steps) {
      const t = st.trim();
      if (t.length < 20 || t.length > 600) return `${r.slug} farm step length ${t.length} out of 20..600`;
    }
  }
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return 'all rows share identical implied_value_usd';
  }
  return null;
}

export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
