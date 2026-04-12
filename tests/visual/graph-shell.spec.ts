import { expect, test } from "@playwright/test";
import path from "node:path";

const shotsDir = path.resolve(process.cwd(), "screenshots");

test("captures the phase 1 shell", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /convert a feed event/i })).toBeVisible();

  await page.screenshot({
    path: path.join(shotsDir, "phase-1-full-page.png"),
    fullPage: true,
  });

  await page.getByTestId("graph-canvas").screenshot({
    path: path.join(shotsDir, "phase-1-graph-canvas.png"),
  });

  await page.getByTestId("event-panel").screenshot({
    path: path.join(shotsDir, "phase-1-event-panel.png"),
  });
});
