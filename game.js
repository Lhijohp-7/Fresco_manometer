const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");

const keys = new Set();

const state = {
  score: 0,
  paused: false,
  lastTime: 0,
};

const player = {
  x: canvas.width / 2 - 20,
  y: canvas.height / 2 - 20,
  width: 40,
  height: 40,
  speed: 280, // pixels per second
  color: "#4cc9f0",
};

const target = {
  x: 120,
  y: 120,
  radius: 12,
  color: "#f72585",
};

function spawnTarget() {
  const margin = target.radius * 2;
  target.x = margin + Math.random() * (canvas.width - margin * 2);
  target.y = margin + Math.random() * (canvas.height - margin * 2);
}

function handleKeyDown(e) {
  if (e.key.toLowerCase() === "p") {
    state.paused = !state.paused;
    return;
  }
  keys.add(e.key.toLowerCase());
}

function handleKeyUp(e) {
  keys.delete(e.key.toLowerCase());
}

window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);

function update(dt) {
  if (state.paused) return;

  let dx = 0;
  let dy = 0;

  if (keys.has("arrowleft") || keys.has("a")) dx -= 1;
  if (keys.has("arrowright") || keys.has("d")) dx += 1;
  if (keys.has("arrowup") || keys.has("w")) dy -= 1;
  if (keys.has("arrowdown") || keys.has("s")) dy += 1;

  // Normalize diagonal movement
  if (dx !== 0 && dy !== 0) {
    const inv = 1 / Math.SQRT2;
    dx *= inv;
    dy *= inv;
  }

  player.x += dx * player.speed * dt;
  player.y += dy * player.speed * dt;

  // Keep player inside canvas bounds
  player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));
  player.y = Math.max(0, Math.min(canvas.height - player.height, player.y));

  // Simple AABB vs Circle collision check
  const closestX = Math.max(player.x, Math.min(target.x, player.x + player.width));
  const closestY = Math.max(player.y, Math.min(target.y, player.y + player.height));
  const distX = target.x - closestX;
  const distY = target.y - closestY;

  if (distX * distX + distY * distY < target.radius * target.radius) {
    state.score += 1;
    scoreEl.textContent = state.score;
    spawnTarget();
  }
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw target
  ctx.beginPath();
  ctx.arc(target.x, target.y, target.radius, 0, Math.PI * 2);
  ctx.fillStyle = target.color;
  ctx.fill();

  // Draw player
  ctx.fillStyle = player.color;
  ctx.fillRect(player.x, player.y, player.width, player.height);

  // Draw pause overlay
  if (state.paused) {
    ctx.fillStyle = "rgba(18, 20, 28, 0.65)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#e6e9ef";
    ctx.font = "bold 32px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PAUSED", canvas.width / 2, canvas.height / 2);
  }
}

function gameLoop(timestamp) {
  const dt = Math.min((timestamp - state.lastTime) / 1000, 0.1);
  state.lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

spawnTarget();
requestAnimationFrame((timestamp) => {
  state.lastTime = timestamp;
  requestAnimationFrame(gameLoop);
});
