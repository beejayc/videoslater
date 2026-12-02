# VideoSlater 3D Studio & Swarm Guide (Three.js)

Load this reference **only** for `3d` or `3d-swarm` mode. `--mode 3d` pre-scaffolds `index.html` (Three.js ACESFilmic renderer, 3-point + bioluminescent lights, persistent bokeh motes, smooth camera blending, HUD) and `acts/act1.js..act3.js`, so builders never rewrite boilerplate.

## Act Module Contract (`acts/act1.js`, `act2.js`, `act3.js`)
Each file exports `createActN(THREE, { timings, VS, ACT1_END, ACT2_END, DURATION })` returning:
```js
return {
  group, // THREE.Group mounted in shared scene
  update({ t, localT, progress, beat, timings, VS }) {
    group.visible = /* cull outside active window + 1.5s handoff! */;
    return {
      camPos: [x, y, z],
      camLook: [x, y, z],
      fov: 46,
      hud: {
        kicker: "ACT 1 • TOPIC",
        title: "Short Headline",
        badge: "BADGE",
        pills: [{ title: "Key Term", sub: "3-6 words", color: "cyan", left: 100, bottom: 115, opacity }],
        slate: { opacity: 0, badge: "", title: "", sub: "" },
      },
    };
  },
};
```

## Shared Z-Flythrough Corridor & Culling
- **Act 1 (`0 → ACT1_END`, Beats 1–2):** `z: +16 → -36`. Exit camera near `[3, 1.5, -24]` looking at `[0, 0, -40]`. Cull when `t > ACT1_END + 1.5`.
- **Act 2 (`ACT1_END → ACT2_END`, Beats 3–4):** `z: -36 → -74`. Match Act 1 exit; exit near `[2.5, 1.2, -66]` looking at `[0, 0, -82]`. Cull outside `[ACT1_END - 1.6, ACT2_END + 1.2]`.
- **Act 3 (`ACT2_END → DURATION`, Beats 5–6):** `z: -78 → -124`. Match Act 2 exit; pull back to a wide orbital vista beneath the closing `hud.slate`. Cull when `t < ACT2_END - 2.0`.

## Common 3D Bugs to Avoid
1. **No Act Photobombing:** Always gate `group.visible` to each Act's active window + handoff margin.
2. **Custom Tube Winding:** Use a right-handed frame (`sideB.crossVectors(sideA, tangent).normalize()`) or Three.js `TubeGeometry` so ribbons never render inside-out/black.
3. **Header Breathing Room:** Aim `camLook.y` slightly above hero center (`+0.7..+1.1`) so 3D geometry frames cleanly below the top-left header, and place HUD pills at `bottom: 115px`.
4. **Swarm Token Efficiency (`/swarm`):** Give `@act1`, `@act2`, `@act3` disjoint file ownership (`acts/actN.js` only) and have `@director` run `contact_sheet.mjs` once all 3 finish, issue concrete coordinate/lighting/framing roasts in a single consolidated post, and approve Pass 2.
