#!/usr/bin/env node
/**
 * VideoSlater — Project Scaffolder (MIT)
 * Supports --mode 2d (default) and --mode 3d (Three.js 3-Act flythrough shell).
 * Usage: node init_project.mjs --dir <project-dir> --title "Topic Title" [--preset kurzgesagt-pop] [--level high-school] [--mode 2d|3d]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const runtimeSrc = path.resolve(__dirname, "../assets/runtime");
const repoRoot = path.resolve(__dirname, "../../..");

function parseArgs(argv) {
  const args = { preset: "kurzgesagt-pop", level: "high-school", mode: "2d" };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--dir") args.dir = argv[++i];
    else if (k === "--title") args.title = argv[++i];
    else if (k === "--preset") args.preset = argv[++i];
    else if (k === "--level") args.level = argv[++i];
    else if (k === "--mode") args.mode = argv[++i];
  }
  return args;
}

const args = parseArgs(process.argv);
if (!args.dir || !args.title) {
  console.error('Usage: node init_project.mjs --dir <path> --title "Topic" [--preset kurzgesagt-pop] [--level high-school] [--mode 2d|3d]');
  process.exit(1);
}

const projectDir = path.resolve(args.dir);
const runtimeDest = path.join(projectDir, "runtime");
fs.mkdirSync(runtimeDest, { recursive: true });

for (const file of ["videoslater.js", "videoslater.css"]) {
  fs.copyFileSync(path.join(runtimeSrc, file), path.join(runtimeDest, file));
}

const is3D = args.mode === "3d";
const tplFile = is3D ? "template-3d.html" : "template.html";
const html = fs.readFileSync(path.join(runtimeSrc, tplFile), "utf8")
  .replaceAll("{{TITLE}}", args.title)
  .replaceAll("{{PRESET}}", args.preset);
fs.writeFileSync(path.join(projectDir, "index.html"), html, "utf8");

if (is3D) {
  // Copy offline Three.js ES modules from node_modules/three/build
  const threeBuild = path.join(repoRoot, "node_modules/three/build");
  for (const file of ["three.module.js", "three.core.js"]) {
    const src = path.join(threeBuild, file);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(runtimeDest, file));
  }
  const actsDir = path.join(projectDir, "acts");
  fs.mkdirSync(actsDir, { recursive: true });
  const stubs = [
    { n: 1, pos: [0, 2, 18], look: [0, 0, -10] },
    { n: 2, pos: [0, 2, -32], look: [0, 0, -56] },
    { n: 3, pos: [0, 2, -74], look: [0, 0, -105] },
  ];
  for (const s of stubs) {
    fs.writeFileSync(
      path.join(actsDir, `act${s.n}.js`),
      `export function createAct${s.n}(THREE) {\n  const group = new THREE.Group();\n  return {\n    group,\n    update() {\n      return { camPos: ${JSON.stringify(s.pos)}, camLook: ${JSON.stringify(s.look)}, fov: 46, hud: { title: "Act ${s.n}", pills: [] } };\n    },\n  };\n}\n`,
      "utf8"
    );
  }
}

const starterScript = {
  title: args.title,
  preset: args.preset,
  level: args.level,
  mode: args.mode,
  fps: 30,
  voice: "af_heart",
  beats: [
    { id: "hook", title: "Hook", narration: `Have you ever wondered about ${args.title}?`, pause_after: 0.45, sfx: [{ type: "swell", offset: 0.0 }] },
    { id: "anchor", title: "Familiar Anchor", narration: "Start with something familiar.", pause_after: 0.45, sfx: [{ type: "whoosh", offset: 0.0 }] },
    { id: "mechanism_1", title: "Mechanism Pt 1", narration: "Here is the core process unfolding step by step.", pause_after: 0.45, sfx: [{ type: "pop", offset: 0.2 }] },
    { id: "mechanism_2", title: "Aha! Twist", narration: "And here is the surprising interaction that makes it click.", pause_after: 0.5, sfx: [{ type: "spark", offset: 0.1 }] },
    { id: "payoff", title: "Big Picture", narration: "Zooming out, this principle shapes the world around us.", pause_after: 0.45, sfx: [{ type: "whoosh", offset: 0.0 }] },
    { id: "outro", title: "Takeaway", narration: `${args.title}: simple rules, extraordinary results.`, pause_after: 1.0, sfx: [{ type: "chime", offset: 0.2 }] },
  ],
};

fs.writeFileSync(path.join(projectDir, "script.json"), JSON.stringify(starterScript, null, 2) + "\n", "utf8");
fs.writeFileSync(
  path.join(projectDir, "timings.js"),
  `window.VS_TIMINGS = ${JSON.stringify({ duration: 6, beats: [{ id: "hook", title: "Hook", start: 0, end: 6 }], captions: [] }, null, 2)};\n`,
  "utf8"
);

console.log(`Initialized VideoSlater (${args.mode}) project at ${projectDir}`);
