'use strict';
(() => {
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

const store = {
  get(k, d) { try { const v = localStorage.getItem('wordrain:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('wordrain:' + k, JSON.stringify(v)); } catch (e) {} }
};

/* =================== words =================== */
const WORDS = (`
rain drop mist fog dew wet sky sea air sun ray wind gust hail snow cold warm grey blue wave pond lake pool tide flow
drip drum beat hum tune song note key bell horn harp sing play echo glow dusk dawn moon star calm soft loud fast slow
deep high low time life home tree leaf root seed moss fern rose lily bird wing nest owl fox cat bee elk hen cup tea
jam pie bun egg salt milk corn rice bean soup cake gold iron jade ruby opal zinc wire rope knot sail boat ship dock
port road path lane town city park yard door gate wall roof room lamp bed rug map pen ink book page word line poem
tale myth hero king rook card game ball kite toy art clay silk wool coat hood boot shoe sock hat fan arm eye ear hand
foot face hair nose heart mind soul hope wish love kind brave bold wild free true near far open spin jump run walk
swim fly dive rise fall grow bloom melt cool heat gray dark pale mild damp fizz buzz ring sway drift flip tap zip
cloud storm flood river brook creek ocean shore beach coast splash shower spring autumn winter summer season breeze
misty rainy windy stormy cloudy sunny frost chill thaw swirl ripple puddle trickle stream torrent gutter window glass
pane cozy candle blanket pillow kettle cocoa coffee muffin cookie toast honey maple lemon ginger pepper basil cedar
willow birch aspen poplar meadow valley canyon island forest garden orchard harbor bridge tunnel castle tower
village market bakery studio library piano violin cello flute guitar banjo organ trumpet cymbal rhythm tempo chord
melody harmony octave treble sonata ballad lullaby chorus verse encore concert anthem opera jazz blues swing waltz
tango dance twirl glide float hover shimmer sparkle glisten gleam flicker twinkle whisper murmur rustle patter pitter
splatter drizzle sprinkle droplet raindrop dewdrop rainbow umbrella raincoat galoshes wellies overcast humid tropical
monsoon typhoon cyclone tempest thunder lightning downpour deluge cloudburst rainfall snowfall hailstone sleet
puddles gentle steady sudden quiet silent restless endless distant golden silver velvet crystal amber indigo violet
scarlet crimson emerald saffron coral ivory ebony pearl copper bronze marble granite pebble boulder sand dune desert
tundra glacier iceberg volcano meteor comet planet galaxy nebula cosmos orbit rocket signal beacon lantern compass
journey voyage anchor paddle rudder captain sailor pirate treasure riddle puzzle mystery secret legend
wonder magic dream sleep night evening morning noon today tomorrow always never maybe perhaps listen gather wander
ponder imagine create build craft paint sketch draw write read learn teach share smile laugh giggle chuckle blink
breathe relax pause resume gallop canter trot sprint dash bolt leap bounce tumble scatter shatter flutter tremble
keyboard typing letter sentence paragraph chapter story novel author poet artist singer drummer pianist composer
conductor orchestra symphony nocturne prelude fugue minuet serenade rhapsody overture crescendo staccato legato
allegro adagio andante vivace fortissimo pianissimo metronome tuning resonance vibration frequency acoustic
electric magnetic gravity balance courage patience kindness gratitude laughter sunshine moonlight starlight twilight
horizon skyline seaside riverbank waterfall rainforest thunderclap raincloud windswept weathervane barometer
forecast meteorology atmosphere condensation evaporation precipitation
harmonica xylophone saxophone accordion clarinet trombone piccolo bassoon oboe ukulele mandolin tambourine chandelier
watermelon sunflowers springtime wintertime summertime rainwater windshield butterflies hummingbird nightingale
firecracker celebration imagination thunderbolt thunderstorm counterpoint instrumental choreography grandparents
strawberries headquarters breathtaking marshmallows cloudberries thunderstorms improvisation accompaniment
orchestration unforgettable extraordinary neighbourhood waterproofing mathematician
`).trim().split(/\s+/).filter((w, i, a) => /^[a-z]+$/.test(w) && a.indexOf(w) === i);
const BY_LEN = {};
for (const w of WORDS) (BY_LEN[w.length] = BY_LEN[w.length] || []).push(w);

/* =================== music =================== */
const PCN = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const acc = s => s === '#' ? 1 : s === 'b' ? -1 : 0;
function noteNum(t) { const m = /^([A-G])(#|b)?(\d)$/.exec(t); return 12 * (+m[3] + 1) + PCN[m[1]] + acc(m[2]); }
function chordNotes(name) {
  const m = /^([A-G])(#|b)?(m?)$/.exec(name);
  const root = (PCN[m[1]] + acc(m[2]) + 12) % 12;
  const tri = [root, root + (m[3] ? 3 : 4), root + 7].map(p => { let x = 48 + (p % 12); if (x < 52) x += 12; return x; }).sort((a, b) => a - b);
  return [36 + root, ...tri];
}
// Score notation. One slot = one typed letter.
//   E4:2  note E4 lasting 2 slots (the 2nd letter holds it)   r:1  rest
//   [Am]  chord change on the next slot                         |    bar line
function score(src, beat, tr = 0) {
  const slots = []; let chord = null, barPos = 0, barStart = true;
  for (const tok of src.trim().split(/\s+/)) {
    if (tok === '|') { barPos = 0; barStart = true; continue; }
    const c = /^\[(.+)\]$/.exec(tok);
    if (c) { chord = chordNotes(c[1]); continue; }
    const m = /^([A-G][#b]?\d|r)(?::(\d+))?$/.exec(tok);
    if (!m) throw new Error('bad score token ' + tok);
    const len = +(m[2] || 1), pitch = m[1] === 'r' ? null : noteNum(m[1]) + tr;
    for (let i = 0; i < len; i++) {
      slots.push({ kind: pitch == null ? 'rest' : i ? 'hold' : 'on', m: pitch, chord: i ? null : chord, bar: barStart && !i, beat: barPos % beat === 0, bp: barPos });
      if (!i) chord = null;
      barStart = false; barPos++;
    }
  }
  return slots;
}
function tune(id, name, by, beat, tr, pickup, body) {
  return { id, name, by, beat, pickup: pickup ? score(pickup, beat, tr) : [], body: score(body, beat, tr) };
}
const SONGS = [
  // slot = eighth note, 2 letters per beat
  tune('ode', 'Ode to Joy', 'Ludwig van Beethoven · 1824', 2, 12, '', `
    [C] E4:2 E4:2 F4:2 G4:2 | [G] G4:2 F4:2 E4:2 D4:2 | [C] C4:2 C4:2 D4:2 E4:2 | [G] E4:3 D4:1 D4:4 |
    [C] E4:2 E4:2 F4:2 G4:2 | [G] G4:2 F4:2 E4:2 D4:2 | [C] C4:2 C4:2 D4:2 E4:2 | [G] D4:3 [C] C4:1 C4:4 |
    [G] D4:2 D4:2 E4:2 [C] C4:2 | [G] D4:2 E4:1 F4:1 E4:2 [C] C4:2 | [G] D4:2 E4:1 F4:1 E4:2 D4:2 | [C] C4:2 D4:2 [G] G3:4 |
    [C] E4:2 E4:2 F4:2 G4:2 | [G] G4:2 F4:2 E4:2 D4:2 | [C] C4:2 C4:2 D4:2 E4:2 | [G] D4:3 [C] C4:1 C4:4`),
  // slot = sixteenth note in 3/8
  tune('elise', 'Für Elise', 'Ludwig van Beethoven · 1810', 2, 0, 'E5 D#5', `
    [Am] E5 D#5 E5 B4 D5 C5 | [Am] A4:2 r C4 E4 A4 | [E] B4:2 r E4 G#4 B4 | [Am] C5:2 r E4 E5 D#5 |
    [Am] E5 D#5 E5 B4 D5 C5 | [Am] A4:2 r C4 E4 A4 | [E] B4:2 r E4 C5 B4 | [Am] A4:2 r B4 C5 D5 |
    [C] E5:3 G4 F5 E5 | [G] D5:3 F4 E5 D5 | [Am] C5:3 E4 D5 C5 | [E] B4:2 r E4 E5 D#5`),
  // slot = quarter note
  tune('twinkle', 'Twinkle Twinkle', 'French folk tune · 1761', 1, 12, '', `
    [C] C4 C4 G4 G4 | [F] A4 A4 [C] G4:2 | [F] F4 F4 [C] E4 E4 | [G] D4 D4 [C] C4:2 |
    [C] G4 G4 [F] F4 F4 | [C] E4 E4 [G] D4:2 | [C] G4 G4 [F] F4 F4 | [C] E4 E4 [G] D4:2 |
    [C] C4 C4 G4 G4 | [F] A4 A4 [C] G4:2 | [F] F4 F4 [C] E4 E4 | [G] D4 D4 [C] C4:2`),
  // slot = eighth note
  tune('jacques', 'Frère Jacques', 'French round · 18th century', 2, 12, '', `
    [C] C4:2 D4:2 E4:2 C4:2 | [C] C4:2 D4:2 E4:2 C4:2 | [C] E4:2 F4:2 G4:4 | [C] E4:2 F4:2 G4:4 |
    [C] G4 A4 G4 F4 E4:2 C4:2 | [C] G4 A4 G4 F4 E4:2 C4:2 | [C] C4:2 [G] G3:2 [C] C4:4 | [C] C4:2 [G] G3:2 [C] C4:4`),
  // slot = eighth note in 3/4
  tune('greensleeves', 'Greensleeves', 'English folk song · 1580', 2, 0, 'A4:2', `
    [Am] C5:4 D5:2 | [G] E5:3 F5 E5:2 | [G] D5:4 B4:2 | [Em] G4:3 A4 B4:2 |
    [Am] C5:4 A4:2 | [Am] A4:3 G#4 A4:2 | [E] B4:4 G#4:2 | [E] E4:4 A4:2 |
    [Am] C5:4 D5:2 | [G] E5:3 F5 E5:2 | [G] D5:4 B4:2 | [Em] G4:3 A4 B4:2 |
    [Am] C5:3 B4 A4:2 | [E] G#4:3 F#4 G#4:2 | [Am] A4:6 |
    [C] G5:6 | [C] G5:3 F#5 E5:2 | [G] D5:4 B4:2 | [Em] G4:3 A4 B4:2 |
    [Am] C5:4 A4:2 | [Am] A4:3 G#4 A4:2 | [E] B4:4 G#4:2 | [E] E4:6 |
    [C] G5:6 | [C] G5:3 F#5 E5:2 | [G] D5:4 B4:2 | [Em] G4:3 A4 B4:2 |
    [Am] C5:3 B4 A4:2 | [E] G#4:3 F#4 G#4:2 | [Am] A4:4 A4:2`),
  // slot = eighth note
  tune('canon', 'Canon', 'Johann Pachelbel · c. 1680', 2, 0, '', `
    [C] E5:2 D5:2 [G] C5:2 B4:2 | [Am] A4:2 G4:2 [Em] A4:2 B4:2 | [F] C5:2 B4:2 [C] A4:2 G4:2 | [F] F4:2 E4:2 [G] F4:2 D4:2 |
    [C] C4 E4 G4 F4 [G] E4 C4 E4 D4 | [Am] C4 A3 C4 G4 [Em] F4 A4 G4 F4 | [F] E4 C4 D4 B4 [C] C5 E5 G5 G4 | [F] A4 F4 G4 E4 [G] D4 G4 F4 G4`),
  { id: 'improv', name: 'Improvise', by: 'free letters · C pentatonic · type any word', improv: true },
];
const PENTA = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
const CHORDS = [
  { n: 'C', pcs: [0, 4, 7], w: 5 }, { n: 'F', pcs: [5, 9, 0], w: 4 }, { n: 'G', pcs: [7, 11, 2], w: 4 },
  { n: 'Am', pcs: [9, 0, 4], w: 4 }, { n: 'Dm', pcs: [2, 5, 9], w: 2.5 }, { n: 'Em', pcs: [4, 7, 11], w: 2 },
];
const noteHue = m => (190 + ((m % 12) * 7 * 23) % 150);   // aqua → violet → pink, per pitch class

/* =================== audio =================== */
let AC = null, master, bus, comp, dryG, revSend, delay, rainGain, rumbleGain;
let muted = !!store.get('muted', false);

function impulse(sec) {
  const rate = AC.sampleRate, len = Math.floor(rate * sec), buf = AC.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      lp += ((Math.random() * 2 - 1) - lp) * (.3 + .4 * (1 - t));
      d[i] = lp * Math.pow(1 - t, 2.6) * (1 - Math.exp(-i / (rate * .005)));
    }
  }
  return buf;
}
function noiseBuffer(sec) {
  const b = AC.createBuffer(1, Math.floor(AC.sampleRate * sec), AC.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function connectBus(g) { g.connect(dryG); g.connect(revSend); g.connect(delay); }

function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  try {
    AC = new C();
    comp = AC.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 16; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .25;
    master = AC.createGain(); master.gain.value = muted ? 0 : .9;
    comp.connect(master); master.connect(AC.destination);
    dryG = AC.createGain(); dryG.gain.value = .85; dryG.connect(comp);
    revSend = AC.createGain(); revSend.gain.value = .34;
    const conv = AC.createConvolver(); conv.buffer = impulse(3.2);
    const tone = AC.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 4800;
    revSend.connect(conv); conv.connect(tone); tone.connect(comp);
    // a soft dripping echo
    delay = AC.createDelay(1); delay.delayTime.value = .31;
    const fb = AC.createGain(); fb.gain.value = .22;
    const dlp = AC.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2400;
    const dOut = AC.createGain(); dOut.gain.value = .1;
    delay.connect(dlp); dlp.connect(fb); fb.connect(delay); dlp.connect(dOut); dOut.connect(comp);
    bus = AC.createGain(); connectBus(bus);
    // rain ambience: looped noise, band-limited
    const src = AC.createBufferSource(); src.buffer = noiseBuffer(3); src.loop = true;
    const hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500;
    rainGain = AC.createGain(); rainGain.gain.value = 0;
    src.connect(hp); hp.connect(lp); lp.connect(rainGain); rainGain.connect(master);
    const rlp = AC.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 160;
    rumbleGain = AC.createGain(); rumbleGain.gain.value = 0;
    src.connect(rlp); rlp.connect(rumbleGain); rumbleGain.connect(master);
    src.start();
  } catch (e) { AC = null; }
}

const PARTIALS = [[1, 1, 0], [2, .42, -3], [3, .2, 2], [4, .11, -4], [5, .06, 1], [6, .035, 0]];
let hammerBuf = null;
// Returns a handle so the note can be released when the next note (or a rest) arrives.
function piano(m, vel = .8, when = 0, dest = bus) {
  if (!AC) return null;
  const t = Math.max(AC.currentTime, when || 0);
  const f = 440 * Math.pow(2, (m - 69) / 12);
  const decay = clamp(3.4 - (m - 48) / 36 * 1.8, 1.4, 3.6);
  const out = AC.createGain();
  const peak = .24 * vel;
  out.gain.setValueAtTime(0, t);
  out.gain.linearRampToValueAtTime(peak, t + .004);
  out.gain.setTargetAtTime(peak * .55, t + .004, .1);
  out.gain.setTargetAtTime(0, t + .16, decay / 2.8);
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .5;
  lp.frequency.setValueAtTime(Math.min(13000, f * (10 + vel * 8)), t);
  lp.frequency.setTargetAtTime(Math.max(700, f * 3), t + .01, .3);
  const stopAt = t + decay * 2, oscs = [];
  for (const [h, a, cents] of PARTIALS) {
    const fr = f * h * Math.pow(2, cents / 1200) * (1 + .0004 * h * h);
    if (fr > 16000) continue;
    const o = AC.createOscillator(); o.type = 'sine'; o.frequency.value = fr;
    const g = AC.createGain();
    g.gain.setValueAtTime(a, t);
    g.gain.setTargetAtTime(a * .2, t + .02, decay / (1.5 + h));
    o.connect(g); g.connect(lp); o.start(t); o.stop(stopAt); oscs.push(o);
  }
  if (!hammerBuf) {
    hammerBuf = AC.createBuffer(1, Math.floor(AC.sampleRate * .03), AC.sampleRate);
    const d = hammerBuf.getChannelData(0);
    for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / d.length, 3);
  }
  const ns = AC.createBufferSource(); ns.buffer = hammerBuf;
  const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = clamp(f * 5, 900, 5000); bp.Q.value = .9;
  const ng = AC.createGain(); ng.gain.value = .1 * vel;
  ns.connect(bp); bp.connect(ng); ng.connect(out); ns.start(t);
  lp.connect(out); out.connect(dest);
  return { out, oscs, start: t, rel: .07 };
}
function noteOff(h, when) {
  if (!h || !AC) return;
  const t = Math.max(AC.currentTime, when || 0, h.start + .02), g = h.out.gain;
  try {
    if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t);
    else { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); }
    g.setTargetAtTime(0, t, h.rel);
    for (const o of h.oscs) o.stop(t + h.rel * 8);
  } catch (e) {}
}

function pad(notes, when = 0, dest = bus, vel = 1) {
  if (!AC) return null;
  const t = Math.max(AC.currentTime, when || 0);
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
  const out = AC.createGain(); out.gain.value = vel;
  lp.connect(out); out.connect(dest);
  const oscs = [];
  notes.forEach((m, i) => {
    const f = 440 * Math.pow(2, (m - 69) / 12);
    const g = AC.createGain();
    const peak = i === 0 ? .09 : .04;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + .05 + i * .012);
    g.gain.setTargetAtTime(peak * .55, t + .3, .8);
    g.gain.setTargetAtTime(0, t + 2, 2.2);
    for (const [type, det] of [['triangle', -5], ['sine', 6]]) {
      const o = AC.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det;
      o.connect(g); o.start(t); o.stop(t + 9); oscs.push(o);
    }
    g.connect(lp);
  });
  return { out, oscs, start: t, rel: .3 };
}

function thunk() {
  if (!AC) return;
  const t = AC.currentTime;
  const o = AC.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(52, t + .14);
  const g = AC.createGain(); g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + .2);
  o.connect(g); g.connect(dryG); o.start(t); o.stop(t + .22);
  const n = AC.createBufferSource(); n.buffer = noiseBuffer(.1);
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
  const ng = AC.createGain(); ng.gain.setValueAtTime(.15, t); ng.gain.exponentialRampToValueAtTime(.001, t + .09);
  n.connect(lp); lp.connect(ng); ng.connect(dryG); n.start(t);
}

function thunder(strength = 1, delaySec = 0) {
  if (!AC) return;
  const t = AC.currentTime + delaySec;
  const n = AC.createBufferSource(); n.buffer = noiseBuffer(3.2);
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass';
  lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(90, t + 2.4);
  const g = AC.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(.5 * strength, t + .06);
  g.gain.setTargetAtTime(.22 * strength, t + .08, .2);
  g.gain.setTargetAtTime(0, t + .6, .7);
  n.connect(lp); lp.connect(g); g.connect(comp); g.connect(revSend); n.start(t); n.stop(t + 3.2);
}

function shimmer(notes) {
  if (!AC) return;
  const t = AC.currentTime;
  notes.forEach((m, i) => piano(m, .45, t + .05 + i * .05));
}

function setMuted(v) {
  muted = v; store.set('muted', v);
  $('#mute').setAttribute('aria-pressed', String(v));
  $('#mute').setAttribute('aria-label', v ? 'Unmute sound' : 'Mute sound');
  if (AC) master.gain.setTargetAtTime(v ? 0 : .9, AC.currentTime, .05);
}

/* =================== state =================== */
const cv = $('#stage'), ctx = cv.getContext('2d');
let W = 0, H = 0, dpr = 1, kbH = 110, groundY = 600, puddleH = 26, fontPx = 22;
const KB = { low: 48, high: 84, keys: {} };
const keyGlow = new Map();     // midi → {v, hue}
const beams = new Map();

let songIdx = Math.max(0, SONGS.findIndex(s => s.id === store.get('tune', 'ode')));
const hashTune = (/tune=([a-z]+)/.exec(location.hash) || [])[1];
if (hashTune && SONGS.some(s => s.id === hashTune)) songIdx = SONGS.findIndex(s => s.id === hashTune);
const song = () => SONGS[songIdx];
const songMode = () => !song().improv;

const S = {
  mode: 'intro', words: [], target: null, particles: [], ripples: [], recent: [],
  score: 0, best: store.get('best', 0), combo: 0, maxCombo: 0, correct: 0, wrong: 0, cleared: 0, lives: 5,
  skill: 0, I: .12, stage: 0, maxStage: 0, spawnT: 0, t: 0, clock: 0, hits: [], wpm: 0, peakWpm: 0,
  songPos: 0, playPos: 0, loops: 0, voice: null, padH: null, accH: null, held: null,
  impIdx: 4, lastNote: 60, lastChord: null, rec: [], lastX: 0, gust: 1, slowT: 0,
  topY: 0, shake: 0, flash: 0, bolt: null, boltT: 10, ghostT: 0, sunT: 0,
};
const LIVES = 5;
const STAGES = ['Drizzle', 'Shower', 'Downpour', 'Thunderstorm', 'Monsoon'];
const STAGE_LINES = ['', 'A shower rolls in', 'It\'s pouring now', 'Thunderstorm overhead', 'Monsoon! Hold on'];
const stageOf = I => I < .2 ? 0 : I < .4 ? 1 : I < .6 ? 2 : I < .8 ? 3 : 4;
const fallTime = I => I <= 1 ? lerp(12.5, 3.8, I) : Math.max(3, 3.8 - (I - 1) * 6);
const spawnGap = I => lerp(2.6, .78, Math.min(I, 1.1));
const targetCps = I => lerp(1.5, 8.5, Math.min(I, 1.1));   // letters per second the rain delivers

/* =================== layout =================== */
let bgCanvas = null, cloudCanvas = [];
function resize() {
  const vv = window.visualViewport;
  W = window.innerWidth;
  H = Math.round(vv ? vv.height : window.innerHeight);
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  cv.style.top = (vv ? vv.offsetTop : 0) + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const mobile = W < 760;
  kbH = Math.round(clamp(H * .15, mobile ? 64 : 84, 130));
  puddleH = mobile ? 18 : 26;
  groundY = H - kbH - puddleH;
  fontPx = mobile ? 17 : 22;
  FONT = `700 ${fontPx}px ${ROUND}`;
  document.documentElement.style.setProperty('--kb', (kbH + puddleH) + 'px');
  document.documentElement.style.setProperty('--vvh', H + 'px');
  layoutKeys();
  buildBackground();
  S.topY = hudBottom();
  for (const w of S.words) measureWord(w);
}
function hudBottom() {
  let b = 0;
  for (const el of document.querySelectorAll('.brand, .storm, .stats')) {
    const r = el.getBoundingClientRect();
    if (r.height) b = Math.max(b, r.bottom);
  }
  return Math.min(b + 10, groundY * .35);
}
function layoutKeys() {
  KB.low = W >= 900 ? 48 : 60; KB.high = 84; KB.keys = {};
  const whites = [], blacks = [];
  for (let m = KB.low; m <= KB.high; m++) ([1, 3, 6, 8, 10].includes(m % 12) ? blacks : whites).push(m);
  const ww = W / whites.length;
  whites.forEach((m, i) => KB.keys[m] = { x: i * ww, w: ww, black: false });
  blacks.forEach(m => { const l = KB.keys[m - 1]; KB.keys[m] = { x: l.x + ww * .68, w: ww * .64, black: true }; });
  KB.ww = ww;
}
function buildBackground() {
  bgCanvas = document.createElement('canvas');
  bgCanvas.width = Math.max(1, Math.round(W * dpr)); bgCanvas.height = Math.max(1, Math.round(H * dpr));
  const b = bgCanvas.getContext('2d'); b.scale(dpr, dpr);
  const g = b.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#070b1c'); g.addColorStop(.45, '#0e1636'); g.addColorStop(1, '#1a2452');
  b.fillStyle = g; b.fillRect(0, 0, W, H);
  // faint distant hill silhouette above the puddle
  b.fillStyle = 'rgba(8,12,30,.55)';
  b.beginPath(); b.moveTo(0, groundY);
  for (let x = 0; x <= W; x += 24) b.lineTo(x, groundY - 14 - Math.abs(Math.sin(x * .013) * 22 + Math.sin(x * .041) * 9));
  b.lineTo(W, groundY); b.fill();
  cloudCanvas = [0, 1].map(layer => {
    const c = document.createElement('canvas');
    const cw = Math.round(W), ch = 280;
    c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr);
    const x = c.getContext('2d'); x.scale(dpr, dpr);
    let seed = layer ? 7 : 3;
    const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 26; i++) {
      const cx = r() * cw, cy = 20 + r() * (layer ? 90 : 60), rad = 50 + r() * 110;
      for (const off of [0, cw, -cw]) {
        const gr = x.createRadialGradient(cx + off, cy, 0, cx + off, cy, rad);
        const a = layer ? .22 : .3;
        gr.addColorStop(0, `rgba(${layer ? '52,66,120' : '34,44,88'},${a})`);
        gr.addColorStop(1, 'rgba(30,40,80,0)');
        x.fillStyle = gr; x.fillRect(cx + off - rad, cy - rad, rad * 2, rad * 2);
      }
    }
    // fade the bottom edge so the cloud band never shows a hard line
    x.globalCompositeOperation = 'destination-out';
    const fade = x.createLinearGradient(0, ch - 130, 0, ch);
    fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
    x.fillStyle = fade; x.fillRect(0, ch - 130, cw, 130);
    c.cw = cw;
    return c;
  });
}

/* =================== rain particles =================== */
const RAIN = [];
for (let i = 0; i < 520; i++) RAIN.push({ x: Math.random(), y: Math.random(), l: rand(.6, 1.4), s: rand(.7, 1.3) });

/* =================== song → words =================== */
function slotAt(i) {
  const sg = song(), p = sg.pickup.length;
  return i < p ? sg.pickup[i] : sg.body[(i - p) % sg.body.length];
}
// Cut the next phrase of the tune into a word-sized chunk: it must end right before a new
// note starts (never mid-note) and prefers bar lines, then beats, near the target length.
function nextChunk(I) {
  const k = clamp(I, 0, 1);
  const target = Math.round(lerp(4, 10, k)), maxL = Math.round(lerp(7, 13, k));
  const p = S.songPos;
  let best = 0, bestSc = -1e9;
  for (let L = 3; L <= 13; L++) {
    if (!BY_LEN[L]) continue;
    const nx = slotAt(p + L);
    if (nx.kind !== 'on') continue;
    const sc = -Math.abs(L - target) - (L > maxL ? 8 : 0) + (nx.bar ? 2.5 : nx.beat ? 1 : 0);
    if (sc > bestSc) { bestSc = sc; best = L; }
  }
  if (!best) best = clamp(target, 3, 13);
  const slots = [];
  for (let i = 0; i < best; i++) slots.push(slotAt(p + i));
  S.songPos += best;
  return { slots, start: p };
}
function barsOf(slots) {
  const bars = [];
  slots.forEach((s, i) => {
    if (s.kind === 'on') bars.push({ i0: i, i1: i + 1, m: s.m });
    else if (s.kind === 'hold' && bars.length && bars[bars.length - 1].i1 === i) bars[bars.length - 1].i1 = i + 1;
  });
  return bars;
}

/* =================== words =================== */
let FONT = '';
function measureWord(w) {
  ctx.font = FONT;
  w.offs = [0];
  for (let i = 1; i <= w.text.length; i++) w.offs.push(ctx.measureText(w.text.slice(0, i)).width);
  w.tw = w.offs[w.offs.length - 1];
  w.w = w.tw + fontPx * 1.3;
  w.h = fontPx * 1.9;
}
function pickExact(L) {
  const pool = BY_LEN[L] || BY_LEN[clamp(L, 3, 10)];
  for (let tries = 0; tries < 20; tries++) {
    const c = pool[Math.random() * pool.length | 0];
    if (!S.recent.includes(c) || tries > 15) return c;
  }
  return pool[0];
}
function pickFree(minL, maxL) {
  const used = new Set(S.words.map(w => w.text[0]));
  for (let tries = 0; tries < 60; tries++) {
    const L = Math.floor(rand(minL, maxL + 1));
    const pool = BY_LEN[L]; if (!pool) continue;
    const c = pool[Math.random() * pool.length | 0];
    if (used.has(c[0]) && tries < 45) continue;
    if (S.recent.includes(c) && tries < 50) continue;
    return c;
  }
  return WORDS[Math.random() * WORDS.length | 0];
}
function spawn(I, golden = false) {
  let text, slots = null, start = 0;
  if (songMode()) {
    const c = nextChunk(I); slots = c.slots; start = c.start; text = pickExact(slots.length);
  } else {
    text = pickFree(Math.min(7, 3 + Math.floor(I * 3.4)), Math.min(13, 4 + Math.floor(I * 7.5)));
  }
  S.recent.push(text); if (S.recent.length > 40) S.recent.shift();
  const w = { text, slots, start, typed: 0, y: S.topY + fontPx * .9, golden, jolt: 0, phase: Math.random() * 6.28 };
  if (slots) w.bars = barsOf(slots);
  measureWord(w);
  const pad = 14, lo = pad + w.w / 2, hi = Math.max(lo, W - pad - w.w / 2);
  if (slots) {
    // song words wander in a gentle zig-zag so the eye can read them in order
    const prev = S.words[S.words.length - 1];
    const from = prev ? prev.x : W / 2;
    let x = from + (Math.random() < .5 ? -1 : 1) * rand(.12, .3) * Math.min(W, 900);
    if (x < lo || x > hi) x = from - (x - from);
    w.x = clamp(x, lo, hi);
    w.speed = (groundY - S.topY) / fallTime(I);
  } else {
    let best = lo, bestD = -1;
    for (let i = 0; i < 14; i++) {
      const x = rand(lo, hi);
      let d = 1e9;
      for (const o of S.words) if (o.y < S.topY + (groundY - S.topY) * .45) d = Math.min(d, Math.abs(o.x - x) - (o.w + w.w) / 2 + (o.y - S.topY) / (groundY - S.topY) * 300);
      if (d > bestD) { bestD = d; best = x; }
    }
    w.x = best;
    w.speed = (groundY - S.topY) / fallTime(I) * rand(.88, 1.12) * (golden ? .8 : 1);
  }
  S.words.push(w);
  return w;
}

/* =================== melody =================== */
// Play one slot of the tune: a new note, a held note (silent), or a rest (silence).
function playSlot(sl, pos, silent) {
  const sg = song();
  if (pos >= sg.pickup.length && (pos - sg.pickup.length) % sg.body.length === 0) {
    if (S.loops++ > 0 && !silent && S.mode === 'play') banner('Da capo', sg.name + ' · from the top');
  }
  if (sl.chord) {
    if (!silent) { noteOff(S.padH); S.padH = pad(sl.chord, 0, bus, .55); S.rec.push({ t: S.clock, chord: sl.chord }); }
    S.lastChord = sl.chord;
    sl.chord.forEach(m => lightKey(m, .5));
  }
  if (sl.kind === 'on') {
    if (!silent) {
      noteOff(S.voice);
      S.voice = piano(sl.m, clamp(.66 + Math.min(S.combo, 30) * .007 + (sl.beat ? .06 : 0), .5, .95));
      S.rec.push({ t: S.clock, m: sl.m });
    }
    S.held = sl.m; lightKey(sl.m, 1);
  } else {
    if (sl.kind === 'hold') { if (S.held != null) lightKey(S.held, .9, false); }
    else {
      if (!silent) { noteOff(S.voice); S.voice = null; S.rec.push({ t: S.clock, off: true }); }
      S.held = null;
    }
    // the melody is holding (or resting): the left hand keeps moving, so every key sounds
    const a = accompNote(sl);
    if (!silent) {
      noteOff(S.accH);
      S.accH = piano(a, .4);
      if (S.accH) S.accH.rel = .18;
      S.rec.push({ t: S.clock, acc: a });
    }
    lightKey(a, .6, false);
  }
  S.playPos = pos + 1;
  return sl.kind === 'on' ? S.held : null;
}
// Alberti-style left hand: low, high, middle, high of the current chord, in the C3–B3 octave
function accompNote(sl) {
  const chord = S.lastChord || firstChord();
  const tri = chord.slice(1).map(m => 48 + (m % 12)).sort((a, b) => a - b);
  return tri[[0, 2, 1, 2][(sl.bp || 0) % 4]];
}
function firstChord() {
  const sg = song();
  for (const sl of [...sg.pickup, ...sg.body]) if (sl.chord) return sl.chord;
  return chordNotes('C');
}
function improvNote(ch) {
  const c = ch.charCodeAt(0) - 97;
  let step = 'aeiou'.includes(ch) ? (c % 2 ? 2 : -2) : [1, -1, 1, 0, -1, 2, -1][c % 7];
  if (S.impIdx + step < 0 || S.impIdx + step >= PENTA.length) step = -step;
  S.impIdx = clamp(S.impIdx + step, 0, PENTA.length - 1);
  if (S.impIdx > 8 && Math.random() < .3) S.impIdx--;
  if (S.impIdx < 2 && Math.random() < .3) S.impIdx++;
  return PENTA[S.impIdx];
}
function harmonize(m) {
  const pc = m % 12;
  const cands = CHORDS.filter(c => c.pcs.includes(pc)).map(c => ({ c, w: c.w * (S.lastImp === c ? .35 : 1) }));
  if (!cands.length) return null;
  let r = Math.random() * cands.reduce((a, b) => a + b.w, 0);
  let pick = cands[0].c;
  for (const k of cands) { r -= k.w; if (r <= 0) { pick = k.c; break; } }
  S.lastImp = pick;
  return chordNotes(pick.n);
}
function lightKey(m, v = 1, beam = true) {
  keyGlow.set(m, { v: Math.max(v, (keyGlow.get(m) || { v: 0 }).v), hue: noteHue(m) });
  if (v >= .9 && beam) beams.set(m, 1);
}
function silenceMelody() {
  noteOff(S.voice); S.voice = null; S.held = null;
  noteOff(S.accH); S.accH = null;
}

/* =================== game flow =================== */
function resetGame() {
  silenceMelody(); noteOff(S.padH); S.padH = null;
  Object.assign(S, {
    words: [], target: null, particles: [], score: 0, combo: 0, maxCombo: 0, correct: 0, wrong: 0, cleared: 0,
    lives: LIVES, skill: 0, I: .1, stage: 0, maxStage: 0, spawnT: .4, clock: 0, hits: [], wpm: 0, peakWpm: 0,
    songPos: 0, playPos: 0, loops: 0, impIdx: 4, lastChord: null, rec: [], sunT: 0, slowT: 0, gust: 1, boltT: 8,
  });
}
function start() {
  initAudio(); hideToast(); stopReplay();
  resetGame();
  S.mode = 'play';
  $('#intro').hidden = true; $('#over').hidden = true; $('#pause').hidden = true;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  if (isTouch) focusGhost();
  renderUmbrellas(); updateHUD(true);
  banner('Here comes the rain', songMode() ? song().name + ' · keep a steady pace' : 'improvise');
}
function togglePause(force) {
  if (S.mode === 'play' && force !== false) {
    S.mode = 'paused'; $('#pause').hidden = false; $('#resumeBtn').focus({ preventScroll: true });
    silenceMelody();
  } else if (S.mode === 'paused' && force !== true) {
    S.mode = 'play'; $('#pause').hidden = true;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    if (isTouch) focusGhost();
  }
}
function gameOver() {
  S.mode = 'over';
  for (const w of S.words) splash(w.x, w.y, 'rgba(143,184,255,', 8);
  S.words = []; S.target = null;
  silenceMelody(); noteOff(S.padH); S.padH = null;
  const best = S.score > S.best;
  if (best) { S.best = S.score; store.set('best', S.best); }
  $('#finalScore').textContent = S.score.toLocaleString();
  $('#newBest').hidden = !best || S.score === 0;
  $('#overTitle').textContent = `You weathered ${/^[AEIOU]/.test(STAGES[S.maxStage]) ? 'an' : 'a'} ${STAGES[S.maxStage]}`;
  $('#fWpm').textContent = Math.round(S.peakWpm || S.wpm);
  $('#fAcc').textContent = accuracy() + '%';
  $('#fWords').textContent = S.cleared;
  $('#fCombo').textContent = S.maxCombo;
  const notes = S.rec.filter(e => e.m).length;
  $('#rollLabel').textContent = `Your melody · ${notes} note${notes === 1 ? '' : 's'} of ${song().name}`;
  $('#listenBtn').disabled = notes === 0;
  $('#over').hidden = false;
  requestAnimationFrame(() => drawRoll(-1));
  $('#againBtn').focus({ preventScroll: true });
  if (isTouch) $('#ghost').blur();
  thunder(1);
}
const accuracy = () => S.correct + S.wrong ? Math.round(S.correct / (S.correct + S.wrong) * 100) : 100;

function onChar(ch) {
  if (S.mode !== 'play') return;
  let w;
  if (songMode()) {
    // the tune's phrases fall in order: always type the lowest one
    w = S.target = S.words[0] || null;
    if (!w) return wrongKey(null);
  } else {
    w = S.target;
    if (!w) {
      for (const o of S.words) if (o.text[0] === ch && (!w || o.y > w.y)) w = o;
      if (!w) return wrongKey(null);
      S.target = w;
    }
  }
  if (w.text[w.typed] === ch) {
    w.typed++;
    correctKey(w, ch);
    if (w.typed === w.text.length) clearWord(w);
  } else wrongKey(w);
}
function correctKey(w, ch) {
  S.correct++; S.hits.push(S.clock);
  const i = w.typed - 1;
  let m, soft = false;
  if (w.slots) {
    m = playSlot(w.slots[i], w.start + i, false);
    soft = w.slots[i].kind !== 'on';
  } else {
    m = improvNote(ch);
    piano(m, clamp(.62 + Math.min(S.combo, 30) * .008 + Math.random() * .08, .5, .95));
    lightKey(m, 1);
    S.rec.push({ t: S.clock, m });
  }
  if (m != null) S.lastNote = m;
  const lx = w.x - w.tw / 2 + (w.offs[i] + w.offs[i + 1]) / 2;
  S.particles.push({ kind: 'char', text: ch, x: lx, y: w.y, vx: rand(-14, 14), vy: soft ? -24 : -46, life: soft ? .35 : .5, max: .5, hue: m != null ? noteHue(m) : 225 });
  updateHUD();
}
function clearWord(w) {
  S.words.splice(S.words.indexOf(w), 1);
  S.target = null;
  S.cleared++; S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
  const stageMul = 1 + S.stage * .25;
  const comboMul = 1 + Math.min(4, Math.floor(S.combo / 5) * .5);
  const pts = Math.round(w.text.length * 10 * comboMul * stageMul * (w.golden ? 3 : 1));
  S.score += pts;
  const early = 1 - clamp((w.y - S.topY) / (groundY - S.topY), 0, 1);
  S.skill = clamp(S.skill + 1.6 + w.text.length * .22 + early * 1.8, 0, 110);
  if (!w.slots) {
    const chord = harmonize(S.lastNote);
    if (chord) {
      noteOff(S.padH); S.padH = pad(chord, AC ? AC.currentTime + .03 : 0);
      chord.forEach(m => lightKey(m, .55));
      S.rec.push({ t: S.clock + .03, chord });
    }
  }
  splash(w.x, w.y, w.golden ? 'rgba(255,210,122,' : 'rgba(110,231,240,', 16);
  S.particles.push({ kind: 'score', text: '+' + pts, x: w.x, y: w.y - 8, vx: 0, vy: -46, life: 1.1, max: 1.1, gold: w.golden || comboMul > 1 });
  if (w.golden) {
    S.sunT = 1.4; S.slowT = 6;
    shimmer((S.lastChord || [48, 60, 64, 67]).slice(1).map(m => m + 24));
    banner('Sunbreak!', 'the rain eases for a moment');
  }
  updateHUD(true);
}
function wrongKey(w) {
  S.wrong++;
  if (S.combo >= 10) S.particles.push({ kind: 'score', text: 'combo lost', x: W / 2, y: groundY - 40, vx: 0, vy: -30, life: 1, max: 1, bad: true });
  S.combo = 0;
  S.skill = clamp(S.skill - .6, 0, 110);
  thunk();
  if (w) w.jolt = 1;
  if (!reduce) S.shake = Math.max(S.shake, .35);
  updateHUD();
}
function miss(w) {
  S.words.splice(S.words.indexOf(w), 1);
  if (S.target === w) S.target = null;
  if (w.slots) silenceMelody();   // that phrase of the tune is lost
  S.lives--; S.combo = 0;
  S.skill = clamp(S.skill - 9, 0, 110);
  splash(w.x, groundY, 'rgba(255,122,138,', 18);
  S.ripples.push({ x: w.x, y: groundY + puddleH * .5, r: 4, life: 1.4, max: 1.4, bad: true });
  S.flash = .6;
  if (!reduce) S.shake = 1;
  thunder(.55);
  const lost = $('#umbrellas').children[S.lives];
  if (lost) lost.classList.add('gone');
  updateHUD(true);
  if (S.lives <= 0) gameOver();
}
function release() {
  // in song mode the phrase order is fixed, so there is nothing to let go of
  if (!songMode() && S.target) { S.target.typed = 0; S.target = null; }
}
function splash(x, y, rgba, n) {
  for (let i = 0; i < n; i++) {
    const a = rand(-Math.PI * .95, -Math.PI * .05);
    const sp = rand(60, 220);
    S.particles.push({ kind: 'drop', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(.5, 1), max: 1, c: rgba, r: rand(1.4, 3) });
  }
  S.ripples.push({ x, y: groundY + puddleH * rand(.3, .8), r: 3, life: 1, max: 1 });
}

/* =================== HUD =================== */
let lastHud = {};
function updateHUD(force) {
  const set = (id, v) => { if (lastHud[id] !== v || force) { lastHud[id] = v; $(id).textContent = v; } };
  const sc = S.score.toLocaleString();
  if (lastHud['#score'] !== sc) { set('#score', sc); const e = $('#score'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
  set('#wpm', String(Math.round(S.wpm)));
  set('#acc', accuracy() + '%');
  set('#combo', S.combo >= 5 ? `${S.combo}×` : String(S.combo));
  $('#combo').classList.toggle('hot', S.combo >= 5);
  const sg = song();
  set('#tuneName', sg.name);
  let prog;
  if (sg.improv) prog = S.correct % 64 / 64;
  else { const p = sg.pickup.length; prog = S.playPos <= p ? 0 : ((S.playPos - p) % sg.body.length) / sg.body.length; }
  $('#tuneBar').style.width = (prog * 100) + '%';
  // tempo you are playing at: letters/sec ÷ letters per beat
  const bpm = !sg.improv && S.mode === 'play' && S.wpm > 3 ? Math.round(S.wpm * 5 / sg.beat) : 0;
  set('#bpm', bpm ? `${bpm} bpm` : '');
  set('#stageName', STAGES[S.stage]);
  set('#lvl', 'Lv ' + (1 + Math.floor(clamp(S.I, 0, 1.1) * 9)));
  $('#meter').style.width = clamp(S.I * 100, 4, 100) + '%';
  $('#umbrellas').setAttribute('aria-label', `${S.lives} umbrella${S.lives === 1 ? '' : 's'} left`);
}
function renderUmbrellas() {
  const box = $('#umbrellas'); box.innerHTML = '';
  for (let i = 0; i < LIVES; i++) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<use href="#umbrella"/>';
    if (i >= S.lives) s.classList.add('gone');
    box.appendChild(s);
  }
}
let bannerTimer = 0;
function banner(title, sub) {
  const b = $('#banner');
  b.innerHTML = '';
  if (sub) { const s = document.createElement('small'); s.textContent = sub; b.appendChild(s); }
  b.appendChild(document.createTextNode(title));
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  clearTimeout(bannerTimer); bannerTimer = setTimeout(() => b.classList.remove('show'), 2500);
}
function hideToast() { $('#toast').classList.add('hide'); }

/* =================== update =================== */
function update(dt) {
  S.t += dt;
  const playing = S.mode === 'play';
  if (S.mode === 'paused') return;
  const sm = songMode();

  if (playing) {
    S.clock += dt;
    while (S.hits.length && S.hits[0] < S.clock - 12) S.hits.shift();
    const win = clamp(S.clock, 5, 12);
    S.wpm = S.hits.length / 5 / (win / 60);
    if (S.clock > 8) S.peakWpm = Math.max(S.peakWpm, S.wpm);
    const skillI = S.skill / 100, wpmI = clamp((S.wpm - 12) / 88, 0, 1);
    const target = clamp(.04 + .6 * skillI + .4 * wpmI, 0, 1.1);
    S.I += (target - S.I) * Math.min(1, dt * .2);
    const st = stageOf(S.I);
    if (st > S.stage) {
      if (st > S.maxStage) { banner(STAGE_LINES[st], 'storm level up'); thunder(.8, .2); $('.storm').classList.remove('bump'); void $('.storm').offsetWidth; $('.storm').classList.add('bump'); }
      S.maxStage = Math.max(S.maxStage, st);
    }
    S.stage = st;
    S.hudT = (S.hudT || 0) - dt;
    if (S.hudT <= 0) { S.hudT = .4; updateHUD(); }
  } else {
    // intro / over: a gentle drizzle
    S.I += ((S.mode === 'intro' ? .14 : .08) - S.I) * Math.min(1, dt * .5);
  }

  // spawn
  if (playing || S.mode === 'intro') {
    const I = playing ? S.I : .12;
    S.spawnT -= dt;
    if (sm) {
      // phrases arrive at the pace the storm asks for, and never run dry: keep 3+ waiting
      const newest = S.words[S.words.length - 1];
      const roomy = !newest || newest.y > S.topY + newest.h * 1.5;
      const want = playing ? 3 : 2;
      if (roomy && S.words.length < 14 && (S.spawnT <= 0 || S.words.length < want)) {
        const w = spawn(I, playing && S.I > .25 && !S.words.some(o => o.golden) && Math.random() < .04);
        S.spawnT = w.text.length / (playing ? targetCps(S.I) : 3);
      }
    } else {
      const cap = playing ? 12 : 5;
      if (S.spawnT <= 0 && S.words.length < cap) {
        const golden = playing && S.I > .25 && !S.words.some(w => w.golden) && Math.random() < .045;
        spawn(I, golden);
        S.spawnT = spawnGap(playing ? S.I : .3) * rand(.8, 1.2);
      }
      if (playing && S.words.length < 1 + Math.floor(S.I * 4)) S.spawnT = Math.min(S.spawnT, S.words.length ? .25 : .12);
    }
  }
  if (sm) S.target = S.words[0] || null;

  // a tail wind pulls fresh words down faster whenever you are ahead of the rain
  S.gust += ((S.words.length < 3 ? 2.4 : 1) - S.gust) * Math.min(1, dt * 3);
  S.slowT = Math.max(0, S.slowT - dt);
  const slow = S.slowT > 0 ? .55 : 1;

  // words
  for (let i = S.words.length - 1; i >= 0; i--) {
    const w = S.words[i];
    const upper = (w.y - S.topY) / (groundY - S.topY) < .45;
    w.y += w.speed * slow * (upper ? S.gust : 1) * dt;
    w.jolt = Math.max(0, w.jolt - dt * 4);
    if (w.y >= groundY - w.h * .3) {
      if (playing) miss(w);
      else { splash(w.x, groundY, 'rgba(143,184,255,', 6); S.words.splice(i, 1); if (S.target === w) S.target = null; }
    }
  }

  // intro ghost typist (silent), typing at a steady pace so the rhythm shows on the keys
  if (S.mode === 'intro') {
    S.ghostT -= dt;
    if (S.ghostT <= 0) {
      S.ghostT = sm ? .17 : rand(.11, .2);
      let w = S.target;
      if (!sm && !w) { for (const o of S.words) if (o.y > S.topY + 60 && (!w || o.y > w.y)) w = o; S.target = w; }
      if (w && w.y > S.topY + 30) {
        w.typed++;
        const i = w.typed - 1;
        let m;
        if (w.slots) m = playSlot(w.slots[i], w.start + i, true);
        else { m = improvNote(w.text[i]); lightKey(m, 1); }
        const lx = w.x - w.tw / 2 + (w.offs[i] + w.offs[i + 1]) / 2;
        S.particles.push({ kind: 'char', text: w.text[i], x: lx, y: w.y, vx: rand(-14, 14), vy: -40, life: .45, max: .5, hue: m != null ? noteHue(m) : 225 });
        if (w.typed >= w.text.length) {
          S.words.splice(S.words.indexOf(w), 1); S.target = null;
          splash(w.x, w.y, 'rgba(110,231,240,', 12);
          if (!sm) S.ghostT = rand(.4, .9);
        }
      }
    }
  }

  // lightning in heavy weather
  if (S.stage >= 3 && playing) {
    S.boltT -= dt;
    if (S.boltT <= 0) {
      S.boltT = rand(6, 14);
      if (!reduce) { S.bolt = makeBolt(); S.flash = Math.max(S.flash, .5); }
      thunder(.6, rand(.3, .9));
    }
  }
  if (S.bolt) { S.bolt.life -= dt; if (S.bolt.life <= 0) S.bolt = null; }
  S.flash = Math.max(0, S.flash - dt * 2.2);
  S.shake = Math.max(0, S.shake - dt * 3);
  S.sunT = Math.max(0, S.sunT - dt);

  // particles
  for (let i = S.particles.length - 1; i >= 0; i--) {
    const p = S.particles[i];
    p.life -= dt;
    if (p.life <= 0) { S.particles.splice(i, 1); continue; }
    if (p.kind === 'drop') { p.vy += 520 * dt; if (p.y > groundY + puddleH * .6 && p.vy > 0) { p.life = 0; if (Math.random() < .25) S.ripples.push({ x: p.x, y: groundY + puddleH * rand(.3, .8), r: 1, life: .6, max: .6 }); } }
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  for (let i = S.ripples.length - 1; i >= 0; i--) {
    const r = S.ripples[i]; r.life -= dt; r.r += dt * (r.bad ? 70 : 38);
    if (r.life <= 0) S.ripples.splice(i, 1);
  }
  for (const [m, g] of keyGlow) { g.v -= dt * 1.6; if (g.v <= 0) keyGlow.delete(m); }
  for (const [m, v] of beams) { const nv = v - dt * 1.4; if (nv <= 0) beams.delete(m); else beams.set(m, nv); }

  // rain ambience follows the storm
  if (AC && rainGain) {
    S.audT = (S.audT || 0) - dt;
    if (S.audT <= 0) {
      S.audT = .3;
      rainGain.gain.setTargetAtTime(.01 + clamp(S.I, 0, 1.1) * .05, AC.currentTime, .6);
      rumbleGain.gain.setTargetAtTime(clamp(S.I - .5, 0, .6) * .3, AC.currentTime, .8);
    }
  }
}
function makeBolt() {
  const pts = []; let x = rand(W * .1, W * .9), y = 30;
  const end = rand(groundY * .35, groundY * .7);
  pts.push([x, y]);
  while (y < end) { y += rand(18, 40); x += rand(-26, 26); pts.push([x, y]); }
  return { pts, life: .28 };
}

/* =================== draw =================== */
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function draw() {
  const I = clamp(S.I, 0, 1.1);
  ctx.save();
  if (S.shake > 0) ctx.translate(rand(-1, 1) * S.shake * 5, rand(-1, 1) * S.shake * 4);
  ctx.drawImage(bgCanvas, 0, 0, W, H);

  if (S.sunT > 0) {
    const g = ctx.createRadialGradient(W / 2, 0, 0, W / 2, 0, H * .9);
    g.addColorStop(0, `rgba(255,210,122,${.35 * S.sunT / 1.4})`); g.addColorStop(1, 'rgba(255,210,122,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  cloudCanvas.forEach((c, i) => {
    const off = ((S.t * (reduce ? 0 : (6 + i * 5 + I * 14))) % c.cw);
    ctx.globalAlpha = .7 + I * .3;
    ctx.drawImage(c, -off, -10 - i * 4, c.cw, 280);
    ctx.drawImage(c, c.cw - off, -10 - i * 4, c.cw, 280);
  });
  ctx.globalAlpha = 1;

  if (S.bolt) {
    ctx.strokeStyle = `rgba(220,235,255,${S.bolt.life / .28})`;
    ctx.lineWidth = 2.2; ctx.shadowColor = '#b8d4ff'; ctx.shadowBlur = 18;
    ctx.beginPath(); S.bolt.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // rain
  const n = Math.round((reduce ? 60 : 90) + I * (reduce ? 80 : 400));
  const wind = .08 + I * .22, fall = reduce ? 0 : 1;
  ctx.strokeStyle = `rgba(143,184,255,${.22 + I * .12})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  const vy = (700 + I * 700) * (S.slowT > 0 ? .6 : 1);
  for (let i = 0; i < n && i < RAIN.length; i++) {
    const d = RAIN[i];
    const len = (12 + I * 16) * d.l;
    const y = ((d.y * (groundY + 40) + S.t * vy * d.s * fall) % (groundY + 40)) - 40;
    const x = ((d.x * (W + 200) + (y + 40) * wind) % (W + 200)) - 100;
    ctx.moveTo(x, y); ctx.lineTo(x + len * wind, y + len);
  }
  ctx.stroke();

  for (const [m, v] of beams) {
    const k = KB.keys[m]; if (!k) continue;
    const top = groundY - groundY * .55 * v;
    const g = ctx.createLinearGradient(0, groundY, 0, top);
    g.addColorStop(0, `hsla(${noteHue(m)},90%,70%,${.22 * v})`); g.addColorStop(1, `hsla(${noteHue(m)},90%,70%,0)`);
    ctx.fillStyle = g; ctx.fillRect(k.x + 1, top, k.w - 2, groundY - top + puddleH);
  }

  // in song mode, a faint thread links the phrases in reading order
  if (songMode() && S.words.length > 1) {
    ctx.strokeStyle = 'rgba(143,184,255,.12)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 6]);
    ctx.beginPath();
    S.words.forEach((w, i) => i ? ctx.lineTo(w.x, w.y) : ctx.moveTo(w.x, w.y));
    ctx.stroke(); ctx.setLineDash([]);
  }

  ctx.font = FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  for (let i = S.words.length - 1; i >= 0; i--) drawWord(S.words[i], i);

  for (const p of S.particles) {
    const a = clamp(p.life / p.max, 0, 1);
    if (p.kind === 'drop') {
      ctx.fillStyle = p.c + a + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    } else if (p.kind === 'char') {
      ctx.font = `800 ${fontPx}px ${ROUND}`;
      ctx.fillStyle = `hsla(${p.hue},95%,75%,${a})`;
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
    } else if (p.kind === 'score') {
      ctx.font = `800 ${Math.round(fontPx * .8)}px ${ROUND}`;
      ctx.fillStyle = p.bad ? `rgba(255,122,138,${a})` : p.gold ? `rgba(255,210,122,${a})` : `rgba(232,236,255,${a})`;
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
    }
  }
  ctx.textAlign = 'left';

  drawPuddle();
  drawKeyboard();

  if (S.flash > 0) {
    ctx.fillStyle = S.bolt ? `rgba(200,220,255,${S.flash * .16})` : `rgba(255,122,138,${S.flash * .12})`;
    ctx.fillRect(-20, -20, W + 40, H + 40);
  }
  ctx.restore();
}
function drawWord(w, idx) {
  const sway = reduce ? 0 : Math.sin(S.t * 1.3 + w.phase) * 2.5;
  const x = w.x + sway + (w.jolt ? Math.sin(S.t * 70) * 5 * w.jolt : 0);
  const y = w.y;
  const isT = w === S.target;
  const danger = clamp((w.y / groundY - .68) / .28, 0, 1);
  const left = x - w.w / 2, top = y - w.h / 2;
  ctx.globalAlpha = clamp((y - S.topY) / (w.h * 1.8), 0, 1) * (songMode() && idx > 2 ? .75 : 1);

  // trail above, like a falling drop
  const sg = ctx.createLinearGradient(0, top - 46, 0, top);
  const sc = w.golden ? '255,210,122' : isT ? '110,231,240' : '143,184,255';
  sg.addColorStop(0, `rgba(${sc},0)`); sg.addColorStop(1, `rgba(${sc},.35)`);
  ctx.fillStyle = sg;
  const tw = Math.min(w.w * .12, 14);
  ctx.beginPath(); ctx.moveTo(x - 2, top - 46); ctx.lineTo(x + 2, top - 46); ctx.lineTo(x + tw, top + 2); ctx.lineTo(x - tw, top + 2); ctx.fill();

  rr(left, top, w.w, w.h, w.h / 2);
  if (isT || w.golden) { ctx.shadowColor = w.golden ? 'rgba(255,210,122,.7)' : 'rgba(110,231,240,.6)'; ctx.shadowBlur = 18; }
  ctx.fillStyle = w.golden ? 'rgba(70,52,20,.85)' : isT ? 'rgba(18,48,70,.92)' : 'rgba(16,24,56,.8)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = isT ? 2 : 1.2;
  ctx.strokeStyle = w.golden ? 'rgba(255,210,122,.9)' : isT ? 'rgba(110,231,240,.95)'
    : danger > 0 ? `rgba(255,122,138,${.3 + danger * .6})` : 'rgba(143,184,255,.28)';
  ctx.stroke();

  const tx = x - w.tw / 2, ty = w.bars ? y - fontPx * .12 : y + 1;
  // next-letter highlight
  if (isT && w.typed < w.text.length) {
    const cx = tx + w.offs[w.typed], cw = w.offs[w.typed + 1] - w.offs[w.typed];
    ctx.fillStyle = `rgba(110,231,240,${.14 + .1 * Math.sin(S.t * 8)})`;
    rr(cx - 2, ty - fontPx * .55, cw + 4, fontPx * 1.1, 5); ctx.fill();
  }
  ctx.font = FONT;
  if (w.typed) {
    ctx.fillStyle = w.golden ? '#fff2cc' : '#6ee7f0';
    ctx.fillText(w.text.slice(0, w.typed), tx, ty);
  }
  ctx.fillStyle = w.golden ? '#ffd27a' : danger > .4 && !isT ? `rgb(255,${Math.round(236 - danger * 90)},${Math.round(255 - danger * 100)})` : '#e8ecff';
  ctx.fillText(w.text.slice(w.typed), tx + w.offs[w.typed], ty);

  // note-length bars: one bar per note, as long as the letters that hold it
  if (w.bars) {
    const by = y + fontPx * .5;
    for (const b of w.bars) {
      const x0 = tx + w.offs[b.i0] + 1.5, x1 = tx + w.offs[b.i1] - 1.5;
      const done = w.typed > b.i0;
      ctx.fillStyle = `hsla(${noteHue(b.m)},90%,${done ? 74 : 66}%,${done ? .95 : .55})`;
      rr(x0, by, Math.max(3, x1 - x0), 3.5, 1.75); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
function drawPuddle() {
  const g = ctx.createLinearGradient(0, groundY, 0, groundY + puddleH);
  g.addColorStop(0, '#1c2758'); g.addColorStop(1, '#0c1330');
  ctx.fillStyle = g; ctx.fillRect(-20, groundY, W + 40, puddleH + 2);
  ctx.fillStyle = 'rgba(143,184,255,.35)'; ctx.fillRect(-20, groundY, W + 40, 1);
  ctx.lineWidth = 1;
  for (const r of S.ripples) {
    const a = clamp(r.life / r.max, 0, 1);
    ctx.strokeStyle = r.bad ? `rgba(255,122,138,${a * .8})` : `rgba(143,184,255,${a * .6})`;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * .28, 0, 0, 6.283); ctx.stroke();
  }
  if (!reduce && Math.random() < .1 + S.I * .5) S.ripples.push({ x: Math.random() * W, y: groundY + puddleH * rand(.25, .85), r: 1, life: .7, max: .7 });
}
function drawKeyboard() {
  const y0 = H - kbH;
  ctx.fillStyle = '#05081a'; ctx.fillRect(-20, y0 - 3, W + 40, kbH + 23);
  const ww = KB.ww;
  for (let m = KB.low; m <= KB.high; m++) {
    const k = KB.keys[m]; if (k.black) continue;
    const g = keyGlow.get(m);
    const grd = ctx.createLinearGradient(0, y0, 0, H);
    grd.addColorStop(0, '#cfd8f5'); grd.addColorStop(1, '#eef2ff');
    ctx.fillStyle = grd;
    rr(k.x + 1, y0, k.w - 2, kbH - 2, Math.min(6, ww * .2)); ctx.fill();
    if (g) {
      const gg = ctx.createLinearGradient(0, y0, 0, H);
      gg.addColorStop(0, `hsla(${g.hue},90%,62%,${g.v})`); gg.addColorStop(1, `hsla(${g.hue},90%,75%,${g.v * .4})`);
      ctx.fillStyle = gg; ctx.fill();
    }
    if (m % 12 === 0 && ww > 22) {
      ctx.fillStyle = 'rgba(40,50,90,.55)';
      ctx.font = `700 ${Math.min(11, ww * .38)}px ${ROUND}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('C' + (m / 12 - 1), k.x + k.w / 2, H - 8);
    }
  }
  for (let m = KB.low; m <= KB.high; m++) {
    const k = KB.keys[m]; if (!k.black) continue;
    const g = keyGlow.get(m);
    const bh = kbH * .6;
    const grd = ctx.createLinearGradient(0, y0, 0, y0 + bh);
    grd.addColorStop(0, '#1a2140'); grd.addColorStop(1, '#0b0f24');
    ctx.fillStyle = grd;
    rr(k.x, y0 - 1, k.w, bh, 4); ctx.fill();
    if (g) { ctx.fillStyle = `hsla(${g.hue},90%,62%,${g.v * .9})`; ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(k.x + 3, y0 + 2, k.w - 6, 3);
  }
  const lg = ctx.createLinearGradient(0, 0, W, 0);
  lg.addColorStop(0, 'rgba(110,231,240,.1)'); lg.addColorStop(.5, 'rgba(110,231,240,.5)'); lg.addColorStop(1, 'rgba(182,156,255,.1)');
  ctx.fillStyle = lg; ctx.fillRect(0, y0 - 3, W, 2);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
}

/* =================== melody roll + replay =================== */
let replay = null;
function compressTimeline() {
  const out = []; let last = null, t = 0;
  for (const e of S.rec) {
    if (last != null) t += Math.min(Math.max(e.t - last, 0), 1.2);
    last = e.t;
    out.push({ ...e, ct: t });
  }
  return out;
}
function drawRoll(playT) {
  const c = $('#roll'); if (!c.offsetWidth) return;
  const cw = c.offsetWidth, ch = c.offsetHeight;
  if (c.width !== Math.round(cw * dpr)) { c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); }
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, cw, ch);
  const ev = replay ? replay.ev : compressTimeline();
  const notes = ev.filter(e => e.m);
  if (!notes.length) {
    x.fillStyle = '#6f7aa3'; x.font = `600 13px ${ROUND}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('No notes yet. The rain was too quick this time.', cw / 2, ch / 2); return;
  }
  const dur = Math.max(ev[ev.length - 1].ct + .4, 1);
  let lo = Math.min(...notes.map(e => e.m)), hi = Math.max(...notes.map(e => e.m));
  if (hi - lo < 12) { lo -= 6; hi += 6; }
  const px = t => 12 + t / dur * (cw - 24);
  const py = m => ch - 16 - (m - lo) / (hi - lo) * (ch - 30);
  for (const e of ev) if (e.chord) { x.fillStyle = 'rgba(182,156,255,.2)'; x.fillRect(px(e.ct) - 1, ch - 10, 2, 8); }
  // notes as bars: each lasts until the next note or rest
  for (let j = 0; j < ev.length; j++) {
    const e = ev[j]; if (!e.m) continue;
    let end = e.ct + .3;
    for (let k = j + 1; k < ev.length; k++) if (ev[k].m || ev[k].off) { end = ev[k].ct; break; }
    const played = playT >= 0 && e.ct <= playT;
    x.fillStyle = played ? `hsl(${noteHue(e.m)},95%,72%)` : `hsla(${noteHue(e.m)},70%,70%,${playT >= 0 ? .35 : .85})`;
    const x0 = px(e.ct), x1 = Math.max(x0 + 2.5, px(end) - 1);
    x.beginPath(); x.roundRect ? x.roundRect(x0, py(e.m) - 2.5, x1 - x0, 5, 2.5) : x.rect(x0, py(e.m) - 2.5, x1 - x0, 5); x.fill();
  }
  if (playT >= 0) { x.fillStyle = 'rgba(255,210,122,.9)'; x.fillRect(px(playT), 4, 2, ch - 8); }
}
function playMelody() {
  if (replay) return stopReplay();
  initAudio(); if (!AC) return;
  const ev = compressTimeline(); if (!ev.length) return;
  const rb = AC.createGain(); connectBus(rb);
  replay = { ev, i: 0, t0: AC.currentTime + .15, bus: rb, voice: null, pad: null };
  replay.timer = setInterval(() => {
    if (!replay) return;
    const now = AC.currentTime;
    while (replay.i < ev.length && replay.t0 + ev[replay.i].ct < now + .2) {
      const e = ev[replay.i++], when = replay.t0 + e.ct;
      if (e.m) { noteOff(replay.voice, when); replay.voice = piano(e.m, .72, when, rb); }
      else if (e.off) { noteOff(replay.voice, when); replay.voice = null; }
      else if (e.acc) { noteOff(replay.acc, when); replay.acc = piano(e.acc, .4, when, rb); if (replay.acc) replay.acc.rel = .18; }
      else if (e.chord) { noteOff(replay.pad, when); replay.pad = pad(e.chord, when, rb, .55); }
    }
    if (replay.i >= ev.length && now > replay.t0 + ev[ev.length - 1].ct + 1.5) stopReplay();
  }, 40);
  $('#listenBtn span').textContent = 'Stop';
  $('#listenBtn svg').innerHTML = '<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>';
  (function tick() {
    if (!replay) return;
    const pt = AC.currentTime - replay.t0;
    drawRoll(Math.max(0, pt));
    for (let j = replay.lit || 0; j < replay.ev.length && replay.ev[j].ct <= pt; j++) {
      const e = replay.ev[j];
      if (e.m) lightKey(e.m, 1); else if (e.acc) lightKey(e.acc, .6, false); else if (e.chord) e.chord.forEach(m => lightKey(m, .5));
      replay.lit = j + 1;
    }
    requestAnimationFrame(tick);
  })();
}
function stopReplay() {
  if (!replay) return;
  clearInterval(replay.timer);
  try { replay.bus.gain.setTargetAtTime(0, AC.currentTime, .05); const b = replay.bus; setTimeout(() => b.disconnect(), 400); } catch (e) {}
  replay = null;
  $('#listenBtn span').textContent = 'Hear your melody';
  $('#listenBtn svg').innerHTML = '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>';
  drawRoll(-1);
}

/* =================== intro UI =================== */
function renderChips() {
  const box = $('#chips'); box.innerHTML = '';
  SONGS.forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'chip'; b.type = 'button'; b.textContent = s.name;
    b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(i === songIdx));
    b.tabIndex = i === songIdx ? 0 : -1;
    b.addEventListener('click', () => { chooseSong(i); initAudio(); hideToast(); previewSong(); });
    box.appendChild(b);
  });
  $('#tuneBy').textContent = song().by;
  $('#bestLine').textContent = S.best ? `Best ${S.best.toLocaleString()}` : '';
}
function chooseSong(i) {
  songIdx = (i + SONGS.length) % SONGS.length;
  for (const w of S.words) splash(w.x, w.y, 'rgba(143,184,255,', 5);
  S.words = []; S.target = null; S.songPos = 0; S.playPos = 0; S.loops = 0; S.impIdx = 4; S.spawnT = .3;
  store.set('tune', song().id);
  try { history.replaceState(null, '', '#tune=' + song().id); } catch (e) {}
  renderChips(); updateHUD(true);
  const cur = $('#chips').children[songIdx]; if (cur && document.activeElement && document.activeElement.classList.contains('chip')) cur.focus();
}
let previewTimers = [];
function previewSong() {
  if (!AC) return;
  previewTimers.forEach(clearTimeout); previewTimers = [];
  const sg = song(), t0 = AC.currentTime + .05;
  if (sg.improv) {
    [60, 64, 67, 69, 72, 69, 67, 64].forEach((m, i) => { piano(m, .6, t0 + i * .2); previewTimers.push(setTimeout(() => lightKey(m, 1), 50 + i * 200)); });
    return;
  }
  // first phrase at a relaxed, steady typing pace so the real rhythm is audible
  const step = sg.beat === 1 ? .36 : .18;
  const slots = [...sg.pickup, ...sg.body].slice(0, sg.beat === 1 ? 8 : 16);
  let voice = null, padH = null, accH = null, chord = firstChord();
  slots.forEach((sl, i) => {
    const when = t0 + i * step;
    if (sl.chord) { chord = sl.chord; noteOff(padH, when); padH = pad(sl.chord, when, bus, .5); }
    if (sl.kind === 'on') { noteOff(voice, when); voice = piano(sl.m, .65, when); previewTimers.push(setTimeout(() => lightKey(sl.m, 1), (when - AC.currentTime) * 1000)); }
    else {
      if (sl.kind === 'rest') noteOff(voice, when);
      const tri = chord.slice(1).map(m => 48 + (m % 12)).sort((a, b) => a - b);
      noteOff(accH, when); accH = piano(tri[[0, 2, 1, 2][sl.bp % 4]], .4, when); if (accH) accH.rel = .18;
    }
  });
  noteOff(accH, t0 + slots.length * step + .2);
  const end = t0 + slots.length * step;
  noteOff(voice, end + .3); noteOff(padH, end + .3);
}

/* =================== input =================== */
const isTouch = matchMedia('(pointer: coarse)').matches;
const ghost = $('#ghost');
function focusGhost() { try { ghost.focus({ preventScroll: true }); } catch (e) {} }
function unlock() { initAudio(); hideToast(); }

addEventListener('keydown', e => {
  unlock();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (k === ' ' || k === 'Spacebar') {
    if (S.mode === 'play' || S.mode === 'paused') { e.preventDefault(); togglePause(); }
    return;
  }
  if (k === 'Enter') {
    if (S.mode === 'intro' || S.mode === 'over') { e.preventDefault(); start(); }
    else if (S.mode === 'paused') { e.preventDefault(); togglePause(false); }
    return;
  }
  if (k === 'Escape') {
    if (S.mode === 'play') release();
    else if (S.mode === 'paused') togglePause(false);
    return;
  }
  if (k === 'Backspace') { if (S.mode === 'play') { e.preventDefault(); release(); } return; }
  if (S.mode === 'intro' && (k === 'ArrowLeft' || k === 'ArrowRight')) {
    e.preventDefault(); chooseSong(songIdx + (k === 'ArrowRight' ? 1 : -1)); previewSong(); return;
  }
  if (k.length === 1) {
    const c = k.toLowerCase();
    if (c >= 'a' && c <= 'z' && S.mode === 'play') { e.preventDefault(); onChar(c); }
  }
});
// mobile soft keyboards deliver text through the hidden input
ghost.addEventListener('input', () => {
  const v = ghost.value.toLowerCase(); ghost.value = '';
  for (const c of v) if (c >= 'a' && c <= 'z') onChar(c);
});
addEventListener('pointerdown', e => {
  unlock();
  if (S.mode === 'play' && isTouch && !e.target.closest('button')) focusGhost();
});
$('#startBtn').addEventListener('click', start);
$('#againBtn').addEventListener('click', start);
$('#resumeBtn').addEventListener('click', () => togglePause(false));
$('#listenBtn').addEventListener('click', playMelody);
$('#mute').addEventListener('click', () => { initAudio(); setMuted(!muted); });
document.addEventListener('visibilitychange', () => { if (document.hidden) togglePause(true); });
addEventListener('blur', () => togglePause(true));
addEventListener('resize', resize);
if (window.visualViewport) visualViewport.addEventListener('resize', resize);
addEventListener('hashchange', () => {
  const id = (/tune=([a-z]+)/.exec(location.hash) || [])[1];
  const i = SONGS.findIndex(s => s.id === id);
  if (i >= 0 && i !== songIdx && S.mode !== 'play') chooseSong(i);
});

/* =================== boot =================== */
const ROUND = getComputedStyle(document.documentElement).getPropertyValue('--round').trim() || 'sans-serif';
resize();
setMuted(muted);
renderChips(); renderUmbrellas(); updateHUD(true);
if (isTouch) $('#toast span').textContent = 'Tap anywhere to wake the piano';
// start with a few words already falling so the page is alive on load
for (let i = 0; i < 3; i++) { const w = spawn(.12); w.y = S.topY + (groundY - S.topY) * (.5 - i * .17); }

let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!document.hidden) { update(dt); draw(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__wordrain = { S, onChar, start, SONGS, slotAt };
})();
