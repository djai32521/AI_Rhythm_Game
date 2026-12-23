/* AI 리듬 게임 — Google AI Studio(Gemini API)가 곡 구조를 작곡하고 WebAudio가 합성·연주, 곡에서 4키 비트맵 자동 생성
 * 서버 없이 브라우저에서 Gemini REST API를 직접 호출합니다(BYOK). 키가 없으면 기본 곡으로 플레이. */
const $ = (s) => document.querySelector(s);
const API = "https://generativelanguage.googleapis.com/v1beta/models/";
const Q = new URLSearchParams(location.search);
const DEMO = Q.has("demo");
const MODELS = ["gemini-4-neon", "gemini-4-carbon", "gemini-helium"];
const state = {
  lang: Q.get("lang") || localStorage.getItem("rhythm.lang") || "ko",
  key: localStorage.getItem("rhythm.key") || "",
  model: localStorage.getItem("rhythm.model") || "gemini-4-neon",
  sound: localStorage.getItem("rhythm.sound") !== "off",
  offset: +(localStorage.getItem("rhythm.offset") || 0),
  song: 0, diff: 1,
};
const L = () => I18N[state.lang];
const t = (k, v = {}) => String(L()[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");
const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function toast(msg) { const el = $("#toast"); el.textContent = msg; el.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove("on"), 2800); }

/* ---------- Gemini ---------- */
async function gemini(text, schema, temperature = 0.9) {
  if (!state.key) throw new Error(t("needKey"));
  const body = { contents: [{ role: "user", parts: [{ text }] }], generationConfig: { temperature } };
  if (schema) Object.assign(body.generationConfig, { responseMimeType: "application/json", responseSchema: schema });
  const r = await fetch(API + encodeURIComponent(state.model) + ":generateContent", {
    method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": state.key }, body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || r.statusText);
  const out = j.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  return schema ? JSON.parse(out) : out;
}

/* ---------- 곡 명세(내장) ---------- */
const P4 = "x...x...x...x...", BACK = "....x.......x...", H8 = "x.x.x.x.x.x.x.x.", H16 = "xxxxxxxxxxxxxxxx";
const mel = (a) => a.map(([bar, step, deg, len]) => ({ bar, step, deg, len }));
const SONGS = [
  { id: "neon", title: { ko: "네온 산책", en: "Neon Stroll" }, mood: { ko: "신스웨이브 · 밤 드라이브", en: "Synthwave · night drive" }, bpm: 118, key: "A", mode: "minor", lead: "sawtooth", cover: "🌃", color: ["#ff4fd8", "#5b2bd6"],
    sections: [
      { type: "intro", bars: 4, chords: ["Am", "F", "C", "G"], energy: 0.3, kick: P4, snare: "................", hat: H8, bass: "x.......x.......", melody: false },
      { type: "verse", bars: 8, chords: ["Am", "F", "C", "G"], energy: 0.55, kick: "x.....x.x.......", snare: BACK, hat: H8, bass: "x..x..x.x..x..x.", melody: true },
      { type: "chorus", bars: 8, chords: ["F", "G", "Am", "Am"], energy: 0.9, kick: P4, snare: BACK, hat: H16, bass: "x.xox.xox.xox.xo", melody: true },
      { type: "bridge", bars: 4, chords: ["Dm", "Em", "F", "G"], energy: 0.45, kick: "x.......x.......", snare: "............x...", hat: H8, bass: "x.......x.......", melody: false },
      { type: "chorus", bars: 8, chords: ["F", "G", "Am", "Am"], energy: 1, kick: P4, snare: "....x.......x.xx", hat: H16, bass: "x.xox.xox.xox.xo", melody: true },
      { type: "outro", bars: 4, chords: ["Am", "F", "C", "G"], energy: 0.3, kick: P4, snare: "................", hat: H8, bass: "x...............", melody: false },
    ],
    melody: mel([[0, 0, 4, 2], [0, 3, 4, 1], [0, 4, 3, 2], [0, 6, 2, 2], [0, 8, 4, 4], [0, 12, 2, 2], [0, 14, 3, 2], [1, 0, 5, 2], [1, 3, 5, 1], [1, 4, 4, 2], [1, 6, 3, 2], [1, 8, 2, 6], [1, 14, 0, 2],
      [2, 0, 2, 2], [2, 2, 4, 2], [2, 4, 7, 4], [2, 8, 6, 2], [2, 10, 4, 2], [2, 12, 6, 2], [2, 14, 7, 2], [3, 0, 8, 4], [3, 4, 7, 2], [3, 6, 6, 2], [3, 8, 4, 8]]) },
  { id: "beach", title: { ko: "8비트 해변", en: "8-bit Beach" }, mood: { ko: "칩튠 · 여름 오락실", en: "Chiptune · summer arcade" }, bpm: 140, key: "C", mode: "major", lead: "square", cover: "🏖️", color: ["#36e2ff", "#2b6bd6"],
    sections: [
      { type: "intro", bars: 4, chords: ["C", "Am", "F", "G"], energy: 0.35, kick: P4, snare: BACK, hat: H8, bass: "x.x.x.x.x.x.x.x.", melody: false },
      { type: "verse", bars: 8, chords: ["C", "Am", "F", "G"], energy: 0.6, kick: "x...x...x...x...", snare: BACK, hat: H8, bass: "x.o.x.o.x.o.x.o.", melody: true },
      { type: "chorus", bars: 8, chords: ["F", "G", "Em", "Am"], energy: 0.9, kick: P4, snare: "....x.......x..x", hat: H16, bass: "xoxoxoxoxoxoxoxo", melody: true },
      { type: "verse", bars: 8, chords: ["C", "Am", "F", "G"], energy: 0.65, kick: "x...x...x...x...", snare: BACK, hat: H8, bass: "x.o.x.o.x.o.x.o.", melody: true },
      { type: "chorus", bars: 8, chords: ["F", "G", "Em", "Am"], energy: 1, kick: P4, snare: "....x.......xxxx", hat: H16, bass: "xoxoxoxoxoxoxoxo", melody: true },
      { type: "outro", bars: 4, chords: ["F", "G", "C", "C"], energy: 0.4, kick: P4, snare: BACK, hat: H8, bass: "x...x...x...x...", melody: false },
    ],
    melody: mel([[0, 0, 4, 1], [0, 2, 4, 1], [0, 4, 5, 2], [0, 6, 4, 2], [0, 8, 2, 2], [0, 10, 4, 2], [0, 12, 7, 4], [1, 0, 6, 1], [1, 2, 5, 1], [1, 4, 4, 2], [1, 6, 5, 2], [1, 8, 3, 4], [1, 12, 1, 2], [1, 14, 2, 2],
      [2, 0, 4, 1], [2, 2, 4, 1], [2, 4, 5, 2], [2, 6, 7, 2], [2, 8, 9, 2], [2, 10, 8, 2], [2, 12, 7, 4], [3, 0, 5, 2], [3, 2, 4, 2], [3, 4, 2, 2], [3, 6, 1, 2], [3, 8, 0, 8]]) },
  { id: "lofi", title: { ko: "새벽 로파이", en: "Dawn Lo-fi" }, mood: { ko: "로파이 · 공부할 때", en: "Lo-fi · study beats" }, bpm: 84, key: "F", mode: "major", lead: "triangle", cover: "☕", color: ["#ffb86b", "#7a4bd6"],
    sections: [
      { type: "intro", bars: 4, chords: ["Fmaj7", "Em7", "Dm7", "Cmaj7"], energy: 0.25, kick: "x.......x.......", snare: "............x...", hat: "x.x.x.x.x.x.x.x.", bass: "x.......x.......", melody: false },
      { type: "verse", bars: 8, chords: ["Fmaj7", "Em7", "Dm7", "Cmaj7"], energy: 0.5, kick: "x......x..x.....", snare: BACK, hat: H8, bass: "x......x..x.....", melody: true },
      { type: "chorus", bars: 8, chords: ["Bbmaj7", "Am7", "Gm7", "C7"], energy: 0.7, kick: "x......x..x.....", snare: BACK, hat: H8, bass: "x..x...x..x..x..", melody: true },
      { type: "outro", bars: 4, chords: ["Fmaj7", "Em7", "Dm7", "Cmaj7"], energy: 0.25, kick: "x...............", snare: "................", hat: H8, bass: "x...............", melody: false },
    ],
    melody: mel([[0, 0, 2, 4], [0, 6, 4, 2], [0, 8, 5, 6], [1, 2, 4, 2], [1, 4, 2, 2], [1, 8, 1, 6], [2, 0, 2, 2], [2, 4, 4, 2], [2, 6, 6, 2], [2, 8, 7, 8], [3, 2, 6, 2], [3, 4, 4, 2], [3, 8, 2, 8]]) },
];
const DEMO_SONG = { id: "ai-demo", ai: true, title: { ko: "비 오는 밤 시티팝", en: "Rainy Night City Pop" }, mood: { ko: "(데모 AI 작곡) 시티팝 · 네온 빗길", en: "(demo AI) City pop · neon rain" }, bpm: 104, key: "D", mode: "major", lead: "sawtooth", cover: "🌧️", color: ["#ffe45c", "#d6366b"],
  sections: [
    { type: "intro", bars: 4, chords: ["Gmaj7", "F#m7", "Em7", "A7"], energy: 0.3, kick: "x.......x.......", snare: "............x...", hat: H8, bass: "x.....x.x.......", melody: false },
    { type: "verse", bars: 8, chords: ["Gmaj7", "F#m7", "Em7", "A7"], energy: 0.55, kick: "x..x....x.x.....", snare: BACK, hat: H8, bass: "x..x.ox.x..x.ox.", melody: true },
    { type: "chorus", bars: 8, chords: ["Gmaj7", "A7", "F#m7", "Bm7"], energy: 0.9, kick: P4, snare: BACK, hat: H16, bass: "x.ox.ox.x.ox.ox.", melody: true },
    { type: "bridge", bars: 4, chords: ["Em7", "F#m7", "Gmaj7", "A7"], energy: 0.5, kick: "x.......x.......", snare: "....x.......x...", hat: H8, bass: "x.......x.......", melody: false },
    { type: "chorus", bars: 8, chords: ["Gmaj7", "A7", "F#m7", "Bm7"], energy: 1, kick: P4, snare: "....x.......x.xx", hat: H16, bass: "x.ox.ox.x.ox.ox.", melody: true },
    { type: "outro", bars: 4, chords: ["Gmaj7", "F#m7", "Em7", "Dmaj7"], energy: 0.3, kick: "x...............", snare: "................", hat: H8, bass: "x...............", melody: false },
  ],
  melody: mel([[0, 0, 7, 2], [0, 2, 6, 2], [0, 4, 4, 2], [0, 6, 6, 2], [0, 8, 7, 4], [0, 12, 9, 2], [0, 14, 8, 2], [1, 0, 7, 4], [1, 4, 4, 2], [1, 7, 5, 1], [1, 8, 6, 6], [1, 14, 4, 2],
    [2, 0, 2, 2], [2, 2, 4, 2], [2, 4, 6, 2], [2, 6, 7, 2], [2, 8, 9, 3], [2, 11, 8, 1], [2, 12, 7, 4], [3, 0, 6, 2], [3, 2, 7, 2], [3, 4, 4, 4], [3, 8, 2, 8]]) };
let composed = [];
const allSongs = () => [...SONGS, ...composed];
const title = (s) => typeof s.title === "string" ? s.title : s.title[state.lang] || s.title.ko;
const moodOf = (s) => typeof s.mood === "string" ? s.mood : s.mood[state.lang] || s.mood.ko;

/* ---------- 음악 이론 ---------- */
const NOTE = { C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11 };
const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
function parseChord(name) {
  const m = /^([A-G])([#b]?)(.*)$/.exec(String(name).trim()) || ["", "C", "", ""];
  const root = NOTE[m[1] + m[2]] ?? 0, q = m[3] || "";
  let iv = [0, 4, 7];
  if (/^m(?!aj)/.test(q)) iv = [0, 3, 7];
  if (/dim/.test(q)) iv = [0, 3, 6];
  if (/sus2/.test(q)) iv = [0, 2, 7]; if (/sus4/.test(q)) iv = [0, 5, 7];
  if (/maj7/.test(q)) iv = [...iv, 11]; else if (/7/.test(q)) iv = [...iv, 10];
  return { root, iv };
}
const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function degMidi(song, deg) {
  const sc = SCALE[song.mode] || SCALE.major, o = Math.floor(deg / 7), i = ((deg % 7) + 7) % 7;
  return 60 + (NOTE[song.key] ?? 0) + sc[i] + 12 * o + ((NOTE[song.key] ?? 0) > 6 ? -12 : 0) + 12;
}

/* ---------- 곡 → 이벤트 + 비트맵 ---------- */
const LEAD_IN = 2.0;
function arrange(song) {
  const st = 60 / song.bpm / 4, ev = [], secs = [];
  let bar0 = 0;
  for (const s of song.sections) {
    const t0 = LEAD_IN + bar0 * 16 * st;
    secs.push({ type: s.type, t0, t1: t0 + s.bars * 16 * st, energy: s.energy });
    for (let b = 0; b < s.bars; b++) {
      const ch = parseChord(s.chords[b % s.chords.length]), tb = t0 + b * 16 * st;
      if (s.energy >= 0.25) ev.push({ k: "pad", t: tb, dur: 16 * st, notes: ch.iv.map((i) => 48 + ((ch.root + 3) % 12) - 3 + i + 12), vol: 0.5 + s.energy * 0.5 });
      for (let k = 0; k < 16; k++) {
        const tt = tb + k * st;
        if (s.kick[k] === "x") ev.push({ k: "kick", t: tt, step: k, energy: s.energy });
        if (s.snare[k] === "x") ev.push({ k: "snare", t: tt, step: k, energy: s.energy });
        if (s.hat[k] === "x") ev.push({ k: "hat", t: tt, open: k % 8 === 6 && s.energy > 0.8 });
        const bc = s.bass[k];
        if (bc && bc !== ".") ev.push({ k: "bass", t: tt, dur: st * 1.8, m: 36 + ((ch.root + 3) % 12) - 3 + (bc === "o" ? 12 : bc === "5" ? 7 : 0) + 12 });
      }
      if (s.melody) for (const n of song.melody) if (n.bar === b % 4) {
        const shift = s.type === "chorus" && b >= 4 ? 0 : 0;
        ev.push({ k: "lead", t: tb + n.step * st, dur: n.len * st, m: degMidi(song, n.deg + shift), deg: n.deg, len: n.len, sec: secs.length - 1, step: n.step });
      }
    }
    bar0 += s.bars;
  }
  ev.sort((a, b) => a.t - b.t);
  return { ev, secs, dur: LEAD_IN + bar0 * 16 * st + 1.5, st };
}
function chart(song, A, diff) {
  const notes = [], lastLane = [-9, -9, -9, -9];
  let lastAny = -9, prevLane = 1, prevDeg = null;
  const gapAny = [0.28, 0.1, 0.075][diff], gapLane = [0.5, 0.2, 0.15][diff];
  const add = (t, lane, end = 0, src = "") => {
    if (t - lastAny < gapAny && !(diff === 2 && src === "dbl")) return false;
    if (t - lastLane[lane] < gapLane) { lane = [1, 2, 3, 0][lane]; if (t - lastLane[lane] < gapLane) return false; }
    if (notes.some((n) => n.lane === lane && n.end && n.end > t - 0.05)) return false;
    notes.push({ t, lane, end, src, sec: A.secs.findIndex((s) => t >= s.t0 && t < s.t1) });
    lastLane[lane] = end || t; lastAny = t; return true;
  };
  for (const e of A.ev) {
    const sec = A.secs.find((s) => e.t >= s.t0 && e.t < s.t1);
    if (e.k === "lead") {
      if (diff === 0 && e.step % 2) continue;
      let lane = prevDeg === null ? 1 : e.deg > prevDeg ? Math.min(3, prevLane + 1) : e.deg < prevDeg ? Math.max(0, prevLane - 1) : prevLane;
      if (e.deg > prevDeg && prevLane === 3) lane = 2; if (e.deg < prevDeg && prevLane === 0) lane = 1;
      const hold = diff > 0 && e.len >= 4 ? e.t + e.dur - A.st * 0.6 : diff === 0 && e.len >= 6 ? e.t + e.dur - A.st : 0;
      if (add(e.t, lane, hold, "mel")) { prevLane = lane; prevDeg = e.deg; }
    } else if (e.k === "kick" && sec) {
      const onBeat = e.step % 4 === 0;
      if (diff === 0 && !(e.step % 8 === 0 && sec.energy >= 0.5)) continue;
      if (diff === 1 && !(onBeat && sec.energy >= 0.6)) continue;
      if (diff === 2 && sec.energy < 0.5) continue;
      if (A.ev.some((o) => o.k === "lead" && Math.abs(o.t - e.t) < 0.09)) continue;
      add(e.t, (e.step / 4) % 2 ? 3 : 0, 0, "kick");
      if (diff === 2 && sec.energy >= 0.9 && e.step === 0) add(e.t, 2, 0, "dbl");
    } else if (e.k === "snare" && diff === 2 && sec && sec.energy >= 0.55) {
      if (A.ev.some((o) => o.k === "lead" && Math.abs(o.t - e.t) < 0.09)) continue;
      add(e.t, e.step % 8 === 4 ? 1 : 2, 0, "snare");
    }
  }
  return notes.sort((a, b) => a.t - b.t);
}

/* ---------- WebAudio 합성 ---------- */
let AC = null, MASTER = null, NOISE = null;
function audio() {
  if (!AC) {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    const comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    MASTER = AC.createGain(); MASTER.gain.value = state.sound ? 0.75 : 0; MASTER.connect(comp).connect(AC.destination);
    NOISE = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (AC.state === "suspended") AC.resume();
  return AC;
}
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function play(e, when, song) {
  const a = AC;
  if (e.k === "kick") { const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(150, when); o.frequency.exponentialRampToValueAtTime(42, when + 0.18); env(g, when, 0.003, 0.9, 0.32); o.connect(g).connect(MASTER); o.start(when); o.stop(when + 0.4); }
  else if (e.k === "snare") { const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = NOISE; f.type = "bandpass"; f.frequency.value = 1900; f.Q.value = 0.7; env(g, when, 0.002, 0.45, 0.17); s.connect(f).connect(g).connect(MASTER); s.start(when); s.stop(when + 0.25);
    const o = a.createOscillator(), g2 = a.createGain(); o.frequency.setValueAtTime(220, when); o.frequency.exponentialRampToValueAtTime(140, when + 0.08); env(g2, when, 0.002, 0.25, 0.09); o.connect(g2).connect(MASTER); o.start(when); o.stop(when + 0.15); }
  else if (e.k === "hat") { const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = NOISE; f.type = "highpass"; f.frequency.value = 7500; env(g, when, 0.001, 0.13, e.open ? 0.2 : 0.045); s.connect(f).connect(g).connect(MASTER); s.start(when); s.stop(when + 0.3); }
  else if (e.k === "bass") { const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(); o.type = "sawtooth"; o.frequency.value = midiHz(e.m); f.type = "lowpass"; f.frequency.setValueAtTime(900, when); f.frequency.exponentialRampToValueAtTime(220, when + e.dur); env(g, when, 0.005, 0.32, e.dur); o.connect(f).connect(g).connect(MASTER); o.start(when); o.stop(when + e.dur + 0.05); }
  else if (e.k === "pad") { for (const m of e.notes) for (const det of [-6, 6]) { const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(); o.type = "triangle"; o.frequency.value = midiHz(m); o.detune.value = det; f.type = "lowpass"; f.frequency.value = 1400; g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(0.035 * e.vol, when + 0.25); g.gain.linearRampToValueAtTime(0.0001, when + e.dur); o.connect(f).connect(g).connect(MASTER); o.start(when); o.stop(when + e.dur + 0.05); } }
  else if (e.k === "lead") { const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain(); o.type = song.lead || "square"; o.frequency.value = midiHz(e.m); lfo.frequency.value = 5.5; lg.gain.value = e.dur > 0.4 ? 4 : 0; lfo.connect(lg).connect(o.detune); f.type = "lowpass"; f.frequency.value = song.lead === "square" ? 2600 : 3400; g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(0.16, when + 0.01); g.gain.setTargetAtTime(0.09, when + 0.05, 0.1); g.gain.setTargetAtTime(0.0001, when + e.dur * 0.95, 0.05); o.connect(f).connect(g).connect(MASTER); o.start(when); lfo.start(when); o.stop(when + e.dur + 0.3); lfo.stop(when + e.dur + 0.3); }
}
function hitSound(j) { if (!AC || !state.sound) return; const o = AC.createOscillator(), g = AC.createGain(), w = AC.currentTime; o.type = "sine"; o.frequency.value = j === "PERFECT" ? 1760 : 1320; env(g, w, 0.001, 0.05, 0.05); o.connect(g).connect(MASTER); o.start(w); o.stop(w + 0.08); }

/* ---------- 게임 상태 ---------- */
const G = { phase: "menu", song: null, A: null, notes: [], t0: 0, ac0: 0, sched: 0, now: -9, judge: null, combo: 0, maxCombo: 0, cnt: { P: 0, G: 0, OK: 0, M: 0 }, offsets: [], held: [null, null, null, null], press: [0, 0, 0, 0], fx: [], auto: Q.has("auto"), pulse: 0, preview: false };
const WIN = { P: 0.045, G: 0.09, OK: 0.135 };
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

function startSong(preview = false) {
  const song = allSongs()[state.song]; if (!song) return;
  audio();
  G.song = song; G.A = arrange(song); G.notes = preview ? [] : chart(song, G.A, state.diff).map((n) => ({ ...n, j: null, hold: false, done: false }));
  G.cnt = { P: 0, G: 0, OK: 0, M: 0 }; G.combo = 0; G.maxCombo = 0; G.offsets = []; G.fx = []; G.judge = null; G.held = [null, null, null, null]; G.secMiss = G.A.secs.map(() => 0);
  G.sched = 0; G.kicks = []; G.t0 = performance.now() + 150; G.ac0 = AC.currentTime + 0.15; G.preview = preview; G.phase = preview ? "preview" : "play"; seed = 7;
  if (!preview) { $("#startScr").hidden = true; $("#endScr").hidden = true; $("#hud").hidden = false; $("#autoBadge").hidden = !G.auto; }
  $("#sTitle").textContent = `${song.cover} ${title(song)}`; $("#sMeta").textContent = `${song.bpm} ${t("bpm")} · ${song.key} ${song.mode} · ${["EASY", "NORMAL", "HARD"][state.diff]} · ${t("notesN", { n: G.notes.length })}`;
  hudScore();
}
function stopPreview() { if (G.phase === "preview") { G.phase = "menu"; if (MASTER) { MASTER.gain.setValueAtTime(0, AC.currentTime); setTimeout(() => (MASTER.gain.value = state.sound ? 0.75 : 0), 400); } } $("#previewBtn").textContent = t("preview"); }
const songTime = () => (performance.now() - G.t0) / 1000;

function press(lane, at) {
  if (G.phase !== "play") return;
  G.press[lane] = 1;
  const now = at ?? songTime() - state.offset / 1000;
  let best = null;
  for (const n of G.notes) { if (n.j || n.lane !== lane) continue; const d = now - n.t; if (d < -WIN.OK) break; if (Math.abs(d) <= WIN.OK && (!best || Math.abs(d) < Math.abs(now - best.t))) best = n; }
  if (!best) return;
  const d = now - best.t, ad = Math.abs(d);
  const j = ad <= WIN.P ? "PERFECT" : ad <= WIN.G ? "GREAT" : "GOOD";
  best.j = j; G.offsets.push(d * 1000);
  if (best.end) { best.hold = true; G.held[lane] = best; } else best.done = true;
  award(j, best); hitSound(j);
}
function release(lane) {
  G.press[lane] = 0;
  const n = G.held[lane]; if (!n) return;
  G.held[lane] = null;
  if (songTime() < n.end - 0.12) { n.hold = false; n.done = true; n.broken = true; miss(n, true); }
  else { n.hold = false; n.done = true; G.fx.push({ lane, t: 0, k: "hold" }); }
}
function award(j, n) {
  if (j === "PERFECT") G.cnt.P++; else if (j === "GREAT") G.cnt.G++; else G.cnt.OK++;
  G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo);
  G.judge = { j, t: 0, combo: G.combo }; G.fx.push({ lane: n.lane, t: 0, k: "hit", j }); hudScore();
}
function miss(n, tail) {
  if (!tail) { n.j = "MISS"; n.done = true; }
  G.cnt.M++; G.combo = 0; G.judge = { j: "MISS", t: 0, combo: 0 }; if (n.sec >= 0) G.secMiss[n.sec]++; hudScore();
}
function totals() {
  const n = G.notes.length || 1, c = G.cnt;
  const judged = c.P + c.G + c.OK + c.M, acc = judged ? ((c.P * 100 + c.G * 70 + c.OK * 30) / (judged * 100)) * 100 : 100;
  const score = Math.round(((c.P * 1000 + c.G * 700 + c.OK * 300) / (n * 1000)) * 900000 + (G.maxCombo / n) * 100000);
  return { acc, score };
}
function hudScore() { const { acc, score } = totals(); $("#hScore").textContent = score.toLocaleString(); $("#hAcc").textContent = acc.toFixed(2) + "%"; }

function update() {
  if (G.phase !== "play" && G.phase !== "preview") return;
  const now = songTime(), A = G.A;
  // 오디오 스케줄
  while (G.sched < A.ev.length && A.ev[G.sched].t < now + 0.3) {
    const e = A.ev[G.sched++];
    if (e.t >= now - 0.05 && state.sound) play(e, G.ac0 + e.t, G.song);
    if (e.k === "kick") G.kicks = (G.kicks || []).concat(e.t);
  }
  if (G.kicks?.length && G.kicks[0] <= now) { G.pulse = 1; G.kicks.shift(); }
  if (G.phase === "preview") { if (now > 14) stopPreview(); return; }
  // 오토 플레이(녹화·데모용): 사람처럼 약간의 오차
  if (G.auto) for (const n of G.notes) {
    if (n.j) continue; if (n.t > now + 0.2) break;
    if (n.jit === undefined) { const r = rnd(); n.jit = r < 0.04 ? 9 : (rnd() - 0.5) * (r < 0.25 ? 0.16 : 0.06); }
    if (n.jit !== 9 && now >= n.t + n.jit) { press(n.lane, n.t + n.jit); if (!n.end) setTimeout(() => release(n.lane), 60); }
  }
  if (G.auto) for (let l = 0; l < 4; l++) { const h = G.held[l]; if (h && now >= h.end) release(l); }
  for (const n of G.notes) { if (!n.j && now - n.t > WIN.OK) miss(n); if (n.t > now) break; }
  for (let l = 0; l < 4; l++) { const h = G.held[l]; if (h && now >= h.end + 0.02) { G.held[l] = null; h.hold = false; h.done = true; G.fx.push({ lane: l, t: 0, k: "hold" }); } }
  const sec = A.secs.find((s) => now >= s.t0 && now < s.t1);
  $("#hSect").textContent = sec ? L().sections[sec.type] || sec.type.toUpperCase() : "";
  $("#sProg").style.width = clamp((now / A.dur) * 100, 0, 100) + "%";
  if (now > A.dur) endSong();
}
function endSong() {
  G.phase = "end";
  const { acc, score } = totals(), rk = rank(acc);
  $("#rank").textContent = rk; $("#endScore").textContent = score.toLocaleString();
  document.querySelector("#endScr .kick").textContent = acc >= 60 ? t("clear") : t("failed");
  const c = G.cnt;
  $("#endKpis").innerHTML = [[t("kAcc"), acc.toFixed(2) + "%"], [t("kCombo"), G.maxCombo], [t("kP"), c.P], [t("kG"), c.G], [t("kOk"), c.OK], [t("kMiss"), c.M], [t("kNotes"), G.notes.length], [t("kLen"), Math.round(G.A.dur) + t("sec")]]
    .map(([k, v]) => `<div class="kpi"><span>${k}</span><b>${v}</b></div>`).join("");
  $("#coachTxt").className = "muted"; $("#coachTxt").innerHTML = t("coachEmpty");
  $("#endScr").hidden = false;
}
const rank = (acc) => acc >= 97 ? "S" : acc >= 92 ? "A" : acc >= 85 ? "B" : acc >= 75 ? "C" : "D";

/* ---------- AI 작곡 ---------- */
const PAT = { type: "STRING", description: "16칸 패턴, x=연주 .=쉼 (예: x...x...x...x...)" };
const SONG_SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" }, mood: { type: "STRING", description: "장르 · 분위기 한 줄" }, cover: { type: "STRING", description: "어울리는 이모지 1개" },
    bpm: { type: "INTEGER", description: "80~160" }, key: { type: "STRING", enum: Object.keys(NOTE).filter((k) => !k.includes("b") || k === "Bb" || k === "Eb") },
    mode: { type: "STRING", enum: ["major", "minor"] }, lead: { type: "STRING", enum: ["square", "triangle", "sawtooth", "sine"] },
    sections: { type: "ARRAY", items: { type: "OBJECT", properties: {
      type: { type: "STRING", enum: ["intro", "verse", "chorus", "bridge", "drop", "outro"] }, bars: { type: "INTEGER", description: "4 또는 8" },
      chords: { type: "ARRAY", items: { type: "STRING" }, description: "마디별 코드(예: Am, Fmaj7, G7), 4개" }, energy: { type: "NUMBER", description: "0.2~1" },
      kick: PAT, snare: PAT, hat: PAT, bass: { type: "STRING", description: "16칸, x=근음 o=옥타브 5=5도 .=쉼" }, melody: { type: "BOOLEAN" } },
      required: ["type", "bars", "chords", "energy", "kick", "snare", "hat", "bass", "melody"] } },
    melody: { type: "ARRAY", description: "4마디 멜로디 프레이즈(멜로디 구간에서 반복)", items: { type: "OBJECT", properties: {
      bar: { type: "INTEGER", description: "0~3" }, step: { type: "INTEGER", description: "0~15 (16분음표)" }, deg: { type: "INTEGER", description: "음계 도수 0=으뜸음, 7=한 옥타브 위, -3~12" }, len: { type: "INTEGER", description: "길이(16분음표 수) 1~8" } },
      required: ["bar", "step", "deg", "len"] } },
  },
  required: ["title", "mood", "cover", "bpm", "key", "mode", "lead", "sections", "melody"],
};
const fix16 = (s, d = "................") => { s = String(s || "").replace(/[^xo5.]/gi, ".").toLowerCase(); return (s + d).slice(0, 16); };
function validateSong(r) {
  const secs = (r.sections || []).slice(0, 8).map((s) => ({
    type: ["intro", "verse", "chorus", "bridge", "drop", "outro"].includes(s.type) ? s.type : "verse", bars: (+s.bars || 4) > 6 ? 8 : 4,
    chords: (s.chords || []).slice(0, 8).map(String).filter((c) => /^[A-G]/.test(c)).concat(["C"]).slice(0, Math.max(1, (s.chords || []).length)),
    energy: clamp(+s.energy || 0.5, 0.2, 1), kick: fix16(s.kick, P4), snare: fix16(s.snare), hat: fix16(s.hat, H8), bass: fix16(s.bass), melody: !!s.melody,
  }));
  let bars = 0; const out = []; for (const s of secs) { if (bars + s.bars > 44) break; out.push(s); bars += s.bars; }
  if (!out.length || !out.some((s) => s.melody)) throw new Error("bad song");
  return {
    id: "ai" + Date.now(), ai: true, title: String(r.title || "AI Song").slice(0, 40), mood: String(r.mood || "").slice(0, 60), cover: [...String(r.cover || "🎵")][0] || "🎵",
    bpm: clamp(Math.round(+r.bpm || 120), 80, 160), key: NOTE[r.key] !== undefined ? r.key : "C", mode: r.mode === "minor" ? "minor" : "major", lead: ["square", "triangle", "sawtooth", "sine"].includes(r.lead) ? r.lead : "square",
    color: ["#ffe45c", "#8a5cff"], sections: out,
    melody: (r.melody || []).slice(0, 48).map((n) => ({ bar: clamp(Math.round(+n.bar || 0), 0, 3), step: clamp(Math.round(+n.step || 0), 0, 15), deg: clamp(Math.round(+n.deg || 0), -5, 14), len: clamp(Math.round(+n.len || 2), 1, 8) })),
  };
}
async function compose() {
  if (DEMO) { addSong(DEMO_SONG, true); return; }
  if (!state.key) { toast(t("needKey")); openKey(); return; }
  const btn = $("#composeBtn"); btn.disabled = true; $("#composeTxt").textContent = t("composing");
  try {
    const mood = $("#moodIn").value.trim() || (state.lang === "ko" ? "신나는 레트로 신스팝" : "upbeat retro synth-pop");
    const r = await gemini(`당신은 게임 음악 작곡가입니다. 브라우저 WebAudio 신시사이저(킥·스네어·하이햇·베이스·패드·리드)로 연주할 리듬 게임용 곡을 설계하세요.
분위기: "${mood}". 길이는 60~80초가 되도록 섹션 마디 수를 정하세요(인트로와 아웃트로 포함, 멜로디 섹션 2개 이상).
- 코드는 조성(key, mode)에 어울리게, 각 섹션 4개. 드럼은 섹션 에너지에 맞게 변화를 주세요.
- 멜로디는 4마디 프레이즈, 리듬 게임 노트가 되므로 리듬이 또렷하고 따라 치기 즐거워야 합니다(마디당 3~8음, 긴 음 몇 개 포함).
- 실존 곡을 베끼지 말고 새로 작곡하세요. title과 mood는 ${t("lang")}로.`, SONG_SCHEMA, 1.0);
    addSong(validateSong(r), false);
  } catch (e) { toast(`${t("fail")}: ${e.message}`); $("#composeTxt").textContent = ""; }
  btn.disabled = false;
}
function addSong(s, demo) {
  composed = composed.filter((c) => c.id !== s.id); composed.push({ ...s, demo });
  state.song = allSongs().length - 1;
  const A = arrange(s), n = chart(s, A, state.diff).length;
  $("#composeTxt").innerHTML = `<b>${esc(s.cover)} ${esc(title(s))}</b> · ${esc(moodOf(s))} · ${s.bpm} BPM · ${s.key} ${s.mode} · ${Math.round(A.dur)}${t("sec")}`;
  $("#srcTag").textContent = demo ? t("srcDemoAI") : t("srcAI");
  toast(t("composed", { n: title(s), c: n })); renderSongs();
}

/* ---------- 코치 ---------- */
async function coach() {
  const box = $("#coachTxt"), { acc } = totals(), c = G.cnt;
  const mean = G.offsets.length ? G.offsets.reduce((a, b) => a + b, 0) / G.offsets.length : 0;
  const worstI = G.secMiss.indexOf(Math.max(...G.secMiss)), worst = G.A.secs[worstI] ? `${L().sections[G.A.secs[worstI].type]} ${worstI + 1}` : "-";
  const s = { song: title(G.song), bpm: G.song.bpm, difficulty: ["easy", "normal", "hard"][state.diff], accuracy: +acc.toFixed(2), rank: rank(acc), maxCombo: G.maxCombo, notes: G.notes.length,
    perfect: c.P, great: c.G, good: c.OK, miss: c.M, meanOffsetMs: Math.round(mean), missesBySection: G.A.secs.map((x, i) => ({ section: `${x.type}#${i + 1}`, energy: x.energy, misses: G.secMiss[i] })) };
  if (DEMO || !state.key) {
    if (!DEMO) { toast(t("needKey")); openKey(); return; }
    box.className = ""; box.innerHTML = esc(t("demoCoach", { song: s.song, diff: s.difficulty.toUpperCase(), acc: s.accuracy, combo: s.maxCombo, rank: s.rank, p: c.P, g: c.G, ok: c.OK, m: c.M, worst })).replace(/\n/g, "<br>"); return;
  }
  $("#coachBtn").disabled = true; box.className = "muted"; box.textContent = t("coaching");
  try {
    const text = await gemini(`당신은 리듬 게임 코치입니다. 아래 플레이 기록(JSON)을 보고 ${t("lang")}로 피드백하세요.
형식: 마크다운 없이 짧은 문단 3개 — ① 한 줄 총평 ② 숫자를 인용한 분석(판정 분포, meanOffsetMs가 +면 늦게·-면 일찍 누르는 경향, 실수가 몰린 구간과 그 이유 추정) ③ 다음 판에 바로 쓸 연습 팁 3가지.
기록: ${JSON.stringify(s)}`, null, 0.7);
    box.className = ""; box.innerHTML = esc(text).replace(/\n/g, "<br>");
  } catch (e) { box.textContent = `${t("fail")}: ${e.message}`; }
  $("#coachBtn").disabled = false;
}

/* ---------- 렌더링 ---------- */
const cv = $("#cv"), ctx = cv.getContext("2d");
let W = 0, H = 0, DPR = 1;
function resize() { DPR = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; document.body.classList.toggle("touch", matchMedia("(pointer:coarse)").matches || W < 760); }
addEventListener("resize", resize);
const LANE_COL = ["#ff4fd8", "#8a5cff", "#36e2ff", "#ffe45c"];
const stars = Array.from({ length: 90 }, (_, i) => ({ x: (i * 137.5) % 1, y: ((i * 61.8) % 100) / 100 * 0.55, s: 0.5 + ((i * 7) % 10) / 10 }));
function geom() {
  const mobile = W < 760;
  const jy = H - (mobile ? 140 : 120), hy = H * (mobile ? 0.24 : 0.2), bw = Math.min(W * (mobile ? 0.96 : 0.5), 640);
  return { jy, hy, bw, cx: W / 2, look: [2.2, 1.7, 1.35][state.diff] };
}
function proj(g, lane, z) { const p = 1 / (1 + z * 2.6); return { y: g.hy + (g.jy - g.hy) * p, x: g.cx + (lane - 1.5) * (g.bw / 4) * p, w: (g.bw / 4) * p, p }; }
let lastFrame = 0;
function render(dt) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const g = geom(), now = G.phase === "play" || G.phase === "end" ? songTime() : performance.now() / 1000;
  G.pulse = Math.max(0, G.pulse - dt * 3.5);
  // 배경
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0b0418"); bg.addColorStop(0.55, "#2a0c45"); bg.addColorStop(1, "#12081f");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  for (const s of stars) { ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.5 * s.s * (0.6 + 0.4 * Math.sin(now * 2 + s.x * 30))})`; ctx.fillRect(s.x * W, s.y * H, s.s * 2, s.s * 2); }
  // 태양 + 펄스
  const col = G.song?.color || ["#ff4fd8", "#5b2bd6"];
  const sr = Math.min(W, H) * 0.17 * (1 + G.pulse * 0.06), sy = g.hy + 10;
  const sg = ctx.createLinearGradient(0, sy - sr, 0, sy + sr * 0.2); sg.addColorStop(0, "#ffe45c"); sg.addColorStop(1, col[0]);
  ctx.save(); ctx.beginPath(); ctx.arc(g.cx, sy, sr, Math.PI, 0); ctx.closePath(); ctx.clip(); ctx.fillStyle = sg; ctx.fillRect(g.cx - sr, sy - sr, sr * 2, sr);
  ctx.fillStyle = "#2a0c45"; for (let k = 0; k < 6; k++) ctx.fillRect(g.cx - sr, sy - sr * 0.08 - k * sr * 0.13, sr * 2, 2 + k * 1.5); ctx.restore();
  ctx.strokeStyle = `rgba(255,79,216,${0.15 + G.pulse * 0.5})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(g.cx, sy, sr * (1.15 + G.pulse * 0.25), Math.PI, 0); ctx.stroke();
  // 바닥 그리드
  ctx.strokeStyle = "rgba(138,92,255,.35)"; ctx.lineWidth = 1;
  for (let k = -10; k <= 10; k++) { ctx.beginPath(); ctx.moveTo(g.cx + k * 30, g.hy + 12); ctx.lineTo(g.cx + k * W * 0.18, H); ctx.stroke(); }
  const beat = G.song ? 60 / G.song.bpm : 0.5, ph = ((now / beat) % 1 + 1) % 1;
  for (let k = 0; k < 10; k++) { const z = (k + 1 - ph) / 10, y = g.hy + 12 + (H - g.hy) * Math.pow(1 - z, 2.2); ctx.globalAlpha = 0.4 * (1 - z); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.globalAlpha = 1;
  // 하이웨이
  const a0 = proj(g, -0.5 + 0, 3), a1 = proj(g, 3.5, 3);
  const bl = proj(g, -0.5, 0), br = proj(g, 3.5, 0);
  ctx.fillStyle = "rgba(12,4,26,.78)"; ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.lineTo(br.x, H); ctx.lineTo(bl.x, H); ctx.closePath(); ctx.fill();
  for (let l = 0; l <= 4; l++) { const p0 = proj(g, l - 0.5, 3), p1 = proj(g, l - 0.5, 0); ctx.strokeStyle = l === 0 || l === 4 ? "rgba(54,226,255,.8)" : "rgba(255,255,255,.12)"; ctx.lineWidth = l === 0 || l === 4 ? 2.5 : 1; ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x + (p1.x - p0.x) * ((H - p1.y) / Math.max(1, p1.y - p0.y)), H); ctx.stroke(); }
  // 레인 눌림
  for (let l = 0; l < 4; l++) { if (!G.press[l] && !G.held[l]) continue; const p0 = proj(g, l, 1.2), p1 = proj(g, l, 0); const gr = ctx.createLinearGradient(0, p0.y, 0, p1.y); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, LANE_COL[l] + "66"); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(p0.x - p0.w / 2, p0.y); ctx.lineTo(p0.x + p0.w / 2, p0.y); ctx.lineTo(p1.x + p1.w / 2, p1.y); ctx.lineTo(p1.x - p1.w / 2, p1.y); ctx.fill(); }
  // 마디선
  if (G.A && G.phase !== "menu") {
    const bar = G.A.st * 16;
    for (let k = Math.ceil((now - LEAD_IN) / bar); k < Math.ceil((now - LEAD_IN) / bar) + 6; k++) { const tt = LEAD_IN + k * bar, z = (tt - now) / g.look; if (z < 0 || z > 3) continue; const pl = proj(g, -0.5, z), pr = proj(g, 3.5, z); ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(pl.x, pl.y); ctx.lineTo(pr.x, pr.y); ctx.stroke(); }
  }
  // 판정선
  ctx.shadowColor = "#36e2ff"; ctx.shadowBlur = 16 + G.pulse * 20; ctx.strokeStyle = "#bff6ff"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bl.x, g.jy); ctx.lineTo(br.x, g.jy); ctx.stroke(); ctx.shadowBlur = 0;
  for (let l = 0; l < 4; l++) { const p = proj(g, l, 0); ctx.strokeStyle = LANE_COL[l]; ctx.lineWidth = 2; ctx.globalAlpha = G.press[l] ? 1 : 0.5; roundRect(p.x - p.w * 0.42, g.jy - 9, p.w * 0.84, 18, 7); ctx.stroke(); ctx.globalAlpha = 1;
    if (W >= 760) { ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.font = "700 14px system-ui"; ctx.textAlign = "center"; ctx.fillText("DFJK"[l], p.x, g.jy + 34); } }
  // 노트
  if (G.notes.length) for (let i = G.notes.length - 1; i >= 0; i--) {
    const n = G.notes[i]; if (n.done && !n.hold) continue;
    const z0 = (n.t - now) / g.look; if (z0 > 3.1) continue;
    if (n.end) {
      const z1 = Math.min(3, (n.end - now) / g.look); if (z1 < 0) continue;
      const za = n.hold ? 0 : Math.max(z0, 0); if (n.j === "MISS" && z0 < -0.2) continue;
      const pa = proj(g, n.lane, za), pb = proj(g, n.lane, Math.max(z1, za));
      ctx.fillStyle = LANE_COL[n.lane] + (n.broken ? "33" : n.hold ? "cc" : "77");
      ctx.beginPath(); ctx.moveTo(pa.x - pa.w * 0.22, pa.y); ctx.lineTo(pa.x + pa.w * 0.22, pa.y); ctx.lineTo(pb.x + pb.w * 0.22, pb.y); ctx.lineTo(pb.x - pb.w * 0.22, pb.y); ctx.fill();
      if (n.hold || n.j) continue;
    }
    if (n.j) continue;
    if (z0 < -0.15) continue;
    const p = proj(g, n.lane, Math.max(z0, -0.1));
    ctx.shadowColor = LANE_COL[n.lane]; ctx.shadowBlur = 12 * p.p;
    ctx.fillStyle = LANE_COL[n.lane]; roundRect(p.x - p.w * 0.43, p.y - 10 * p.p, p.w * 0.86, 20 * p.p, 6 * p.p); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.fillRect(p.x - p.w * 0.36, p.y - 3 * p.p, p.w * 0.72, 4 * p.p);
    ctx.shadowBlur = 0;
  }
  // 이펙트
  for (const f of G.fx) {
    f.t += dt; const p = proj(g, f.lane, 0), k = f.t / 0.35;
    ctx.globalAlpha = Math.max(0, 1 - k); ctx.strokeStyle = LANE_COL[f.lane]; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, g.jy, p.w * (0.4 + k * 0.6), 14 + k * 26, 0, 0, 7); ctx.stroke();
    if (f.j === "PERFECT") { ctx.fillStyle = "#fff"; for (let s = 0; s < 6; s++) { const a = (s / 6) * Math.PI * 2 + f.lane; ctx.fillRect(p.x + Math.cos(a) * k * 60, g.jy + Math.sin(a) * k * 40, 3, 3); } }
  }
  ctx.globalAlpha = 1; G.fx = G.fx.filter((f) => f.t < 0.35);
  // 판정 텍스트
  if (G.judge && G.phase === "play") {
    G.judge.t += dt; const j = G.judge, s = 1 + Math.max(0, 0.25 - j.t) * 1.2;
    if (j.t < 0.8) {
      ctx.save(); ctx.translate(g.cx, g.hy + (g.jy - g.hy) * 0.45); ctx.scale(s, s); ctx.textAlign = "center";
      const c = { PERFECT: "#ffe45c", GREAT: "#36e2ff", GOOD: "#8aff9b", MISS: "#ff5c7a" }[j.j];
      ctx.font = "900 44px system-ui"; ctx.shadowColor = c; ctx.shadowBlur = 20; ctx.fillStyle = c; ctx.fillText(j.j, 0, 0); ctx.shadowBlur = 0;
      if (j.combo > 1) { ctx.font = "800 26px system-ui"; ctx.fillStyle = "#fff"; ctx.fillText(`${j.combo} COMBO`, 0, 38); }
      ctx.restore();
    }
  }
  if (G.phase === "play" && songTime() < LEAD_IN - 0.2) {
    const c = Math.ceil(LEAD_IN - songTime()); ctx.textAlign = "center"; ctx.font = "900 72px system-ui"; ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.fillText(c, g.cx, g.hy + (g.jy - g.hy) * 0.5);
  }
  ctx.textAlign = "left";
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

/* ---------- 입력 ---------- */
const KEYMAP = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 };
addEventListener("keydown", (e) => {
  if (e.target.closest?.("input,select,dialog")) return;
  const l = KEYMAP[e.code]; if (l === undefined || e.repeat) return;
  e.preventDefault(); if (G.auto) return; press(l);
});
addEventListener("keyup", (e) => { const l = KEYMAP[e.code]; if (l !== undefined && !G.auto) release(l); });
document.querySelectorAll("#lanes [data-l]").forEach((b) => {
  const l = +b.dataset.l;
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.classList.add("on"); if (!G.auto) press(l); });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(ev, () => { b.classList.remove("on"); if (!G.auto) release(l); });
});

/* ---------- 메뉴 ---------- */
function renderSongs() {
  const list = allSongs();
  $("#songs").innerHTML = list.map((s, i) => {
    const A = arrange(s), n = chart(s, A, state.diff).length;
    return `<button class="song ${i === state.song ? "on" : ""}" data-i="${i}"><span class="cov" style="background:linear-gradient(135deg,${s.color[0]},${s.color[1]})">${esc(s.cover)}</span><span><b>${esc(title(s))}${s.ai ? ' <span class="ai">✨AI</span>' : ""}</b><small>${esc(moodOf(s))}</small><small>${s.bpm} BPM · ${s.key} ${s.mode} · ${Math.round(A.dur)}${t("sec")} · ${t("notesN", { n })}</small></span></button>`;
  }).join("");
  $("#songs").querySelectorAll(".song").forEach((b) => (b.onclick = () => { state.song = +b.dataset.i; stopPreview(); renderSongs(); }));
}
$("#diff").addEventListener("click", (e) => { const b = e.target.closest("[data-d]"); if (!b) return; state.diff = +b.dataset.d; document.querySelectorAll("#diff button").forEach((x) => x.classList.toggle("on", +x.dataset.d === state.diff)); renderSongs(); });
$("#startBtn").onclick = () => { stopPreview(); startSong(false); };
$("#previewBtn").onclick = () => { if (G.phase === "preview") stopPreview(); else { startSong(true); $("#previewBtn").textContent = t("stopPreview"); } };
$("#againBtn").onclick = () => startSong(false);
$("#menuBtn").onclick = () => { $("#endScr").hidden = true; $("#hud").hidden = true; $("#startScr").hidden = false; G.phase = "menu"; renderSongs(); };
$("#composeBtn").onclick = compose;
$("#coachBtn").onclick = coach;

function applyLang() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  $("#langBtn").textContent = state.lang === "ko" ? "EN" : "한국어";
  $("#soundBtn").textContent = state.sound ? "🔊" : "🔇";
  $("#srcTag").textContent = composed.length ? (composed.at(-1).demo ? t("srcDemoAI") : t("srcAI")) : t("srcBase");
  renderSongs();
}

/* ---------- API 키 ---------- */
function openKey() {
  $("#keyIn").value = state.key; $("#offsetIn").value = state.offset;
  const known = MODELS.includes(state.model);
  $("#modelSel").value = known ? state.model : "custom"; $("#modelCustom").hidden = known; $("#modelCustom").value = known ? "" : state.model;
  $("#keyDlg").showModal();
}
$("#modelSel").onchange = () => { $("#modelCustom").hidden = $("#modelSel").value !== "custom"; };
$("#keyBtn").onclick = openKey;
$("#keySave").onclick = () => {
  state.key = $("#keyIn").value.trim(); state.offset = clamp(+$("#offsetIn").value || 0, -300, 300);
  const v = $("#modelSel").value; state.model = v === "custom" ? $("#modelCustom").value.trim() || "gemini-4-neon" : v;
  localStorage.setItem("rhythm.key", state.key); localStorage.setItem("rhythm.model", state.model); localStorage.setItem("rhythm.offset", state.offset); toast(t("saved"));
};
$("#langBtn").onclick = () => { state.lang = state.lang === "ko" ? "en" : "ko"; localStorage.setItem("rhythm.lang", state.lang); applyLang(); };
$("#soundBtn").onclick = () => { state.sound = !state.sound; localStorage.setItem("rhythm.sound", state.sound ? "on" : "off"); if (MASTER) MASTER.gain.value = state.sound ? 0.75 : 0; applyLang(); };

/* ---------- 루프 ---------- */
function loop(ts) {
  const dt = Math.min(0.05, (ts - lastFrame) / 1000 || 0); lastFrame = ts;
  update(); render(dt);
  requestAnimationFrame(loop);
}
window.__rhythm = { G, state, startSong, endSong, compose, coach, arrange, chart, allSongs, press, release, set auto(v) { G.auto = v; $("#autoBadge").hidden = !v; }, songTime };
if (DEMO) { $("#demoBadge").hidden = false; toast(t("demoLoaded")); }
if (Q.get("song")) state.song = clamp(+Q.get("song"), 0, SONGS.length - 1);
resize(); applyLang();
requestAnimationFrame(loop);
