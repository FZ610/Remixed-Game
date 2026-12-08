const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const scoreEl = document.querySelector('#score');
const overlay = document.querySelector('#overlay');
const titleEl = document.querySelector('#overlay-title');
const eyebrowEl = document.querySelector('#overlay-eyebrow');
const copyEl = document.querySelector('#overlay-copy');
const startButton = document.querySelector('#start-button');

const W = canvas.width, H = canvas.height;
const groundY = H - 38;
const bird = { x: 185, y: 245, vy: 0, r: 15 };
const gravity = 0.34, flapPower = -6.5, gap = 164, obstacleW = 68, speed = 2.8;
const movingRange = 23;
const types = ['pill', 'zigzag', 'orb', 'crown'];
const palettes = {
  pill: { fill: '#72c889', shade: '#51ac70', trim: '#d5f2b5' },
  zigzag: { fill: '#ff9c70', shade: '#e47a59', trim: '#ffd59a' },
  orb: { fill: '#9380d6', shade: '#7563b8', trim: '#d7d0ff' },
  crown: { fill: '#f5c44e', shade: '#dfa537', trim: '#fff0aa' }
};
let obstacles = [], score = 0, state = 'ready', frame = 0, lastTime = 0, obstacleSerial = 0;

function reset() {
  bird.y = 245; bird.vy = 0; score = 0; frame = 0;
  scoreEl.textContent = '0'; obstacles = []; obstacleSerial = 0;
  for (let i = 0; i < 3; i++) addObstacle(W + 110 + i * 260);
}
function addObstacle(x) {
  const margin = 76 + movingRange;
  const baseTop = margin + Math.random() * (groundY - gap - margin * 2);
  const serial = obstacleSerial++;
  const type = types[serial % types.length];
  obstacles.push({
    x, top: baseTop, baseTop, type, passed: false,
    phase: Math.random() * Math.PI * 2,
    // Each shape gets its own readable movement pattern. Keep the hardest
    // swings modest so every gap remains reachable with a well-timed flap.
    moveRate: type === 'zigzag' ? 0.038 : type === 'orb' ? 0.027 : type === 'crown' ? 0.016 : 0.012,
    moveRange: type === 'zigzag' ? 27 : type === 'orb' ? 31 : type === 'crown' ? 18 : 11
  });
}
function startGame() {
  reset(); state = 'playing'; overlay.classList.add('hidden'); flap();
}
function flap() { if (state === 'playing') bird.vy = flapPower; }
function action() {
  if (state === 'ready' || state === 'over') startGame();
  else flap();
}
startButton.addEventListener('click', startGame);
canvas.addEventListener('pointerdown', action);
document.addEventListener('keydown', (event) => {
  if (event.code === 'Space' || event.code === 'ArrowUp') {
    event.preventDefault();
    if (!event.repeat) action();
  }
});

function roundedRect(x, y, w, h, r, fill) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}
function drawBackdrop() {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#bcecdf'); sky.addColorStop(1, '#e7f5c7');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // Soft drifting cloud puffs
  for (let i = 0; i < 5; i++) {
    let x = ((i * 190 - frame * 0.22) % (W + 120) + W + 120) % (W + 120) - 60;
    const y = 75 + (i % 3) * 52;
    ctx.fillStyle = '#ffffff70';
    ctx.beginPath(); ctx.ellipse(x, y, 35, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 18, y - 8, 20, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 15, y - 4, 17, 12, 0, 0, Math.PI * 2); ctx.fill();
  }
  // distant rolling hills
  ctx.fillStyle = '#a8d9a9'; ctx.beginPath(); ctx.moveTo(0, groundY);
  for (let x = 0; x <= W; x += 4) ctx.lineTo(x, 412 + Math.sin((x + frame * .25) / 68) * 12 + Math.sin(x / 31) * 3);
  ctx.lineTo(W, groundY); ctx.fill();
  ctx.fillStyle = '#82c995'; ctx.fillRect(0, groundY, W, H - groundY);
  ctx.fillStyle = '#b6e4a6'; ctx.fillRect(0, groundY, W, 7);
  for (let x = -((frame * speed) % 28); x < W; x += 28) {
    ctx.fillStyle = '#6fbb82'; ctx.fillRect(x, groundY + 15, 13, 3);
  }
}
function drawObstacle(o) {
  const p = palettes[o.type];
  const bottomY = o.top + gap;
  const hTop = o.top, hBottom = groundY - bottomY;
  if (o.type === 'pill') {
    drawPillPillar(o.x, 0, obstacleW, hTop, p, true);
    drawPillPillar(o.x, bottomY, obstacleW, hBottom, p, false);
  } else if (o.type === 'zigzag') {
    drawZigzagSide(o.x, 0, obstacleW, hTop, p);
    drawZigzagSide(o.x, bottomY, obstacleW, hBottom, p);
    drawCap(o.x - 6, hTop - 19, obstacleW + 12, 19, p, true);
    drawCap(o.x - 6, bottomY, obstacleW + 12, 19, p, false);
  } else if (o.type === 'orb') {
    drawOrbStack(o.x, 0, obstacleW, hTop, p, true);
    drawOrbStack(o.x, bottomY, obstacleW, hBottom, p, false);
  } else {
    drawCrown(o.x, 0, obstacleW, hTop, p, true);
    drawCrown(o.x, bottomY, obstacleW, hBottom, p, false);
  }
}
function drawPillPillar(x, y, w, h, p, topSide) {
  if (h <= 0) return;
  const capH = 25, bodyY = topSide ? y : y + capH;
  const bodyH = Math.max(0, h - capH);
  roundedRect(x + 5, bodyY, w - 10, bodyH + 4, 13, p.fill);
  roundedRect(x + 13, bodyY + 6, 9, Math.max(0, bodyH - 8), 5, p.trim);
  // Repeating inset rivets make this style read like a bright toy column.
  for (let yy = bodyY + 18; yy < bodyY + bodyH - 8; yy += 30) {
    ctx.fillStyle = p.shade; ctx.beginPath(); ctx.arc(x + w - 17, yy, 3, 0, Math.PI * 2); ctx.fill();
  }
  drawCap(x, topSide ? y + h - capH : y, w, capH, p, topSide);
}
function drawCap(x, y, w, h, p, topSide) {
  roundedRect(x, y, w, h, 9, p.shade);
  roundedRect(x + 7, y + (topSide ? 5 : 4), w - 14, 4, 2, p.trim);
  ctx.fillStyle = p.fill;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(x + 17 + i * ((w - 34) / 2), y + h / 2 + 3, 2.5, 0, Math.PI * 2); ctx.fill();
  }
}
function drawZigzagSide(x, y, w, h, p) {
  ctx.fillStyle = p.fill; ctx.beginPath();
  const step = 28; ctx.moveTo(x, y);
  if (h > 0) {
    ctx.lineTo(x + w, y);
    for (let yy = y; yy < y + h; yy += step) {
      const edge = yy + step;
      ctx.lineTo(x + w - ((Math.floor((yy-y)/step) % 2) ? 10 : 0), Math.min(edge, y+h));
      ctx.lineTo(x + ((Math.floor((yy-y)/step) % 2) ? 0 : 10), Math.min(edge, y+h));
    }
    ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = .28; ctx.fillStyle = p.trim; ctx.fillRect(x + 11, y, 7, h); ctx.globalAlpha = 1;
    ctx.fillStyle = p.shade;
    for (let yy = y + 19; yy < y + h - 8; yy += 34) {
      ctx.beginPath(); ctx.arc(x + w - 15, yy, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
}
function drawOrbStack(x, y, w, h, p, upside) {
  if (h <= 0) return;
  ctx.fillStyle = p.fill; ctx.fillRect(x + 13, y, w - 26, h);
  ctx.globalAlpha = .28; ctx.fillStyle = p.trim; ctx.fillRect(x + 20, y, 7, h); ctx.globalAlpha = 1;
  const cy = upside ? y + h : y;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.arc(x + w/2 + i * 27, cy, 19, 0, Math.PI * 2); ctx.fillStyle = p.shade; ctx.fill();
    ctx.beginPath(); ctx.arc(x + w/2 + i * 27 - 5, cy - 6, 5, 0, Math.PI * 2); ctx.fillStyle = p.trim; ctx.fill();
  }
  if (h > 35) {
    for (let yy = y + 34; yy < y + h - 12; yy += 42) {
      ctx.fillStyle = p.shade; ctx.beginPath(); ctx.arc(x + w / 2, yy, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.trim; ctx.beginPath(); ctx.arc(x + w / 2 - 1, yy - 1, 1.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}
function drawCrown(x, y, w, h, p, upside) {
  const capH = 28, capY = upside ? y + h - capH : y;
  if (h <= 0) return;
  ctx.fillStyle = p.fill; ctx.fillRect(x + 12, y + (upside ? 0 : capH), w - 24, Math.max(0, h-capH));
  ctx.fillStyle = p.shade; ctx.beginPath();
  if (upside) {
    ctx.moveTo(x, capY); ctx.lineTo(x + 11, capY - 17); ctx.lineTo(x + 23, capY);
    ctx.lineTo(x + 39, capY - 19); ctx.lineTo(x + 52, capY); ctx.lineTo(x+w, capY-14); ctx.lineTo(x+w, capY+capH); ctx.lineTo(x, capY+capH);
  } else {
    ctx.moveTo(x, capY+capH); ctx.lineTo(x+11, capY+capH+17); ctx.lineTo(x+23, capY+capH);
    ctx.lineTo(x+39, capY+capH+19); ctx.lineTo(x+52, capY+capH); ctx.lineTo(x+w, capY+capH+14); ctx.lineTo(x+w, capY); ctx.lineTo(x, capY);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = p.trim; ctx.beginPath(); ctx.arc(x+w/2, upside ? capY+19 : capY+9, 4, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = p.shade;
  for (let yy = y + 36; yy < y + h - 12; yy += 38) {
    ctx.beginPath(); ctx.arc(x + w / 2, yy, 3, 0, Math.PI * 2); ctx.fill();
  }
}
function drawBird() {
  ctx.save(); ctx.translate(bird.x, bird.y); ctx.rotate(Math.min(.55, Math.max(-.5, bird.vy * .055)));
  ctx.fillStyle = '#e8993c'; ctx.beginPath(); ctx.ellipse(0, 2, 18, 14, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#ffc354'; ctx.beginPath(); ctx.ellipse(-2, -1, 17, 13, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#ee9c44'; ctx.beginPath(); ctx.ellipse(-5, 4 + Math.sin(frame*.3)*2, 9, 6, -.4, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(7, -6, 6, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#243e49'; ctx.beginPath(); ctx.arc(9, -6, 2.5, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#ff786d'; ctx.beginPath(); ctx.moveTo(15, 1); ctx.lineTo(26, 5); ctx.lineTo(15, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function collides(o) {
  const left = bird.x - bird.r + 3, right = bird.x + bird.r - 3;
  const top = bird.y - bird.r + 3, bottom = bird.y + bird.r - 3;
  if (right > o.x && left < o.x + obstacleW) return top < o.top || bottom > o.top + gap;
  return false;
}
function endGame() {
  state = 'over';
  eyebrowEl.textContent = 'NICE TRY'; titleEl.textContent = `Score: ${score}`;
  copyEl.textContent = 'The shapes got you that time. Want to give it another go?';
  startButton.innerHTML = 'Play again <span>↻</span>';
  overlay.classList.remove('hidden');
}
function update(dt) {
  if (state !== 'playing') return;
  frame += dt;
  bird.vy += gravity * dt; bird.y += bird.vy * dt;
  if (bird.y + bird.r >= groundY || bird.y - bird.r <= 0) { endGame(); return; }
  for (const o of obstacles) {
    o.x -= speed * dt;
    const motion = frame * o.moveRate + o.phase;
    // Zigzags snap between positions, orbs glide, crowns sweep slowly, and
    // pill columns barely drift to give players a breather between patterns.
    const offset = o.type === 'zigzag'
      ? (2 / Math.PI) * Math.asin(Math.sin(motion)) * o.moveRange
      : Math.sin(motion) * o.moveRange;
    o.top = o.baseTop + offset;
    if (!o.passed && o.x + obstacleW < bird.x) { o.passed = true; score++; scoreEl.textContent = score; }
    if (collides(o)) { endGame(); return; }
  }
  if (obstacles[0]?.x + obstacleW < -10) {
    obstacles.shift(); const last = obstacles[obstacles.length - 1]; addObstacle(last.x + 260);
  }
}
function render() {
  drawBackdrop(); obstacles.forEach(drawObstacle); drawBird();
}
function loop(time) {
  const dt = Math.min(2, (time - (lastTime || time)) / 16.67); lastTime = time;
  update(dt); render(); requestAnimationFrame(loop);
}
reset();
requestAnimationFrame(loop);
