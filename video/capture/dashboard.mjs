// Records the real dashboard (1920x1080) against live chains. Session "main": browse + reasoning. Session "approve": owner approves a queued Hedera action via a local test wallet.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { createPublicClient, createWalletClient, defineChain, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
const hederaTestnet = defineChain({ id: 296, name: "Hedera Testnet", nativeCurrency: { name: "HBAR", symbol: "HBAR", decimals: 18 }, rpcUrls: { default: { http: ["https://testnet.hashio.io/api"] } } });

const env = Object.fromEntries(fs.readFileSync("../.env.local", "utf8").split("\n").map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^"|"$/g, "")]));
const URL = fs.readFileSync("/tmp/dash-url.txt", "utf8").trim();
const session = process.argv[2];
const acct = privateKeyToAccount(env.DEPLOYER_PRIVATE_KEY);
const pub = createPublicClient({ chain: hederaTestnet, transport: http() });
const wal = createWalletClient({ account: acct, chain: hederaTestnet, transport: http() });

const browser = await chromium.launch();
const dir = `/tmp/rec-${session}`; fs.rmSync(dir, { recursive: true, force: true });
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir, size: { width: 1920, height: 1080 } } });
const page = await ctx.newPage();

// visible cursor overlay (Playwright videos don't draw one)
await page.addInitScript(() => {
  addEventListener("DOMContentLoaded", () => {
    const c = document.createElement("div");
    c.style.cssText = "position:fixed;z-index:99999;left:0;top:0;width:26px;height:26px;pointer-events:none;transition:none";
    c.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M5 3 L5 19 L9.3 15.2 L12 21 L14.4 20 L11.8 14.3 L17.5 14 Z" fill="#fff" stroke="#000" stroke-width="1.2" stroke-linejoin="round"/></svg>';
    document.body.appendChild(c);
    addEventListener("mousemove", (e) => { c.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; });
  });
});

if (session === "approve") {
  await page.exposeFunction("__rpc", async (method, params) => {
    if (method === "eth_requestAccounts" || method === "eth_accounts") return [acct.address];
    if (method === "wallet_switchEthereumChain") return null;
    if (method === "eth_chainId") return "0x128";
    if (method === "eth_sendTransaction") {
      const t = params[0];
      const gas = await pub.estimateGas({ account: acct, to: t.to, data: t.data });
      return wal.sendTransaction({ to: t.to, data: t.data, type: "legacy", gas: (gas * 125n) / 100n, gasPrice: await pub.getGasPrice() });
    }
    return pub.request({ method, params });
  });
  await page.addInitScript(() => { window.ethereum = { request: ({ method, params }) => window.__rpc(method, params), on() {}, removeListener() {} }; });
}

const move = async (loc, ms = 700) => { const b = await loc.boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 28 }); await page.waitForTimeout(ms); };
await page.goto(URL, { waitUntil: "networkidle", timeout: 90000 });
await page.mouse.move(900, 500);
await page.waitForSelector("text=Executed", { timeout: 90000 });
await page.waitForTimeout(2500);

if (session === "main") {
  const row = (t) => page.locator("li", { hasText: t }).first();
  await move(row("Buy · 70 tUSD").locator("button").first()); await row("Buy · 70 tUSD").locator("button").first().click();
  await page.waitForSelector("text=hash matches", { timeout: 60000 }); await page.waitForTimeout(4500);
  await row("Buy · 70 tUSD").locator("button").first().click(); await page.waitForTimeout(700);
  await move(row("Proposal rejected").locator("button").first()); await row("Proposal rejected").locator("button").first().click();
  await page.waitForTimeout(5500);
  await row("Proposal rejected").locator("button").first().click(); await page.waitForTimeout(600);
  await page.mouse.move(700, 600, { steps: 20 });
  await page.mouse.wheel(0, 700); await page.waitForTimeout(2500);
  await page.mouse.wheel(0, -700); await page.waitForTimeout(1500);
} else {
  const connect = page.getByText("Connect owner wallet");
  await move(connect); await connect.click();
  await page.waitForSelector("text=owner 0x", { timeout: 30000 }); await page.waitForTimeout(2500);
  const pending = page.locator("li", { hasText: "awaiting owner" }).filter({ hasText: "Hedera" }).first();
  await pending.scrollIntoViewIfNeeded(); await page.waitForTimeout(1500);
  const id = (await pending.innerText()).match(/id (\d+)/)[1];
  const approve = pending.getByRole("button", { name: "Approve" });
  await move(approve, 1200); await approve.click();
  await page.waitForSelector("text=Approving…", { timeout: 5000 }).catch(() => {});
  await page.locator("li", { hasText: new RegExp(`id ${id} ·`) }).filter({ hasText: "resolved" }).first().waitFor({ timeout: 150000 });
  await page.waitForTimeout(5000);
}
await ctx.close(); await browser.close();
const f = fs.readdirSync(dir).find((x) => x.endsWith(".webm"));
const out = `public/footage/dash-${session}.mp4`;
const { execFileSync } = await import("node:child_process");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(dir, f), "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", "-r", "30", out]);
console.log("wrote", out);
