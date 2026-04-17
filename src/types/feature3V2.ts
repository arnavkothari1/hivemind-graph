import type { EventBrief } from "./graph";

export type Feature3V2Mode = "cascade" | "explore";
export type Feature3V2ScenarioId = "compact" | "default" | "dense";
export type Feature3V2NodeKind = "event" | "bridge" | "holding" | "context";
export type Feature3V2Tone = "negative" | "beneficiary" | "neutral";

export interface Feature3V2Event extends EventBrief {
  id: string;
  sourceLabel: string;
  recoveryWindow: string;
  affectedHoldingsCount: number;
  keyInsight: string;
}

export interface Feature3V2Node {
  id: string;
  label: string;
  shortLabel?: string;
  kind: Feature3V2NodeKind;
  tone: Feature3V2Tone;
  description: string;
  eyebrow?: string;
}

export interface Feature3V2Holding {
  id: string;
  ticker: string;
  company: string;
  summary: string;
  dependencyPercent: string;
  switchingCost: string;
  exposureLabel: string;
  exposurePercent: string;
  estimatedMove: string;
  severityRank: number;
  severityScore: number;
  accentColor: string;
  tone: Exclude<Feature3V2Tone, "neutral">;
  primaryPathId: string;
}

export interface Feature3V2Path {
  id: string;
  holdingId: string;
  bridgeId: string;
  title: string;
  summary: string;
  significance: string;
  dependencyPercent: string;
  switchingCost: string;
  estimatedWindow: string;
  severityRank: number;
  severityScore: number;
  tone: Exclude<Feature3V2Tone, "neutral">;
  components: string[];
}

export interface Feature3V2Link {
  id: string;
  source: string;
  target: string;
  label: string;
  weight: "low" | "medium" | "high";
}

export interface Feature3V2Scenario {
  id: Feature3V2ScenarioId;
  label: string;
  event: Feature3V2Event;
  nodes: Feature3V2Node[];
  holdings: Record<string, Feature3V2Holding>;
  paths: Record<string, Feature3V2Path>;
  links: Feature3V2Link[];
  holdingOrder: string[];
  eventContextNodeIds: string[];
  exploreContextNodeIds: string[];
  cascadeVisibleNegativeLimit: number;
  cascadeVisibleBeneficiaryLimit: number;
  exploreVisibleLimit: number;
}

export type Feature3V2Selection =
  | { type: "holding"; id: string }
  | { type: "path"; id: string };

export type Feature3V2Hover =
  | { type: "holding"; id: string }
  | { type: "path"; id: string }
  | { type: "context"; id: string }
  | null;

export interface Feature3V2State {
  mode: Feature3V2Mode;
  selection: Feature3V2Selection | null;
  hover: Feature3V2Hover;
  showAllHoldings: boolean;
}

export type Feature3V2UIState =
  | "event"
  | "holding-selected"
  | "path-selected"
  | "explore-freely";
