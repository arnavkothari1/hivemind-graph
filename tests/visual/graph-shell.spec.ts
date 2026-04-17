import { expect, test, type Page } from "@playwright/test";
import path from "node:path";

const shotsDir = path.resolve(process.cwd(), "screenshots");
const prefix = process.env.SHOT_PREFIX ?? "feature-3-v2";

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

test("captures the feature 3 v2 interaction states", async ({ page }) => {
  await page.goto("/?scenario=default");
  await expect(page.getByText(/Signal/i)).toBeVisible();
  await expect(page.getByTestId("toggle-cascade")).toBeVisible();
  await expect(
    page.getByTestId("event-panel").getByRole("heading", { name: /Event summary/i }),
  ).toBeVisible();

  await captureState(page, "default-event-state");

  await page.getByTestId("node-holding-aapl").click();
  await expect(
    page.getByTestId("event-panel").getByRole("heading", { name: /Holding detail/i }),
  ).toBeVisible();
  await expect(page.getByTestId("event-panel").getByText(/^AAPL$/i).first()).toBeVisible();
  await captureState(page, "holding-selected-state");

  await page.getByTestId("path-path-aapl-3nm").click({ force: true });
  await expect(
    page.getByTestId("event-panel").getByRole("heading", { name: /Path detail/i }),
  ).toBeVisible();
  await expect(page.getByTestId("event-panel").getByText(/3nm wafer allocation/i)).toBeVisible();
  await captureState(page, "path-selected-state");

  await page.getByTestId("toggle-explore").click();
  await page.getByTestId("panel-clear-selection").click();
  await expect(
    page.getByTestId("event-panel").getByRole("heading", { name: /^Explore freely$/i }),
  ).toBeVisible();
  await expect(page.getByText(/Expanded network/i)).toBeVisible();
  await captureState(page, "explore-freely-state");

  await page.goto("/?scenario=dense");
  await expect(page.getByText(/Dense scenario/i)).toBeVisible();
  await expect(page.getByText(/10 holdings are mapped/i)).toBeVisible();
  await expect(page.getByTestId("toggle-overflow-holdings")).toBeVisible();
  await page.getByTestId("toggle-explore").click();
  await expect(
    page.getByTestId("event-panel").getByRole("heading", { name: /Explore freely/i }),
  ).toBeVisible();
  await captureState(page, "ten-holdings-state");
});
