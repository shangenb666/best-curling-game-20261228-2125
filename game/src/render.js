// All drawing: arena, pebbled sheet, house rings, granite stones with team
// handles, sweepers and their glossy brush trail, HUD with end / hammer /
// score, aim line with predicted curl, power meter and banners.
import { HACK, HOUSE, LINES, MATCH, RINGS, SHEET, STONE_R, TEAMS, VIEW } from './config.js';
import { distToButton } from './physics.js';

const FONT = '"Segoe UI", system-ui, sans-serif';

// Deterministic pebble speckle so the ice does not shimmer between frames.
const PEBBLES = [];
{
  let s = 987654321;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 900; i++) {
    PEBBLES.push({ x: SHEET.x + rnd() * SHEET.w, y: SHEET.y + rnd() * SHEET.h, r: 0.8 + rnd() * 1.7, a: 0.05 + rnd() * 0.13 });
  }
}

export function draw(ctx, g, time) {
  drawArena(ctx);
  drawSheet(ctx, g);
  drawTrail(ctx, g);
  if (g.phase === 'aim' || g.phase === 'charge' || g.phase === 'aiAim') drawAim(ctx, g, time);
  for (const s of g.stones) if (!s.out) drawStone(ctx, s, g);
  if (g.phase === 'sliding' && g.delivered && !g.delivered.out) drawSweepers(ctx, g, time);
  drawHud(ctx, g);
  drawFooter(ctx, g, time);
  if (g.banner) drawBanner(ctx, g);
}

function drawArena(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, '#0d1b2e'); grad.addColorStop(0.55, '#132a45'); grad.addColorStop(1, '#0a1626');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 26; i++) ctx.fillRect(30 + i * 49, 14, 26, 4); // arena light strip
}

function drawSheet(ctx, g) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
  const ice = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x, SHEET.y + SHEET.h);
  ice.addColorStop(0, '#eef6fc'); ice.addColorStop(0.5, '#dceef9'); ice.addColorStop(1, '#cfe6f4');
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); ctx.clip();
  ctx.fillStyle = '#ffffff';
  for (const p of PEBBLES) { ctx.globalAlpha = p.a; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  // House rings, outside in.
  for (const ring of RINGS) {
    ctx.fillStyle = ring.fill;
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, ring.r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,90,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.fillStyle = '#d83a34';
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 5, 0, 7); ctx.fill();
  // Lines: hog (red), tee and back (thin), centre line dashed.
  line(ctx, LINES.hog, '#d83a34', 5);
  line(ctx, LINES.tee, 'rgba(30,70,120,0.5)', 2);
  line(ctx, LINES.back, 'rgba(30,70,120,0.65)', 3);
  ctx.strokeStyle = 'rgba(30,70,120,0.4)'; ctx.lineWidth = 2; ctx.setLineDash([12, 10]);
  ctx.beginPath(); ctx.moveTo(SHEET.x + 8, LINES.centerY); ctx.lineTo(SHEET.x + SHEET.w - 8, LINES.centerY); ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, 'HOG LINE', LINES.hog, SHEET.y + 20, '#b02a24');
  label(ctx, 'BACK LINE', LINES.back - 34, SHEET.y + 20, '#33587e');
  label(ctx, 'THE HOUSE', HOUSE.x, HOUSE.y + HOUSE.r + 24, '#33587e');
  // Hack: two rubber footholds where every delivery starts.
  ctx.fillStyle = '#22364e';
  roundRect(ctx, HACK.x - 26, HACK.y - 34, 16, 26, 4); ctx.fill();
  roundRect(ctx, HACK.x - 26, HACK.y + 8, 16, 26, 4); ctx.fill();
  label(ctx, 'HACK', HACK.x - 18, HACK.y + 62, '#33587e');
  // Counting stones get a gold halo so the score reads at a glance.
  if (g.counting) for (const s of g.counting) {
    ctx.strokeStyle = 'rgba(242,183,5,0.95)'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 5, 0, 7); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(140,190,230,0.8)'; ctx.lineWidth = 2;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); ctx.stroke();
}

function line(ctx, x, color, w) {
  ctx.strokeStyle = color; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x, SHEET.y + 4); ctx.lineTo(x, SHEET.y + SHEET.h - 4); ctx.stroke();
}
function label(ctx, text, x, y, color) {
  ctx.fillStyle = color; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}

// The brush trail: glossy swept streaks that stay on the ice for the end.
function drawTrail(ctx, g) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const t of g.trail) {
    ctx.strokeStyle = `rgba(90,170,235,${0.42 * t.a})`;
    ctx.lineWidth = 21;
    ctx.beginPath(); ctx.moveTo(t.x1, t.y1); ctx.lineTo(t.x2, t.y2); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.62 * t.a})`;
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(t.x1, t.y1); ctx.lineTo(t.x2, t.y2); ctx.stroke();
    ctx.strokeStyle = `rgba(70,150,220,${0.5 * t.a})`;
    ctx.lineWidth = 3;
    for (const off of [-6, 0, 6]) {
      ctx.beginPath(); ctx.moveTo(t.x1, t.y1 + off); ctx.lineTo(t.x2, t.y2 + off); ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawStone(ctx, s, g) {
  const team = TEAMS[s.team];
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(20,45,75,0.30)';
  ctx.beginPath(); ctx.ellipse(3, 6, STONE_R, STONE_R * 0.82, 0, 0, 7); ctx.fill();
  const granite = ctx.createRadialGradient(-6, -7, 3, 0, 0, STONE_R + 2);
  granite.addColorStop(0, '#9fb2c4'); granite.addColorStop(0.55, '#5d7186'); granite.addColorStop(1, '#33465c');
  ctx.fillStyle = granite;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(15,30,50,0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(230,242,252,0.75)'; ctx.lineWidth = 2.4; // running band
  ctx.beginPath(); ctx.arc(0, 0, STONE_R - 3.4, 0, 7); ctx.stroke();
  ctx.rotate(s.angle);
  ctx.fillStyle = '#c8d6e4'; // bolted handle plate
  ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, 7); ctx.fill();
  ctx.strokeStyle = team.dark; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.stroke();
  ctx.strokeStyle = team.handle; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.stroke();
  ctx.restore();
  if (g && g.delivered === s && s.moving) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 6, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
}

// Two sweepers run beside the delivered stone, brooms scrubbing the ice in
// front of it; they scrub harder (and the trail brightens) while you sweep.
function drawSweepers(ctx, g, time) {
  const s = g.delivered;
  const sp = Math.hypot(s.vx, s.vy) || 1;
  const ux = s.vx / sp, uy = s.vy / sp, px = -uy, py = ux;
  for (const side of [-1, 1]) {
    const bx = s.x + ux * 42 + px * side * 34;
    const by = s.y + uy * 42 + py * side * 34;
    const scrub = Math.sin(time * (g.sweeping ? 26 : 9) + side * 2) * (g.sweeping ? 11 : 5);
    const hx = bx + ux * scrub, hy = by + uy * scrub;
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - ux * 30 - px * side * 16, hy - uy * 30 - py * side * 16); ctx.stroke();
    ctx.fillStyle = g.sweeping ? '#ffb300' : '#d98e04'; // brush head
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(Math.atan2(uy, ux));
    roundRect(ctx, -5, -15, 10, 30, 4); ctx.fill(); ctx.restore();
    const ox = hx - ux * 52 - px * side * 26, oy = hy - uy * 52 - py * side * 26;
    ctx.fillStyle = TEAMS[s.team].handle; // sweeper jacket, team colour
    ctx.beginPath(); ctx.arc(ox, oy, 13, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(10,25,45,0.7)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#f2c79b'; // head
    ctx.beginPath(); ctx.arc(ox + ux * 4, oy + uy * 4, 6, 0, 7); ctx.fill();
  }
  if (g.sweeping) {
    ctx.fillStyle = '#0d3a63'; ctx.font = `800 17px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('SWEEPING — stone runs farther, holds its line', s.x, s.y - 52);
  }
}

// Dotted predicted path: simulated with the same friction and curl, so the
// bend you see is the bend you get (before sweeping changes it).
function drawAim(ctx, g, time) {
  const team = TEAMS[g.turn];
  let x = HACK.x, y = HACK.y;
  let vx = Math.cos(g.aimAngle) * g.aimPower, vy = Math.sin(g.aimAngle) * g.aimPower;
  ctx.fillStyle = team.handle;
  for (let i = 0; i < 260; i++) {
    const sp = Math.hypot(vx, vy);
    if (sp < 26) break;
    const curl = g.spin * 17 * Math.min(2.2, 190 / Math.max(sp, 60));
    vx += (-vy / sp) * curl * 0.045; vy += (vx / sp) * curl * 0.045;
    const slow = Math.max(0, sp - 96 * 0.045) / sp;
    vx *= slow; vy *= slow; x += vx * 0.045; y += vy * 0.045;
    if (i % 4 === 0) {
      ctx.globalAlpha = 0.85 - i / 340;
      ctx.beginPath(); ctx.arc(x, y, 4.2, 0, 7); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = team.handle; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, STONE_R, 0, 7); ctx.stroke();
  ctx.fillStyle = '#0d3a63'; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('predicted rest', x, y - STONE_R - 9);
  drawStone(ctx, { team: g.turn, x: HACK.x, y: HACK.y, angle: g.spin * 0.7, moving: false }, null);
  void time;
}

function drawHud(ctx, g) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff'; ctx.font = `800 25px ${FONT}`;
  ctx.fillText('The Broom Decides Who Sleeps in the House', 56, 42);
  ctx.fillStyle = '#9fc6e8'; ctx.font = `600 15px ${FONT}`;
  ctx.fillText('You are RED · Yellow skip plays the other stones · closest stone to the button scores', 56, 66);
  // Scoreboard card, top right: end, score, hammer, stones left.
  const x = 806, y = 16, w = 418, h = 86;
  ctx.fillStyle = 'rgba(8,24,44,0.88)';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(140,190,230,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#ffd54f'; ctx.font = `800 19px ${FONT}`;
  ctx.fillText(`END ${Math.min(g.end, MATCH.ends)} / ${MATCH.ends}`, x + 16, y + 30);
  ctx.fillStyle = '#ffffff'; ctx.font = `800 21px ${FONT}`;
  ctx.fillText(`RED ${g.score[0]}  —  ${g.score[1]} YELLOW`, x + 150, y + 30);
  ctx.font = `700 16px ${FONT}`;
  ctx.fillStyle = TEAMS[g.hammer].light;
  ctx.fillText(`HAMMER: ${TEAMS[g.hammer].name} throws last`, x + 16, y + 58);
  ctx.fillStyle = '#cfe6f7'; ctx.font = `600 14px ${FONT}`;
  const endsLine = g.endScores.map((e, i) => `E${i + 1} ${e[0]}-${e[1]}`).join('   ');
  ctx.fillText(endsLine || 'no end scored yet', x + 16, y + 80);
  // Stones remaining this end, as handle-coloured pips (red row, yellow row).
  for (let t = 0; t < 2; t++) {
    for (let i = 0; i < MATCH.stonesPerEnd; i++) {
      ctx.fillStyle = i < g.left[t] ? TEAMS[t].handle : 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(x + 282 + i * 22, y + 50 + t * 23, 7.5, 0, 7); ctx.fill();
    }
  }
}

function drawFooter(ctx, g, time) {
  const y = 632;
  ctx.fillStyle = 'rgba(8,24,44,0.85)';
  roundRect(ctx, 56, y, 1168, 72, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(140,190,230,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff'; ctx.font = `700 18px ${FONT}`;
  ctx.fillText(g.message, 76, y + 30);
  ctx.fillStyle = '#9fc6e8'; ctx.font = `600 14.5px ${FONT}`;
  ctx.fillText('Aim mouse/←→ · Handle Q/E · Hold SPACE/mouse: charge, release: deliver · Hold while sliding: SWEEP', 76, y + 56);
  if (g.phase === 'aim' || g.phase === 'charge' || g.phase === 'aiAim') {
    // Power meter: draw weight marked, take-out weight at the top.
    const mx = 894, mw = 310;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, mx, y + 14, mw, 18, 9); ctx.fill();
    const frac = (g.aimPower - 185) / (640 - 185);
    const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
    grad.addColorStop(0, '#4fc3f7'); grad.addColorStop(0.55, '#ffd54f'); grad.addColorStop(1, '#ef5350');
    ctx.fillStyle = grad;
    roundRect(ctx, mx, y + 14, Math.max(12, mw * frac), 18, 9); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = `700 12px ${FONT}`;
    ctx.fillText('HOG', mx + 2, y + 47);
    ctx.fillText('DRAW', mx + mw * 0.4, y + 47);
    ctx.fillText('TAKE-OUT', mx + mw - 62, y + 47);
    ctx.fillStyle = '#ffd54f'; ctx.font = `800 14px ${FONT}`;
    const curlWord = g.spin < -0.1 ? 'curls UP (in-turn)' : g.spin > 0.1 ? 'curls DOWN (out-turn)' : 'no handle';
    ctx.fillText(`handle: ${curlWord}`, mx, y + 66);
    void time;
  }
  // Live shot readout: who is shot stone right now.
  const live = g.stones.filter(s => !s.out);
  if (live.length) {
    const best = live.reduce((a, b) => (distToButton(a) < distToButton(b) ? a : b));
    if (distToButton(best) <= HOUSE.r + 8) {
      // Pill on the ice, top-left, clear of the meter and the message.
      ctx.fillStyle = 'rgba(8,24,44,0.88)';
      roundRect(ctx, 72, SHEET.y + 14, 196, 30, 15); ctx.fill();
      ctx.fillStyle = TEAMS[best.team].light; ctx.font = `800 15px ${FONT}`;
      ctx.fillText(`SHOT STONE: ${TEAMS[best.team].name}`, 90, SHEET.y + 35);
    }
  }
}

function drawBanner(ctx, g) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,18,36,0.62)';
  ctx.fillRect(0, 250, VIEW.w, 210);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd54f'; ctx.font = `900 52px ${FONT}`;
  ctx.fillText(g.banner.title, VIEW.w / 2, 338);
  ctx.fillStyle = '#ffffff'; ctx.font = `700 23px ${FONT}`;
  ctx.fillText(g.banner.sub, VIEW.w / 2, 384);
  if (g.banner.hint) {
    ctx.fillStyle = '#9fc6e8'; ctx.font = `600 18px ${FONT}`;
    ctx.fillText(g.banner.hint, VIEW.w / 2, 424);
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
