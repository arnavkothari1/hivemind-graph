import { expect, test, type Page } from "@playwright/test";
import path from "node:path";

const shotsDir = path.resolve(process.cwd(), "screenshots");
const prefix = process.env.SHOT_PREFIX ?? "feature-3-correctness";

const captureState = async (page: Page, stateName: string) => {
  await page.screenshot({
    path: path.join(shotsDir, `${prefix}-${stateName}-full-page.png`),
    fullPage: true,
  });

  await page.getByTestId("graph-canvas").screenshot({
    path: path.join(shotsDir, `${prefix}-${stateName}-graph-canvas.png`),
  });

  await page.getByTestId("event-panel").screenshot({
    path: path.join(shotsDir, `${prefix}-${stateName}-event-panel.png`),
  });
};

test("captures the feature 3 interaction states", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/Signal/i)).toBeVisible();
  await expect(page.getByText(/show cascade/i)).toBeVisible();
  await expect(page.getByTestId("event-panel").getByRole("heading", { name: /Event summary/i })).toBeVisible();
  await expect(page.getByTestId("event-panel").getByText(/^Affected holdings$/i)).toBeVisible();

  await captureState(page, "default-event-state");

  await page.getByTestId("node-holding-aapl").click();
  await expect(page.getByTestId("event-panel").getByRole("heading", { name: /Holding detail/i })).toBeVisible();
  await expect(page.getByTestId("event-panel").getByText(/^AAPL$/i).first()).toBeVisible();
  await page.getByTestId("node-holding-nvda").hover();
  await expect(page.getByTestId("event-panel").getByText(/^AAPL$/i).first()).toBeVisible();
  await captureState(page, "holding-selected-state");

  await page.getByTestId("edge-event-aapl").click({ force: true });
  await expect(page.getByTestId("event-panel").getByRole("heading", { name: /Path detail/i })).toBeVisible();
  await expect(page.getByTestId("event-panel").getByText(/^Dependency$/i)).toBeVisible();
  await page.getByTestId("node-holding-nvda").hover();
  await expect(page.getByTestId("event-panel").getByRole("heading", { name: /Path detail/i })).toBeVisible();
  await captureState(page, "edge-selected-state");

  await page.getByTestId("toggle-explore").click();
  await expect(page.getByText(/Expanded context/i)).toBeVisible();
  await expect(page.getByTestId("event-panel").getByRole("heading", { name: /^Path detail$/i })).toBeVisible();
  await page.getByTestId("panel-clear-selection").click();
  await expect(page.getByTestId("event-panel").getByRole("heading", { name: /^Relationship context$/i })).toBeVisible();
  await captureState(page, "explore-freely-state");

  await page.getByTestId("node-watcher-packaging").click();
  await expect(page.getByTestId("event-panel").getByRole("heading", { name: /Related node detail/i })).toBeVisible();
  await expect(page.getByTestId("event-panel").getByText(/Packaging/i).first()).toBeVisible();
  await captureState(page, "related-node-selected-state");

  await page.getByTestId("toggle-overflow-holdings").click();
  await page.getByTestId("panel-holding-holding-intc").click();
  await expect(page.getByTestId("event-panel").getByRole("heading", { name: /Holding detail/i })).toBeVisible();
  await expect(page.getByTestId("event-panel").getByText(/^INTC$/i).first()).toBeVisible();
  await captureState(page, "overflow-holding-selected-state");

  await page.getByTestId("reset-view").click();
  await expect(page.getByTestId("event-panel").getByRole("heading", { name: /^Event summary$/i })).toBeVisible();
  await captureState(page, "reset-event-state");
});
