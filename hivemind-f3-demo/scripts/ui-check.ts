/**
 * ui-check.ts — Screenshot-based UI validation using Playwright + Gemini Vision
 *
 * Usage:
 *   npm run ui-check               (run once against localhost:3000)
 *   BASE_URL=http://localhost:3002 npm run ui-check
 *   npm run ui-check:watch         (re-run on file changes)
 *
 * Set GEMINI_API_KEY in .env.local (auto-loaded below).
 *
 * Rate-limit handling: Gemini free tier allows 15 RPM. If a 429 is returned, the
 * script parses the "Please retry in Xs" from the error and waits automatically
 * before retrying once. No action needed from you.
 */

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { chromium, type Page } from "playwright";
import { GoogleGenerativeAI }  from "@google/generative-ai";
import * as fs   from "fs";
import * as path from "path";

// ─── API setup ────────────────────────────────────────────────────────────────

if (!process.env.GEMINI_API_KEY) {
  console.warn(
    "\n⚠️  GEMINI_API_KEY not set — screenshots will be captured but analysis skipped.\n" +
    "   Add it to hivemind-f3-demo/.env.local:  GEMINI_API_KEY=AIza...\n"
  );
}
const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;
// gemini-2.0-flash-lite has higher free-tier RPD limits than flash
const model = genAI?.getGenerativeModel({ model: "gemini-2.0-flash-lite" }) ?? null;

// ─── Types ───────────────────────────────────────────────────────────────────

interface UICheckResult {
  name:            string;
  pass:            boolean;
  score:           number;
  issues:          string[];
  suggestions:     string[];
  screenshot_path: string;
}

// ─── Utility helpers ──────────────────────────────────────────────────────────

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Extract the suggested wait time (in ms) from a Gemini 429 error message. */
function parseRetryAfterMs(err: unknown): number | null {
  const msg = String(err);
  const m   = msg.match(/Please retry in ([\d.]+)s/);
  if (!m) return null;
  return Math.ceil(parseFloat(m[1])) * 1000 + 3_000; // +3 s buffer
}

// ─── Screenshot capture ───────────────────────────────────────────────────────

async function takeScreenshot(
  url:      string,
  name:     string,
  actions?: (page: Page) => Promise<void>
): Promise<string> {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ colorScheme: "dark" });
  const page    = await context.newPage();
  // 1280×720 keeps token count low (~17 Gemini image tiles vs 24 at 1440×900)
  await page.setViewportSize({ width: 1280, height: 720 });

  // Use domcontentloaded — the app makes external API calls that prevent networkidle
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
  // Wait for a feed card to appear (indicates mock fallback has resolved).
  // The API proxy has a 10s timeout before falling back to mock data.
  try {
    await page.waitForSelector("[data-card-id]", { timeout: 14_000 });
  } catch {
    // If no cards appear, take the screenshot anyway (the test will flag the issue)
  }
  if (actions) await actions(page);

  const screenshotPath = path.join("screenshots", `${name}-${Date.now()}.png`);
  fs.mkdirSync("screenshots", { recursive: true });
  await page.screenshot({ path: screenshotPath, fullPage: false });
  await browser.close();
  return screenshotPath;
}

// ─── Gemini analysis (with automatic 429 retry) ───────────────────────────────

async function callGemini(
  screenshotPath: string,
  checkName:      string,
  criteria:       string[]
): Promise<Omit<UICheckResult, "name" | "screenshot_path">> {
  if (!model) {
    return {
      pass:        false,
      score:       0,
      issues:      ["GEMINI_API_KEY not set"],
      suggestions: ["Add GEMINI_API_KEY=AIza... to .env.local"],
    };
  }

  const imageBuffer = fs.readFileSync(screenshotPath);
  const base64Image = imageBuffer.toString("base64");
  const criteriaText = criteria.map((c, i) => `${i + 1}. ${c}`).join("\n");

  const prompt = `You are a UI quality reviewer for Hivemind — a professional investor intelligence platform.

UI Check: "${checkName}"

Evaluate the screenshot against these criteria:
${criteriaText}

Be specific and actionable. Reference exact colors, spacing, or layout issues when relevant.

Respond ONLY with valid JSON — no markdown fences, no extra text:
{
  "pass": boolean,
  "score": number from 0 to 10,
  "issues": ["problem 1", "problem 2"],
  "suggestions": ["fix 1", "fix 2"]
}`;

  const result = await model.generateContent([
    prompt,
    { inlineData: { mimeType: "image/png", data: base64Image } },
  ]);

  const raw   = result.response.text();
  const clean = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(clean) as Omit<UICheckResult, "name" | "screenshot_path">;
}

/** True if the error indicates the daily quota is fully consumed (not just per-minute). */
function isDailyQuotaExhausted(err: unknown): boolean {
  return String(err).includes("GenerateRequestsPerDayPerProjectPerModel-FreeTier");
}

async function analyzeWithGemini(
  screenshotPath: string,
  checkName:      string,
  criteria:       string[]
): Promise<Omit<UICheckResult, "name" | "screenshot_path">> {
  try {
    return await callGemini(screenshotPath, checkName, criteria);
  } catch (err) {
    // If the daily quota is exhausted, a retry won't help — surface a clear message
    if (isDailyQuotaExhausted(err)) {
      console.log("\n   ⚠️  Daily free-tier quota exhausted for today.");
      console.log("      Screenshot saved — check it manually or retry tomorrow.");
      console.log(`      Screenshot: ${screenshotPath}`);
      return {
        pass:        false,
        score:       0,
        issues:      ["Gemini daily quota exhausted — screenshot captured but not analysed"],
        suggestions: ["Run `npm run ui-check` tomorrow, or upgrade to a paid Gemini API plan"],
      };
    }
    const waitMs = parseRetryAfterMs(err);
    if (waitMs && waitMs < 120_000) {
      const secs = Math.round(waitMs / 1000);
      process.stdout.write(`\n   ⏳ Rate limited — waiting ${secs}s then retrying ... `);
      await sleep(waitMs);
      return await callGemini(screenshotPath, checkName, criteria);
    }
    throw err;
  }
}

// ─── Check definitions ────────────────────────────────────────────────────────

const CHECKS: Array<{
  name:     string;
  actions?: (page: Page) => Promise<void>;
  criteria: string[];
}> = [
  {
    name: "initial-load",
    criteria: [
      "Dark background (#0D0F12 or similar deep dark) — no white or light backgrounds",
      "Left feed panel is visible with event cards that have colored left-border accents",
      "Right graph panel shows an empty state / placeholder (not a blank white box)",
      "Top header bar is visible with the Hivemind wordmark and portfolio info",
      "Typography looks professional — IBM Plex Mono for tickers, DM Sans for prose",
      "Feed cards have clear hierarchy: title, evidence snippet, ticker chips, See in Graph button",
      "No layout overflow, broken elements, or error text visible",
    ],
  },
  {
    name: "after-see-in-graph-click",
    actions: async (page) => {
      await page.waitForSelector('[data-testid="see-in-graph-btn"]', { timeout: 8000 });
      await page.locator('[data-testid="see-in-graph-btn"]').first().click();
      await page.waitForTimeout(2500);
    },
    criteria: [
      "D3 force graph is rendered — SVG nodes and edges are visible",
      "Central event source node (TSM) is visually distinct: larger, red or pulsing border",
      "Portfolio holding nodes (NVDA, AMD, AVGO, INTC) are highlighted in red/cascade color",
      "Cascade path edges between event source and holdings are thicker and red/amber",
      "EventContextPanel is visible on the LEFT edge of the graph panel as a collapsible sidebar",
      "GraphToolbar is visible near the top of the graph with Cascade toggle and zoom controls",
      "The first feed card shows an active/highlighted visual state",
      "Node ticker labels are readable and not overlapping",
    ],
  },
  {
    name: "cascade-toggle-off",
    actions: async (page) => {
      await page.waitForSelector('[data-testid="see-in-graph-btn"]', { timeout: 8000 });
      await page.locator('[data-testid="see-in-graph-btn"]').first().click();
      await page.waitForTimeout(2500);
      const cascadeBtn = page.locator('[data-testid="cascade-toggle"]');
      await cascadeBtn.waitFor({ state: "visible", timeout: 5000 });
      await cascadeBtn.click({ force: true });
      await page.waitForTimeout(800);
    },
    criteria: [
      "After toggling cascade OFF, all graph nodes should be at similar opacity (none faded/dimmed)",
      "Non-cascade edges should be visible (not hidden)",
      "Graph toolbar is still visible and the cascade toggle button no longer has amber/active styling",
      "Graph nodes still render with correct colors and labels",
    ],
  },
  {
    name: "context-panel-collapsed",
    actions: async (page) => {
      await page.waitForSelector('[data-testid="see-in-graph-btn"]', { timeout: 8000 });
      await page.locator('[data-testid="see-in-graph-btn"]').first().click();
      await page.waitForTimeout(2000);
      await page.waitForSelector('[data-testid="context-panel-collapse"]', { timeout: 5000 });
      await page.click('[data-testid="context-panel-collapse"]');
      await page.waitForTimeout(500);
    },
    criteria: [
      "Event context panel is collapsed — only a thin vertical strip remains on the LEFT edge of graph",
      "The thin strip shows a chevron/expand button pointing right",
      "Graph canvas occupies more horizontal space now that the panel is collapsed",
      "Graph nodes and edges are still visible and unaffected by the panel collapse",
    ],
  },
];

// ─── Runner ───────────────────────────────────────────────────────────────────

async function runAllChecks(): Promise<void> {
  const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
  const results: UICheckResult[] = [];

  console.log(`\n🎬 Hivemind UI Validation — ${BASE_URL}`);
  console.log("─".repeat(60));

  for (let i = 0; i < CHECKS.length; i++) {
    const check = CHECKS[i];
    process.stdout.write(`\n📸  [${i + 1}/${CHECKS.length}] ${check.name} ... `);

    let screenshotPath = "";
    try {
      screenshotPath = await takeScreenshot(BASE_URL, check.name, check.actions);
      const analysis  = await analyzeWithGemini(screenshotPath, check.name, check.criteria);
      const result: UICheckResult = { name: check.name, screenshot_path: screenshotPath, ...analysis };
      results.push(result);

      const icon = result.pass ? "✅" : "❌";
      console.log(`${icon}  score ${result.score}/10`);
      if (!result.pass) {
        result.issues.forEach((iss)  => console.log(`       ⚠  ${iss}`));
        result.suggestions.forEach((s) => console.log(`       💡 ${s}`));
      }
    } catch (err) {
      console.log("💥  FAILED");
      console.error(`   ${err}`);
      results.push({
        name:            check.name,
        pass:            false,
        score:           0,
        issues:          [String(err)],
        suggestions:     [],
        screenshot_path: screenshotPath,
      });
    }

    // Brief pause between checks to stay comfortably within 15 RPM
    if (i < CHECKS.length - 1) {
      process.stdout.write("   ⏸  pausing 5s ...");
      await sleep(5_000);
    }
  }

  // ── Report ────────────────────────────────────────────────────────────────
  console.log("\n\n" + "─".repeat(60));
  const passed = results.filter((r) => r.pass).length;
  console.log(`\n🏁  Results: ${passed}/${results.length} checks passed\n`);

  const reportPath = path.join("screenshots", "ui-report.json");
  fs.writeFileSync(reportPath, JSON.stringify(results, null, 2));
  console.log(`📋  Report → ${reportPath}`);

  const failed = results.filter((r) => !r.pass);
  if (failed.length > 0) {
    console.log("\n🔧  Issues to fix:");
    failed.forEach((r) => {
      console.log(`\n  ❌  ${r.name}:`);
      r.issues.forEach((iss) => console.log(`     - ${iss}`));
      if (r.suggestions.length) {
        console.log("     Suggestions:");
        r.suggestions.forEach((s) => console.log(`     → ${s}`));
      }
    });
    process.exit(1);
  }
}

runAllChecks().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
