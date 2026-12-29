const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const pressureValueEl = document.getElementById("pressureValue");
const pressureStatusEl = document.getElementById("pressureStatus");
const valveDownBtn = document.getElementById("valveDown");
const valveUpBtn = document.getElementById("valveUp");
const cureTimerEl = document.getElementById("cureTimer");
const lvlBtns = [
  document.getElementById("lvl1Btn"),
  document.getElementById("lvl2Btn"),
  document.getElementById("lvl3Btn"),
];

// --- Web Audio API Gameplay Sound Effects ---
let audioCtx = null;
function ensureAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

function playSFX(type) {
  ensureAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime;

  if (type === "step") {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(110 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.06);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  } else if (type === "valve") {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.08);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  } else if (type === "pulley") {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.linearRampToValueAtTime(210, now + 0.14);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  } else if (type === "alert") {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.setValueAtTime(587, now + 0.08);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  } else if (type === "blowout") {
    const bufferSize = audioCtx.sampleRate * 0.55;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audioCtx.sampleRate * 0.18));
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + 0.5);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    noise.connect(filter).connect(gain).connect(audioCtx.destination);
    noise.start(now);
  } else if (type === "victory") {
    const notes = [392, 493.88, 587.33, 783.99]; // G major Renaissance chord
    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.06, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.45);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.46);
    });
  }
}

const W = canvas.width;
const H = canvas.height;
const GROUND_Y = 520;

const keys = new Set();

const state = {
  paused: false,
  time: 0,
  lastTime: 0,
  pulleyDrop: 0.45, // 0 (top) to 1 (bottom)
  pulleyDir: 0,     // -1 up, 1 down, 0 idle
  activeDialogue: null, // { text, x, y, timer }
  pressure: 120,    // kPa (optimal: 100 - 140)
  blowoutTimer: 0,  // > 0 when a blowout just occurred
  shakeTimer: 0,    // screen shake duration
  steamParticles: [], // { x, y, vx, vy, life, maxLife, color }
  soundWaves: [],   // { x, y, r, maxR, alpha }
  stepTimer: 0,
  fadeAlpha: 1,     // smooth fade-in transition on level start
  level: {
    number: 1,
    unlocked: Number(localStorage.getItem("fresco_unlocked_level")) || 1,
    name: "Level 1: The Dome's First Coat",
    optimalHold: 0,      // seconds held in optimal band
    optimalTarget: 5,
    hoistUsed: false,    // toggled pulley safely
    blowoutOccurred: false,
    completed: false,
    failed: false,
    timeLeft: 0, // > 0 for timed levels (Level 3)
    showModal: false,
  },
  tanks: {
    stone: 0.72,    // 0..1
    barrel: 0.65,   // 0..1
    scaffold: 0.48, // 0..1
  },
};

// Animated technician character
const technician = {
  x: 210,
  y: GROUND_Y - 42,
  vx: 0,
  vy: 0,
  w: 20,
  h: 42,
  maxSpeed: 185,
  accel: 1200,
  friction: 10,
  facing: 1,
  isMoving: false,
  walkPhase: 0,
  moveTarget: null, // { x, y, interactSentry?: sentry }
};

// Interactive sentries patrolling / guarding the site
const sentries = [
  {
    x: 470,
    y: GROUND_Y - 44,
    minX: 430,
    maxX: 540,
    speed: 38,
    dir: 1,
    pauseTimer: 0,
    alertState: "patrol", // "patrol" | "investigate" | "alert"
    investigateX: null,
    alertTimer: 0,
    suspicion: 0,         // 0..100
    hearingRadius: 165,
    name: "Sentry Lorenzo",
    lines: [
      "The lime plaster on the east wall is curing well.",
      "Keep the water tanks topped up—the masons need fresh mortar.",
      "Check the manometer pressure before hoisting the next bucket.",
    ],
    lineIndex: 0,
  },
  {
    x: 740,
    y: GROUND_Y - 44,
    minX: 660,
    maxX: 820,
    speed: 32,
    dir: -1,
    pauseTimer: 0,
    alertState: "patrol",
    investigateX: null,
    alertTimer: 0,
    suspicion: 0,
    hearingRadius: 165,
    name: "Sentry Matteo",
    lines: [
      "Scaffolds are sturdy, but watch your step on the upper planks.",
      "Master Brunelleschi's ribs hold the dome true!",
      "No unauthorized visitors near the frescoes.",
    ],
    lineIndex: 0,
  },
];

// Floating sunlit dust motes
const dustMotes = Array.from({ length: 42 }, () => ({
  x: Math.random() * W,
  y: 80 + Math.random() * (GROUND_Y - 100),
  r: 0.8 + Math.random() * 1.6,
  vx: 6 + Math.random() * 10,
  vy: -3 + Math.random() * 6,
  alpha: 0.15 + Math.random() * 0.35,
}));

// Deterministic plaster patches with moisture (1 = wet, 0 = cured)
const plasterPatches = [
  { x: 145, y: 375, w: 62, h: 38, moisture: 1.0, rate: 0.032 },
  { x: 255, y: 420, w: 48, h: 30, moisture: 0.85, rate: 0.036 },
  { x: 420, y: 365, w: 74, h: 42, moisture: 0.95, rate: 0.028 },
  { x: 560, y: 430, w: 58, h: 34, moisture: 0.9, rate: 0.034 },
  { x: 710, y: 380, w: 64, h: 44, moisture: 1.0, rate: 0.03 },
  { x: 785, y: 445, w: 45, h: 28, moisture: 0.8, rate: 0.038 },
];

function emitSound(x, y, maxR, isLoud = false) {
  state.soundWaves.push({ x, y, r: 8, maxR, alpha: isLoud ? 0.85 : 0.45, isLoud });

  for (const s of sentries) {
    const dist = Math.hypot(s.x - x, s.y - y);
    const effectiveRange = maxR + s.hearingRadius * 0.45;
    if (dist <= effectiveRange) {
      const proximity = 1 - dist / effectiveRange;
      const gain = isLoud ? 100 : Math.round(28 + proximity * 42);
      s.suspicion = Math.min(100, s.suspicion + gain);
      s.investigateX = Math.max(110, Math.min(W - 110, x));
      s.pauseTimer = 0;

      if (s.suspicion >= 75) {
        if (s.alertState !== "alert") playSFX("alert");
        s.alertState = "alert";
        s.alertTimer = 5.0;
        // Coordinate with nearby sentries
        for (const peer of sentries) {
          if (peer !== s && Math.hypot(peer.x - s.x, peer.y - s.y) < 260) {
            peer.suspicion = Math.max(peer.suspicion, 55);
            peer.investigateX = s.investigateX;
            peer.alertState = "investigate";
            peer.alertTimer = 3.5;
          }
        }
      } else if (s.suspicion >= 30) {
        if (s.alertState === "patrol") playSFX("alert");
        s.alertState = "investigate";
        s.alertTimer = 3.2;
      }
    }
  }
}

function adjustPressure(delta) {
  state.pressure = Math.max(60, Math.min(180, state.pressure + delta));
  emitSound(462, GROUND_Y - 58, 120, false);
  // Update sound waves
  for (let i = state.soundWaves.length - 1; i >= 0; i--) {
    const sw = state.soundWaves[i];
    sw.r += (sw.isLoud ? 240 : 140) * dt;
    sw.alpha = Math.max(0, (1 - sw.r / sw.maxR) * (sw.isLoud ? 0.8 : 0.45));
    if (sw.r >= sw.maxR) state.soundWaves.splice(i, 1);
  }

  // Update lime plaster drying & countdown
  const dryMult = state.pressure < 100 ? 0.45 : state.pressure > 140 ? 1.45 : 1.0;
  let maxRemaining = 0;
  for (const p of plasterPatches) {
    if (p.moisture > 0) {
      p.moisture = Math.max(0, p.moisture - p.rate * dryMult * dt);
      const secLeft = p.moisture / (p.rate * dryMult);
      if (secLeft > maxRemaining) maxRemaining = secLeft;
    }
  }
  cureTimerEl.textContent = maxRemaining > 0 ? `Cure: ${Math.ceil(maxRemaining)}s` : "Cured!";

  // Update Level challenges & timed countdown
  const optMin = state.level.number === 3 ? 110 : state.level.number === 2 ? 105 : 100;
  const optMax = state.level.number === 3 ? 130 : state.level.number === 2 ? 135 : 140;
  if (!state.level.completed && !state.level.failed) {
    if (state.level.number === 3) {
      state.level.timeLeft = Math.max(0, state.level.timeLeft - dt);
      if (state.level.timeLeft <= 0) {
        state.level.failed = true;
        state.level.showModal = true;
        playSFX("blowout");
      }
    }
    if (state.pressure >= optMin && state.pressure <= optMax) {
      state.level.optimalHold = Math.min(state.level.optimalTarget, state.level.optimalHold + dt);
    }
    const allCured = maxRemaining === 0;
    if (state.level.optimalHold >= state.level.optimalTarget && state.level.hoistUsed && allCured) {
      state.level.completed = true;
      state.level.showModal = true;
      if (state.level.number < 3 && state.level.unlocked < state.level.number + 1) {
        state.level.unlocked = state.level.number + 1;
        localStorage.setItem("fresco_unlocked_level", String(state.level.unlocked));
        updateLevelButtons();
      }
      playSFX("victory");
    }
  }

  updatePressureHUD();
  updateLevelButtons();
}

function updatePressureHUD() {
  if (state.blowoutTimer > 0) {
    pressureValueEl.textContent = Math.round(state.pressure);
    pressureStatusEl.textContent = "BLOWOUT!";
    pressureStatusEl.className = "status-badge blowout";
    return;
  }
  const p = Math.round(state.pressure);
  pressureValueEl.textContent = p;
  if (p < 100) {
    pressureStatusEl.textContent = "Low";
    pressureStatusEl.className = "status-badge low";
  } else if (p >= 165) {
    pressureStatusEl.textContent = "CRITICAL";
    pressureStatusEl.className = "status-badge high";
  } else if (p > 140) {
    pressureStatusEl.textContent = "High";
    pressureStatusEl.className = "status-badge high";
  } else {
    pressureStatusEl.textContent = "Optimal";
    pressureStatusEl.className = "status-badge optimal";
  }
}

valveDownBtn.addEventListener("click", () => adjustPressure(-10));
valveUpBtn.addEventListener("click", () => adjustPressure(10));

function updateLevelButtons() {
  lvlBtns.forEach((btn, idx) => {
    const num = idx + 1;
    const isUnlocked = num <= state.level.unlocked;
    btn.disabled = !isUnlocked;
    btn.textContent = isUnlocked ? `L${num}` : `L${num} 🔒`;
    btn.classList.toggle("active", num === state.level.number);
  });
}

lvlBtns.forEach((btn, idx) => {
  btn.addEventListener("click", () => {
    const num = idx + 1;
    if (num <= state.level.unlocked) resetLevel(num);
  });
});

updateLevelButtons();

window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "p") {
    state.paused = !state.paused;
    return;
  }
  if (k === " ") {
    e.preventDefault();
    state.pulleyDir = state.pulleyDir === 0 ? (state.pulleyDrop > 0.5 ? -1 : 1) : -state.pulleyDir;
    if (state.pressure >= 95) state.level.hoistUsed = true;
    playSFX("pulley");
  }
  if (k === "e") {
    interactWithNearestSentry();
  }
  if (k === "q") adjustPressure(-8);
  if (k === "r") adjustPressure(8);
  if (k === "enter" && state.level.showModal) resetLevel(state.level.number);
  if (k === "n" && state.level.showModal && state.level.completed && state.level.number < 3) {
    resetLevel(state.level.number + 1);
  }
  if (k === "c" && state.level.showModal && !state.level.failed) state.level.showModal = false;
  keys.add(k);
});

function resetLevel(levelNum = 1) {
  state.fadeAlpha = 1;
  state.pressure = levelNum === 3 ? 158 : levelNum === 2 ? 148 : 120;
  state.blowoutTimer = 0;
  state.shakeTimer = 0;
  state.level.number = levelNum;
  state.level.name =
    levelNum === 3
      ? "Level 3: The Final Cupola"
      : levelNum === 2
      ? "Level 2: The High Dome Surge"
      : "Level 1: The Dome's First Coat";
  state.level.optimalTarget = levelNum === 3 ? 10 : levelNum === 2 ? 8 : 5;
  state.level.optimalHold = 0;
  state.level.hoistUsed = false;
  state.level.blowoutOccurred = false;
  state.level.completed = false;
  state.level.failed = false;
  state.level.timeLeft = levelNum === 3 ? 45 : 0;
  state.level.showModal = false;
  for (const p of plasterPatches) {
    p.moisture = 1.0;
  }
  for (const s of sentries) {
    s.hearingRadius = levelNum === 3 ? 240 : levelNum === 2 ? 210 : 165;
    s.speed = levelNum === 3 ? 60 : levelNum === 2 ? 48 : 35;
    s.alertState = "patrol";
    s.investigateX = null;
    s.suspicion = 0;
  }
  updatePressureHUD();
  updateLevelButtons();
}

function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * W,
    y: ((e.clientY - rect.top) / rect.height) * H,
  };
}

function getSentryAt(x, y) {
  for (const s of sentries) {
    if (x >= s.x - 10 && x <= s.x + 30 && y >= s.y - 16 && y <= s.y + 48) {
      return s;
    }
  }
  return null;
}

function isPulleyAt(x, y) {
  const ropeEndY = 255 + 25 + state.pulleyDrop * 210;
  return x >= 295 && x <= 335 && y >= 245 && y <= ropeEndY + 25;
}

function isManometerAt(x, y) {
  return Math.hypot(x - 462, y - (GROUND_Y - 58)) <= 24;
}

canvas.addEventListener("mousemove", (e) => {
  const pos = getCanvasCoords(e);
  const hoverInteractive = Boolean(
    getSentryAt(pos.x, pos.y) || isPulleyAt(pos.x, pos.y) || isManometerAt(pos.x, pos.y)
  );
  canvas.style.cursor = hoverInteractive ? "pointer" : "default";
});

canvas.addEventListener("mousedown", (e) => {
  if (state.paused) return;
  const pos = getCanvasCoords(e);

  // 0. Click on manometer gauge to cycle/balance pressure
  if (isManometerAt(pos.x, pos.y)) {
    adjustPressure(pos.x < 462 ? -10 : 10);
    return;
  }

  // 1. Click on pulley / bucket to hoist
  if (isPulleyAt(pos.x, pos.y)) {
    state.pulleyDir = state.pulleyDir === 0 ? (state.pulleyDrop > 0.5 ? -1 : 1) : -state.pulleyDir;
    return;
  }

  // 2. Click on sentry to interact (walk up if too far)
  const clickedSentry = getSentryAt(pos.x, pos.y);
  if (clickedSentry) {
    const dist = Math.hypot(technician.x - clickedSentry.x, technician.y - clickedSentry.y);
    if (dist < 75) {
      interactWithSentry(clickedSentry);
    } else {
      technician.moveTarget = {
        x: clickedSentry.x + (technician.x < clickedSentry.x ? -36 : 36),
        y: clickedSentry.y,
        interactSentry: clickedSentry,
      };
    }
    return;
  }

  // 3. Click anywhere in walkable area to move there
  technician.moveTarget = {
    x: Math.max(40, Math.min(W - 60, pos.x - technician.w / 2)),
    y: Math.max(250, Math.min(GROUND_Y - technician.h, pos.y - technician.h)),
  };
});

function interactWithNearestSentry() {
  const nearest = getNearestSentry();
  if (nearest) interactWithSentry(nearest);
}

function interactWithSentry(sentry) {
  const line = sentry.lines[sentry.lineIndex];
  sentry.lineIndex = (sentry.lineIndex + 1) % sentry.lines.length;
  sentry.pauseTimer = 3.5;
  state.activeDialogue = {
    speaker: sentry.name,
    text: line,
    x: sentry.x,
    y: sentry.y - 18,
    timer: 3.5,
  };
}

function getNearestSentry() {
  let best = null;
  let bestDist = 75;
  for (const s of sentries) {
    const dist = Math.hypot(technician.x - s.x, technician.y - s.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = s;
    }
  }
  return best;
}

window.addEventListener("keyup", (e) => {
  keys.delete(e.key.toLowerCase());
});

function update(dt) {
  if (state.paused) return;
  state.time += dt;
  if (state.fadeAlpha > 0) {
    state.fadeAlpha = Math.max(0, state.fadeAlpha - dt * 2.2);
  }

  // Move technician (smooth acceleration + friction, or click-to-move)
  let ix = 0;
  let iy = 0;
  if (keys.has("arrowleft") || keys.has("a")) ix -= 1;
  if (keys.has("arrowright") || keys.has("d")) ix += 1;
  if (keys.has("arrowup") || keys.has("w")) iy -= 1;
  if (keys.has("arrowdown") || keys.has("s")) iy += 1;

  if (ix !== 0 || iy !== 0) {
    technician.moveTarget = null;
    const len = Math.hypot(ix, iy);
    ix /= len;
    iy /= len;
    technician.vx += ix * technician.accel * dt;
    technician.vy += iy * technician.accel * dt;
  } else if (technician.moveTarget) {
    const dx = technician.moveTarget.x - technician.x;
    const dy = technician.moveTarget.y - technician.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 6) {
      const targetSentry = technician.moveTarget.interactSentry;
      technician.moveTarget = null;
      if (targetSentry) interactWithSentry(targetSentry);
    } else {
      technician.vx += (dx / dist) * technician.accel * dt;
      technician.vy += (dy / dist) * technician.accel * dt;
    }
  } else {
    const damp = Math.exp(-technician.friction * dt);
    technician.vx *= damp;
    technician.vy *= damp;
  }

  // Clamp velocity
  const speed = Math.hypot(technician.vx, technician.vy);
  if (speed > technician.maxSpeed) {
    technician.vx = (technician.vx / speed) * technician.maxSpeed;
    technician.vy = (technician.vy / speed) * technician.maxSpeed;
  }

  technician.isMoving = speed > 12;
  if (Math.abs(technician.vx) > 8) {
    technician.facing = technician.vx > 0 ? 1 : -1;
  }
  if (technician.isMoving) {
    technician.walkPhase += dt * (6 + (speed / technician.maxSpeed) * 6);
    state.stepTimer -= dt;
    if (state.stepTimer <= 0) {
      state.stepTimer = 0.42;
      emitSound(technician.x + technician.w / 2, technician.y + technician.h, 75, false);
      playSFX("step");
    }
  } else {
    state.stepTimer = 0.1;
  }

  technician.x += technician.vx * dt;
  technician.y += technician.vy * dt;

  technician.x = Math.max(40, Math.min(W - 60, technician.x));
  technician.y = Math.max(250, Math.min(GROUND_Y - technician.h, technician.y));

  // Update sentries patrol & sound investigation
  for (const s of sentries) {
    // Decay suspicion when not actively alerted
    if (s.alertTimer > 0) {
      s.alertTimer -= dt;
      if (s.alertTimer <= 0) {
        s.alertState = "patrol";
        s.investigateX = null;
      }
    } else if (s.suspicion > 0) {
      s.suspicion = Math.max(0, s.suspicion - 18 * dt);
    }

    if (s.alertState !== "patrol" && s.investigateX !== null) {
      const dx = s.investigateX - s.x;
      if (Math.abs(dx) > 6) {
        s.dir = dx > 0 ? 1 : -1;
        const moveSpd = s.alertState === "alert" ? s.speed * 2.1 : s.speed * 1.4;
        s.x += s.dir * moveSpd * dt;
      }
      continue;
    }

    if (s.pauseTimer > 0) {
      s.pauseTimer -= dt;
      continue;
    }
    s.x += s.dir * s.speed * dt;
    if (s.x <= s.minX) {
      s.x = s.minX;
      s.dir = 1;
      s.pauseTimer = 1.2;
    } else if (s.x >= s.maxX) {
      s.x = s.maxX;
      s.dir = -1;
      s.pauseTimer = 1.2;
    }
  }

  if (state.activeDialogue) {
    state.activeDialogue.timer -= dt;
    if (state.activeDialogue.timer <= 0) {
      state.activeDialogue = null;
    }
  }

  // Update pulley hoist
  if (state.pulleyDir !== 0) {
    state.pulleyDrop += state.pulleyDir * 0.35 * dt;
    if (state.pulleyDrop <= 0.12) {
      state.pulleyDrop = 0.12;
      state.pulleyDir = 0;
    } else if (state.pulleyDrop >= 0.92) {
      state.pulleyDrop = 0.92;
      state.pulleyDir = 0;
    }
  }

  // Linked tank & pressure mechanics
  const targetHead = (state.pressure - 60) / 120; // 0..1
  const flowRate = 0.45 * dt;

  // Stone tank <-> Wooden barrel equalization
  const diffSB = state.tanks.stone - state.tanks.barrel;
  state.tanks.stone -= diffSB * flowRate;
  state.tanks.barrel += diffSB * flowRate;

  // Wooden barrel <-> Scaffold tub (driven by pressure head)
  const scaffoldTarget = Math.max(0.1, Math.min(0.95, targetHead * 0.85 + state.tanks.barrel * 0.15));
  state.tanks.scaffold += (scaffoldTarget - state.tanks.scaffold) * flowRate * 1.4;

  // Realistic hydraulic pressure changes (surges + pulley load)
  const surgeMult = state.level.number === 3 ? 6.5 : state.level.number === 2 ? 4.8 : 2.8;
  const surge = (Math.sin(state.time * 0.45) + Math.sin(state.time * 1.15) * 0.6) * surgeMult;
  const pulleyLoad = state.pulleyDir * -3.5; // hoisting draws pressure, lowering adds
  if (state.blowoutTimer > 0) {
    state.blowoutTimer -= dt;
    state.pressure += (92 - state.pressure) * 1.5 * dt;
  } else {
    state.pressure += (surge + pulleyLoad) * dt;
    state.pressure = Math.max(60, Math.min(180, state.pressure));

    // Critical steam hiss particles (>= 160 kPa)
    if (state.pressure >= 160 && Math.random() < 0.45) {
      state.steamParticles.push({
        x: 462 + (Math.random() - 0.5) * 12,
        y: GROUND_Y - 76,
        vx: (Math.random() - 0.5) * 35,
        vy: -30 - Math.random() * 40,
        life: 0.7,
        maxLife: 0.7,
        color: "rgba(240, 235, 225, 0.75)",
      });
    }

    // Blowout condition (>= 176 kPa)
    if (state.pressure >= 176) {
      state.blowoutTimer = 3.2;
      state.shakeTimer = 0.65;
      state.pressure = 88;
      state.level.blowoutOccurred = true;
      emitSound(462, GROUND_Y - 58, 280, true);
      playSFX("blowout");
      for (let i = 0; i < 36; i++) {
        const angle = -Math.PI * Math.random();
        const spd = 60 + Math.random() * 140;
        state.steamParticles.push({
          x: 462,
          y: GROUND_Y - 58,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          life: 1.1,
          maxLife: 1.1,
          color: i % 2 === 0 ? "rgba(235, 225, 210, 0.9)" : "rgba(135, 181, 176, 0.9)",
        });
      }
    }
  }

  if (state.shakeTimer > 0) {
    state.shakeTimer = Math.max(0, state.shakeTimer - dt);
  }

  // Update steam / blowout particles
  for (let i = state.steamParticles.length - 1; i >= 0; i--) {
    const pt = state.steamParticles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 90 * dt;
    pt.life -= dt;
    if (pt.life <= 0) state.steamParticles.splice(i, 1);
  }

  // Update sound waves
  for (let i = state.soundWaves.length - 1; i >= 0; i--) {
    const sw = state.soundWaves[i];
    sw.r += (sw.isLoud ? 240 : 140) * dt;
    sw.alpha = Math.max(0, (1 - sw.r / sw.maxR) * (sw.isLoud ? 0.8 : 0.45));
    if (sw.r >= sw.maxR) state.soundWaves.splice(i, 1);
  }

  // Update lime plaster drying & countdown
  const dryMult = state.pressure < 100 ? 0.45 : state.pressure > 140 ? 1.45 : 1.0;
  let maxRemaining = 0;
  for (const p of plasterPatches) {
    if (p.moisture > 0) {
      p.moisture = Math.max(0, p.moisture - p.rate * dryMult * dt);
      const secLeft = p.moisture / (p.rate * dryMult);
      if (secLeft > maxRemaining) maxRemaining = secLeft;
    }
  }
  cureTimerEl.textContent = maxRemaining > 0 ? `Cure: ${Math.ceil(maxRemaining)}s` : "Cured!";

  // Update Level challenges & timed countdown
  const optMin = state.level.number === 3 ? 110 : state.level.number === 2 ? 105 : 100;
  const optMax = state.level.number === 3 ? 130 : state.level.number === 2 ? 135 : 140;
  if (!state.level.completed && !state.level.failed) {
    if (state.level.number === 3) {
      state.level.timeLeft = Math.max(0, state.level.timeLeft - dt);
      if (state.level.timeLeft <= 0) {
        state.level.failed = true;
        state.level.showModal = true;
        playSFX("blowout");
      }
    }
    if (state.pressure >= optMin && state.pressure <= optMax) {
      state.level.optimalHold = Math.min(state.level.optimalTarget, state.level.optimalHold + dt);
    }
    const allCured = maxRemaining === 0;
    if (state.level.optimalHold >= state.level.optimalTarget && state.level.hoistUsed && allCured) {
      state.level.completed = true;
      state.level.showModal = true;
      if (state.level.number < 3 && state.level.unlocked < state.level.number + 1) {
        state.level.unlocked = state.level.number + 1;
        localStorage.setItem("fresco_unlocked_level", String(state.level.unlocked));
        updateLevelButtons();
      }
      playSFX("victory");
    }
  }

  updatePressureHUD();

  // Update dust motes
  for (const m of dustMotes) {
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    if (m.x > W + 10) m.x = -10;
    if (m.y < 60) m.y = GROUND_Y - 20;
    if (m.y > GROUND_Y - 15) m.y = 70;
  }
}

function drawSky() {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, "#3b5978");
  sky.addColorStop(0.55, "#879cb0");
  sky.addColorStop(0.85, "#d8b894");
  sky.addColorStop(1, "#e7cca8");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y);

  // Warm golden sun glow on upper left
  const sun = ctx.createRadialGradient(170, 110, 10, 170, 110, 220);
  sun.addColorStop(0, "rgba(255, 236, 185, 0.55)");
  sun.addColorStop(1, "rgba(255, 220, 160, 0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, GROUND_Y);

  // Subtle diagonal sunbeams
  ctx.fillStyle = "rgba(255, 235, 190, 0.06)";
  ctx.beginPath();
  ctx.moveTo(120, 0);
  ctx.lineTo(250, 0);
  ctx.lineTo(520, GROUND_Y);
  ctx.lineTo(310, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Soft drifting clouds
  ctx.fillStyle = "rgba(255, 245, 230, 0.16)";
  for (let i = 0; i < 3; i++) {
    const cx = ((state.time * (6 + i * 2) + i * 310) % (W + 180)) - 90;
    const cy = 65 + i * 38;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 55, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 28, cy - 6, 36, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant Tuscan hills
  ctx.fillStyle = "#8a8b7a";
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(180, 390, 390, 445);
  ctx.quadraticCurveTo(640, 385, W, 435);
  ctx.lineTo(W, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#6c7361";
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(220, 430, 480, 465);
  ctx.quadraticCurveTo(750, 420, W, 460);
  ctx.lineTo(W, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Distant Renaissance campanile (bell tower) & cypress silhouettes
  ctx.fillStyle = "#5a5c4e";
  ctx.fillRect(58, 355, 22, 165);
  ctx.beginPath();
  ctx.moveTo(55, 355);
  ctx.lineTo(69, 330);
  ctx.lineTo(83, 355);
  ctx.closePath();
  ctx.fill();

  const cypressXs = [32, 880, 912];
  for (const cx of cypressXs) {
    ctx.beginPath();
    ctx.ellipse(cx, 445, 9, 45, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRenaissanceDome() {
  const cx = W / 2;
  const drumTop = 215;
  const drumBottom = 315;
  const drumW = 360;
  const drumX = cx - drumW / 2;

  // --- Lantern at the crown ---
  const lanternY = 48;
  ctx.fillStyle = "#efe5d5";
  ctx.fillRect(cx - 18, lanternY + 18, 36, 32);
  // Lantern pillars
  ctx.fillStyle = "#c9baa3";
  for (let i = -14; i <= 14; i += 9) {
    ctx.fillRect(cx + i - 1.5, lanternY + 20, 3, 28);
  }
  // Lantern conical cap & cross
  ctx.beginPath();
  ctx.moveTo(cx - 22, lanternY + 18);
  ctx.lineTo(cx, lanternY);
  ctx.lineTo(cx + 22, lanternY + 18);
  ctx.closePath();
  ctx.fillStyle = "#d9cbb5";
  ctx.fill();
  ctx.strokeStyle = "#8a7964";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // --- Main Terracotta Dome ---
  const domeGrad = ctx.createLinearGradient(cx - 180, 90, cx + 180, drumTop);
  domeGrad.addColorStop(0, "#c86d44");
  domeGrad.addColorStop(0.45, "#b65833");
  domeGrad.addColorStop(1, "#853a20");

  ctx.beginPath();
  ctx.moveTo(drumX + 6, drumTop);
  ctx.bezierCurveTo(drumX + 10, 115, cx - 75, 86, cx - 22, 86);
  ctx.lineTo(cx + 22, 86);
  ctx.bezierCurveTo(cx + 75, 86, drumX + drumW - 10, 115, drumX + drumW - 6, drumTop);
  ctx.closePath();
  ctx.fillStyle = domeGrad;
  ctx.fill();

  // Subtle horizontal tile courses on dome
  ctx.strokeStyle = "rgba(70, 26, 12, 0.22)";
  ctx.lineWidth = 1;
  for (let y = 110; y < drumTop; y += 16) {
    const t = (y - 86) / (drumTop - 86);
    const halfSpan = 22 + Math.sin(t * Math.PI * 0.52) * (drumW / 2 - 28);
    ctx.beginPath();
    ctx.moveTo(cx - halfSpan, y);
    ctx.lineTo(cx + halfSpan, y);
    ctx.stroke();
  }

  // White marble ribs (Brunelleschi style)
  const ribOffsets = [-1, -0.62, -0.25, 0.25, 0.62, 1];
  for (const r of ribOffsets) {
    const baseX = cx + r * (drumW / 2 - 8);
    const topX = cx + r * 20;
    ctx.beginPath();
    ctx.moveTo(baseX, drumTop);
    ctx.quadraticCurveTo(cx + r * 145, 128, topX, 86);
    ctx.strokeStyle = r < 0 ? "#f2eadb" : "#d6c8b2";
    ctx.lineWidth = 5;
    ctx.stroke();
  }

  // --- Octagonal Drum / Tambour ---
  const drumGrad = ctx.createLinearGradient(drumX, 0, drumX + drumW, 0);
  drumGrad.addColorStop(0, "#e7dac3");
  drumGrad.addColorStop(0.6, "#d9c8ab");
  drumGrad.addColorStop(1, "#baa686");
  ctx.fillStyle = drumGrad;
  ctx.fillRect(drumX, drumTop, drumW, drumBottom - drumTop);

  // Cornice molding
  ctx.fillStyle = "#f0e5d1";
  ctx.fillRect(drumX - 8, drumTop - 6, drumW + 16, 10);
  ctx.fillStyle = "#9c8a70";
  ctx.fillRect(drumX - 8, drumTop + 4, drumW + 16, 3);

  // Drum pilasters & oculus windows
  const oculusCount = 5;
  for (let i = 0; i < oculusCount; i++) {
    const ox = drumX + 44 + i * ((drumW - 88) / (oculusCount - 1));
    const oy = drumTop + 52;

    // Stone frame
    ctx.beginPath();
    ctx.arc(ox, oy, 18, 0, Math.PI * 2);
    ctx.fillStyle = "#cbb89b";
    ctx.fill();

    // Dark interior
    ctx.beginPath();
    ctx.arc(ox, oy, 13, 0, Math.PI * 2);
    ctx.fillStyle = "#2b2520";
    ctx.fill();
  }
}

function drawPlasterWalls() {
  const wallTop = 315;
  const wallH = GROUND_Y - wallTop;
  const wallX = 95;
  const wallW = W - 190;

  // Main lime-plaster facade
  const wallGrad = ctx.createLinearGradient(wallX, wallTop, wallX + wallW, GROUND_Y);
  wallGrad.addColorStop(0, "#e6d6bc");
  wallGrad.addColorStop(0.65, "#d8c4a4");
  wallGrad.addColorStop(1, "#c2ab88");
  ctx.fillStyle = wallGrad;
  ctx.fillRect(wallX, wallTop, wallW, wallH);

  // Fresh (wet) & cured lime plaster patches
  for (const p of plasterPatches) {
    const m = p.moisture;
    // Wet plaster is darker/cooler; cured plaster is warm matte cream
    ctx.fillStyle = m > 0.05 ? `rgb(${Math.round(232 - m * 24)}, ${Math.round(220 - m * 20)}, ${Math.round(196 - m * 10)})` : "#ede2cc";
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.strokeStyle = "rgba(120, 98, 72, 0.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x, p.y, p.w, p.h);

    // Drying progress bar under wet patches
    if (m > 0) {
      ctx.fillStyle = "rgba(35, 28, 22, 0.45)";
      ctx.fillRect(p.x + 4, p.y + p.h - 6, p.w - 8, 3);
      ctx.fillStyle = "#87b5b0";
      ctx.fillRect(p.x + 4, p.y + p.h - 6, (p.w - 8) * (1 - m), 3);
    }
  }

  // Top stone cornice above plaster wall
  ctx.fillStyle = "#efe4d0";
  ctx.fillRect(wallX - 10, wallTop - 8, wallW + 20, 12);
  ctx.fillStyle = "#9c886c";
  ctx.fillRect(wallX - 10, wallTop + 4, wallW + 20, 4);

  // Classical pilasters dividing the plaster bays
  const pilasterXs = [wallX, wallX + 185, wallX + 385, wallX + 585, wallX + wallW - 22];
  for (const px of pilasterXs) {
    ctx.fillStyle = "#cfc0a6";
    ctx.fillRect(px, wallTop + 8, 22, wallH - 8);
    ctx.fillStyle = "#b5a284";
    ctx.fillRect(px + 16, wallTop + 8, 6, wallH - 8);
  }

  // Arched Renaissance windows / niches in plaster wall
  const archXs = [wallX + 102, wallX + 295, wallX + 495, wallX + 685];
  for (const ax of archXs) {
    const ay = wallTop + 72;
    ctx.fillStyle = "#3a2f27";
    ctx.beginPath();
    ctx.arc(ax, ay, 24, Math.PI, 0);
    ctx.lineTo(ax + 24, ay + 64);
    ctx.lineTo(ax - 24, ay + 64);
    ctx.closePath();
    ctx.fill();

    // Plaster architrave trim
    ctx.strokeStyle = "#f2e7d5";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawScaffolds() {
  const timber = "#7c5333";
  const timberDark = "#593921";
  const plank = "#a6784e";

  // Left & Right multi-tier wooden scaffold towers
  const towers = [
    { x: 118, w: 170, levels: [445, 365, 285] },
    { x: 672, w: 170, levels: [445, 365, 285] },
  ];

  for (const t of towers) {
    const poles = [t.x, t.x + t.w / 2, t.x + t.w];
    const topY = t.levels[t.levels.length - 1] - 32;

    // Vertical timber poles
    for (const px of poles) {
      ctx.fillStyle = timber;
      ctx.fillRect(px - 3, topY, 6, GROUND_Y - topY);
      ctx.fillStyle = timberDark;
      ctx.fillRect(px + 1, topY, 2, GROUND_Y - topY);
    }

    // Diagonal cross-bracing
    ctx.strokeStyle = timberDark;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < t.levels.length; i++) {
      const yBot = i === 0 ? GROUND_Y : t.levels[i - 1];
      const yTop = t.levels[i];
      ctx.beginPath();
      ctx.moveTo(t.x, yBot);
      ctx.lineTo(t.x + t.w / 2, yTop);
      ctx.moveTo(t.x + t.w / 2, yBot);
      ctx.lineTo(t.x + t.w, yTop);
      ctx.stroke();
    }

    // Horizontal plank walkways & guardrails
    for (const ly of t.levels) {
      ctx.fillStyle = plank;
      ctx.fillRect(t.x - 6, ly, t.w + 12, 7);
      ctx.fillStyle = timberDark;
      ctx.fillRect(t.x - 6, ly + 7, t.w + 12, 2);

      // Guardrail
      ctx.fillStyle = timber;
      ctx.fillRect(t.x, ly - 22, t.w, 3);
    }
  }

  // Pulley hoist beam on the left scaffold
  const beamY = 255;
  const pulleyX = 315;
  ctx.fillStyle = timberDark;
  ctx.fillRect(265, beamY, 62, 7);

  // Pulley wheel
  ctx.beginPath();
  ctx.arc(pulleyX, beamY + 11, 8, 0, Math.PI * 2);
  ctx.fillStyle = "#4d4a46";
  ctx.fill();
  ctx.strokeStyle = "#2b2825";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Rope & swinging plaster bucket
  const ropeEndY = beamY + 25 + state.pulleyDrop * 210;
  const sway = Math.sin(state.time * 2.1) * 3;
  ctx.strokeStyle = "#c9b38c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pulleyX, beamY + 11);
  ctx.lineTo(pulleyX + sway, ropeEndY);
  ctx.stroke();

  // Bucket
  const bx = pulleyX + sway - 11;
  const by = ropeEndY;
  ctx.fillStyle = "#6e472b";
  ctx.fillRect(bx, by, 22, 18);
  ctx.fillStyle = "#e8dfd1"; // lime plaster inside bucket
  ctx.fillRect(bx + 2, by + 1, 18, 4);
}

function drawTanks() {
  // --- Connecting Pipe Network ---
  const pipeColor = "#7a5e36";
  ctx.strokeStyle = pipeColor;
  ctx.lineWidth = 5;
  ctx.beginPath();
  // Stone tank -> Wooden barrel
  ctx.moveTo(440, GROUND_Y - 14);
  ctx.lineTo(555, GROUND_Y - 14);
  // Wooden barrel -> Scaffold tub riser
  ctx.moveTo(609, GROUND_Y - 18);
  ctx.lineTo(754, GROUND_Y - 18);
  ctx.lineTo(754, 445);
  ctx.stroke();

  // Animated flow pulses along the pipes
  const flowSpeed = 25 + ((state.pressure - 60) / 120) * 65;
  const pulseOffset = (state.time * flowSpeed) % 36;
  ctx.fillStyle = "rgba(155, 220, 215, 0.75)";
  for (let px = 448 + pulseOffset; px < 750; px += 36) {
    if (px < 550 || px > 612) {
      ctx.beginPath();
      ctx.arc(px, px < 550 ? GROUND_Y - 14 : GROUND_Y - 18, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 1. Large stone & lime-slaking tank on the ground left
  drawStoneTank(345, GROUND_Y - 46, 95, 46, "#87b5b0", state.tanks.stone);

  // 2. Wooden water/plaster barrel tank on the ground right
  drawWoodenTank(555, GROUND_Y - 52, 54, 52, "#7aa8a3", state.tanks.barrel);

  // 3. Smaller plaster mixing tub on the right scaffold first tier
  drawWoodenTank(735, 445 - 24, 38, 24, "#ece3d3", state.tanks.scaffold);
}

function drawStoneTank(x, y, w, h, liquidColor, level) {
  // Stone basin
  ctx.fillStyle = "#8c8376";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#a89e8f";
  ctx.fillRect(x - 4, y, w + 8, 7);

  // Shimmering lime-water surface scaled by level
  const shimmer = Math.sin(state.time * 3) * 1.5;
  const fillY = y + 7 + (1 - level) * 12;
  ctx.fillStyle = liquidColor;
  ctx.fillRect(x + 6, fillY, w - 12, Math.max(4, y + h - fillY - 6));
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  ctx.fillRect(x + 14 + shimmer, fillY + 2, 28, 2);
}

function drawWoodenTank(x, y, w, h, liquidColor, level) {
  // Wooden staves
  ctx.fillStyle = "#7a4e2d";
  ctx.fillRect(x, y, w, h);

  // Iron hoops
  ctx.fillStyle = "#363432";
  ctx.fillRect(x - 1, y + 6, w + 2, 4);
  ctx.fillRect(x - 1, y + h - 10, w + 2, 4);

  // Liquid/plaster level indicator near rim
  const rimY = y + 2 + (1 - level) * 6;
  ctx.fillStyle = liquidColor;
  ctx.fillRect(x + 4, rimY, w - 8, 5);
}

function drawGround() {
  const groundGrad = ctx.createLinearGradient(0, GROUND_Y, 0, H);
  groundGrad.addColorStop(0, "#7a6650");
  groundGrad.addColorStop(1, "#4a3c2e");
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);

  // Cobblestone / flagstone lines
  ctx.strokeStyle = "rgba(35, 26, 18, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(W, GROUND_Y);
  ctx.stroke();
}

function drawSentries() {
  const nearest = getNearestSentry();

  for (const s of sentries) {
    const stride = s.pauseTimer > 0 ? 0 : Math.sin(state.time * 6) * 3;
    const x = s.x;
    const y = s.y;

    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.beginPath();
    ctx.ellipse(x + 10, y + 44, 11, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cape
    ctx.fillStyle = "#6e1e26";
    ctx.fillRect(x + (s.dir > 0 ? 1 : 5), y + 13, 14, 20);

    // Armored breastplate
    ctx.fillStyle = "#8a929a";
    ctx.fillRect(x + 4, y + 12, 12, 16);

    // Animated legs
    ctx.fillStyle = "#2f2722";
    ctx.fillRect(x + 5 + stride, y + 28, 4, 14);
    ctx.fillRect(x + 11 - stride, y + 28, 4, 14);

    // Head & plumed helmet
    ctx.fillStyle = "#e2b89b";
    ctx.beginPath();
    ctx.arc(x + 10, y + 7, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#9aa2aa";
    ctx.beginPath();
    ctx.arc(x + 10, y + 5, 6.5, Math.PI, 0);
    ctx.fill();

    // Red plume
    ctx.fillStyle = "#b82935";
    ctx.fillRect(x + 7, y - 4, 6, 4);

    // Halberd
    const halberdX = x + (s.dir > 0 ? 18 : 2);
    ctx.strokeStyle = "#593921";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(halberdX, y + 42);
    ctx.lineTo(halberdX, y - 10);
    ctx.stroke();

    ctx.fillStyle = "#bcc4cc";
    ctx.beginPath();
    ctx.moveTo(halberdX, y - 16);
    ctx.lineTo(halberdX + s.dir * 6, y - 8);
    ctx.lineTo(halberdX, y - 4);
    ctx.closePath();
    ctx.fill();

    // Alert / Investigate icon (? or !) & suspicion bar
    if (s.alertState !== "patrol") {
      ctx.fillStyle = s.alertState === "alert" ? "#ff4d4d" : "#f5c26b";
      ctx.font = "bold 15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(s.alertState === "alert" ? "!" : "?", x + 10, y - 18);
    }
    if (s.suspicion > 5) {
      ctx.fillStyle = "rgba(22, 18, 16, 0.7)";
      ctx.fillRect(x - 4, y - 13, 28, 4);
      ctx.fillStyle = s.suspicion >= 75 ? "#ff4d4d" : "#f5c26b";
      ctx.fillRect(x - 4, y - 13, 28 * (s.suspicion / 100), 4);
    }

    // Interaction prompt [E]
    if (nearest === s && !state.activeDialogue) {
      ctx.fillStyle = "rgba(22, 18, 16, 0.85)";
      ctx.fillRect(x - 2, y - 30, 24, 18);
      ctx.strokeStyle = "#e7cca8";
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 2, y - 30, 24, 18);
      ctx.fillStyle = "#f3ead8";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("E", x + 10, y - 21);
    }
  }

  // Active dialogue bubble
  if (state.activeDialogue) {
    const d = state.activeDialogue;
    ctx.font = "12px system-ui, sans-serif";
    const textW = Math.max(160, ctx.measureText(d.text).width + 24);
    const boxX = Math.max(16, Math.min(W - textW - 16, d.x - textW / 2 + 10));
    const boxY = d.y - 44;

    ctx.fillStyle = "rgba(26, 21, 17, 0.92)";
    ctx.fillRect(boxX, boxY, textW, 42);
    ctx.strokeStyle = "#c2b59b";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(boxX, boxY, textW, 42);

    ctx.fillStyle = "#e7cca8";
    ctx.font = "bold 11px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText(d.speaker, boxX + 10, boxY + 14);

    ctx.fillStyle = "#f3ead8";
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillText(d.text, boxX + 10, boxY + 30);
  }
}

function drawTechnician() {
  const { x, y, w, h, facing, isMoving, walkPhase } = technician;
  const bob = isMoving ? Math.abs(Math.sin(walkPhase)) * -2.5 : Math.sin(state.time * 2.5) * 1;
  const legSwing = isMoving ? Math.sin(walkPhase) * 4 : 0;
  const armSwing = isMoving ? Math.cos(walkPhase) * 3.5 : 0;

  // Shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h, 11, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const ty = y + bob;

  // Legs
  ctx.fillStyle = "#332820";
  ctx.fillRect(x + 4 + legSwing, ty + 30, 4.5, 11);
  ctx.fillRect(x + w - 8.5 - legSwing, ty + 30, 4.5, 11);

  // Technician coat & leather apron
  ctx.fillStyle = "#2f5d62";
  ctx.fillRect(x + 2, ty + 13, w - 4, 18);
  ctx.fillStyle = "#c29b61";
  ctx.fillRect(x + 4, ty + 17, w - 8, 13);

  // Tool satchel
  ctx.fillStyle = "#6e472b";
  ctx.fillRect(x + (facing > 0 ? 1 : w - 7), ty + 19, 6, 8);

  // Animated arm holding brass manometer gauge
  const armX = x + (facing > 0 ? w - 4 : 0) + armSwing * 0.4;
  ctx.fillStyle = "#2f5d62";
  ctx.fillRect(armX, ty + 15, 4, 11);

  // Brass manometer gauge
  ctx.beginPath();
  ctx.arc(armX + 2 + facing * 3, ty + 25, 4, 0, Math.PI * 2);
  ctx.fillStyle = "#d4af37";
  ctx.fill();
  ctx.strokeStyle = "#4a3b2c";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Head
  ctx.fillStyle = "#e2b89b";
  ctx.beginPath();
  ctx.arc(x + w / 2, ty + 7, 6, 0, Math.PI * 2);
  ctx.fill();

  // Technician beret / cap
  ctx.fillStyle = "#233d4d";
  ctx.fillRect(x + 2, ty, w - 4, 4.5);

  // Eye
  ctx.fillStyle = "#2b211b";
  ctx.fillRect(x + w / 2 + facing * 2, ty + 6, 2, 2);
}

function drawDust() {
  for (const m of dustMotes) {
    ctx.fillStyle = `rgba(255, 240, 205, ${m.alpha})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMosaicPressureSystem() {
  const p = state.pressure;
  const isLow = p < 100;
  const isHigh = p > 140;

  // --- Central Plaster Mosaic Panel (between pilasters) ---
  const mx = 408;
  const my = 352;
  const mw = 148;
  const mh = 96;

  // Stone frame
  ctx.fillStyle = "#cfc0a6";
  ctx.fillRect(mx - 6, my - 6, mw + 12, mh + 12);
  ctx.fillStyle = "#2b2520";
  ctx.fillRect(mx, my, mw, mh);

  // Mosaic tiles (6x4 grid)
  const cols = 6;
  const rows = 4;
  const tw = mw / cols;
  const th = mh / rows;
  const palette = ["#c86d44", "#d4af37", "#3b6998", "#e8dcc4"];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = (r + c) % palette.length;
      const sag = isLow ? Math.sin(c + r) * 1.8 : 0;
      ctx.fillStyle = palette[idx];
      ctx.globalAlpha = isLow ? 0.65 : 1;
      ctx.fillRect(mx + c * tw + 2, my + r * th + 2 + sag, tw - 4, th - 4);
    }
  }
  ctx.globalAlpha = 1;

  // High-pressure hairline cracks
  if (isHigh) {
    ctx.strokeStyle = "rgba(30, 18, 12, 0.75)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(mx + 22, my + 10);
    ctx.lineTo(mx + 48, my + 42);
    ctx.lineTo(mx + 38, my + 78);
    ctx.moveTo(mx + 105, my + 14);
    ctx.lineTo(mx + 88, my + 55);
    ctx.lineTo(mx + 120, my + 84);
    ctx.stroke();
  }

  // --- Brass Pipe & Manometer Gauge ---
  const gx = 462;
  const gy = GROUND_Y - 58;

  // Pipe connecting stone tank to mosaic & gauge
  ctx.strokeStyle = "#8c6d3f";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(440, GROUND_Y - 22);
  ctx.lineTo(gx, GROUND_Y - 22);
  ctx.lineTo(gx, gy);
  ctx.stroke();

  // Gauge housing
  ctx.beginPath();
  ctx.arc(gx, gy, 20, 0, Math.PI * 2);
  ctx.fillStyle = "#d4af37";
  ctx.fill();
  ctx.strokeStyle = "#5c4620";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Gauge dial
  ctx.beginPath();
  ctx.arc(gx, gy, 15, 0, Math.PI * 2);
  ctx.fillStyle = "#f5efe2";
  ctx.fill();

  // Optimal green arc (100-140 kPa)
  ctx.beginPath();
  ctx.arc(gx, gy, 12, -Math.PI * 0.65, -Math.PI * 0.35);
  ctx.strokeStyle = "#2d8a4e";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Needle
  const norm = (p - 60) / 120; // 0 to 1
  const jitter = isHigh ? Math.sin(state.time * 28) * 0.08 : 0;
  const angle = -Math.PI * 0.85 + norm * Math.PI * 0.7 + jitter;
  ctx.strokeStyle = isHigh ? "#b82935" : "#231d18";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx + Math.cos(angle) * 12, gy + Math.sin(angle) * 12);
  ctx.stroke();

  // Center pin
  ctx.beginPath();
  ctx.arc(gx, gy, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = "#4a3b2c";
  ctx.fill();

  // In-canvas warning beacon above manometer
  if (state.blowoutTimer > 0) {
    ctx.fillStyle = "#ff4d4d";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("BLOWOUT!", gx, gy - 28);
  } else if (p >= 160 || p < 95) {
    const flash = Math.sin(state.time * 10) > 0;
    if (flash) {
      ctx.fillStyle = p >= 160 ? "#ff5c5c" : "#f5c26b";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(p >= 160 ? "! HIGH !" : "! LOW !", gx, gy - 28);
    }
  }

  // Draw steam / blowout spray particles
  for (const pt of state.steamParticles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawLevelHUD() {
  const x = 14;
  const y = 14;
  const w = 265;
  const h = state.level.completed ? 94 : 84;

  ctx.fillStyle = "rgba(22, 18, 16, 0.82)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = state.level.completed ? "#4caf50" : "#8a7356";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = "#e7cca8";
  ctx.font = "bold 12px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText(state.level.name, x + 10, y + 18);

  if (state.level.number === 3) {
    ctx.fillStyle = state.level.timeLeft <= 10 ? "#ff5c5c" : "#f5c26b";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`${Math.ceil(state.level.timeLeft)}s`, x + w - 10, y + 18);
    ctx.textAlign = "left";
  }

  ctx.font = "11px system-ui, sans-serif";
  const c1 = state.level.optimalHold >= state.level.optimalTarget;
  const c2 = state.level.hoistUsed;
  const c3 = plasterPatches.every((p) => p.moisture <= 0);

  ctx.fillStyle = c1 ? "#8de0a6" : "#f3ead8";
  ctx.fillText(`${c1 ? "[✓]" : "[ ]"} Hold Optimal Pressure (${Math.floor(state.level.optimalHold)}/${state.level.optimalTarget}s)`, x + 10, y + 38);

  ctx.fillStyle = c2 ? "#8de0a6" : "#f3ead8";
  ctx.fillText(`${c2 ? "[✓]" : "[ ]"} Hoist Pulley Safely (Space)`, x + 10, y + 55);

  ctx.fillStyle = c3 ? "#8de0a6" : "#f3ead8";
  ctx.fillText(`${c3 ? "[✓]" : "[ ]"} Cure All Plaster Patches`, x + 10, y + 72);

  if (state.level.completed) {
    ctx.fillStyle = "#8de0a6";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.fillText("Level Complete! Freeplay unlocked.", x + 10, y + 88);
  }
}

function drawCompletionModal() {
  const mw = 380;
  const mh = 210;
  const mx = (W - mw) / 2;
  const my = (H - mh) / 2 - 20;

  ctx.fillStyle = "rgba(18, 14, 12, 0.92)";
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = "#d4af37";
  ctx.lineWidth = 2;
  ctx.strokeRect(mx, my, mw, mh);

  ctx.fillStyle = state.level.failed ? "#ff5c5c" : "#d4af37";
  ctx.font = "bold 22px Georgia, serif";
  ctx.textAlign = "center";
  const title = state.level.failed
    ? "TIME'S UP!"
    : state.level.number === 3
    ? "GRAND MASTERPIECE COMPLETE"
    : `LEVEL ${state.level.number} COMPLETE`;
  ctx.fillText(title, W / 2, my + 36);

  const rating = state.level.blowoutOccurred ? "Apprentice Mason" : "Master Artisan (No Blowouts!)";
  ctx.fillStyle = state.level.blowoutOccurred ? "#e7cca8" : "#8de0a6";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText(`Rank: ${rating}`, W / 2, my + 64);

  ctx.fillStyle = "#f3ead8";
  ctx.font = "12px system-ui, sans-serif";
  ctx.fillText("✓ Optimal Pressure Stabilized (5s)", W / 2, my + 96);
  ctx.fillText("✓ Pulley Hoist Operated Safely", W / 2, my + 116);
  ctx.fillText("✓ All Lime Plaster Patches Cured", W / 2, my + 136);

  ctx.fillStyle = "#c2b59b";
  ctx.font = "12px system-ui, sans-serif";
  const footer = state.level.failed
    ? "Press [Enter] to Retry Level 3"
    : state.level.number < 3
    ? `Press [N] for Level ${state.level.number + 1}  |  [Enter] Replay  |  [C] Freeplay`
    : "Press [Enter] to Replay  |  Press [C] for Freeplay";
  ctx.fillText(footer, W / 2, my + 178);
}

function render() {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (state.shakeTimer > 0) {
    const mag = state.shakeTimer * 10;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  drawSky();
  drawRenaissanceDome();
  drawPlasterWalls();
  drawScaffolds();
  drawTanks();
  drawMosaicPressureSystem();
  drawGround();
  if (technician.moveTarget) {
    ctx.strokeStyle = "rgba(231, 204, 168, 0.75)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(
      technician.moveTarget.x + technician.w / 2,
      technician.moveTarget.y + technician.h,
      10,
      4,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
  }
  drawSentries();
  drawTechnician();
  // Draw expanding sound waves
  for (const sw of state.soundWaves) {
    ctx.strokeStyle = sw.isLoud
      ? `rgba(255, 110, 90, ${sw.alpha})`
      : `rgba(231, 204, 168, ${sw.alpha})`;
    ctx.lineWidth = sw.isLoud ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawDust();
  ctx.restore();

  drawLevelHUD();
  if (state.level.showModal) {
    drawCompletionModal();
  }

  if (state.fadeAlpha > 0) {
    ctx.fillStyle = `rgba(18, 14, 12, ${state.fadeAlpha})`;
    ctx.fillRect(0, 0, W, H);
  }

  if (state.paused) {
    ctx.fillStyle = "rgba(22, 18, 16, 0.65)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#f3ead8";
    ctx.font = "bold 32px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PAUSED", W / 2, H / 2);
  }
}

function gameLoop(timestamp) {
  const dt = Math.min((timestamp - state.lastTime) / 1000, 0.1);
  state.lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame((timestamp) => {
  state.lastTime = timestamp;
  requestAnimationFrame(gameLoop);
});
