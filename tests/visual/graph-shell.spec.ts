import { expect, test } from "@playwright/test";
import path from "node:path";

const shotsDir = path.resolve(process.cwd(), "screenshots");

test("captures the phase 2 graph view", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /convert a feed event/i })).toBeVisible();

  await page.screenshot({
    path: path.join(shotsDir, "phase-2-full-page.png"),
    fullPage: true,
  });

  await page.getByTestId("graph-canvas").screenshot({
    path: path.join(shotsDir, "phase-2-graph-canvas.png"),
  });

  await page.getByTestId("event-panel").screenshot({
    path: path.join(shotsDir, "phase-2-event-panel.png"),
  });
});
