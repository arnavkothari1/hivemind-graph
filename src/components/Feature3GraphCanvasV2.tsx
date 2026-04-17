import { curveCatmullRom, line } from "d3";
import { useMemo } from "react";
import { FEATURE3_V2_CANVAS, type Feature3V2Layout, type Feature3V2Point } from "../lib/feature3V2Layout";
import type { Feature3V2Hover, Feature3V2Scenario, Feature3V2State } from "../types/feature3V2";

interface Feature3GraphCanvasV2Props {
  scenario: Feature3V2Scenario;
  state: Feature3V2State;
  layout: Feature3V2Layout;
  visibleHoldingIds: string[];
  visiblePathIds: string[];
  visibleBridgeIds: string[];
  visibleContextNodeIds: string[];
  overflowCount: number;
  onHoldingSelect: (holdingId: string) => void;
  onPathSelect: (pathId: string) => void;
  onHoverChange: (hover: Feature3V2Hover) => void;
  onBackgroundClick: () => void;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const toLines = (text: string, maxChars: number, maxLines = 2) => {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars) {
      current = next;
      continue;
    }

    lines.push(current);
    current = word;

    if (lines.length === maxLines - 1) {
      break;
    }
  }

  if (lines.length < maxLines && current) {
    lines.push(current);
  }

  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    lines[lines.length - 1] = `${lines[lines.length - 1].slice(0, Math.max(maxChars - 1, 0))}…`;
  }

  return lines;
};

const pointLine = line<Feature3V2Point>()
  .x((point) => point.x)
  .y((point) => point.y)
  .curve(curveCatmullRom.alpha(0.55));

const holdingSize = (exploreMode: boolean) =>
  exploreMode ? { width: 158, height: 92 } : { width: 186, height: 112 };

const bridgeSize = { width: 114, height: 40 };
const contextSize = { width: 112, height: 36 };

export function Feature3GraphCanvasV2({
  scenario,
  state,
  layout,
  visibleHoldingIds,
  visiblePathIds,
  visibleBridgeIds,
  visibleContextNodeIds,
  overflowCount,
  onHoldingSelect,
  onPathSelect,
  onHoverChange,
  onBackgroundClick,
}: Feature3GraphCanvasV2Props) {
  const exploreMode = state.mode === "explore";
  const activePathId =
    state.selection?.type === "path"
      ? state.selection.id
      : state.selection?.type === "holding"
        ? scenario.holdings[state.selection.id]?.primaryPathId ?? null
        : state.hover?.type === "path"
          ? state.hover.id
          : state.hover?.type === "holding"
            ? scenario.holdings[state.hover.id]?.primaryPathId ?? null
            : null;

  const activeHoldingId =
    state.selection?.type === "holding"
      ? state.selection.id
      : state.selection?.type === "path"
        ? scenario.paths[state.selection.id]?.holdingId ?? null
        : state.hover?.type === "holding"
          ? state.hover.id
          : state.hover?.type === "path"
            ? scenario.paths[state.hover.id]?.holdingId ?? null
            : null;

  const activeBridgeId = activePathId ? scenario.paths[activePathId]?.bridgeId ?? null : null;
  const holdCard = holdingSize(exploreMode);

  const pathModels = useMemo(
    () =>
      visiblePathIds.map((pathId) => {
        const path = scenario.paths[pathId];
        const bridge = layout.nodes[path.bridgeId];
        const holding = layout.nodes[path.holdingId];
        const eventAnchor = {
          x: clamp(
            bridge.x,
            FEATURE3_V2_CANVAS.eventCard.x + 88,
            FEATURE3_V2_CANVAS.eventCard.x + FEATURE3_V2_CANVAS.eventCard.width - 88,
          ),
          y: FEATURE3_V2_CANVAS.eventCard.y + FEATURE3_V2_CANVAS.eventCard.height - 5,
        };
        const holdingAnchor = {
          x: holding.x,
          y: holding.y - holdCard.height / 2 + 4,
        };
        const points = [
          eventAnchor,
          { x: eventAnchor.x, y: bridge.y - 34 },
          bridge,
          { x: holding.x, y: bridge.y + 58 },
          holdingAnchor,
        ];

        return {
          path,
          stroke: scenario.holdings[path.holdingId].accentColor,
          d: pointLine(points) ?? "",
        };
      }),
    [holdCard.height, layout.nodes, scenario.holdings, scenario.paths, visiblePathIds],
  );

  const linkModels = useMemo(
    () =>
      scenario.links
        .filter(
          (link) =>
            visibleContextNodeIds.includes(link.source) ||
            visibleContextNodeIds.includes(link.target),
        )
        .filter((link) => layout.nodes[link.source] && layout.nodes[link.target])
        .map((link) => {
          const source = layout.nodes[link.source];
          const target = layout.nodes[link.target];
          const bend =
            source.x < target.x
              ? Math.max(18, Math.abs(target.x - source.x) * 0.12)
              : -Math.max(18, Math.abs(target.x - source.x) * 0.12);
          return {
            link,
            d:
              pointLine([
                source,
                {
                  x: (source.x + target.x) / 2,
                  y: (source.y + target.y) / 2 + bend,
                },
                target,
              ]) ?? "",
          };
        }),
    [layout.nodes, scenario.links, visibleContextNodeIds],
  );

  const pathOpacity = (pathId: string, rank: number) => {
    if (!activePathId) {
      return exploreMode ? 0.34 : Math.max(0.42, 0.92 - (rank - 1) * 0.1);
    }

    if (state.selection?.type === "path") {
      return pathId === activePathId ? 1 : exploreMode ? 0.14 : 0.05;
    }

    if (state.selection?.type === "holding") {
      return pathId === activePathId ? 1 : exploreMode ? 0.24 : 0.12;
    }

    return pathId === activePathId ? 0.8 : exploreMode ? 0.22 : 0.12;
  };

  const pathWidth = (pathId: string) => {
    if (!activePathId) {
      return exploreMode ? 2.6 : 3.6;
    }

    if (pathId === activePathId) {
      return state.selection?.type === "path" ? 5.2 : 4.4;
    }

    return exploreMode ? 1.7 : 1.2;
  };

  const holdingOpacity = (holdingId: string) => {
    if (!activePathId) {
      return 1;
    }

    if (holdingId === activeHoldingId) {
      return 1;
    }

    return exploreMode ? 0.48 : 0.18;
  };

  const bridgeOpacity = (bridgeId: string) => {
    if (!activePathId) {
      return exploreMode ? 0.72 : 0.88;
    }

    if (bridgeId === activeBridgeId) {
      return 1;
    }

    return exploreMode ? 0.34 : 0.12;
  };

  const contextOpacity = (nodeId: string) => {
    if (!activePathId) {
      return exploreMode ? 0.6 : 0.24;
    }

    const linkTouchesFocusedBridge = scenario.links.some((link) => {
      if (!activeBridgeId) {
        return false;
      }

      return (
        (link.source === nodeId && link.target === activeBridgeId) ||
        (link.target === nodeId && link.source === activeBridgeId)
      );
    });

    if (linkTouchesFocusedBridge) {
      return exploreMode ? 0.48 : 0.18;
    }

    return exploreMode ? 0.2 : 0.08;
  };

  const linkOpacity = (linkId: string, source: string, target: string) => {
    if (!activePathId) {
      return exploreMode ? 0.34 : 0.12;
    }

    if (source === activeBridgeId || target === activeBridgeId) {
      return exploreMode ? 0.38 : 0.18;
    }

    return exploreMode ? 0.16 : 0.06;
  };

  const eventAccent = exploreMode ? "#7fd06d" : "#f07b34";
  const summaryLines = toLines(scenario.event.summary, 94, 2);

  return (
    <div
      data-testid="graph-canvas"
      className={`relative overflow-hidden rounded-[30px] border shadow-panel ${
        exploreMode ? "border-[#193224] bg-[#08100c]" : "border-[#2a1a11] bg-[#090a0d]"
      }`}
    >
      <div
        className={`absolute inset-0 ${
          exploreMode
            ? "bg-[radial-gradient(circle_at_top_right,rgba(127,208,109,0.14),transparent_34%),linear-gradient(180deg,rgba(127,208,109,0.04),transparent_30%)]"
            : "bg-[radial-gradient(circle_at_top_center,rgba(240,123,52,0.16),transparent_34%),linear-gradient(180deg,rgba(255,255,255,0.02),transparent_30%)]"
        }`}
      />
      <svg
        viewBox={`0 0 ${FEATURE3_V2_CANVAS.width} ${FEATURE3_V2_CANVAS.height}`}
        className="relative z-10 h-[690px] w-full"
        aria-label="Event-triggered graph explorer v2"
        onClick={onBackgroundClick}
      >
        <defs>
          <filter id="feature3-v2-glow">
            <feGaussianBlur stdDeviation="10" />
          </filter>
        </defs>

        <rect
          width={FEATURE3_V2_CANVAS.width}
          height={FEATURE3_V2_CANVAS.height}
          fill={exploreMode ? "#08100c" : "#090a0d"}
        />

        <text
          x="24"
          y="30"
          fill={eventAccent}
          fontSize="12"
          fontWeight="700"
          letterSpacing="0.22em"
        >
          {exploreMode ? "EXPLORE FREELY" : "SHOW CASCADE"}
        </text>
        <text
          x="190"
          y="30"
          fill="#6d6660"
          fontSize="12"
        >
          {exploreMode
            ? "All visible holdings and second-order branches remain in frame."
            : "Ranked paths stay event-anchored and explain the causal story first."}
        </text>

        <g
          opacity={state.selection?.type === "path" ? 0.96 : 1}
          style={{ transition: "opacity 220ms ease-out" }}
          onMouseEnter={() => onHoverChange(null)}
          onClick={(event) => event.stopPropagation()}
        >
          <rect
            x={FEATURE3_V2_CANVAS.eventCard.x}
            y={FEATURE3_V2_CANVAS.eventCard.y}
            width={FEATURE3_V2_CANVAS.eventCard.width}
            height={FEATURE3_V2_CANVAS.eventCard.height}
            rx="22"
            fill={exploreMode ? "rgba(19,34,24,0.92)" : "rgba(33,20,18,0.94)"}
            stroke={exploreMode ? "rgba(127,208,109,0.2)" : "rgba(240,123,52,0.24)"}
          />
          <rect
            x={FEATURE3_V2_CANVAS.eventCard.x}
            y={FEATURE3_V2_CANVAS.eventCard.y}
            width={FEATURE3_V2_CANVAS.eventCard.width}
            height={FEATURE3_V2_CANVAS.eventCard.height}
            rx="22"
            fill="none"
            stroke={exploreMode ? "rgba(127,208,109,0.16)" : "rgba(240,123,52,0.12)"}
            filter="url(#feature3-v2-glow)"
          />
          <text x="182" y="98" fill={eventAccent} fontSize="12" fontWeight="700" letterSpacing="0.22em">
            {scenario.event.severity.toUpperCase()}
          </text>
          <text x="340" y="98" fill="#827971" fontSize="12">
            Impact score {scenario.event.impactScore}
          </text>
          <text x="182" y="146" fill="#f3eee8" fontSize="27" fontWeight="700">
            {scenario.event.title}
          </text>
          {summaryLines.map((lineText, index) => (
            <text key={lineText} x="182" y={188 + index * 24} fill="#918880" fontSize="16">
              {lineText}
            </text>
          ))}
          <text x="182" y="226" fill="#6e6660" fontSize="13">
            Recovery window {scenario.event.recoveryWindow} • {scenario.event.affectedHoldingsCount} affected holdings
          </text>
        </g>

        <text x="24" y="288" fill="#6c645e" fontSize="11.5" fontWeight="700" letterSpacing="0.18em">
          CASCADE CHANNELS
        </text>
        {overflowCount > 0 && !exploreMode ? (
          <text x="190" y="288" fill="#6c645e" fontSize="11.5">
            +{overflowCount} holdings remain in overflow until selected
          </text>
        ) : null}

        {linkModels.map(({ link, d }) => (
          <g key={link.id} opacity={linkOpacity(link.id, link.source, link.target)}>
            <path
              d={d}
              fill="none"
              stroke={exploreMode ? "#4f6a56" : "#3f403e"}
              strokeWidth={link.weight === "high" ? 2.2 : link.weight === "medium" ? 1.8 : 1.2}
              strokeDasharray={exploreMode ? "5 8" : "4 10"}
            />
          </g>
        ))}

        {pathModels.map(({ path, stroke, d }) => {
          const opacity = pathOpacity(path.id, path.severityRank);
          const width = pathWidth(path.id);
          const bridgePoint = layout.nodes[path.bridgeId];
          const showPathChip = !exploreMode || (activePathId ? path.id === activePathId : false);
          return (
            <g key={path.id}>
              <path
                d={d}
                fill="none"
                stroke={stroke}
                strokeOpacity={opacity * 0.24}
                strokeWidth={width + 6}
                strokeLinecap="round"
                filter="url(#feature3-v2-glow)"
              />
              <path
                d={d}
                fill="none"
                stroke={exploreMode && !activePathId ? "#6e8f73" : stroke}
                strokeOpacity={opacity}
                strokeWidth={width}
                strokeLinecap="round"
                strokeDasharray={exploreMode ? "0" : "10 8"}
              />
              <path
                d={d}
                fill="none"
                stroke="transparent"
                strokeWidth="22"
                onMouseEnter={() => onHoverChange({ type: "path", id: path.id })}
                onMouseLeave={() => onHoverChange(null)}
                onClick={(event) => {
                  event.stopPropagation();
                  onPathSelect(path.id);
                }}
                style={{ cursor: "pointer" }}
              />
              {showPathChip ? (
                <g
                  data-testid={`path-${path.id}`}
                  transform={`translate(${bridgePoint.x},${bridgePoint.y - 34})`}
                  opacity={Math.max(opacity, 0.18)}
                  onMouseEnter={() => onHoverChange({ type: "path", id: path.id })}
                  onMouseLeave={() => onHoverChange(null)}
                  onClick={(event) => {
                    event.stopPropagation();
                    onPathSelect(path.id);
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <rect
                    x="-62"
                    y="-13"
                    width="124"
                    height="24"
                    rx="12"
                    fill="rgba(10,12,14,0.94)"
                    stroke="rgba(255,255,255,0.08)"
                  />
                  <text
                    textAnchor="middle"
                    dy="4"
                    fill={exploreMode && !activePathId ? "#88a18c" : "#d4cac0"}
                    fontSize="10.5"
                    fontWeight="700"
                    letterSpacing="0.08em"
                  >
                    {path.significance.toUpperCase()}
                  </text>
                </g>
              ) : null}
            </g>
          );
        })}

        {visibleContextNodeIds.map((nodeId) => {
          const node = scenario.nodes.find((entry) => entry.id === nodeId);
          const point = layout.nodes[nodeId];
          if (!node || !point) {
            return null;
          }

          return (
            <g
              key={nodeId}
              opacity={contextOpacity(nodeId)}
              transform={`translate(${point.x},${point.y})`}
              onMouseEnter={() => onHoverChange({ type: "context", id: nodeId })}
              onMouseLeave={() => onHoverChange(null)}
              style={{ transition: "opacity 220ms ease-out" }}
            >
              <rect
                x={-contextSize.width / 2}
                y={-contextSize.height / 2}
                width={contextSize.width}
                height={contextSize.height}
                rx="10"
                fill={exploreMode ? "rgba(127,208,109,0.05)" : "rgba(255,255,255,0.02)"}
                stroke={exploreMode ? "rgba(127,208,109,0.14)" : "rgba(255,255,255,0.06)"}
              />
              <text textAnchor="middle" dy="4" fill={exploreMode ? "#9ab8a2" : "#746c66"} fontSize="10.5" fontWeight="700" letterSpacing="0.08em">
                {node.shortLabel?.toUpperCase() ?? node.label.toUpperCase()}
              </text>
            </g>
          );
        })}

        {visibleBridgeIds.map((bridgeId) => {
          const bridge = scenario.nodes.find((entry) => entry.id === bridgeId);
          const point = layout.nodes[bridgeId];
          if (!bridge || !point) {
            return null;
          }

          return (
            <g
              key={bridgeId}
              transform={`translate(${point.x},${point.y})`}
              opacity={bridgeOpacity(bridgeId)}
              style={{ transition: "opacity 220ms ease-out" }}
            >
              <rect
                x={-bridgeSize.width / 2}
                y={-bridgeSize.height / 2}
                width={bridgeSize.width}
                height={bridgeSize.height}
                rx="12"
                fill={bridge.tone === "beneficiary" ? "rgba(116,210,113,0.1)" : "rgba(255,255,255,0.03)"}
                stroke={
                  bridgeId === activeBridgeId
                    ? bridge.tone === "beneficiary"
                      ? "rgba(116,210,113,0.42)"
                      : "rgba(240,123,52,0.28)"
                    : "rgba(255,255,255,0.08)"
                }
              />
              <text textAnchor="middle" y="-2" fill="#ded5cc" fontSize="11.5" fontWeight="700">
                {bridge.shortLabel}
              </text>
              <text textAnchor="middle" y="12" fill="#7a726d" fontSize="9.5" letterSpacing="0.08em">
                {bridge.eyebrow?.toUpperCase()}
              </text>
            </g>
          );
        })}

        {visibleHoldingIds.map((holdingId) => {
          const holding = scenario.holdings[holdingId];
          const point = layout.nodes[holdingId];
          const summaryLines = toLines(holding.summary, exploreMode ? 28 : 32, 2);
          const isActive = activeHoldingId === holdingId;
          return (
            <g
              key={holdingId}
              data-testid={`node-${holdingId}`}
              transform={`translate(${point.x},${point.y})`}
              opacity={holdingOpacity(holdingId)}
              onMouseEnter={() => onHoverChange({ type: "holding", id: holdingId })}
              onMouseLeave={() => onHoverChange(null)}
              onClick={(event) => {
                event.stopPropagation();
                onHoldingSelect(holdingId);
              }}
              style={{ cursor: "pointer", transition: "opacity 220ms ease-out, transform 220ms ease-out" }}
            >
              <rect
                x={-holdCard.width / 2}
                y={-holdCard.height / 2}
                width={holdCard.width}
                height={holdCard.height}
                rx="18"
                fill="rgba(18,20,24,0.96)"
                stroke={isActive ? holding.accentColor : "rgba(255,255,255,0.08)"}
                strokeWidth={isActive ? 1.8 : 1}
              />
              <rect
                x={-holdCard.width / 2}
                y={-holdCard.height / 2}
                width={holdCard.width}
                height={holdCard.height}
                rx="18"
                fill="none"
                stroke={holding.accentColor}
                strokeOpacity={isActive ? 0.24 : 0.06}
                filter="url(#feature3-v2-glow)"
              />
              <rect
                x={-holdCard.width / 2 + 16}
                y={-holdCard.height / 2 + 14}
                width="34"
                height="34"
                rx="9"
                fill={`${holding.accentColor}22`}
              />
              <text
                x={-holdCard.width / 2 + 33}
                y={-holdCard.height / 2 + 36}
                textAnchor="middle"
                fill={holding.accentColor}
                fontSize="16"
                fontWeight="700"
              >
                {holding.ticker.slice(0, 1)}
              </text>
              <text x={-holdCard.width / 2 + 60} y={-holdCard.height / 2 + 30} fill="#f2ede7" fontSize="15" fontWeight="700">
                {holding.ticker}
              </text>
              <text x={holdCard.width / 2 - 16} y={-holdCard.height / 2 + 30} textAnchor="end" fill={holding.accentColor} fontSize="15" fontWeight="700">
                {holding.estimatedMove}
              </text>
              <text x={-holdCard.width / 2 + 60} y={-holdCard.height / 2 + 48} fill="#706863" fontSize="10.5">
                {holding.company}
              </text>
              <text x={-holdCard.width / 2 + 16} y={8} fill="#7e756f" fontSize="10.5">
                {holding.exposureLabel.toUpperCase()}
              </text>
              <text x={holdCard.width / 2 - 16} y={8} textAnchor="end" fill={holding.accentColor} fontSize="11" fontWeight="700">
                {holding.exposurePercent}
              </text>
              {summaryLines.map((lineText, index) => (
                <text
                  key={lineText}
                  x={-holdCard.width / 2 + 16}
                  y={exploreMode ? 30 + index * 16 : 32 + index * 17}
                  fill="#817872"
                  fontSize="10.5"
                >
                  {lineText}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
