import type { Feature3V2Mode, Feature3V2Scenario } from "../types/feature3V2";

export const FEATURE3_V2_CANVAS = {
  width: 1180,
  height: 690,
  eventCard: { x: 150, y: 58, width: 880, height: 182 },
};

export interface Feature3V2Point {
  x: number;
  y: number;
}

export interface Feature3V2Layout {
  eventCenter: Feature3V2Point;
  nodes: Record<string, Feature3V2Point>;
}

const bridgePositions: Record<string, Feature3V2Point> = {
  "bridge-3nm": { x: 208, y: 330 },
  "bridge-cowos": { x: 388, y: 314 },
  "bridge-compute": { x: 568, y: 332 },
  "bridge-mobile": { x: 748, y: 314 },
  "bridge-network": { x: 928, y: 332 },
  "bridge-foundry": { x: 1038, y: 332 },
};

const cascadeContextPositions: Record<string, Feature3V2Point> = {
  "context-taiwan": { x: 72, y: 138 },
  "context-risk-desk": { x: 1090, y: 164 },
  "context-packaging": { x: 1076, y: 282 },
};

const exploreContextPositions: Record<string, Feature3V2Point> = {
  "context-taiwan": { x: 72, y: 138 },
  "context-risk-desk": { x: 1090, y: 164 },
  "context-packaging": { x: 1076, y: 282 },
  "context-cloud-demand": { x: 82, y: 332 },
  "context-oem-demand": { x: 114, y: 596 },
  "context-enterprise-budget": { x: 1062, y: 604 },
  "context-alt-foundry": { x: 1076, y: 438 },
};

const exploreHoldingPositions: Record<string, Feature3V2Point> = {
  "holding-aapl": { x: 208, y: 494 },
  "holding-nvda": { x: 388, y: 494 },
  "holding-amd": { x: 568, y: 494 },
  "holding-qcom": { x: 748, y: 494 },
  "holding-avgo": { x: 886, y: 494 },
  "holding-googl": { x: 388, y: 614 },
  "holding-amzn": { x: 568, y: 614 },
  "holding-mrvl": { x: 886, y: 614 },
  "holding-mediatek": { x: 748, y: 614 },
  "holding-intc": { x: 1056, y: 554 },
};

const interpolate = (start: number, end: number, index: number, count: number) => {
  if (count <= 1) {
    return (start + end) / 2;
  }

  return start + ((end - start) / (count - 1)) * index;
};

const cascadeHoldingPositions = (holdingIds: string[]) =>
  Object.fromEntries(
    holdingIds.map((holdingId, index) => [
      holdingId,
      {
        x: interpolate(196, 1012, index, holdingIds.length),
        y: 536,
      },
    ]),
  ) as Record<string, Feature3V2Point>;

export const buildFeature3V2Layout = (
  scenario: Feature3V2Scenario,
  mode: Feature3V2Mode,
  visibleHoldingIds: string[],
): Feature3V2Layout => {
  const nodes: Record<string, Feature3V2Point> = {
    [scenario.event.id]: {
      x: FEATURE3_V2_CANVAS.eventCard.x + FEATURE3_V2_CANVAS.eventCard.width / 2,
      y: FEATURE3_V2_CANVAS.eventCard.y + FEATURE3_V2_CANVAS.eventCard.height / 2,
    },
  };

  for (const [nodeId, point] of Object.entries(bridgePositions)) {
    nodes[nodeId] = point;
  }

  const holdingPositions =
    mode === "explore"
      ? exploreHoldingPositions
      : cascadeHoldingPositions(visibleHoldingIds);

  for (const holdingId of visibleHoldingIds) {
    nodes[holdingId] = holdingPositions[holdingId];
  }

  const contextPositions =
    mode === "explore" ? exploreContextPositions : cascadeContextPositions;
  for (const [nodeId, point] of Object.entries(contextPositions)) {
    nodes[nodeId] = point;
  }

  return {
    eventCenter: nodes[scenario.event.id],
    nodes,
  };
};
