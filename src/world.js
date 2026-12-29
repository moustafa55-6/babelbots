// The island: five places, fruit, and four robots. Pure drawing and animation, no learning here.
import { word } from './lang.js';
export const ICON = ['🍎', '🍌', '🍇', '🍈', '🍒'];
export const SPOT = [[450, 80], [760, 285], [450, 480], [140, 285], [450, 285]];
const HOME = [[215, 110], [685, 110], [215, 450], [685, 450]];
export const COLORS = ['#7cf5c4', '#ffd166', '#ff7aa2', '#7ab8ff'];
const LABEL = ['NORTH', 'EAST', 'SOUTH', 'WEST', 'CENTER'];
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function fruitAt(c, f, x, y, size) { c.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(ICON[f], x, y); }
function bubble(c, x, y, text, color, thought) {
  c.font = '800 30px ui-monospace,monospace';
  const w = Math.max(c.measureText(text).width + 30, 70), h = 50, bx = x - w / 2, by = y - h;
  c.fillStyle = thought ? '#1b2444' : color; c.strokeStyle = color; c.lineWidth = 2;
  c.beginPath(); c.roundRect(bx, by, w, h, 18); c.fill(); c.stroke();
  c.beginPath(); c.arc(x, y + 7, 5, 0, 7); c.fill();
  c.fillStyle = '#06121f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, by + h / 2 + 1);
}
function robot(c, x, y, color, now, small) {
  const s = small ? 0.7 : 1, bob = Math.sin(now / 300 + x) * 2;
  c.save(); c.translate(x, y + bob); c.scale(s, s);
  c.fillStyle = '#0006'; c.beginPath(); c.ellipse(0, 34 - bob, 28, 7, 0, 0, 7); c.fill();
  c.strokeStyle = color; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -26); c.lineTo(0, -38); c.stroke();
  c.fillStyle = color; c.beginPath(); c.arc(0, -40, 5, 0, 7); c.fill();
  c.beginPath(); c.roundRect(-26, -26, 52, 40, 14); c.fill();
  c.beginPath(); c.roundRect(-18, 16, 36, 16, 6); c.fill();
  c.fillStyle = '#08101f'; c.beginPath(); c.roundRect(-19, -18, 38, 22, 9); c.fill();
  c.fillStyle = color; const blink = (now + x * 7) % 3400 < 120 ? 1 : 4;
  c.beginPath(); c.ellipse(-8, -7, 4, blink, 0, 0, 7); c.ellipse(8, -7, 4, blink, 0, 0, 7); c.fill();
  c.restore();
}

export class World {
  constructor(canvas) { this.c = canvas.getContext('2d'); this.scene = null; this.sparks = []; }
  show(scene, now) { this.scene = { ...scene, start: now, burst: false }; }
  /** Progress of the current scene, 0 to 1. */
  age(now, dur) { return this.scene ? Math.min(1, (now - this.scene.start) / dur) : 1; }
  draw(now, dur, newborn) {
    const c = this.c, S = this.scene, t = this.age(now, dur);
    const g = c.createRadialGradient(450, 280, 40, 450, 280, 520); g.addColorStop(0, '#17325a'); g.addColorStop(1, '#090e1f');
    c.fillStyle = g; c.fillRect(0, 0, 900, 560);
    c.fillStyle = '#12483f55'; c.beginPath(); c.ellipse(450, 280, 415, 265, 0, 0, 7); c.fill();
    SPOT.forEach(([x, y], i) => {
      c.fillStyle = '#0b1530cc'; c.strokeStyle = '#2b3b66'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 92, 54, 0, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#7d8cb8'; c.font = '700 12px system-ui'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(LABEL[i], x, y + 44);
      for (let f = 0; f < 5; f++) { c.globalAlpha = 0.28; fruitAt(c, f, x - 56 + f * 28, y - 2, 20); c.globalAlpha = 1; }
    });
    const pos = HOME.map(p => [...p]);
    if (S) {
      const walk = ease(Math.max(0, Math.min(1, (t - 0.38) / 0.32)));
      const [hx, hy] = HOME[S.listener], [tx, ty] = SPOT[S.guessPlace];
      pos[S.listener] = [lerp(hx, tx + 30, walk), lerp(hy, ty - 6, walk)];
      if (S.speaker !== null) {
        const [sx, sy] = SPOT[S.place];
        c.setLineDash([4, 8]); c.strokeStyle = COLORS[S.speaker]; c.globalAlpha = 0.6; c.beginPath(); c.moveTo(...HOME[S.speaker]); c.lineTo(sx, sy); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
        c.fillStyle = '#ffd16633'; c.beginPath(); c.arc(sx, sy - 6, 30 + Math.sin(now / 150) * 4, 0, 7); c.fill();
        fruitAt(c, S.fruit, sx, sy - 6, 40);
        if (t > 0.16 && t < 0.5) {
          const q = ((t - 0.16) / 0.34);
          c.strokeStyle = COLORS[S.speaker]; c.lineWidth = 2;
          for (let k = 0; k < 3; k++) { const rr = ((q * 1.6 + k / 3) % 1) * 130; c.globalAlpha = 1 - rr / 130; c.beginPath(); c.arc(...HOME[S.speaker], 34 + rr, 0, 7); c.stroke(); }
          c.globalAlpha = 1;
        }
      }
    }
    pos.forEach(([x, y], i) => robot(c, x, y, COLORS[i], now, i === newborn));
    if (newborn !== null) { c.fillStyle = '#fff'; c.font = '700 13px system-ui'; c.textAlign = 'center'; c.fillText('newborn', pos[newborn][0], pos[newborn][1] + 46); }
    if (!S) return;
    if (t > 0.14) {
      const [x, y] = S.speaker === null ? [450, 215] : HOME[S.speaker];
      bubble(c, x, y - 46, word(S.msg), S.speaker === null ? '#fff' : COLORS[S.speaker]);
    }
    if (t > 0.7) {
      const [x, y] = pos[S.listener]; fruitAt(c, S.guessFruit, x - 46, y - 2, 34);
      if (S.speaker !== null) {
        const ok = S.guessFruit === S.fruit && S.guessPlace === S.place;
        c.font = '900 40px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ok ? '#7cf5c4' : '#ff6b6b'; c.fillText(ok ? '✓' : '✗', x + 46, y - 12);
        if (ok && !S.burst) { S.burst = true; for (let i = 0; i < 28; i++) this.sparks.push({ x, y, vx: Math.cos(i) * (1 + Math.random() * 3), vy: Math.sin(i) * (1 + Math.random() * 3), life: 1, col: COLORS[i % 4] }); }
      }
    }
    this.sparks = this.sparks.filter(p => p.life > 0);
    for (const p of this.sparks) { p.x += p.vx; p.y += p.vy; p.life -= 0.025; c.globalAlpha = Math.max(0, p.life); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, 4, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }
}
