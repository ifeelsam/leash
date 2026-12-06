import { chromium } from "playwright";
const url = process.argv[2], out = process.argv[3];
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
await p.goto(url, { waitUntil: "networkidle", timeout: 90000 });
await p.waitForSelector("text=Executed", { timeout: 90000 });
await p.waitForTimeout(3000);
await p.screenshot({ path: `${out}/1-overview.png` });
// rejected row on Hedera, with the reasoning view
await p.locator("li", { hasText: "Proposal rejected" }).first().locator("button").first().click();
await p.waitForSelector("text=hash matches", { timeout: 60000 });
await p.waitForTimeout(800);
await p.locator("li", { hasText: "Proposal rejected" }).first().scrollIntoViewIfNeeded();
await p.screenshot({ path: `${out}/2-rejected-with-reasoning.png` });
await p.locator("li", { hasText: "Proposal rejected" }).first().locator("button").first().click();
// executed row with verified hash
await p.locator("li", { hasText: "Buy · 70 tUSD" }).first().locator("button").first().click();
await p.waitForTimeout(1200);
await p.locator("li", { hasText: "Buy · 70 tUSD" }).first().scrollIntoViewIfNeeded();
await p.screenshot({ path: `${out}/3-executed-hash-verified.png` });
await p.locator("li", { hasText: "Buy · 70 tUSD" }).first().locator("button").first().click();
// queued awaiting owner (Tachi) + policy
await p.locator("li", { hasText: "awaiting owner" }).first().scrollIntoViewIfNeeded();
await p.waitForTimeout(500);
await p.screenshot({ path: `${out}/4-queued-awaiting-owner.png` });
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(500);
await p.screenshot({ path: `${out}/5-full-page.png`, fullPage: true });
await b.close();
