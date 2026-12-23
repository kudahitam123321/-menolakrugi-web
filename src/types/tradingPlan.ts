export type PlanLevel = 'ok' | 'warn' | 'danger' | 'eye';
export type PlanType  = string; // dynamic — admin can create any named plan

export interface PlanStep {
  level: PlanLevel;
  text: string;
}

// ─── Tree node types ──────────────────────────────────────────────────────────

export interface TreeChoice {
  id: string;
  label: string;
  nextId: string; // ID of next question or result; empty string = unconnected
  imageUrl?: string; // optional illustration; when any choice has one, choices render as picture cards
}

export interface TreeQuestion {
  id: string;
  type: 'question';
  text: string;
  note?: string; // optional note shown under the question; line breaks are kept
  choices: TreeChoice[];
}

// Label on a result: setups with a good profit in the backtest journal, or high risk ones. No numbers: the data is not final yet.
export const PRIORITAS = {
  utama:    { label: 'UTAMA',     color: '#22c55e' },
  profit:   { label: 'PROFIT',    color: '#eab308' },
  highrisk: { label: 'HIGH RISK', color: '#ef4444' },
} as const;
export type Prioritas = keyof typeof PRIORITAS;

export interface TreeResult {
  id: string;
  type: 'result';
  cls: 'rc-ok' | 'rc-warn' | 'rc-danger';
  title: string;
  steps: PlanStep[];
  imageUrl?: string;
  prioritas?: Prioritas;
}

export type TreeNode = TreeQuestion | TreeResult;

export interface TreePlanConfig {
  rootId: string;                  // ID of the starting question
  nodes: Record<string, TreeNode>; // all nodes keyed by ID
  keyrules: PlanStep[];            // always shown after any result
  jurnalId?: string;               // trading_accounts.id of the backtest journal opened by "Lihat data backtest"
}

export interface TradingPlanConfigRow {
  id: string;
  plan_type: PlanType;
  config: TreePlanConfig;
  updated_at: string;
}
