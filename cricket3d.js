// ABRISTAN Cricket HQ — Real Cricket 3D Live Broadcast Animation Engine (Three.js v3.0)
// Renders 3D Stadium, Floodlights, Pitch, Stumps/Bails, Animated Batsmen, Bowler Run-up, Fielders, Umpire & Ball Physics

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
  ballTrail: [],
  batStumps: [],
  batBails: [],
  bannerEl: null,

  // Team color lookup
  getTeamColor(code, isTest) {
    if (isTest) return { shirt: 0xf8fafc, pants: 0xf1f5f9, helmet: 0x1e3a8a, accent: 0x1d4ed8 };
    const map = {
      ABR: { shirt: 0x1d4ed8, pants: 0x1e3a8a, helmet: 0x1e3a8a, accent: 0xeab308 },
      IND: { shirt: 0x0284c7, pants: 0x0369a1, helmet: 0x0c4a6e, accent: 0xf97316 },
      AUS: { shirt: 0xeab308, pants: 0x15803d, helmet: 0x14532d, accent: 0x15803d },
      ENG: { shirt: 0x1e40af, pants: 0x1e3a8a, helmet: 0x172554, accent: 0xef4444 },
      PAK: { shirt: 0x15803d, pants: 0x14532d, helmet: 0x052e16, accent: 0x84cc16 },
      SA:  { shirt: 0x166534, pants: 0x14532d, helmet: 0x14532d, accent: 0xfacc15 },
      NZ:  { shirt: 0x111827, pants: 0x030712, helmet: 0x030712, accent: 0x38bdf8 },
      SL:  { shirt: 0x1d4ed8, pants: 0x1e3a8a, helmet: 0x1e3a8a, accent: 0xfacc15 },
      WI:  { shirt: 0x7f1d1d, pants: 0x450a0a, helmet: 0x450a0a, accent: 0xfacc15 },
      AFG: { shirt: 0x2563eb, pants: 0x1d4ed8, helmet: 0x1e3a8a, accent: 0xef4444 },
      BAN: { shirt: 0x15803d, pants: 0x14532d, helmet: 0x14532d, accent: 0xdc2626 }
    };
    return map[code] || { shirt: 0x334155, pants: 0x1e293b, helmet: 0x0f172a, accent: 0xf59e0b };
  },

  // Build articulated 3D cricket player (head, helmet, torso, arms, legs, optional bat & pads)
  createPlayerMesh(colors, options = {}) {
    const group = new THREE.Group();
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xd9a066 });
    const shirtMat = new THREE.MeshLambertMaterial({ color: colors.shirt });
    const pantsMat = new THREE.MeshLambertMaterial({ color: colors.pants });
    const padMat = new THREE.MeshLambertMaterial({ color: options.isTest ? 0xffffff : colors.shirt });
    const shoeMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });

    // Legs (with pivots for running animation)
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.16, 0.85, 0);
    const llMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.24), options.hasPads ? padMat : pantsMat);
    llMesh.position.y = -0.42;
    leftLeg.add(llMesh);
    const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.12, 0.34), shoeMat);
    lShoe.position.set(0, -0.82, 0.05);
    leftLeg.add(lShoe);
    group.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.16, 0.85, 0);
    const rlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.24), options.hasPads ? padMat : pantsMat);
    rlMesh.position.y = -0.42;
    rightLeg.add(rlMesh);
    const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.12, 0.34), shoeMat);
    rShoe.position.set(0, -0.82, 0.05);
    rightLeg.add(rShoe);
    group.add(rightLeg);

    // Torso (Jersey)
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.32), shirtMat);
    torso.position.y = 1.24;
    group.add(torso);

    // Accent stripe on jersey
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.33), new THREE.MeshLambertMaterial({ color: colors.accent }));
    stripe.position.y = 1.42;
    group.add(stripe);

    // Head + Helmet or Cap
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), skinMat);
    head.position.y = 1.78;
    group.add(head);

    if (options.hasHelmet) {
      const helmetMat = new THREE.MeshLambertMaterial({ color: colors.helmet });
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.215, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), helmetMat);
      helmet.position.y = 1.81;
      group.add(helmet);
      // Grille visor
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.16), new THREE.MeshLambertMaterial({ color: 0x94a3b8 }));
      visor.position.set(0, 1.72, 0.16);
      group.add(visor);
    }

    // Arms (pivots at shoulders)
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.36, 1.52, 0);
    const laMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.16), shirtMat);
    laMesh.position.y = -0.28;
    leftArm.add(laMesh);
    group.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.36, 1.52, 0);
    const raMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.16), shirtMat);
    raMesh.position.y = -0.28;
    rightArm.add(raMesh);
    group.add(rightArm);

    // Optional 3D Cricket Bat attached to a swing pivot
    let batPivot = null;
    if (options.hasBat) {
      batPivot = new THREE.Group();
      batPivot.position.set(0.18, 1.05, 0.25);

      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 8), new THREE.MeshLambertMaterial({ color: colors.accent }));
      handle.position.y = -0.15;
      batPivot.add(handle);

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.72, 0.06), new THREE.MeshLambertMaterial({ color: 0xe6c280 }));
      blade.position.y = -0.64;
      batPivot.add(blade);

      // Sticker on bat
      const sticker = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.28, 0.065), new THREE.MeshLambertMaterial({ color: colors.shirt }));
      sticker.position.y = -0.52;
      batPivot.add(sticker);

      batPivot.rotation.x = 0.35;
      batPivot.rotation.z = -0.18;
      group.add(batPivot);
    }

    group.userData = { leftLeg, rightLeg, leftArm, rightArm, batPivot };
    return group;
  },

  // Mount or re-attach the 3D renderer into #ground-3d-wrap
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

      // Lighting (Day-Night Stadium Floodlights)
      const amb = new THREE.AmbientLight(0xffffff, 0.78);
      this.scene.add(amb);
      const sun = new THREE.DirectionalLight(0xfffbeb, 0.95);
      sun.position.set(22, 38, 25);
      this.scene.add(sun);
      const rim = new THREE.DirectionalLight(0x93c5fd, 0.35);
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

    // Floating event banner ("SIX! 💥", "FOUR! 🔥", "OUT! ☝️")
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
    // 1. Lush Green Outfield (striped rings)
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

    // 30-yard circle line
    const ring30 = new THREE.Mesh(
      new THREE.RingGeometry(27.6, 28.0, 48),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    ring30.rotation.x = -Math.PI / 2;
    ring30.position.y = 0.03;
    this.scene.add(ring30);

    // Boundary rope
    const boundaryRope = new THREE.Mesh(
      new THREE.TorusGeometry(55, 0.25, 8, 64),
      new THREE.MeshLambertMaterial({ color: 0xf8fafc })
    );
    boundaryRope.rotation.x = Math.PI / 2;
    boundaryRope.position.y = 0.15;
    this.scene.add(boundaryRope);

    // Stadium Stands (circular bowl)
    const standWall = new THREE.Mesh(
      new THREE.CylinderGeometry(64, 59, 10, 40, 1, true),
      new THREE.MeshLambertMaterial({ color: 0x1e293b, side: THREE.DoubleSide })
    );
    standWall.position.y = 5;
    this.scene.add(standWall);

    // Advertising boundary boards (Abristan Royal Blue & Gold)
    const adBoard = new THREE.Mesh(
      new THREE.CylinderGeometry(58.8, 58.8, 1.3, 40, 1, true),
      new THREE.MeshLambertMaterial({ color: 0x1d4ed8, side: THREE.DoubleSide })
    );
    adBoard.position.y = 0.65;
    this.scene.add(adBoard);

    // 4 Stadium Floodlight Towers
    const towerCoords = [[46, 46], [-46, 46], [46, -46], [-46, -46]];
    towerCoords.forEach(([tx, tz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.75, 28, 8), new THREE.MeshLambertMaterial({ color: 0x475569 }));
      pole.position.set(tx, 14, tz);
      this.scene.add(pole);

      const head = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.8, 1.2), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
      head.position.set(tx, 28, tz);
      head.lookAt(0, 0, 0);
      this.scene.add(head);
    });

    // 2. 22-Yard Cricket Pitch (Z from -10 to +10)
    const pitch = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.06, 22),
      new THREE.MeshLambertMaterial({ color: 0xd6b785 })
    );
    pitch.position.y = 0.02;
    this.scene.add(pitch);

    // Popping Creases (white lines)
    const creaseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [-8.6, 8.6].forEach(z => {
      const crease = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.02, 0.12), creaseMat);
      crease.position.set(0, 0.06, z);
      this.scene.add(crease);
    });

    // 3. Stumps & Bails at Batsman End (z = -9.8) & Bowler End (z = +9.8)
    const woodMat = new THREE.MeshLambertMaterial({ color: 0xfef08a });
    const bailMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b });

    this.batStumps = [];
    this.batBails = [];
    [-0.18, 0, 0.18].forEach(x => {
      // Batsman end stumps (animated when bowled!)
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 8), woodMat);
      st.position.set(x, 0.46, -9.8);
      st.userData.home = { x, y: 0.46, z: -9.8 };
      this.scene.add(st);
      this.batStumps.push(st);

      // Bowler end stumps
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

    // 4. Cricket Ball (3D Sphere + Glowing Trail)
    this.ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 12, 12),
      new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x333333 })
    );
    this.ball.position.set(0.5, 1.7, 10);
    this.scene.add(this.ball);
  },

  // Recreate / update players with current teams' jersey colors & field spread
  syncMatchActors(match) {
    if (!this.scene || !match || !match.innings || !match.innings[match.currInn]) return;
    const inn = match.innings[match.currInn];
    const isTest = match.format === "Test";
    const batColors = this.getTeamColor(inn.batTeam, isTest);
    const bowlColors = this.getTeamColor(inn.bowlTeam, isTest);

    // Ball color: Red for Test, White for ODI/T20/T10
    if (this.ball) {
      this.ball.material.color.setHex(isTest ? 0xdc2626 : 0xffffff);
    }

    // Remove old actors
    [this.striker, this.nonStriker, this.bowler, this.keeper, this.umpire, ...this.fielders].forEach(obj => {
      if (obj) this.scene.remove(obj);
    });
    this.fielders = [];

    // Striker Batsman (at z = -8.4 facing bowler at +Z)
    this.striker = this.createPlayerMesh(batColors, { hasHelmet: true, hasPads: true, hasBat: true, isTest });
    this.striker.position.set(-0.35, 0, -8.4);
    this.striker.rotation.y = Math.PI * 0.12;
    this.scene.add(this.striker);

    // Non-Striker Batsman (at bowler end)
    this.nonStriker = this.createPlayerMesh(batColors, { hasHelmet: true, hasPads: true, hasBat: true, isTest });
    this.nonStriker.position.set(1.25, 0, 8.4);
    this.nonStriker.rotation.y = Math.PI;
    this.scene.add(this.nonStriker);

    // Active Bowler (starts at top of run-up z = +16.5)
    this.bowler = this.createPlayerMesh(bowlColors, { hasHelmet: false, hasPads: false, isTest });
    this.bowler.position.set(-0.55, 0, 15.5);
    this.bowler.rotation.y = Math.PI;
    this.scene.add(this.bowler);

    // Wicketkeeper (behind batsman stumps at z = -12.6)
    this.keeper = this.createPlayerMesh(bowlColors, { hasHelmet: true, hasPads: true, isTest });
    this.keeper.position.set(0.1, 0, -12.8);
    this.scene.add(this.keeper);

    // Umpire (behind bowler stumps)
    this.umpire = this.createPlayerMesh({ shirt: 0xf8fafc, pants: 0x0f172a, helmet: 0xf8fafc, accent: 0xef4444 }, { hasHelmet: false });
    this.umpire.position.set(0, 0, 11.4);
    this.umpire.rotation.y = Math.PI;
    this.scene.add(this.umpire);

    // 9 Fielders positioned dynamically using fieldSpread (1=Attacking, 5=Defensive)
    const spread = (match.fieldSpread || 3);
    const radius = 16 + spread * 6.5;
    const angles = [0.35, 0.95, 1.65, 2.3, 2.95, -0.45, -1.15, -1.85, -2.55];
    angles.forEach(ang => {
      const f = this.createPlayerMesh(bowlColors, { isTest });
      const fx = Math.sin(ang) * radius;
      const fz = Math.cos(ang) * radius - 4;
      f.position.set(fx, 0, fz);
      f.lookAt(0, 0, -8.5);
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

  setCameraMode(mode) {
    this.camMode = mode;
    this.applyCameraPreset();
  },

  applyCameraPreset() {
    if (!this.camera) return;
    if (this.camMode === "broadcast") {
      // Classic Real Cricket / TV Broadcast behind-bowler view
      this.camera.position.set(0, 7.2, 22.5);
      this.camera.lookAt(0, 1.2, -8.5);
    } else if (this.camMode === "batsman") {
      // Behind striker helmet view
      this.camera.position.set(-0.2, 3.2, -14.8);
      this.camera.lookAt(0, 1.3, 8.5);
    } else {
      // Aerial 3D Stadium view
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

  // Trigger a Real Cricket ball delivery & shot animation!
  playBallAnimation(outcome, fastMode = false) {
    if (!this.initialized || !this.ball) return;
    this.resetStumps();
    if (this.umpire) this.umpire.userData.rightArm.rotation.z = 0;

    const angle = outcome.angle || (Math.random() * Math.PI * 1.4 - Math.PI * 0.7);
    let dist = 12;
    let maxH = 1.6;
    if (outcome.type === "six") { dist = 62; maxH = 17.5; }
    else if (outcome.type === "four") { dist = 54; maxH = 2.4; }
    else if (outcome.type === "catch") { dist = 24; maxH = 9.5; }
    else if (outcome.runs >= 1) { dist = 22 + outcome.runs * 7; maxH = 2.2; }
    else { dist = 4; maxH = 0.6; }

    this.animState = {
      t: 0,
      speed: fastMode ? 2.6 : 1.0,
      outcome,
      targetX: Math.sin(angle) * dist,
      targetZ: -8.5 + Math.cos(angle) * dist,
      maxH,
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
      // Subtle idle breathing for striker
      if (this.striker) {
        this.striker.position.y = Math.sin(Date.now() * 0.004) * 0.03;
      }
      return;
    }

    const a = this.animState;
    a.t += dt * a.speed;

    // PHASE 1 (0.0 -> 0.55s): Bowler runs in & rotates bowling arm
    if (a.t < 0.55) {
      const p = a.t / 0.55;
      if (this.bowler) {
        this.bowler.position.z = 16.5 - p * 7.2; // Runs to bowling crease (z = 9.3)
        const stride = Math.sin(p * Math.PI * 6) * 0.7;
        this.bowler.userData.leftLeg.rotation.x = stride;
        this.bowler.userData.rightLeg.rotation.x = -stride;
        this.bowler.userData.rightArm.rotation.x = -p * Math.PI * 2.2; // Bowling arm windmill
      }
      if (this.ball) {
        this.ball.position.set(-0.2, 1.65 + Math.sin(p * Math.PI) * 0.5, 16.2 - p * 7.2);
      }
      if (this.striker && this.striker.userData.batPivot) {
        // Batsman backlift
        this.striker.userData.batPivot.rotation.x = 0.35 + p * 0.75;
      }
    }
    // PHASE 2 (0.55 -> 1.05s): Ball travels down pitch & bounces toward striker
    else if (a.t < 1.05) {
      const p = (a.t - 0.55) / 0.50;
      if (this.bowler) {
        this.bowler.userData.leftLeg.rotation.x = 0;
        this.bowler.userData.rightLeg.rotation.x = 0;
        this.bowler.userData.rightArm.rotation.x = 0.4;
      }
      // Pitch bounce at p = 0.72 (good length)
      const bz = 9.2 - p * 17.8; // reaches z = -8.6
      let by = 1.9;
      if (p < 0.72) {
        const q = p / 0.72;
        by = 1.95 * (1 - q) + 0.16;
      } else {
        const q = (p - 0.72) / 0.28;
        by = 0.16 + Math.sin(q * Math.PI * 0.65) * 0.95;
      }
      if (this.ball) {
        this.ball.position.set(-0.12 + p * 0.12, by, bz);
      }
    }
    // PHASE 3 (1.05 -> 2.15s): Shot contact / Stumps shatter / Ball flight & Camera Follow
    else if (a.t < 2.15) {
      const p = (a.t - 1.05) / 1.10;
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

      // Batsman shot follow-through
      if (this.striker && this.striker.userData.batPivot) {
        const swingForce = (out.type === "six" || out.type === "four") ? -1.6 : -0.9;
        this.striker.userData.batPivot.rotation.x = 1.1 + Math.min(p * 4, 1) * (swingForce - 1.1);
      }

      if (out.type === "wicket") {
        // Stumps & bails fly backward!
        this.batStumps.forEach((st, i) => {
          st.position.z = -9.8 - p * (2.5 + i * 0.9);
          st.position.y = Math.max(0.15, 0.46 + Math.sin(p * Math.PI) * 1.1);
          st.rotation.x = -p * 3.2;
          st.rotation.z = (i - 1) * p * 2.2;
        });
        this.batBails.forEach((b, i) => {
          b.position.z = -9.8 - p * 4.5;
          b.position.y = Math.max(0.05, 0.94 + Math.sin(p * Math.PI) * 2.2 - p * 0.8);
          b.rotation.x = p * 8;
        });
        if (this.ball) this.ball.position.set(0, 0.4, -9.8 - p * 3.5);
        if (this.umpire) this.umpire.userData.rightArm.rotation.z = -2.8; // Finger raised!
      } else {
        // Ball flies to outfield
        const bx = p * a.targetX;
        const bz = -8.5 + p * (a.targetZ + 8.5);
        const by = 0.85 * (1 - p) + Math.sin(p * Math.PI) * a.maxH + 0.16;
        if (this.ball) {
          this.ball.position.set(bx, Math.max(0.15, by), bz);
          // Dynamic Broadcast Camera Follow on Big Hits (4s & 6s)
          if (this.camMode === "broadcast" && (out.type === "six" || out.type === "four")) {
            this.camera.lookAt(bx * 0.55, Math.max(1.2, by * 0.45), bz * 0.55);
          }
        }
        // Batsmen run between wickets on 1, 2, 3 runs
        if (out.runs >= 1 && out.runs <= 3 && this.striker && this.nonStriker) {
          const runProg = Math.min(p * 1.4, 1);
          this.striker.position.z = -8.4 + runProg * 16.4;
          this.nonStriker.position.z = 8.4 - runProg * 16.4;
          const stride = Math.sin(p * Math.PI * 10) * 0.65;
          this.striker.userData.leftLeg.rotation.x = stride;
          this.striker.userData.rightLeg.rotation.x = -stride;
        }
        if (out.type === "catch" && this.umpire && p > 0.7) {
          this.umpire.userData.rightArm.rotation.z = -2.8;
        }
      }
    }
    // PHASE 4: Reset positions for next delivery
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
      this.applyCameraPreset();
    }
  }
};
