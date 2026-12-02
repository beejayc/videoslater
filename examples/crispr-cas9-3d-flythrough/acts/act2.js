// Act 2: Guide RNA Loading, PAM Beacon Lock, R-Loop Unzipping & Double-Strand Cut
// Owned by @act2 — Spatial corridor z = -36 to -80 | Time window 21.82s to 46.43s

export function createAct2(THREE, { timings, VS, ACT1_END, ACT2_END }) {
  const group = new THREE.Group();
  const rng = VS.seededRandom(2026);

  // --- Shared Constants & Helix Math ---
  const Z_START = -36.0;
  const Z_END = -74.0;
  const Z_PAM = -56.0;
  const Z_CUT = -59.5;
  const Z_RLOOP_START = -55.4;
  const Z_RLOOP_END = -63.6;
  const HELIX_RADIUS = 2.0;
  const TWIST_RATE = 0.42; // radians per z-unit

  const BEAT3_END = timings.beats?.[2]?.end ?? 35.936;

  // Word-synced timestamps (100% deterministic from timings.json)
  const tLoad = VS.atWord(timings, "mechanism_1", "load", 0.08);
  const tGuide = VS.atWord(timings, "mechanism_1", "guide", 0.25);
  const tGliding = VS.atWord(timings, "mechanism_1", "gliding", 0.34);
  const tLocks = VS.atWord(timings, "mechanism_1", "locks", 0.48);
  const tPam = VS.atWord(timings, "mechanism_1", "pam", 0.56);
  const tUnzips = VS.atWord(timings, "mechanism_1", "unzips", 0.63);
  const tChecks = VS.atWord(timings, "mechanism_1", "checks", 0.76);

  const tTwenty = VS.atWord(timings, "mechanism_2", "twenty", 0.05);
  const tShifts = VS.atWord(timings, "mechanism_2", "shifts", 0.26);
  const tActivates = VS.atWord(timings, "mechanism_2", "activates", 0.36);
  const tCrisp = VS.atWord(timings, "mechanism_2", "crisp", 0.62);
  const tCut = VS.atWord(timings, "mechanism_2", "cuts", 0.70);

  function smoothstep(edge0, edge1, x) {
    const u = VS.invLerp(edge0, edge1, x);
    return u * u * (3 - 2 * u);
  }

  // Computes the 3D position of strand (0 = cyan target, 1 = violet non-target)
  // including R-loop radial unzipping and double-strand cut recoil.
  function getStrandPoint(z, strandIdx, unzipAmt, cutAmt, sideSign = 0) {
    const phase = (z - Z_START) * TWIST_RATE + (strandIdx === 1 ? Math.PI : 0);

    // Smooth R-loop bubble bulge between Z_RLOOP_START (-55.4) and Z_RLOOP_END (-63.6)
    let rLoopBoost = 0;
    if (z <= Z_RLOOP_START && z >= Z_RLOOP_END) {
      const u = (Z_RLOOP_START - z) / (Z_RLOOP_START - Z_RLOOP_END); // 0 -> 1
      const bell = Math.sin(u * Math.PI);
      rLoopBoost = Math.pow(bell, 0.75) * 1.95 * unzipAmt;
    }

    // Physical severing recoil near Z_CUT (-59.5) — wide, unmistakable clean break!
    let zShift = 0;
    let radialRecoil = 0;
    let twistRecoil = 0;
    if (cutAmt > 0.001 && sideSign !== 0) {
      const dist = Math.abs(z - Z_CUT);
      const falloff = Math.exp(-dist * 0.18);
      // sideSign = +1 for upstream (z >= Z_CUT), -1 for downstream (z <= Z_CUT)
      zShift = sideSign * 1.95 * cutAmt * falloff;
      radialRecoil = 0.55 * cutAmt * falloff;
      twistRecoil = sideSign * 0.28 * cutAmt * falloff;
    }

    const r = HELIX_RADIUS + rLoopBoost + radialRecoil;
    const ang = phase + twistRecoil;
    return [Math.cos(ang) * r, Math.sin(ang) * r, z + zShift];
  }

  // --- Dynamic Smooth Cylindrical Tube Mesh (zero per-frame allocations) ---
  function createDynamicTube(numSegments, radialSegs, radius, material) {
    const ringVerts = radialSegs + 1;
    const vertCount = (numSegments + 1) * ringVerts;
    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const indices = [];

    for (let i = 0; i < numSegments; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * ringVerts + j;
        const b = (i + 1) * ringVerts + j;
        const c = (i + 1) * ringVerts + (j + 1);
        const d = i * ringVerts + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
    geo.setIndex(indices);

    const mesh = new THREE.Mesh(geo, material);
    mesh.frustumCulled = false;

    const pCurr = new THREE.Vector3();
    const pPrev = new THREE.Vector3();
    const pNext = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const altUp = new THREE.Vector3(1, 0, 0);
    const sideA = new THREE.Vector3();
    const sideB = new THREE.Vector3();

    function updateFromPoints(pts) {
      const posArr = geo.attributes.position.array;
      const normArr = geo.attributes.normal.array;
      const count = pts.length;

      for (let i = 0; i < count; i++) {
        pCurr.set(pts[i][0], pts[i][1], pts[i][2]);
        if (i === 0) {
          pNext.set(pts[1][0], pts[1][1], pts[1][2]);
          tangent.subVectors(pNext, pCurr).normalize();
        } else if (i === count - 1) {
          pPrev.set(pts[i - 1][0], pts[i - 1][1], pts[i - 1][2]);
          tangent.subVectors(pCurr, pPrev).normalize();
        } else {
          pPrev.set(pts[i - 1][0], pts[i - 1][1], pts[i - 1][2]);
          pNext.set(pts[i + 1][0], pts[i + 1][1], pts[i + 1][2]);
          tangent.subVectors(pNext, pPrev).normalize();
        }

        const ref = Math.abs(tangent.y) > 0.9 ? altUp : up;
        sideA.crossVectors(tangent, ref).normalize();
        // Right-handed frame so (a, b, d) and (b, c, d) face OUTWARD with outward normals
        sideB.crossVectors(sideA, tangent).normalize();

        for (let j = 0; j <= radialSegs; j++) {
          const theta = (j / radialSegs) * Math.PI * 2;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);

          const nx = sideA.x * cosT + sideB.x * sinT;
          const ny = sideA.y * cosT + sideB.y * sinT;
          const nz = sideA.z * cosT + sideB.z * sinT;

          const idx = (i * ringVerts + j) * 3;
          posArr[idx + 0] = pCurr.x + nx * radius;
          posArr[idx + 1] = pCurr.y + ny * radius;
          posArr[idx + 2] = pCurr.z + nz * radius;

          normArr[idx + 0] = nx;
          normArr[idx + 1] = ny;
          normArr[idx + 2] = nz;
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.normal.needsUpdate = true;
    }

    return { mesh, updateFromPoints };
  }

  // --- 1. Continuous Severable DNA Double Helix (z = -36 to -80) ---
  const dnaGroup = new THREE.Group();
  group.add(dnaGroup);

  const matCyanStrand = new THREE.MeshPhysicalMaterial({
    color: 0x4cc9f0,
    emissive: 0x108ac4,
    emissiveIntensity: 0.68,
    roughness: 0.18,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
  });

  const matVioletStrand = new THREE.MeshPhysicalMaterial({
    color: 0xb67eff,
    emissive: 0x6229c7,
    emissiveIntensity: 0.64,
    roughness: 0.2,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.14,
  });

  const UP_SEGS = 48;
  const DN_SEGS = 44;
  const tubeCyanUp = createDynamicTube(UP_SEGS, 10, 0.21, matCyanStrand);
  const tubeCyanDn = createDynamicTube(DN_SEGS, 10, 0.21, matCyanStrand);
  const tubeVioletUp = createDynamicTube(UP_SEGS, 10, 0.21, matVioletStrand);
  const tubeVioletDn = createDynamicTube(DN_SEGS, 10, 0.21, matVioletStrand);

  dnaGroup.add(tubeCyanUp.mesh, tubeCyanDn.mesh, tubeVioletUp.mesh, tubeVioletDn.mesh);

  // Pre-allocated point arrays for backbone updates
  const ptsCyanUp = Array.from({ length: UP_SEGS + 1 }, () => [0, 0, 0]);
  const ptsCyanDn = Array.from({ length: DN_SEGS + 1 }, () => [0, 0, 0]);
  const ptsVioletUp = Array.from({ length: UP_SEGS + 1 }, () => [0, 0, 0]);
  const ptsVioletDn = Array.from({ length: DN_SEGS + 1 }, () => [0, 0, 0]);

  // Glowing severed-tip caps (4 tips appear brightly at Z_CUT upon cleavage)
  const cutTipGeo = new THREE.SphereGeometry(0.32, 16, 16);
  const cutTipMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xff6b9d,
    emissiveIntensity: 2.8,
    roughness: 0.15,
  });
  const cutTips = Array.from({ length: 4 }, () => {
    const m = new THREE.Mesh(cutTipGeo, cutTipMat);
    m.visible = false;
    dnaGroup.add(m);
    return m;
  });

  // --- Base-Pair Rungs (split into 2 half-rungs so they physically unzip!) ---
  const rungGeo = new THREE.CylinderGeometry(0.085, 0.085, 1.0, 8);
  const baseCapGeo = new THREE.SphereGeometry(0.145, 10, 10);
  const basePalette = [
    new THREE.MeshStandardMaterial({ color: 0x4cc9f0, emissive: 0x16688a, emissiveIntensity: 0.55, roughness: 0.25 }),
    new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0x996515, emissiveIntensity: 0.55, roughness: 0.25 }),
    new THREE.MeshStandardMaterial({ color: 0x38e4ae, emissive: 0x0e7356, emissiveIntensity: 0.55, roughness: 0.25 }),
    new THREE.MeshStandardMaterial({ color: 0xff5d8f, emissive: 0x8a1c42, emissiveIntensity: 0.55, roughness: 0.25 }),
  ];
  const pamBaseMat = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    emissive: 0xffaa00,
    emissiveIntensity: 1.5,
    roughness: 0.18,
  });

  const rungs = [];
  const RUNG_COUNT = 68;
  for (let i = 0; i < RUNG_COUNT; i++) {
    const z = VS.lerp(Z_START - 0.3, Z_END + 0.3, i / (RUNG_COUNT - 1));
    const isPam = Math.abs(z - Z_PAM) < 0.85;
    const isRLoop = z <= Z_RLOOP_START - 0.2 && z >= Z_RLOOP_END + 0.2;
    const cIdx = Math.floor(rng() * 2) * 2; // (0,1) or (2,3) pairs
    const matA = isPam ? pamBaseMat : basePalette[cIdx];
    const matB = isPam ? pamBaseMat : basePalette[cIdx + 1];

    const halfA = new THREE.Mesh(rungGeo, matA);
    const halfB = new THREE.Mesh(rungGeo, matB);
    const capA = new THREE.Mesh(baseCapGeo, matA);
    const capB = new THREE.Mesh(baseCapGeo, matB);

    dnaGroup.add(halfA, halfB, capA, capB);
    rungs.push({ z, isPam, isRLoop, halfA, halfB, capA, capB, sideSign: z >= Z_CUT ? 1 : -1 });
  }

  // --- 2. Glowing Golden PAM Beacon (NGG) Ring at z = -56.0 ---
  const pamGroup = new THREE.Group();
  pamGroup.position.set(0, 0, Z_PAM);
  group.add(pamGroup);

  const pamOuterRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.75, 0.135, 16, 64),
    new THREE.MeshStandardMaterial({
      color: 0xfff0a8,
      emissive: 0xffb703,
      emissiveIntensity: 2.2,
      roughness: 0.16,
      transparent: true,
      opacity: 0.96,
    })
  );
  const pamInnerRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.28, 0.065, 12, 48),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffd166,
      emissiveIntensity: 2.4,
      roughness: 0.12,
      transparent: true,
      opacity: 0.88,
    })
  );
  const pamHaloRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.75, 0.34, 12, 48),
    new THREE.MeshBasicMaterial({
      color: 0xffc83d,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const pamPulseRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.85, 0.08, 10, 48),
    new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  // 3 golden N-G-G anchor nodes around the PAM ring
  const pamNodes = [];
  const pamNodeGeo = new THREE.SphereGeometry(0.32, 16, 16);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const node = new THREE.Mesh(pamNodeGeo, pamBaseMat);
    node.position.set(Math.cos(a) * 2.75, Math.sin(a) * 2.75, (i - 1) * 0.32);
    pamOuterRing.add(node);
    pamNodes.push(node);
  }
  const pamLight = new THREE.PointLight(0xffcf56, 22, 16, 1.5);
  pamGroup.add(pamOuterRing, pamInnerRing, pamHaloRing, pamPulseRing, pamLight);

  // --- 3. Sculpted 3D Cas9 Enzyme Complex (Pixar Bioluminescent Protein) ---
  const cas9Group = new THREE.Group();
  group.add(cas9Group);

  const matRecLobe = new THREE.MeshPhysicalMaterial({
    color: 0x2ec4f1,
    emissive: 0x104a78,
    emissiveIntensity: 0.56,
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.14,
    transparent: true,
    opacity: 0.40,
    depthWrite: false,
  });

  const matNucLobe = new THREE.MeshPhysicalMaterial({
    color: 0x8a63ff,
    emissive: 0x421e96,
    emissiveIntensity: 0.54,
    roughness: 0.24,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.16,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });

  const matProteinCore = new THREE.MeshStandardMaterial({
    color: 0x90e0ef,
    emissive: 0x2685b8,
    emissiveIntensity: 0.72,
    roughness: 0.35,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });

  // Sculpted REC Lobe (upper-left recognition claw)
  const recLobe = new THREE.Group();
  const recMetaballs = [
    { p: [-2.6, 2.1, 0.2], s: [2.1, 1.75, 2.3] },
    { p: [-1.4, 2.9, -1.2], s: [1.85, 1.45, 2.0] },
    { p: [-3.1, 0.9, -1.6], s: [1.7, 1.65, 2.1] },
    { p: [-2.2, 2.3, 2.1], s: [1.65, 1.4, 1.7] },
    { p: [-0.4, 3.1, 0.8], s: [1.55, 1.2, 1.6] },
    { p: [-2.9, 1.7, -3.0], s: [1.5, 1.35, 1.65] },
    { p: [-1.6, 2.5, -2.9], s: [1.6, 1.3, 1.8] },
  ];
  const lobeSphereGeo = new THREE.SphereGeometry(1.0, 24, 20);
  for (const b of recMetaballs) {
    const m = new THREE.Mesh(lobeSphereGeo, matRecLobe);
    m.position.set(b.p[0], b.p[1], b.p[2]);
    m.scale.set(b.s[0], b.s[1], b.s[2]);
    recLobe.add(m);
  }
  const recCore = new THREE.Mesh(lobeSphereGeo, matProteinCore);
  recCore.position.set(-2.2, 2.0, -0.8);
  recCore.scale.set(1.5, 1.2, 2.4);
  recLobe.add(recCore);
  cas9Group.add(recLobe);

  // Sculpted NUC Lobe (lower-right nuclease claw)
  const nucLobe = new THREE.Group();
  const nucMetaballs = [
    { p: [2.6, -2.0, -0.4], s: [2.1, 1.75, 2.4] },
    { p: [1.3, -2.9, 1.0], s: [1.8, 1.45, 1.9] },
    { p: [3.1, -0.8, 1.3], s: [1.7, 1.55, 1.9] },
    { p: [2.3, -2.2, -2.2], s: [1.75, 1.5, 1.9] },
    { p: [0.3, -3.1, -1.0], s: [1.6, 1.25, 1.7] },
    { p: [2.9, -1.4, -3.2], s: [1.55, 1.4, 1.65] },
    { p: [1.6, -2.4, -3.1], s: [1.55, 1.3, 1.75] },
  ];
  for (const b of nucMetaballs) {
    const m = new THREE.Mesh(lobeSphereGeo, matNucLobe);
    m.position.set(b.p[0], b.p[1], b.p[2]);
    m.scale.set(b.s[0], b.s[1], b.s[2]);
    nucLobe.add(m);
  }
  const nucCore = new THREE.Mesh(lobeSphereGeo, matProteinCore);
  nucCore.position.set(2.1, -2.0, -0.9);
  nucCore.scale.set(1.5, 1.2, 2.4);
  nucLobe.add(nucCore);
  cas9Group.add(nucLobe);

  // Connecting protein bridge halo behind Cas9
  const bridgeArc = new THREE.Mesh(
    new THREE.TorusGeometry(3.2, 0.55, 16, 40, Math.PI * 1.15),
    matRecLobe
  );
  bridgeArc.position.set(0, 0, -2.8);
  bridgeArc.rotation.z = Math.PI * 0.42;
  cas9Group.add(bridgeArc);

  // --- Two Distinct Scissor-Blade Domains: HNH (Coral) & RuvC (Amber) ---
  function createBladeDomain(colorHex, emissiveHex) {
    const blade = new THREE.Group();
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      emissive: emissiveHex,
      emissiveIntensity: 0.9,
      roughness: 0.18,
      metalness: 0.35,
      clearcoat: 1.0,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: colorHex,
      emissiveIntensity: 1.4,
      roughness: 0.15,
      transparent: true,
      opacity: 0.92,
    });

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), coreMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.085, 12, 36), ringMat);
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.04, 10, 36), ringMat);
    outerRing.rotation.x = Math.PI * 0.35;

    // Twin crescent scissor fins
    const finGeo = new THREE.ConeGeometry(0.28, 1.35, 6);
    const fin1 = new THREE.Mesh(finGeo, coreMat);
    fin1.position.set(0, 0.85, 0);
    const fin2 = new THREE.Mesh(finGeo, coreMat);
    fin2.position.set(0, -0.85, 0);
    fin2.rotation.z = Math.PI;

    blade.add(core, ring, outerRing, fin1, fin2);
    return { group: blade, coreMat, ringMat, ring, outerRing };
  }

  const hnhBlade = createBladeDomain(0xff5d8f, 0xd61c5c); // Coral-magenta HNH blade
  const ruvcBlade = createBladeDomain(0xffa938, 0xd96b00); // Hot amber RuvC blade
  cas9Group.add(hnhBlade.group, ruvcBlade.group);

  // Dedicated studio point lights carried inside Cas9 for Pixar subsurface glow
  const cas9GoldLight = new THREE.PointLight(0xffd166, 26, 22, 1.4);
  cas9GoldLight.position.set(0, 0.5, -1.2);
  cas9Group.add(cas9GoldLight);

  const cas9BladeLight = new THREE.PointLight(0xff5d8f, 12, 24, 1.4);
  cas9BladeLight.position.set(0, -0.4, -1.5);
  cas9Group.add(cas9BladeLight);

  // --- 4. Luminous Golden Guide RNA (gRNA) Ribbon Inside Cas9 Groove ---
  const grnaGroup = new THREE.Group();
  cas9Group.add(grnaGroup);

  const grnaCurvePts = [
    new THREE.Vector3(-2.1, 2.3, 2.6),
    new THREE.Vector3(-1.3, 1.9, 1.5),
    new THREE.Vector3(-0.6, 1.4, 0.3),
    new THREE.Vector3(-0.3, 0.9, -1.1),
    new THREE.Vector3(-0.5, 0.5, -2.5),
    new THREE.Vector3(-0.9, 0.7, -3.9),
    new THREE.Vector3(-1.5, 1.3, -4.9),
    new THREE.Vector3(-2.3, 2.0, -5.2),
  ];
  const grnaCurve = new THREE.CatmullRomCurve3(grnaCurvePts);
  const matGrna = new THREE.MeshPhysicalMaterial({
    color: 0xffe066,
    emissive: 0xffaa00,
    emissiveIntensity: 1.35,
    roughness: 0.16,
    metalness: 0.15,
    clearcoat: 1.0,
  });
  const grnaTube = new THREE.Mesh(new THREE.TubeGeometry(grnaCurve, 64, 0.145, 10, false), matGrna);
  grnaGroup.add(grnaTube);

  // Scaffold hairpin loop at the 3' tail of gRNA
  const hairpinRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.11, 10, 28), matGrna);
  hairpinRing.position.set(-2.3, 2.2, 2.8);
  hairpinRing.rotation.set(0.4, 0.6, 0.2);
  grnaGroup.add(hairpinRing);

  // --- 20 Glowing gRNA-DNA Base-Pair Match Bridges (snap in 1 by 1!) ---
  const matchGroup = new THREE.Group();
  group.add(matchGroup);
  const MATCH_COUNT = 20;
  const matchGeo = new THREE.CylinderGeometry(0.095, 0.095, 1.0, 8);
  const matchOrbGeo = new THREE.SphereGeometry(0.17, 10, 10);
  const matchMat = new THREE.MeshStandardMaterial({
    color: 0x5efce8,
    emissive: 0x38e4ae,
    emissiveIntensity: 1.65,
    roughness: 0.15,
  });
  const grnaOrbMat = new THREE.MeshStandardMaterial({
    color: 0xfff099,
    emissive: 0xffb703,
    emissiveIntensity: 1.85,
    roughness: 0.12,
  });

  const matches = [];
  for (let i = 0; i < MATCH_COUNT; i++) {
    const z = VS.lerp(Z_RLOOP_START - 0.35, Z_RLOOP_END + 0.35, i / (MATCH_COUNT - 1));
    const bridge = new THREE.Mesh(matchGeo, matchMat);
    const orb = new THREE.Mesh(matchOrbGeo, grnaOrbMat);
    bridge.visible = false;
    orb.visible = false;
    matchGroup.add(bridge, orb);
    matches.push({ z, index: i, bridge, orb, sideSign: z >= Z_CUT ? 1 : -1 });
  }

  // --- 5. Double-Strand Cut Kinetic Energy Rings & 54 Deterministic Spark Particles ---
  const fxGroup = new THREE.Group();
  fxGroup.position.set(0, 0, Z_CUT);
  group.add(fxGroup);

  const shockMatA = new THREE.MeshBasicMaterial({
    color: 0xff7aa8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const shockMatB = new THREE.MeshBasicMaterial({
    color: 0xffe484,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const shockRingA = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.11, 12, 48), shockMatA);
  const shockRingB = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.075, 12, 48), shockMatB);
  shockRingB.rotation.x = Math.PI * 0.28;
  shockRingB.rotation.y = Math.PI * 0.22;
  fxGroup.add(shockRingA, shockRingB);

  const cutFlashSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 20, 16),
    new THREE.MeshBasicMaterial({
      color: 0xfff4cc,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  fxGroup.add(cutFlashSphere);

  // 54 deterministic outward sparks
  const SPARK_COUNT = 54;
  const sparkGeo = new THREE.SphereGeometry(0.11, 8, 8);
  const sparkPalette = [0xffd166, 0xff5d8f, 0x4cc9f0, 0xffffff];
  const sparks = [];
  for (let i = 0; i < SPARK_COUNT; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = (rng() - 0.5) * Math.PI * 0.85;
    const speed = 4.5 + rng() * 9.5;
    const mat = new THREE.MeshBasicMaterial({
      color: sparkPalette[i % sparkPalette.length],
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(sparkGeo, mat);
    mesh.visible = false;
    fxGroup.add(mesh);
    sparks.push({
      mesh,
      mat,
      vx: Math.cos(theta) * Math.cos(phi) * speed,
      vy: Math.sin(theta) * Math.cos(phi) * speed,
      vz: Math.sin(phi) * speed * 0.65,
      size: 0.7 + rng() * 1.1,
    });
  }

  // Reusable vectors for rung orientation
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vMid = new THREE.Vector3();
  const vDir = new THREE.Vector3();
  const vUp = new THREE.Vector3(0, 1, 0);
  const qTmp = new THREE.Quaternion();

  function placeCylinderBetween(mesh, p1, p2, shrinkFrac = 1.0) {
    vA.set(p1[0], p1[1], p1[2]);
    vB.set(p2[0], p2[1], p2[2]);
    vDir.subVectors(vB, vA);
    const len = vDir.length();
    if (len < 0.0001) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    const targetLen = len * shrinkFrac;
    vMid.copy(vA).addScaledVector(vDir, 0.5 * shrinkFrac);
    mesh.position.copy(vMid);
    mesh.scale.set(1, targetLen, 1);
    qTmp.setFromUnitVectors(vUp, vDir.normalize());
    mesh.quaternion.copy(qTmp);
  }

  // --- Frame Update (100% deterministic from t) ---
  function update({ t }) {
    // Clean visibility window so Act 2 NEVER photobombs Act 1 or Act 3!
    const isVisible = t >= ACT1_END - 1.8 && t <= ACT2_END + 1.15;
    group.visible = isVisible;

    // Timeline-driven biological state variables
    const loadP = VS.ease.outCubic(VS.invLerp(tLoad - 0.2, tGuide + 0.9, t));
    const glideP = VS.ease.inOutCubic(VS.invLerp(tGliding - 0.3, tLocks + 0.7, t));
    const pamLockP = VS.ease.outCubic(VS.invLerp(tLocks, tPam + 0.85, t));
    const unzipP = VS.ease.inOutCubic(VS.invLerp(tUnzips - 0.1, tChecks + 1.0, t));
    const shiftP = VS.ease.inOutCubic(VS.invLerp(tShifts - 0.15, tActivates + 0.95, t));
    const bladeChargeP = VS.ease.outCubic(VS.invLerp(tActivates - 0.1, tCrisp + 0.4, t));
    const cutRaw = VS.invLerp(tCut, tCut + 0.22, t);
    const cutP = VS.ease.outExpo(cutRaw);
    const cutElapsed = t - tCut;

    // 1. Update Dynamic Severable DNA Strands
    for (let i = 0; i <= UP_SEGS; i++) {
      const z = VS.lerp(Z_START, Z_CUT, i / UP_SEGS);
      const p0 = getStrandPoint(z, 0, unzipP, cutP, 1);
      const p1 = getStrandPoint(z, 1, unzipP, cutP, 1);
      ptsCyanUp[i][0] = p0[0]; ptsCyanUp[i][1] = p0[1]; ptsCyanUp[i][2] = p0[2];
      ptsVioletUp[i][0] = p1[0]; ptsVioletUp[i][1] = p1[1]; ptsVioletUp[i][2] = p1[2];
    }
    for (let i = 0; i <= DN_SEGS; i++) {
      const z = VS.lerp(Z_CUT, Z_END, i / DN_SEGS);
      const p0 = getStrandPoint(z, 0, unzipP, cutP, -1);
      const p1 = getStrandPoint(z, 1, unzipP, cutP, -1);
      ptsCyanDn[i][0] = p0[0]; ptsCyanDn[i][1] = p0[1]; ptsCyanDn[i][2] = p0[2];
      ptsVioletDn[i][0] = p1[0]; ptsVioletDn[i][1] = p1[1]; ptsVioletDn[i][2] = p1[2];
    }
    tubeCyanUp.updateFromPoints(ptsCyanUp);
    tubeCyanDn.updateFromPoints(ptsCyanDn);
    tubeVioletUp.updateFromPoints(ptsVioletUp);
    tubeVioletDn.updateFromPoints(ptsVioletDn);

    // Incandescent severed tips at the 4 cut ends
    const showTips = cutP > 0.02;
    const tipEnds = [
      ptsCyanUp[UP_SEGS],
      ptsVioletUp[UP_SEGS],
      ptsCyanDn[0],
      ptsVioletDn[0],
    ];
    for (let i = 0; i < 4; i++) {
      cutTips[i].visible = showTips;
      if (showTips) {
        cutTips[i].position.set(tipEnds[i][0], tipEnds[i][1], tipEnds[i][2]);
        const s = (0.75 + 0.35 * Math.sin(t * 14 + i)) * Math.min(1, cutP * 1.4);
        cutTips[i].scale.setScalar(s);
      }
    }

    // Update Base-Pair Rungs (unzip cleanly inside R-loop, clear the severed gap!)
    for (let i = 0; i < rungs.length; i++) {
      const r = rungs[i];
      if (cutP > 0.15 && Math.abs(r.z - Z_CUT) < 0.75) {
        r.halfA.visible = false;
        r.halfB.visible = false;
        r.capA.visible = false;
        r.capB.visible = false;
        continue;
      }
      r.capA.visible = true;
      r.capB.visible = true;

      const p0 = getStrandPoint(r.z, 0, unzipP, cutP, r.sideSign);
      const p1 = getStrandPoint(r.z, 1, unzipP, cutP, r.sideSign);

      // Inside R-loop, base pairs detach and pull back toward their parent strand
      let localOpen = 0;
      if (r.isRLoop) {
        const u = (Z_RLOOP_START - r.z) / (Z_RLOOP_START - Z_RLOOP_END);
        localOpen = Math.sin(u * Math.PI) * unzipP;
      }
      const halfFrac = VS.lerp(0.49, 0.21, localOpen);

      placeCylinderBetween(r.halfA, p0, p1, halfFrac);
      placeCylinderBetween(r.halfB, p1, p0, halfFrac);

      r.capA.position.set(
        VS.lerp(p0[0], p1[0], halfFrac),
        VS.lerp(p0[1], p1[1], halfFrac),
        VS.lerp(p0[2], p1[2], halfFrac)
      );
      r.capB.position.set(
        VS.lerp(p1[0], p0[0], halfFrac),
        VS.lerp(p1[1], p0[1], halfFrac),
        VS.lerp(p1[2], p0[2], halfFrac)
      );
    }

    // 2. Update PAM Beacon Ring at z = -56.0
    const pamPulse = 0.5 + 0.5 * Math.sin(t * 5.2);
    pamOuterRing.rotation.z = t * (0.65 + pamLockP * 1.1);
    pamInnerRing.rotation.z = -t * 1.25;
    pamOuterRing.scale.setScalar(1.0 + pamLockP * 0.08 + pamPulse * 0.04);
    pamOuterRing.material.emissiveIntensity = 1.1 + pamLockP * 1.3 + pamPulse * 0.4;

    const pamSonar = ((t - tLocks) * 0.85) % 1;
    if (t >= tLocks && t <= BEAT3_END + 1.5 && pamSonar >= 0) {
      pamPulseRing.visible = true;
      pamPulseRing.scale.setScalar(1.0 + pamSonar * 1.35);
      pamPulseRing.material.opacity = (1 - pamSonar) * 0.72 * pamLockP;
    } else {
      pamPulseRing.visible = false;
    }

    // 3. Update Sculpted Cas9 Enzyme Complex Position, Glide & Conformation Shift
    // Glides from z = -42 (during gRNA load) to z = -58.2 (locked at PAM & spanning R-loop)
    const cas9Z = VS.lerp(-42.0, -58.2, glideP);
    const cas9FloatY = Math.sin(t * 1.9) * 0.16 * (1 - shiftP * 0.6);
    const cas9Spin = Math.sin(t * 0.9) * 0.08 * (1 - shiftP);
    cas9Group.position.set(0, cas9FloatY, cas9Z);
    cas9Group.rotation.set(0, 0, cas9Spin);

    // Lobe breathing + Beat 4 dramatic conformational clamp!
    const breathe = Math.sin(t * 2.6) * 0.06;
    const clampIn = shiftP * 0.58 + cutP * 0.18;
    recLobe.position.set(clampIn * 0.72, -clampIn * 0.52 + breathe, 0);
    recLobe.rotation.set(shiftP * 0.14, shiftP * 0.18, -shiftP * 0.24 - breathe * 0.4);

    nucLobe.position.set(-clampIn * 0.72, clampIn * 0.52 - breathe, 0);
    nucLobe.rotation.set(-shiftP * 0.14, -shiftP * 0.18, shiftP * 0.24 + breathe * 0.4);

    // Guide RNA ribbon threading into Cas9's central groove
    grnaGroup.position.set(
      VS.lerp(-4.8, 0.0, loadP),
      VS.lerp(3.2, 0.0, loadP),
      VS.lerp(3.5, 0.0, loadP)
    );
    grnaGroup.rotation.set(0, (1 - loadP) * 0.65, (1 - loadP) * -0.4);
    grnaGroup.scale.setScalar(VS.lerp(0.65, 1.0, loadP));
    matGrna.emissiveIntensity = 1.05 + loadP * 0.55 + 0.25 * Math.sin(t * 4.5);

    // HNH (coral) & RuvC (amber) Scissor-Blade Domains
    const cutStrike = cutElapsed >= 0 ? Math.exp(-cutElapsed * 3.8) : 0;
    const bladeClench = bladeChargeP * 0.55 + cutStrike * 0.65;

    // Position blades inside Cas9's catalytic cleft (lands right at Z_CUT = -59.5 when locked)
    const bladeLocalZ = -1.3;
    hnhBlade.group.position.set(
      VS.lerp(-2.85, -1.55, bladeClench),
      VS.lerp(1.65, 0.85, bladeClench),
      bladeLocalZ
    );
    ruvcBlade.group.position.set(
      VS.lerp(2.85, 1.55, bladeClench),
      VS.lerp(-1.65, -0.85, bladeClench),
      bladeLocalZ
    );

    const bladeSpinSpeed = 1.1 + bladeChargeP * 5.2;
    hnhBlade.ring.rotation.z = t * bladeSpinSpeed;
    hnhBlade.outerRing.rotation.y = -t * bladeSpinSpeed * 0.85;
    ruvcBlade.ring.rotation.z = -t * bladeSpinSpeed;
    ruvcBlade.outerRing.rotation.y = t * bladeSpinSpeed * 0.85;

    const bladeScale = 0.96 + bladeChargeP * 0.42 + cutStrike * 0.34;
    hnhBlade.group.scale.setScalar(bladeScale);
    ruvcBlade.group.scale.setScalar(bladeScale);

    const bladeEmissive = 0.95 + bladeChargeP * 1.65 + cutStrike * 3.4;
    hnhBlade.coreMat.emissiveIntensity = bladeEmissive;
    hnhBlade.ringMat.emissiveIntensity = bladeEmissive * 1.25;
    ruvcBlade.coreMat.emissiveIntensity = bladeEmissive;
    ruvcBlade.ringMat.emissiveIntensity = bladeEmissive * 1.25;

    cas9GoldLight.intensity = 18 + loadP * 12 + unzipP * 10;
    cas9BladeLight.intensity = 10 + bladeChargeP * 26 + cutStrike * 65;

    // 4. 20 Glowing gRNA-DNA Base-Pair Matches snapping in sequentially!
    const matchWindowStart = tUnzips + 0.55;
    const matchWindowEnd = tTwenty + 1.1; // all 20 snap in by "twenty letters snap into place"
    for (let i = 0; i < matches.length; i++) {
      const m = matches[i];
      const clearedByCut = cutP > 0.15 && Math.abs(m.z - Z_CUT) < 0.9;
      const triggerT = VS.lerp(matchWindowStart, matchWindowEnd, i / (MATCH_COUNT - 1));
      const pop = VS.spring(t - triggerT, { stiffness: 210, damping: 16 });
      if (!clearedByCut && pop > 0.02 && unzipP > 0.05) {
        const pTarget = getStrandPoint(m.z, 0, unzipP, cutP, m.sideSign);
        // Inner gRNA hybrid anchor sits ~1.35 units inward from target strand
        const pGuide = [
          pTarget[0] * 0.52 - 0.35,
          pTarget[1] * 0.52 + 0.25,
          pTarget[2],
        ];
        placeCylinderBetween(m.bridge, pGuide, pTarget, VS.clamp(pop, 0, 1.05));
        m.orb.visible = true;
        m.orb.position.set(pGuide[0], pGuide[1], pGuide[2]);
        m.orb.scale.setScalar(VS.clamp(pop, 0, 1.18));
      } else {
        m.bridge.visible = false;
        m.orb.visible = false;
      }
    }

    // 5. Double-Strand Cut Kinetic Shockwaves & Outward Sparks
    if (cutElapsed > 0 && cutElapsed < 2.6) {
      const pA = VS.ease.outCubic(VS.clamp(cutElapsed / 1.15));
      shockRingA.visible = true;
      shockRingA.scale.setScalar(0.5 + pA * 4.4);
      shockMatA.opacity = (1 - pA) * 0.95;

      const pB = VS.ease.outCubic(VS.clamp((cutElapsed - 0.08) / 1.3));
      shockRingB.visible = cutElapsed > 0.08;
      shockRingB.scale.setScalar(0.4 + pB * 3.8);
      shockMatB.opacity = (1 - pB) * 0.85;

      const flashP = VS.clamp(cutElapsed / 0.45);
      cutFlashSphere.visible = flashP < 1;
      cutFlashSphere.scale.setScalar(0.8 + flashP * 3.2);
      cutFlashSphere.material.opacity = (1 - flashP) * 0.92;

      const sparkP = VS.clamp(cutElapsed / 2.2);
      const drag = 1 - Math.exp(-cutElapsed * 2.1);
      for (let i = 0; i < sparks.length; i++) {
        const sp = sparks[i];
        sp.mesh.visible = sparkP < 0.98;
        sp.mesh.position.set(sp.vx * drag * 0.9, sp.vy * drag * 0.9, sp.vz * drag * 0.9);
        sp.mesh.scale.setScalar(sp.size * (1 - sparkP * 0.75));
        sp.mat.opacity = Math.pow(1 - sparkP, 1.4);
      }
    } else {
      shockRingA.visible = false;
      shockRingB.visible = false;
      cutFlashSphere.visible = false;
      for (let i = 0; i < sparks.length; i++) sparks[i].mesh.visible = false;
    }

    // --- 6. Cinematic Pixar Camera Choreography ---
    // Seamless entry at ACT1_END (21.82s): camPos [3.0, 1.5, -24.0], camLook [0, 0, -40.0], fov 46
    // Seamless exit at ACT2_END (46.43s): camPos [2.5, 1.2, -66.0], camLook [0, 0, -82.0], fov 46
    const seg1 = smoothstep(ACT1_END, tGliding, t);           // 21.82 -> 26.59: approach Cas9 loading gRNA
    const seg2 = smoothstep(tGliding, tUnzips, t);            // 26.59 -> 30.75: track Cas9 glide to PAM
    const seg3 = smoothstep(tUnzips, BEAT3_END, t);           // 30.75 -> 35.94: showcase PAM + unzipped R-loop
    const seg4 = smoothstep(BEAT3_END, tCrisp, t);            // 35.94 -> 42.49: wide-hero Pixar orbit around blades & cut
    const seg5 = smoothstep(tCut + 1.05, ACT2_END, t);        // 44.33 -> 46.43: sweep smoothly into Act 3 handoff

    // Keyframed camera positions (kept well clear of top-left header & ~13-16u from Cas9!)
    let camX = 3.0;
    let camY = 1.5;
    let camZ = -24.0;
    let lookX = 0.0;
    let lookY = 0.0;
    let lookZ = -40.0;
    let fov = 46.0;

    // Seg 1: Glide toward Cas9 & golden gRNA loading at z = -42 (clean mid-lower framing)
    camX = VS.lerp(camX, 7.2, seg1);
    camY = VS.lerp(camY, 2.2, seg1);
    camZ = VS.lerp(camZ, -30.5, seg1);
    lookX = VS.lerp(lookX, -0.3, seg1);
    lookY = VS.lerp(lookY, 0.7, seg1);
    lookZ = VS.lerp(lookZ, -43.5, seg1);

    // Seg 2: Follow Cas9 gliding along DNA to blazing golden PAM Beacon (z = -56)
    camX = VS.lerp(camX, 9.6, seg2);
    camY = VS.lerp(camY, 2.3, seg2);
    camZ = VS.lerp(camZ, -45.5, seg2);
    lookX = VS.lerp(lookX, 0.0, seg2);
    lookY = VS.lerp(lookY, 0.65, seg2);
    lookZ = VS.lerp(lookZ, -56.5, seg2);

    // Seg 3: Hero 3/4 view of golden PAM Beacon + unzipped R-loop + 20-bp gRNA matches
    camX = VS.lerp(camX, 9.4, seg3);
    camY = VS.lerp(camY, 2.1, seg3);
    camZ = VS.lerp(camZ, -47.5, seg3);
    lookX = VS.lerp(lookX, 0.0, seg3);
    lookY = VS.lerp(lookY, 0.7, seg3);
    lookZ = VS.lerp(lookZ, -58.8, seg3);
    fov = VS.lerp(fov, 45.0, seg3);

    // Seg 4: Pulled-back Pixar hero orbit showcasing BOTH lobes, HNH/RuvC blades & wide severed gap!
    const orbitArc = Math.sin(seg4 * Math.PI);
    camX = VS.lerp(camX, -9.8, seg4);
    camY = VS.lerp(camY, 2.5, seg4) + orbitArc * 1.1;
    camZ = VS.lerp(camZ, -47.2, seg4) + orbitArc * 2.2;
    lookX = VS.lerp(lookX, 0.0, seg4);
    lookY = VS.lerp(lookY, 0.75, seg4);
    lookZ = VS.lerp(lookZ, Z_CUT, seg4);
    fov = VS.lerp(fov, 44.0, seg4);

    // Subtle kinetic punch-in & micro recoil right on the spoken word "cuts"
    if (cutElapsed > 0 && cutElapsed < 1.1) {
      const punch = Math.exp(-cutElapsed * 4.5);
      fov -= punch * 2.0;
      camX += Math.sin(cutElapsed * 42) * 0.14 * punch;
      camY += Math.cos(cutElapsed * 37) * 0.12 * punch;
    }

    // Seg 5: Smooth sweep out toward Act 3's entry pose
    camX = VS.lerp(camX, 2.5, seg5);
    camY = VS.lerp(camY, 1.2, seg5);
    camZ = VS.lerp(camZ, -66.0, seg5);
    lookX = VS.lerp(lookX, 0.0, seg5);
    lookY = VS.lerp(lookY, 0.0, seg5);
    lookZ = VS.lerp(lookZ, -82.0, seg5);
    fov = VS.lerp(fov, 46.0, seg5);

    // --- 7. Word-Synced HUD Header & Crisp Non-Overlapping Pills ---
    const isBeat4 = t >= BEAT3_END;
    const hudFadeIn = smoothstep(ACT1_END, ACT1_END + 0.45, t);
    const hudFadeOut = 1 - smoothstep(ACT2_END - 0.55, ACT2_END, t);
    const headerOpacity = Math.min(hudFadeIn, hudFadeOut);

    const pills = [];
    if (!isBeat4) {
      // Beat 3 pills: Guide RNA Loaded -> PAM Beacon (NGG) -> 20-Base Match
      const pGuide = VS.wordPop(t, timings, "mechanism_1", "guide", { offset: -0.15 });
      const guideFade = 1 - smoothstep(tChecks - 0.35, tChecks + 0.15, t);
      if (pGuide * guideFade > 0.02) {
        pills.push({
          title: "Guide RNA Loaded",
          sub: "20-nt custom GPS sequence",
          color: "amber",
          left: 100,
          bottom: 138,
          opacity: VS.clamp(pGuide) * guideFade * headerOpacity,
          dy: (1 - VS.clamp(pGuide)) * 22,
        });
      }

      const pPam = VS.wordPop(t, timings, "mechanism_1", "pam", { offset: -0.2 });
      if (pPam > 0.02) {
        pills.push({
          title: "PAM Beacon (NGG)",
          sub: "Anchor motif locks & unzips helix",
          color: "cyan",
          right: 100,
          bottom: 138,
          opacity: VS.clamp(pPam) * headerOpacity,
          dy: (1 - VS.clamp(pPam)) * 22,
        });
      }

      const pMatch = VS.wordPop(t, timings, "mechanism_1", "checks", { offset: -0.1 });
      if (pMatch > 0.02) {
        pills.push({
          title: "20-Base Match",
          sub: "R-loop letter-for-letter check",
          color: "mint",
          left: 100,
          bottom: 138,
          opacity: VS.clamp(pMatch) * headerOpacity,
          dy: (1 - VS.clamp(pMatch)) * 22,
        });
      }
    } else {
      // Beat 4 pills: HNH & RuvC Blades -> Double-Strand Cut
      const pBlades = VS.wordPop(t, timings, "mechanism_2", "activates", { offset: -0.1 });
      if (pBlades > 0.02) {
        pills.push({
          title: "HNH & RuvC Blades",
          sub: "Conformation shift arms scissors",
          color: "amber",
          left: 100,
          bottom: 138,
          opacity: VS.clamp(pBlades) * headerOpacity,
          dy: (1 - VS.clamp(pBlades)) * 22,
        });
      }

      const pCut = VS.wordPop(t, timings, "mechanism_2", "cuts", { offset: -0.15 });
      if (pCut > 0.02) {
        pills.push({
          title: "Double-Strand Cut",
          sub: "Clean break across both strands",
          color: "coral",
          right: 100,
          bottom: 138,
          opacity: VS.clamp(pCut) * headerOpacity,
          dy: (1 - VS.clamp(pCut)) * 22,
        });
      }
    }

    const hud = {
      headerOpacity,
      kicker: isBeat4 ? "ACT 2 • CATALYTIC CLEAVAGE" : "ACT 2 • MOLECULAR NAVIGATION",
      title: isBeat4 ? "The Molecular Snip" : "Guide RNA & PAM Lock",
      badge: isBeat4 ? "HNH + RUVC BLADES" : "TARGETING 20 BP",
      pills,
    };

    return {
      camPos: [camX, camY, camZ],
      camLook: [lookX, lookY, lookZ],
      fov,
      hud,
    };
  }

  return { group, update };
}
