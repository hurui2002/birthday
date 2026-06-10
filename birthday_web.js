const canvas = document.querySelector("#stage");
const ctx = canvas.getContext("2d", { alpha: false });

const TAU = Math.PI * 2;
const colors = {
  gold: "#ffd35c",
  pink: "#ff5ea2",
  cyan: "#5fe7ff",
  mint: "#74ffbc",
  lavender: "#bc8eff",
  coral: "#ff7d67",
  white: "#ffffff",
};

const palettes = [
  ["#ff5274", "#ffc067", "#fff785"],
  ["#4de0ff", "#8077ff", "#f47eff"],
  ["#75ffcd", "#ffff8e", "#ff85b4"],
  ["#ff6961", "#ffd54f", "#66ffb2"],
];

let w = 0;
let h = 0;
let dpr = 1;
let frame = 0;
let nextRocket = 0;
let stars = [];
let confetti = [];
let balloons = [];
let sparks = [];
let rockets = [];

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  w = window.innerWidth;
  h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  seedScene();
}

function seedScene() {
  stars = Array.from({ length: Math.floor(Math.min(180, w / 7)) }, () => ({
    x: rand(0, w),
    y: rand(0, h * 0.7),
    r: rand(0.7, 2.2),
    phase: rand(0, TAU),
    speed: rand(0.015, 0.04),
    color: pick(["#ffffff", "#fff0c4", "#bfe7ff"]),
  }));

  confetti = Array.from({ length: Math.floor(Math.min(160, w / 6)) }, () => makeConfetti(true));
  balloons = [
    { x: w * 0.08, y: h * 0.26, color: colors.pink, phase: 0.2 },
    { x: w * 0.18, y: h * 0.17, color: colors.cyan, phase: 1.8 },
    { x: w * 0.86, y: h * 0.18, color: colors.lavender, phase: 2.7 },
    { x: w * 0.96, y: h * 0.28, color: colors.mint, phase: 3.4 },
  ];
}

function makeConfetti(anyY = false) {
  return {
    x: rand(0, w),
    y: anyY ? rand(-h, h) : rand(-h * 0.4, -20),
    vx: rand(-0.55, 0.55),
    vy: rand(0.8, 2.2),
    size: rand(4, 9),
    spin: rand(0, TAU),
    spinSpeed: rand(-0.1, 0.1),
    color: pick([colors.gold, colors.pink, colors.cyan, colors.mint, colors.lavender, colors.coral]),
  };
}

class Spark {
  constructor(x, y, color, angle = rand(0, TAU), speed = rand(2, 8.5), size = rand(1.6, 4.2), life = rand(52, 98)) {
    this.x = x;
    this.y = y;
    this.px = x;
    this.py = y;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.color = color;
    this.size = size;
    this.life = life;
    this.maxLife = life;
    this.gravity = rand(0.035, 0.075);
    this.drag = rand(0.972, 0.988);
  }

  update() {
    this.px = this.x;
    this.py = this.y;
    this.vx *= this.drag;
    this.vy = this.vy * this.drag + this.gravity;
    this.x += this.vx;
    this.y += this.vy;
    this.life -= 1;
  }

  draw() {
    const t = Math.max(this.life / this.maxLife, 0);
    ctx.globalAlpha = t;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = Math.max(1, this.size * t);
    ctx.beginPath();
    ctx.moveTo(this.px, this.py);
    ctx.lineTo(this.x, this.y);
    ctx.stroke();
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, Math.max(0.8, this.size * (0.35 + t)), 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

class Rocket {
  constructor(x = rand(w * 0.12, w * 0.88), targetY = rand(h * 0.11, h * 0.42)) {
    this.x = x;
    this.y = h + 20;
    this.vx = rand(-0.55, 0.55);
    this.vy = rand(-12, -8.7);
    this.targetY = targetY;
    this.palette = pick(palettes);
    this.shape = pick(["round", "ring", "heart", "star"]);
    this.trail = [];
  }

  update() {
    this.trail.push([this.x, this.y]);
    if (this.trail.length > 12) this.trail.shift();
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.105;
    if (this.y <= this.targetY || this.vy > -1.1) {
      burst(this.x, this.y, this.palette, this.shape, 130);
      return false;
    }
    return true;
  }

  draw() {
    this.trail.forEach(([x, y], i) => {
      ctx.globalAlpha = i / this.trail.length;
      ctx.fillStyle = colors.gold;
      ctx.beginPath();
      ctx.arc(x, y, 1 + i * 0.22, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.white;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 2.8, 0, TAU);
    ctx.fill();
  }
}

function shapedPoints(shape, count) {
  const points = [];
  for (let i = 0; i < count; i += 1) {
    const t = (i / count) * TAU;
    if (shape === "heart") {
      const x = 16 * Math.sin(t) ** 3;
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      points.push([Math.atan2(y, x), Math.hypot(x, y) * 0.42]);
    } else if (shape === "star") {
      const spike = i % 2 === 0 ? 1 : 0.48;
      points.push([t, 6.2 * (spike + Math.sin(t * 5) * 0.12)]);
    } else if (shape === "ring") {
      points.push([t, rand(4.3, 7.4)]);
    } else {
      points.push([rand(0, TAU), rand(2.6, 8.9)]);
    }
  }
  return points;
}

function burst(x, y, palette = pick(palettes), shape = "round", count = 120) {
  shapedPoints(shape, count).forEach(([angle, speed], i) => {
    sparks.push(new Spark(x, y, palette[i % palette.length], angle, speed));
  });
  for (let i = 0; i < count / 8; i += 1) {
    sparks.push(new Spark(x, y, colors.white, rand(0, TAU), rand(0.9, 3), rand(0.9, 1.8), rand(24, 42)));
  }
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#0a0920");
  sky.addColorStop(0.48, "#1b0d37");
  sky.addColorStop(1, "#06152e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const aurora = ctx.createRadialGradient(w * 0.48, h * 0.38, 0, w * 0.48, h * 0.38, Math.min(w, h) * 0.7);
  aurora.addColorStop(0, "rgba(255, 94, 162, 0.32)");
  aurora.addColorStop(0.38, "rgba(95, 231, 255, 0.13)");
  aurora.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = aurora;
  ctx.fillRect(0, 0, w, h);
}

function drawStars() {
  stars.forEach((star) => {
    star.phase += star.speed;
    const alpha = 0.35 + (Math.sin(star.phase) + 1) * 0.28;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = star.color;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, TAU);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawBalloons() {
  balloons.forEach((b, i) => {
    b.phase += 0.01 + i * 0.001;
    const x = b.x + Math.sin(b.phase * 0.7) * 15;
    const y = b.y + Math.sin(b.phase) * 10;
    ctx.strokeStyle = "rgba(218, 230, 255, 0.7)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + 42);
    ctx.bezierCurveTo(x - 8, y + 92, x + 14, y + 132, x, y + 172);
    ctx.stroke();
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.ellipse(x, y, 31, 43, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.beginPath();
    ctx.ellipse(x - 11, y - 14, 7, 15, 0.1, 0, TAU);
    ctx.fill();
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.moveTo(x - 7, y + 39);
    ctx.lineTo(x + 7, y + 39);
    ctx.lineTo(x, y + 52);
    ctx.closePath();
    ctx.fill();
  });
}

function drawConfetti() {
  confetti.forEach((c, index) => {
    c.spin += c.spinSpeed;
    c.x += c.vx + Math.sin(c.spin) * 0.42;
    c.y += c.vy;
    if (c.y > h + 24) confetti[index] = makeConfetti(false);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.spin);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, Math.max(2, c.size * 0.42));
    ctx.restore();
  });
}

function drawCake() {
  const cx = w / 2;
  const base = h - 80;
  const scale = Math.min(1, w / 1050);
  ctx.save();
  ctx.translate(cx, base);
  ctx.scale(scale, scale);

  ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
  ctx.beginPath();
  ctx.ellipse(0, 44, 220, 30, 0, 0, TAU);
  ctx.fill();

  roundRect(-160, -96, 320, 94, 22, "#813867");
  roundRect(-178, -128, 356, 52, 24, "#ffb5ce");
  for (let x = -140; x <= 140; x += 56) {
    ctx.fillStyle = "#ffb5ce";
    ctx.beginPath();
    ctx.ellipse(x, -88, 17, 22 + Math.sin(frame * 0.04 + x) * 5, 0, 0, TAU);
    ctx.fill();
  }
  roundRect(-128, -168, 256, 60, 18, "#61264f");
  roundRect(-142, -194, 284, 42, 20, "#ffdc78");

  [-92, -46, 0, 46, 92].forEach((x, i) => {
    roundRect(x - 6, -240, 12, 48, 3, "#fff4fd");
    ctx.strokeStyle = i % 2 ? colors.pink : colors.cyan;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 5, -230);
    ctx.lineTo(x + 5, -218);
    ctx.moveTo(x - 5, -213);
    ctx.lineTo(x + 5, -201);
    ctx.stroke();

    const flameY = -252 + Math.sin(frame * 0.14 + i) * 2;
    const glow = ctx.createRadialGradient(x, flameY, 0, x, flameY, 28);
    glow.addColorStop(0, "rgba(255, 225, 114, 0.95)");
    glow.addColorStop(1, "rgba(255, 117, 82, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, flameY, 28, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ffdb66";
    ctx.beginPath();
    ctx.ellipse(x, flameY, 8, 18, 0, 0, TAU);
    ctx.fill();
  });

  ctx.restore();
}

function roundRect(x, y, width, height, radius, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.fill();
}

function drawMoon() {
  const x = w - 85;
  const y = 74;
  ctx.fillStyle = "#ffeead";
  ctx.beginPath();
  ctx.arc(x, y, 38, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#0a0920";
  ctx.beginPath();
  ctx.arc(x + 18, y - 10, 38, 0, TAU);
  ctx.fill();
}

function finale() {
  [
    [w * 0.18, h * 0.28, "ring"],
    [w * 0.35, h * 0.19, "star"],
    [w * 0.5, h * 0.27, "heart"],
    [w * 0.66, h * 0.2, "star"],
    [w * 0.82, h * 0.28, "ring"],
  ].forEach(([x, y, shape]) => burst(x, y, pick(palettes), shape, 155));
}

function tick() {
  frame += 1;
  drawBackground();
  drawMoon();
  drawStars();
  drawBalloons();
  drawConfetti();

  if (performance.now() > nextRocket) {
    rockets.push(new Rocket());
    if (Math.random() < 0.22) rockets.push(new Rocket());
    nextRocket = performance.now() + rand(650, 1100);
  }

  rockets = rockets.filter((rocket) => {
    const alive = rocket.update();
    rocket.draw();
    return alive;
  });

  sparks = sparks.filter((spark) => {
    spark.update();
    spark.draw();
    return spark.life > 0;
  });

  drawCake();
  requestAnimationFrame(tick);
}

window.addEventListener("resize", resize);
window.addEventListener("pointerdown", (event) => {
  burst(event.clientX, event.clientY, pick(palettes), pick(["heart", "star", "ring"]), 150);
});
window.addEventListener("keydown", (event) => {
  if (event.code === "Space") finale();
  if (event.code === "Enter") {
    for (let i = 0; i < 6; i += 1) rockets.push(new Rocket());
  }
});

resize();
finale();
tick();
