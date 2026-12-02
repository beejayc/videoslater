// Act 1: Inside the Living Nucleus & The Needle in a Haystack (0.00s -> 21.82s)
// Owned by @act1 — Pixar-grade bioluminescent molecular cinema

export function createAct1(THREE, { timings, VS, ACT1_END }) {
  const group = new THREE.Group();
  group.name = "act1-world";

  const rng = VS.seededRandom(10101);
  const BEAT1_END = timings.beats[0]?.end ?? 10.161;
  const END_T = ACT1_END || timings.beats[1]?.end || 21.822;

  // ---------------------------------------------------------------------------
  // SHARED PALETTE & HELPER MATERIALS
  // ---------------------------------------------------------------------------
  const COLORS = {
    cyan: 0x4cc9f0,
    cyanDeep: 0x168aad,
    violet: 0xa855f7,
    indigo: 0x1b1448,
    amber: 0xffd166,
    mint: 0x38e4ae,
    coral: 0xff3b6b,
    pink: 0xf472b6,
    whiteBlue: 0xe6f7ff,
  };

  // ===========================================================================
  // 1. BEAT 1 SETPIECE: BIOLUMINESCENT LIVING CELL & NUCLEAR PORE PORTAL
  //    Cell centered at (0, 0, +2); Nuclear Pore Portal ring at (0, 0, -4)
  // ===========================================================================
  const cellGroup = new THREE.Group();
  cellGroup.name = "living-cell";
  group.add(cellGroup);

  // Outer translucent sculpted cell membrane (centered at z = +2)
  const CELL_CENTER_Z = 2.0;
  const CELL_RADIUS = 7.4;

  const cellShellMat = new THREE.MeshPhysicalMaterial({
    color: 0x2490c8,
    emissive: 0x0c3c68,
    emissiveIntensity: 0.72,
    roughness: 0.16,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0.22,
    side: THREE.FrontSide,
    depthWrite: false,
  });
  const cellOuterShell = new THREE.Mesh(
    new THREE.SphereGeometry(CELL_RADIUS, 56, 40),
    cellShellMat
  );
  cellOuterShell.position.set(0, 0, CELL_CENTER_Z);
  cellGroup.add(cellOuterShell);

  // Subtle inner luminescent membrane rim
  const cellInnerRimMat = new THREE.MeshBasicMaterial({
    color: COLORS.cyan,
    transparent: true,
    opacity: 0.14,
    wireframe: true,
    depthWrite: false,
  });
  const cellInnerRim = new THREE.Mesh(
    new THREE.IcosahedronGeometry(CELL_RADIUS * 1.025, 3),
    cellInnerRimMat
  );
  cellInnerRim.position.set(0, 0, CELL_CENTER_Z);
  cellGroup.add(cellInnerRim);

  // Glowing lipid-like surface nodes distributed on the cell sphere
  // Leave a clean central sightline corridor along the Z-axis so camera flies in smoothly
  const lipidGroup = new THREE.Group();
  lipidGroup.position.set(0, 0, CELL_CENTER_Z);
  cellGroup.add(lipidGroup);

  const lipidGeo = new THREE.SphereGeometry(0.24, 14, 12);
  const lipidHaloGeo = new THREE.SphereGeometry(0.42, 10, 10);
  const lipidMatCyan = new THREE.MeshPhysicalMaterial({
    color: 0x72efdd,
    emissive: 0x2ec4b6,
    emissiveIntensity: 0.95,
    roughness: 0.2,
    clearcoat: 0.9,
  });
  const lipidMatAmber = new THREE.MeshPhysicalMaterial({
    color: 0xffd166,
    emissive: 0xe09f3e,
    emissiveIntensity: 0.9,
    roughness: 0.22,
    clearcoat: 0.85,
  });
  const lipidMatViolet = new THREE.MeshPhysicalMaterial({
    color: 0xc084fc,
    emissive: 0x7e22ce,
    emissiveIntensity: 0.85,
    roughness: 0.22,
    clearcoat: 0.85,
  });
  const lipidHaloMat = new THREE.MeshBasicMaterial({
    color: 0x4cc9f0,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const lipidNodes = [];
  const LIPID_COUNT = 136;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < LIPID_COUNT; i++) {
    const yNorm = 1 - (i / (LIPID_COUNT - 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
    const theta = goldenAngle * i;
    const nx = Math.cos(theta) * radiusAtY;
    const ny = yNorm;
    const nz = Math.sin(theta) * radiusAtY;

    // Keep an unobstructed viewing corridor around front/back Z-axis (|xy| > 0.34)
    const radialXY = Math.hypot(nx, ny);
    if (radialXY < 0.36 && Math.abs(nz) > 0.72) continue;

    const r = CELL_RADIUS * (0.98 + (rng() - 0.5) * 0.06);
    const pick = rng();
    const mat = pick < 0.58 ? lipidMatCyan : pick < 0.82 ? lipidMatViolet : lipidMatAmber;
    const node = new THREE.Mesh(lipidGeo, mat);
    node.position.set(nx * r, ny * r, nz * r);
    const baseScale = 0.72 + rng() * 0.75;
    node.scale.setScalar(baseScale);

    if (pick > 0.74) {
      const halo = new THREE.Mesh(lipidHaloGeo, lipidHaloMat);
      node.add(halo);
    }

    lipidGroup.add(node);
    lipidNodes.push({
      mesh: node,
      basePos: node.position.clone(),
      dir: new THREE.Vector3(nx, ny, nz),
      baseScale,
      phase: rng() * Math.PI * 2,
    });
  }

  // Sculpted glowing cytoplasmic organelles (mitochondria-like capsules & vesicles)
  // Positioned in the cytoplasm ring around the flight path for lush Pixar parallax
  const organelles = [];
  const orgMatAmber = new THREE.MeshPhysicalMaterial({
    color: 0xff9f68,
    emissive: 0xc94a38,
    emissiveIntensity: 0.75,
    roughness: 0.24,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.88,
  });
  const orgMatMint = new THREE.MeshPhysicalMaterial({
    color: 0x38e4ae,
    emissive: 0x108a6a,
    emissiveIntensity: 0.75,
    roughness: 0.22,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.84,
  });

  const organelleSpecs = [
    { x: -4.2, y: 2.1, z: 3.4, rx: 0.4, ry: 0.7, rz: 0.3, s: 1.05, warm: true },
    { x: 4.5, y: -1.9, z: 2.8, rx: -0.3, ry: 0.5, rz: 0.8, s: 0.95, warm: true },
    { x: -3.9, y: -2.4, z: 0.2, rx: 0.6, ry: -0.4, rz: 0.2, s: 0.88, warm: false },
    { x: 4.1, y: 2.5, z: -0.4, rx: -0.5, ry: 0.8, rz: -0.3, s: 0.92, warm: false },
    { x: -5.1, y: 0.3, z: 1.4, rx: 0.2, ry: 0.9, rz: 0.5, s: 0.78, warm: true },
    { x: 5.0, y: 0.4, z: 4.1, rx: -0.4, ry: -0.6, rz: 0.4, s: 0.82, warm: false },
  ];

  const mitoBodyGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.25, 16);
  const mitoCapGeo = new THREE.SphereGeometry(0.42, 14, 12);
  const mitoRibGeo = new THREE.TorusGeometry(0.44, 0.06, 8, 18);
  const mitoRibMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0xffb703,
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });

  for (let i = 0; i < organelleSpecs.length; i++) {
    const sp = organelleSpecs[i];
    const og = new THREE.Group();
    const mat = sp.warm ? orgMatAmber : orgMatMint;
    const body = new THREE.Mesh(mitoBodyGeo, mat);
    const capTop = new THREE.Mesh(mitoCapGeo, mat);
    capTop.position.y = 0.625;
    const capBot = new THREE.Mesh(mitoCapGeo, mat);
    capBot.position.y = -0.625;
    og.add(body, capTop, capBot);

    // Subtle glowing cristae rings
    for (let r = -1; r <= 1; r++) {
      const rib = new THREE.Mesh(mitoRibGeo, mitoRibMat);
      rib.rotation.x = Math.PI / 2;
      rib.position.y = r * 0.38;
      og.add(rib);
    }

    og.position.set(sp.x, sp.y, sp.z);
    og.rotation.set(sp.rx, sp.ry, sp.rz);
    og.scale.setScalar(sp.s);
    cellGroup.add(og);
    organelles.push({
      group: og,
      base: new THREE.Vector3(sp.x, sp.y, sp.z),
      phase: i * 1.15,
    });
  }

  // ---------------------------------------------------------------------------
  // NUCLEAR ENVELOPE & 8-FOLD NUCLEAR PORE PORTAL RING (at z = -4)
  // ---------------------------------------------------------------------------
  const PORE_Z = -4.0;
  const poreGroup = new THREE.Group();
  poreGroup.position.set(0, 0, PORE_Z);
  group.add(poreGroup);

  // Translucent indigo nuclear envelope wall with open center portal
  const nuclearWallMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b0e4a,
    emissive: 0x0e062b,
    emissiveIntensity: 0.55,
    roughness: 0.28,
    metalness: 0.1,
    clearcoat: 0.6,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const nuclearCollar = new THREE.Mesh(
    new THREE.RingGeometry(2.75, 9.5, 48, 4),
    nuclearWallMat
  );
  nuclearCollar.position.z = -0.2;
  poreGroup.add(nuclearCollar);

  // Secondary concentric nuclear envelope halo
  const nuclearGlowRingMat = new THREE.MeshBasicMaterial({
    color: COLORS.violet,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const nuclearGlowRing = new THREE.Mesh(
    new THREE.RingGeometry(2.65, 4.4, 48),
    nuclearGlowRingMat
  );
  nuclearGlowRing.position.z = -0.1;
  poreGroup.add(nuclearGlowRing);

  // Main sculpted Nuclear Pore Complex (NPC) Torus Ring — rich deep cyan/teal (no white blowout)
  const poreTorusMat = new THREE.MeshPhysicalMaterial({
    color: 0x1482a8,
    emissive: 0x0a4966,
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.18,
    clearcoat: 0.95,
  });
  const poreMainRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.72, 0.28, 20, 64),
    poreTorusMat
  );
  poreGroup.add(poreMainRing);

  // Inner warm golden-amber iris energy ring
  const poreIrisMat = new THREE.MeshStandardMaterial({
    color: 0xf4a261,
    emissive: 0xc97b18,
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.2,
  });
  const poreIrisRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.38, 0.075, 14, 64),
    poreIrisMat
  );
  poreIrisRing.position.z = 0.18;
  poreGroup.add(poreIrisRing);

  // 8-fold symmetric Nuclear Pore protein subunits (authentic NPC octagon!)
  const npcSubunits = [];
  const subunitGeo = new THREE.SphereGeometry(0.4, 18, 16);
  const spokeGeo = new THREE.CylinderGeometry(0.07, 0.11, 0.72, 10);
  const subunitMat = new THREE.MeshPhysicalMaterial({
    color: 0x2299b8,
    emissive: 0x0b5269,
    emissiveIntensity: 0.62,
    roughness: 0.2,
    clearcoat: 0.95,
  });
  const spokeMat = new THREE.MeshStandardMaterial({
    color: 0xe09f3e,
    emissive: 0xb5651d,
    emissiveIntensity: 0.72,
    roughness: 0.28,
  });

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const subGroup = new THREE.Group();
    subGroup.rotation.z = angle;

    const frontNode = new THREE.Mesh(subunitGeo, subunitMat);
    frontNode.position.set(2.75, 0, 0.3);
    frontNode.scale.set(1.0, 1.2, 0.82);
    subGroup.add(frontNode);

    const backNode = new THREE.Mesh(subunitGeo, subunitMat);
    backNode.position.set(2.75, 0, -0.3);
    backNode.scale.set(0.9, 1.08, 0.78);
    subGroup.add(backNode);

    const spoke = new THREE.Mesh(spokeGeo, spokeMat);
    spoke.rotation.z = Math.PI / 2;
    spoke.position.set(2.26, 0, 0);
    subGroup.add(spoke);

    poreGroup.add(subGroup);
    npcSubunits.push(subGroup);
  }

  // Dedicated portal light for controlled bioluminescent rim glow (no white clipping)
  const poreLight = new THREE.PointLight(COLORS.cyan, 16, 30, 1.5);
  poreLight.position.set(0, 0, PORE_Z + 1.2);
  group.add(poreLight);

  // ===========================================================================
  // 2. BEAT 2 SETPIECE: HERO SPIRALING 3D DNA DOUBLE HELIX (z = -8 to z = -38)
  //    Matching Act 2's radius (~2.0), cyan & violet glossy backbones
  // ===========================================================================
  const HELIX_START_Z = -8.0;
  const HELIX_END_Z = -38.0;
  const HELIX_RADIUS = 2.0;
  const HELIX_TWIST = 0.42; // radians per Z-unit
  const TYPO_Z = -24.0;

  const helixRoot = new THREE.Group();
  helixRoot.name = "hero-dna-helix";
  group.add(helixRoot);

  // Build CatmullRom curves for Sugar-Phosphate Backbone Strand A & Strand B
  const strandAPoints = [];
  const strandBPoints = [];
  const CURVE_SAMPLES = 96;
  for (let i = 0; i <= CURVE_SAMPLES; i++) {
    const u = i / CURVE_SAMPLES;
    const z = VS.lerp(HELIX_START_Z, HELIX_END_Z, u);
    const angle = (z - HELIX_START_Z) * HELIX_TWIST;
    strandAPoints.push(new THREE.Vector3(Math.cos(angle) * HELIX_RADIUS, Math.sin(angle) * HELIX_RADIUS, z));
    strandBPoints.push(new THREE.Vector3(Math.cos(angle + Math.PI) * HELIX_RADIUS, Math.sin(angle + Math.PI) * HELIX_RADIUS, z));
  }

  const strandACurve = new THREE.CatmullRomCurve3(strandAPoints);
  const strandBCurve = new THREE.CatmullRomCurve3(strandBPoints);

  const strandAMat = new THREE.MeshPhysicalMaterial({
    color: 0x4cc9f0,
    emissive: 0x0f6d94,
    emissiveIntensity: 0.85,
    roughness: 0.16,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  });
  const strandBMat = new THREE.MeshPhysicalMaterial({
    color: 0xb066ff,
    emissive: 0x5c1f9e,
    emissiveIntensity: 0.85,
    roughness: 0.16,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  });

  const strandAMesh = new THREE.Mesh(
    new THREE.TubeGeometry(strandACurve, 180, 0.23, 14, false),
    strandAMat
  );
  const strandBMesh = new THREE.Mesh(
    new THREE.TubeGeometry(strandBCurve, 180, 0.23, 14, false),
    strandBMat
  );
  helixRoot.add(strandAMesh, strandBMesh);

  // Base-pair rung materials (cool cohesive bioluminescent palette so crimson TYPO pops unmistakably!)
  const rungMats = [
    new THREE.MeshPhysicalMaterial({
      color: 0x32b8d6,
      emissive: 0x0c4e69,
      emissiveIntensity: 0.34,
      roughness: 0.22,
      clearcoat: 0.85,
    }), // A - Deep Cyan
    new THREE.MeshPhysicalMaterial({
      color: 0x2bc49a,
      emissive: 0x0b5944,
      emissiveIntensity: 0.34,
      roughness: 0.22,
      clearcoat: 0.85,
    }), // T - Seafoam Teal
    new THREE.MeshPhysicalMaterial({
      color: 0x5c7cfa,
      emissive: 0x1e2e8a,
      emissiveIntensity: 0.34,
      roughness: 0.22,
      clearcoat: 0.85,
    }), // C - Sapphire Blue
    new THREE.MeshPhysicalMaterial({
      color: 0x9775fa,
      emissive: 0x3b1f82,
      emissiveIntensity: 0.34,
      roughness: 0.22,
      clearcoat: 0.85,
    }), // G - Cool Indigo-Violet
  ];

  const typoMat = new THREE.MeshPhysicalMaterial({
    color: 0xff1e56,
    emissive: 0xff1e56,
    emissiveIntensity: 1.85,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 1.0,
  });

  const typoHotCoreMat = new THREE.MeshBasicMaterial({
    color: 0xff6b8b,
  });

  const phosphateMat = new THREE.MeshPhysicalMaterial({
    color: 0xb8e8ff,
    emissive: 0x1a759f,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    clearcoat: 0.95,
  });

  const bondMat = new THREE.MeshBasicMaterial({
    color: 0xd8f3ff,
    transparent: true,
    opacity: 0.55,
  });

  const halfRungLen = HELIX_RADIUS - 0.34;
  const halfRungGeo = new THREE.CylinderGeometry(0.125, 0.125, halfRungLen, 12);
  const rungCapGeo = new THREE.SphereGeometry(0.14, 12, 10);
  const phosphateGeo = new THREE.SphereGeometry(0.26, 12, 10);
  const bondGeo = new THREE.SphereGeometry(0.08, 8, 8);

  let typoRungGroup = null;
  const RUNG_COUNT = 39;

  for (let i = 0; i < RUNG_COUNT; i++) {
    const u = (i + 0.5) / RUNG_COUNT;
    const z = VS.lerp(HELIX_START_Z - 0.3, HELIX_END_Z + 0.3, u);
    const angle = (z - HELIX_START_Z) * HELIX_TWIST;
    const isTypo = Math.abs(z - TYPO_Z) < 0.42 && !typoRungGroup;

    const rungGroup = new THREE.Group();
    rungGroup.position.set(0, 0, z);
    rungGroup.rotation.z = angle;

    // Pair selection (A-T or C-G deterministically)
    const pairType = Math.floor(rng() * 4);
    const matA = isTypo ? typoMat : rungMats[pairType];
    const matB = isTypo ? typoMat : rungMats[pairType ^ 1];

    // Half-rung A (+X side)
    const halfA = new THREE.Mesh(halfRungGeo, matA);
    halfA.rotation.z = Math.PI / 2;
    halfA.position.x = halfRungLen * 0.5 + 0.12;
    if (isTypo) halfA.scale.set(1.85, 1.05, 1.85);
    rungGroup.add(halfA);

    const capA = new THREE.Mesh(rungCapGeo, matA);
    capA.position.x = 0.14;
    if (isTypo) capA.scale.setScalar(1.9);
    rungGroup.add(capA);

    // Half-rung B (-X side)
    const halfB = new THREE.Mesh(halfRungGeo, matB);
    halfB.rotation.z = Math.PI / 2;
    halfB.position.x = -(halfRungLen * 0.5 + 0.12);
    if (isTypo) {
      halfB.scale.set(1.85, 1.05, 1.85);
      halfB.position.y = 0.18; // unmistakable mismatch bulge!
      halfB.rotation.z = Math.PI / 2 + 0.14;
    }
    rungGroup.add(halfB);

    const capB = new THREE.Mesh(rungCapGeo, matB);
    capB.position.set(-0.14, isTypo ? 0.14 : 0, 0);
    if (isTypo) capB.scale.setScalar(1.9);
    rungGroup.add(capB);

    // Center hydrogen-bond spark (blazing crimson-pink core on typo!)
    const bond = new THREE.Mesh(bondGeo, isTypo ? typoHotCoreMat : bondMat);
    if (isTypo) bond.scale.setScalar(3.2);
    rungGroup.add(bond);

    // Phosphate attachment beads on both backbones
    const pMat = isTypo ? typoMat : phosphateMat;
    const pA = new THREE.Mesh(phosphateGeo, pMat);
    pA.position.x = HELIX_RADIUS;
    const pB = new THREE.Mesh(phosphateGeo, pMat);
    pB.position.x = -HELIX_RADIUS;
    if (isTypo) {
      pA.scale.setScalar(1.35);
      pB.scale.setScalar(1.35);
    }
    rungGroup.add(pA, pB);

    helixRoot.add(rungGroup);
    if (isTypo) {
      typoRungGroup = rungGroup;
    }
  }

  // ---------------------------------------------------------------------------
  // TIGHT, CRISP PULSING CRIMSON "TYPO MUTATION" TARGET RETICLE (at z = -24)
  // Sized specifically around that single mutated base pair — never clips header!
  // ---------------------------------------------------------------------------
  const reticleGroup = new THREE.Group();
  reticleGroup.position.set(0, 0, TYPO_Z);
  group.add(reticleGroup);

  const reticleOuterMat = new THREE.MeshBasicMaterial({
    color: 0xff1e56,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const reticleOuter = new THREE.Mesh(
    new THREE.TorusGeometry(1.52, 0.048, 12, 64),
    reticleOuterMat
  );
  reticleGroup.add(reticleOuter);

  const reticleInnerMat = new THREE.MeshBasicMaterial({
    color: COLORS.amber,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const reticleInner = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.028, 10, 48),
    reticleInnerMat
  );
  reticleGroup.add(reticleInner);

  // 4 tight targeting tick brackets hugging the single mutated rung
  const tickGeo = new THREE.BoxGeometry(0.32, 0.065, 0.065);
  const reticleTicks = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const tick = new THREE.Mesh(tickGeo, reticleOuterMat);
    tick.position.set(Math.cos(a) * 1.72, Math.sin(a) * 1.72, 0);
    tick.rotation.z = a;
    reticleTicks.add(tick);
  }
  reticleGroup.add(reticleTicks);

  // Focused pulsing crimson glow halo right on the typo mutation core
  const typoGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff1e56,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const typoGlowSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.92, 20, 16),
    typoGlowMat
  );
  reticleGroup.add(typoGlowSphere);

  // Dedicated warm crimson-coral PointLight at the mutation site
  const typoLight = new THREE.PointLight(0xff1e56, 36, 18, 1.5);
  typoLight.position.set(0.4, 0.4, TYPO_Z + 1.4);
  group.add(typoLight);

  // ---------------------------------------------------------------------------
  // MOLECULAR GPS SCAN RING (sleek, tight ring gliding to lock onto z = -24)
  // ---------------------------------------------------------------------------
  const gpsScanGroup = new THREE.Group();
  gpsScanGroup.position.set(0, 0, -10.0);
  group.add(gpsScanGroup);

  const gpsRingMat = new THREE.MeshBasicMaterial({
    color: COLORS.amber,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const gpsRingMain = new THREE.Mesh(
    new THREE.TorusGeometry(2.22, 0.045, 12, 64),
    gpsRingMat
  );
  const gpsRingEchoMat = new THREE.MeshBasicMaterial({
    color: COLORS.cyan,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const gpsRingEcho = new THREE.Mesh(
    new THREE.TorusGeometry(2.38, 0.02, 10, 64),
    gpsRingEchoMat
  );
  gpsScanGroup.add(gpsRingMain, gpsRingEcho);

  // ---------------------------------------------------------------------------
  // BACKGROUND CHROMATIN / DISTANT DNA STRANDS (gives "3 billion base pairs" scale)
  // ---------------------------------------------------------------------------
  const bgChromatinGroup = new THREE.Group();
  group.add(bgChromatinGroup);

  const bgStrandSpecs = [
    { x: -10.5, y: 4.8, z0: -10, z1: -38, rot: 0.4, color: 0x265985 },
    { x: 11.2, y: -4.2, z0: -12, z1: -39, rot: 1.9, color: 0x45267a },
    { x: -9.8, y: -5.8, z0: -14, z1: -38, rot: 3.1, color: 0x1e607a },
    { x: 10.4, y: 5.5, z0: -9, z1: -37, rot: 4.7, color: 0x3f2470 },
  ];
  for (const sp of bgStrandSpecs) {
    const pts = [];
    for (let k = 0; k <= 24; k++) {
      const u = k / 24;
      const z = VS.lerp(sp.z0, sp.z1, u);
      const a = z * 0.32 + sp.rot;
      pts.push(new THREE.Vector3(sp.x + Math.cos(a) * 1.3, sp.y + Math.sin(a) * 1.3, z));
    }
    const bgCurve = new THREE.CatmullRomCurve3(pts);
    const bgMat = new THREE.MeshStandardMaterial({
      color: sp.color,
      emissive: sp.color,
      emissiveIntensity: 0.55,
      roughness: 0.4,
      transparent: true,
      opacity: 0.42,
    });
    bgChromatinGroup.add(new THREE.Mesh(new THREE.TubeGeometry(bgCurve, 48, 0.14, 8, false), bgMat));
  }

  // Deep nucleus ambient fill light
  const nucleusLight = new THREE.PointLight(0x6366f1, 32, 48, 1.4);
  nucleusLight.position.set(-4, 4, -18);
  group.add(nucleusLight);

  // ===========================================================================
  // CAMERA CHOREOGRAPHY HELPER (Piecewise smooth keyframes)
  // ===========================================================================
  const camKeyframes = [
    // Opening hero establishing shot outside bioluminescent cell (Frame 1 @ 2.7s)
    { t: 0.0, pos: [0.0, 1.6, 16.0], look: [0.0, 0.0, 1.0], fov: 46 },
    // Glide gently toward cell membrane as center slate settles
    { t: 3.6, pos: [0.8, 0.9, 12.2], look: [0.0, 0.15, -3.5], fov: 46 },
    // Off-axis 3/4 view of 8-fold Nuclear Pore Portal framed BELOW top-left header (Frame 2 @ 7.4s)
    { t: 7.2, pos: [2.3, -0.55, 4.6], look: [-0.25, 0.95, -7.8], fov: 47 },
    // Fly straight THROUGH the Nuclear Pore into the deep indigo nucleus!
    { t: 10.0, pos: [0.15, 0.15, -6.8], look: [0.0, 0.45, -24.0], fov: 49 },
    // Beat 2 Early (Frame 3 @ 13.1s): Wide diagonal sweep showing full 3D helix depth & clear sky behind title
    { t: 13.2, pos: [-6.8, 0.65, -12.6], look: [0.0, 1.15, -24.2], fov: 46 },
    // Beat 2 Peak (Frame 4 @ 18.6s): Tight opposite-side hero lock-on to blazing crimson TYPO MUTATION!
    { t: 18.5, pos: [4.1, 0.55, -18.2], look: [0.0, 0.85, -24.0], fov: 43 },
    // Seamless handoff to Act 2 at t = 21.82s
    { t: END_T, pos: [3.0, 1.5, -24.0], look: [0.0, 0.0, -40.0], fov: 46 },
  ];

  function sampleCamera(tSec) {
    const tc = VS.clamp(tSec, 0, END_T);
    for (let i = 0; i < camKeyframes.length - 1; i++) {
      const a = camKeyframes[i];
      const b = camKeyframes[i + 1];
      if (tc >= a.t && tc <= b.t) {
        const u = VS.ease.inOutCubic(VS.invLerp(a.t, b.t, tc));
        return {
          camPos: [
            VS.lerp(a.pos[0], b.pos[0], u),
            VS.lerp(a.pos[1], b.pos[1], u),
            VS.lerp(a.pos[2], b.pos[2], u),
          ],
          camLook: [
            VS.lerp(a.look[0], b.look[0], u),
            VS.lerp(a.look[1], b.look[1], u),
            VS.lerp(a.look[2], b.look[2], u),
          ],
          fov: VS.lerp(a.fov, b.fov, u),
        };
      }
    }
    const last = camKeyframes[camKeyframes.length - 1];
    return { camPos: [...last.pos], camLook: [...last.look], fov: last.fov };
  }

  // ===========================================================================
  // UPDATE LOOP (100% deterministic from t)
  // ===========================================================================
  function update({ t }) {
    // Keep Act 1 visible through Act 1->2 handoff, then hide cleanly so it never photobombs Act 2/3
    group.visible = t < END_T + 1.8;

    const cam = sampleCamera(t);

    // Subtle organic breathing on camera (damped cleanly to 0 at Act 2 handoff)
    const handoffDamp = 1 - VS.ease.inOutCubic(VS.invLerp(END_T - 2.0, END_T, t));
    cam.camPos[0] += Math.sin(t * 0.55) * 0.12 * handoffDamp;
    cam.camPos[1] += Math.cos(t * 0.72) * 0.09 * handoffDamp;

    // 1. Living Cell Membrane & Lipid Nodes animation
    cellOuterShell.rotation.y = t * 0.045;
    cellInnerRim.rotation.y = -t * 0.032;
    cellInnerRim.rotation.x = Math.sin(t * 0.2) * 0.08;

    // Smoothly fade the outer translucent shell as the camera passes inside z < 9.5
    const shellFade = 1 - VS.ease.inOutCubic(VS.invLerp(9.6, 5.2, cam.camPos[2]));
    cellShellMat.opacity = 0.22 * shellFade;
    cellInnerRimMat.opacity = 0.13 * shellFade;

    lipidGroup.rotation.y = t * 0.04;
    for (let i = 0; i < lipidNodes.length; i++) {
      const n = lipidNodes[i];
      const pulse = 1 + Math.sin(t * 1.9 + n.phase) * 0.14;
      n.mesh.scale.setScalar(n.baseScale * pulse);
      const breathe = 1 + Math.sin(t * 1.1 + n.phase) * 0.014;
      n.mesh.position.copy(n.basePos).multiplyScalar(breathe);
    }

    // Floating organelles bob gently in the cytoplasm
    for (let i = 0; i < organelles.length; i++) {
      const o = organelles[i];
      o.group.position.x = o.base.x + Math.sin(t * 0.65 + o.phase) * 0.28;
      o.group.position.y = o.base.y + Math.cos(t * 0.8 + o.phase) * 0.24;
      o.group.rotation.y = o.phase + t * 0.22;
    }

    // 2. Nuclear Pore Complex Portal animation (rich deep cyan & gold rim, zero white blowout)
    const poreApproach = VS.ease.inOutCubic(VS.invLerp(4.2, 9.2, t));
    const porePass = VS.ease.inOutCubic(VS.invLerp(9.2, 11.4, t));
    const poreScale = 1.0 + poreApproach * 0.14;
    poreGroup.scale.setScalar(poreScale);
    poreMainRing.rotation.z = t * 0.16;
    poreIrisRing.rotation.z = -t * 0.35;
    poreTorusMat.emissiveIntensity = 0.58 + poreApproach * 0.26 + Math.sin(t * 3.2) * 0.08;
    poreIrisMat.emissiveIntensity = 0.72 + poreApproach * 0.28 + Math.sin(t * 4.5) * 0.12;
    poreLight.intensity = (14 + poreApproach * 10) * (1 - porePass * 0.6);

    // Fade nuclear wall cleanly once camera is well past it
    nuclearWallMat.opacity = 0.28 * (1 - VS.invLerp(9.4, 11.4, t));
    nuclearGlowRingMat.opacity = (0.18 + poreApproach * 0.12) * (1 - VS.invLerp(9.6, 11.6, t));

    // 3. Hero DNA Double Helix gentle spin & Blazing Crimson Typo Mutation pulse
    helixRoot.rotation.z = t * 0.13;
    bgChromatinGroup.rotation.z = -t * 0.035;

    const typoPulse = 0.5 + 0.5 * Math.sin(t * 5.2);
    const typoPop = VS.wordPop(t, timings, "hook", "typo", { stiffness: 150, damping: 14 });
    const targetPop = VS.wordPop(t, timings, "anchor", "target", { stiffness: 165, damping: 14 });

    typoMat.emissiveIntensity = 1.7 + typoPulse * 1.15 + VS.clamp(typoPop) * 0.35;
    typoLight.intensity = 30 + typoPulse * 24 + VS.clamp(targetPop) * 14;

    if (typoRungGroup) {
      const s = 1.0 + typoPulse * 0.14;
      typoRungGroup.scale.set(1.0, s, s);
    }

    // Tight Target Reticle Ring locked onto the single mutated base pair at z = -24
    // Billboards smoothly toward the camera so the target ring always reads crisp & centered on the rung
    const reticleVisible = VS.clamp(VS.invLerp(9.6, 11.4, t), 0, 1);
    const reticleLock = VS.clamp(targetPop, 0, 1.15);
    const reticleScale = VS.lerp(1.24, 0.94, VS.clamp(reticleLock, 0, 1)) + typoPulse * 0.04;
    reticleGroup.scale.setScalar(Math.max(0.001, reticleVisible * reticleScale));
    reticleGroup.lookAt(cam.camPos[0], cam.camPos[1], cam.camPos[2]);
    reticleOuter.rotation.z = t * 0.55;
    reticleInner.rotation.z = -t * 0.85;
    reticleTicks.rotation.z = t * 0.28;
    reticleOuterMat.opacity = reticleVisible * (0.76 + typoPulse * 0.24);
    reticleInnerMat.opacity = reticleVisible * (0.64 + typoPulse * 0.26);
    typoGlowMat.opacity = reticleVisible * (0.24 + typoPulse * 0.2);
    typoGlowSphere.scale.setScalar(0.95 + typoPulse * 0.26);

    // 4. Molecular GPS Scan Ring in Beat 2 (glides from z = -11 to lock tightly on z = -24)
    const gpsT = VS.ease.inOutCubic(VS.invLerp(10.8, 17.6, t));
    const gpsVisible = VS.sceneFade(t, 10.6, END_T - 0.3, 0.5, 0.8);
    gpsScanGroup.position.z = VS.lerp(-11.0, TYPO_Z, gpsT);
    gpsScanGroup.rotation.z = t * 0.9;
    const gpsLockPulse = t > 17.1 ? 1 + Math.sin((t - 17.1) * 7.0) * 0.06 : 1.0;
    gpsScanGroup.scale.setScalar(gpsLockPulse);
    gpsRingMat.opacity = gpsVisible * 0.85;
    gpsRingEchoMat.opacity = gpsVisible * (0.42 + 0.22 * Math.sin(t * 6.0));

    // =========================================================================
    // 5. WORD-SYNCED HUD (Hero Slate -> Header + 2 Sleek Pills per Beat)
    // =========================================================================
    // Opening Hero Center Slate (visible 0.0s -> ~3.6s)
    const slateIn = VS.ease.outCubic(VS.invLerp(0.0, 0.45, t));
    const slateOut = 1 - VS.ease.inOutCubic(VS.invLerp(2.85, 3.65, t));
    const slateOpacity = VS.clamp(Math.min(slateIn, slateOut), 0, 1);

    // Header fades in right as the center slate exits, fades out cleanly at Act 2 handoff
    const headerIn = VS.ease.outCubic(VS.invLerp(3.45, 4.15, t));
    const headerOut = 1 - VS.ease.inOutCubic(VS.invLerp(END_T - 0.65, END_T, t));
    const headerOpacity = VS.clamp(Math.min(headerIn, headerOut), 0, 1);

    const isBeat2 = t >= BEAT1_END;
    const hud = {
      headerOpacity,
      kicker: isBeat2 ? "ACT 1 • MOLECULAR NAVIGATION" : "ACT 1 • INSIDE THE LIVING NUCLEUS",
      title: isBeat2 ? "Finding One Typo in Billions" : "Three Billion Letters of Code",
      badge: isBeat2 ? "02 / ANCHOR" : "01 / HOOK",
      slate: {
        opacity: slateOpacity,
        badge: "VIDEOSLATER 3D STUDIO • ACT 1",
        title: "How CRISPR-Cas9<br>Finds &amp; Edits DNA",
        sub: "Inside the 3-billion-letter code of life",
      },
      pills: [],
    };

    if (!isBeat2) {
      // Beat 1 word-synced pills (clear of the center slate)
      const beat1Out = 1 - VS.ease.inOutCubic(VS.invLerp(BEAT1_END - 0.55, BEAT1_END, t));
      const p1Gate = VS.ease.outCubic(VS.invLerp(3.6, 4.1, t));
      const p1Pop = VS.clamp(VS.wordPop(t, timings, "hook", "threebillionletter", { stiffness: 165, damping: 16 }), 0, 1.1);
      const p1Alpha = VS.clamp(p1Pop * p1Gate * beat1Out, 0, 1);

      const p2Pop = VS.clamp(VS.wordPop(t, timings, "hook", "typo", { stiffness: 170, damping: 15 }), 0, 1.1);
      const p2Alpha = VS.clamp(p2Pop * beat1Out, 0, 1);

      hud.pills = [
        {
          title: "3 Billion Base Pairs",
          sub: "Packed inside every cell's nucleus",
          color: "cyan",
          left: 100,
          bottom: 120,
          opacity: p1Alpha,
          dy: (1 - VS.clamp(p1Alpha, 0, 1)) * 22,
        },
        {
          title: "Single Genetic Typo",
          sub: "One wrong letter can trigger disease",
          color: "coral",
          right: 100,
          bottom: 120,
          opacity: p2Alpha,
          dy: (1 - VS.clamp(p2Alpha, 0, 1)) * 22,
        },
      ];
    } else {
      // Beat 2 word-synced pills
      const beat2Out = 1 - VS.ease.inOutCubic(VS.invLerp(END_T - 0.65, END_T, t));
      const p3Pop = VS.clamp(VS.wordPop(t, timings, "anchor", "crisprcas9", { stiffness: 170, damping: 15 }), 0, 1.1);
      const p3Alpha = VS.clamp(p3Pop * beat2Out, 0, 1);

      const p4Pop = VS.clamp(VS.wordPop(t, timings, "anchor", "target", { stiffness: 170, damping: 15 }), 0, 1.1);
      const p4Alpha = VS.clamp(p4Pop * beat2Out, 0, 1);

      hud.pills = [
        {
          title: "CRISPR-Cas9 Molecular GPS",
          sub: "Bacterial defense turned precision editor",
          color: "amber",
          left: 100,
          bottom: 120,
          opacity: p3Alpha,
          dy: (1 - VS.clamp(p3Alpha, 0, 1)) * 22,
        },
        {
          title: "Pinpoint Target Lock",
          sub: "1 exact mutation in 3,000,000,000 pairs",
          color: "mint",
          right: 100,
          bottom: 120,
          opacity: p4Alpha,
          dy: (1 - VS.clamp(p4Alpha, 0, 1)) * 22,
        },
      ];
    }

    return {
      camPos: cam.camPos,
      camLook: cam.camLook,
      fov: cam.fov,
      hud,
    };
  }

  return { group, update };
}
