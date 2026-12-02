/**
 * VideoSlater v0.2.0 — Deterministic 16:9 Motion Graphics Runtime (MIT)
 * Includes analytical springs, camera rig, continuous handoffs, word-synced triggers,
 * organic living membranes, emphasis ripples, and 3-layer parallax helpers.
 */
(function () {
  const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const invLerp = (a, b, v) => (a === b ? 0 : clamp((v - a) / (b - a), 0, 1));

  const ease = {
    linear: (t) => t,
    inCubic: (t) => t * t * t,
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outQuart: (t) => 1 - Math.pow(1 - t, 4),
    outExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    inOutQuint: (t) => (t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2),
    outBack: (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
    elasticOut: (t) => {
      if (t === 0 || t === 1) return t;
      return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
    },
  };

  function spring(t, { stiffness = 180, damping = 18, mass = 1 } = {}) {
    if (t <= 0) return 0;
    const w0 = Math.sqrt(stiffness / mass);
    const zeta = damping / (2 * Math.sqrt(stiffness * mass));
    if (zeta < 1) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      const decay = Math.exp(-zeta * w0 * t);
      return 1 - decay * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
    }
    const decay = Math.exp(-w0 * t);
    return 1 - decay * (1 + w0 * t);
  }

  function remap(v, inMin, inMax, outMin, outMax, easeFn = ease.linear) {
    const p = invLerp(inMin, inMax, v);
    return lerp(outMin, outMax, easeFn(p));
  }

  function stagger(t, index, step = 0.08, duration = 0.45, easeFn = ease.outCubic) {
    const start = index * step;
    return easeFn(invLerp(start, start + duration, t));
  }

  function sceneFade(t, start, end, fadeIn = 0.4, fadeOut = 0.4) {
    if (t < start || t > end) return 0;
    const a = fadeIn > 0 ? invLerp(start, start + fadeIn, t) : 1;
    const b = fadeOut > 0 ? 1 - invLerp(end - fadeOut, end, t) : 1;
    return Math.min(ease.outCubic(a), ease.outCubic(b));
  }

  function counter(from, to, progress, decimals = 0) {
    const val = lerp(from, to, clamp(progress));
    return decimals > 0 ? val.toFixed(decimals) : Math.round(val).toString();
  }

  function seededRandom(seed = 42) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function drawPath(el, progress) {
    if (!el) return;
    if (el.dataset.vsPathLen === undefined) {
      el.dataset.vsPathLen = String(el.getTotalLength());
    }
    const len = parseFloat(el.dataset.vsPathLen) || 0;
    const p = clamp(progress);
    el.style.strokeDasharray = `${len}`;
    el.style.strokeDashoffset = `${len * (1 - p)}`;
  }

  function setTransform(el, { x = 0, y = 0, scale = 1, scaleX = null, scaleY = null, rotate = 0, opacity = null } = {}) {
    if (!el) return;
    const sx = scaleX !== null ? scaleX : scale;
    const sy = scaleY !== null ? scaleY : scale;
    el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rotate.toFixed(2)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    if (opacity !== null) {
      el.style.opacity = String(clamp(opacity));
    }
  }

  function camera(el, { x = 0, y = 0, zoom = 1, rotate = 0 } = {}) {
    if (!el) return;
    el.style.transform = `translate3d(${(-x).toFixed(2)}px, ${(-y).toFixed(2)}px, 0) scale(${zoom.toFixed(4)}) rotate(${rotate.toFixed(2)}deg)`;
  }

  // --- v0.2.0: Continuous Hero-Object Handoff ---
  function handoff(from, to, progress, easeFn = ease.inOutCubic) {
    const p = easeFn(clamp(progress));
    const out = {};
    for (const key of Object.keys(from)) {
      if (typeof from[key] === "number" && typeof to[key] === "number") {
        out[key] = lerp(from[key], to[key], p);
      }
    }
    return out;
  }

  // --- v0.2.0: Word-Synced Triggers ---
  function atWord(timings, beatId, keyword, fallbackFrac = 0.5) {
    const beat = (timings.beats || []).find((b) => b.id === beatId);
    if (!beat) return 0;
    const target = String(keyword).toLowerCase().replace(/[^a-z0-9]/g, "");
    const words = beat.words || [];
    for (const w of words) {
      const clean = (w.clean || w.word || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      if (clean === target || (target.length >= 4 && clean.startsWith(target))) {
        return w.start;
      }
    }
    return beat.start + (beat.end - beat.start) * fallbackFrac;
  }

  function wordPop(t, timings, beatId, keyword, { offset = -0.05, stiffness = 175, damping = 15, fallbackFrac = 0.5 } = {}) {
    const triggerT = atWord(timings, beatId, keyword, fallbackFrac) + offset;
    return spring(t - triggerT, { stiffness, damping });
  }

  // --- v0.2.0: Organic Living Membrane & Pinching Division ---
  function organicBlob(ctx, cx, cy, r, t, {
    wobble = 0.045,
    speed = 2.1,
    lobes = 3,
    phase = 0,
    pinch = 0,
    points = 72,
  } = {}) {
    ctx.beginPath();
    for (let i = 0; i <= points; i++) {
      const a = (i / points) * Math.PI * 2;
      const n1 = Math.sin(a * lobes + t * speed + phase) * wobble;
      const n2 = Math.sin(a * (lobes + 2) - t * speed * 1.35 + phase * 1.7) * (wobble * 0.55);
      // Pinch horizontally along y-axis (middle waist narrows as pinch 0 -> 1)
      const waist = 1 - pinch * 0.62 * Math.pow(Math.sin(a), 2);
      const stretchX = 1 + pinch * 0.52;
      const rad = r * (1 + n1 + n2);
      const x = cx + Math.cos(a) * rad * stretchX;
      const y = cy + Math.sin(a) * rad * waist;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  // --- v0.2.0: Emphasis Ripple Ring ---
  function drawRipple(ctx, cx, cy, elapsed, {
    duration = 0.9,
    startR = 24,
    endR = 140,
    color = "rgba(27, 153, 139, 1)",
    lineWidth = 5,
  } = {}) {
    if (elapsed <= 0 || elapsed >= duration) return;
    const p = ease.outCubic(elapsed / duration);
    const alpha = (1 - p) * 0.85;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth * (1 - p * 0.55);
    ctx.beginPath();
    ctx.arc(cx, cy, lerp(startR, endR, p), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // --- v0.2.0: 3-Layer Parallax Helper ---
  function parallaxOffset(camX, camY, depth = 1.0) {
    return { x: -camX * depth, y: -camY * depth };
  }

  function updateStageScale() {
    if (document.body.classList.contains("vs-render-mode")) return;
    const stage = document.getElementById("vs-stage");
    if (!stage) return;
    const padY = 96;
    const padX = 32;
    const scale = Math.min((window.innerWidth - padX) / 1920, (window.innerHeight - padY) / 1080);
    stage.style.transform = `scale(${Math.max(0.15, scale).toFixed(4)})`;
  }

  function findActiveBeat(t, beats) {
    for (let i = 0; i < beats.length; i++) {
      const b = beats[i];
      if (t >= b.start && (t < b.end || i === beats.length - 1)) {
        const dur = Math.max(0.001, b.end - b.start);
        return {
          index: i,
          id: b.id,
          title: b.title || b.id,
          localT: Math.max(0, t - b.start),
          progress: clamp((t - b.start) / dur),
          beat: b,
        };
      }
    }
    return { index: 0, id: "intro", title: "intro", localT: t, progress: 0, beat: beats[0] || null };
  }

  function findActiveCaption(t, captions) {
    if (!captions || !captions.length) return "";
    for (const c of captions) {
      if (t >= c.start && t <= c.end) return c.text;
    }
    return "";
  }

  function createTimeline({ duration = 60, fps = 30, preset = "kurzgesagt-pop", beats = [], captions = [], onRender }) {
    const params = new URLSearchParams(window.location.search);
    const isRender = params.get("render") === "1";
    const showCaptionsInitial = params.get("captions") === "1";
    const showGuidesInitial = params.get("guides") === "1";

    const stage = document.getElementById("vs-stage");
    if (stage && preset) stage.setAttribute("data-preset", preset);
    if (isRender) document.body.classList.add("vs-render-mode");

    const captionBar = document.getElementById("vs-caption-bar");
    const guidesEl = document.getElementById("vs-guides");
    let captionsEnabled = showCaptionsInitial;
    let guidesEnabled = showGuidesInitial;
    if (guidesEl && guidesEnabled) guidesEl.classList.add("visible");

    window.__VS_META = { duration, fps, preset, beats, width: 1920, height: 1080 };

    let currentTime = 0;
    let playing = false;
    let lastRaf = 0;

    function renderTime(tSec, frameIndex = null) {
      currentTime = clamp(tSec, 0, duration);
      const frame = frameIndex !== null ? frameIndex : Math.round(currentTime * fps);
      const active = findActiveBeat(currentTime, beats);

      if (typeof onRender === "function") {
        onRender({
          t: currentTime,
          frame,
          fps,
          duration,
          progress: duration > 0 ? currentTime / duration : 0,
          beat: active,
        });
      }

      if (captionBar) {
        const text = captionsEnabled ? findActiveCaption(currentTime, captions) : "";
        if (text) {
          captionBar.textContent = text;
          captionBar.classList.add("visible");
        } else {
          captionBar.classList.remove("visible");
        }
      }
      syncHud(currentTime, frame, active);
    }

    window.renderAt = function (frame, targetFps = fps) {
      renderTime(frame / targetFps, frame);
    };

    window.renderAtTime = function (tSec) {
      renderTime(tSec, Math.round(tSec * fps));
    };

    const playBtn = document.getElementById("vs-hud-play");
    const scrubber = document.getElementById("vs-hud-scrubber");
    const timeLabel = document.getElementById("vs-hud-time");
    const beatLabel = document.getElementById("vs-hud-beat");
    const capBtn = document.getElementById("vs-hud-captions");
    const guideBtn = document.getElementById("vs-hud-guides");

    if (scrubber) {
      scrubber.min = "0";
      scrubber.max = String(duration);
      scrubber.step = String(1 / fps);
      scrubber.addEventListener("input", () => {
        playing = false;
        if (playBtn) playBtn.textContent = "Play";
        renderTime(parseFloat(scrubber.value) || 0);
      });
    }

    if (playBtn) {
      playBtn.addEventListener("click", () => {
        playing = !playing;
        if (playing && currentTime >= duration - 0.02) currentTime = 0;
        lastRaf = performance.now();
        playBtn.textContent = playing ? "Pause" : "Play";
      });
    }

    if (capBtn) {
      capBtn.classList.toggle("active", captionsEnabled);
      capBtn.addEventListener("click", () => {
        captionsEnabled = !captionsEnabled;
        capBtn.classList.toggle("active", captionsEnabled);
        renderTime(currentTime);
      });
    }

    if (guideBtn) {
      guideBtn.classList.toggle("active", guidesEnabled);
      guideBtn.addEventListener("click", () => {
        guidesEnabled = !guidesEnabled;
        guideBtn.classList.toggle("active", guidesEnabled);
        if (guidesEl) guidesEl.classList.toggle("visible", guidesEnabled);
      });
    }

    function syncHud(t, frame, active) {
      if (isRender) return;
      if (scrubber) scrubber.value = t.toFixed(3);
      if (timeLabel) timeLabel.textContent = `${t.toFixed(2)}s / ${duration.toFixed(1)}s  (f${frame})`;
      if (beatLabel) beatLabel.textContent = `Beat ${active.index + 1}/${Math.max(1, beats.length)}: ${active.title}`;
    }

    if (!isRender) {
      window.addEventListener("resize", updateStageScale);
      window.addEventListener("keydown", (e) => {
        if (e.code === "Space") {
          e.preventDefault();
          if (playBtn) playBtn.click();
        } else if (e.code === "ArrowRight") {
          playing = false;
          if (playBtn) playBtn.textContent = "Play";
          renderTime(currentTime + 1 / fps);
        } else if (e.code === "ArrowLeft") {
          playing = false;
          if (playBtn) playBtn.textContent = "Play";
          renderTime(currentTime - 1 / fps);
        }
      });

      function tick(now) {
        if (playing) {
          const dt = Math.min(0.1, (now - lastRaf) / 1000);
          lastRaf = now;
          const next = currentTime + dt;
          if (next >= duration) {
            playing = false;
            if (playBtn) playBtn.textContent = "Play";
            renderTime(duration);
          } else {
            renderTime(next);
          }
        }
        requestAnimationFrame(tick);
      }

      updateStageScale();
      renderTime(0);
      requestAnimationFrame(tick);
    } else {
      renderTime(0, 0);
    }

    return { renderTime };
  }

  window.VS = {
    clamp,
    lerp,
    invLerp,
    remap,
    ease,
    spring,
    stagger,
    sceneFade,
    counter,
    seededRandom,
    drawPath,
    setTransform,
    camera,
    handoff,
    atWord,
    wordPop,
    organicBlob,
    drawRipple,
    parallaxOffset,
    createTimeline,
  };
})();
