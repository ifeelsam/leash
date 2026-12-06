// Runs a real `pnpm demo` scenario and stores its stdout with real timing, for the terminal scenes.
import { spawn } from "node:child_process";
import fs from "node:fs";
const [name, scenario, network] = process.argv.slice(2);
const t0 = Date.now();
const events = [];
let buf = "", raw = "";
const p = spawn("pnpm", ["exec", "tsx", "src/demo.ts", scenario, "--network", network], { cwd: "../packages/agent", env: process.env });
const feed = (d) => {
  raw += d; buf += d;
  let i;
  while ((i = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); if (line.startsWith("▸")) events.push({ t: (Date.now() - t0) / 1000, text: line }); }
};
p.stdout.on("data", (d) => feed(d.toString()));
p.stderr.on("data", (d) => process.stderr.write(d));
p.on("close", (code) => {
  let summary = null;
  try { summary = JSON.parse(raw.slice(raw.indexOf('{\n  "scenario"'), raw.lastIndexOf("}") + 1)); } catch {}
  fs.writeFileSync(`src/runs/${name}.json`, JSON.stringify({ scenario, network, code, seconds: (Date.now() - t0) / 1000, events, summary }, null, 1));
  console.log(name, "exit", code, events.length, "steps", summary?.outcome?.status, summary?.outcome?.tx);
});
