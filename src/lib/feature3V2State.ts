import type {
  Feature3V2Hover,
  Feature3V2Mode,
  Feature3V2Selection,
  Feature3V2State,
} from "../types/feature3V2";

export type Feature3V2Action =
  | { type: "set-mode"; mode: Feature3V2Mode }
  | { type: "select-holding"; holdingId: string }
  | { type: "select-path"; pathId: string }
  | { type: "clear-selection" }
  | { type: "set-hover"; hover: Feature3V2Hover }
  | { type: "toggle-holdings" }
  | { type: "reset" };

export const createFeature3V2InitialState = (): Feature3V2State => ({
  mode: "cascade",
  selection: null,
  hover: null,
  showAllHoldings: false,
});

const toggleSelection = (
  current: Feature3V2Selection | null,
  next: Feature3V2Selection,
) => {
  if (current?.type === next.type && current.id === next.id) {
    return null;
  }

  return next;
};

export function feature3V2Reducer(
  state: Feature3V2State,
  action: Feature3V2Action,
): Feature3V2State {
  switch (action.type) {
    case "set-mode":
      if (action.mode === state.mode) {
        return state;
      }

      return {
        ...state,
        mode: action.mode,
        hover: null,
      };
    case "select-holding":
      return {
        ...state,
        selection: toggleSelection(state.selection, {
          type: "holding",
          id: action.holdingId,
        }),
        hover: null,
      };
    case "select-path":
      return {
        ...state,
        selection: toggleSelection(state.selection, {
          type: "path",
          id: action.pathId,
        }),
        hover: null,
      };
    case "clear-selection":
      return {
        ...state,
        selection: null,
        hover: null,
      };
    case "set-hover":
      return {
        ...state,
        hover: action.hover,
      };
    case "toggle-holdings":
      return {
        ...state,
        showAllHoldings: !state.showAllHoldings,
      };
    case "reset":
      return createFeature3V2InitialState();
    default:
      return state;
  }
}
