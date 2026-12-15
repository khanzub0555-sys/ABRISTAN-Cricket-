// ABRISTAN Cricket HQ — Real Cricket 3D Broadcast Engine v3.2 (Three.js)
// Features: Abristan Flag Caps for Fielders, WK Helmet with Flag Sticker, 1-2 Fielders Ball Chase & Throw-Back, Bowler Run-up, Shot Swing & Flying Stumps

const C3D = {
  scene: null,
  camera: null,
  renderer: null,
  container: null,
  rafId: null,
  initialized: false,
  camMode: "broadcast", // broadcast | batsman | aerial
  isPlayingAnim: false,
  animState: null,

  // 3D Actors & Objects
  striker: null,
  nonStriker: null,
  bowler: null,
  keeper: null,
  umpire: null,
  fielders: [],
  ball: null,
  batStumps: [],
  batBails: [],
  bannerEl: null,
  abrFlagTex: null,

  // Generate crisp Royal Blue + White Crescent & Star Flag Sticker Texture (matching Abristan helmet)
  getAbrFlagTexture() {
    if (this.abrFlagTex) return this.abrFlagTex;
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 84;
    const ctx = c.getContext("2d");

    // Royal blue background
    ctx.fillStyle = "#164694";
    ctx.fillRect(0, 0, 128, 84);

    // Thin white border
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 122, 78);

    // White crescent moon
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(60, 42, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#164694";
    ctx.beginPath();
    ctx.arc(68, 38, 18, 0, Math.PI * 2);
    ctx.fill();

    // 5-pointed white star
    ctx.fillStyle = "#f8fafc";
    const cx = 78, cy = 34, spikes = 5, outerR = 9, innerR = 4;
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
    ctx.fill();

    this.abrFlagTex = new THREE.CanvasTexture(c);
    return this.abrFlagTex;
  },

  // Team color lookup
  getTeamColor(code, isTest) {
    if (isTest) return { shirt: 0xf8fafc, pants: 0xf1f5f9, helmet: 0x164694, cap: 0x164694, accent: 0x1d4ed8, isAbr: code === "ABR" };
    const map = {
      ABR: { shirt: 0x164694, pants: 0x133878, helmet: 0x164694, cap: 0x164694, accent: 0xeab308, isAbr: true },
      IND: { shirt: 0x0284c7, pants: 0x0369a1, helmet: 0x0c4a6e, cap: 0x0284c7, accent: 0xf97316 },
      AUS: { shirt: 0xeab308, pants: 0x15803d, helmet: 0x14532d, cap: 0x15803d, accent: 0x15803d },
      ENG: { shirt: 0x1e40af, pants: 0x1e3a8a, helmet: 0x172554, cap: 0x1e3a8a, accent: 0xef4444 },
      PAK: { shirt: 0x15803d, pants: 0x14532d, helmet: 0x052e16, cap: 0x15803d, accent: 0x84cc16 },
      SA:  { shirt: 0x166534, pants: 0x14532d, helmet: 0x14532d, cap: 0x166534, accent: 0xfacc15 },
      NZ:  { shirt: 0x111827, pants: 0x030712, helmet: 0x030712, cap: 0x111827, accent: 0x38bdf8 },
      SL:  { shirt: 0x1d4ed8, pants: 0x1e3a8a, helmet: 0x1e3a8a, cap: 0x1d4ed8, accent: 0xfacc15 },
      WI:  { shirt: 0x7f1d1d, pants: 0x450a0a, helmet: 0x450a0a, cap: 0x7f1d1d, accent: 0xfacc15 },
      AFG: { shirt: 0x2563eb, pants: 0x1d4ed8, helmet: 0x1e3a8a, cap: 0x2563eb, accent: 0xef4444 },
      BAN: { shirt: 0x15803d, pants: 0x14532d, helmet: 0x14532d, cap: 0x15803d, accent: 0xdc2626 }
    };
    return map[code] || { shirt: 0x334155, pants: 0x1e293b, helmet: 0x0f172a, cap: 0x334155, accent: 0xf59e0b };
  },

  // Build articulated 3D cricket player (realistic proportions, jersey, pads, helmet OR cap with Abristan flag sticker)
  createPlayerMesh(colors, options = {}) {
    const group = new THREE.Group();
    const skinMat = new THREE.MeshLambertMaterial({ color: options.skin || 0xd69e68 });
    const shirtMat = new THREE.MeshLambertMaterial({ color: colors.shirt });
    const pantsMat = new THREE.MeshLambertMaterial({ color: colors.pants });
    const padMat = new THREE.MeshLambertMaterial({ color: options.isTest ? 0xffffff : colors.shirt });
    const shoeMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });

    // Legs (with hip pivots for running animation)
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.15, 0.88, 0);
    const llMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.085, 0.86, 8), options.hasPads ? padMat : pantsMat);
    llMesh.position.y = -0.43;
    leftLeg.add(llMesh);
    const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.30), shoeMat);
    lShoe.position.set(0, -0.84, 0.05);
    leftLeg.add(lShoe);
    group.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.15, 0.88, 0);
    const rlMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.085, 0.86, 8), options.hasPads ? padMat : pantsMat);
    rlMesh.position.y = -0.43;
    rightLeg.add(rlMesh);
    const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.30), shoeMat);
    rShoe.position.set(0, -0.84, 0.05);
    rightLeg.add(rShoe);
    group.add(rightLeg);

    // Torso (Jersey)
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.68, 0.28), shirtMat);
    torso.position.y = 1.24;
    group.add(torso);

    // Collar & chest accent stripe
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.10, 10), new THREE.MeshLambertMaterial({ color: colors.accent }));
    collar.position.y = 1.60;
    group.add(collar);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.10, 0.29), new THREE.MeshLambertMaterial({ color: colors.accent }));
    stripe.position.y = 1.40;
    group.add(stripe);

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), skinMat);
    head.position.y = 1.78;
    group.add(head);

    // Helmet (for Batsmen & Wicketkeeper) OR Cricket Cap (for Fielders)
    if (options.hasHelmet) {
      const helmetMat = new THREE.MeshLambertMaterial({ color: colors.helmet });
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), helmetMat);
      helmet.position.y = 1.81;
      group.add(helmet);
      // Helmet peak
      const peak = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.16), helmetMat);
      peak.position.set(0, 1.80, 0.19);
      group.add(peak);
      // Dark grey titanium face grille
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.12, 0.14), new THREE.MeshLambertMaterial({ color: 0x475569, wireframe: true }));
      grille.position.set(0, 1.71, 0.16);
      group.add(grille);

      // Abristan Flag Sticker on front of Helmet
      if (colors.isAbr) {
        const sticker = new THREE.Mesh(
          new THREE.PlaneGeometry(0.13, 0.085),
          new THREE.MeshBasicMaterial({ map: this.getAbrFlagTexture() })
        );
        sticker.position.set(0, 1.87, 0.205);
        sticker.rotation.x = -0.25;
        group.add(sticker);
      }
    } else if (options.hasCap) {
      const capMat = new THREE.MeshLambertMaterial({ color: colors.cap || colors.shirt });
      const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.195, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
      capDome.position.y = 1.82;
      group.add(capDome);
      // Cap visor/brim
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.17), capMat);
      brim.position.set(0, 1.82, 0.18);
      group.add(brim);

      // Abristan Flag Sticker on front of Cap
      if (colors.isAbr) {
        const sticker = new THREE.Mesh(
          new THREE.PlaneGeometry(0.12, 0.078),
          new THREE.MeshBasicMaterial({ map: this.getAbrFlagTexture() })
        );
        sticker.position.set(0, 1.88, 0.19);
        sticker.rotation.x = -0.22;
        group.add(sticker);
      }
    }

    // Arms (pivots at shoulders)
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.34, 1.50, 0);
    const laSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.28, 8), shirtMat);
    laSleeve.position.y = -0.14;
    leftArm.add(laSleeve);
    const laFore = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.30, 8), options.isTest ? shirtMat : skinMat);
    laFore.position.y = -0.40;
    leftArm.add(laFore);
    group.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.34, 1.50, 0);
    const raSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.28, 8), shirtMat);
    raSleeve.position.y = -0.14;
    rightArm.add(raSleeve);
    const raFore = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.30, 8), options.isTest ? shirtMat : skinMat);
    raFore.position.y = -0.40;
    rightArm.add(raFore);
    group.add(rightArm);

    // Optional 3D Cricket Bat attached to swing pivot
    let batPivot = null;
    if (options.hasBat) {
      batPivot = new THREE.Group();
      batPivot.position.set(0.18, 1.05, 0.24);

      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.34, 8), new THREE.MeshLambertMaterial({ color: colors.accent }));
      handle.position.y = -0.15;
      batPivot.add(handle);

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.055), new THREE.MeshLambertMaterial({ color: 0xe6c280 }));
      blade.position.y = -0.64;
      batPivot.add(blade);

      const sticker = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.06), new THREE.MeshLambertMaterial({ color: colors.shirt }));
      sticker.position.y = -0.52;
      batPivot.add(sticker);

      batPivot.rotation.x = 0.35;
      batPivot.rotation.z = -0.18;
      group.add(batPivot);
    }

    group.userData = { leftLeg, rightLeg, leftArm, rightArm, batPivot, homePos: null };
    return group;
  },

  mount(containerId, match) {
    if (typeof THREE === "undefined") return false;
    const container = document.getElementById(containerId);
    if (!container) return false;
    this.container = container;

    const W = container.clientWidth || 320;
    const H = 240;

    if (!this.initialized) {
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x0b192c);
      this.scene.fog = new THREE.Fog(0x0b192c, 65, 165);

      this.camera = new THREE.PerspectiveCamera(46, W / H, 0.5, 220);
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      this.renderer.setSize(W, H);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      const amb = new THREE.AmbientLight(0xffffff, 0.80);
      this.scene.add(amb);
      const sun = new THREE.DirectionalLight(0xfffbeb, 0.95);
      sun.position.set(22, 38, 25);
      this.scene.add(sun);
      const rim = new THREE.DirectionalLight(0x93c5fd, 0.38);
      rim.position.set(-25, 22, -30);
      this.scene.add(rim);

      this.buildStadium();
      this.initialized = true;
      this.startLoop();
    } else {
      this.renderer.setSize(W, H);
      this.camera.aspect = W / H;
      this.camera.updateProjectionMatrix();
    }

    container.innerHTML = "";
    container.appendChild(this.renderer.domElement);

    const banner = document.createElement("div");
    banner.id = "c3d-event-banner";
    banner.style.cssText = "position:absolute;top:10px;left:50%;transform:translateX(-50%) scale(0.8);padding:5px 16px;border-radius:999px;font-weight:900;font-size:15px;letter-spacing:0.8px;color:#fff;background:rgba(15,23,42,0.88);border:2px solid #eab308;opacity:0;pointer-events:none;transition:all 0.25s ease;z-index:5;text-shadow:0 2px 6px rgba(0,0,0,0.8);";
    container.appendChild(banner);
    this.bannerEl = banner;

    this.syncMatchActors(match);
    this.applyCameraPreset();
    return true;
  },

  buildStadium() {
    const fieldOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(58, 58, 0.2, 48),
      new THREE.MeshLambertMaterial({ color: 0x15803d })
    );
    fieldOuter.position.y = -0.1;
    this.scene.add(fieldOuter);

    const fieldInner = new THREE.Mesh(
      new THREE.CylinderGeometry(28, 28, 0.22, 36),
      new THREE.MeshLambertMaterial({ color: 0x16a34a })
    );
    fieldInner.position.y = -0.09;
    this.scene.add(fieldInner);

    const ring30 = new THREE.Mesh(
      new THREE.RingGeometry(27.6, 28.0, 48),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    ring30.rotation.x = -Math.PI / 2;
    ring30.position.y = 0.03;
    this.scene.add(ring30);

    const boundaryRope = new THREE.Mesh(
      new THREE.TorusGeometry(55, 0.25, 8, 64),
      new THREE.MeshLambertMaterial({ color: 0xf8fafc })
    );
    boundaryRope.rotation.x = Math.PI / 2;
    boundaryRope.position.y = 0.15;
    this.scene.add(boundaryRope);

    const standWall = new THREE.Mesh(
      new THREE.CylinderGeometry(64, 59, 10, 40, 1, true),
      new THREE.MeshLambertMaterial({ color: 0x1e293b, side: THREE.DoubleSide })
    );
    standWall.position.y = 5;
    this.scene.add(standWall);

    const adBoard = new THREE.Mesh(
      new THREE.CylinderGeometry(58.8, 58.8, 1.3, 40, 1, true),
      new THREE.MeshLambertMaterial({ color: 0x164694, side: THREE.DoubleSide })
    );
    adBoard.position.y = 0.65;
    this.scene.add(adBoard);

    [[46, 46], [-46, 46], [46, -46], [-46, -46]].forEach(([tx, tz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.75, 28, 8), new THREE.MeshLambertMaterial({ color: 0x475569 }));
      pole.position.set(tx, 14, tz);
      this.scene.add(pole);
      const head = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.8, 1.2), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
      head.position.set(tx, 28, tz);
      head.lookAt(0, 0, 0);
      this.scene.add(head);
    });

    const pitch = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.06, 22),
      new THREE.MeshLambertMaterial({ color: 0xd6b785 })
    );
    pitch.position.y = 0.02;
    this.scene.add(pitch);

    const creaseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [-8.6, 8.6].forEach(z => {
      const crease = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.02, 0.12), creaseMat);
      crease.position.set(0, 0.06, z);
      this.scene.add(crease);
    });

    const woodMat = new THREE.MeshLambertMaterial({ color: 0xfef08a });
    const bailMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b });
    this.batStumps = [];
    this.batBails = [];
    [-0.18, 0, 0.18].forEach(x => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 8), woodMat);
      st.position.set(x, 0.46, -9.8);
      st.userData.home = { x, y: 0.46, z: -9.8 };
      this.scene.add(st);
      this.batStumps.push(st);

      const st2 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 8), woodMat);
      st2.position.set(x, 0.46, 9.8);
      this.scene.add(st2);
    });

    [-0.09, 0.09].forEach(x => {
      const bail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.035), bailMat);
      bail.position.set(x, 0.94, -9.8);
      bail.userData.home = { x, y: 0.94, z: -9.8 };
      this.scene.add(bail);
      this.batBails.push(bail);
    });

    this.ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 12, 12),
      new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x333333 })
    );
    this.ball.position.set(0.5, 1.7, 10);
    this.scene.add(this.ball);
  },

  syncMatchActors(match) {
    if (!this.scene || !match || !match.innings || !match.innings[match.currInn]) return;
    const inn = match.innings[match.currInn];
    const isTest = match.format === "Test";
    const batColors = this.getTeamColor(inn.batTeam, isTest);
    const bowlColors = this.getTeamColor(inn.bowlTeam, isTest);

    if (this.ball) {
      this.ball.material.color.setHex(isTest ? 0xdc2626 : 0xffffff);
    }

    [this.striker, this.nonStriker, this.bowler, this.keeper, this.umpire, ...this.fielders].forEach(obj => {
      if (obj) this.scene.remove(obj);
    });
    this.fielders = [];

    // Striker & Non-Striker (Helmet with flag sticker + Pads + Bat)
    this.striker = this.createPlayerMesh(batColors, { hasHelmet: true, hasPads: true, hasBat: true, isTest });
    this.striker.position.set(-0.35, 0, -8.4);
    this.striker.rotation.y = Math.PI * 0.12;
    this.scene.add(this.striker);

    this.nonStriker = this.createPlayerMesh(batColors, { hasHelmet: true, hasPads: true, hasBat: true, isTest });
    this.nonStriker.position.set(1.25, 0, 8.4);
    this.nonStriker.rotation.y = Math.PI;
    this.scene.add(this.nonStriker);

    // Bowler (no helmet/cap during run-up)
    this.bowler = this.createPlayerMesh(bowlColors, { hasHelmet: false, hasCap: false, isTest });
    this.bowler.position.set(-0.55, 0, 15.5);
    this.bowler.rotation.y = Math.PI;
    this.scene.add(this.bowler);

    // Wicketkeeper (ALWAYS in Helmet with Flag Sticker + Keeping Pads)
    this.keeper = this.createPlayerMesh(bowlColors, { hasHelmet: true, hasPads: true, isTest });
    this.keeper.position.set(0.1, -0.15, -12.6); // Slight keeper crouch
    this.scene.add(this.keeper);

    // Umpire (White coat + black trousers + umpire hat)
    this.umpire = this.createPlayerMesh({ shirt: 0xf8fafc, pants: 0x0f172a, cap: 0xf8fafc, accent: 0xef4444 }, { hasCap: true });
    this.umpire.position.set(0, 0, 11.4);
    this.umpire.rotation.y = Math.PI;
    this.scene.add(this.umpire);

    // 9 Fielders wearing Team Jersey + Royal Blue Cap with Abristan Flag Sticker
    const spread = (match.fieldSpread || 3);
    const radius = 16 + spread * 6.5;
    const angles = [0.35, 0.95, 1.65, 2.3, 2.95, -0.45, -1.15, -1.85, -2.55];
    angles.forEach(ang => {
      const f = this.createPlayerMesh(bowlColors, { hasCap: true, isTest });
      const fx = Math.sin(ang) * radius;
      const fz = Math.cos(ang) * radius - 4;
      f.position.set(fx, 0, fz);
      f.lookAt(0, 0, -8.5);
      f.userData.homePos = { x: fx, z: fz };
      this.scene.add(f);
      this.fielders.push(f);
    });

    this.resetStumps();
  },

  resetStumps() {
    this.batStumps.forEach(st => {
      st.position.set(st.userData.home.x, st.userData.home.y, st.userData.home.z);
      st.rotation.set(0, 0, 0);
    });
    this.batBails.forEach(b => {
      b.position.set(b.userData.home.x, b.userData.home.y, b.userData.home.z);
      b.rotation.set(0, 0, 0);
    });
  },

  resetFielders() {
    this.fielders.forEach(f => {
      if (f.userData.homePos) {
        f.position.set(f.userData.homePos.x, 0, f.userData.homePos.z);
        f.lookAt(0, 0, -8.5);
      }
      f.userData.leftLeg.rotation.x = 0;
      f.userData.rightLeg.rotation.x = 0;
      f.userData.leftArm.rotation.x = 0;
      f.userData.rightArm.rotation.x = 0;
    });
  },

  setCameraMode(mode) {
    this.camMode = mode;
    this.applyCameraPreset();
  },

  applyCameraPreset() {
    if (!this.camera) return;
    if (this.camMode === "broadcast") {
      this.camera.position.set(0, 7.2, 22.5);
      this.camera.lookAt(0, 1.2, -8.5);
    } else if (this.camMode === "batsman") {
      this.camera.position.set(-0.2, 3.2, -14.8);
      this.camera.lookAt(0, 1.3, 8.5);
    } else {
      this.camera.position.set(0, 42, 38);
      this.camera.lookAt(0, 0, -2);
    }
  },

  showBanner(text, color) {
    if (!this.bannerEl) return;
    this.bannerEl.textContent = text;
    this.bannerEl.style.borderColor = color;
    this.bannerEl.style.opacity = "1";
    this.bannerEl.style.transform = "translateX(-50%) scale(1)";
    clearTimeout(this._bannerTimer);
    this._bannerTimer = setTimeout(() => {
      if (this.bannerEl) {
        this.bannerEl.style.opacity = "0";
        this.bannerEl.style.transform = "translateX(-50%) scale(0.8)";
      }
    }, 1500);
  },

  // Trigger a Real Cricket ball delivery, shot, and 1–2 fielders chasing the ball!
  playBallAnimation(outcome, fastMode = false) {
    if (!this.initialized || !this.ball) return;
    this.resetStumps();
    this.resetFielders();
    if (this.umpire) this.umpire.userData.rightArm.rotation.z = 0;

    const angle = outcome.angle || (Math.random() * Math.PI * 1.4 - Math.PI * 0.7);
    let dist = 12;
    let maxH = 1.6;
    if (outcome.type === "six") { dist = 62; maxH = 17.5; }
    else if (outcome.type === "four") { dist = 54; maxH = 2.4; }
    else if (outcome.type === "catch") { dist = 24; maxH = 9.5; }
    else if (outcome.runs >= 1) { dist = 24 + outcome.runs * 7; maxH = 2.2; }
    else { dist = 10; maxH = 0.6; }

    const targetX = Math.sin(angle) * dist;
    const targetZ = -8.5 + Math.cos(angle) * dist;

    // Pick 1 or 2 closest fielders to chase the ball!
    const chasers = [];
    if (outcome.type !== "wicket" && this.fielders.length > 0) {
      const ranked = this.fielders.map(f => {
        const dx = (f.userData.homePos?.x || f.position.x) - targetX;
        const dz = (f.userData.homePos?.z || f.position.z) - targetZ;
        return { f, d: Math.hypot(dx, dz) };
      }).sort((a, b) => a.d - b.d);

      const numChasers = (outcome.type === "four" || outcome.runs >= 2) ? 2 : 1;
      for (let i = 0; i < Math.min(numChasers, ranked.length); i++) {
        const f = ranked[i].f;
        chasers.push({
          fielder: f,
          startX: f.userData.homePos.x,
          startZ: f.userData.homePos.z,
          // Primary fielder goes directly to ball; secondary backs up slightly beside
          goalX: targetX + (i === 1 ? (targetX > 0 ? -3.5 : 3.5) : 0),
          goalZ: Math.max(-52, Math.min(52, targetZ + (i === 1 ? -3.0 : 0)))
        });
      }
    }

    this.animState = {
      t: 0,
      speed: fastMode ? 2.8 : 1.0,
      outcome,
      targetX,
      targetZ,
      maxH,
      chasers,
      bannerShown: false
    };
    this.isPlayingAnim = true;
  },

  startLoop() {
    const clock = new THREE.Clock();
    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);
      this.updateAnimation(dt);
      if (this.renderer && this.scene && this.camera) {
        this.renderer.render(this.scene, this.camera);
      }
    };
    tick();
  },

  updateAnimation(dt) {
    if (!this.isPlayingAnim || !this.animState) {
      if (this.striker) {
        this.striker.position.y = Math.sin(Date.now() * 0.004) * 0.03;
      }
      return;
    }

    const a = this.animState;
    a.t += dt * a.speed;

    // PHASE 1 (0.0 -> 0.55s): Bowler Run-up & Action
    if (a.t < 0.55) {
      const p = a.t / 0.55;
      if (this.bowler) {
        this.bowler.position.z = 16.5 - p * 7.2;
        const stride = Math.sin(p * Math.PI * 6) * 0.7;
        this.bowler.userData.leftLeg.rotation.x = stride;
        this.bowler.userData.rightLeg.rotation.x = -stride;
        this.bowler.userData.rightArm.rotation.x = -p * Math.PI * 2.2;
      }
      if (this.ball) {
        this.ball.position.set(-0.2, 1.65 + Math.sin(p * Math.PI) * 0.5, 16.2 - p * 7.2);
      }
      if (this.striker && this.striker.userData.batPivot) {
        this.striker.userData.batPivot.rotation.x = 0.35 + p * 0.75;
      }
    }
    // PHASE 2 (0.55 -> 1.05s): Ball Delivery & Bounce
    else if (a.t < 1.05) {
      const p = (a.t - 0.55) / 0.50;
      if (this.bowler) {
        this.bowler.userData.leftLeg.rotation.x = 0;
        this.bowler.userData.rightLeg.rotation.x = 0;
        this.bowler.userData.rightArm.rotation.x = 0.4;
      }
      const bz = 9.2 - p * 17.8;
      let by = 1.9;
      if (p < 0.72) {
        by = 1.95 * (1 - p / 0.72) + 0.16;
      } else {
        by = 0.16 + Math.sin(((p - 0.72) / 0.28) * Math.PI * 0.65) * 0.95;
      }
      if (this.ball) {
        this.ball.position.set(-0.12 + p * 0.12, by, bz);
      }
    }
    // PHASE 3 (1.05 -> 2.30s): Shot, 1–2 Fielders Chase Ball, Pickup & Throw Back
    else if (a.t < 2.30) {
      const p = (a.t - 1.05) / 1.25;
      const out = a.outcome;

      if (!a.bannerShown) {
        a.bannerShown = true;
        if (out.type === "six") this.showBanner("SIX! 💥 HUGE HIT", "#eab308");
        else if (out.type === "four") this.showBanner("FOUR! 🔥 BOUNDARY", "#22c55e");
        else if (out.type === "wicket") this.showBanner("BOWLED! ☝️ TIMBER!", "#ef4444");
        else if (out.type === "catch") this.showBanner("CAUGHT OUT! ☝️", "#ef4444");
        else if (out.runs > 0) this.showBanner(`${out.runs} RUN${out.runs > 1 ? 'S' : ''}! 🏃`, "#38bdf8");
        else this.showBanner("DOT BALL ⚾", "#94a3b8");
      }

      if (this.striker && this.striker.userData.batPivot) {
        const swingForce = (out.type === "six" || out.type === "four") ? -1.6 : -0.9;
        this.striker.userData.batPivot.rotation.x = 1.1 + Math.min(p * 4, 1) * (swingForce - 1.1);
      }

      if (out.type === "wicket") {
        this.batStumps.forEach((st, i) => {
          st.position.z = -9.8 - p * (2.5 + i * 0.9);
          st.position.y = Math.max(0.15, 0.46 + Math.sin(p * Math.PI) * 1.1);
          st.rotation.x = -p * 3.2;
          st.rotation.z = (i - 1) * p * 2.2;
        });
        this.batBails.forEach((b) => {
          b.position.z = -9.8 - p * 4.5;
          b.position.y = Math.max(0.05, 0.94 + Math.sin(p * Math.PI) * 2.2 - p * 0.8);
          b.rotation.x = p * 8;
        });
        if (this.ball) this.ball.position.set(0, 0.4, -9.8 - p * 3.5);
        if (this.umpire) this.umpire.userData.rightArm.rotation.z = -2.8;
      } else {
        // Ball travel (0 -> 0.72) + Fielder throw-back on runs/dot (0.72 -> 1.0)
        const isFieldedThrow = (out.type === "run" && p > 0.72);
        let bx, by, bz;
        if (!isFieldedThrow) {
          const bp = out.type === "run" ? Math.min(p / 0.72, 1) : p;
          bx = bp * a.targetX;
          bz = -8.5 + bp * (a.targetZ + 8.5);
          by = 0.85 * (1 - bp) + Math.sin(bp * Math.PI) * a.maxH + 0.16;
        } else {
          // Throw back from primary fielder to wicketkeeper stumps (0, 1.0, -9.8)
          const tp = (p - 0.72) / 0.28;
          bx = a.targetX * (1 - tp);
          bz = a.targetZ * (1 - tp) + (-9.8) * tp;
          by = 1.2 + Math.sin(tp * Math.PI) * 2.5;
        }
        if (this.ball) {
          this.ball.position.set(bx, Math.max(0.15, by), bz);
          if (this.camMode === "broadcast" && (out.type === "six" || out.type === "four")) {
            this.camera.lookAt(bx * 0.55, Math.max(1.2, by * 0.45), bz * 0.55);
          }
        }

        // Animate 1 or 2 Chasing Fielders running after the ball!
        const chaseProg = Math.min(p / 0.72, 1);
        a.chasers.forEach((ch, idx) => {
          const f = ch.fielder;
          const cx = ch.startX + (ch.goalX - ch.startX) * chaseProg;
          const cz = ch.startZ + (ch.goalZ - ch.startZ) * chaseProg;
          f.position.set(cx, 0, cz);
          if (chaseProg < 1) {
            f.lookAt(ch.goalX, 0, ch.goalZ);
            const stride = Math.sin(p * Math.PI * 14 + idx) * 0.75;
            f.userData.leftLeg.rotation.x = stride;
            f.userData.rightLeg.rotation.x = -stride;
            f.userData.leftArm.rotation.x = -stride * 0.8;
            f.userData.rightArm.rotation.x = stride * 0.8;
          } else {
            // Reached ball -> look at stumps & throw!
            f.lookAt(0, 0, -9.8);
            f.userData.leftLeg.rotation.x = 0;
            f.userData.rightLeg.rotation.x = 0;
            f.userData.rightArm.rotation.x = idx === 0 ? -1.8 : 0;
          }
        });

        // Batsmen run between wickets on 1, 2, 3 runs
        if (out.runs >= 1 && out.runs <= 3 && this.striker && this.nonStriker) {
          const runProg = Math.min(p * 1.35, 1);
          this.striker.position.z = -8.4 + runProg * 16.4;
          this.nonStriker.position.z = 8.4 - runProg * 16.4;
          const stride = Math.sin(p * Math.PI * 10) * 0.65;
          this.striker.userData.leftLeg.rotation.x = stride;
          this.striker.userData.rightLeg.rotation.x = -stride;
        }
        if (out.type === "catch" && this.umpire && p > 0.72) {
          this.umpire.userData.rightArm.rotation.z = -2.8;
        }
      }
    }
    // PHASE 4: Reset for next delivery
    else {
      this.isPlayingAnim = false;
      this.animState = null;
      if (this.striker) {
        this.striker.position.set(-0.35, 0, -8.4);
        this.striker.userData.leftLeg.rotation.x = 0;
        this.striker.userData.rightLeg.rotation.x = 0;
        if (this.striker.userData.batPivot) this.striker.userData.batPivot.rotation.x = 0.35;
      }
      if (this.nonStriker) this.nonStriker.position.set(1.25, 0, 8.4);
      if (this.bowler) this.bowler.position.set(-0.55, 0, 15.5);
      this.resetFielders();
      this.applyCameraPreset();
    }
  }
};
