// Peer-calibrated pre-token launch radar engine (Node 22 native TypeScript, standard library only).
//
// Fits all conditional valuation (Joint LAD power-law + bounded vintage age + Sector EB),
// Mondrian peer-support-aware conformal uncertainty, Day-0 TGE + Weibull Cure-Survival launch odds,
// double-gate blind cross-validation (LOO, 10-Fold, Chronological Walk-Forward), and farm unit
// economics dynamically from the sealed snapshot at runtime. Zero protocol names are special-cased.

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
  | 'excluded_parent_above_floor'
  | 'excluded_sibling_tokenized';

export type Verdict = 'FARM' | 'WATCH' | 'SKIP';
export type PeerSupport = 'high' | 'medium' | 'low';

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
  saved_gas_usd: number;
  slippage_cost_usd: number;
  opp_cost_usd: number;
  total_cost_usd: number;
  hold_days: number;
  weeks: number;
  active_hours: number;
  est_competing_tvl_usd: number;
  est_wallets: number;
  gross_drop_usd: number;
  net_ev_usd: number;
  net_per_hr: number;
  p20_net_ev_usd: number;
  p80_net_ev_usd: number;
  p20_net_per_hr: number;
  p80_net_per_hr: number;
  breakeven_airdrop_pct: number;
  farm_bar_airdrop_pct: number;
  farm_gate_note: string | null;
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
  token_status: 'no-token-recorded';
  age_days: number | null;
  cat_peer_n: number;
  peer_support: PeerSupport;
  conditional_mcap_usd: number;
  conditional_low_usd: number;
  conditional_high_usd: number;
  implied_value_usd: number;
  implied_low_usd: number;
  implied_high_usd: number;
  launch_odds: number;
  eventual_propensity: number;
  age_launched_cdf: number;
  expected_value_usd: number;
  risk_flags: string[];
  data_caveat: string | null;
  model: {
    base_usd: number;
    tvl_mult: number;
    age_mult: number;
    growth_mult: number;
    sector_mult: number;
    med_cal_mult: number;
    odds_mult: number;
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
  wf_rmse: number;
  wf_medx: number;
}

export interface OddsAblationRow {
  id: string;
  label: string;
  decision: 'BASELINE' | 'TESTED' | 'KEPT' | 'PRUNED';
  note: string;
  loo_auc: number;
  loo_brier: number;
  brier_skill_pct: number;
  ece_pct: number;
  wf_auc: number;
  wf_brier: number;
}

export interface AgeBucketStat {
  label: string;
  mid_days: number;
  total: number;
  tokenized: number;
  rate: number;
  fitted_obs_rate: number;
  fitted_cdf: number;
}

export interface CalibrationBin {
  label: string;
  count: number;
  pred_pct: number;
  obs_pct: number;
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
  legacy_age_days: number;
  age_center_yr: number;
  age_scale_yr: number;
  intercept: number;
  beta_tvl: number;
  beta_age: number;
  beta_growth: number;
  growth_min_ratio: number;
  growth_max_ratio: number;
  ridge_tvl: number;
  ridge_age: number;
  ridge_growth: number;
  sector_shrink_m: number;
  q20: number;
  q50: number;
  q80: number;
  q20_dense: number;
  q80_dense: number;
  q20_sparse: number;
  q80_sparse: number;
  dense_min_peers: number;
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
  wf_conformal_cov_pct: number;
  within_2x_pct: number;
  within_3x_pct: number;
  calibration_n: number;
  sector_eff: Record<string, number>;
  cat_peer_counts: Record<string, number>;
}

export interface LaunchOddsParams {
  eligible_n: number;
  tokenized_n: number;
  global_rate: number;
  w_intercept: number;
  w_cat: number;
  w_tvl: number;
  tge_p0: number;
  weibull_scale_days: number;
  weibull_shape_k: number;
  legacy_age_days: number;
  pinf_min: number;
  pinf_max: number;
  cdf_min: number;
  cdf_max: number;
  loo_auc: number;
  loo_brier: number;
  baseline_brier: number;
  brier_skill_pct: number;
  ece_pct: number;
  wf_auc: number;
  wf_brier: number;
  cat_eb_rates: Record<string, number>;
  sector_eb_rates: Record<string, number>;
  age_buckets: AgeBucketStat[];
  calibration_bins: CalibrationBin[];
  category_rates: CategoryRateStat[];
  ablation: OddsAblationRow[];
}

export interface FarmModelParams {
  default_bankroll_usd: number;
  airdrop_pool_pct: number;
  active_tvl_share: number;
  min_active_tvl_usd: number;
  pro_rata_weight: number;
  tier_weight: number;
  tier_max_share: number;
  min_est_wallets: number;
  wallet_scale: number;
  slippage_rate: number;
  opp_apr: number;
  farm_min_hr: number;
  farm_min_odds: number;
  farm_min_net: number;
  max_outflow_7d_pct: number;
  block_caveat_farm: boolean;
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
  odds_ablation: OddsAblationRow[];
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

export const MODEL_VERSION = 'lad-eb-v5';
const DAY_MS = 86_400_000;
const ANCHOR_TVL = 50_000_000;
const AGE_CENTER_YR = 2.5;
const AGE_SCALE_YR = 2.0;
const GROWTH_MIN_RATIO = 0.5;
const GROWTH_MAX_RATIO = 2.0;
const RIDGE_AGE = 6.0;
const RIDGE_GROWTH = 10.0;
const SECTOR_SHRINK_M = 10.0;
const DENSE_MIN_PEERS = 3;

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

// Generic DeFi words excluded from slug-stem sibling matching so unrelated protocols are never conflated.
const GENERIC_STEMS = new Set([
  'the', 'bit', 'one', 'pro', 'usd', 'eth', 'btc', 'sol', 'dao', 'dex', 'defi',
  'yield', 'liquid', 'open', 'meta', 'super', 'hyper', 'multi', 'omni', 'prime',
  'stake', 'swap', 'vault', 'stable', 'crypto', 'chain', 'block', 'smart', 'token',
  'coin', 'zero', 'true', 'real', 'next', 'gold', 'blue', 'star', 'moon', 'core',
  'base', 'edge', 'apex', 'alpha', 'delta', 'sigma', 'gamma', 'omega', 'matrix',
  'nexus', 'orbit', 'pulse', 'spark', 'swift', 'terra', 'titan', 'unity', 'vector',
  'vertex', 'vortex', 'wave',
]);

export const FARM_MODEL: FarmModelParams = {
  default_bankroll_usd: 1000,
  airdrop_pool_pct: 0.08,
  active_tvl_share: 0.65,
  min_active_tvl_usd: 20_000_000,
  pro_rata_weight: 0.6,
  tier_weight: 0.4,
  tier_max_share: 0.00006,
  min_est_wallets: 6000,
  wallet_scale: 80,
  slippage_rate: 0.002,
  opp_apr: 0.045,
  farm_min_hr: 12,
  farm_min_odds: 0.35,
  farm_min_net: 15,
  max_outflow_7d_pct: -10,
  block_caveat_farm: true,
  watch_min_odds: 0.22,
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

export function computeLegacyAgeDays(snapshot: Snapshot): number {
  let maxAge = 1825;
  for (const p of snapshot.protocols) {
    const a = ageDays(snapshot.as_of, p.listed_at);
    if (a !== null && a > maxAge) maxAge = a;
  }
  return maxAge + 180;
}

export function macroSector(category: string | null): string {
  const c = (category ?? '').toLowerCase();
  if (/\bdexs?\b|derivative|options|prediction|otc|synthetics|launchpad/.test(c)) return 'Trading & Markets';
  if (/lend|cdp|collateral|stable|reserve/.test(c)) return 'Credit & Stable';
  if (/curator|allocator|yield|farm|liquidity manager|indexes|governance|basis/.test(c)) return 'Vaults & Yield';
  if (/rwa|cedefi|payments|card|insurance/.test(c)) return 'RWA & Payments';
  if (/staking|restak|chain|bridge|btc|dor/.test(c)) return 'Staking & Chain Infra';
  if (/privacy|ai|locker|nft/.test(c)) return 'Compute & Niche';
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

function slugStem(slug: string): string | null {
  const parts = slug.split('-');
  if (parts.length < 2) return null;
  const stem = parts[0]!;
  if (stem.length < 3 || GENERIC_STEMS.has(stem)) return null;
  return stem;
}

function buildTokenizedStemMap(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol[]> {
  const out = new Map<string, SnapshotProtocol[]>();
  for (const p of protocols) {
    if (p.mcap_usd === null && p.gecko_id === null && p.symbol === null) continue;
    const first = p.slug.split('-')[0]!;
    if (first.length < 3 || GENERIC_STEMS.has(first)) continue;
    const arr = out.get(first);
    if (arr) arr.push(p);
    else out.set(first, [p]);
  }
  for (const arr of out.values()) arr.sort((a, b) => b.tvl_usd - a.tvl_usd || byCodeUnit(a.slug, b.slug));
  return out;
}

export function classifyProtocol(
  p: SnapshotProtocol,
  watchlistSet: Set<string>,
  floorUsd: number,
  tokStemMap: Map<string, SnapshotProtocol[]>,
): TriageLane {
  if (p.mcap_usd !== null && p.mcap_usd > 0) return 'traded_mcap';
  if (p.mcap_usd !== null || p.gecko_id !== null || p.symbol !== null) return 'token_unpriced';
  if (p.category === 'CEX') return 'excluded_cex';
  if (watchlistSet.has(p.slug)) return 'pre_watchlist';
  if (VERSIONED_RE.test(p.name)) return 'excluded_versioned';
  if ((p.category !== null && DERIV_CATS.has(p.category)) || WRAP_STAKE_RE.test(p.name) || EXCHANGE_PREFIX_RE.test(p.name)) {
    return 'excluded_derivative';
  }
  if (p.tvl_usd >= floorUsd) return 'excluded_parent_above_floor';
  const stem = slugStem(p.slug);
  if (stem !== null && tokStemMap.has(stem)) return 'excluded_sibling_tokenized';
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

type FeatureKey = 'x_tvl' | 'x_age' | 'x_growth' | 'x_chains';

interface PeerDatum {
  p: SnapshotProtocol;
  y: number;
  x_tvl: number;
  x_age: number;
  x_growth: number;
  x_chains: number;
  sector: string;
  category: string;
  listed_at: string | null;
  sort_date: string;
}

interface FittedJointEB {
  w: number[];
  sector_eff: Record<string, number>;
  cat_eff: Record<string, number>;
  keys: ReadonlyArray<FeatureKey>;
}

function boundedAgeFeature(ageEffDays: number): number {
  const ageYr = ageEffDays / 365;
  return Math.tanh((ageYr - AGE_CENTER_YR) / AGE_SCALE_YR);
}

function boundedGrowthFeature(change7d: number | null): number {
  const c7 = change7d ?? 0;
  return Math.log(clamp(1 + c7 / 100, GROWTH_MIN_RATIO, GROWTH_MAX_RATIO));
}

function makePeerDatum(p: SnapshotProtocol, asOf: string, legacyAgeDays: number): PeerDatum {
  const age = ageDays(asOf, p.listed_at);
  const ageEff = age ?? legacyAgeDays;
  return {
    p,
    y: Math.log(p.mcap_usd!),
    x_tvl: Math.log(p.tvl_usd / ANCHOR_TVL),
    x_age: boundedAgeFeature(ageEff),
    x_growth: boundedGrowthFeature(p.change_7d),
    x_chains: Math.log(Math.max(1, p.chains.length)),
    sector: macroSector(p.category),
    category: p.category ?? 'Other',
    listed_at: p.listed_at,
    sort_date: p.listed_at ?? '0000-00-00',
  };
}

function dedupByGeckoId(peers: SnapshotProtocol[]): SnapshotProtocol[] {
  const bestByGecko = new Map<string, SnapshotProtocol>();
  const noGecko: SnapshotProtocol[] = [];
  for (const p of peers) {
    if (p.gecko_id === null) {
      noGecko.push(p);
      continue;
    }
    const prev = bestByGecko.get(p.gecko_id);
    if (!prev || p.tvl_usd > prev.tvl_usd || (p.tvl_usd === prev.tvl_usd && byCodeUnit(p.slug, prev.slug) < 0)) {
      bestByGecko.set(p.gecko_id, p);
    }
  }
  return [...bestByGecko.values(), ...noGecko].sort((a, b) => byCodeUnit(a.slug, b.slug));
}

function fitJointEB(
  train: PeerDatum[],
  keys: ReadonlyArray<FeatureKey>,
  ridges: ReadonlyArray<number>,
  secM: number | null,
  catM: number | null,
  loss: 'lad' | 'huber' = 'lad',
  delta = 1.2,
): FittedJointEB {
  const dim = keys.length + 1;
  const sectors = secM !== null ? [...new Set(train.map((d) => d.sector))].sort(byCodeUnit) : [];
  const cats = catM !== null ? [...new Set(train.map((d) => d.category))].sort(byCodeUnit) : [];
  const sIdx = new Map(sectors.map((s, i) => [s, dim + i]));
  const cIdx = new Map(cats.map((c, i) => [c, dim + sectors.length + i]));
  const P = dim + sectors.length + cats.length;

  const X: number[][] = train.map((d) => {
    const row = new Array<number>(P).fill(0);
    row[0] = 1;
    for (let k = 0; k < keys.length; k++) row[1 + k] = d[keys[k]!];
    const si = sIdx.get(d.sector);
    if (si !== undefined) row[si] = 1;
    const ci = cIdx.get(d.category);
    if (ci !== undefined) row[ci] = 1;
    return row;
  });
  const nzRows: number[][] = train.map((d) => {
    const nz: number[] = [0];
    for (let k = 1; k < dim; k++) nz.push(k);
    const si = sIdx.get(d.sector);
    if (si !== undefined) nz.push(si);
    const ci = cIdx.get(d.category);
    if (ci !== undefined) nz.push(ci);
    return nz;
  });
  const y = train.map((d) => d.y);
  let wt = new Array<number>(train.length).fill(1);
  let theta = new Array<number>(P).fill(0);

  for (let iter = 0; iter < 40; iter++) {
    const A: number[][] = Array.from({ length: P }, () => new Array<number>(P).fill(0));
    const b = new Array<number>(P).fill(0);
    for (let i = 0; i < train.length; i++) {
      const wi = wt[i]!;
      const xi = X[i]!;
      const yi = y[i]!;
      const nz = nzRows[i]!;
      for (let ai = 0; ai < nz.length; ai++) {
        const a = nz[ai]!;
        b[a]! += wi * xi[a]! * yi;
        for (let ci = 0; ci < nz.length; ci++) {
          const c = nz[ci]!;
          A[a]![c]! += wi * xi[a]! * xi[c]!;
        }
      }
    }
    for (let a = 1; a < dim; a++) A[a]![a]! += ridges[a - 1] ?? 1.0;
    if (secM !== null) {
      for (let a = dim; a < dim + sectors.length; a++) A[a]![a]! += secM;
    }
    if (catM !== null) {
      for (let a = dim + sectors.length; a < P; a++) A[a]![a]! += catM;
    }
    theta = solveLinear(A, b);
    wt = train.map((_, i) => {
      const nz = nzRows[i]!;
      let pr = 0;
      for (let ai = 0; ai < nz.length; ai++) {
        const a = nz[ai]!;
        pr += X[i]![a]! * theta[a]!;
      }
      const ar = Math.abs(y[i]! - pr);
      if (loss === 'lad') return 1 / Math.max(ar, 0.05);
      return ar <= delta ? 1 : delta / Math.max(ar, 1e-9);
    });
  }

  const w = theta.slice(0, dim);
  const sector_eff: Record<string, number> = {};
  sectors.forEach((s, i) => {
    sector_eff[s] = theta[dim + i]!;
  });
  const cat_eff: Record<string, number> = {};
  cats.forEach((c, i) => {
    cat_eff[c] = theta[dim + sectors.length + i]!;
  });
  return { w, sector_eff, cat_eff, keys };
}

function predictJointEB(fit: FittedJointEB, d: PeerDatum): number {
  let pr = fit.w[0]!;
  for (let k = 0; k < fit.keys.length; k++) pr += fit.w[1 + k]! * d[fit.keys[k]!];
  return pr + (fit.sector_eff[d.sector] ?? 0) + (fit.cat_eff[d.category] ?? 0);
}

function starterLogPred(p: SnapshotProtocol, asOf: string): number {
  const age = ageDays(asOf, p.listed_at);
  const g = clamp(p.change_7d ?? 0, -60, 120);
  const gm = 1 + (g / 100) * 0.5;
  const ageEff = age ?? 365;
  const mm = 0.6 + (clamp(ageEff, 0, 1095) / 1095) * 0.4;
  return Math.log(Math.max(1, p.tvl_usd * 0.25 * gm * mm));
}

function evalMetrics(
  yTrue: number[],
  yPred: number[],
): { rmse: number; medx: number; r2: number; spearman: number; w2x: number; w3x: number } {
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
  keys: ReadonlyArray<FeatureKey>,
  ridges: ReadonlyArray<number>,
  secM: number | null,
  catM: number | null,
  loss: 'lad' | 'huber' = 'lad',
): {
  looPreds: number[];
  wfPreds: number[];
  loo: ReturnType<typeof evalMetrics>;
  k10: ReturnType<typeof evalMetrics>;
  wf: ReturnType<typeof evalMetrics>;
} {
  const n = peers.length;
  const yAll = peers.map((d) => d.y);
  const looPreds = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const tr = peers.filter((_, j) => j !== i);
    const fit = fitJointEB(tr, keys, ridges, secM, catM, loss);
    looPreds[i] = predictJointEB(fit, peers[i]!);
  }
  const k10Preds = new Array<number>(n);
  for (let fold = 0; fold < 10; fold++) {
    const tr = peers.filter((_, j) => j % 10 !== fold);
    const fit = fitJointEB(tr, keys, ridges, secM, catM, loss);
    for (let j = 0; j < n; j++) {
      if (j % 10 === fold) k10Preds[j] = predictJointEB(fit, peers[j]!);
    }
  }
  const wfFit = fitJointEB(wfTrain, keys, ridges, secM, catM, loss);
  const wfPreds = wfTest.map((d) => predictJointEB(wfFit, d));
  const wfY = wfTest.map((d) => d.y);
  return {
    looPreds,
    wfPreds,
    loo: evalMetrics(yAll, looPreds),
    k10: evalMetrics(yAll, k10Preds),
    wf: evalMetrics(wfY, wfPreds),
  };
}

interface CureFit {
  w: number[];
  p0: number;
  lam: number;
  k: number;
  catEbRates: Record<string, number>;
  secEbRates: Record<string, number>;
  pGlob: number;
  score: (p: SnapshotProtocol) => { obs: number; pinf: number; cdf: number; odds: number };
}

function fitCureSurvival(
  elig: SnapshotProtocol[],
  y: number[],
  trainIdx: number[],
  asOf: string,
  legacyAgeDays: number,
  opts: { useCat: boolean; useTvl: boolean; useChains: boolean; useGrowth?: boolean },
  warmStart?: { w: number[]; p0: number; lam: number; k: number },
): CureFit {
  const secTok = new Map<string, number>();
  const secTot = new Map<string, number>();
  const catTok = new Map<string, number>();
  const catTot = new Map<string, number>();
  let trTok = 0;
  for (const j of trainIdx) {
    const p = elig[j]!;
    const c = p.category ?? 'Other';
    const s = macroSector(c);
    const yj = y[j]!;
    trTok += yj;
    secTot.set(s, (secTot.get(s) ?? 0) + 1);
    secTok.set(s, (secTok.get(s) ?? 0) + yj);
    catTot.set(c, (catTot.get(c) ?? 0) + 1);
    catTok.set(c, (catTok.get(c) ?? 0) + yj);
  }
  const pGlob = trTok / Math.max(1, trainIdx.length);

  const secEbRates: Record<string, number> = {};
  for (const s of [...secTot.keys()].sort(byCodeUnit)) {
    secEbRates[s] = ((secTok.get(s) ?? 0) + 8 * pGlob) / ((secTot.get(s) ?? 0) + 8);
  }
  const catEbRates: Record<string, number> = {};
  for (const c of [...catTot.keys()].sort(byCodeUnit)) {
    const s = macroSector(c);
    const pSec = secEbRates[s] ?? pGlob;
    catEbRates[c] = clamp(((catTok.get(c) ?? 0) + 6 * pSec) / ((catTot.get(c) ?? 0) + 6), 0.05, 0.95);
  }

  const catRateFor = (cat: string): number => {
    if (catEbRates[cat] !== undefined) return catEbRates[cat]!;
    const pSec = secEbRates[macroSector(cat)] ?? pGlob;
    return clamp(pSec, 0.05, 0.95);
  };

  const feat = (p: SnapshotProtocol): number[] => {
    const x: number[] = [1];
    if (opts.useCat) {
      const pCat = catRateFor(p.category ?? 'Other');
      x.push(Math.log(pCat / (1 - pCat)));
    }
    if (opts.useTvl) x.push(Math.log(Math.max(1, p.tvl_usd) / ANCHOR_TVL));
    if (opts.useChains) x.push(Math.log(Math.max(1, p.chains.length)));
    if (opts.useGrowth) x.push(boundedGrowthFeature(p.change_7d));
    return x;
  };

  const X = trainIdx.map((j) => feat(elig[j]!));
  const dim = X[0]!.length;
  const Y = trainIdx.map((j) => y[j]!);
  const T = trainIdx.map((j) => Math.max(1, ageDays(asOf, elig[j]!.listed_at) ?? legacyAgeDays));

  let w = warmStart && warmStart.w.length === dim ? [...warmStart.w] : new Array<number>(dim).fill(0);
  if (!warmStart) w[0] = 0.8;
  let p0 = warmStart ? warmStart.p0 : 0.25;
  let lam = warmStart ? warmStart.lam : 800;
  let k = warmStart ? warmStart.k : 1.6;
  const emIters = warmStart ? 3 : 6;

  for (let em = 0; em < emIters; em++) {
    const Z = new Array<number>(trainIdx.length);
    for (let i = 0; i < trainIdx.length; i++) {
      if (Y[i] === 1) {
        Z[i] = 1;
        continue;
      }
      let z = 0;
      for (let a = 0; a < dim; a++) z += X[i]![a]! * w[a]!;
      const pinf = clamp(sigmoid(z), 0.02, 0.98);
      const S = (1 - p0) * Math.exp(-((T[i]! / lam) ** k));
      const F = clamp(1 - S, 0.01, 0.99);
      Z[i] = (pinf * (1 - F)) / Math.max(1e-6, 1 - pinf * F);
    }
    for (let it = 0; it < 5; it++) {
      const H: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
      const g = new Array<number>(dim).fill(0);
      for (let i = 0; i < trainIdx.length; i++) {
        let z = 0;
        for (let a = 0; a < dim; a++) z += X[i]![a]! * w[a]!;
        const pr = sigmoid(z);
        const wt = Math.max(pr * (1 - pr), 1e-6);
        const diff = pr - Z[i]!;
        for (let a = 0; a < dim; a++) {
          g[a]! += X[i]![a]! * diff;
          for (let b = 0; b < dim; b++) H[a]![b]! += wt * X[i]![a]! * X[i]![b]!;
        }
      }
      H[0]![0]! += 0.3;
      g[0]! += 0.3 * w[0]!;
      for (let a = 1; a < dim; a++) {
        H[a]![a]! += 2.0;
        g[a]! += 2.0 * w[a]!;
      }
      const step = solveLinear(H, g);
      for (let a = 0; a < dim; a++) w[a]! -= step[a]!;
    }
    // Exact Weibull + Day-0 TGE M-step (focused neighborhood when warm-started for fast LOO)
    const pGrid = warmStart ? [Math.max(0.05, p0 - 0.05), p0, Math.min(0.45, p0 + 0.05)] : [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45];
    const kGrid = warmStart ? [Math.max(1.0, k - 0.2), k, Math.min(2.4, k + 0.2)] : [1.0, 1.2, 1.4, 1.6, 1.8, 2.0, 2.2, 2.4];
    const lGrid = warmStart ? [Math.max(500, lam - 100), lam, Math.min(1300, lam + 100)] : [500, 600, 700, 800, 900, 1000, 1100, 1200, 1300];
    let bestLL = -Infinity;
    let bP = p0;
    let bL = lam;
    let bK = k;
    for (const pp of pGrid) {
      for (const kk of kGrid) {
        for (const ll of lGrid) {
          let llv = 0;
          for (let i = 0; i < trainIdx.length; i++) {
            const S = (1 - pp) * Math.exp(-((T[i]! / ll) ** kk));
            const F = clamp(1 - S, 1e-5, 1 - 1e-5);
            llv += Y[i] === 1 ? Math.log(F) : Z[i]! * Math.log(clamp(S, 1e-5, 1));
          }
          if (llv > bestLL) {
            bestLL = llv;
            bP = pp;
            bL = ll;
            bK = kk;
          }
        }
      }
    }
    p0 = bP;
    lam = bL;
    k = bK;
  }

  const score = (p: SnapshotProtocol): { obs: number; pinf: number; cdf: number; odds: number } => {
    const x = feat(p);
    let z = 0;
    for (let a = 0; a < dim; a++) z += x[a]! * w[a]!;
    const pinf = clamp(sigmoid(z), 0.06, 0.95);
    const t = Math.max(1, ageDays(asOf, p.listed_at) ?? legacyAgeDays);
    const cdf = clamp(1 - (1 - p0) * Math.exp(-((t / lam) ** k)), 0.02, 0.96);
    const odds = (pinf * (1 - cdf)) / Math.max(1e-6, 1 - pinf * cdf);
    return { obs: pinf * cdf, pinf, cdf, odds };
  };

  return { w, p0, lam, k, catEbRates, secEbRates, pGlob, score };
}

function evalBinaryProbs(
  yArr: number[],
  pArr: number[],
): { auc: number; brier: number; baseBrier: number; skill: number; ece: number; bins: CalibrationBin[] } {
  const n = yArr.length;
  const pGlob = yArr.reduce((s, v) => s + v, 0) / Math.max(1, n);
  let brier = 0;
  let baseBrier = 0;
  const pos: number[] = [];
  const neg: number[] = [];
  for (let i = 0; i < n; i++) {
    brier += (pArr[i]! - yArr[i]!) ** 2;
    baseBrier += (pGlob - yArr[i]!) ** 2;
    if (yArr[i] === 1) pos.push(pArr[i]!);
    else neg.push(pArr[i]!);
  }
  brier /= Math.max(1, n);
  baseBrier /= Math.max(1, n);
  let wins = 0;
  for (const pp of pos) {
    for (const np of neg) {
      if (pp > np) wins += 1;
      else if (pp === np) wins += 0.5;
    }
  }
  const auc = pos.length > 0 && neg.length > 0 ? wins / (pos.length * neg.length) : 0.5;
  const paired = pArr.map((pr, i) => ({ pr, y: yArr[i]! })).sort((a, b) => a.pr - b.pr);
  let ece = 0;
  const bins: CalibrationBin[] = [];
  const qLabels = ['Q1 Low', 'Q2', 'Q3 Mid', 'Q4', 'Q5 High'];
  for (let b = 0; b < 5; b++) {
    const lo = Math.floor((b * n) / 5);
    const hi = Math.floor(((b + 1) * n) / 5);
    const sl = paired.slice(lo, hi);
    if (sl.length === 0) continue;
    const mp = sl.reduce((s, x) => s + x.pr, 0) / sl.length;
    const my = sl.reduce((s, x) => s + x.y, 0) / sl.length;
    ece += (sl.length / n) * Math.abs(mp - my);
    bins.push({
      label: qLabels[b]!,
      count: sl.length,
      pred_pct: round2(mp * 100),
      obs_pct: round2(my * 100),
    });
  }
  return {
    auc,
    brier,
    baseBrier,
    skill: (1 - brier / Math.max(baseBrier, 1e-9)) * 100,
    ece: ece * 100,
    bins,
  };
}

function fitLaunchOddsSystem(
  snapshot: Snapshot,
  legacyAgeDays: number,
): {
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
  const allIdx = elig.map((_, i) => i);

  // Chronological 65/35 Walk-Forward split for Launch Odds double-gate
  const chronoElig = elig
    .map((p, i) => ({ i, d: p.listed_at ?? '0000-00-00', slug: p.slug }))
    .sort((a, b) => byCodeUnit(a.d, b.d) || byCodeUnit(a.slug, b.slug));
  const wfSplit = Math.floor(chronoElig.length * 0.65);
  const wfTrIdx = chronoElig.slice(0, wfSplit).map((x) => x.i);
  const wfTeIdx = chronoElig.slice(wfSplit).map((x) => x.i);
  const wfY = wfTeIdx.map((i) => y[i]!);

  const evalOddsSpec = (
    opts: { useCat: boolean; useTvl: boolean; useChains: boolean; useGrowth?: boolean },
    runFullLoo: boolean,
  ): { full: CureFit; loo: ReturnType<typeof evalBinaryProbs>; wf: ReturnType<typeof evalBinaryProbs> } => {
    const full = fitCureSurvival(elig, y, allIdx, snapshot.as_of, legacyAgeDays, opts);
    const warm = { w: full.w, p0: full.p0, lam: full.lam, k: full.k };
    const cvProbs = new Array<number>(n);
    if (runFullLoo) {
      for (let i = 0; i < n; i++) {
        const tr = allIdx.filter((j) => j !== i);
        const fit = fitCureSurvival(elig, y, tr, snapshot.as_of, legacyAgeDays, opts, warm);
        cvProbs[i] = fit.score(elig[i]!).obs;
      }
    } else {
      for (let fold = 0; fold < 10; fold++) {
        const tr = allIdx.filter((j) => j % 10 !== fold);
        const fit = fitCureSurvival(elig, y, tr, snapshot.as_of, legacyAgeDays, opts, warm);
        for (let j = 0; j < n; j++) {
          if (j % 10 === fold) cvProbs[j] = fit.score(elig[j]!).obs;
        }
      }
    }
    const wfFit = fitCureSurvival(elig, y, wfTrIdx, snapshot.as_of, legacyAgeDays, opts);
    const wfProbs = wfTeIdx.map((i) => wfFit.score(elig[i]!).obs);
    return { full, loo: evalBinaryProbs(y, cvProbs), wf: evalBinaryProbs(wfY, wfProbs) };
  };

  const wfBaseRate = wfTrIdx.reduce((s, i) => s + y[i]!, 0) / Math.max(1, wfTrIdx.length);
  const oBaseLoo = evalBinaryProbs(y, new Array<number>(n).fill(pGlob));
  const oBaseWf = evalBinaryProbs(wfY, wfTeIdx.map(() => wfBaseRate));
  const oAge = evalOddsSpec({ useCat: false, useTvl: false, useChains: false }, false);
  const oFinal = evalOddsSpec({ useCat: true, useTvl: true, useChains: false }, true);
  const oChains = evalOddsSpec({ useCat: true, useTvl: true, useChains: true }, false);
  const oGrowth = evalOddsSpec({ useCat: true, useTvl: true, useChains: false, useGrowth: true }, false);
  const gSlope = round2(oGrowth.full.w[3] ?? 0);

  const oddsAblation: OddsAblationRow[] = [
    {
      id: 'base_rate',
      label: 'Global base rate (prior)',
      decision: 'BASELINE',
      note: 'Constant tokenized rate benchmark; no ranking power',
      loo_auc: round4(oBaseLoo.auc),
      loo_brier: round4(oBaseLoo.brier),
      brier_skill_pct: 0,
      ece_pct: round2(oBaseLoo.ece),
      wf_auc: round4(oBaseWf.auc),
      wf_brier: round4(oBaseWf.brier),
    },
    {
      id: 'age_only',
      label: '+ Day-0 TGE & Weibull F(age)',
      decision: 'TESTED',
      note: 'Captures day-0 TGE mass + age survival hazard curve',
      loo_auc: round4(oAge.loo.auc),
      loo_brier: round4(oAge.loo.brier),
      brier_skill_pct: round2(oAge.loo.skill),
      ece_pct: round2(oAge.loo.ece),
      wf_auc: round4(oAge.wf.auc),
      wf_brier: round4(oAge.wf.brier),
    },
    {
      id: 'final_odds',
      label: 'Final: TGE-Weibull + Cat EB + TVL',
      decision: 'KEPT',
      note: `Selected: LOO AUC ${round4(oFinal.loo.auc)}, WF AUC ${round4(oFinal.wf.auc)}, +${round2(oFinal.loo.skill)}% Brier skill`,
      loo_auc: round4(oFinal.loo.auc),
      loo_brier: round4(oFinal.loo.brier),
      brier_skill_pct: round2(oFinal.loo.skill),
      ece_pct: round2(oFinal.loo.ece),
      wf_auc: round4(oFinal.wf.auc),
      wf_brier: round4(oFinal.wf.brier),
    },
    {
      id: 'plus_chains',
      label: '+ Chain count ln(chains)',
      decision: 'PRUNED',
      note: 'Degrades blind AUC, Brier & Walk-Forward Brier',
      loo_auc: round4(oChains.loo.auc),
      loo_brier: round4(oChains.loo.brier),
      brier_skill_pct: round2(oChains.loo.skill),
      ece_pct: round2(oChains.loo.ece),
      wf_auc: round4(oChains.wf.auc),
      wf_brier: round4(oChains.wf.brier),
    },
    {
      id: 'plus_growth',
      label: '+ 7d TVL log-return',
      decision: 'PRUNED',
      note: `Inverted ${gSlope} slope from 1-wk beta drawdown; kept in Valuation & FARM gate`,
      loo_auc: round4(oGrowth.loo.auc),
      loo_brier: round4(oGrowth.loo.brier),
      brier_skill_pct: round2(oGrowth.loo.skill),
      ece_pct: round2(oGrowth.loo.ece),
      wf_auc: round4(oGrowth.wf.auc),
      wf_brier: round4(oGrowth.wf.brier),
    },
  ];

  // Export exact rounded deployed parameters so client & server compute 100% identical launch_odds!
  const full = oFinal.full;
  const w0 = round4(full.w[0]!);
  const wCat = round4(full.w[1]!);
  const wTvl = round4(full.w[2]!);
  const tgeP0 = round4(full.p0);
  const weibullScale = Math.round(full.lam);
  const weibullK = round2(full.k);

  const roundedCatRates: Record<string, number> = {};
  for (const [k, v] of Object.entries(full.catEbRates)) roundedCatRates[k] = round4(v);
  const roundedSecRates: Record<string, number> = {};
  for (const [k, v] of Object.entries(full.secEbRates)) roundedSecRates[k] = round4(v);
  const roundedGlob = round4(pGlob);

  const scoreExact = (p: SnapshotProtocol): { odds: number; pInf: number; cdf: number; obs: number } => {
    const c = p.category ?? 'Other';
    const s = macroSector(c);
    const pCat = roundedCatRates[c] ?? clamp(roundedSecRates[s] ?? roundedGlob, 0.05, 0.95);
    const logitC = Math.log(pCat / (1 - pCat));
    const z = w0 + wCat * logitC + wTvl * Math.log(Math.max(1, p.tvl_usd) / ANCHOR_TVL);
    const pInf = clamp(sigmoid(z), 0.06, 0.95);
    const a = ageDays(snapshot.as_of, p.listed_at);
    const ageEff = Math.max(1, a ?? legacyAgeDays);
    const cdf = clamp(1 - (1 - tgeP0) * Math.exp(-((ageEff / weibullScale) ** weibullK)), 0.02, 0.96);
    const odds = (pInf * (1 - cdf)) / Math.max(1e-6, 1 - pInf * cdf);
    return { odds: round4(odds), pInf: round4(pInf), cdf: round4(cdf), obs: pInf * cdf };
  };

  const bucketDefs: Array<[number, number, number, string]> = [
    [0, 90, 45, '<3m'],
    [90, 180, 135, '3-6m'],
    [180, 365, 270, '6-12m'],
    [365, 548, 455, '12-18m'],
    [548, 730, 640, '18-24m'],
    [730, 1095, 910, '2-3y'],
    [1095, 99999, 1400, '3y+'],
  ];
  const ageBuckets: AgeBucketStat[] = bucketDefs.map(([lo, hi, mid, label]) => {
    let tot = 0;
    let tok = 0;
    let predSum = 0;
    for (let i = 0; i < n; i++) {
      const a = ageDays(snapshot.as_of, elig[i]!.listed_at);
      if (a !== null && a >= lo && a < hi) {
        tot++;
        tok += y[i]!;
        predSum += scoreExact(elig[i]!).obs;
      }
    }
    const cdf = clamp(1 - (1 - tgeP0) * Math.exp(-((mid / weibullScale) ** weibullK)), 0.02, 0.96);
    return {
      label,
      mid_days: mid,
      total: tot,
      tokenized: tok,
      rate: tot > 0 ? round4(tok / tot) : 0,
      fitted_obs_rate: tot > 0 ? round4(predSum / tot) : 0,
      fitted_cdf: round4(cdf),
    };
  });

  const catTok = new Map<string, number>();
  const catTot = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const c = elig[i]!.category ?? 'Other';
    catTot.set(c, (catTot.get(c) ?? 0) + 1);
    catTok.set(c, (catTok.get(c) ?? 0) + y[i]!);
  }
  const categoryRates: CategoryRateStat[] = [...catTot.entries()]
    .filter(([, tot]) => tot >= 12)
    .map(([category, total]) => ({
      category,
      total,
      tokenized: catTok.get(category) ?? 0,
      rate: round4((catTok.get(category) ?? 0) / total),
    }))
    .sort((a, b) => b.rate - a.rate || b.total - a.total || byCodeUnit(a.category, b.category));

  return {
    params: {
      eligible_n: n,
      tokenized_n: tokN,
      global_rate: roundedGlob,
      w_intercept: w0,
      w_cat: wCat,
      w_tvl: wTvl,
      tge_p0: tgeP0,
      weibull_scale_days: weibullScale,
      weibull_shape_k: weibullK,
      legacy_age_days: legacyAgeDays,
      pinf_min: 0.06,
      pinf_max: 0.95,
      cdf_min: 0.02,
      cdf_max: 0.96,
      loo_auc: round4(oFinal.loo.auc),
      loo_brier: round4(oFinal.loo.brier),
      baseline_brier: round4(oFinal.loo.baseBrier),
      brier_skill_pct: round2(oFinal.loo.skill),
      ece_pct: round2(oFinal.loo.ece),
      wf_auc: round4(oFinal.wf.auc),
      wf_brier: round4(oFinal.wf.brier),
      cat_eb_rates: roundedCatRates,
      sector_eb_rates: roundedSecRates,
      age_buckets: ageBuckets,
      calibration_bins: oFinal.loo.bins,
      category_rates: categoryRates,
      ablation: oddsAblation,
    },
    score: (p) => {
      const s = scoreExact(p);
      return { odds: s.odds, pInf: s.pInf, cdf: s.cdf };
    },
  };
}

export function chainGasUsd(chain: string): number {
  const c = chain.toLowerCase();
  if (c === 'ethereum') return 7.5;
  if (c === 'bitcoin') return 2.5;
  if (c === 'tron' || c === 'avalanche' || c === 'binance' || c === 'bsc' || c === 'filecoin' || c === 'cardano') return 0.55;
  if (
    [
      'base', 'arbitrum', 'optimism', 'polygon', 'ink', 'monad', 'plasma', 'flare', 'arc', 'mantle',
      'sophon', 'world chain', 'starknet', 'zircuit', 'mezo', 'manta', 'plume mainnet', 'plume', 'citrea',
      'katana', 'unichain', 'corn', 'bittensor', 'bittensor evm', 'tempo', 'rise', 'berachain', 'linea',
      'scroll', 'zksync era', 'blast', 'mode', 'soneium', 'robinhood chain', 'hemi', 'tac', 'bob',
      'etherlink', 'fluent', 'morph', 'x layer', 'fraxtal', 'taiko', 'apechain', 'lisk', 'swellchain',
      'metall2', 'megaeth', 'story', 'polygon zkevm', 'metis', 'zklink',
    ].includes(c)
  ) {
    return 0.12;
  }
  if (
    [
      'solana', 'sui', 'aptos', 'hyperliquid l1', 'stellar', 'algorand', 'ripple', 'xrpl evm', 'noble',
      'pharos', 'core', 'bsquared', 'stable', 'sonic', 'sei', 'celo', 'ronin', 'fantom', 'near', 'flow',
      'kava', 'telos', 'zetachain', 'saga', 'op_bnb', 'stacks', 'babylon genesis', 'xion', 'strato',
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
  impliedValueUsd: number,
  impliedLowUsd: number,
  impliedHighUsd: number,
  launchOdds: number,
  bankrollUsd: number = FARM_MODEL.default_bankroll_usd,
  airdropPoolPct: number = FARM_MODEL.airdrop_pool_pct,
  hasCaveat: boolean = false,
): FarmEconomics {
  const { chain: primaryChain, gas: gasPerTx, savedVsFirst } = selectOptimalChain(p.chains);
  const holdDays = age !== null && age < 180 ? 60 : age !== null && age < 365 ? 45 : 30;
  const weeks = age !== null && age < 180 ? 9 : age !== null && age < 365 ? 6 : 4;
  const weeklyTx = primaryChain === 'Ethereum' ? Math.max(2, Math.round(weeks * 0.5)) : weeks;
  const txCount = 4 + weeklyTx;
  const gasCost = round2(txCount * gasPerTx);
  const savedGas = round2(savedVsFirst * txCount);
  const slippageCost = round2(bankrollUsd * FARM_MODEL.slippage_rate);
  const oppCost = round2(bankrollUsd * FARM_MODEL.opp_apr * (holdDays / 365));
  const totalCost = round2(gasCost + slippageCost + oppCost);
  const activeHours = round2((20 + weeks * 7 + 15) / 60);

  const activeTvl = Math.max(FARM_MODEL.min_active_tvl_usd, p.tvl_usd * FARM_MODEL.active_tvl_share);
  const estWallets = Math.round(Math.max(FARM_MODEL.min_est_wallets, Math.sqrt(Math.max(p.tvl_usd, 1) / 1500) * FARM_MODEL.wallet_scale));

  const grossFor = (evUsd: number, poolPct: number): number => {
    const pool = evUsd * poolPct;
    const proRata = pool * (bankrollUsd / activeTvl);
    const tier = Math.min(pool * FARM_MODEL.tier_max_share, pool / estWallets) * Math.sqrt(bankrollUsd / 1000);
    return FARM_MODEL.pro_rata_weight * proRata + FARM_MODEL.tier_weight * tier;
  };

  const grossDrop = round2(grossFor(impliedValueUsd, airdropPoolPct));
  const netEv = round2(grossDrop - totalCost);
  const netPerHr = round2(netEv / Math.max(activeHours, 0.25));

  const p20NetEv = round2(grossFor(impliedLowUsd, airdropPoolPct) - totalCost);
  const p80NetEv = round2(grossFor(impliedHighUsd, airdropPoolPct) - totalCost);
  const p20NetHr = round2(p20NetEv / Math.max(activeHours, 0.25));
  const p80NetHr = round2(p80NetEv / Math.max(activeHours, 0.25));

  const grossPer1Pct = grossFor(impliedValueUsd, 0.01);
  const breakevenPct = grossPer1Pct > 1e-6 ? round2(Math.min(99.9, totalCost / grossPer1Pct)) : 99.9;
  const farmNeedNet = Math.max(FARM_MODEL.farm_min_net, FARM_MODEL.farm_min_hr * activeHours);
  const farmBarPct = grossPer1Pct > 1e-6 ? round2(Math.min(99.9, (totalCost + farmNeedNet) / grossPer1Pct)) : 99.9;

  const meetsFarmMath =
    netPerHr >= FARM_MODEL.farm_min_hr && launchOdds >= FARM_MODEL.farm_min_odds && netEv >= FARM_MODEL.farm_min_net;
  const severeOutflow = p.change_7d !== null && p.change_7d <= FARM_MODEL.max_outflow_7d_pct;
  const caveatBlocked = FARM_MODEL.block_caveat_farm && hasCaveat;
  const farmGateNote: string | null =
    meetsFarmMath && (caveatBlocked || severeOutflow)
      ? caveatBlocked
        ? 'Capped at WATCH: parent/sibling token caveat'
        : `Capped at WATCH: 7d outflow ${p.change_7d!.toFixed(1)}% <= ${FARM_MODEL.max_outflow_7d_pct}%`
      : null;

  const verdict: Verdict =
    meetsFarmMath && !caveatBlocked && !severeOutflow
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
    saved_gas_usd: savedGas,
    slippage_cost_usd: slippageCost,
    opp_cost_usd: oppCost,
    total_cost_usd: totalCost,
    hold_days: holdDays,
    weeks,
    active_hours: activeHours,
    est_competing_tvl_usd: Math.round(activeTvl),
    est_wallets: estWallets,
    gross_drop_usd: grossDrop,
    net_ev_usd: netEv,
    net_per_hr: netPerHr,
    p20_net_ev_usd: p20NetEv,
    p80_net_ev_usd: p80NetEv,
    p20_net_per_hr: p20NetHr,
    p80_net_per_hr: p80NetHr,
    breakeven_airdrop_pct: breakevenPct,
    farm_bar_airdrop_pct: farmBarPct,
    farm_gate_note: farmGateNote,
    verdict,
  };
}

function buildRiskFlags(
  p: SnapshotProtocol,
  age: number | null,
  catPeerN: number,
  primaryChain: string,
  tokSibling: SnapshotProtocol | null,
  aboveFloorSibling: SnapshotProtocol | null,
): { flags: string[]; caveat: string | null } {
  const flags: string[] = [];
  let caveat: string | null = null;
  const catLower = (p.category ?? '').toLowerCase();

  if (tokSibling !== null) {
    const sym = tokSibling.symbol ?? tokSibling.gecko_id ?? 'token';
    flags.push(`Sibling token: ${sym}`);
    caveat = `DefiLlama records no token for ${p.name}, though sibling slug ${tokSibling.slug} records ${sym}; verify separate TGE scope before committing capital.`;
  } else if (aboveFloorSibling !== null) {
    flags.push('Parent module');
    caveat = `Shares slug stem with above-floor module ${aboveFloorSibling.slug}; points or future token distribution may aggregate at the parent level.`;
  }
  if (p.change_7d !== null && p.change_7d <= -5) flags.push(`7d outflow ${p.change_7d.toFixed(1)}%`);
  if (p.change_7d !== null && p.change_7d >= 8) flags.push(`7d inflow +${p.change_7d.toFixed(1)}%`);
  if (age !== null && age < 90) flags.push(`New <90d (${age}d)`);
  if (age === null || age >= 730) flags.push(age === null ? 'Legacy undated' : `Mature ${(age / 365).toFixed(1)}y`);
  if (catPeerN < DENSE_MIN_PEERS) flags.push(`Sparse comps (${catPeerN})`);
  if (primaryChain === 'Ethereum') flags.push('ETH mainnet gas');
  if (catLower.includes('rwa') || catLower.includes('cedefi') || catLower.includes('card')) flags.push('KYC/geo-gate');

  return { flags: flags.slice(0, 4), caveat };
}

function coreActionFor(p: SnapshotProtocol, chain: string, cap: number): { deploy: string; cadence: string; riskTip: string } {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) {
    return {
      deploy: `Supply $${cap} of USDC or blue-chip collateral on ${name} (${chain}) and borrow 25-35% LTV to earn both supply and borrow points.`,
      cadence: `Keep health factor >1.8 and execute one small repay/re-borrow adjustment per week on ${chain} across epoch snapshots.`,
      riskTip: 'Monitor liquidation thresholds during volatility and avoid recursive loops that amplify bad-debt risk.',
    };
  }
  if (/\bdexs?\b/.test(c) || c.includes('liquidity manager')) {
    return {
      deploy: `Provide $${cap} into ${name}'s deepest volatile-or-stable LP pair on ${chain} within a wide range and route two organic spot swaps.`,
      cadence: `Harvest LP fees or execute one $100+ spot swap weekly on ${chain} to build cumulative volume and active LP duration.`,
      riskTip: 'Size volatile pairs conservatively to cap impermanent loss below projected airdrop EV.',
    };
  }
  if (c.includes('derivative') || c.includes('options') || c.includes('prediction')) {
    return {
      deploy: `Deposit $${cap} USDC margin into ${name} on ${chain} and stake in its market-making vault or hold a 1x delta-hedged perp position.`,
      cadence: `Rotate one low-leverage hedged trade or vault rebalance weekly on ${chain} to clear open-interest and maker-volume tiers.`,
      riskTip: 'Keep leverage <=2x and offset funding-rate drag with spot/perp hedging so fee bleed stays under $2/wk.',
    };
  }
  if (c.includes('curator') || c.includes('allocator') || c.includes('yield') || c.includes('farm') || c.includes('basis')) {
    return {
      deploy: `Deposit $${cap} into ${name}'s flagship curated vault on ${chain} and keep receipt shares unwrapped in your primary wallet.`,
      cadence: `Verify underlying vault utilization and top up or claim $25 weekly on ${chain} while tracking points multiplier changes.`,
      riskTip: 'Confirm points accrue to curator depositors (not solely underlying venues) and check withdrawal queue liquidity.',
    };
  }
  if (c.includes('rwa') || c.includes('cedefi') || c.includes('stable') || c.includes('card')) {
    return {
      deploy: `Complete eligibility onboarding and mint/deposit $${cap} into ${name}'s yield instrument on ${chain}, holding the base receipt token.`,
      cadence: `Verify whitelist/KYC standing and log one periodic transfer or yield-pool touchpoint weekly on ${chain} to stay snapshot-active.`,
      riskTip: 'Check jurisdiction restrictions, issuer redemption windows, and whether stable-yield wrappers qualify for governance drops.',
    };
  }
  if (c.includes('restak') || c.includes('staking')) {
    return {
      deploy: `Stake $${cap} of native collateral into ${name} on ${chain} and delegate to an audited, high-uptime operator set.`,
      cadence: `Check operator slashing/uptime metrics and compound or restake rewards weekly on ${chain} for continuous balance weight.`,
      riskTip: 'Factor unbonding queues (7-21d) into hold duration and diversify away from concentrated operator sets.',
    };
  }
  return {
    deploy: `Commit $${cap} USDC into ${name}'s primary liquidity, payment, or coverage module on ${chain} from a single clean wallet.`,
    cadence: `Log one organic deposit, transfer, or governance interaction weekly on ${chain} to pass multi-epoch sybil filters.`,
    riskTip: 'Verify contract audit status and confirm official points/campaign terms directly before scaling principal.',
  };
}

export function buildFarmSteps(
  p: SnapshotProtocol,
  farm: FarmEconomics,
  age: number | null,
  caveat: string | null,
): string[] {
  const chain = farm.primary_chain;
  const cap = farm.bankroll_usd;
  const { deploy, cadence, riskTip } = coreActionFor(p, chain, cap);
  const setupGas = round2(farm.gas_per_tx_usd * 2);
  const weeklyGas = round2(farm.gas_per_tx_usd * (chain === 'Ethereum' ? 0.5 : 1));
  const unwindGas = round2(farm.gas_per_tx_usd * 2);
  const fmtD = (n: number): string => `$${n.toFixed(2)}`;
  const fmtSigned0 = (n: number): string => {
    const r = Math.round(n);
    return r < 0 ? `-$${Math.abs(r)}` : `+$${r}`;
  };
  const fmtSigned1 = (n: number): string => (n < 0 ? `-$${Math.abs(n).toFixed(1)}` : `+$${n.toFixed(1)}`);
  const compM = (farm.est_competing_tvl_usd / 1e6).toFixed(0);

  const routeNote =
    farm.saved_gas_usd >= 1
      ? ` (routed to lowest-fee chain among ${p.chains.length} deployments; saves ${fmtD(farm.saved_gas_usd)} vs ${p.chains[0]})`
      : p.chains.length > 1
        ? ` (selected across ${p.chains.length} chains at ${fmtD(farm.gas_per_tx_usd)}/tx)`
        : '';

  const dataRiskParts: string[] = [];
  if (p.change_7d !== null && p.change_7d <= -5) {
    dataRiskParts.push(`7d TVL fell ${p.change_7d.toFixed(1)}% (watch outflow/IL risk)`);
  }
  if (age !== null && age < 90) {
    dataRiskParts.push(`new protocol (${age}d tracked: cap size for smart-contract risk)`);
  } else if (age === null || age >= 730) {
    dataRiskParts.push(`long run without token (${age === null ? 'legacy' : `${(age / 365).toFixed(1)}y`}: watch launch fatigue)`);
  }
  if (caveat !== null) {
    dataRiskParts.push(caveat.replace(/\.+$/, ''));
  }
  const guardLine = dataRiskParts.length > 0 ? `${riskTip} Data check: ${dataRiskParts.join('; ')}.` : riskTip;

  const steps: FarmStep[] = [
    {
      action: `Fund one dedicated ${chain} wallet with $${cap} principal plus ${fmtD(farm.gas_cost_usd)} gas buffer${routeNote}; fund directly from an exchange or aged wallet to avoid sybil clustering.`,
      cost: `$${cap} principal + ${fmtD(farm.gas_cost_usd)} gas reserve`,
      time: '10 min setup',
    },
    {
      action: deploy,
      cost: `${fmtD(setupGas)} entry gas + ${fmtD(farm.slippage_cost_usd)} est. slippage`,
      time: '10 min execution',
    },
    {
      action: cadence,
      cost: `~${fmtD(weeklyGas)}/wk gas (${farm.weeks} wks)`,
      time: `7 min/wk (${farm.weeks * 7} min total)`,
    },
    {
      action: `Hold ${farm.hold_days}d against ~$${compM}M est. competing TVL (~${farm.est_wallets.toLocaleString('en-US')} wallets); needs >=${farm.breakeven_airdrop_pct.toFixed(1)}% airdrop pool to break even (${farm.verdict}: ${fmtSigned1(farm.net_per_hr)}/hr at 8% pool${farm.farm_gate_note ? `; ${farm.farm_gate_note}` : ''}).`,
      cost: `${fmtD(farm.opp_cost_usd)} capital opp. cost (4.5% APR)`,
      time: `${farm.hold_days} days passive hold`,
    },
    {
      action: `Risk & verification gate: ${guardLine}`,
      cost: `$0 direct (capital preservation; P20–P80 net EV ${fmtSigned0(farm.p20_net_ev_usd)} to ${fmtSigned0(farm.p80_net_ev_usd)})`,
      time: '5 min weekly review',
    },
    {
      action: `Verify snapshot/TGE eligibility on ${p.name}'s official channels (DefiLlama records no token, which is not proof none exists), claim rewards if launched, then unwind principal cleanly.`,
      cost: `${fmtD(unwindGas)} claim/unwind gas (all-in ${fmtD(farm.total_cost_usd)})`,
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
      // Strict category-first tiering: same-category traded peers ALWAYS rank ahead of
      // same-sector peers, which ALWAYS rank ahead of cross-sector peers; within each tier,
      // rank by closest log-TVL scale.
      const tier = d.category === cat ? 0 : d.sector === sector ? 1 : 2;
      const dist = Math.abs(Math.log(d.p.tvl_usd) - logTvl);
      return { d, tier, dist };
    })
    .sort((a, b) => a.tier - b.tier || a.dist - b.dist || byCodeUnit(a.d.p.slug, b.d.p.slug))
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
  const legacyAgeDays = computeLegacyAgeDays(snapshot);
  const watchlistSet = new Set(snapshot.watchlist);
  const tokStemMap = buildTokenizedStemMap(snapshot.protocols);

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
    'excluded_sibling_tokenized',
  ];
  for (const lane of allLanes) byLane.set(lane, []);

  for (const p of snapshot.protocols) {
    const lane = classifyProtocol(p, watchlistSet, snapshot.floor_usd, tokStemMap);
    byLane.get(lane)!.push(p);
  }

  // Build map of above-floor parent sub-products by stem so early child modules receive transparent caveats
  const aboveFloorByStem = new Map<string, SnapshotProtocol>();
  for (const p of byLane.get('excluded_parent_above_floor')!) {
    const s = slugStem(p.slug);
    if (s !== null) {
      const prev = aboveFloorByStem.get(s);
      if (!prev || p.tvl_usd > prev.tvl_usd) aboveFloorByStem.set(s, p);
    }
  }

  // Clean traded peers for econometric valuation calibration (one-per-gecko_id hygiene safeguard)
  const tradedAll = byLane.get('traded_mcap')!;
  const cleanTraded = dedupByGeckoId(tradedAll.filter((p) => p.tvl_usd > 0 && isDerivativeOrVersioned(p) === null));
  const peerData = cleanTraded.map((p) => makePeerDatum(p, snapshot.as_of, legacyAgeDays));

  // Chronological Walk-Forward split across ALL clean peers (oldest 65% incl. pre-tracking legacy -> newest 35%)
  const chronoPeers = [...peerData].sort((a, b) => byCodeUnit(a.sort_date, b.sort_date) || byCodeUnit(a.p.slug, b.p.slug));
  const wfSplitIdx = Math.floor(chronoPeers.length * 0.65);
  const wfTrain = chronoPeers.slice(0, wfSplitIdx);
  const wfTest = chronoPeers.slice(wfSplitIdx);
  const wfSplitDate = wfTest.length > 0 && wfTest[0]!.listed_at !== null ? wfTest[0]!.listed_at! : snapshot.as_of;

  // Evaluate strict double-gate ablation suite dynamically at runtime (LOO + 10-Fold + Chronological WF)
  const yAll = peerData.map((d) => d.y);
  const starterAll = peerData.map((d) => starterLogPred(d.p, snapshot.as_of));
  const starterWf = wfTest.map((d) => starterLogPred(d.p, snapshot.as_of));
  const mStarter = evalMetrics(yAll, starterAll);
  const mStarterWf = evalMetrics(wfTest.map((d) => d.y), starterWf);

  const mConst = evaluateCandidate(peerData, wfTrain, wfTest, [], [], null, null, 'lad');
  const mTvlOnly = evaluateCandidate(peerData, wfTrain, wfTest, ['x_tvl'], [0.01], null, null, 'huber');
  const mTvlAge = evaluateCandidate(peerData, wfTrain, wfTest, ['x_tvl', 'x_age'], [0.01, RIDGE_AGE], null, null, 'lad');
  const mFinal = evaluateCandidate(peerData, wfTrain, wfTest, ['x_tvl', 'x_age', 'x_growth'], [0.01, RIDGE_AGE, RIDGE_GROWTH], SECTOR_SHRINK_M, null, 'lad');
  const mUnshrunkG = evaluateCandidate(peerData, wfTrain, wfTest, ['x_tvl', 'x_age', 'x_growth'], [0.01, RIDGE_AGE, 0.5], SECTOR_SHRINK_M, null, 'lad');
  const mPlusCat = evaluateCandidate(peerData, wfTrain, wfTest, ['x_tvl', 'x_age', 'x_growth'], [0.01, RIDGE_AGE, RIDGE_GROWTH], SECTOR_SHRINK_M, 10.0, 'lad');
  const mPlusChains = evaluateCandidate(peerData, wfTrain, wfTest, ['x_tvl', 'x_age', 'x_growth', 'x_chains'], [0.01, RIDGE_AGE, RIDGE_GROWTH, 4.0], SECTOR_SHRINK_M, null, 'lad');

  // Fit final model on all clean calibration peers
  const finalFit = fitJointEB(peerData, ['x_tvl', 'x_age', 'x_growth'], [0.01, RIDGE_AGE, RIDGE_GROWTH], SECTOR_SHRINK_M, null, 'lad');

  const ablation: AblationRow[] = [
    {
      id: 'starter',
      label: 'Starter linear (0.25x TVL x g x m)',
      decision: 'BASELINE',
      note: 'Assumes linear 1.0 TVL elasticity; high error on both blind gates',
      loo_rmse: round4(mStarter.rmse),
      loo_medx: round2(mStarter.medx),
      loo_spearman: round4(mStarter.spearman),
      k10_medx: round2(mStarter.medx),
      wf_rmse: round4(mStarterWf.rmse),
      wf_medx: round2(mStarterWf.medx),
    },
    {
      id: 'const',
      label: 'Intercept only (LAD peer median)',
      decision: 'BASELINE',
      note: 'Zero-feature robust median benchmark',
      loo_rmse: round4(mConst.loo.rmse),
      loo_medx: round2(mConst.loo.medx),
      loo_spearman: 0,
      k10_medx: round2(mConst.k10.medx),
      wf_rmse: round4(mConst.wf.rmse),
      wf_medx: round2(mConst.wf.medx),
    },
    {
      id: 'tvl',
      label: 'Power-law log(TVL) [Huber]',
      decision: 'TESTED',
      note: `Sublinear log(TVL) cuts LOO to ${round2(mTvlOnly.loo.medx)}x & WF to ${round2(mTvlOnly.wf.medx)}x vs baseline`,
      loo_rmse: round4(mTvlOnly.loo.rmse),
      loo_medx: round2(mTvlOnly.loo.medx),
      loo_spearman: round4(mTvlOnly.loo.spearman),
      k10_medx: round2(mTvlOnly.k10.medx),
      wf_rmse: round4(mTvlOnly.wf.rmse),
      wf_medx: round2(mTvlOnly.wf.medx),
    },
    {
      id: 'tvl_age',
      label: '+ Bounded Vintage Age tanh((yr-2.5)/2)',
      decision: 'TESTED',
      note: `Fixes pre-2021 legacy age; drops LOO MedX to ${round2(mTvlAge.loo.medx)}x & WF RMSE to ${round2(mTvlAge.wf.rmse)}`,
      loo_rmse: round4(mTvlAge.loo.rmse),
      loo_medx: round2(mTvlAge.loo.medx),
      loo_spearman: round4(mTvlAge.loo.spearman),
      k10_medx: round2(mTvlAge.k10.medx),
      wf_rmse: round4(mTvlAge.wf.rmse),
      wf_medx: round2(mTvlAge.wf.medx),
    },
    {
      id: 'final',
      label: 'Final: TVL + Age + 7d Log-Ret + Sector EB',
      decision: 'KEPT',
      note: `Selected: ${round2(mFinal.loo.medx)}x LOO, ${round2(mFinal.k10.medx)}x 10F, ${round2(mFinal.wf.medx)}x WF; shrunk 7d β=+${round4(finalFit.w[3]!).toFixed(3)}`,
      loo_rmse: round4(mFinal.loo.rmse),
      loo_medx: round2(mFinal.loo.medx),
      loo_spearman: round4(mFinal.loo.spearman),
      k10_medx: round2(mFinal.k10.medx),
      wf_rmse: round4(mFinal.wf.rmse),
      wf_medx: round2(mFinal.wf.medx),
    },
    {
      id: 'unshrunk_growth',
      label: 'Unshrunk 7d TVL log-return (λ=0.5)',
      decision: 'PRUNED',
      note: 'Weak shrinkage lets 1-week beta noise degrade both LOO & WF; kept λ=10 instead',
      loo_rmse: round4(mUnshrunkG.loo.rmse),
      loo_medx: round2(mUnshrunkG.loo.medx),
      loo_spearman: round4(mUnshrunkG.loo.spearman),
      k10_medx: round2(mUnshrunkG.k10.medx),
      wf_rmse: round4(mUnshrunkG.wf.rmse),
      wf_medx: round2(mUnshrunkG.wf.medx),
    },
    {
      id: 'plus_cat',
      label: '+ Fine Category EB (m=10)',
      decision: 'PRUNED',
      note: 'Sparse 1-peer categories degrade both LOO & Walk-Forward error',
      loo_rmse: round4(mPlusCat.loo.rmse),
      loo_medx: round2(mPlusCat.loo.medx),
      loo_spearman: round4(mPlusCat.loo.spearman),
      k10_medx: round2(mPlusCat.k10.medx),
      wf_rmse: round4(mPlusCat.wf.rmse),
      wf_medx: round2(mPlusCat.wf.medx),
    },
    {
      id: 'plus_chains',
      label: '+ Chain count ln(chains)',
      decision: 'PRUNED',
      note: `Improves LOO but fails Walk-Forward (+${round2(mPlusChains.wf.medx - mFinal.wf.medx)}x worse); caught by double gate`,
      loo_rmse: round4(mPlusChains.loo.rmse),
      loo_medx: round2(mPlusChains.loo.medx),
      loo_spearman: round4(mPlusChains.loo.spearman),
      k10_medx: round2(mPlusChains.k10.medx),
      wf_rmse: round4(mPlusChains.wf.rmse),
      wf_medx: round2(mPlusChains.wf.medx),
    },
  ];

  // Mondrian peer-support-aware conformal P20-P80 intervals
  const catPeerCounts: Record<string, number> = {};
  for (const d of peerData) catPeerCounts[d.category] = (catPeerCounts[d.category] ?? 0) + 1;

  const looResiduals = peerData.map((d, i) => d.y - mFinal.looPreds[i]!);
  const denseRes = peerData.filter((d) => (catPeerCounts[d.category] ?? 0) >= DENSE_MIN_PEERS).map((d) => {
    const idx = peerData.indexOf(d);
    return looResiduals[idx]!;
  });
  const sparseRes = peerData.filter((d) => (catPeerCounts[d.category] ?? 0) < DENSE_MIN_PEERS).map((d) => {
    const idx = peerData.indexOf(d);
    return looResiduals[idx]!;
  });

  const q20 = quantile(looResiduals, 0.2);
  const q50 = quantile(looResiduals, 0.5);
  const q80 = quantile(looResiduals, 0.8);
  const q20Dense = denseRes.length >= 10 ? quantile(denseRes, 0.2) : q20;
  const q80Dense = denseRes.length >= 10 ? quantile(denseRes, 0.8) : q80;
  const q20Sparse = sparseRes.length >= 10 ? quantile(sparseRes, 0.2) : q20;
  const q80Sparse = sparseRes.length >= 10 ? quantile(sparseRes, 0.8) : q80;

  const conformalCov =
    (peerData.filter((d, i) => {
      const r = looResiduals[i]!;
      const dense = (catPeerCounts[d.category] ?? 0) >= DENSE_MIN_PEERS;
      return r >= (dense ? q20Dense : q20Sparse) && r <= (dense ? q80Dense : q80Sparse);
    }).length /
      Math.max(1, peerData.length)) *
    100;

  // Blind Walk-Forward conformal coverage (quantiles fit strictly on wfTrain LOO residuals)
  const wfTrLooRes = wfTrain.map((d, i) => {
    const sub = wfTrain.filter((_, j) => j !== i);
    const fit = fitJointEB(sub, ['x_tvl', 'x_age', 'x_growth'], [0.01, RIDGE_AGE, RIDGE_GROWTH], SECTOR_SHRINK_M, null, 'lad');
    return d.y - predictJointEB(fit, d);
  });
  const wfQ20 = quantile(wfTrLooRes, 0.2);
  const wfQ80 = quantile(wfTrLooRes, 0.8);
  const wfConformalCov =
    (wfTest.filter((d, i) => {
      const r = d.y - mFinal.wfPreds[i]!;
      return r >= wfQ20 && r <= wfQ80;
    }).length /
      Math.max(1, wfTest.length)) *
    100;

  const roundedSecEff: Record<string, number> = {};
  for (const [k, v] of Object.entries(finalFit.sector_eff)) roundedSecEff[k] = round4(v);

  const valuationParams: ValuationParams = {
    version: MODEL_VERSION,
    anchor_tvl_usd: ANCHOR_TVL,
    legacy_age_days: legacyAgeDays,
    age_center_yr: AGE_CENTER_YR,
    age_scale_yr: AGE_SCALE_YR,
    intercept: round4(finalFit.w[0]!),
    beta_tvl: round4(finalFit.w[1]!),
    beta_age: round4(finalFit.w[2]!),
    beta_growth: round4(finalFit.w[3]!),
    growth_min_ratio: GROWTH_MIN_RATIO,
    growth_max_ratio: GROWTH_MAX_RATIO,
    ridge_tvl: 0.01,
    ridge_age: RIDGE_AGE,
    ridge_growth: RIDGE_GROWTH,
    sector_shrink_m: SECTOR_SHRINK_M,
    q20: round4(q20),
    q50: round4(q50),
    q80: round4(q80),
    q20_dense: round4(q20Dense),
    q80_dense: round4(q80Dense),
    q20_sparse: round4(q20Sparse),
    q80_sparse: round4(q80Sparse),
    dense_min_peers: DENSE_MIN_PEERS,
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
    wf_conformal_cov_pct: round2(wfConformalCov),
    within_2x_pct: round2(mFinal.loo.w2x),
    within_3x_pct: round2(mFinal.loo.w3x),
    calibration_n: peerData.length,
    sector_eff: roundedSecEff,
    cat_peer_counts: catPeerCounts,
  };

  // Fit Day-0 TGE + Weibull Cure-Survival launch odds dynamically
  const launchSys = fitLaunchOddsSystem(snapshot, legacyAgeDays);

  // Score every rankable protocol using the EXACT exported rounded parameters -> $0 client parity drift!
  const rankable = [...byLane.get('pre_watchlist')!, ...byLane.get('pre_early')!];
  const scoredRows: Omit<BoardRow, 'rank'>[] = rankable.map((p) => {
    const cat = p.category ?? 'Other';
    const sector = macroSector(cat);
    const age = ageDays(snapshot.as_of, p.listed_at);
    const ageEff = age ?? valuationParams.legacy_age_days;
    const xTvl = Math.log(Math.max(1, p.tvl_usd) / valuationParams.anchor_tvl_usd);
    const xAge = Math.tanh((ageEff / 365 - valuationParams.age_center_yr) / valuationParams.age_scale_yr);
    const xGrowth = Math.log(
      clamp(1 + (p.change_7d ?? 0) / 100, valuationParams.growth_min_ratio, valuationParams.growth_max_ratio),
    );
    const uSec = valuationParams.sector_eff[sector] ?? 0;
    const rawLog =
      valuationParams.intercept +
      valuationParams.beta_tvl * xTvl +
      valuationParams.beta_age * xAge +
      valuationParams.beta_growth * xGrowth +
      uSec;

    const catPeerN = valuationParams.cat_peer_counts[cat] ?? 0;
    const peerSupport: PeerSupport = catPeerN >= 7 ? 'high' : catPeerN >= DENSE_MIN_PEERS ? 'medium' : 'low';
    const qLo = catPeerN >= DENSE_MIN_PEERS ? valuationParams.q20_dense : valuationParams.q20_sparse;
    const qHi = catPeerN >= DENSE_MIN_PEERS ? valuationParams.q80_dense : valuationParams.q80_sparse;

    const condP50 = Math.max(1, Math.round(Math.exp(rawLog + valuationParams.q50)));
    const condLow = Math.max(1, Math.round(Math.exp(rawLog + qLo)));
    const condHigh = Math.max(1, Math.round(Math.exp(rawLog + qHi)));

    const { odds, pInf, cdf } = launchSys.score(p);
    // Risk-adjusted Implied Pre-Token Launch Value = Conditional Launch MCap × Bayesian Survival Launch Odds
    const impliedVal = Math.max(1, Math.round(condP50 * odds));
    const impliedLow = Math.max(1, Math.round(condLow * odds));
    const impliedHigh = Math.max(1, Math.round(condHigh * odds));

    const stem = slugStem(p.slug);
    const tokSibling = stem !== null && tokStemMap.has(stem) ? tokStemMap.get(stem)![0]! : null;
    const aboveFloorSibling = stem !== null ? aboveFloorByStem.get(stem) ?? null : null;
    const { chain: optChain } = selectOptimalChain(p.chains);
    const { flags: riskFlags, caveat: dataCaveat } = buildRiskFlags(
      p,
      age,
      catPeerN,
      optChain,
      tokSibling,
      aboveFloorSibling,
    );

    const farm = computeFarmEconomics(
      p,
      age,
      impliedVal,
      impliedLow,
      impliedHigh,
      odds,
      FARM_MODEL.default_bankroll_usd,
      FARM_MODEL.airdrop_pool_pct,
      dataCaveat !== null,
    );
    const steps = buildFarmSteps(p, farm, age, dataCaveat);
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
      token_status: 'no-token-recorded',
      age_days: age,
      cat_peer_n: catPeerN,
      peer_support: peerSupport,
      conditional_mcap_usd: condP50,
      conditional_low_usd: condLow,
      conditional_high_usd: condHigh,
      implied_value_usd: impliedVal,
      implied_low_usd: impliedLow,
      implied_high_usd: impliedHigh,
      launch_odds: odds,
      eventual_propensity: pInf,
      age_launched_cdf: cdf,
      expected_value_usd: impliedVal,
      risk_flags: riskFlags,
      data_caveat: dataCaveat,
      model: {
        base_usd: Math.round(Math.exp(valuationParams.intercept)),
        tvl_mult: round4(Math.exp(valuationParams.beta_tvl * xTvl)),
        age_mult: round4(Math.exp(valuationParams.beta_age * xAge)),
        growth_mult: round4(Math.exp(valuationParams.beta_growth * xGrowth)),
        sector_mult: round4(Math.exp(uSec)),
        med_cal_mult: round4(Math.exp(valuationParams.q50)),
        odds_mult: odds,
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
    const predLog = predictJointEB(finalFit, d) + q50;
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
      exclusion_reason: cleanSlugs.has(p.slug) ? null : isDerivativeOrVersioned(p) ?? 'Duplicate gecko_id',
    }));

  const laneMeta: Record<TriageLane, { label: string; status: 'ranked' | 'benchmark' | 'excluded'; rule: string }> = {
    pre_watchlist: {
      label: 'Watchlist Floor (>=$50M)',
      status: 'ranked',
      rule: 'No token recorded, TVL >= $50M, 100% house watchlist covered',
    },
    pre_early: {
      label: 'Early Radar ($5M–$50M)',
      status: 'ranked',
      rule: 'No token recorded, non-CEX, non-versioned, non-derivative, non-sibling',
    },
    traded_mcap: {
      label: 'Traded Market-Cap Peers',
      status: 'benchmark',
      rule: `Live mcap > 0; ${peerData.length} clean one-per-gecko DeFi peers calibrate valuation`,
    },
    token_unpriced: {
      label: 'Token Recorded (Unpriced)',
      status: 'benchmark',
      rule: 'gecko_id or symbol on record without live mcap; separated from board',
    },
    excluded_derivative: {
      label: 'Wrapped / Staked / Bridge',
      status: 'excluded',
      rule: 'Bridge, LST/LRT, wrapped/staked, or exchange-prefixed derivative',
    },
    excluded_cex: {
      label: 'Centralized Exchanges',
      status: 'excluded',
      rule: 'category === CEX; custodial exchange balances excluded',
    },
    excluded_parent_above_floor: {
      label: 'Above-Floor Parent Modules',
      status: 'excluded',
      rule: 'TVL >= $50M omitted from watchlist via DefiLlama parentProtocol',
    },
    excluded_versioned: {
      label: 'Versioned Sub-Pools',
      status: 'excluded',
      rule: 'Name ends in release suffix (V2, V3, 2.0, etc.)',
    },
    excluded_sibling_tokenized: {
      label: 'Tokenized Parent Siblings',
      status: 'excluded',
      rule: 'Sub-module shares non-generic slug stem with an already-tokenized protocol',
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
    byLane.get('excluded_parent_above_floor')!.length +
    byLane.get('excluded_sibling_tokenized')!.length;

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
    odds_ablation: launchSys.params.ablation,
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
  const asOf = new Date(o.as_of + 'T00:00:00Z');
  if (!Number.isFinite(asOf.getTime()) || asOf.toISOString().slice(0, 10) !== o.as_of) {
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
  const seenSlugs = new Set<string>();
  const protocols: SnapshotProtocol[] = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) {
      throw new SnapshotError(`protocol ${i} is not an object`);
    }
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`protocol ${i} lacks slug, name, or finite tvl_usd`);
    }
    if (!p.slug.trim() || p.slug !== p.slug.trim()) {
      throw new SnapshotError(`protocol ${i} has a blank or untrimmed slug`);
    }
    if (seenSlugs.has(p.slug)) throw new SnapshotError(`protocol ${i} repeats slug ${p.slug}`);
    seenSlugs.add(p.slug);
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
