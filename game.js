const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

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
};

// Artisan / mason character
const artisan = {
  x: 210,
  y: GROUND_Y - 38,
  w: 18,
  h: 38,
  speed: 170,
  facing: 1,
};

// Floating sunlit dust motes
const dustMotes = Array.from({ length: 42 }, () => ({
  x: Math.random() * W,
  y: 80 + Math.random() * (GROUND_Y - 100),
  r: 0.8 + Math.random() * 1.6,
  vx: 6 + Math.random() * 10,
  vy: -3 + Math.random() * 6,
  alpha: 0.15 + Math.random() * 0.35,
}));

// Deterministic plaster patches so they don't flicker
const plasterPatches = [
  { x: 145, y: 375, w: 62, h: 38, tone: "#e8dcc4" },
  { x: 255, y: 420, w: 48, h: 30, tone: "#dfd0b4" },
  { x: 420, y: 365, w: 74, h: 42, tone: "#ede2cc" },
  { x: 560, y: 430, w: 58, h: 34, tone: "#dfd0b4" },
  { x: 710, y: 380, w: 64, h: 44, tone: "#e8dcc4" },
  { x: 785, y: 445, w: 45, h: 28, tone: "#d8c7a8" },
];

window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "p") {
    state.paused = !state.paused;
    return;
  }
  if (k === " ") {
    e.preventDefault();
    state.pulleyDir = state.pulleyDir === 0 ? (state.pulleyDrop > 0.5 ? -1 : 1) : -state.pulleyDir;
  }
  keys.add(k);
});

window.addEventListener("keyup", (e) => {
  keys.delete(e.key.toLowerCase());
});

function update(dt) {
  if (state.paused) return;
  state.time += dt;

  // Move artisan
  let dx = 0;
  let dy = 0;
  if (keys.has("arrowleft") || keys.has("a")) dx -= 1;
  if (keys.has("arrowright") || keys.has("d")) dx += 1;
  if (keys.has("arrowup") || keys.has("w")) dy -= 1;
  if (keys.has("arrowdown") || keys.has("s")) dy += 1;

  if (dx !== 0) artisan.facing = dx > 0 ? 1 : -1;

  artisan.x += dx * artisan.speed * dt;
  artisan.y += dy * (artisan.speed * 0.75) * dt;

  artisan.x = Math.max(40, Math.min(W - 60, artisan.x));
  artisan.y = Math.max(250, Math.min(GROUND_Y - artisan.h, artisan.y));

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

  // Fresh & aged plaster patches
  for (const p of plasterPatches) {
    ctx.fillStyle = p.tone;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.strokeStyle = "rgba(120, 98, 72, 0.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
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
  // 1. Large stone & lime-slaking tank on the ground left
  drawStoneTank(345, GROUND_Y - 46, 95, 46, "#87b5b0");

  // 2. Wooden water/plaster barrel tank on the ground right
  drawWoodenTank(555, GROUND_Y - 52, 54, 52, "#7aa8a3");

  // 3. Smaller plaster mixing tub on the right scaffold first tier
  drawWoodenTank(735, 445 - 24, 38, 24, "#ece3d3");
}

function drawStoneTank(x, y, w, h, liquidColor) {
  // Stone basin
  ctx.fillStyle = "#8c8376";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#a89e8f";
  ctx.fillRect(x - 4, y, w + 8, 7);

  // Shimmering lime-water surface
  const shimmer = Math.sin(state.time * 3) * 1.5;
  ctx.fillStyle = liquidColor;
  ctx.fillRect(x + 6, y + 7, w - 12, 8);
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  ctx.fillRect(x + 14 + shimmer, y + 9, 28, 2);
}

function drawWoodenTank(x, y, w, h, liquidColor) {
  // Wooden staves
  ctx.fillStyle = "#7a4e2d";
  ctx.fillRect(x, y, w, h);

  // Iron hoops
  ctx.fillStyle = "#363432";
  ctx.fillRect(x - 1, y + 6, w + 2, 4);
  ctx.fillRect(x - 1, y + h - 10, w + 2, 4);

  // Liquid/plaster top rim
  ctx.fillStyle = liquidColor;
  ctx.fillRect(x + 4, y + 2, w - 8, 5);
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

function drawArtisan() {
  const { x, y, w, h, facing } = artisan;

  // Shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h, 10, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tunic
  ctx.fillStyle = "#8c3b2b";
  ctx.fillRect(x + 2, y + 12, w - 4, 18);

  // Plaster apron
  ctx.fillStyle = "#e8dfd1";
  ctx.fillRect(x + 4, y + 16, w - 8, 14);

  // Legs
  ctx.fillStyle = "#3a2e25";
  ctx.fillRect(x + 4, y + 30, 4, 8);
  ctx.fillRect(x + w - 8, y + 30, 4, 8);

  // Head
  ctx.fillStyle = "#e2b89b";
  ctx.beginPath();
  ctx.arc(x + w / 2, y + 7, 6, 0, Math.PI * 2);
  ctx.fill();

  // Renaissance cap
  ctx.fillStyle = "#59281e";
  ctx.fillRect(x + 2, y, w - 4, 4);

  // Eye
  ctx.fillStyle = "#2b211b";
  ctx.fillRect(x + w / 2 + facing * 2, y + 6, 2, 2);
}

function drawDust() {
  for (const m of dustMotes) {
    ctx.fillStyle = `rgba(255, 240, 205, ${m.alpha})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function render() {
  ctx.clearRect(0, 0, W, H);

  drawSky();
  drawRenaissanceDome();
  drawPlasterWalls();
  drawScaffolds();
  drawTanks();
  drawGround();
  drawArtisan();
  drawDust();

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
