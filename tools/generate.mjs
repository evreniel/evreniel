#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadStats } from "./lib/github.mjs";
import { renderBanner } from "./lib/galaxy.mjs";
import { renderSnake } from "./lib/snake.mjs";
import { renderStats } from "./lib/stats.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUTS = { stats: "stats.svg", banner: "banner.svg", snake: "contributions.svg" };

function parse(argv) {
  const options = { data: false, out: null, config: null, seed: null };
  const targets = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const take = (flag) => {
      const value = argv[++i];
      if (!value || value.startsWith("--")) throw new Error(`${flag} requires a value`);
      return value;
    };
    if (arg === "--data") options.data = true;
    else if (arg === "--out") options.out = take(arg);
    else if (arg === "--config") options.config = take(arg);
    else if (arg === "--seed") options.seed = Number(take(arg));
    else if (arg.startsWith("--")) throw new Error(`unknown flag: ${arg}`);
    else targets.push(arg);
  }
  if (!targets.length) targets.push("all");
  const resolved = targets.includes("all") ? ["stats", "banner", "snake"] : targets;
  for (const target of resolved) {
    if (!OUTPUTS[target]) throw new Error(`unknown target: ${target}`);
  }
  if (options.seed !== null && !Number.isFinite(options.seed)) throw new Error("--seed must be a number");
  return { ...options, targets: resolved };
}

async function main() {
  const options = parse(process.argv.slice(2));
  const configPath = options.config ? resolve(process.cwd(), options.config) : resolve(ROOT, "tools/config.json");
  const config = JSON.parse(readFileSync(configPath, "utf8"));
  const seed = options.seed ?? config.seed;
  const output = options.out ? resolve(process.cwd(), options.out) : resolve(ROOT, "assets");
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || null;
  let cached = null;
  const stats = async () =>
    (cached ??= await loadStats({
      username: config.username,
      startYear: config.startYear,
      utcOffsetMinutes: config.utcOffsetMinutes,
      token,
    }));

  mkdirSync(output, { recursive: true });

  for (const target of options.targets) {
    let svg;
    if (target === "stats") {
      svg = renderStats({ stats: await stats(), config });
    }
    if (target === "banner") {
      svg = renderBanner({ config, seed });
    }
    if (target === "snake") {
      svg = renderSnake({ config, seed, days: options.data ? (await stats()).days : null });
    }
    const path = resolve(output, OUTPUTS[target]);
    writeFileSync(path, svg);
    console.log(`wrote ${path} (${Buffer.byteLength(svg)} bytes)`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
