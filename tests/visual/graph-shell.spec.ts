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
  await expect(page.getByRole("heading", { name: /one event reveals/i })).toBeVisible();
  await expect(page.getByText(/show cascade/i)).toBeVisible();

  await captureState(page, "default-event-state");

  await page.getByTestId("node-holding-orion").click();
  await expect(page.getByText(/Holding impact/i)).toBeVisible();
  await expect(page.getByTestId("event-panel").getByText(/^Orion Semi$/i).first()).toBeVisible();
  await page.getByTestId("node-holding-vector").hover();
  await expect(page.getByTestId("event-panel").getByText(/^Orion Semi$/i).first()).toBeVisible();
  await captureState(page, "holding-selected-state");

  await page.getByTestId("reset-view").click();
  await expect(page.getByTestId("event-panel").getByText(/^Portfolio impact$/i)).toBeVisible();

  await page.getByTestId("edge-event-orion").click({ force: true });
  await expect(page.getByText(/Edge metadata/i)).toBeVisible();
  await expect(page.getByTestId("event-panel").getByText(/^Dependency$/i)).toBeVisible();
  await page.getByTestId("node-holding-vector").hover();
  await expect(page.getByText(/Edge metadata/i)).toBeVisible();
  await captureState(page, "edge-selected-state");

  await page.getByTestId("toggle-explore").hover();
  await page.getByTestId("toggle-explore").click();
  await expect(page.getByText(/Expanded context/i)).toBeVisible();
  await captureState(page, "explore-freely-state");
});
