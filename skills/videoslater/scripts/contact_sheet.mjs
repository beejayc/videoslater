#!/usr/bin/env node
/**
 * VideoSlater — Keyframe Contact Sheet Generator for Visual QA (MIT)
 * Usage: node contact_sheet.mjs --html <index.html> --out <contact_sheet.png> [--cols 4] [--frames 12] [--captions] [--guides]
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { CHROME_ARGS, findChrome, startStaticServer } from "./_shared.mjs";

function parseArgs(argv) {
  const args = { cols: 4, frames: 12, captions: false, guides: false };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--html") args.html = argv[++i];
    else if (k === "--out") args.out = argv[++i];
    else if (k === "--cols") args.cols = parseInt(argv[++i], 10);
    else if (k === "--frames") args.frames = parseInt(argv[++i], 10);
    else if (k === "--captions") args.captions = true;
    else if (k === "--guides") args.guides = true;
  }
  return args;
}

const args = parseArgs(process.argv);
if (!args.html || !args.out) {
  console.error("Usage: node contact_sheet.mjs --html <index.html> --out <contact_sheet.png> [--cols 4] [--frames 12] [--captions] [--guides]");
  process.exit(1);
}

const htmlPath = path.resolve(args.html);
const rootDir = path.dirname(htmlPath);
const outPath = path.resolve(args.out);
const qs = new URLSearchParams({ render: "1" });
if (args.captions) qs.set("captions", "1");
if (args.guides) qs.set("guides", "1");

const { server, port } = await startStaticServer(rootDir);
const pageUrl = `http://127.0.0.1:${port}/${encodeURIComponent(path.basename(htmlPath))}?${qs.toString()}`;
const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: CHROME_ARGS });

try {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on("pageerror", (err) => console.error("[PageError]", err.message));
  await page.goto(pageUrl, { waitUntil: "networkidle" });
  await page.waitForFunction(() => Boolean(window.__VS_META && window.renderAt), { timeout: 15000 });

  const meta = await page.evaluate(() => window.__VS_META);
  const duration = meta.duration || 60;
  const fps = meta.fps || 30;
  const beats = meta.beats || [];

  const samples = [];
  if (beats.length === 6 && args.frames === 12) {
    for (const b of beats) {
      const dur = Math.max(0.1, b.end - b.start);
      samples.push({ t: b.start + dur * 0.25, label: `${b.title} (early)` });
      samples.push({ t: b.start + dur * 0.72, label: `${b.title} (peak)` });
    }
  } else {
    const n = Math.max(1, args.frames);
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? duration * 0.5 : (duration * (i + 0.35)) / n;
      const b = beats.find((x) => t >= x.start && t <= x.end);
      samples.push({ t: Math.min(duration - 0.05, t), label: b ? b.title : `Frame ${i + 1}` });
    }
  }

  const thumbs = [];
  for (const s of samples) {
    await page.evaluate(({ f, rate }) => window.renderAt(f, rate), { f: Math.round(s.t * fps), rate: fps });
    const buf = await page.screenshot({ type: "jpeg", quality: 88 });
    thumbs.push({ dataUrl: `data:image/jpeg;base64,${buf.toString("base64")}`, label: `${s.t.toFixed(1)}s — ${s.label}` });
  }

  const cols = Math.max(1, args.cols);
  const rows = Math.ceil(thumbs.length / cols);
  const cellW = 480, cellH = 270, pad = 16, labelH = 28, headerH = 48;
  const sheetW = cols * cellW + (cols + 1) * pad;
  const sheetH = headerH + rows * (cellH + labelH) + (rows + 1) * pad;

  const sheetPage = await context.newPage();
  await sheetPage.setViewportSize({ width: sheetW, height: sheetH });
  await sheetPage.setContent(`<!DOCTYPE html><html><head><style>
    body{margin:0;background:#0d1117;color:#e6edf3;font-family:"DejaVu Sans",sans-serif}
    .hdr{height:${headerH}px;display:flex;align-items:center;justify-content:space-between;padding:0 ${pad}px;font-size:16px;font-weight:700;border-bottom:1px solid #30363d}
    .grid{display:grid;grid-template-columns:repeat(${cols},${cellW}px);gap:${pad}px;padding:${pad}px}
    .cell{background:#161b22;border:1px solid #30363d;border-radius:6px;overflow:hidden}
    .cell img{display:block;width:${cellW}px;height:${cellH}px}
    .lbl{height:${labelH}px;line-height:${labelH}px;padding:0 10px;font-size:13px;color:#9ecbff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  </style></head><body>
    <div class="hdr"><span>VideoSlater QA — ${path.basename(rootDir)}</span><span>1920x1080 • ${duration.toFixed(1)}s @ ${fps}fps • ${meta.preset}</span></div>
    <div class="grid">${thumbs.map((th) => `<div class="cell"><img src="${th.dataUrl}"/><div class="lbl">${th.label}</div></div>`).join("")}</div>
  </body></html>`, { waitUntil: "load" });

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await sheetPage.screenshot({ path: outPath, type: "png" });
  console.log(`Saved QA contact sheet (${thumbs.length} frames, ${sheetW}x${sheetH}) -> ${outPath}`);
} finally {
  await browser.close();
  server.close();
}
