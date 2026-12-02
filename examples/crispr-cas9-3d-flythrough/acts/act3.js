// Act 3: Cellular Repair & Precision Rewrite (46.43s – 63.34s)
// Spatial corridor: z = -78 down to z = -124
// 100% deterministic from t and VS.seededRandom — zero Math.random().

export function createAct3(THREE, { timings, VS, ACT2_END, DURATION }) {
  const group = new THREE.Group();
  const rng = VS.seededRandom(3031);

  // --- Exact Beat & Word Timings ---
  const BEAT5_START = timings?.beats?.[4]?.start ?? ACT2_END ?? 46.431;
  const BEAT5_END = timings?.beats?.[4]?.end ?? 57.046;
  const BEAT6_START = timings?.beats?.[5]?.start ?? BEAT5_END;
  const END_TIME = DURATION ?? timings?.duration ?? 63.341;

  const tRepair = VS.atWord(timings, "payoff", "repair", 0.1);       // ~47.39s
  const tHealthy = VS.atWord(timings, "payoff", "healthy", 0.33);    // ~49.89s
  const tWeave = VS.atWord(timings, "payoff", "weave", 0.62);        // ~53.00s
  const tSealing = VS.atWord(timings, "payoff", "sealing", 0.77);    // ~54.65s

  // --- Shared Materials & Geometries ---
  const COLORS = {
    cyan: 0x4cc9f0,
    deepCyan: 0x1a759f,
    violet: 0x8b6dff,
    deepViolet: 0x4b2ea8,
    emerald: 0x38e4ae,
    brightEmerald: 0x6fffe9,
    gold: 0xffd166,
    coral: 0xff5d8f,
    white: 0xf8faff,
  };

  function makeGlowTexture(innerRgba, midRgba) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, innerRgba);
    grad.addColorStop(0.35, midRgba);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  const emeraldGlowTex = makeGlowTexture("rgba(180,255,235,1)", "rgba(56,228,174,0.48)");
  const goldGlowTex = makeGlowTexture("rgba(255,245,200,1)", "rgba(255,209,102,0.52)");

  // --- Local Bioluminescent Lights (inside Act 3 corridor) ---
  const repairCoreLight = new THREE.PointLight(COLORS.emerald, 0, 48, 1.35);
  repairCoreLight.position.set(0, 0.8, -82);
  group.add(repairCoreLight);

  const haloBackLight = new THREE.PointLight(COLORS.cyan, 28, 65, 1.3);
  haloBackLight.position.set(0, 2.5, -94);
  group.add(haloBackLight);

  // =========================================================================
  // 1. HERO 3D DNA DOUBLE HELIX (Cleaved -> Donor Inserted -> Sealed & Healed)
  // Centered at (0, 0, -86), spanning x = -11.5 to +11.5 (fits cleanly tip-to-tip)
  // =========================================================================
  const DNA_Z = -86;
  const HELIX_R = 1.95;
  const HELIX_TWIST = 0.58;
  const GAP_HALF = 2.65;
  const END_X = 11.5;

  const dnaRoot = new THREE.Group();
  dnaRoot.position.set(0, 0, DNA_Z);
  group.add(dnaRoot);

  const basePalette = [COLORS.cyan, COLORS.gold, COLORS.coral, COLORS.emerald];

  function helixPoint(x, strandIndex) {
    const theta = x * HELIX_TWIST + strandIndex * Math.PI;
    return new THREE.Vector3(x, Math.sin(theta) * HELIX_R, Math.cos(theta) * HELIX_R);
  }

  const phosphateGeo = new THREE.SphereGeometry(0.24, 14, 14);
  const rungCylGeo = new THREE.CylinderGeometry(0.11, 0.11, 1, 10);
  const bondBeadGeo = new THREE.SphereGeometry(0.17, 12, 12);

  // Helper to build a helical DNA segment over [xStart, xEnd]
  // Strand 0 = luminous Cyan, Strand 1 = luminous Violet (matching Acts 1 & 2!),
  // Donor = radiant Emerald!
  function buildDnaSegment({ xStart, xEnd, isDonor = false, rungStep = 0.86 }) {
    const segGroup = new THREE.Group();
    const backboneMat0 = new THREE.MeshPhysicalMaterial({
      color: isDonor ? COLORS.emerald : COLORS.cyan,
      emissive: isDonor ? COLORS.emerald : COLORS.deepCyan,
      emissiveIntensity: isDonor ? 1.05 : 0.42,
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 0.95,
      clearcoatRoughness: 0.12,
    });
    const backboneMat1 = new THREE.MeshPhysicalMaterial({
      color: isDonor ? COLORS.brightEmerald : COLORS.violet,
      emissive: isDonor ? COLORS.emerald : COLORS.deepViolet,
      emissiveIntensity: isDonor ? 1.05 : 0.42,
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 0.95,
      clearcoatRoughness: 0.12,
    });
    const strandMats = [backboneMat0, backboneMat1];

    for (let s = 0; s < 2; s++) {
      const pts = [];
      const steps = Math.max(18, Math.round((xEnd - xStart) * 5));
      for (let i = 0; i <= steps; i++) {
        const x = VS.lerp(xStart, xEnd, i / steps);
        pts.push(helixPoint(x, s));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, steps * 2, isDonor ? 0.22 : 0.20, 12, false);
      const tube = new THREE.Mesh(tubeGeo, strandMats[s]);
      segGroup.add(tube);
    }

    // Base pairs + phosphate beads
    const rungs = [];
    const count = Math.max(2, Math.floor((xEnd - xStart) / rungStep));
    for (let i = 0; i <= count; i++) {
      const frac = count > 0 ? i / count : 0.5;
      const x = VS.lerp(xStart + 0.22, xEnd - 0.22, frac);
      const pA = helixPoint(x, 0);
      const pB = helixPoint(x, 1);
      const mid = pA.clone().add(pB).multiplyScalar(0.5);

      const beadA = new THREE.Mesh(phosphateGeo, backboneMat0);
      beadA.position.copy(pA);
      segGroup.add(beadA);

      const beadB = new THREE.Mesh(phosphateGeo, backboneMat1);
      beadB.position.copy(pB);
      segGroup.add(beadB);

      const pairIdx = Math.floor(rng() * 4);
      const colA = isDonor ? COLORS.emerald : basePalette[pairIdx];
      const colB = isDonor ? COLORS.brightEmerald : basePalette[(pairIdx + 2) % 4];

      const matA = new THREE.MeshPhysicalMaterial({
        color: colA,
        emissive: colA,
        emissiveIntensity: isDonor ? 0.95 : 0.38,
        roughness: 0.22,
        metalness: 0.05,
        clearcoat: 0.75,
      });
      const matB = new THREE.MeshPhysicalMaterial({
        color: colB,
        emissive: colB,
        emissiveIntensity: isDonor ? 0.95 : 0.38,
        roughness: 0.22,
        metalness: 0.05,
        clearcoat: 0.75,
      });

      const dir = pB.clone().sub(pA);
      const fullLen = dir.length();
      const halfLen = fullLen * 0.44;
      const quat = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        dir.clone().normalize()
      );

      const rungGroup = new THREE.Group();
      const halfA = new THREE.Mesh(rungCylGeo, matA);
      halfA.scale.set(1, halfLen, 1);
      halfA.position.copy(pA).lerp(mid, 0.5);
      halfA.quaternion.copy(quat);

      const halfB = new THREE.Mesh(rungCylGeo, matB);
      halfB.scale.set(1, halfLen, 1);
      halfB.position.copy(pB).lerp(mid, 0.5);
      halfB.quaternion.copy(quat);

      const hBondMat = new THREE.MeshBasicMaterial({
        color: isDonor ? COLORS.white : COLORS.gold,
        transparent: true,
        opacity: isDonor ? 0.95 : 0.75,
      });
      const hBond = new THREE.Mesh(bondBeadGeo, hBondMat);
      hBond.position.copy(mid);

      rungGroup.add(halfA, halfB, hBond);
      segGroup.add(rungGroup);
      rungs.push({
        group: rungGroup,
        x,
        matA,
        matB,
        hBond,
        hBondMat,
        index: i,
        total: count + 1,
      });
    }

    return { group: segGroup, backboneMat0, backboneMat1, rungs };
  }

  const leftHelix = buildDnaSegment({ xStart: -END_X, xEnd: -GAP_HALF, isDonor: false });
  const rightHelix = buildDnaSegment({ xStart: GAP_HALF, xEnd: END_X, isDonor: false });
  const donorHelix = buildDnaSegment({ xStart: -GAP_HALF, xEnd: GAP_HALF, isDonor: true, rungStep: 0.80 });

  dnaRoot.add(leftHelix.group);
  dnaRoot.add(rightHelix.group);
  dnaRoot.add(donorHelix.group);

  // Subtle glowing cleaved-tip energy flares (clearly mark the double-strand break in Frame 9!)
  const cutFlares = [];
  for (const side of [-1, 1]) {
    for (let s = 0; s < 2; s++) {
      const spriteMat = new THREE.SpriteMaterial({
        map: goldGlowTex,
        color: COLORS.coral,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.copy(helixPoint(side * GAP_HALF, s));
      sprite.scale.set(2.1, 2.1, 1);
      (side < 0 ? leftHelix.group : rightHelix.group).add(sprite);
      cutFlares.push({ sprite, mat: spriteMat, phase: rng() * Math.PI * 2 });
    }
  }

  // Luminous aura around the Donor DNA Template so it reads unmistakably while swooping in
  const donorAuraMat = new THREE.SpriteMaterial({
    map: emeraldGlowTex,
    color: COLORS.brightEmerald,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const donorAura = new THREE.Sprite(donorAuraMat);
  donorAura.scale.set(8.5, 4.8, 1);
  donorHelix.group.add(donorAura);

  // Splice-junction seal rings at x = ±GAP_HALF
  const sealRings = [];
  const sealRingGeo = new THREE.TorusGeometry(HELIX_R * 1.15, 0.11, 14, 48);
  for (const side of [-1, 1]) {
    const mat = new THREE.MeshBasicMaterial({
      color: COLORS.brightEmerald,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(sealRingGeo, mat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * GAP_HALF, 0, 0);
    dnaRoot.add(ring);
    sealRings.push({ mesh: ring, mat, side });
  }

  // Traveling Healing Wave Rings (race outward from x=0 to ±END_X, vivid at Frame 10 54.1s!)
  const waveRings = [];
  const waveRingGeo = new THREE.TorusGeometry(HELIX_R * 1.38, 0.14, 14, 56);
  for (const side of [-1, 1]) {
    for (let layer = 0; layer < 2; layer++) {
      const mat = new THREE.MeshBasicMaterial({
        color: layer === 0 ? COLORS.brightEmerald : COLORS.cyan,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(waveRingGeo, mat);
      ring.rotation.y = Math.PI / 2;
      dnaRoot.add(ring);
      waveRings.push({ mesh: ring, mat, side, lag: layer * 0.16 });
    }
  }

  // Bioluminescent Repair Sparks spiraling around the helix during repair/healing
  const sparkCount = 130;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkCol = new Float32Array(sparkCount * 3);
  const sparkMeta = [];
  const emCol = new THREE.Color(COLORS.emerald);
  const cyCol = new THREE.Color(COLORS.cyan);
  const goCol = new THREE.Color(COLORS.gold);

  for (let i = 0; i < sparkCount; i++) {
    const xBase = (rng() - 0.5) * 23.0;
    const angle = rng() * Math.PI * 2;
    const rad = HELIX_R + 0.55 + rng() * 2.0;
    const speed = 0.9 + rng() * 1.6;
    sparkMeta.push({ xBase, angle, rad, speed, phase: rng() * Math.PI * 2 });
    const c = i % 3 === 0 ? emCol : i % 3 === 1 ? cyCol : goCol;
    sparkCol[i * 3 + 0] = c.r;
    sparkCol[i * 3 + 1] = c.g;
    sparkCol[i * 3 + 2] = c.b;
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute("color", new THREE.BufferAttribute(sparkCol, 3));
  const sparkMat = new THREE.PointsMaterial({
    size: 0.58,
    map: emeraldGlowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const repairSparks = new THREE.Points(sparkGeo, sparkMat);
  dnaRoot.add(repairSparks);

  // =========================================================================
  // 2. SCULPTED CELLULAR REPAIR PROTEINS (4 Bioluminescent Multi-Sphere Complexes)
  // =========================================================================
  const sphereGeoMed = new THREE.SphereGeometry(1, 20, 20);

  function createRepairProtein({ mainColor, accentColor, coreColor, scale = 1.0, lobes = 11 }) {
    const pGroup = new THREE.Group();
    const mainMat = new THREE.MeshPhysicalMaterial({
      color: mainColor,
      emissive: mainColor,
      emissiveIntensity: 0.38,
      roughness: 0.18,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      transmission: 0.12,
    });
    const accentMat = new THREE.MeshPhysicalMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.08,
      clearcoat: 0.9,
    });

    const lobeList = [];
    const core = new THREE.Mesh(sphereGeoMed, accentMat);
    core.scale.setScalar(0.72 * scale);
    pGroup.add(core);

    for (let i = 0; i < lobes; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / lobes);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const dist = (0.48 + rng() * 0.42) * scale;
      const r = (0.36 + rng() * 0.28) * scale;
      const mesh = new THREE.Mesh(sphereGeoMed, i % 3 === 0 ? accentMat : mainMat);
      const basePos = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * dist,
        Math.sin(phi) * Math.sin(theta) * dist,
        Math.cos(phi) * dist
      );
      mesh.position.copy(basePos);
      mesh.scale.setScalar(r);
      pGroup.add(mesh);
      lobeList.push({ mesh, basePos, baseR: r, phase: rng() * Math.PI * 2 });
    }

    const auraMat = new THREE.SpriteMaterial({
      map: coreColor === COLORS.gold ? goldGlowTex : emeraldGlowTex,
      color: coreColor,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const aura = new THREE.Sprite(auraMat);
    aura.scale.set(4.8 * scale, 4.8 * scale, 1);
    pGroup.add(aura);

    return { group: pGroup, mainMat, accentMat, auraMat, lobes: lobeList, baseScale: scale };
  }

  // 4 Repair Crew Members — framed cleanly inside the 16:9 viewport as they swoop in!
  const repairCrew = [
    {
      protein: createRepairProtein({ mainColor: COLORS.emerald, accentColor: COLORS.brightEmerald, coreColor: COLORS.emerald, scale: 1.08, lobes: 12 }),
      startPos: new THREE.Vector3(10.5, 6.2, -81.0),
      escortOffset: new THREE.Vector3(-2.6, 1.4, 0.7),
      workPos: new THREE.Vector3(-GAP_HALF, 2.55, DNA_Z + 0.9),
      orbitCfg: { radius: 11.2, yBase: -1.8, speed: 0.34, phase: 0.4 },
    },
    {
      protein: createRepairProtein({ mainColor: COLORS.cyan, accentColor: COLORS.emerald, coreColor: COLORS.emerald, scale: 1.02, lobes: 11 }),
      startPos: new THREE.Vector3(12.2, 4.8, -83.0),
      escortOffset: new THREE.Vector3(2.6, 1.4, -0.5),
      workPos: new THREE.Vector3(GAP_HALF, -2.55, DNA_Z + 1.1),
      orbitCfg: { radius: 12.0, yBase: -4.8, speed: -0.31, phase: 2.3 },
    },
    {
      protein: createRepairProtein({ mainColor: COLORS.emerald, accentColor: COLORS.gold, coreColor: COLORS.gold, scale: 0.94, lobes: 10 }),
      startPos: new THREE.Vector3(-11.8, 5.8, -82.0),
      escortOffset: null,
      workPos: new THREE.Vector3(-5.2, 2.6, DNA_Z + 1.3),
      orbitCfg: { radius: 13.4, yBase: 5.4, speed: 0.26, phase: 3.9 },
    },
    {
      protein: createRepairProtein({ mainColor: COLORS.cyan, accentColor: COLORS.brightEmerald, coreColor: COLORS.emerald, scale: 0.9, lobes: 10 }),
      startPos: new THREE.Vector3(-10.5, -6.2, -83.5),
      escortOffset: null,
      workPos: new THREE.Vector3(5.4, -2.6, DNA_Z - 1.1),
      orbitCfg: { radius: 12.6, yBase: -5.6, speed: -0.28, phase: 5.2 },
    },
  ];

  for (const member of repairCrew) {
    group.add(member.protein.group);
  }

  // =========================================================================
  // 3. RADIANT CELL-HALO & DEEP MOLECULAR VISTA (centered at z = -98)
  // =========================================================================
  const HALO_Z = -98;
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 0.4, HALO_Z);
  group.add(haloGroup);

  const fresnelMat = new THREE.ShaderMaterial({
    uniforms: {
      uColorInner: { value: new THREE.Color(0x102a4a) },
      uColorRim: { value: new THREE.Color(0x38e4ae) },
      uColorRim2: { value: new THREE.Color(0x4cc9f0) },
      uOpacity: { value: 0.45 },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vPos;
      uniform float uTime;
      void main() {
        vec3 p = position;
        float wobble = sin(p.x * 0.18 + uTime * 0.7) * cos(p.y * 0.18 - uTime * 0.5) * 0.55;
        p += normal * wobble;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        vPos = p;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vPos;
      uniform vec3 uColorInner;
      uniform vec3 uColorRim;
      uniform vec3 uColorRim2;
      uniform float uOpacity;
      uniform float uTime;
      void main() {
        float ndv = abs(dot(normalize(vNormal), normalize(vViewDir)));
        float fresnel = pow(1.0 - clamp(ndv, 0.0, 1.0), 2.4);
        float blend = 0.5 + 0.5 * sin(vPos.x * 0.09 + vPos.y * 0.08 + uTime * 0.45);
        vec3 rimCol = mix(uColorRim2, uColorRim, blend);
        vec3 col = mix(uColorInner, rimCol, fresnel);
        float alpha = (0.04 + fresnel * 0.78) * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });

  const cellShell = new THREE.Mesh(new THREE.SphereGeometry(20.5, 48, 36), fresnelMat);
  haloGroup.add(cellShell);

  const haloRings = [];
  const ringConfigs = [
    { r: 15.5, tube: 0.055, col: COLORS.emerald, rx: 0.35, ry: 0.22 },
    { r: 19.0, tube: 0.045, col: COLORS.cyan, rx: -0.42, ry: 0.5 },
    { r: 23.0, tube: 0.04, col: COLORS.violet, rx: 0.65, ry: -0.35 },
  ];
  for (const cfg of ringConfigs) {
    const rMat = new THREE.MeshBasicMaterial({
      color: cfg.col,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const rMesh = new THREE.Mesh(new THREE.TorusGeometry(cfg.r, cfg.tube, 10, 96), rMat);
    rMesh.rotation.set(cfg.rx, cfg.ry, 0);
    haloGroup.add(rMesh);
    haloRings.push({ mesh: rMesh, mat: rMat, cfg });
  }

  // Soft distant floating cellular vesicles / bokeh spheres (z = -88 to -118)
  const vesicles = [];
  const vesGeo = new THREE.SphereGeometry(1, 16, 16);
  for (let i = 0; i < 22; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = 11 + rng() * 13;
    const zOff = (rng() - 0.5) * 26;
    const size = 0.42 + rng() * 1.05;
    const col = i % 3 === 0 ? COLORS.emerald : i % 3 === 1 ? COLORS.cyan : COLORS.violet;
    const mat = new THREE.MeshPhysicalMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.42,
      roughness: 0.2,
      transparent: true,
      opacity: 0.42,
      clearcoat: 0.8,
    });
    const mesh = new THREE.Mesh(vesGeo, mat);
    const basePos = new THREE.Vector3(Math.cos(ang) * rad, Math.sin(ang) * rad * 0.72, zOff);
    mesh.position.copy(basePos);
    mesh.scale.setScalar(size);
    haloGroup.add(mesh);
    vesicles.push({ mesh, basePos, phase: rng() * Math.PI * 2, speed: 0.35 + rng() * 0.45 });
  }

  // Reusable vectors & colors
  const tmpDonorPos = new THREE.Vector3();
  const tmpTargetPos = new THREE.Vector3();
  const emeraldColor = new THREE.Color(COLORS.emerald);
  const deepCyanColor = new THREE.Color(COLORS.deepCyan);
  const deepVioletColor = new THREE.Color(COLORS.deepViolet);
  const cyanColor = new THREE.Color(COLORS.cyan);
  const violetColor = new THREE.Color(COLORS.violet);

  // =========================================================================
  // 4. DETERMINISTIC UPDATE FUNCTION
  // =========================================================================
  function update({ t, timings: curTimings, VS: curVS }) {
    const _VS = curVS || VS;
    const _timings = curTimings || timings;

    // Keep Act 3 hidden during Act 1 & early Act 2 so it never photobombs distant shots,
    // appearing smoothly ahead of the Act 2 -> Act 3 camera blend (ACT2_END - 1.2)
    group.visible = t >= BEAT5_START - 2.4;

    const p5 = _VS.invLerp(BEAT5_START, BEAT5_END, t);
    const p6 = _VS.invLerp(BEAT6_START, END_TIME, t);
    const e6 = _VS.ease.inOutCubic(p6);

    // --- Key Animation Phases ---
    // Phase A: Repair crew rushes in visibly from periphery (46.4s -> 50.0s)
    const crewArrive = _VS.ease.outCubic(_VS.invLerp(BEAT5_START, tHealthy + 0.2, t));

    // Phase B: Donor template visibly escorted in from upper-right -> locks into gap (48.0s -> 53.0s)
    // At Frame 9 (49.1s), donorGlide ≈ 0.22 -> glowing emerald Donor DNA clearly swooping in!
    const donorGlide = _VS.ease.inOutCubic(_VS.invLerp(BEAT5_START + 1.5, tWeave, t));

    // Phase C: Base pairs snap & cleave closes cleanly (52.4s -> 53.9s)
    // By Frame 10 (54.1s), sealProgress = 1.0 -> template is locked in!
    const sealProgress = _VS.ease.inOutCubic(_VS.invLerp(tWeave - 0.6, tWeave + 0.9, t));

    // Phase D: Radiant emerald healing wave ripples outward (53.2s -> 56.8s)
    // At Frame 10 (54.1s), waveProgress ≈ 0.25 -> vivid emerald wave actively racing down both halves!
    const waveProgress = _VS.invLerp(tWeave + 0.2, BEAT5_END - 0.2, t);
    const waveFrontX = _VS.ease.outCubic(waveProgress) * (END_X + 2.5);

    // Phase E: Crew peels into majestic hero orbit for Beat 6 (55.8s -> 59.8s)
    const crewOrbitBlend = _VS.ease.inOutCubic(_VS.invLerp(BEAT5_END - 1.2, BEAT6_START + 2.6, t));

    // --- 1. Update DNA Double Helix ---
    dnaRoot.rotation.x = t * 0.42;
    dnaRoot.rotation.z = Math.sin(t * 0.28) * 0.055 + e6 * 0.08;
    dnaRoot.rotation.y = Math.sin(t * 0.22) * 0.07 - e6 * 0.12;

    // In Beat 5, keep DNA centered slightly below header (y = -0.35);
    // In Beat 6, glide DNA cleanly into the lower third (y = -4.6) & scale to 0.84 so
    // it frames gracefully beneath "CRISPR doesn't guess." with ZERO text collision or edge clipping!
    const beat6Drop = _VS.ease.inOutCubic(_VS.invLerp(BEAT5_END - 0.6, BEAT6_START + 1.4, t));
    dnaRoot.position.y = _VS.lerp(-0.35, -4.6, beat6Drop) + Math.sin(t * 0.85) * 0.15;
    dnaRoot.scale.setScalar(_VS.lerp(1.0, 0.84, beat6Drop));

    // Cleaved halves recoil apart initially (unmistakable gap in Frame 9!), then seal cleanly
    const recoil = (1 - sealProgress) * 1.45;
    leftHelix.group.position.x = -recoil;
    rightHelix.group.position.x = recoil;
    leftHelix.group.rotation.x = -(1 - sealProgress) * 0.14;
    rightHelix.group.rotation.x = (1 - sealProgress) * 0.14;

    // Cleaved tip flares glow brightly while cleaved, fade out as seal completes
    const flareAlpha = (1 - sealProgress) * _VS.invLerp(BEAT5_START - 1.2, BEAT5_START + 0.2, t);
    for (const f of cutFlares) {
      const pulse = 0.75 + 0.25 * Math.sin(t * 9.0 + f.phase);
      f.mat.opacity = flareAlpha * 0.92 * pulse;
      const s = (1.5 + 0.55 * pulse) * (1 - sealProgress * 0.65);
      f.sprite.scale.set(s, s, 1);
    }

    // Donor DNA Template graceful arc from upper-right (visible inside Frame 9!) into [0, 0, 0]
    const donorStartX = 5.4;
    const donorStartY = 4.1;
    const donorStartZ = 3.2; // relative to DNA_Z (-86 -> -82.8)
    const donorAppear = _VS.ease.outCubic(_VS.invLerp(BEAT5_START + 0.4, BEAT5_START + 1.4, t));

    const arcLift = Math.sin(donorGlide * Math.PI) * 1.45;
    tmpDonorPos.set(
      _VS.lerp(donorStartX, 0, donorGlide),
      _VS.lerp(donorStartY, 0, donorGlide) + arcLift,
      _VS.lerp(donorStartZ, 0, donorGlide)
    );
    donorHelix.group.position.copy(tmpDonorPos);
    donorHelix.group.rotation.z = (1 - donorGlide) * 0.38;
    donorHelix.group.rotation.y = (1 - donorGlide) * -0.45;
    donorHelix.group.scale.setScalar(Math.max(0.001, donorAppear));
    donorAuraMat.opacity = (0.58 - e6 * 0.25) * donorAppear;

    // Sequential spring snap on donor base-pair rungs as template locks in
    for (const r of donorHelix.rungs) {
      const snapStart = tWeave - 0.55 + (r.index / r.total) * 1.05;
      const sp = _VS.spring(t - snapStart, { stiffness: 210, damping: 14 });
      const rungScale = _VS.lerp(0.42, 1.0, _VS.clamp(sp, 0, 1.22));
      r.group.scale.set(1, rungScale, rungScale);
      const glowBoost = _VS.invLerp(snapStart, snapStart + 0.35, t) * (1 - _VS.invLerp(snapStart + 0.5, snapStart + 1.5, t));
      r.matA.emissiveIntensity = 0.92 + glowBoost * 1.2 + e6 * 0.25;
      r.matB.emissiveIntensity = 0.92 + glowBoost * 1.2 + e6 * 0.25;
    }

    // Splice-junction seal rings flash right as the template locks in (53.1s -> 54.9s)
    const sealFlash =
      _VS.invLerp(tWeave + 0.1, tWeave + 0.55, t) *
      (1 - _VS.invLerp(tWeave + 0.8, tSealing + 0.6, t));
    for (const sr of sealRings) {
      sr.mat.opacity = sealFlash * 0.95;
      const sc = 0.85 + _VS.ease.outCubic(_VS.invLerp(tWeave + 0.1, tSealing + 0.5, t)) * 1.05;
      sr.mesh.scale.setScalar(sc);
    }

    // Radiant Emerald Healing Wave rippling outward along Left & Right Helices
    const healedEmissiveMix = _VS.ease.outCubic(_VS.invLerp(tWeave + 0.4, BEAT5_END - 0.3, t));
    for (const half of [leftHelix, rightHelix]) {
      half.backboneMat0.color.copy(cyanColor).lerp(emeraldColor, healedEmissiveMix * 0.62);
      half.backboneMat1.color.copy(violetColor).lerp(cyanColor, healedEmissiveMix * 0.72);
      half.backboneMat0.emissive.copy(deepCyanColor).lerp(emeraldColor, healedEmissiveMix * 0.85);
      half.backboneMat1.emissive.copy(deepVioletColor).lerp(emeraldColor, healedEmissiveMix * 0.75);
      const emI = 0.42 + healedEmissiveMix * 0.58 + Math.sin(t * 2.4) * 0.06;
      half.backboneMat0.emissiveIntensity = emI;
      half.backboneMat1.emissiveIntensity = emI;

      for (const r of half.rungs) {
        const dist = Math.abs(r.x);
        const passed = _VS.invLerp(dist - 1.4, dist + 0.8, waveFrontX);
        const crest =
          Math.exp(-Math.pow((waveFrontX - dist) * 0.42, 2)) *
          (waveProgress > 0.01 && waveProgress < 0.99 ? 1 : 0);
        const boost = 0.38 + passed * 0.48 + crest * 1.45;
        r.matA.emissiveIntensity = boost;
        r.matB.emissiveIntensity = boost;
        const popScale = 1 + crest * 0.26;
        r.group.scale.set(1, popScale, popScale);
      }
    }

    // Traveling wave rings (vividly visible in Frame 10 at 54.1s!)
    for (const wr of waveRings) {
      const wp = _VS.clamp((waveProgress - wr.lag) / (1 - wr.lag));
      const wx = _VS.ease.outCubic(wp) * (END_X + 1.5);
      wr.mesh.position.set(wr.side * wx, 0, 0);
      const fade = Math.sin(wp * Math.PI);
      wr.mat.opacity = wp > 0.005 && wp < 0.995 ? fade * 0.95 : 0;
      const sc = 0.9 + fade * 0.5;
      wr.mesh.scale.set(1, sc, sc);
    }

    // Repair sparks spiraling along the helix during donor arrival & healing wave
    const sparkAlpha =
      _VS.invLerp(BEAT5_START + 1.6, tWeave, t) * 0.48 +
      _VS.invLerp(tWeave + 0.1, tWeave + 0.9, t) * 0.52;
    sparkMat.opacity = _VS.clamp(sparkAlpha) * (0.9 - e6 * 0.25);
    const posArr = sparkGeo.attributes.position.array;
    for (let i = 0; i < sparkCount; i++) {
      const m = sparkMeta[i];
      const ang = m.angle + t * m.speed;
      const radPulse = m.rad + Math.sin(t * 2.2 + m.phase) * 0.35 + e6 * 0.95;
      posArr[i * 3 + 0] = m.xBase + Math.sin(t * 0.7 + m.phase) * 0.45;
      posArr[i * 3 + 1] = Math.sin(ang) * radPulse;
      posArr[i * 3 + 2] = Math.cos(ang) * radPulse;
    }
    sparkGeo.attributes.position.needsUpdate = true;

    // --- 2. Update Cellular Repair Proteins ---
    const crewVisible = _VS.invLerp(BEAT5_START - 0.8, BEAT5_START + 0.4, t);
    for (let i = 0; i < repairCrew.length; i++) {
      const m = repairCrew[i];
      const p = m.protein;

      if (m.escortOffset) {
        const donorWorldX = dnaRoot.position.x + tmpDonorPos.x;
        const donorWorldY = dnaRoot.position.y + tmpDonorPos.y;
        const donorWorldZ = dnaRoot.position.z + tmpDonorPos.z;
        const escortBlend =
          _VS.invLerp(BEAT5_START + 1.0, BEAT5_START + 1.8, t) *
          (1 - _VS.invLerp(tWeave - 0.2, tWeave + 0.8, t));
        tmpTargetPos.set(
          _VS.lerp(m.workPos.x, donorWorldX + m.escortOffset.x, escortBlend),
          _VS.lerp(m.workPos.y, donorWorldY + m.escortOffset.y, escortBlend),
          _VS.lerp(m.workPos.z, donorWorldZ + m.escortOffset.z, escortBlend)
        );
      } else {
        tmpTargetPos.copy(m.workPos);
      }

      const activeX = _VS.lerp(m.startPos.x, tmpTargetPos.x, crewArrive);
      const activeY = _VS.lerp(m.startPos.y, tmpTargetPos.y, crewArrive);
      const activeZ = _VS.lerp(m.startPos.z, tmpTargetPos.z, crewArrive);

      const orbAng = m.orbitCfg.phase + t * m.orbitCfg.speed;
      const orbX = Math.cos(orbAng) * m.orbitCfg.radius;
      const orbY = m.orbitCfg.yBase + Math.sin(t * 0.8 + i) * 1.0;
      const orbZ = DNA_Z - 3.5 + Math.sin(orbAng) * (m.orbitCfg.radius * 0.5);

      p.group.position.set(
        _VS.lerp(activeX, orbX, crewOrbitBlend) + Math.sin(t * 1.8 + i * 1.7) * 0.22,
        _VS.lerp(activeY, orbY, crewOrbitBlend) + Math.cos(t * 1.5 + i * 1.3) * 0.22,
        _VS.lerp(activeZ, orbZ, crewOrbitBlend)
      );

      p.group.rotation.x = t * (0.45 + i * 0.08);
      p.group.rotation.y = t * (0.58 - i * 0.09);

      const scaleIn = Math.max(0.001, crewVisible * (1 - e6 * 0.2));
      p.group.scale.setScalar(scaleIn);

      const catalyticPulse = 0.5 + 0.5 * Math.sin(t * 5.2 + i) * (1 - crewOrbitBlend * 0.6);
      p.accentMat.emissiveIntensity = 0.48 + sealFlash * 0.95 + catalyticPulse * 0.25;
      p.auraMat.opacity = (0.5 + sealFlash * 0.35 + e6 * 0.14) * crewVisible;
      for (const l of p.lobes) {
        const breath = 1 + Math.sin(t * 3.1 + l.phase) * 0.075;
        l.mesh.scale.setScalar(l.baseR * breath);
      }
    }

    // --- 3. Update Radiant Cell-Halo & Deep Vista ---
    fresnelMat.uniforms.uTime.value = t;
    fresnelMat.uniforms.uOpacity.value = _VS.lerp(0.32, 0.78, _VS.clamp(healedEmissiveMix * 0.45 + e6 * 0.55));
    haloGroup.rotation.y = t * 0.055;
    haloGroup.rotation.z = Math.sin(t * 0.14) * 0.08;

    for (let i = 0; i < haloRings.length; i++) {
      const hr = haloRings[i];
      hr.mesh.rotation.z = t * (0.09 + i * 0.04) * (i % 2 === 0 ? 1 : -1);
      hr.mat.opacity = _VS.lerp(0.14, 0.34, e6);
    }

    for (const v of vesicles) {
      v.mesh.position.set(
        v.basePos.x + Math.sin(t * v.speed + v.phase) * 0.65,
        v.basePos.y + Math.cos(t * v.speed * 0.85 + v.phase) * 0.55,
        v.basePos.z
      );
    }

    repairCoreLight.intensity =
      18 +
      _VS.invLerp(BEAT5_START + 1.5, tWeave + 0.5, t) * 26 +
      sealFlash * 48 +
      healedEmissiveMix * 28;
    haloBackLight.intensity = 24 + e6 * 32;

    // --- 4. Cinematic Camera Choreography ---
    // Matches Act 2 exit smoothly near camPos: [2.5, 1.2, -66], camLook: [0, 0, -82]
    // Beat 5: Cleanly frames cleaved DNA + swooping repair crew & donor template (Frame 9),
    //         glides across as template snaps & healing wave ripples outward (Frame 10)
    // Beat 6: Serene wide orbital pull-back framing the luminous cell-halo around the closing slate
    //         with the radiant healed DNA curving gracefully in the LOWER THIRD (Frames 11 & 12)!
    let camPos, camLook, fov;

    if (t < BEAT6_START) {
      const p5a = _VS.ease.inOutCubic(_VS.invLerp(0, 0.62, p5));
      const p5b = _VS.ease.inOutCubic(_VS.invLerp(0.60, 1.0, p5));

      const xA = _VS.lerp(2.5, -1.6, p5a);
      const yA = _VS.lerp(1.2, 1.3, p5a);
      const zA = _VS.lerp(-66.0, -68.2, p5a);

      camPos = [
        _VS.lerp(xA, -3.2, p5b),
        _VS.lerp(yA, 2.2, p5b),
        _VS.lerp(zA, -62.5, p5b),
      ];
      camLook = [
        0,
        _VS.lerp(0.2, 0.65, p5b),
        _VS.lerp(-82.0, -86.0, p5a),
      ];
      fov = _VS.lerp(_VS.lerp(46, 44.5, p5a), 47.0, p5b);
    } else {
      // Beat 6: Wide orbital pull-back — DNA sits serenely in the lower third below the center slate,
      // entire healed helix fits tip-to-tip inside the glowing Fresnel cell-halo!
      camPos = [
        _VS.lerp(-3.2, 5.2, e6),
        _VS.lerp(2.2, 4.4, e6),
        _VS.lerp(-62.5, -51.5, e6),
      ];
      camLook = [
        0,
        _VS.lerp(0.65, 1.15, e6),
        _VS.lerp(-86.0, -90.0, e6),
      ];
      fov = _VS.lerp(47.0, 49.5, e6);
    }

    // --- 5. Word-Synced HUD & Pixar Closing Center Slate ---
    // ALL Beat 5 pills placed in bottom safe corners (bottom: 115px) — zero header collision!
    const inBeat6 = t >= BEAT6_START - 0.15;
    const headerFadeIn = _VS.invLerp(BEAT5_START, BEAT5_START + 0.45, t);
    const headerFadeOut = 1 - _VS.invLerp(BEAT5_END - 0.65, BEAT5_END - 0.1, t);
    const headerOpacity = Math.min(headerFadeIn, headerFadeOut);

    const pillOut = 1 - _VS.invLerp(BEAT5_END - 0.6, BEAT5_END - 0.05, t);
    const pop1 = _VS.wordPop(t, _timings, "payoff", "repair", { offset: -0.05, stiffness: 170, damping: 16 });
    const pop2 = _VS.wordPop(t, _timings, "payoff", "healthy", { offset: -0.05, stiffness: 170, damping: 16 });
    const pop3 = _VS.wordPop(t, _timings, "payoff", "sealing", { offset: -0.05, stiffness: 170, damping: 16 });

    // Pill 1 fades out smoothly right before Pill 3 takes the bottom-left slot at "sealing" (~54.65s)
    const pill1SwapOut = 1 - _VS.invLerp(tSealing - 0.55, tSealing - 0.1, t);

    const pills = inBeat6
      ? []
      : [
          {
            title: "Cellular Repair Crew",
            sub: "Enzymes rush to the cleaved break",
            color: "mint",
            left: 100,
            bottom: 115,
            opacity: _VS.clamp(pop1) * pill1SwapOut * pillOut,
            dy: (1 - _VS.clamp(pop1)) * 22,
          },
          {
            title: "Healthy Donor Template",
            sub: "Corrected DNA sequence blueprint",
            color: "cyan",
            right: 100,
            bottom: 115,
            opacity: _VS.clamp(pop2) * pillOut,
            dy: (1 - _VS.clamp(pop2)) * 22,
          },
          {
            title: "Helix Sealed & Edited",
            sub: "Precision rewrite woven into life",
            color: "amber",
            left: 100,
            bottom: 115,
            opacity: _VS.clamp(pop3) * pillOut,
            dy: (1 - _VS.clamp(pop3)) * 22,
          },
        ];

    const slateOpacity = _VS.ease.outCubic(_VS.invLerp(BEAT6_START + 0.15, BEAT6_START + 1.25, t));

    const hud = {
      kicker: "ACT 3 • CELLULAR REPAIR",
      title: "Weaving the Healthy Code",
      badge: "HOMOLOGY-DIRECTED REPAIR",
      headerOpacity,
      pills,
      slate:
        slateOpacity > 0.01
          ? {
              opacity: slateOpacity,
              badge: "VIDEOSLATER 3D STUDIO",
              title: "CRISPR doesn't guess.",
              sub: "It reads the code of life — and rewrites it with molecular precision.",
            }
          : null,
    };

    return { camPos, camLook, fov, hud };
  }

  return { group, update };
}
