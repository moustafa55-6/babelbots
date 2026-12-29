import { Tribe, HELD_OUT, FRUITS, PLACES, SYL, grammar, word, rng } from './lang.js';
import { World, ICON } from './world.js';

const $ = id => document.getElementById(id);
const world = new World($('world'));
const HUE = [165, 45, 345, 215, 280, 100, 20, 190];
const paint = s => `<span style="color:hsl(${HUE[s]} 90% 70%)">${SYL[s]}</span>`;
const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed')) || 12;
let tribe, running, newborn, newbornUntil, lastUI, lastStep, carry, holdUntil, look, audio = null, soundOn = false;

function reset(s) {
  tribe = new Tribe(s); look = rng(s + 99); running = false; newborn = null; carry = 0; holdUntil = 0; lastUI = 0; world.scene = null;
  tribe.history = [[0, tribe.exam(), tribe.exam(HELD_OUT)]];
  $('learn').textContent = '▶ Let them talk'; $('heard').textContent = '';
  update();
}

function beep(msg) {
  if (!soundOn) return;
  msg.forEach((s, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + i * 0.17;
    o.type = 'triangle'; o.frequency.value = 260 * 2 ** (s / 6);
    g.gain.setValueAtTime(0.12, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.15);
    o.connect(g).connect(audio.destination); o.start(at); o.stop(at + 0.16);
  });
}

/** One visible game. It only shows what the robots would do right now, it does not teach them. */
function stage(now) {
  const i = (look() * 4) | 0; let j = (look() * 3) | 0; if (j >= i) j++;
  const fruit = (look() * 5) | 0, place = (look() * 5) | 0;
  const msg = tribe.bots[i].speak(fruit, place), [guessFruit, guessPlace] = tribe.bots[j].hear(msg); // best guesses, like the exam
  world.show({ speaker: i, listener: j, fruit, place, msg, guessFruit, guessPlace }, now);
  const ok = guessFruit === fruit && guessPlace === place;
  $('story').textContent = `Robot ${i + 1} sees ${ICON[fruit]} ${FRUITS[fruit]} in the ${PLACES[place]} and says “${word(msg)}”. Robot ${j + 1} goes ${PLACES[guessPlace]} and picks ${ICON[guessFruit]}. ${ok ? 'Understood!' : 'Lost in translation.'}`;
  beep(msg);
}

function chart() {
  const c = $('chart').getContext('2d'), W = 520, H = 190, hist = tribe.history, max = Math.max(40000, hist.at(-1)[0]);
  c.clearRect(0, 0, W, H); c.font = '12px system-ui'; c.textAlign = 'left';
  for (const v of [0, 0.5, 1]) { const y = H - 16 - v * (H - 34); c.strokeStyle = '#222c4d'; c.beginPath(); c.moveTo(34, y); c.lineTo(W, y); c.stroke(); c.fillStyle = '#93a0c4'; c.fillText(`${v * 100}%`, 0, y + 4); }
  [[1, '#7cf5c4', 'practised'], [2, '#ffd166', 'never heard']].forEach(([k, col, name], n) => {
    c.strokeStyle = col; c.lineWidth = 3; c.beginPath();
    hist.forEach((h, i) => c[i ? 'lineTo' : 'moveTo'](34 + (h[0] / max) * (W - 36), H - 16 - h[k] * (H - 34))); c.stroke(); c.lineWidth = 1;
    c.fillStyle = col; c.fillText(`● ${name}`, 40 + n * 100, 11);
  });
}

function update() {
  const [, acc, held] = tribe.history.at(-1);
  $('games').textContent = tribe.games.toLocaleString('en');
  $('acc').textContent = `${Math.round(acc * 100)}%`; $('held').textContent = `${Math.round(held * 100)}%`;
  const dict = tribe.dictionary(), g = grammar(dict), found = g[0].names !== g[1].names && g.every(x => x.score > 0.8);
  $('grammar').innerHTML = found
    ? g.map(x => `<div><span>${x.slot ? '2nd' : '1st'} syllable names the <b>${x.names}</b></span><span>${Math.round(x.score * 100)}%</span></div>`).join('') + '<p class="hint">Nobody told them to split meaning this way.</p>'
    : '<p class="hint">No grammar yet. Just noise…</p>';
  $('dict').innerHTML = `<tr><th></th>${PLACES.map(p => `<th>${p}</th>`).join('')}</tr>` + FRUITS.map((f, i) =>
    `<tr><th>${ICON[i]} ${f}</th>${dict.slice(i * 5, i * 5 + 5).map(d => `<td class="${d.heldOut ? 'held' : ''}" style="opacity:${0.35 + 0.65 * d.agree ** 2}" title="${Math.round(d.agree * 100)}% of robots agree">${d.msg.map(paint).join('')}</td>`).join('')}</tr>`).join('');
  chart();
}

function frame(now) {
  const rate = Number($('speed').value), dt = Math.min(0.1, (now - (lastStep || now)) / 1000); lastStep = now;
  if (running) {
    carry += dt * rate;
    while (carry >= 1) {
      tribe.play(); carry--;
      if (tribe.games % 1000 === 0) tribe.history.push([tribe.games, tribe.exam(), tribe.exam(HELD_OUT)]);
    }
  }
  if (newborn !== null && tribe.games > newbornUntil) newborn = null;
  const dur = rate > 5000 ? 1700 : 2800;
  if (world.age(now, dur) >= 1 && now > holdUntil) stage(now);
  world.draw(now, dur, newborn);
  if (now - lastUI > 400) { update(); lastUI = now; }
  requestAnimationFrame(frame);
}

$('learn').onclick = () => { running = !running; $('learn').textContent = running ? '⏸ Pause' : '▶ Let them talk'; };
$('reset').onclick = () => reset((seed = (Math.random() * 1e6) | 0));
$('baby').onclick = () => {
  tribe.birth(); newborn = 3; newbornUntil = tribe.games + 8000;
  tribe.history.push([tribe.games, tribe.exam(), tribe.exam(HELD_OUT)]); world.scene = null;
  if (!running) $('learn').click();
  update();
};
$('sound').onclick = () => { audio ??= new AudioContext(); audio.resume(); soundOn = !soundOn; $('sound').textContent = soundOn ? '🔊 Sound on' : '🔈 Sound off'; };
for (const id of ['s0', 's1']) $(id).innerHTML = SYL.map((s, i) => `<option value="${i}">${s}</option>`).join('');
$('say').onclick = () => {
  const msg = [Number($('s0').value), Number($('s1').value)], j = (look() * 4) | 0, now = performance.now();
  const [f, p] = tribe.bots[j].hear(msg);
  world.show({ speaker: null, listener: j, msg, guessFruit: f, guessPlace: p }, now); holdUntil = now + 4500; beep(msg);
  $('heard').textContent = `Robot ${j + 1} understood: ${ICON[f]} ${FRUITS[f]} in the ${PLACES[p]}.`;
  $('story').textContent = `You said “${word(msg)}”. ${$('heard').textContent}`;
};

reset(seed);
requestAnimationFrame(frame);
