import type {
  Feature3V2Holding,
  Feature3V2Scenario,
  Feature3V2State,
  Feature3V2UIState,
} from "../types/feature3V2";

export const getFeature3V2UIState = (
  state: Feature3V2State,
): Feature3V2UIState => {
  if (state.selection?.type === "holding") {
    return "holding-selected";
  }

  if (state.selection?.type === "path") {
    return "path-selected";
  }

  return state.mode === "explore" ? "explore-freely" : "event";
};

export const getSelectedHoldingId = (
  scenario: Feature3V2Scenario,
  state: Feature3V2State,
) => {
  if (state.selection?.type === "holding") {
    return state.selection.id;
  }

  if (state.selection?.type === "path") {
    return scenario.paths[state.selection.id]?.holdingId ?? null;
  }

  return null;
};

export const getFocusedPathId = (
  scenario: Feature3V2Scenario,
  state: Feature3V2State,
) => {
  if (state.selection?.type === "path") {
    return state.selection.id;
  }

  if (state.selection?.type === "holding") {
    return scenario.holdings[state.selection.id]?.primaryPathId ?? null;
  }

  if (state.hover?.type === "path") {
    return state.hover.id;
  }

  if (state.hover?.type === "holding") {
    return scenario.holdings[state.hover.id]?.primaryPathId ?? null;
  }

  return null;
};

const rankedVisibleBase = (scenario: Feature3V2Scenario) => {
  if (scenario.holdingOrder.length <= 5) {
    return scenario.holdingOrder.slice();
  }

  const negatives = scenario.holdingOrder.filter(
    (holdingId) => scenario.holdings[holdingId].tone === "negative",
  );
  const beneficiaries = scenario.holdingOrder.filter(
    (holdingId) => scenario.holdings[holdingId].tone === "beneficiary",
  );

  const base = [
    ...negatives.slice(0, scenario.cascadeVisibleNegativeLimit),
    ...beneficiaries.slice(0, scenario.cascadeVisibleBeneficiaryLimit),
  ];

  if (base.length >= 5) {
    return base.slice(0, 5);
  }

  for (const holdingId of scenario.holdingOrder) {
    if (!base.includes(holdingId)) {
      base.push(holdingId);
    }

    if (base.length === 5) {
      break;
    }
  }

  return base;
};

export const getVisibleHoldingIds = (
  scenario: Feature3V2Scenario,
  state: Feature3V2State,
) => {
  if (state.mode === "explore") {
    return scenario.holdingOrder.slice(0, scenario.exploreVisibleLimit);
  }

  const base = rankedVisibleBase(scenario);
  const selectedHoldingId = getSelectedHoldingId(scenario, state);
  if (!selectedHoldingId || base.includes(selectedHoldingId)) {
    return base;
  }

  const selectedHolding = scenario.holdings[selectedHoldingId];
  const next = base.slice();
  let replaceIndex = -1;
  for (let index = next.length - 1; index >= 0; index -= 1) {
    const candidate = scenario.holdings[next[index]];
    if (candidate.tone === selectedHolding.tone) {
      replaceIndex = index;
      break;
    }
  }
  const fallbackIndex = next.length - 1;
  next[replaceIndex >= 0 ? replaceIndex : fallbackIndex] = selectedHoldingId;

  return next;
};

export const getVisiblePathIds = (
  scenario: Feature3V2Scenario,
  visibleHoldingIds: string[],
) =>
  visibleHoldingIds.map((holdingId) => scenario.holdings[holdingId].primaryPathId);

export const getVisibleBridgeIds = (
  scenario: Feature3V2Scenario,
  visiblePathIds: string[],
) =>
  Array.from(
    new Set(visiblePathIds.map((pathId) => scenario.paths[pathId].bridgeId)),
  );

export const getVisibleContextNodeIds = (
  scenario: Feature3V2Scenario,
  state: Feature3V2State,
) =>
  state.mode === "explore"
    ? scenario.exploreContextNodeIds
    : scenario.eventContextNodeIds;

export const getListedHoldings = (
  scenario: Feature3V2Scenario,
  state: Feature3V2State,
  visibleHoldingIds: string[],
) => {
  const holdingIds =
    state.mode === "explore" || state.showAllHoldings
      ? scenario.holdingOrder
      : visibleHoldingIds;

  return holdingIds.map((holdingId) => scenario.holdings[holdingId]);
};

export const getOverflowCount = (
  scenario: Feature3V2Scenario,
  visibleHoldingIds: string[],
) => Math.max(scenario.holdingOrder.length - visibleHoldingIds.length, 0);

export const getHoldingBySelection = (
  scenario: Feature3V2Scenario,
  state: Feature3V2State,
): Feature3V2Holding | null => {
  const holdingId = getSelectedHoldingId(scenario, state);
  return holdingId ? scenario.holdings[holdingId] ?? null : null;
};
