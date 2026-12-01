(() => {
  "use strict";

  const PARTICLE_COUNT = 1200;
  const SHAPES = ["cube", "pyramid", "hand", "heart", "portal", "star"];
  const SHAPE_LABELS = {
    cube: "CUBE FORMATION",
    pyramid: "PYRAMID FORMATION",
    hand: "OK HAND FORMATION",
    heart: "HEART FORMATION",
    portal: "PORTAL RING FORMATION",
    star: "STAR FORMATION"
  };

  const canvas = document.querySelector("#forgeCanvas");
  const ctx = canvas.getContext("2d", { alpha: true });
  const shapeName = document.querySelector("#shapeName");
  const statusMessage = document.querySelector("#statusMessage");
  const dispersionSlider = document.querySelector("#dispersionSlider");
  const speedSlider = document.querySelector("#speedSlider");
  const sizeSlider = document.querySelector("#sizeSlider");
  const brightnessSlider = document.querySelector("#brightnessSlider");
  const dispersionOutput = document.querySelector("#dispersionOutput");
  const speedOutput = document.querySelector("#speedOutput");
  const sizeOutput = document.querySelector("#sizeOutput");
  const brightnessOutput = document.querySelector("#brightnessOutput");
  const dispersionReadout = document.querySelector("#dispersionReadout");
  const speedReadout = document.querySelector("#speedReadout");
  const autoRotateBtn = document.querySelector("#autoRotateBtn");
  const trailBtn = document.querySelector("#trailBtn");
  const accelerateBtn = document.querySelector("#accelerateBtn");
  const ACCELERATE_CAP = 5;

  let width = 900;
  let height = 640;
  let dpr = 1;
  let shape = "cube";
  let particles = [];
  let baseTargets = [];
  let rotationX = -0.28;
  let rotationY = 0.55;
  let targetRotationX = rotationX;
  let targetRotationY = rotationY;
  let zoom = 1;
  let targetZoom = 1;
  let autoRotate = true;
  let trails = false;
  let accelerateHeld = false;
  let acceleratePointerHeld = false;
  let accelerateKeyHeld = false;
  let accelerateMultiplier = 1;
  let acceleratePointerId = null;
  let accelerateHoldStart = 0;
  let accelerateReleaseStart = 0;
  let accelerateReleaseFrom = 1;
  let dragging = false;
  let lastPointer = { x: 0, y: 0 };
  let mode = "formed";
  let transitionToken = 0;
  let lastTime = performance.now();

  const random = (min, max) => min + Math.random() * (max - min);
  const choose = array => array[Math.floor(Math.random() * array.length)];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function normalizePoint(point, scale = 1) {
    return { x: point.x * scale, y: point.y * scale, z: point.z * scale };
  }

  function cubePoints(count) {
    const points = [];
    const size = 1.28;
    for (let i = 0; i < count; i += 1) {
      const face = i % 6;
      const a = random(-size, size);
      const b = random(-size, size);
      if (face === 0) points.push({ x: size, y: a, z: b });
      if (face === 1) points.push({ x: -size, y: a, z: b });
      if (face === 2) points.push({ x: a, y: size, z: b });
      if (face === 3) points.push({ x: a, y: -size, z: b });
      if (face === 4) points.push({ x: a, y: b, z: size });
      if (face === 5) points.push({ x: a, y: b, z: -size });
    }
    return points;
  }

  function pyramidPoints(count) {
    const points = [];
    const apex = { x: 0, y: -1.55, z: 0 };
    const corners = [
      { x: -1.35, y: 1.1, z: -1.35 },
      { x: 1.35, y: 1.1, z: -1.35 },
      { x: 1.35, y: 1.1, z: 1.35 },
      { x: -1.35, y: 1.1, z: 1.35 }
    ];
    for (let i = 0; i < count; i += 1) {
      if (i % 5 === 0) {
        points.push({ x: random(-1.3, 1.3), y: 1.1, z: random(-1.3, 1.3) });
        continue;
      }
      const cornerA = corners[i % 4];
      const cornerB = corners[(i + 1) % 4];
      let u = Math.random();
      let v = Math.random();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      points.push({
        x: apex.x + u * (cornerA.x - apex.x) + v * (cornerB.x - apex.x),
        y: apex.y + u * (cornerA.y - apex.y) + v * (cornerB.y - apex.y),
        z: apex.z + u * (cornerA.z - apex.z) + v * (cornerB.z - apex.z)
      });
    }
    return points;
  }

  function heartPoints(count) {
    const points = [];
    for (let i = 0; i < count; i += 1) {
      const t = random(0, Math.PI * 2);
      const shell = Math.sqrt(Math.random());
      const x = 16 * Math.sin(t) ** 3;
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const zDepth = random(-1, 1) * Math.sqrt(Math.max(0, 1 - shell * .7));
      points.push({ x: x * .082 * shell, y: y * .082 * shell, z: zDepth * .72 });
    }
    return points;
  }

  function portalPoints(count) {
    const points = [];
    for (let i = 0; i < count; i += 1) {
      const u = random(0, Math.PI * 2);
      const v = random(0, Math.PI * 2);
      const major = 1.18;
      const minor = .23 + Math.random() * .06;
      points.push({
        x: (major + minor * Math.cos(v)) * Math.cos(u),
        y: (major + minor * Math.cos(v)) * Math.sin(u),
        z: minor * Math.sin(v) * 1.7
      });
    }
    return points;
  }

  function starPoints(count) {
    const points = [];
    const outer = 1.55;
    const inner = .68;
    const vertices = [];
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      const radius = i % 2 === 0 ? outer : inner;
      vertices.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
    }
    for (let i = 0; i < count; i += 1) {
      const edge = i % 10;
      const next = (edge + 1) % 10;
      const t = Math.random();
      const inward = Math.random() ** 2 * .82;
      const ex = vertices[edge].x + (vertices[next].x - vertices[edge].x) * t;
      const ey = vertices[edge].y + (vertices[next].y - vertices[edge].y) * t;
      points.push({ x: ex * (1 - inward), y: ey * (1 - inward), z: random(-.3, .3) });
    }
    return points;
  }

  function lineCloud(points, start, end, count, radius = .16) {
    for (let i = 0; i < count; i += 1) {
      const t = Math.random();
      const angle = random(0, Math.PI * 2);
      const r = Math.sqrt(Math.random()) * radius;
      points.push({
        x: start.x + (end.x - start.x) * t + Math.cos(angle) * r,
        y: start.y + (end.y - start.y) * t + Math.sin(angle) * r,
        z: start.z + (end.z - start.z) * t + random(-radius, radius)
      });
    }
  }

  function sphereCloud(points, center, radius, count) {
    for (let i = 0; i < count; i += 1) {
      const u = random(-1, 1);
      const a = random(0, Math.PI * 2);
      const r = Math.cbrt(Math.random()) * radius;
      const s = Math.sqrt(1 - u * u);
      points.push({ x: center.x + r * s * Math.cos(a), y: center.y + r * u, z: center.z + r * s * Math.sin(a) });
    }
  }

  function handPoints(count) {
    const points = [];
    sphereCloud(points, { x: -.08, y: .55, z: 0 }, .72, Math.floor(count * .34));
    lineCloud(points, { x: -.42, y: .35, z: 0 }, { x: -1.08, y: -.22, z: .1 }, Math.floor(count * .12), .18);
    lineCloud(points, { x: -.25, y: .08, z: 0 }, { x: -.63, y: -1.18, z: 0 }, Math.floor(count * .13), .16);
    lineCloud(points, { x: .05, y: -.02, z: 0 }, { x: -.02, y: -1.52, z: .02 }, Math.floor(count * .14), .16);
    lineCloud(points, { x: .34, y: .08, z: 0 }, { x: .58, y: -1.18, z: .02 }, Math.floor(count * .12), .15);
    const ringCount = count - points.length;
    for (let i = 0; i < ringCount; i += 1) {
      const angle = random(0, Math.PI * 2);
      const r = .42 + random(-.08, .08);
      points.push({ x: .72 + Math.cos(angle) * r, y: -.42 + Math.sin(angle) * r, z: random(-.14, .14) });
    }
    return points.map(point => normalizePoint(point, .92));
  }

  function generateShape(name, count = PARTICLE_COUNT) {
    if (name === "cube") return cubePoints(count);
    if (name === "pyramid") return pyramidPoints(count);
    if (name === "hand") return handPoints(count);
    if (name === "heart") return heartPoints(count);
    if (name === "portal") return portalPoints(count);
    return starPoints(count);
  }

  function colorFor(index) {
    if (index % 10 === 0) {
      const light = 58 + (index % 4) * 7;
      return `hsl(${282 + (index % 3) * 12} 100% ${light}%)`;
    }
    const hue = (index * 137.508) % 360;
    return `hsl(${hue} 100% ${58 + (index % 5) * 5}%)`;
  }

  function setupParticles() {
    baseTargets = generateShape(shape);
    particles = baseTargets.map((target, index) => ({
      x: random(-2.8, 2.8), y: random(-2.2, 2.2), z: random(-2.8, 2.8),
      vx: 0, vy: 0, vz: 0,
      tx: target.x, ty: target.y, tz: target.z,
      color: colorFor(index),
      seed: Math.random() * Math.PI * 2,
      weight: .72 + Math.random() * .65
    }));
  }

  function applyTargets(targets, scatter = 0) {
    baseTargets = targets;
    particles.forEach((particle, index) => {
      const target = targets[index % targets.length];
      particle.tx = target.x + random(-scatter, scatter);
      particle.ty = target.y + random(-scatter, scatter);
      particle.tz = target.z + random(-scatter, scatter);
    });
  }

  function setShape(nextShape, announce = true) {
    if (!SHAPES.includes(nextShape)) return;
    shape = nextShape;
    shapeName.textContent = SHAPE_LABELS[shape];
    document.querySelectorAll(".shape-card").forEach(card => {
      const active = card.dataset.shape === shape;
      card.classList.toggle("active", active);
      card.setAttribute("aria-pressed", String(active));
    });
    mode = "formed";
    const targets = generateShape(shape);
    applyTargets(targets, Number(dispersionSlider.value) * .0025);
    if (announce) setStatus(`${SHAPE_LABELS[shape]} LOCKED`);
  }

  function setStatus(message) {
    statusMessage.textContent = message;
  }

  function burst() {
    transitionToken += 1;
    const token = transitionToken;
    mode = "burst";
    setStatus("MATTER BURST IN PROGRESS");
    const force = 1.2 + Number(dispersionSlider.value) / 55;
    particles.forEach(particle => {
      const length = Math.hypot(particle.x, particle.y, particle.z) || 1;
      particle.vx += particle.x / length * random(.026, .08) * force;
      particle.vy += particle.y / length * random(.026, .08) * force;
      particle.vz += particle.z / length * random(.026, .08) * force;
      particle.tx = random(-3.3, 3.3);
      particle.ty = random(-2.6, 2.6);
      particle.tz = random(-3.3, 3.3);
    });
    window.setTimeout(() => {
      if (token !== transitionToken) return;
      reform();
    }, 1050 / speedFactor());
  }

  function disperse() {
    transitionToken += 1;
    mode = "dispersed";
    const spread = 1.8 + Number(dispersionSlider.value) / 30;
    particles.forEach(particle => {
      particle.tx = random(-spread, spread);
      particle.ty = random(-spread * .72, spread * .72);
      particle.tz = random(-spread, spread);
      particle.vx += random(-.02, .02);
      particle.vy += random(-.02, .02);
      particle.vz += random(-.02, .02);
    });
    setStatus("PARTICLE FIELD DISPERSED");
  }

  function reform() {
    transitionToken += 1;
    mode = "formed";
    applyTargets(generateShape(shape), Number(dispersionSlider.value) * .0025);
    setStatus(`${SHAPE_LABELS[shape]} REFORMING`);
    window.setTimeout(() => {
      if (mode === "formed") setStatus("MATTER MATRIX STABLE");
    }, 900);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    width = Math.max(320, rect.width);
    height = Math.max(320, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function rotatePoint(point) {
    const cosY = Math.cos(rotationY);
    const sinY = Math.sin(rotationY);
    const cosX = Math.cos(rotationX);
    const sinX = Math.sin(rotationX);
    const x1 = point.x * cosY - point.z * sinY;
    const z1 = point.x * sinY + point.z * cosY;
    const y1 = point.y * cosX - z1 * sinX;
    const z2 = point.y * sinX + z1 * cosX;
    return { x: x1, y: y1, z: z2 };
  }

  function drawBackground(time) {
    if (!trails) ctx.clearRect(0, 0, width, height);
    else {
      ctx.fillStyle = "rgba(4, 1, 12, .17)";
      ctx.fillRect(0, 0, width, height);
    }
    const gradient = ctx.createRadialGradient(width * .5, height * .52, 10, width * .5, height * .52, Math.max(width, height) * .58);
    gradient.addColorStop(0, `rgba(101, 24, 185, ${.12 + Math.sin(time * .001) * .02})`);
    gradient.addColorStop(.48, "rgba(25, 8, 55, .06)");
    gradient.addColorStop(1, "rgba(2, 1, 8, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  function speedFactor() {
    return (Number(speedSlider.value) / 100) * accelerateMultiplier;
  }

  function formatSpeed(value) {
    return `${value.toFixed(2).replace(/0$/, "")}×`;
  }

  function updateAccelerate(time) {
    if (accelerateHeld) {
      const heldFor = Math.max(0, (time - accelerateHoldStart) / 1000);
      accelerateMultiplier = Math.min(ACCELERATE_CAP, 1 + ((ACCELERATE_CAP - 1) / 1.2) * heldFor);
    } else if (accelerateMultiplier > 1) {
      const elapsed = Math.max(0, (time - accelerateReleaseStart) / 1000);
      const eased = 1 + (accelerateReleaseFrom - 1) * Math.exp(-elapsed * 10);
      accelerateMultiplier = eased < 1.015 ? 1 : eased;
    }
  }

  function updateAndDraw(time, delta) {
    updateAccelerate(time);
    const animationSpeed = speedFactor();
    const particleScale = Number(sizeSlider.value) / 100;
    const brightness = Number(brightnessSlider.value) / 100;
    const step = Math.min(delta, 32) / 16.667;
    const spring = .012 * animationSpeed * step;
    const drag = Math.pow(.91, step);
    const baseScale = Math.min(width, height) * .155 * zoom;

    rotationX += (targetRotationX - rotationX) * .14;
    rotationY += (targetRotationY - rotationY) * .14;
    zoom += (targetZoom - zoom) * .12;
    if (autoRotate && !dragging) {
      targetRotationY += .0042 * animationSpeed * step;
      targetRotationX = -0.25 + Math.sin(time * .00031) * .12;
    }

    const renderList = [];
    particles.forEach((particle, index) => {
      const pulse = mode === "dispersed" ? Math.sin(time * .0018 + particle.seed) * .003 : 0;
      particle.vx += (particle.tx - particle.x) * spring + pulse;
      particle.vy += (particle.ty - particle.y) * spring + pulse * .7;
      particle.vz += (particle.tz - particle.z) * spring - pulse;
      particle.vx *= drag;
      particle.vy *= drag;
      particle.vz *= drag;
      particle.x += particle.vx * step;
      particle.y += particle.vy * step;
      particle.z += particle.vz * step;

      const rotated = rotatePoint(particle);
      const camera = 5.9;
      const depth = camera / (camera + rotated.z);
      renderList.push({
        x: width * .5 + rotated.x * baseScale * depth,
        y: height * .48 + rotated.y * baseScale * depth,
        z: rotated.z,
        radius: clamp((2.25 + depth * 2.8) * particleScale * particle.weight, 1.1, 8.5),
        color: particle.color,
        shine: index % 17 === 0
      });
    });

    renderList.sort((a, b) => b.z - a.z);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = clamp(brightness, .15, 1.2);
    renderList.forEach(dot => {
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
      ctx.fillStyle = dot.color;
      ctx.shadowColor = dot.color;
      ctx.shadowBlur = dot.radius * (0.55 + brightness * 1.15);
      ctx.fill();
      if (dot.shine && dot.radius > 2.3) {
        ctx.beginPath();
        ctx.arc(dot.x - dot.radius * .28, dot.y - dot.radius * .3, dot.radius * .22, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${Math.min(.72, .28 + brightness * .32)})`;
        ctx.shadowBlur = 0;
        ctx.fill();
      }
    });
    ctx.restore();
    const readout = formatSpeed(speedFactor());
    if (speedReadout.textContent !== readout) speedReadout.textContent = readout;
  }

  function frame(time) {
    const delta = time - lastTime;
    lastTime = time;
    drawBackground(time);
    updateAndDraw(time, delta);
    requestAnimationFrame(frame);
  }

  function updateSliders() {
    const dispersion = Number(dispersionSlider.value);
    const speed = Number(speedSlider.value) / 100;
    const effectiveSpeed = speedFactor();
    const size = Number(sizeSlider.value);
    const brightness = Number(brightnessSlider.value);
    dispersionOutput.value = `${dispersion}%`;
    speedOutput.value = formatSpeed(speed);
    sizeOutput.value = `${size}%`;
    brightnessOutput.value = `${brightness}%`;
    dispersionReadout.textContent = `${dispersion}%`;
    speedReadout.textContent = formatSpeed(effectiveSpeed);
    if (mode === "formed") applyTargets(baseTargets, dispersion * .0025);
  }

  function toggleButton(button, active, on = "ON", off = "OFF") {
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
    button.querySelector("b").textContent = active ? on : off;
  }

  function renderThumbnail(canvasElement, shapeType) {
    const context = canvasElement.getContext("2d");
    const points = generateShape(shapeType, 220);
    const w = canvasElement.width;
    const h = canvasElement.height;
    context.clearRect(0, 0, w, h);
    context.globalCompositeOperation = "lighter";
    points.forEach((point, index) => {
      const rotated = (() => {
        const y = .55;
        const x = -.2;
        const x1 = point.x * Math.cos(y) - point.z * Math.sin(y);
        const z1 = point.x * Math.sin(y) + point.z * Math.cos(y);
        return { x: x1, y: point.y * Math.cos(x) - z1 * Math.sin(x), z: point.y * Math.sin(x) + z1 * Math.cos(x) };
      })();
      const depth = 4.5 / (4.5 + rotated.z);
      const px = w / 2 + rotated.x * 25 * depth;
      const py = h / 2 + rotated.y * 25 * depth;
      const r = 1.2 + depth * .7;
      context.beginPath();
      context.arc(px, py, r, 0, Math.PI * 2);
      context.fillStyle = colorFor(index);
      context.shadowColor = context.fillStyle;
      context.shadowBlur = 4;
      context.fill();
    });
  }

  document.querySelectorAll(".shape-card").forEach(card => {
    renderThumbnail(card.querySelector("canvas"), card.dataset.shape);
    card.addEventListener("click", () => setShape(card.dataset.shape));
  });

  document.querySelector("#burstBtn").addEventListener("click", burst);
  document.querySelector("#disperseBtn").addEventListener("click", disperse);
  document.querySelector("#reformBtn").addEventListener("click", reform);
  document.querySelectorAll("[data-action]").forEach(button => {
    button.addEventListener("click", () => ({ burst, disperse, reform })[button.dataset.action]());
  });

  [dispersionSlider, speedSlider, sizeSlider, brightnessSlider].forEach(slider => slider.addEventListener("input", updateSliders));
  autoRotateBtn.addEventListener("click", () => {
    autoRotate = !autoRotate;
    toggleButton(autoRotateBtn, autoRotate);
    setStatus(autoRotate ? "AUTO ROTATION ENABLED" : "AUTO ROTATION PAUSED");
  });
  trailBtn.addEventListener("click", () => {
    trails = !trails;
    toggleButton(trailBtn, trails);
    setStatus(trails ? "LIGHT TRAILS ENABLED" : "LIGHT TRAILS DISABLED");
  });
  function syncAccelerateHeld() {
    const held = acceleratePointerHeld || accelerateKeyHeld;
    if (held === accelerateHeld) return;
    const now = performance.now();
    if (held) {
      const rampPerSecond = (ACCELERATE_CAP - 1) / 1.2;
      accelerateHoldStart = now - Math.max(0, (accelerateMultiplier - 1) / rampPerSecond) * 1000;
    } else {
      accelerateReleaseFrom = accelerateMultiplier;
      accelerateReleaseStart = now;
    }
    accelerateHeld = held;
    accelerateBtn.classList.toggle("active", held);
    accelerateBtn.setAttribute("aria-pressed", String(held));
    setStatus(held ? "PARTICLE ACCELERATOR ENGAGED" : "PARTICLE ACCELERATOR DISENGAGED");
  }

  function beginAccelerate(event) {
    if (event.isPrimary === false) return;
    if (typeof event.button === "number" && event.button !== 0) return;
    event.preventDefault();
    acceleratePointerId = event.pointerId;
    try { accelerateBtn.setPointerCapture(event.pointerId); } catch (error) { /* synthetic or already released */ }
    acceleratePointerHeld = true;
    syncAccelerateHeld();
  }

  function endAccelerate(event) {
    if (acceleratePointerId !== null && event && event.pointerId !== acceleratePointerId) return;
    if (event && accelerateBtn.hasPointerCapture(event.pointerId)) {
      try { accelerateBtn.releasePointerCapture(event.pointerId); } catch (error) { /* capture already lost */ }
    }
    acceleratePointerId = null;
    acceleratePointerHeld = false;
    syncAccelerateHeld();
  }

  accelerateBtn.addEventListener("pointerdown", beginAccelerate);
  accelerateBtn.addEventListener("pointerup", endAccelerate);
  accelerateBtn.addEventListener("pointercancel", endAccelerate);
  accelerateBtn.addEventListener("pointerleave", event => {
    if (!accelerateBtn.hasPointerCapture(event.pointerId)) endAccelerate(event);
  });
  accelerateBtn.addEventListener("lostpointercapture", event => {
    if (acceleratePointerId !== null && event.pointerId === acceleratePointerId) endAccelerate(event);
  });
  accelerateBtn.addEventListener("contextmenu", event => event.preventDefault());
  accelerateBtn.addEventListener("selectstart", event => event.preventDefault());

  canvas.addEventListener("pointerdown", event => {
    dragging = true;
    lastPointer = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", event => {
    if (!dragging) return;
    const dx = event.clientX - lastPointer.x;
    const dy = event.clientY - lastPointer.y;
    targetRotationY += dx * .008;
    targetRotationX = clamp(targetRotationX + dy * .008, -1.45, 1.45);
    lastPointer = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener("pointerup", event => {
    dragging = false;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointercancel", () => { dragging = false; });
  canvas.addEventListener("wheel", event => {
    event.preventDefault();
    targetZoom = clamp(targetZoom * Math.exp(-event.deltaY * .001), .58, 1.75);
    setStatus(`ZOOM ${Math.round(targetZoom * 100)}%`);
  }, { passive: false });

  window.addEventListener("keydown", event => {
    if (event.code === "Space") {
      event.preventDefault();
      burst();
    }
    if (/^Digit[1-6]$/.test(event.code)) setShape(SHAPES[Number(event.code.slice(-1)) - 1]);
    if (event.key.toLowerCase() === "a") autoRotateBtn.click();
    if (event.key.toLowerCase() === "e" && !event.repeat && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      accelerateKeyHeld = true;
      syncAccelerateHeld();
    }
  });
  window.addEventListener("keyup", event => {
    if (event.key.toLowerCase() !== "e") return;
    accelerateKeyHeld = false;
    syncAccelerateHeld();
  });
  window.addEventListener("blur", () => {
    accelerateKeyHeld = false;
    acceleratePointerHeld = false;
    acceleratePointerId = null;
    syncAccelerateHeld();
  });

  window.addEventListener("resize", resize);
  setupParticles();
  updateSliders();
  resize();
  requestAnimationFrame(frame);

  window.ParticleForge = Object.freeze({
    burst,
    disperse,
    reform,
    setShape,
    getState: () => ({
      shape,
      mode,
      particleCount: particles.length,
      autoRotate,
      trails,
      accelerating: accelerateHeld,
      accelerateMultiplier,
      speed: speedFactor(),
      brightness: Number(brightnessSlider.value)
    })
  });
})();
