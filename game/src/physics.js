// Stone physics: ice friction, handle curl, sweeping, collisions, and the
// house rules that remove stones (hog line, back line, sidelines).
import { HOUSE, LINES, PHYSICS, SHEET, STONE_R } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: 0, moving: false, out: false, swept: 0 };
}

export function deliver(stone, angle, power, spin) {
  stone.vx = Math.cos(angle) * power;
  stone.vy = Math.sin(angle) * power;
  stone.spin = spin;
  stone.moving = true;
}

export function speedOf(s) { return Math.hypot(s.vx, s.vy); }

// Advance every moving stone by dt seconds. `sweeping` polishes the ice in
// front of the delivered stone: less drag, less curl, a glossy trail point.
export function stepStones(stones, delivered, sweeping, dt, onHit) {
  const sub = 4, h = dt / sub;
  for (let k = 0; k < sub; k++) {
    for (const s of stones) {
      if (!s.moving || s.out) continue;
      const sp = speedOf(s);
      if (sp < PHYSICS.stopSpeed) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
      const swept = sweeping && s === delivered;
      const drag = swept ? PHYSICS.sweptFriction : PHYSICS.friction;
      // Curl bites harder as the stone slows: lateral accel ~ spin / speed.
      const curl = s.spin * PHYSICS.curlAccel * (swept ? PHYSICS.sweptCurl : 1)
        * Math.min(2.2, 190 / Math.max(sp, 60));
      const px = -s.vy / sp, py = s.vx / sp; // left-hand perpendicular
      s.vx += px * curl * h;
      s.vy += py * curl * h;
      const slow = Math.max(0, sp - drag * h) / sp;
      s.vx *= slow; s.vy *= slow;
      s.x += s.vx * h; s.y += s.vy * h;
      s.angle += s.spin * h * 1.6;
      if (swept) s.swept += h;
    }
    collide(stones, onHit);
  }
  for (const s of stones) {
    if (s.out) continue;
    if (s.y < SHEET.y - 6 || s.y > SHEET.y + SHEET.h + 6 || s.x > LINES.back + STONE_R) {
      s.out = true; s.moving = false;
    }
  }
}

function collide(stones, onHit) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy, min = STONE_R * 2;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
      const overlap = (min - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      // Equal masses: swap the normal components, scaled by restitution.
      const van = a.vx * nx + a.vy * ny, vbn = b.vx * nx + b.vy * ny;
      if (van - vbn <= 0) continue;
      const e = PHYSICS.restitution;
      const imp = (1 + e) / 2 * (van - vbn);
      a.vx -= imp * nx; a.vy -= imp * ny;
      b.vx += imp * nx; b.vy += imp * ny;
      b.moving = true; a.moving = speedOf(a) >= PHYSICS.stopSpeed;
      b.spin = a.spin * 0.35;
      if (onHit) onHit(Math.abs(van - vbn));
    }
  }
}

export function anyMoving(stones) { return stones.some(s => s.moving && !s.out); }

// After a delivery settles: remove a stone that never crossed the hog line
// (unless it touched another stone, which we forgive for pace of play).
export function applyHogRule(delivered, touched) {
  if (!delivered.out && !touched && delivered.x < LINES.hog) delivered.out = true;
  return delivered.out;
}

export function distToButton(s) { return Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y); }

// Curling scoring: only the team with the closest stone scores, one point
// per stone inside the house that beats the opponent's best.
export function scoreEnd(stones) {
  const inHouse = stones.filter(s => !s.out && distToButton(s) <= HOUSE.r + STONE_R * 0.4)
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (!inHouse.length) return { team: -1, points: 0, counting: [] };
  const winner = inHouse[0].team;
  const counting = [];
  for (const s of inHouse) {
    if (s.team !== winner) break;
    counting.push(s);
  }
  return { team: winner, points: counting.length, counting };
}
