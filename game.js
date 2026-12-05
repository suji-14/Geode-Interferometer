(() => {
  "use strict";

  const WIDTH = 960;
  const HEIGHT = 540;
  const TOTAL_LEVELS = 5;
  const MAX_ATTEMPTS = 3;
  const LEVEL_SCORE = 100;
  const ATTEMPT_BONUS = 50;
  const SPEED_BONUS_WINDOW = 20;
  const SPEED_BONUS_PER_SECOND = 5;
  const canvas = document.querySelector("#game-canvas");
  const ctx = canvas.getContext("2d");
  const startOverlay = document.querySelector("#start-overlay");
  const completeOverlay = document.querySelector("#complete-overlay");
  const pauseOverlay = document.querySelector("#pause-overlay");
  const failureOverlay = document.querySelector("#failure-overlay");
  const startButton = document.querySelector("#start-button");
  const playAgainButton = document.querySelector("#play-again-button");
  const resumeButton = document.querySelector("#resume-button");
  const retryButton = document.querySelector("#retry-button");
  const pauseButton = document.querySelector("#pause-button");
  const soundButton = document.querySelector("#sound-toggle");
  const resetButton = document.querySelector("#reset-button");
  const guideButton = document.querySelector("#guide-button");
  const guideDialog = document.querySelector("#guide-dialog");
  const toastElement = document.querySelector("#game-toast");
  const objectiveElement = document.querySelector("#objective-text");
  const chapterNumberElement = document.querySelector("#chapter-number");
  const chapterTitleElement = document.querySelector("#chapter-title");
  const levelElement = document.querySelector("#level-number");
  const rippleCountElement = document.querySelector("#ripple-count");
  const attemptsElement = document.querySelector("#attempt-count");
  const scoreElement = document.querySelector("#score-value");
  const shardCountElement = document.querySelector("#shard-count");
  const finalScoreElement = document.querySelector("#final-score");
  const finalShardsElement = document.querySelector("#final-shards");
  const finalRankElement = document.querySelector("#final-rank");
  const failureMessage = document.querySelector("#failure-message");
  const timerElement = document.querySelector("#elapsed-time");
  const progressBar = document.querySelector(".resonance-track");
  const progressFill = document.querySelector("#resonance-fill");
  const runStatus = document.querySelector("#run-status-text");
  const runStatusWrap = document.querySelector(".run-status");
  const signalStatus = document.querySelector("#signal-status");
  const signalBars = document.querySelector(".signal-bars");
  const interferenceReadout = document.querySelector(".interference-readout");
  const interferenceStatus = document.querySelector("#interference-status");
  const outputFill = document.querySelector("#output-fill");
  const outputTrack = document.querySelector(".output-track");
  const outputValue = document.querySelector("#output-value");
  const splitterButtons = document.querySelectorAll("[data-rotate], [data-phase], [data-barrier]");
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const barrierColors = [
    { name: "CYAN", color: "#77efe3" },
    { name: "VIOLET", color: "#ba91ff" },
    { name: "AMBER", color: "#ffc46b" },
  ];
  const levels = [
    {
      title: "CRYSTAL AWAKENING",
      clearMessage: "CRYSTAL AWAKENED",
      targetAngles: [0, 0],
      targetColors: [0, 1],
      objective: "Match upper CYAN and lower VIOLET, then set the lower phase to Φ 0°.",
    },
    {
      title: "PRISM ALIGNMENT",
      clearMessage: "PRISM ALIGNED",
      targetAngles: [15, -15],
      targetColors: [2, 0],
      objective: "AMBER/CYAN filters · +15°/−15° splitters · lower phase Φ 0°.",
    },
    {
      title: "RESONANCE LABYRINTH",
      clearMessage: "LABYRINTH RESOLVED",
      targetAngles: [-15, 15],
      targetColors: [1, 2],
      objective: "Guide VIOLET/AMBER waves through the maze; set angles −15°/+15° and lower phase Φ 0°.",
      routes: [
        {
          splitterIndex: 4,
          barrierIndex: 7,
          points: [[70, 270], [170, 270], [244, 198], [330, 198], [420, 198], [482, 198], [520, 158], [580, 158], [620, 198], [666, 198], [700, 238], [750, 238], [786, 198], [824, 270], [890, 270]],
        },
        {
          splitterIndex: 4,
          barrierIndex: 5,
          points: [[70, 270], [170, 270], [244, 342], [330, 342], [540, 342], [590, 342], [626, 384], [690, 384], [726, 342], [770, 342], [802, 306], [824, 270], [890, 270]],
        },
      ],
    },
    {
      title: "ECHOING CAVERNS",
      clearMessage: "ECHO CHANNELS ALIGNED",
      targetAngles: [15, 15],
      targetColors: [0, 2],
      objective: "CYAN/AMBER filters · both splitters +15° · lower phase Φ 0°.",
      routes: [
        {
          splitterIndex: 4,
          barrierIndex: 6,
          points: [[70, 270], [170, 270], [244, 198], [330, 198], [420, 198], [478, 198], [516, 232], [576, 232], [614, 198], [674, 198], [714, 164], [772, 164], [824, 270], [890, 270]],
        },
        {
          splitterIndex: 4,
          barrierIndex: 6,
          points: [[70, 270], [170, 270], [244, 342], [330, 342], [540, 342], [594, 342], [634, 310], [694, 310], [734, 350], [784, 350], [824, 270], [890, 270]],
        },
      ],
    },
    {
      title: "THE GEODE CORE",
      clearMessage: "GEODE CORE STABILIZED",
      targetAngles: [-15, -15],
      targetColors: [2, 1],
      objective: "Guide AMBER/VIOLET waves to the core; both splitters −15°, lower phase Φ 0°.",
      routes: [
        {
          splitterIndex: 4,
          barrierIndex: 7,
          points: [[70, 270], [170, 270], [244, 198], [330, 198], [420, 198], [482, 198], [520, 220], [570, 220], [610, 185], [660, 185], [700, 222], [750, 222], [790, 270], [840, 270], [890, 270]],
        },
        {
          splitterIndex: 4,
          barrierIndex: 6,
          points: [[70, 270], [170, 270], [244, 342], [330, 342], [540, 342], [590, 342], [630, 312], [680, 312], [720, 350], [770, 350], [810, 310], [840, 270], [890, 270]],
        },
      ],
    },
  ];
  const armPathCache = [];

  const palette = {
    cyan: "#85f2e6",
    violet: "#b69aff",
    lavender: "#8d7be0",
    blue: "#68b9e8",
  };
  const shards = [
    { x: 165, y: 164, phase: 0.3 },
    { x: 328, y: 339, phase: 1.8 },
    { x: 438, y: 119, phase: 2.5 },
    { x: 599, y: 377, phase: 3.4 },
    { x: 731, y: 176, phase: 4.6 },
    { x: 816, y: 337, phase: 5.3 },
    { x: 250, y: 423, phase: 0.9 },
    { x: 688, y: 274, phase: 2.9 },
  ];
  const splitters = {
    upper: { x: 420, y: 198, homeX: 420, homeY: 198, angle: 0, targetAngle: 0, phase: 0, targetPhase: 0, lastCollision: -10 },
    lower: { x: 540, y: 342, homeX: 540, homeY: 342, angle: 0, targetAngle: 0, phase: Math.PI, targetPhase: 0, lastCollision: -10 },
  };
  const barriers = {
    upper: { colorIndex: 2, targetColor: 0, lastCollision: -10 },
    lower: { colorIndex: 0, targetColor: 1, lastCollision: -10 },
  };
  const arms = [
    {
      id: "upper",
      splitter: "upper",
      splitterIndex: 4,
      barrierIndex: 6,
      hue: "#8cefe9",
      points: [[70, 270], [170, 270], [244, 198], [330, 198], [420, 198], [520, 198], [650, 198], [758, 198], [824, 270], [890, 270]],
    },
    {
      id: "lower",
      splitter: "lower",
      splitterIndex: 4,
      barrierIndex: 5,
      hue: "#c5a1ff",
      points: [[70, 270], [170, 270], [244, 342], [330, 342], [540, 342], [640, 342], [752, 342], [824, 270], [890, 270]],
    },
  ];

  let state = "ready";
  let currentLevel = 0;
  let cancelledRipples = 0;
  let attemptsRemaining = MAX_ATTEMPTS;
  let score = 0;
  let geodeShards = 0;
  let elapsed = 0;
  let levelStartedAt = 0;
  let geodeAwakened = false;
  let coreResonating = false;
  let simulationTime = 0;
  let lastFrame = 0;
  let draggingSplitter = null;
  let dragStartDistance = 0;
  let selectedSplitter = "upper";
  let lockedFor = 0;
  let levelTransitionAt = 0;
  let lastOutputPercent = -1;
  let lastInterferenceState = "";
  let toastTimeout = 0;
  let audioContext = null;
  let soundEnabled = true;
  let resizeObserver;
  let particles = [];
  let visualEffects = [];

  function makeParticles() {
    let seed = 814;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    particles = Array.from({ length: 112 }, () => ({
      x: 28 + random() * (WIDTH - 56),
      y: 20 + random() * (HEIGHT - 40),
      size: .45 + random() * 1.55,
      phase: random() * Math.PI * 2,
      speed: .18 + random() * .62,
      drift: .5 + random() * 2.2,
      cool: random() > .58,
    }));
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
    draw(performance.now() / 1000);
  }

  function roundedPath(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
  }

  function drawBackground(time) {
    const backdrop = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    backdrop.addColorStop(0, "#111326");
    backdrop.addColorStop(.48, "#101126");
    backdrop.addColorStop(1, "#0b1321");
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const glow = ctx.createRadialGradient(480, 263, 20, 480, 263, 480);
    glow.addColorStop(0, "rgba(101, 88, 177, .2)");
    glow.addColorStop(.42, "rgba(48, 69, 129, .13)");
    glow.addColorStop(1, "rgba(8, 10, 23, .03)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    drawCaveRim();
    drawEnergyChannels(time);
    drawCrystalCluster(39, 352, 1, 1.18, false, time);
    drawCrystalCluster(927, 318, -1, 1.08, true, time);
    drawCrystalCluster(153, 505, 1, .52, true, time);
    drawCrystalCluster(799, 36, -1, .5, false, time);
    drawCrystalCluster(86, 122, 1, .44, true, time);
    drawCrystalCluster(883, 449, -1, .4, false, time);
    drawCrystalCluster(355, 526, 1, .28, false, time);
    drawCrystalCluster(648, 18, -1, .3, true, time);
    drawParticles(time);
    drawCaveHaze(time);
  }

  function drawCaveRim() {
    const top = [[0, 0], [92, 0], [130, 23], [174, 13], [218, 34], [264, 21], [302, 45], [339, 30], [382, 48], [420, 34], [459, 53], [500, 35], [543, 47], [590, 21], [636, 37], [680, 17], [724, 34], [768, 14], [812, 32], [858, 17], [907, 30], [960, 8], [960, 0]];
    const bottom = [[0, 540], [0, 505], [45, 490], [80, 506], [124, 480], [171, 497], [211, 476], [260, 492], [304, 469], [353, 486], [401, 469], [448, 488], [499, 465], [543, 486], [588, 467], [637, 493], [687, 471], [731, 494], [776, 475], [824, 501], [871, 480], [916, 497], [960, 480], [960, 540]];
    ctx.save();
    const fillRim = (points, gradient) => {
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();
    };
    const topGradient = ctx.createLinearGradient(0, 0, 0, 110);
    topGradient.addColorStop(0, "rgba(37, 35, 72, .8)");
    topGradient.addColorStop(1, "rgba(24, 26, 51, .1)");
    fillRim(top, topGradient);
    const bottomGradient = ctx.createLinearGradient(0, 440, 0, 540);
    bottomGradient.addColorStop(0, "rgba(23, 27, 52, .06)");
    bottomGradient.addColorStop(1, "rgba(38, 35, 73, .9)");
    fillRim(bottom, bottomGradient);
    const leftGradient = ctx.createLinearGradient(0, 0, 112, 0);
    leftGradient.addColorStop(0, "rgba(43, 39, 78, .87)");
    leftGradient.addColorStop(1, "rgba(27, 30, 60, .12)");
    const rightGradient = ctx.createLinearGradient(WIDTH, 0, WIDTH - 112, 0);
    rightGradient.addColorStop(0, "rgba(37, 45, 82, .82)");
    rightGradient.addColorStop(1, "rgba(25, 30, 61, .1)");
    fillRim([[0, 0], [76, 0], [67, 45], [91, 83], [62, 126], [82, 176], [54, 222], [79, 267], [56, 315], [83, 367], [54, 414], [72, 462], [48, 493], [0, 505]], leftGradient);
    fillRim([[960, 0], [887, 0], [900, 49], [873, 91], [906, 137], [880, 183], [911, 231], [882, 276], [910, 324], [878, 369], [903, 419], [874, 466], [914, 492], [960, 480]], rightGradient);

    ctx.strokeStyle = "rgba(171, 169, 241, .14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 67); ctx.lineTo(96, 91); ctx.lineTo(166, 70); ctx.lineTo(231, 103); ctx.lineTo(291, 80);
    ctx.moveTo(960, 83); ctx.lineTo(877, 106); ctx.lineTo(811, 77); ctx.lineTo(744, 105); ctx.lineTo(686, 82);
    ctx.moveTo(0, 465); ctx.lineTo(85, 446); ctx.lineTo(134, 467); ctx.lineTo(187, 450);
    ctx.moveTo(960, 454); ctx.lineTo(876, 434); ctx.lineTo(820, 465); ctx.lineTo(762, 446);
    ctx.moveTo(25, 145); ctx.lineTo(62, 160); ctx.lineTo(40, 196); ctx.lineTo(76, 212);
    ctx.moveTo(935, 135); ctx.lineTo(891, 156); ctx.lineTo(920, 194); ctx.lineTo(881, 217);
    ctx.moveTo(15, 326); ctx.lineTo(60, 311); ctx.lineTo(37, 286); ctx.lineTo(70, 271);
    ctx.moveTo(945, 330); ctx.lineTo(900, 310); ctx.lineTo(927, 282); ctx.lineTo(890, 266);
    ctx.stroke();

    ctx.fillStyle = "rgba(148, 129, 210, .08)";
    const facets = [
      [[0, 0], [76, 0], [67, 45], [24, 62]],
      [[0, 102], [62, 126], [54, 222], [0, 238]],
      [[960, 0], [887, 0], [900, 49], [940, 65]],
      [[960, 480], [914, 492], [874, 466], [882, 420]],
      [[0, 505], [48, 493], [83, 520], [0, 540]],
    ];
    facets.forEach((points) => {
      ctx.beginPath();
      points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }

  function drawCrystalCluster(x, y, direction, scale, cool, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(direction * scale, scale);
    const crystals = [
      { x: 0, h: 100, w: 19, color: cool ? "#5ac4d5" : "#a875df" },
      { x: 19, h: 67, w: 13, color: cool ? "#8298ec" : "#765cc5" },
      { x: -18, h: 58, w: 13, color: cool ? "#49b8bd" : "#d27dc9" },
      { x: 35, h: 42, w: 11, color: cool ? "#6484d0" : "#9872dc" },
      { x: -34, h: 35, w: 9, color: cool ? "#568bb9" : "#9859af" },
    ];
    crystals.forEach((crystal, index) => {
      const base = y < HEIGHT / 2 ? 0 : -crystal.h;
      const top = y < HEIGHT / 2 ? crystal.h : 0;
      const shimmer = .8 + Math.sin(time * .9 + index * 1.7 + x * .02) * .2;
      ctx.beginPath();
      ctx.moveTo(crystal.x - crystal.w / 2, base);
      ctx.lineTo(crystal.x - crystal.w * .38, top + crystal.h * .24);
      ctx.lineTo(crystal.x, top);
      ctx.lineTo(crystal.x + crystal.w * .38, top + crystal.h * .24);
      ctx.lineTo(crystal.x + crystal.w / 2, base);
      ctx.closePath();
      ctx.fillStyle = crystal.color;
      ctx.globalAlpha = .2 * shimmer;
      ctx.fill();
      ctx.strokeStyle = crystal.color;
      ctx.globalAlpha = .48 * shimmer;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(crystal.x, top);
      ctx.lineTo(crystal.x + crystal.w * .12, top + crystal.h * .74);
      ctx.lineTo(crystal.x + crystal.w * .48, base);
      ctx.closePath();
      ctx.fillStyle = "rgba(220, 247, 255, .16)";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(crystal.x - crystal.w * .22, top + crystal.h * .31);
      ctx.lineTo(crystal.x, top + crystal.h * .42);
      ctx.lineTo(crystal.x + crystal.w * .22, top + crystal.h * .31);
      ctx.strokeStyle = "rgba(231, 246, 255, .36)";
      ctx.stroke();
      if (index === 0) {
        ctx.shadowBlur = 20 + shimmer * 7;
        ctx.shadowColor = crystal.color;
        ctx.fillStyle = crystal.color;
        ctx.globalAlpha = .14 + shimmer * .08;
        ctx.fillRect(crystal.x - 1, top + crystal.h * .3, 2, crystal.h * .32);
        ctx.shadowBlur = 0;
      }
    });
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawParticles(time) {
    particles.forEach((particle) => {
      const alpha = .16 + (Math.sin(time * particle.speed + particle.phase) + 1) * .2;
      ctx.beginPath();
      const driftX = Math.sin(time * .17 + particle.phase) * particle.drift;
      const driftY = Math.cos(time * .13 + particle.phase) * particle.drift;
      ctx.arc(particle.x + driftX, particle.y + driftY, particle.size, 0, Math.PI * 2);
      ctx.fillStyle = particle.cool
        ? `rgba(157, 231, 247, ${alpha})`
        : `rgba(207, 183, 255, ${alpha})`;
      ctx.shadowColor = particle.cool ? "#70dff2" : "#b696ff";
      ctx.shadowBlur = particle.size > 1.3 ? 6 : 2;
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }

  function drawCaveHaze(time) {
    ctx.save();
    const haze = ctx.createRadialGradient(
      WIDTH / 2 + Math.sin(time * .12) * 34,
      HEIGHT / 2 + Math.cos(time * .16) * 22,
      24,
      WIDTH / 2,
      HEIGHT / 2,
      420,
    );
    haze.addColorStop(0, "rgba(126, 118, 206, .045)");
    haze.addColorStop(.65, "rgba(87, 130, 183, .022)");
    haze.addColorStop(1, "rgba(7, 9, 21, .22)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }

  function drawEnergyChannels(time) {
    const channels = [
      [[14, 131], [52, 120], [86, 135], [119, 111], [162, 97], [204, 108]],
      [[960, 118], [925, 105], [889, 123], [856, 101], [817, 117], [783, 103]],
      [[16, 405], [49, 420], [86, 400], [118, 421], [153, 408], [185, 425]],
      [[960, 391], [924, 407], [890, 388], [856, 415], [820, 396], [786, 416]],
      [[113, 518], [147, 492], [185, 501], [215, 478], [249, 487]],
      [[848, 519], [816, 491], [782, 501], [749, 478], [716, 489]],
    ];

    channels.forEach((points, index) => {
      ctx.save();
      ctx.beginPath();
      points.forEach(([x, y], pointIndex) => {
        if (pointIndex === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = index % 2 ? "rgba(117, 194, 238, .13)" : "rgba(153, 133, 245, .14)";
      ctx.lineWidth = 7;
      ctx.shadowColor = index % 2 ? "#68b9e8" : "#a58dff";
      ctx.shadowBlur = 11;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = index % 2 ? "rgba(133, 226, 243, .55)" : "rgba(201, 168, 255, .48)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([2, 17]);
      ctx.lineDashOffset = -time * (index % 2 ? 12 : 9);
      ctx.strokeStyle = index % 2 ? "rgba(183, 247, 255, .82)" : "rgba(231, 208, 255, .76)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    });
  }

  function normalizeAngle(angle) {
    return Math.atan2(Math.sin(angle), Math.cos(angle));
  }

  function createPath(points) {
    const segments = [];
    let length = 0;
    for (let index = 1; index < points.length; index++) {
      const start = points[index - 1];
      const end = points[index];
      const segmentLength = Math.hypot(end[0] - start[0], end[1] - start[1]);
      segments.push({ start, end, length: segmentLength, from: length });
      length += segmentLength;
    }
    return { points, segments, length };
  }

  function pointOnPath(path, distance) {
    const position = Math.max(0, Math.min(distance, path.length));
    const segment = path.segments.find((part) => position <= part.from + part.length) || path.segments[path.segments.length - 1];
    const amount = segment.length ? (position - segment.from) / segment.length : 0;
    const dx = segment.end[0] - segment.start[0];
    const dy = segment.end[1] - segment.start[1];
    const length = Math.hypot(dx, dy) || 1;
    return {
      x: segment.start[0] + dx * amount,
      y: segment.start[1] + dy * amount,
      tx: dx / length,
      ty: dy / length,
    };
  }

  function getArmGeometry(arm, armIndex) {
    const splitter = splitters[arm.splitter];
    const route = levels[currentLevel].routes?.[armIndex];
    const splitterIndex = route?.splitterIndex ?? arm.splitterIndex;
    const barrierIndex = route?.barrierIndex ?? arm.barrierIndex;
    const angleError = normalizeAngle((splitter.angle - splitter.targetAngle) * Math.PI / 180);
    let geometry = armPathCache[armIndex];
    if (!geometry || geometry.level !== currentLevel || geometry.angleError !== angleError) {
      const basePoints = route?.points ?? arm.points;
      const bend = Math.max(-118, Math.min(118, Math.tan(Math.max(-1.05, Math.min(1.05, angleError))) * 70));
      const points = basePoints.map(([x, y], index) => {
        if (index <= splitterIndex) return [x, y];
        const progress = (index - splitterIndex) / (basePoints.length - 1 - splitterIndex);
        return [x, y + bend * Math.max(0, Math.min(1, progress))];
      });
      const path = createPath(points);
      const splitDistance = path.segments
        .slice(0, splitterIndex)
        .reduce((distance, segment) => distance + segment.length, 0);
      const barrierDistance = path.segments
        .slice(0, barrierIndex)
        .reduce((distance, segment) => distance + segment.length, 0);
      geometry = { level: currentLevel, angleError, path, splitDistance, barrierDistance };
      armPathCache[armIndex] = geometry;
    }

    const offset = Math.hypot(splitter.x - splitter.homeX, splitter.y - splitter.homeY);
    const contact = Math.max(0, 1 - offset / 38);
    const facetAmplitude = contact * Math.max(0, Math.cos(angleError));
    const barrier = barriers[arm.id];
    const barrierPass = barrier.colorIndex === barrier.targetColor;
    const amplitude = facetAmplitude * (barrierPass ? 1 : .06);
    const phase = normalizeAngle(splitter.phase - splitter.targetPhase + offset * .035 + angleError * .85);
    geometry.offset = offset;
    geometry.contact = contact;
    geometry.facetAmplitude = facetAmplitude;
    geometry.amplitude = amplitude;
    geometry.phase = phase;
    geometry.splitter = splitter;
    geometry.barrier = barrier;
    geometry.barrierPass = barrierPass;
    return geometry;
  }

  function measureInterference() {
    const upper = getArmGeometry(arms[0], 0);
    const lower = getArmGeometry(arms[1], 1);
    const phaseDifference = normalizeAngle(upper.phase - lower.phase);
    const intensity = Math.max(0, Math.min(1, (
      upper.amplitude ** 2 + lower.amplitude ** 2
      + 2 * upper.amplitude * lower.amplitude * Math.cos(phaseDifference)
    ) / 4));
    let label = "CONSTRUCTIVE INTERFERENCE";
    if (!upper.barrierPass || !lower.barrierPass) label = "BARRIER COLOR BLOCKED";
    else if (upper.contact < .78 || lower.contact < .78) label = "SPLITTER OUT OF CHANNEL";
    else if (Math.abs(upper.angleError) > .14 || Math.abs(lower.angleError) > .14) label = "BEAM DIRECTION DRIFT";
    else if (intensity < .12) label = "DESTRUCTIVE RIPPLE";
    else if (intensity < .88) label = "PARTIAL INTERFERENCE";
    return { upper, lower, phaseDifference, intensity, label };
  }

  function drawOpticalChannel(path, color, time) {
    ctx.save();
    ctx.beginPath();
    path.points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(5, 10, 25, .92)";
    ctx.lineWidth = 13;
    ctx.stroke();
    ctx.strokeStyle = "rgba(99, 114, 170, .26)";
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.globalAlpha = .24;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = .34;
    ctx.setLineDash([2, 12]);
    ctx.lineDashOffset = -time * 12;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  function drawArmWave(arm, geometry, time) {
    const { path, splitDistance, barrierDistance, amplitude, facetAmplitude, phase, contact } = geometry;
    ctx.save();
    ctx.beginPath();
    for (let distance = 0; distance <= path.length; distance += 5) {
      const point = pointOnPath(path, distance);
      const afterSplitter = distance > splitDistance;
      const afterBarrier = distance > barrierDistance;
      const waveAmplitude = afterBarrier
        ? Math.max(.035, amplitude)
        : afterSplitter
          ? Math.max(.12, facetAmplitude)
          : .52;
      const wavePhase = afterSplitter ? phase : 0;
      const displacement = Math.sin(distance * .085 - time * 5.2 + wavePhase) * 4.2 * waveAmplitude;
      const x = point.x - point.ty * displacement;
      const y = point.y + point.tx * displacement;
      if (distance === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = arm.hue;
    ctx.globalAlpha = .58;
    ctx.lineWidth = 1.6;
    ctx.shadowColor = arm.hue;
    ctx.shadowBlur = 7;
    ctx.stroke();
    ctx.restore();

    for (let offset = 0; offset < path.length; offset += 215) {
      const distance = (time * 145 + offset) % path.length;
      const point = pointOnPath(path, distance);
      const afterBarrier = distance > barrierDistance;
      const afterSplitter = distance > splitDistance;
      const visibility = afterBarrier
        ? Math.max(.03, amplitude)
        : afterSplitter
          ? facetAmplitude
          : .75;
      const pulse = .5 + Math.sin(time * 4 + offset * .02) * .5;
      if (Math.abs(distance - splitDistance) < 3.5 && contact > .2) {
        geometry.splitter.lastCollision = time;
      }
      if (Math.abs(distance - barrierDistance) < 3.5) geometry.barrier.lastCollision = time;
      ctx.save();
      ctx.globalAlpha = visibility * (.55 + pulse * .45);
      ctx.beginPath();
      ctx.arc(point.x, point.y, 2.4 + pulse * 1.8, 0, Math.PI * 2);
      ctx.fillStyle = arm.hue;
      ctx.shadowColor = arm.hue;
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBarrier(arm, geometry, time) {
    const point = pointOnPath(geometry.path, geometry.barrierDistance);
    const barrier = geometry.barrier;
    const color = barrierColors[barrier.colorIndex].color;
    const flash = Math.exp(-Math.max(0, time - barrier.lastCollision) * 5);
    const blocked = !geometry.barrierPass;
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(Math.atan2(point.ty, point.tx));
    ctx.strokeStyle = color;
    ctx.lineWidth = blocked ? 3 : 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = 7 + flash * 15;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(0, 13);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-5, -12);
    ctx.lineTo(0, -7);
    ctx.lineTo(5, -12);
    ctx.moveTo(-5, 12);
    ctx.lineTo(0, 7);
    ctx.lineTo(5, 12);
    ctx.stroke();
    if (blocked) {
      ctx.strokeStyle = `rgba(255, 139, 158, ${.78 + flash * .22})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, -5);
      ctx.lineTo(5, 5);
      ctx.moveTo(5, -5);
      ctx.lineTo(-5, 5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 4 + flash * 2, 0, Math.PI * 2);
      ctx.fillStyle = "#f4ffff";
      ctx.shadowColor = color;
      ctx.shadowBlur = 9;
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = .8;
    ctx.font = "6px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${barrierColors[barrier.colorIndex].name} FILTER`, point.x, point.y - 17);
    ctx.restore();
  }

  function drawEmitter(time) {
    ctx.save();
    for (let index = 0; index < 3; index++) {
      const radius = 10 + ((time * 24 + index * 17) % 38);
      ctx.beginPath();
      ctx.arc(70, 270, radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(111, 233, 236, ${.24 * (1 - (radius - 10) / 38)})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(70, 270, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#d9ffff";
    ctx.shadowColor = "#6ef3e8";
    ctx.shadowBlur = 19;
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "rgba(190, 218, 241, .62)";
    ctx.font = "7px 'DM Mono', monospace";
    ctx.textAlign = "left";
    ctx.fillText("COHERENT SOURCE", 84, 252);
  }

  function drawSplitter(id, time) {
    const splitter = splitters[id];
    const color = id === "upper" ? "#8cefe9" : "#c5a1ff";
    const flash = Math.exp(-Math.max(0, time - splitter.lastCollision) * 5);
    ctx.save();
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.arc(splitter.homeX, splitter.homeY, 20, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(196, 211, 255, .26)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.translate(splitter.x, splitter.y);
    ctx.rotate(splitter.angle * Math.PI / 180);
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(13, 0);
    ctx.lineTo(0, 17);
    ctx.lineTo(-13, 0);
    ctx.closePath();
    const facet = ctx.createLinearGradient(-13, -17, 13, 17);
    facet.addColorStop(0, "#eaffff");
    facet.addColorStop(.34, color);
    facet.addColorStop(1, id === "upper" ? "#6156a4" : "#7657ae");
    ctx.fillStyle = facet;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10 + flash * 19;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgba(239, 255, 255, ${.62 + flash * .38})`;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(9, 0);
    ctx.strokeStyle = "rgba(255, 255, 255, .82)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = "rgba(200, 207, 240, .76)";
    ctx.font = "7px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${id === "upper" ? "A" : "B"} · ${Math.round(splitter.angle)}°`, splitter.x, splitter.y - 24);
    ctx.restore();
  }

  function drawDetector(time, intensity) {
    const constructive = intensity > .88;
    const color = constructive ? "#8ff9e7" : "#d3a6ff";
    ctx.save();
    for (let index = 0; index < 3; index++) {
      const radius = 11 + ((time * 27 + index * 19) % 46);
      const alpha = .3 * (1 - (radius - 11) / 46) * (.28 + intensity * .72);
      ctx.beginPath();
      ctx.arc(890, 270, radius, 0, Math.PI * 2);
      ctx.strokeStyle = constructive
        ? `rgba(116, 238, 225, ${alpha})`
        : `rgba(196, 130, 224, ${alpha})`;
      ctx.lineWidth = constructive ? 1.5 : 1;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(890, 270, 10, 0, Math.PI * 2);
    ctx.fillStyle = constructive ? "rgba(131, 247, 229, .2)" : "rgba(181, 139, 221, .12)";
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.shadowColor = color;
    ctx.shadowBlur = 9 + intensity * 14;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(890, 270, 3 + intensity * 2, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "rgba(190, 218, 241, .62)";
    ctx.font = "7px 'DM Mono', monospace";
    ctx.textAlign = "right";
    ctx.fillText("INTERFERENCE DETECTOR", 875, 252);
  }

  function drawInterferometer(time, measurement) {
    arms.forEach((arm, index) => {
      const geometry = index === 0 ? measurement.upper : measurement.lower;
      arm.hue = barrierColors[levels[currentLevel].targetColors[index]].color;
      drawOpticalChannel(geometry.path, arm.hue, time);
    });
    arms.forEach((arm, index) => {
      const geometry = index === 0 ? measurement.upper : measurement.lower;
      drawArmWave(arm, geometry, time);
      drawBarrier(arm, geometry, time);
    });
    drawEmitter(time);
    drawSplitter("upper", time);
    drawSplitter("lower", time);
    drawDetector(time, measurement.intensity);
  }

  function updateSplitterControls() {
    Object.keys(splitters).forEach((id) => {
      const splitter = splitters[id];
      document.querySelector(`#${id}-angle`).textContent = `${Math.round(splitter.angle)}°`;
      const phaseButton = document.querySelector(`#${id}-phase`);
      const degrees = Math.round((splitter.phase * 180 / Math.PI + 360) % 360);
      phaseButton.textContent = `Φ ${degrees}°`;
      phaseButton.setAttribute("aria-pressed", String(Math.abs(normalizeAngle(splitter.phase - splitter.targetPhase)) < .1));
      document.querySelector(`[data-splitter-control="${id}"]`).classList.toggle("is-selected", selectedSplitter === id);
      const barrier = barriers[id];
      const barrierColor = barrierColors[barrier.colorIndex];
      const barrierButton = document.querySelector(`[data-barrier="${id}"]`);
      document.querySelector(`#${id}-barrier`).textContent = barrierColor.name;
      barrierButton.style.setProperty("--barrier-color", barrierColor.color);
      barrierButton.setAttribute("aria-pressed", String(barrier.colorIndex === barrier.targetColor));
      barrierButton.setAttribute("aria-label", `Cycle ${id} barrier color; current ${barrierColor.name}`);
    });
  }

  function updateInterference(time, delta) {
    const measurement = measureInterference();
    const { upper, lower, intensity, phaseDifference } = measurement;
    const positioned = upper.offset < 5 && lower.offset < 5;
    const aimed = Math.abs(upper.angleError) < .075 && Math.abs(lower.angleError) < .075;
    const phased = Math.abs(normalizeAngle(upper.splitter.phase - upper.splitter.targetPhase)) < .22
      && Math.abs(normalizeAngle(lower.splitter.phase - lower.splitter.targetPhase)) < .22
      && Math.abs(phaseDifference) < .22;
    const filtersMatched = upper.barrierPass && lower.barrierPass;
    const isLocked = positioned && aimed && phased && filtersMatched && intensity > .92;

    if (state === "playing" && isLocked) lockedFor += delta;
    else lockedFor = 0;

    let label = measurement.label;
    if (isLocked && state === "playing") label = "HOLDING CONSTRUCTIVE PHASE";
    if (state === "complete") label = "CONSTRUCTIVE LOCK";
    if (state === "paused") label = "EXPEDITION PAUSED";
    if (state === "failed") label = "ATTEMPTS EXHAUSTED";
    if (state === "transition") label = "RIPPLE CANCELLED";
    const percent = Math.round(intensity * 100);
    if (percent !== lastOutputPercent) {
      outputFill.style.width = `${percent}%`;
      outputTrack.setAttribute("aria-valuenow", String(percent));
      outputValue.textContent = `${percent}% COHERENCE`;
      lastOutputPercent = percent;
    }
    if (label !== lastInterferenceState) {
      interferenceStatus.textContent = label;
      interferenceReadout.classList.toggle("is-constructive", intensity > .88);
      interferenceReadout.classList.toggle("is-misaligned", label.includes("MISALIGNED") || label.includes("DRIFT") || label.includes("CHANNEL") || label.includes("BARRIER"));
      lastInterferenceState = label;
    }

    const signalText = state === "ready"
      ? "AWAITING ENTRY"
      : state === "complete"
        ? "SIGNAL ALIGNED"
        : state === "paused"
          ? "SIGNAL HELD"
          : state === "failed"
            ? "SIGNAL LOST"
            : `${percent}% COHERENCE`;
    if (signalStatus.textContent !== signalText) signalStatus.textContent = signalText;
    signalBars.classList.toggle("is-active", state !== "ready" && percent > 0);

    if (state === "playing" && lockedFor >= 1.6) completeLevel();
    return measurement;
  }

  function drawGeode(time) {
    const cx = WIDTH / 2;
    const cy = HEIGHT / 2 - 7;
    const pulse = .5 + Math.sin(time * 1.2) * .5;
    const radius = 72 + Math.sin(time * .6) * 2;
    const awakening = geodeAwakened ? 1 : 0;
    const coreCharge = coreResonating ? 1 : currentLevel === TOTAL_LEVELS - 1 ? .35 : 0;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * .045);
    for (let ring = 0; ring < 3; ring++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, radius + 24 + ring * 13, (radius + 24 + ring * 13) * .37, ring * .5, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(143, 166, 255, ${.10 - ring * .025})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();

    const halo = ctx.createRadialGradient(cx, cy, 5, cx, cy, 136);
    halo.addColorStop(0, `rgba(134, 110, 231, ${.22 + pulse * .07 + awakening * .1 + coreCharge * .15})`);
    halo.addColorStop(.35, `rgba(91, 159, 217, ${.11 + pulse * .035 + awakening * .06 + coreCharge * .08})`);
    halo.addColorStop(1, "rgba(40, 61, 110, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, 136, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-time * .07);
    const vertices = [
      [-9, -64], [39, -48], [67, -11], [46, 34], [9, 62], [-39, 47], [-63, 13], [-49, -32],
    ];
    ctx.beginPath();
    vertices.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    const body = ctx.createLinearGradient(-55, -65, 54, 60);
    body.addColorStop(0, "#aadcf2");
    body.addColorStop(.23, "#7777c7");
    body.addColorStop(.58, "#493d86");
    body.addColorStop(1, "#2c476a");
    ctx.fillStyle = body;
    ctx.shadowColor = "#8c91ff";
    ctx.shadowBlur = 18 + pulse * 8 + awakening * 16 + coreCharge * 18;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgba(223, 229, 255, ${.54 + pulse * .16})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const facets = [
      [[-9, -64], [5, -12], [-49, -32]],
      [[-9, -64], [39, -48], [5, -12]],
      [[39, -48], [67, -11], [5, -12]],
      [[67, -11], [46, 34], [5, -12]],
      [[46, 34], [9, 62], [5, -12]],
      [[9, 62], [-39, 47], [5, -12]],
      [[-39, 47], [-63, 13], [5, -12]],
      [[-63, 13], [-49, -32], [5, -12]],
    ];
    facets.forEach((points, index) => {
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath();
      ctx.fillStyle = index % 2 ? "rgba(185, 205, 255, .10)" : "rgba(75, 186, 216, .10)";
      ctx.fill();
      ctx.strokeStyle = "rgba(214, 224, 255, .28)";
      ctx.lineWidth = .8;
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.arc(5, -12, 8 + pulse * 2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(214, 251, 255, ${.6 + pulse * .24 + awakening * .06 + coreCharge * .1})`;
    ctx.shadowColor = palette.cyan;
    ctx.shadowBlur = 18 + awakening * 14 + coreCharge * 20;
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "rgba(200, 202, 244, .54)";
    ctx.font = "8px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText("HEART OF THE CAVERN", cx, cy + 99);
  }

  function drawShards(time) {
    shards.forEach((shard) => {
      const bob = Math.sin(time * 1.5 + shard.phase) * 4;
      const angle = time * .24 + shard.phase;
      const size = 8 + Math.sin(time * 2 + shard.phase) * .8;
      ctx.save();
      ctx.translate(shard.x, shard.y + bob);
      ctx.rotate(angle);
      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 27);
      glow.addColorStop(0, "rgba(127, 233, 239, .3)");
      glow.addColorStop(1, "rgba(99, 185, 235, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(-28, -28, 56, 56);
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * .55, 0);
      ctx.lineTo(0, size);
      ctx.lineTo(-size * .55, 0);
      ctx.closePath();
      const shardGradient = ctx.createLinearGradient(-size, -size, size, size);
      shardGradient.addColorStop(0, "#e5ffff");
      shardGradient.addColorStop(.48, "#7be9ed");
      shardGradient.addColorStop(1, "#8d9ef4");
      ctx.fillStyle = shardGradient;
      ctx.shadowColor = palette.cyan;
      ctx.shadowBlur = 13;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(235, 255, 255, .86)";
      ctx.lineWidth = .8;
      ctx.stroke();
      ctx.restore();
    });
  }

  function emitBurst(x, y, color, count = 18, strength = 1) {
    if (reducedMotion) return;
    const duration = .62;
    visualEffects.push({ type: "ring", x, y, color, start: simulationTime, duration, strength });
    for (let index = 0; index < count; index++) {
      const angle = (index / count) * Math.PI * 2 + simulationTime * .4;
      visualEffects.push({
        type: "spark",
        x,
        y,
        color,
        start: simulationTime,
        duration: .42 + (index % 4) * .07,
        angle,
        speed: (28 + (index % 5) * 9) * strength,
        size: 1.4 + (index % 3) * .55,
      });
    }
    if (visualEffects.length > 240) visualEffects.splice(0, visualEffects.length - 240);
  }

  function drawVisualEffects(time) {
    for (let index = visualEffects.length - 1; index >= 0; index--) {
      const effect = visualEffects[index];
      const progress = (time - effect.start) / effect.duration;
      if (progress >= 1) {
        visualEffects.splice(index, 1);
        continue;
      }
      if (progress < 0) continue;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 1 - progress;
      ctx.strokeStyle = effect.color;
      ctx.fillStyle = effect.color;
      ctx.shadowColor = effect.color;
      ctx.shadowBlur = 12 * (1 - progress);
      if (effect.type === "ring") {
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, 8 + progress * 76 * effect.strength, 0, Math.PI * 2);
        ctx.lineWidth = 2 * (1 - progress) + .4;
        ctx.stroke();
      } else {
        const distance = effect.speed * progress;
        const x = effect.x + Math.cos(effect.angle) * distance;
        const y = effect.y + Math.sin(effect.angle) * distance + progress * progress * 12;
        const size = effect.size * (1 - progress * .45);
        ctx.beginPath();
        ctx.moveTo(x, y - size);
        ctx.lineTo(x + size * .55, y);
        ctx.lineTo(x, y + size);
        ctx.lineTo(x - size * .55, y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function draw(time, measurement) {
    if (!ctx || !canvas.width) return;
    drawBackground(time);
    drawInterferometer(time, measurement || measureInterference());
    drawGeode(time);
    drawShards(time);
    drawVisualEffects(time);
  }

  function updateHud() {
    levelElement.textContent = String(Math.min(currentLevel + 1, TOTAL_LEVELS)).padStart(2, "0");
    rippleCountElement.textContent = String(cancelledRipples).padStart(2, "0");
    attemptsElement.textContent = String(attemptsRemaining).padStart(2, "0");
    scoreElement.textContent = String(score).padStart(6, "0");
    shardCountElement.textContent = String(geodeShards).padStart(2, "0");
    progressFill.style.width = `${(cancelledRipples / TOTAL_LEVELS) * 100}%`;
    progressBar.setAttribute("aria-valuenow", String(cancelledRipples));
    document.querySelector(".stat-attempts").classList.toggle("is-low", attemptsRemaining === 1);
  }

  function updateTimer() {
    const seconds = Math.floor(elapsed);
    timerElement.textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  }

  function loadLevel(index) {
    currentLevel = index;
    const level = levels[index];
    chapterNumberElement.textContent = `CHAPTER 0${index + 1}`;
    chapterTitleElement.textContent = level.title;
    objectiveElement.textContent = level.objective;
    Object.entries(splitters).forEach(([id, splitter], splitterIndex) => {
      splitter.x = splitter.homeX;
      splitter.y = splitter.homeY;
      splitter.angle = 0;
      splitter.targetAngle = level.targetAngles[splitterIndex];
      splitter.phase = id === "upper" ? 0 : Math.PI;
      splitter.targetPhase = 0;
      splitter.lastCollision = simulationTime - 10;
      const barrier = barriers[id];
      barrier.targetColor = level.targetColors[splitterIndex];
      barrier.colorIndex = (barrier.targetColor + barrierColors.length - 1) % barrierColors.length;
      barrier.lastCollision = simulationTime - 10;
    });
    selectedSplitter = "upper";
    updateHud();
    updateSplitterControls();
  }

  function updatePauseButton() {
    const paused = state === "paused";
    pauseButton.textContent = paused ? "▶ RESUME" : "Ⅱ PAUSE";
    pauseButton.setAttribute("aria-label", paused ? "Resume game" : "Pause game");
    pauseButton.disabled = !paused && state !== "playing";
  }

  function showToast(message, kind) {
    window.clearTimeout(toastTimeout);
    toastElement.textContent = message;
    toastElement.classList.remove("is-success", "is-error", "is-visible");
    if (kind) toastElement.classList.add(`is-${kind}`);
    requestAnimationFrame(() => toastElement.classList.add("is-visible"));
    toastTimeout = window.setTimeout(() => toastElement.classList.remove("is-visible"), 2300);
  }

  function playSignalTone(kind) {
    if (!soundEnabled || !AudioContextConstructor) return;
    if (!audioContext) audioContext = new AudioContextConstructor();
    if (audioContext.state === "suspended") audioContext.resume();
    const patterns = {
      start: { type: "sine", volume: .018, notes: [[392, 0], [587, .12]] },
      tune: { type: "sine", volume: .012, notes: [[440, 0], [660, .06]] },
      success: { type: "sine", volume: .02, notes: [[523, 0], [659, .1], [784, .2]] },
      error: { type: "triangle", volume: .018, notes: [[196, 0], [147, .1]] },
      complete: { type: "sine", volume: .022, notes: [[392, 0], [494, .1], [587, .2], [784, .32], [988, .44]] },
    };
    const pattern = patterns[kind];
    if (!pattern) return;
    const now = audioContext.currentTime;
    pattern.notes.forEach(([frequency, offset]) => {
      const start = now + offset;
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = pattern.type;
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(pattern.volume, start + .015);
      gain.gain.exponentialRampToValueAtTime(.0001, start + .2);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(start);
      oscillator.stop(start + .21);
    });
  }

  function setSelectedSplitter(id) {
    selectedSplitter = id;
    updateSplitterControls();
  }

  function recordIncorrectMove(message) {
    if (state !== "playing") return;
    attemptsRemaining = Math.max(0, attemptsRemaining - 1);
    updateHud();
    emitBurst(splitters[selectedSplitter].x, splitters[selectedSplitter].y, "#ff9ab3", 14, .7);
    playSignalTone("error");
    showToast(`${message} · ${attemptsRemaining} ATTEMPT${attemptsRemaining === 1 ? "" : "S"} LEFT`, "error");
    if (attemptsRemaining === 0) failGame();
  }

  function rotateSplitter(id, rotation) {
    if (!["ready", "playing"].includes(state)) return;
    setSelectedSplitter(id);
    const splitter = splitters[id];
    const before = Math.abs(normalizeAngle((splitter.angle - splitter.targetAngle) * Math.PI / 180));
    splitter.angle = normalizeAngle((splitter.angle + rotation) * Math.PI / 180) * 180 / Math.PI;
    const after = Math.abs(normalizeAngle((splitter.angle - splitter.targetAngle) * Math.PI / 180));
    updateSplitterControls();
    if (state === "playing" && after > before + .001) recordIncorrectMove("WRONG FACET DIRECTION");
    if (state === "playing" && after < .001) {
      emitBurst(splitter.x, splitter.y, id === "upper" ? palette.cyan : palette.violet, 12, .55);
      playSignalTone("tune");
    }
    updateInterference(simulationTime, 0);
  }

  function toggleSplitterPhase(id) {
    if (!["ready", "playing"].includes(state)) return;
    setSelectedSplitter(id);
    const splitter = splitters[id];
    const wasAligned = Math.abs(normalizeAngle(splitter.phase - splitter.targetPhase)) < .1;
    splitter.phase = splitter.phase === 0 ? Math.PI : 0;
    const isAligned = Math.abs(normalizeAngle(splitter.phase - splitter.targetPhase)) < .1;
    updateSplitterControls();
    if (state === "playing" && wasAligned && !isAligned) recordIncorrectMove("PHASE SHIFTED OUT OF ALIGNMENT");
    if (state === "playing" && isAligned) {
      emitBurst(splitter.x, splitter.y, id === "upper" ? palette.cyan : palette.violet, 12, .55);
      playSignalTone("tune");
    }
    updateInterference(simulationTime, 0);
  }

  function cycleBarrier(id) {
    if (!["ready", "playing"].includes(state)) return;
    setSelectedSplitter(id);
    const barrier = barriers[id];
    const count = barrierColors.length;
    const before = Math.min(
      (barrier.colorIndex - barrier.targetColor + count) % count,
      (barrier.targetColor - barrier.colorIndex + count) % count,
    );
    barrier.colorIndex = (barrier.colorIndex + 1) % count;
    const after = Math.min(
      (barrier.colorIndex - barrier.targetColor + count) % count,
      (barrier.targetColor - barrier.colorIndex + count) % count,
    );
    updateSplitterControls();
    if (state === "playing" && after > before) recordIncorrectMove("BARRIER COLOR MISMATCH");
    if (state === "playing" && after === 0) {
      const armIndex = arms.findIndex((arm) => arm.id === id);
      const geometry = getArmGeometry(arms[armIndex], armIndex);
      const gate = pointOnPath(geometry.path, geometry.barrierDistance);
      emitBurst(gate.x, gate.y, barrierColors[barrier.colorIndex].color, 12, .6);
      playSignalTone("tune");
    }
    updateInterference(simulationTime, 0);
  }

  function startGame() {
    if (state !== "ready") return;
    state = "playing";
    startOverlay.classList.add("is-hidden");
    completeOverlay.classList.add("is-hidden");
    pauseOverlay.classList.add("is-hidden");
    failureOverlay.classList.add("is-hidden");
    runStatus.textContent = `LEVEL ${String(currentLevel + 1).padStart(2, "0")} · WAVES IN MOTION`;
    runStatusWrap.classList.add("is-active");
    updatePauseButton();
    if (soundEnabled && AudioContextConstructor) {
      if (!audioContext) audioContext = new AudioContextConstructor();
      if (audioContext.state === "suspended") audioContext.resume();
    }
    emitBurst(WIDTH / 2, HEIGHT / 2 - 7, palette.cyan, 18, .8);
    playSignalTone("start");
    canvas.focus({ preventScroll: true });
  }

  function pauseGame() {
    if (state !== "playing") return;
    state = "paused";
    pauseOverlay.classList.remove("is-hidden");
    runStatus.textContent = "EXPEDITION PAUSED";
    updatePauseButton();
    updateInterference(simulationTime, 0);
  }

  function resumeGame() {
    if (state !== "paused") return;
    state = "playing";
    pauseOverlay.classList.add("is-hidden");
    runStatus.textContent = `LEVEL ${String(currentLevel + 1).padStart(2, "0")} · WAVES IN MOTION`;
    updatePauseButton();
    updateInterference(simulationTime, 0);
  }

  function failGame() {
    state = "failed";
    failureMessage.textContent = `No attempts remain on level ${String(currentLevel + 1).padStart(2, "0")}. Restart to tune the facets again.`;
    failureOverlay.classList.remove("is-hidden");
    runStatus.textContent = "ATTEMPTS EXHAUSTED";
    updatePauseButton();
  }

  function awardLevelReward() {
    const levelSeconds = Math.floor(elapsed - levelStartedAt);
    const attemptBonus = attemptsRemaining * ATTEMPT_BONUS;
    const speedBonus = Math.max(0, SPEED_BONUS_WINDOW - levelSeconds) * SPEED_BONUS_PER_SECOND;
    const awardedPoints = LEVEL_SCORE + attemptBonus + speedBonus;
    score += awardedPoints;
    geodeShards += 1;
    updateHud();
    return awardedPoints;
  }

  function expeditionRank() {
    if (score >= 1500) return "GEODE KEEPER";
    if (score >= 1000) return "RESONANCE SEEKER";
    return "CAVERN EXPLORER";
  }

  function completeLevel() {
    const awardedPoints = awardLevelReward();
    if (currentLevel === 0) geodeAwakened = true;
    if (currentLevel === TOTAL_LEVELS - 1) coreResonating = true;
    cancelledRipples += 1;
    lockedFor = 0;
    updateHud();
    const finalLevel = currentLevel === TOTAL_LEVELS - 1;
    emitBurst(890, 270, "#8ff9e7", 28, 1.15);
    emitBurst(WIDTH / 2, HEIGHT / 2 - 7, finalLevel ? "#ffc46b" : "#c4a4ff", 24, finalLevel ? 1.5 : 1);
    playSignalTone(finalLevel ? "complete" : "success");
    showToast(`${levels[currentLevel].clearMessage} · +${awardedPoints} POINTS · +1 GEODE SHARD`, "success");
    if (cancelledRipples >= TOTAL_LEVELS) {
      finalRankElement.textContent = expeditionRank();
      finalScoreElement.textContent = score.toLocaleString("en-US");
      finalShardsElement.textContent = `${String(geodeShards).padStart(2, "0")} / ${String(TOTAL_LEVELS).padStart(2, "0")}`;
      state = "complete";
      completeOverlay.classList.remove("is-hidden");
      runStatus.textContent = "ALL RIPPLES CANCELLED";
      updatePauseButton();
      updateInterference(simulationTime, 0);
      return;
    }
    state = "transition";
    levelTransitionAt = simulationTime + 2.3;
    runStatus.textContent = `LEVEL ${String(currentLevel + 1).padStart(2, "0")} COMPLETE`;
    updatePauseButton();
    updateInterference(simulationTime, 0);
  }

  function advanceLevel() {
    loadLevel(currentLevel + 1);
    levelStartedAt = elapsed;
    state = "playing";
    runStatus.textContent = `LEVEL ${String(currentLevel + 1).padStart(2, "0")} · WAVES IN MOTION`;
    updatePauseButton();
    showToast(`LEVEL ${String(currentLevel + 1).padStart(2, "0")} · NEW FACET ANGLE`, null);
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    document.querySelector("#sound-label").textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
    soundButton.setAttribute("aria-label", soundEnabled ? "Turn sound off" : "Turn sound on");
    soundButton.setAttribute("aria-pressed", String(soundEnabled));
    if (soundEnabled && AudioContextConstructor) {
      if (!audioContext) audioContext = new AudioContextConstructor();
      if (audioContext.state === "suspended") audioContext.resume();
    }
  }

  function resetGame() {
    state = "ready";
    currentLevel = 0;
    cancelledRipples = 0;
    attemptsRemaining = MAX_ATTEMPTS;
    score = 0;
    geodeShards = 0;
    elapsed = 0;
    levelStartedAt = 0;
    geodeAwakened = false;
    coreResonating = false;
    visualEffects = [];
    simulationTime = 0;
    lastFrame = 0;
    lockedFor = 0;
    draggingSplitter = null;
    loadLevel(0);
    updateTimer();
    lastOutputPercent = -1;
    lastInterferenceState = "";
    runStatus.textContent = "SYSTEMS STANDBY";
    runStatusWrap.classList.remove("is-active");
    signalStatus.textContent = "AWAITING ENTRY";
    signalBars.classList.remove("is-active");
    startOverlay.classList.remove("is-hidden");
    completeOverlay.classList.add("is-hidden");
    pauseOverlay.classList.add("is-hidden");
    failureOverlay.classList.add("is-hidden");
    toastElement.classList.remove("is-visible", "is-error", "is-success");
    toastElement.textContent = "";
    window.clearTimeout(toastTimeout);
    updatePauseButton();
    updateInterference(simulationTime, 0);
  }

  function getCanvasPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
    };
  }

  function gameLoop(timestamp) {
    const delta = lastFrame ? Math.min((timestamp - lastFrame) / 1000, .05) : 0;
    lastFrame = timestamp;
    if (!["paused", "complete", "failed"].includes(state)) simulationTime += delta;
    if (state === "playing" || state === "transition") {
      elapsed += delta;
      updateTimer();
    }
    if (!["paused", "complete", "failed"].includes(state)) {
      if (state === "transition" && simulationTime >= levelTransitionAt) advanceLevel();
      const measurement = updateInterference(simulationTime, delta);
      draw(simulationTime, measurement);
    }
    requestAnimationFrame(gameLoop);
  }

  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse" || event.pointerType === "pen" || event.buttons > 0) {
      const point = getCanvasPosition(event);
      if (draggingSplitter) {
        if (!["ready", "playing"].includes(state)) return;
        const splitter = splitters[draggingSplitter];
        splitter.x = Math.max(34, Math.min(WIDTH - 34, point.x));
        splitter.y = Math.max(34, Math.min(HEIGHT - 34, point.y));
        canvas.style.cursor = "grabbing";
        updateInterference(simulationTime, 0);
        return;
      }
      const overSplitter = Object.values(splitters).some((splitter) => Math.hypot(point.x - splitter.x, point.y - splitter.y) <= 24);
      canvas.style.cursor = overSplitter ? "grab" : "crosshair";
    }
  });
  canvas.addEventListener("pointerdown", (event) => {
    if (!["ready", "playing"].includes(state)) return;
    const point = getCanvasPosition(event);
    const splitterId = Object.keys(splitters).find((id) => (
      Math.hypot(point.x - splitters[id].x, point.y - splitters[id].y) <= 24
    ));
    if (splitterId) {
      draggingSplitter = splitterId;
      dragStartDistance = Math.hypot(
        splitters[splitterId].x - splitters[splitterId].homeX,
        splitters[splitterId].y - splitters[splitterId].homeY,
      );
      setSelectedSplitter(splitterId);
      canvas.style.cursor = "grabbing";
      canvas.setPointerCapture(event.pointerId);
      canvas.focus({ preventScroll: true });
      event.preventDefault();
    }
    canvas.focus({ preventScroll: true });
  });
  const finishSplitterDrag = () => {
    if (!draggingSplitter) return;
    const splitter = splitters[draggingSplitter];
    const finalDistance = Math.hypot(splitter.x - splitter.homeX, splitter.y - splitter.homeY);
    draggingSplitter = null;
    canvas.style.cursor = "crosshair";
    if (state === "playing" && finalDistance > dragStartDistance + 5) {
      recordIncorrectMove("SPLITTER MOVED OFF ITS SOCKET");
    }
    updateInterference(simulationTime, 0);
  };
  canvas.addEventListener("pointerup", finishSplitterDrag);
  canvas.addEventListener("pointercancel", finishSplitterDrag);

  window.addEventListener("keydown", (event) => {
    if (guideDialog.open || event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === "escape" || key === "p") {
      event.preventDefault();
      if (state === "playing") pauseGame();
      else if (state === "paused") resumeGame();
      return;
    }
    if (!["ready", "playing"].includes(state)) return;
    if (key === "1" || key === "2") {
      setSelectedSplitter(key === "1" ? "upper" : "lower");
      return;
    }
    if (key === "arrowleft" || key === "arrowright") {
      event.preventDefault();
      rotateSplitter(selectedSplitter, key === "arrowleft" ? -15 : 15);
    } else if (key === " ") {
      event.preventDefault();
      toggleSplitterPhase(selectedSplitter);
    } else if (key === "c") {
      cycleBarrier(selectedSplitter);
    }
  });
  window.addEventListener("blur", finishSplitterDrag);
  startButton.addEventListener("click", startGame);
  playAgainButton.addEventListener("click", resetGame);
  retryButton.addEventListener("click", resetGame);
  resetButton.addEventListener("click", resetGame);
  guideButton.addEventListener("click", () => guideDialog.showModal());
  resumeButton.addEventListener("click", resumeGame);
  pauseButton.addEventListener("click", () => state === "paused" ? resumeGame() : pauseGame());
  soundButton.addEventListener("click", toggleSound);
  splitterButtons.forEach((button) => {
    if (button.dataset.rotate) {
      button.addEventListener("click", () => {
        const [id, rotation] = button.dataset.rotate.split(":");
        rotateSplitter(id, Number(rotation));
      });
    } else if (button.dataset.phase) {
      button.addEventListener("click", () => {
        toggleSplitterPhase(button.dataset.phase);
      });
    } else if (button.dataset.barrier) {
      button.addEventListener("click", () => {
        cycleBarrier(button.dataset.barrier);
      });
    }
  });

  if ("ResizeObserver" in window) {
    resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(canvas);
  } else {
    window.addEventListener("resize", resizeCanvas);
  }

  makeParticles();
  loadLevel(0);
  updatePauseButton();
  soundButton.disabled = !AudioContextConstructor;
  if (!AudioContextConstructor) soundButton.title = "Web Audio is not available in this browser";
  resizeCanvas();
  updateTimer();
  updateInterference(simulationTime, 0);
  requestAnimationFrame(gameLoop);
})();
