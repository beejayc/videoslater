# Science Motion Recipes (Deterministic JS/SVG/Canvas)

Every animation in VideoSlater must be a pure function of `t` (seconds) using `window.VS`. Never use `Math.random()` or wall-clock timers.

## 1. Ambient Starfield / Particle Drift (Canvas2D)
```js
const rng = VS.seededRandom(101);
const particles = Array.from({ length: 140 }, () => ({
  x: rng() * 1920,
  y: rng() * 1080,
  r: 1 + rng() * 2.4,
  vx: (rng() - 0.5) * 14,
  vy: (rng() - 0.5) * 10,
  phase: rng() * Math.PI * 2,
}));

function drawParticles(ctx, t, alpha = 1) {
  ctx.save();
  for (const p of particles) {
    const x = ((p.x + p.vx * t) % 1920 + 1920) % 1920;
    const y = ((p.y + p.vy * t) % 1080 + 1080) % 1080;
    const twinkle = 0.45 + 0.55 * Math.sin(t * 2.2 + p.phase);
    ctx.fillStyle = `rgba(210, 230, 255, ${(twinkle * 0.65 * alpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
```

## 2. Curved Spacetime Grid / Field Distortion (Canvas2D)
Deform a regular grid toward a massive body `(cx, cy)` with strength `mass * pull`:
```js
function warpPoint(x, y, cx, cy, strength, coreR = 70) {
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return { x, y };
  const pull = strength / (dist + coreR);
  return { x: x - (dx / dist) * pull, y: y - (dy / dist) * pull };
}
```

## 3. Traveling Photon / Signal Pulse Along an SVG Path
```js
function placeOnPath(pathEl, dotEl, progress) {
  const len = pathEl.getTotalLength();
  const pt = pathEl.getPointAtLength(VS.clamp(progress) * len);
  dotEl.setAttribute("cx", pt.x.toFixed(1));
  dotEl.setAttribute("cy", pt.y.toFixed(1));
}
```

## 4. Wave Interference / Electromagnetic Wave (Canvas2D)
```js
function drawWave(ctx, x0, y0, width, amp, freq, phase, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const u = i / 120;
    const x = x0 + u * width;
    const y = y0 + Math.sin(u * Math.PI * 2 * freq - phase) * amp;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}
```

## 5. Callout Pointer + Spring Label
Animate the SVG leader line with `VS.drawPath(lineEl, p1)`, then pop the badge/label with `VS.spring(localT - 0.25, { stiffness: 190, damping: 16 })`.

## 6. Smooth Camera Choreography & Continuous Handoffs (v0.2.0)
Use `VS.camera(cameraEl, { x, y, zoom, rotate })` to dive into or pan between beats, and `VS.handoff(from, to, p)` to carry a hero object seamlessly across a beat boundary:
```js
const proto = VS.handoff(
  { x: 1430, y: 525, r: 210 },
  { x: 520,  y: 515, r: 140 },
  VS.invLerp(b5.start - 0.55, b5.start + 0.65, t)
);
```

## 7. Word-Synced Triggers & Emphasis Ripples (v0.2.0)
Trigger callout cards and visual emphasis rings on the exact millisecond a scientific term is spoken:
```js
const pop = VS.wordPop(t, timings, "mechanism_2", "protocells");
VS.setTransform(cardEl, { y: VS.lerp(28, 0, pop), opacity: VS.clamp(pop) });

const kwT = VS.atWord(timings, "mechanism_2", "protocells");
VS.drawRipple(ctx, 1430, 525, t - kwT, { endR: 290, color: "#1b998b" });
```

## 8. Organic Living Membranes & Pinching Division (v0.2.0)
```js
VS.organicBlob(ctx, cx, cy, 130, t, { wobble: 0.045, lobes: 3, pinch: 0.65 });
ctx.fill();
ctx.stroke();
```
