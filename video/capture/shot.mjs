import { chromium } from "playwright";
const url = process.argv[2];
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
await p.goto(url, { waitUntil: "networkidle", timeout: 90000 });
await p.waitForTimeout(8000);
await p.screenshot({ path: process.argv[3] });
await b.close();
