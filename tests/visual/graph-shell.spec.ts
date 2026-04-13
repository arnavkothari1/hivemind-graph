import { expect, test } from "@playwright/test";
import path from "node:path";

const shotsDir = path.resolve(process.cwd(), "screenshots");
const prefix = process.env.SHOT_PREFIX ?? "phase-2-redo";

test("captures the phase 2 graph view", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /one event reveals/i })).toBeVisible();

  await page.screenshot({
    path: path.join(shotsDir, `${prefix}-full-page.png`),
    fullPage: true,
  });

  await page.getByTestId("graph-canvas").screenshot({
    path: path.join(shotsDir, `${prefix}-graph-canvas.png`),
  });

  await page.getByTestId("event-panel").screenshot({
    path: path.join(shotsDir, `${prefix}-event-panel.png`),
  });
});
