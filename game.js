(() => {
  "use strict";

  const WIDTH = 960;
  const HEIGHT = 540;
  const GOAL = 6;
  const canvas = document.querySelector("#game-canvas");
  const ctx = canvas.getContext("2d");
  const startOverlay = document.querySelector("#start-overlay");
  const completeOverlay = document.querySelector("#complete-overlay");
  const startButton = document.querySelector("#start-button");
  const playAgainButton = document.querySelector("#play-again-button");
  const resetButton = document.querySelector("#reset-button");
  const guideButton = document.querySelector("#guide-button");
  const guideDialog = document.querySelector("#guide-dialog");
  const countElement = document.querySelector("#shard-count");
  const timerElement = document.querySelector("#elapsed-time");
  const progressBar = document.querySelector(".resonance-track");
  const progressFill = document.querySelector("#resonance-fill");
  const runStatus = document.querySelector("#run-status-text");
  const runStatusWrap = document.querySelector(".run-status");
  const signalStatus = document.querySelector("#signal-status");
  const signalBars = document.querySelector(".signal-bars");

  const palette = {
    cyan: "#85f2e6",
    violet: "#b69aff",
    lavender: "#8d7be0",
    blue: "#68b9e8",
    pale: "#e5e2ff",
  };
  const keys = new Set();
  const player = { x: 480, y: 430, targetX: 480, targetY: 430, radius: 8 };
  const shards = [
    { x: 165, y: 164, phase: 0.3 },
    { x: 328, y: 339, phase: 1.8 },
    { x: 438, y: 119, phase: 2.5 },
    { x: 599, y: 377, phase: 3.4 },
    { x: 731, y: 176, phase: 4.6 },
    { x: 816, y: 337, phase: 5.3 },
    { x: 250, y: 423, phase: 0.9 },
    { x: 688, y: 274, phase: 2.9 },
  ].map((shard) => ({ ...shard, collected: false }));

  let state = "ready";
  let collected = 0;
  let elapsed = 0;
  let lastFrame = 0;
  let pointerSteering = false;
  let resizeObserver;
  let particles = [];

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

  function drawGeode(time) {
    const cx = WIDTH / 2;
    const cy = HEIGHT / 2 - 7;
    const pulse = .5 + Math.sin(time * 1.2) * .5;
    const radius = 72 + Math.sin(time * .6) * 2;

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
    halo.addColorStop(0, `rgba(134, 110, 231, ${.22 + pulse * .07})`);
    halo.addColorStop(.35, `rgba(91, 159, 217, ${.11 + pulse * .035})`);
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
    ctx.shadowBlur = 18 + pulse * 8;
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
    ctx.fillStyle = `rgba(214, 251, 255, ${.6 + pulse * .3})`;
    ctx.shadowColor = palette.cyan;
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "rgba(200, 202, 244, .54)";
    ctx.font = "8px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText("HEART OF THE CAVERN", cx, cy + 99);
  }

  function drawConnections(time) {
    shards.forEach((shard) => {
      if (!shard.collected) return;
      ctx.save();
      ctx.setLineDash([3, 7]);
      ctx.lineDashOffset = -time * 8;
      ctx.strokeStyle = "rgba(116, 238, 225, .33)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(WIDTH / 2, HEIGHT / 2 - 7);
      ctx.lineTo(shard.x, shard.y);
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(shard.x, shard.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(116, 238, 225, .72)";
      ctx.shadowColor = palette.cyan;
      ctx.shadowBlur = 9;
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }

  function drawShards(time) {
    shards.forEach((shard) => {
      if (shard.collected) return;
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

  function drawPlayer(time) {
    const trail = ctx.createRadialGradient(player.x, player.y, 1, player.x, player.y, 42);
    trail.addColorStop(0, "rgba(150, 247, 234, .22)");
    trail.addColorStop(1, "rgba(107, 195, 229, 0)");
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 42, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(player.x, player.y, 12 + Math.sin(time * 3) * .7, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(157, 250, 239, .32)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#d5ffff";
    ctx.shadowColor = palette.cyan;
    ctx.shadowBlur = 15;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(player.x - 2, player.y - 2, 2, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
  }

  function draw(time) {
    if (!ctx || !canvas.width) return;
    drawBackground(time);
    drawConnections(time);
    drawGeode(time);
    drawShards(time);
    drawPlayer(time);
  }

  function movePlayer(delta) {
    if (pointerSteering) {
      player.x += (player.targetX - player.x) * Math.min(1, delta * 6);
      player.y += (player.targetY - player.y) * Math.min(1, delta * 6);
    }
    let dx = 0;
    let dy = 0;
    if (keys.has("arrowleft") || keys.has("a")) dx -= 1;
    if (keys.has("arrowright") || keys.has("d")) dx += 1;
    if (keys.has("arrowup") || keys.has("w")) dy -= 1;
    if (keys.has("arrowdown") || keys.has("s")) dy += 1;
    if (dx || dy) {
      pointerSteering = false;
      const length = Math.hypot(dx, dy) || 1;
      const speed = 260;
      player.x += (dx / length) * speed * delta;
      player.y += (dy / length) * speed * delta;
    }
    player.x = Math.max(26, Math.min(WIDTH - 26, player.x));
    player.y = Math.max(26, Math.min(HEIGHT - 26, player.y));
  }

  function collectNearbyShards() {
    shards.forEach((shard) => {
      if (shard.collected || Math.hypot(player.x - shard.x, player.y - shard.y) > 22) return;
      shard.collected = true;
      collected += 1;
      updateHud();
      if (collected >= GOAL) finishGame();
    });
  }

  function updateHud() {
    countElement.textContent = String(collected).padStart(2, "0");
    progressFill.style.width = `${(collected / GOAL) * 100}%`;
    progressBar.setAttribute("aria-valuenow", String(collected));
    signalStatus.textContent = collected === GOAL
      ? "SIGNAL ALIGNED"
      : state === "ready" && collected === 0
        ? "AWAITING ENTRY"
        : `${Math.round((collected / GOAL) * 100)}% RESONANCE`;
    signalBars.classList.toggle("is-active", collected > 0);
  }

  function updateTimer() {
    const seconds = Math.floor(elapsed);
    timerElement.textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  }

  function startGame() {
    if (state === "playing") return;
    state = "playing";
    startOverlay.classList.add("is-hidden");
    completeOverlay.classList.add("is-hidden");
    runStatus.textContent = "SIGNAL DETECTED";
    runStatusWrap.classList.add("is-active");
    signalStatus.textContent = collected ? `${Math.round((collected / GOAL) * 100)}% RESONANCE` : "SIGNAL DETECTED";
    signalBars.classList.add("is-active");
    canvas.focus({ preventScroll: true });
  }

  function finishGame() {
    state = "complete";
    completeOverlay.classList.remove("is-hidden");
    runStatus.textContent = "FREQUENCY ALIGNED";
    signalStatus.textContent = "SIGNAL ALIGNED";
  }

  function resetGame() {
    collected = 0;
    elapsed = 0;
    player.x = 480;
    player.y = 430;
    player.targetX = 480;
    player.targetY = 430;
    pointerSteering = false;
    shards.forEach((shard) => { shard.collected = false; });
    updateHud();
    updateTimer();
    runStatus.textContent = "SYSTEMS STANDBY";
    runStatusWrap.classList.remove("is-active");
    signalStatus.textContent = "AWAITING ENTRY";
    signalBars.classList.remove("is-active");
    completeOverlay.classList.add("is-hidden");
    startOverlay.classList.remove("is-hidden");
    state = "ready";
  }

  function getCanvasPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
    };
  }

  function gameLoop(timestamp) {
    const time = timestamp / 1000;
    const delta = lastFrame ? Math.min((timestamp - lastFrame) / 1000, .05) : 0;
    lastFrame = timestamp;
    if (state === "playing") {
      elapsed += delta;
      movePlayer(delta);
      collectNearbyShards();
      updateTimer();
    }
    draw(time);
    requestAnimationFrame(gameLoop);
  }

  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse" || event.pointerType === "pen" || event.buttons > 0) {
      const point = getCanvasPosition(event);
      player.targetX = point.x;
      player.targetY = point.y;
      pointerSteering = state === "playing";
    }
  });
  canvas.addEventListener("pointerdown", (event) => {
    const point = getCanvasPosition(event);
    player.targetX = point.x;
    player.targetY = point.y;
    pointerSteering = state === "playing";
    canvas.focus({ preventScroll: true });
  });
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key)) event.preventDefault();
    keys.add(key);
  });
  window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());
  startButton.addEventListener("click", startGame);
  playAgainButton.addEventListener("click", resetGame);
  resetButton.addEventListener("click", resetGame);
  guideButton.addEventListener("click", () => guideDialog.showModal());

  if ("ResizeObserver" in window) {
    resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(canvas);
  } else {
    window.addEventListener("resize", resizeCanvas);
  }

  makeParticles();
  resizeCanvas();
  updateHud();
  updateTimer();
  requestAnimationFrame(gameLoop);
})();
