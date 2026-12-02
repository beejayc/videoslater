#!/usr/bin/env node
/**
 * VideoSlater — Deterministic 16:9 Headless Chrome + FFmpeg Renderer (MIT)
 * Usage: node render.mjs --html <index.html> --out <output.mp4> [--audio <audio.wav>] [--fps 30] [--burn-captions] [--crf 18]
 */
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";
import { CHROME_ARGS, findChrome, startStaticServer } from "./_shared.mjs";

function parseArgs(argv) {
  const args = { fps: null, crf: 18, burnCaptions: false, quality: 92 };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--html") args.html = argv[++i];
    else if (k === "--out") args.out = argv[++i];
    else if (k === "--audio") args.audio = argv[++i];
    else if (k === "--fps") args.fps = parseInt(argv[++i], 10);
    else if (k === "--crf") args.crf = parseInt(argv[++i], 10);
    else if (k === "--burn-captions") args.burnCaptions = true;
  }
  return args;
}

const args = parseArgs(process.argv);
if (!args.html || !args.out) {
  console.error("Usage: node render.mjs --html <index.html> --out <output.mp4> [--audio <mix.wav>] [--fps 30] [--burn-captions]");
  process.exit(1);
}

const htmlPath = path.resolve(args.html);
const rootDir = path.dirname(htmlPath);
const outPath = path.resolve(args.out);
const audioPath = args.audio ? path.resolve(args.audio) : null;

const qs = new URLSearchParams({ render: "1" });
if (args.burnCaptions) qs.set("captions", "1");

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
  const fps = args.fps || meta.fps || 30;
  const duration = meta.duration || 60;
  const totalFrames = Math.ceil(duration * fps);

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const ffArgs = ["-y", "-f", "image2pipe", "-vcodec", "mjpeg", "-framerate", String(fps), "-i", "-"];
  const hasAudio = audioPath && fs.existsSync(audioPath);
  if (hasAudio) ffArgs.push("-i", audioPath);
  ffArgs.push("-c:v", "libx264", "-preset", "medium", "-crf", String(args.crf), "-pix_fmt", "yuv420p", "-movflags", "+faststart");
  if (hasAudio) ffArgs.push("-c:a", "aac", "-b:a", "192k", "-shortest");
  ffArgs.push(outPath);

  console.log(`Rendering ${totalFrames} frames (${duration.toFixed(2)}s @ ${fps}fps, 1920x1080)...`);
  const startMs = Date.now();
  const ffmpeg = spawn("ffmpeg", ffArgs, { stdio: ["pipe", "ignore", "pipe"] });
  let ffErr = "";
  ffmpeg.stderr.on("data", (d) => { ffErr += d.toString(); });
  const ffDone = new Promise((resolve, reject) => {
    ffmpeg.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}:\n${ffErr.slice(-1200)}`))));
    ffmpeg.on("error", reject);
  });

  const cdp = await context.newCDPSession(page);
  for (let frame = 0; frame < totalFrames; frame++) {
    await page.evaluate(({ f, rate }) => window.renderAt(f, rate), { f: frame, rate: fps });
    const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: args.quality });
    if (!ffmpeg.stdin.write(Buffer.from(data, "base64"))) {
      await new Promise((r) => ffmpeg.stdin.once("drain", r));
    }
    if ((frame + 1) % (fps * 5) === 0 || frame + 1 === totalFrames) {
      const pct = (((frame + 1) / totalFrames) * 100).toFixed(0);
      process.stdout.write(`\r  Progress: ${frame + 1}/${totalFrames} (${pct}%) — ${((Date.now() - startMs) / 1000).toFixed(1)}s`);
    }
  }

  ffmpeg.stdin.end();
  await ffDone;
  console.log(`\nDone! Rendered ${outPath} in ${((Date.now() - startMs) / 1000).toFixed(1)}s`);
} finally {
  await browser.close();
  server.close();
}
