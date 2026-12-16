"use strict";

// ==========================================
// TURBO RIDER - Arcade Bike Racing Game
// ==========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// DOM Elements
const menuEl = document.getElementById("menu");
const gameOverEl = document.getElementById("gameOver");
const pausedEl = document.getElementById("paused");
const settingsEl = document.getElementById("settings");
const pauseBtn = document.getElementById("pauseBtn");
const mobileControlsEl = document.getElementById("mobileControls");

const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("bestScore");
const distanceEl = document.getElementById("distance");
const speedEl = document.getElementById("speed");
const coinsEl = document.getElementById("coins");
const nitroBarEl = document.getElementById("nitroBar");
const nitroStatusEl = document.getElementById("nitroStatus");

const menuBestScoreEl = document.getElementById("menuBestScore");
const menuBestDistEl = document.getElementById("menuBestDist");
const menuTotalCoinsEl = document.getElementById("menuTotalCoins");

const pauseStatsEl = document.getElementById("pauseStats");
const finalScoreEl = document.getElementById("finalScore");
const overScoreEl = document.getElementById("overScore");
const overBestEl = document.getElementById("overBest");
const overDistEl = document.getElementById("overDist");
const overCoinsEl = document.getElementById("overCoins");
const newRecordBadgeEl = document.getElementById("newRecordBadge");

const soundToggleBtn = document.getElementById("soundToggleBtn");
const menuSoundBtn = document.getElementById("menuSoundBtn");
const pauseSoundBtn = document.getElementById("pauseSoundBtn");

const settingMasterSoundBtn = document.getElementById("settingMasterSound");
const settingMusicBtn = document.getElementById("settingMusic");
const settingSfxBtn = document.getElementById("settingSfx");
const settingTouchBtn = document.getElementById("settingTouch");

// Constants
const CANVAS_W = 500;
const CANVAS_H = 700;
const ROAD_LEFT = 86;
const ROAD_RIGHT = 414;
const ROAD_WIDTH = ROAD_RIGHT - ROAD_LEFT;
const LANES = [127, 209, 291, 373];
const LANE_DIVIDERS = [168, 250, 332];

const STORAGE_KEYS = {
  SCORES: "turboRider_highScores_v2",
  COINS: "turboRider_totalCoins_v2",
  SETTINGS: "turboRider_settings_v2"
};

const LEVELS = {
  easy: {
    label: "EASY",
    baseSpeed: 4.8,
    minSpeed: 2.6,
    maxSpeed: 7.8,
    nitroSpeed: 11.2,
    spawnInterval: 1.25,
    minSpawnInterval: 0.72,
    maxWave: 1,
    accel: 4.5,
    brake: 7.2,
    steerSpeed: 315,
    scoreMult: 1.0
  },
  medium: {
    label: "MEDIUM",
    baseSpeed: 6.4,
    minSpeed: 3.1,
    maxSpeed: 10.4,
    nitroSpeed: 14.5,
    spawnInterval: 0.92,
    minSpawnInterval: 0.5,
    maxWave: 2,
    accel: 5.5,
    brake: 8.2,
    steerSpeed: 350,
    scoreMult: 1.5
  },
  hard: {
    label: "HARD",
    baseSpeed: 8.2,
    minSpeed: 3.7,
    maxSpeed: 13.4,
    nitroSpeed: 18.0,
    spawnInterval: 0.66,
    minSpawnInterval: 0.36,
    maxWave: 3,
    accel: 6.6,
    brake: 9.2,
    steerSpeed: 385,
    scoreMult: 2.2
  }
};

const OPPONENT_ARCHETYPES = [
  { type: "sport", colors: ["#ff3d57", "#2979ff", "#ff9100", "#d500f9"], relFactor: 0.78, bonusApproach: 1.1, w: 34, h: 74 },
  { type: "cruiser", colors: ["#8d1d3b", "#00897b", "#546e7a"], relFactor: 0.72, bonusApproach: 0.9, w: 38, h: 78 },
  { type: "street", colors: ["#ffca28", "#ff6d00", "#26c6da"], relFactor: 0.84, bonusApproach: 1.2, w: 33, h: 70 },
  { type: "police", colors: ["#18202c"], relFactor: 0.92, bonusApproach: 1.5, w: 35, h: 75 }
];

// Game State
let currentLevel = "easy";
let gameState = "menu"; // "menu" | "playing" | "paused" | "crashing" | "gameover"
let settingsReturnTo = "menu";
let animationId = null;
let crashTimeoutId = null;
let lastFrameTime = 0;
let worldTime = 0;

let score = 0;
let distance = 0;
let speed = 0;
let runCoins = 0;
let roadOffset = 0;
let spawnTimer = 0;
let coinSpawnTimer = 0;
let screenShake = 0;

let nitro = 100;
let nitroActive = false;
let nitroCooldown = false;

let enemies = [];
let collectibles = [];
let particles = [];
let floatingTexts = [];
let scenery = [];

const player = {
  x: 250,
  y: 565,
  vx: 0,
  lean: 0,
  width: 34,
  height: 74
};

const keys = {};
let touchSteerDir = 0; // -1 left, 0 none, 1 right

// Storage & Settings
let highScores = {
  easy: { score: 0, distance: 0 },
  medium: { score: 0, distance: 0 },
  hard: { score: 0, distance: 0 }
};
let totalCoins = 0;
let settings = {
  soundEnabled: true,
  musicEnabled: true,
  sfxEnabled: true,
  showTouchControls: true,
  defaultDifficulty: "easy"
};

function loadSavedData() {
  try {
    const savedScores = localStorage.getItem(STORAGE_KEYS.SCORES);
    if (savedScores) {
      const parsed = JSON.parse(savedScores);
      ["easy", "medium", "hard"].forEach((lvl) => {
        if (parsed[lvl]) {
          highScores[lvl] = {
            score: Number(parsed[lvl].score) || 0,
            distance: Number(parsed[lvl].distance) || 0
          };
        }
      });
    }
    const savedCoins = localStorage.getItem(STORAGE_KEYS.COINS);
    if (savedCoins !== null) {
      totalCoins = Math.max(0, parseInt(savedCoins, 10) || 0);
    }
    const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (savedSettings) {
      const parsedSettings = JSON.parse(savedSettings);
      settings = { ...settings, ...parsedSettings };
    }
  } catch (err) {
    // Ignore storage access errors in restricted contexts
  }

  if (LEVELS[settings.defaultDifficulty]) {
    currentLevel = settings.defaultDifficulty;
  }
}

function saveHighScores() {
  try {
    localStorage.setItem(STORAGE_KEYS.SCORES, JSON.stringify(highScores));
    localStorage.setItem(STORAGE_KEYS.COINS, String(totalCoins));
  } catch (err) {
    // Ignore storage errors
  }
}

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (err) {
    // Ignore storage errors
  }
}

// ==========================================
// WEB AUDIO API SOUND & MUSIC ENGINE
// ==========================================

const soundFX = (() => {
  let audioCtx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let engineOsc = null;
  let engineFilter = null;
  let engineGain = null;
  let musicTimerId = null;
  let musicStep = 0;
  let noiseBuffer = null;

  const BASS_PATTERN = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83, 98, 98, 123.47, 130.81, 110, 130.81, 146.83, 164.81];
  const LEAD_PATTERN = [440, 0, 523.25, 659.25, 587.33, 0, 523.25, 440, 392, 0, 493.88, 523.25, 587.33, 659.25, 783.99, 659.25];

  function ensureContext() {
    if (audioCtx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    audioCtx = new AudioCtx();
    masterGain = audioCtx.createGain();
    musicGain = audioCtx.createGain();
    sfxGain = audioCtx.createGain();

    musicGain.connect(masterGain);
    sfxGain.connect(masterGain);
    masterGain.connect(audioCtx.destination);

    // Prebuild 1-second noise buffer for crash/nitro/whoosh SFX
    noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // Continuous motorcycle engine oscillator
    engineOsc = audioCtx.createOscillator();
    engineOsc.type = "sawtooth";
    engineOsc.frequency.value = 60;

    engineFilter = audioCtx.createBiquadFilter();
    engineFilter.type = "lowpass";
    engineFilter.frequency.value = 320;

    engineGain = audioCtx.createGain();
    engineGain.gain.value = 0;

    engineOsc.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(sfxGain);
    engineOsc.start();

    syncSettings();
    return true;
  }

  function unlock() {
    if (!ensureContext()) return;
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function canPlaySfx() {
    return Boolean(audioCtx && settings.soundEnabled && settings.sfxEnabled);
  }

  function canPlayMusic() {
    return Boolean(audioCtx && settings.soundEnabled && settings.musicEnabled);
  }

  function syncSettings() {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    masterGain.gain.setTargetAtTime(settings.soundEnabled ? 0.75 : 0, now, 0.02);
    musicGain.gain.setTargetAtTime(settings.musicEnabled ? 0.24 : 0, now, 0.03);
    sfxGain.gain.setTargetAtTime(settings.sfxEnabled ? 0.85 : 0, now, 0.02);

    if (!settings.soundEnabled || !settings.sfxEnabled) {
      engineGain.gain.setTargetAtTime(0, now, 0.03);
    }

    if (gameState === "playing" && settings.soundEnabled && settings.musicEnabled) {
      if (!musicTimerId) startMusic();
    } else {
      stopMusic();
    }
  }

  function playTone(freq, endFreq, duration, type, volume, targetGain) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(targetGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoise(duration, filterFreq, filterType, volume) {
    if (!audioCtx || !noiseBuffer) return;
    const now = audioCtx.currentTime;
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(sfxGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  function playClick() {
    if (!canPlaySfx()) return;
    playTone(580, 820, 0.055, "sine", 0.14, sfxGain);
  }

  function playCoin() {
    if (!canPlaySfx()) return;
    playTone(987.77, 987.77, 0.07, "sine", 0.22, sfxGain);
    setTimeout(() => {
      if (canPlaySfx()) playTone(1318.51, 1318.51, 0.14, "triangle", 0.2, sfxGain);
    }, 55);
  }

  function playNitroCell() {
    if (!canPlaySfx()) return;
    playTone(523.25, 1046.5, 0.18, "triangle", 0.24, sfxGain);
    setTimeout(() => {
      if (canPlaySfx()) playTone(1046.5, 1567.98, 0.18, "sine", 0.18, sfxGain);
    }, 80);
  }

  function playNitroStart() {
    if (!canPlaySfx()) return;
    playNoise(0.32, 900, "bandpass", 0.28);
    playTone(180, 560, 0.28, "sawtooth", 0.16, sfxGain);
  }

  function playNearMiss() {
    if (!canPlaySfx()) return;
    playNoise(0.14, 1400, "bandpass", 0.14);
  }

  function playCrash() {
    if (!canPlaySfx()) return;
    playNoise(0.42, 650, "lowpass", 0.48);
    playTone(130, 34, 0.38, "sawtooth", 0.35, sfxGain);
  }

  function updateEngine(currentSpeed, isNitro) {
    if (!audioCtx || !engineGain) return;
    const now = audioCtx.currentTime;
    if (gameState !== "playing" || !settings.soundEnabled || !settings.sfxEnabled || currentSpeed <= 0) {
      engineGain.gain.setTargetAtTime(0, now, 0.04);
      return;
    }

    const basePitch = 52 + currentSpeed * 8.5 + (isNitro ? 42 : 0);
    const filterCutoff = 260 + currentSpeed * 42 + (isNitro ? 360 : 0);
    const vol = isNitro ? 0.085 : 0.058;

    engineOsc.frequency.setTargetAtTime(basePitch, now, 0.05);
    engineFilter.frequency.setTargetAtTime(filterCutoff, now, 0.05);
    engineGain.gain.setTargetAtTime(vol, now, 0.05);
  }

  function startMusic() {
    if (musicTimerId) return;
    if (!ensureContext()) return;
    if (!settings.soundEnabled || !settings.musicEnabled) return;

    musicTimerId = setInterval(() => {
      if (gameState !== "playing" || !canPlayMusic()) return;
      if (audioCtx.state === "suspended") return;

      const step = musicStep % 16;
      const bassNote = BASS_PATTERN[step];
      const leadNote = LEAD_PATTERN[step];

      if (bassNote > 0) {
        playTone(bassNote, bassNote, 0.1, "triangle", 0.26, musicGain);
      }
      if (leadNote > 0) {
        playTone(leadNote, leadNote, 0.09, "square", 0.075, musicGain);
      }
      if (step % 4 === 0) {
        playTone(95, 42, 0.07, "sine", 0.22, musicGain);
      }
      musicStep++;
    }, 118);
  }

  function stopMusic() {
    if (musicTimerId) {
      clearInterval(musicTimerId);
      musicTimerId = null;
    }
  }

  return {
    unlock,
    playClick,
    playCoin,
    playNitroCell,
    playNitroStart,
    playNearMiss,
    playCrash,
    updateEngine,
    startMusic,
    stopMusic,
    syncSettings
  };
})();

// ==========================================
// SCENERY & ROAD RENDERING
// ==========================================

function createSceneryItem(yPos) {
  const side = Math.random() < 0.5 ? "left" : "right";
  const roll = Math.random();
  let kind = "tree";
  if (roll > 0.68) kind = "building";
  else if (roll > 0.52) kind = "lamp";

  const x = side === "left"
    ? (kind === "lamp" ? 66 : 10 + Math.random() * 44)
    : (kind === "lamp" ? 434 : 446 + Math.random() * 44);

  const palette = ["#243046", "#2b364d", "#333f58", "#1f2a3d"];
  return {
    kind,
    side,
    x,
    y: yPos,
    size: kind === "tree" ? 16 + Math.random() * 10 : 28 + Math.random() * 14,
    h: kind === "building" ? 44 + Math.random() * 34 : 0,
    color: palette[Math.floor(Math.random() * palette.length)],
    hasGlow: Math.random() > 0.35
  };
}

function initScenery() {
  scenery = [];
  for (let y = -60; y < CANVAS_H + 80; y += 72) {
    const leftItem = createSceneryItem(y + Math.random() * 20);
    leftItem.side = "left";
    leftItem.x = leftItem.kind === "lamp" ? 66 : 12 + Math.random() * 40;
    scenery.push(leftItem);

    const rightItem = createSceneryItem(y + 30 + Math.random() * 20);
    rightItem.side = "right";
    rightItem.x = rightItem.kind === "lamp" ? 434 : 448 + Math.random() * 40;
    scenery.push(rightItem);
  }
}

function drawRoad() {
  // Base grass verges
  ctx.fillStyle = "#173c22";
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Moving grass mowing bands for speed sensation
  const grassBand = 64;
  const grassOffset = (roadOffset * 1.1) % (grassBand * 2);
  ctx.fillStyle = "#1c4829";
  for (let y = -grassBand * 2 + grassOffset; y < CANVAS_H + grassBand; y += grassBand * 2) {
    ctx.fillRect(0, y, ROAD_LEFT - 12, grassBand);
    ctx.fillRect(ROAD_RIGHT + 12, y, CANVAS_W - (ROAD_RIGHT + 12), grassBand);
  }

  // Dirt/gravel road shoulders
  ctx.fillStyle = "#2b313a";
  ctx.fillRect(ROAD_LEFT - 14, 0, 14, CANVAS_H);
  ctx.fillRect(ROAD_RIGHT, 0, 14, CANVAS_H);

  // Racing rumble curbs (alternating red/white)
  const curbSeg = 36;
  const curbOffset = roadOffset % (curbSeg * 2);
  for (let y = -curbSeg * 2 + curbOffset; y < CANVAS_H + curbSeg; y += curbSeg) {
    const isRed = Math.floor((y - curbOffset) / curbSeg) % 2 === 0;
    ctx.fillStyle = isRed ? "#d9383a" : "#e8edf5";
    ctx.fillRect(ROAD_LEFT - 8, y, 8, curbSeg);
    ctx.fillRect(ROAD_RIGHT, y, 8, curbSeg);
  }

  // Outer metallic guardrail posts
  ctx.fillStyle = "#64748b";
  ctx.fillRect(ROAD_LEFT - 14, 0, 3, CANVAS_H);
  ctx.fillRect(ROAD_RIGHT + 11, 0, 3, CANVAS_H);

  // Main asphalt road
  const roadGrad = ctx.createLinearGradient(ROAD_LEFT, 0, ROAD_RIGHT, 0);
  roadGrad.addColorStop(0, "#232730");
  roadGrad.addColorStop(0.5, "#2d323e");
  roadGrad.addColorStop(1, "#232730");
  ctx.fillStyle = roadGrad;
  ctx.fillRect(ROAD_LEFT, 0, ROAD_WIDTH, CANVAS_H);

  // Subtle tire-track wear inside each lane
  ctx.fillStyle = "rgba(10, 12, 18, 0.24)";
  for (const laneX of LANES) {
    ctx.fillRect(laneX - 18, 0, 36, CANVAS_H);
  }

  // Solid edge lines
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.fillRect(ROAD_LEFT + 3, 0, 3, CANVAS_H);
  ctx.fillRect(ROAD_RIGHT - 6, 0, 3, CANVAS_H);

  // Dashed lane dividers
  ctx.save();
  ctx.lineWidth = 3;
  ctx.setLineDash([34, 34]);
  ctx.lineDashOffset = -roadOffset;

  for (let i = 0; i < LANE_DIVIDERS.length; i++) {
    const divX = LANE_DIVIDERS[i];
    if (i === 1) {
      // Center divider: subtle amber double line accent
      ctx.strokeStyle = "rgba(255, 196, 40, 0.78)";
      ctx.beginPath();
      ctx.moveTo(divX - 3, 0);
      ctx.lineTo(divX - 3, CANVAS_H);
      ctx.moveTo(divX + 3, 0);
      ctx.lineTo(divX + 3, CANVAS_H);
      ctx.stroke();
    } else {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
      ctx.beginPath();
      ctx.moveTo(divX, 0);
      ctx.lineTo(divX, CANVAS_H);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawScenery() {
  for (const item of scenery) {
    if (item.kind === "tree") {
      // Tree shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
      ctx.beginPath();
      ctx.arc(item.x + 5, item.y + 6, item.size * 0.95, 0, Math.PI * 2);
      ctx.fill();

      // Trunk
      ctx.fillStyle = "#5c3d24";
      ctx.fillRect(item.x - 3, item.y - 2, 6, 10);

      // Outer foliage
      ctx.fillStyle = "#1f6a34";
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.size, 0, Math.PI * 2);
      ctx.fill();

      // Inner highlight foliage
      ctx.fillStyle = "#2f8e47";
      ctx.beginPath();
      ctx.arc(item.x - item.size * 0.2, item.y - item.size * 0.2, item.size * 0.62, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === "building") {
      const w = item.size;
      const h = item.h;
      const bx = item.x - w / 2;
      const by = item.y - h / 2;

      // Shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.fillRect(bx + 5, by + 6, w, h);

      // Roof body
      ctx.fillStyle = item.color;
      ctx.fillRect(bx, by, w, h);

      // Roof border
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, w, h);

      // Rooftop detail / lit windows
      ctx.fillStyle = item.hasGlow ? "rgba(255, 212, 71, 0.55)" : "#151c29";
      ctx.fillRect(bx + 6, by + 8, w - 12, 6);
      ctx.fillRect(bx + 6, by + h - 14, w - 12, 6);
    } else if (item.kind === "lamp") {
      // Streetlight glow pool on road edge
      const glowX = item.side === "left" ? ROAD_LEFT + 14 : ROAD_RIGHT - 14;
      const glow = ctx.createRadialGradient(glowX, item.y, 2, glowX, item.y, 38);
      glow.addColorStop(0, "rgba(255, 224, 130, 0.22)");
      glow.addColorStop(1, "rgba(255, 224, 130, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(glowX, item.y, 38, 0, Math.PI * 2);
      ctx.fill();

      // Pole & arm
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(item.x, item.y);
      ctx.lineTo(item.side === "left" ? item.x + 16 : item.x - 16, item.y);
      ctx.stroke();

      ctx.fillStyle = "#ffe082";
      ctx.beginPath();
      ctx.arc(item.side === "left" ? item.x + 16 : item.x - 16, item.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ==========================================
// MOTORCYCLE RENDERER
// ==========================================

function drawMotorcycle(x, y, options) {
  const {
    color = "#00e676",
    type = "sport",
    lean = 0,
    isPlayer = false,
    nitroActive = false,
    flashPhase = 0
  } = options;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);

  // Subtle shadow (offset diagonally)
  ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
  ctx.beginPath();
  ctx.ellipse(4 - lean * 14, 5, type === "cruiser" ? 17 : 14, 35, 0, 0, Math.PI * 2);
  ctx.fill();

  // Player headlight beam
  if (isPlayer) {
    const beamGrad = ctx.createLinearGradient(0, -34, 0, -165);
    beamGrad.addColorStop(0, nitroActive ? "rgba(0, 229, 255, 0.42)" : "rgba(255, 248, 190, 0.34)");
    beamGrad.addColorStop(1, "rgba(255, 248, 190, 0)");
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(-7, -34);
    ctx.lineTo(-42, -165);
    ctx.lineTo(42, -165);
    ctx.lineTo(7, -34);
    ctx.closePath();
    ctx.fill();
  }

  // Front & Rear Tires
  const tireW = type === "cruiser" ? 13 : 11;
  ctx.fillStyle = "#0b0d12";
  // Front tire
  ctx.beginPath();
  ctx.roundRect(-tireW / 2, -37, tireW, 18, 4);
  ctx.fill();
  // Rear tire
  ctx.beginPath();
  ctx.roundRect(-tireW / 2 - 1, 18, tireW + 2, 19, 4);
  ctx.fill();

  // Tire tread highlight
  ctx.fillStyle = "#262c38";
  ctx.fillRect(-2, -34, 4, 12);
  ctx.fillRect(-2, 21, 4, 13);

  // Exhaust pipes
  ctx.fillStyle = "#9aa5b5";
  if (type === "cruiser" || type === "sport") {
    ctx.fillRect(-12, 12, 4, 21);
    ctx.fillRect(8, 12, 4, 21);
  } else {
    ctx.fillRect(7, 13, 4, 20);
  }

  // Nitro flame glow at exhausts
  if (isPlayer && nitroActive) {
    const flicker = 12 + Math.random() * 14;
    ctx.fillStyle = "#00e5ff";
    ctx.beginPath();
    ctx.moveTo(-12, 33);
    ctx.lineTo(-10, 33 + flicker);
    ctx.lineTo(-8, 33);
    ctx.moveTo(8, 33);
    ctx.lineTo(10, 33 + flicker);
    ctx.lineTo(12, 33);
    ctx.fill();
  }

  // Cruiser saddlebags
  if (type === "cruiser") {
    ctx.fillStyle = "#1b2029";
    ctx.beginPath();
    ctx.roundRect(-17, 10, 7, 18, 3);
    ctx.roundRect(10, 10, 7, 18, 3);
    ctx.fill();
  }

  // Handlebars
  const barSpan = type === "cruiser" ? 19 : 16;
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-barSpan, -15);
  ctx.lineTo(barSpan, -15);
  ctx.stroke();

  // Grips
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-barSpan, -15);
  ctx.lineTo(-barSpan + 5, -15);
  ctx.moveTo(barSpan - 5, -15);
  ctx.lineTo(barSpan, -15);
  ctx.stroke();

  // Main Bike Body / Fairing
  ctx.fillStyle = color;
  ctx.beginPath();
  if (type === "cruiser") {
    ctx.moveTo(0, -30);
    ctx.lineTo(12, -14);
    ctx.lineTo(14, 4);
    ctx.lineTo(10, 28);
    ctx.lineTo(0, 34);
    ctx.lineTo(-10, 28);
    ctx.lineTo(-14, 4);
    ctx.lineTo(-12, -14);
  } else {
    ctx.moveTo(0, -35);
    ctx.lineTo(13, -15);
    ctx.lineTo(11, 14);
    ctx.lineTo(7, 32);
    ctx.lineTo(0, 36);
    ctx.lineTo(-7, 32);
    ctx.lineTo(-11, 14);
    ctx.lineTo(-13, -15);
  }
  ctx.closePath();
  ctx.fill();

  // Racing stripe / Police white fairing accent
  if (type === "police") {
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(-8, -22, 16, 14);
  } else {
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.fillRect(-2, -28, 4, 20);
  }

  // Windshield
  ctx.fillStyle = isPlayer ? "rgba(0, 229, 255, 0.55)" : "rgba(180, 225, 255, 0.45)";
  ctx.beginPath();
  ctx.moveTo(-7, -20);
  ctx.lineTo(7, -20);
  ctx.lineTo(5, -28);
  ctx.lineTo(-5, -28);
  ctx.closePath();
  ctx.fill();

  // Headlight
  ctx.fillStyle = "#fff8b8";
  ctx.beginPath();
  ctx.ellipse(0, -32, 4.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Taillight
  ctx.fillStyle = isPlayer ? "#ff3b4e" : "#ff1744";
  ctx.fillRect(-5, 31, 10, 3.5);

  // Police flashing lightbar
  if (type === "police") {
    const redOn = Math.floor(flashPhase * 8) % 2 === 0;
    ctx.fillStyle = redOn ? "#ff1744" : "#3b0a12";
    ctx.fillRect(-8, -8, 7, 4);
    ctx.fillStyle = !redOn ? "#00b0ff" : "#0a223b";
    ctx.fillRect(1, -8, 7, 4);
  }

  // Rider Seat & Torso
  ctx.fillStyle = isPlayer ? "#141923" : "#1d222c";
  ctx.beginPath();
  ctx.ellipse(0, 6, 11, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rider Jacket Shoulders & Arms to Handlebars
  ctx.strokeStyle = isPlayer ? "#222b3a" : "#2d3442";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-9, 1);
  ctx.lineTo(-barSpan + 4, -14);
  ctx.moveTo(9, 1);
  ctx.lineTo(barSpan - 4, -14);
  ctx.stroke();

  // Rider Helmet
  ctx.fillStyle = isPlayer ? "#f8fafc" : "#e2e8f0";
  ctx.beginPath();
  ctx.arc(0, -1, 8.5, 0, Math.PI * 2);
  ctx.fill();

  // Helmet Accent Stripe
  ctx.fillStyle = isPlayer ? (nitroActive ? "#00e5ff" : "#00e676") : color;
  ctx.fillRect(-2, -9, 4, 16);

  // Helmet Visor
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.ellipse(0, -6, 6.5, 3.2, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ==========================================
// SPAWNING & COLLISION
// ==========================================

function isLaneClearForSpawn(laneX, minVerticalGap) {
  for (const e of enemies) {
    if (Math.abs(e.x - laneX) < 36 && e.y < minVerticalGap) {
      return false;
    }
  }
  return true;
}

function spawnEnemyWave() {
  const cfg = LEVELS[currentLevel];
  const progress = Math.min(1, distance / 1800);
  const maxBikes = Math.min(3, cfg.maxWave + (progress > 0.65 && cfg.maxWave < 3 ? 1 : 0));

  let waveCount = 1;
  if (maxBikes >= 2 && Math.random() < (currentLevel === "hard" ? 0.55 : 0.35)) {
    waveCount = 2;
  }
  if (maxBikes >= 3 && Math.random() < 0.28) {
    waveCount = 3;
  }

  const shuffledLanes = [...LANES].sort(() => Math.random() - 0.5);
  const chosenLanes = shuffledLanes.slice(0, waveCount);

  chosenLanes.forEach((laneX, idx) => {
    const minGap = currentLevel === "easy" ? 190 : currentLevel === "medium" ? 150 : 120;
    if (!isLaneClearForSpawn(laneX, minGap)) return;

    const arch = OPPONENT_ARCHETYPES[Math.floor(Math.random() * OPPONENT_ARCHETYPES.length)];
    const color = arch.colors[Math.floor(Math.random() * arch.colors.length)];
    const staggerY = -85 - idx * (45 + Math.random() * 45);

    enemies.push({
      x: laneX,
      y: staggerY,
      type: arch.type,
      color,
      relFactor: arch.relFactor,
      bonusApproach: arch.bonusApproach,
      width: arch.w,
      height: arch.h,
      nearMissed: false,
      flashPhase: Math.random() * 10
    });
  });
}

function checkBikeCollision(a, b) {
  const hitW = (a.width + b.width) * 0.38;
  const hitH = (a.height + b.height) * 0.38;
  return Math.abs(a.x - b.x) < hitW && Math.abs(a.y - b.y) < hitH;
}

// ==========================================
// COLLECTIBLES, NITRO & PARTICLES
// ==========================================

function spawnCollectibleWave() {
  const safeLanes = LANES.filter((laneX) => isLaneClearForSpawn(laneX, 150));
  if (safeLanes.length === 0) return;

  const laneX = safeLanes[Math.floor(Math.random() * safeLanes.length)];
  const isNitroCell = Math.random() < 0.16;

  if (isNitroCell) {
    collectibles.push({
      x: laneX,
      y: -40,
      kind: "nitro",
      radius: 15,
      phase: Math.random() * Math.PI * 2
    });
  } else {
    const count = Math.random() < 0.48 ? 3 : 1;
    for (let i = 0; i < count; i++) {
      collectibles.push({
        x: laneX,
        y: -40 - i * 44,
        kind: "coin",
        radius: 13,
        phase: i * 0.6
      });
    }
  }
}

function drawCollectibles() {
  for (const item of collectibles) {
    const spinScale = Math.max(0.24, Math.abs(Math.cos(worldTime * 5.2 + item.phase)));
    ctx.save();
    ctx.translate(item.x, item.y);

    if (item.kind === "nitro") {
      // Cyan Nitro Cell
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
      glow.addColorStop(0, "rgba(0, 229, 255, 0.5)");
      glow.addColorStop(1, "rgba(0, 229, 255, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(spinScale, 1);
      ctx.fillStyle = "#00e5ff";
      ctx.beginPath();
      ctx.roundRect(-11, -15, 22, 30, 6);
      ctx.fill();

      ctx.strokeStyle = "#e0f7fa";
      ctx.lineWidth = 2;
      ctx.strokeRect(-9, -13, 18, 26);

      ctx.fillStyle = "#082032";
      ctx.beginPath();
      ctx.moveTo(2, -8);
      ctx.lineTo(-5, 1);
      ctx.lineTo(0, 1);
      ctx.lineTo(-2, 9);
      ctx.lineTo(5, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      // Spinning Gold Coin
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 19);
      glow.addColorStop(0, "rgba(255, 200, 0, 0.4)");
      glow.addColorStop(1, "rgba(255, 200, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(spinScale, 1);
      ctx.fillStyle = "#ffb800";
      ctx.beginPath();
      ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#ffe57f";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, item.radius - 3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#fff8e1";
      ctx.fillRect(-2, -6, 4, 12);
    }

    ctx.restore();
  }
}

function spawnParticles(x, y, color, count, speedRange, sizeRange, lifeRange) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd = speedRange[0] + Math.random() * (speedRange[1] - speedRange[0]);
    const life = lifeRange[0] + Math.random() * (lifeRange[1] - lifeRange[0]);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      size: sizeRange[0] + Math.random() * (sizeRange[1] - sizeRange[0]),
      color,
      life,
      maxLife: life
    });
  }
}

function spawnExhaustParticles() {
  const count = nitroActive ? 3 : 1;
  for (let i = 0; i < count; i++) {
    const sideOffset = (Math.random() < 0.5 ? -8 : 8) + (Math.random() - 0.5) * 4;
    particles.push({
      x: player.x + sideOffset,
      y: player.y + 34,
      vx: (Math.random() - 0.5) * (nitroActive ? 45 : 18),
      vy: (nitroActive ? 210 : 120) + Math.random() * 60,
      size: nitroActive ? 4 + Math.random() * 4 : 2.5 + Math.random() * 2.5,
      color: nitroActive
        ? (Math.random() < 0.55 ? "#00e5ff" : "#ff9100")
        : "rgba(180, 195, 215, 0.55)",
      life: nitroActive ? 0.28 : 0.2,
      maxLife: nitroActive ? 0.28 : 0.2
    });
  }
}

function spawnFloatingText(x, y, text, color) {
  floatingTexts.push({
    x,
    y,
    text,
    color,
    life: 0.85,
    maxLife: 0.85
  });
}

function updateParticlesAndTexts(dt) {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  particles = particles.filter((p) => p.life > 0);

  for (const ft of floatingTexts) {
    ft.y -= 52 * dt;
    ft.life -= dt;
  }
  floatingTexts = floatingTexts.filter((ft) => ft.life > 0);
}

function drawParticlesAndTexts() {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const ft of floatingTexts) {
    const alpha = Math.max(0, ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = "900 14px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.75)";
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}

function drawSpeedLines() {
  if (!nitroActive && speed < LEVELS[currentLevel].maxSpeed * 0.92) return;
  const intensity = nitroActive ? 0.42 : 0.16;
  ctx.save();
  ctx.strokeStyle = nitroActive
    ? `rgba(0, 229, 255, ${intensity})`
    : `rgba(255, 255, 255, ${intensity})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < (nitroActive ? 14 : 6); i++) {
    const lx = i % 2 === 0 ? 15 + Math.random() * 55 : CANVAS_W - 70 + Math.random() * 55;
    const ly = Math.random() * CANVAS_H;
    const len = nitroActive ? 55 + Math.random() * 65 : 30 + Math.random() * 35;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx, ly + len);
    ctx.stroke();
  }
  ctx.restore();
}

function activateNitro() {
  if (gameState !== "playing") return;
  if (nitroActive || nitroCooldown || nitro < 25) return;
  nitroActive = true;
  screenShake = Math.max(screenShake, 4);
  soundFX.playNitroStart();
  spawnFloatingText(player.x, player.y - 48, "NITRO BOOST!", "#00e5ff");
}

function updateNitro(dt) {
  const nitroRequested = Boolean(keys[" "] || keys.shift);
  if (nitroRequested && !nitroActive && !nitroCooldown && nitro >= 25) {
    activateNitro();
  }

  if (nitroActive) {
    nitro -= 34 * dt;
    if (nitro <= 0) {
      nitro = 0;
      nitroActive = false;
      nitroCooldown = true;
    }
  } else {
    nitro = Math.min(100, nitro + 13 * dt);
    if (nitroCooldown && nitro >= 30) {
      nitroCooldown = false;
    }
  }
}

// ==========================================
// UPDATE & GAME LOOP
// ==========================================

function updateGame(dt) {
  const dt60 = dt * 60;
  worldTime += dt;

  const cfg = LEVELS[currentLevel];
  const difficultyScale = 1 + Math.min(0.45, distance / 2600);

  updateNitro(dt);

  // Speed control (Nitro / Gas / Brake / Coast)
  const gasPressed = Boolean(keys.arrowup || keys.w);
  const brakePressed = Boolean(keys.arrowdown || keys.s);
  const currentMaxSpeed = cfg.maxSpeed * difficultyScale;
  const currentNitroSpeed = cfg.nitroSpeed * (1 + (difficultyScale - 1) * 0.55);

  if (nitroActive) {
    speed = Math.min(currentNitroSpeed, speed + cfg.accel * 2.2 * dt);
  } else if (gasPressed) {
    if (speed > currentMaxSpeed) {
      speed = Math.max(currentMaxSpeed, speed - cfg.brake * 0.55 * dt);
    } else {
      speed = Math.min(currentMaxSpeed, speed + cfg.accel * dt);
    }
  } else if (brakePressed) {
    speed = Math.max(cfg.minSpeed, speed - cfg.brake * dt);
  } else {
    const cruiseTarget = cfg.baseSpeed * (1 + (difficultyScale - 1) * 0.55);
    if (speed < cruiseTarget) {
      speed = Math.min(cruiseTarget, speed + cfg.accel * 0.45 * dt);
    } else if (speed > cruiseTarget) {
      speed = Math.max(cruiseTarget, speed - cfg.brake * 0.4 * dt);
    }
  }

  // Smooth horizontal steering + bike lean
  let moveInput = 0;
  if (keys.arrowleft || keys.a || touchSteerDir < 0) moveInput -= 1;
  if (keys.arrowright || keys.d || touchSteerDir > 0) moveInput += 1;

  const targetVx = moveInput * cfg.steerSpeed;
  player.vx += (targetVx - player.vx) * Math.min(1, dt * 15);
  player.x += player.vx * dt;

  const minX = ROAD_LEFT + 22;
  const maxX = ROAD_RIGHT - 22;
  if (player.x < minX) {
    player.x = minX;
    player.vx = 0;
  } else if (player.x > maxX) {
    player.x = maxX;
    player.vx = 0;
  }

  const targetLean = (player.vx / cfg.steerSpeed) * 0.19;
  player.lean += (targetLean - player.lean) * Math.min(1, dt * 14);

  // Road & Scenery scroll
  const scrollStep = speed * dt60;
  roadOffset = (roadOffset + scrollStep) % 680;
  distance += speed * dt * 16;
  const nitroBonusMult = nitroActive ? 2.0 : 1.0;
  score += speed * cfg.scoreMult * nitroBonusMult * dt * 14;

  for (const item of scenery) {
    item.y += scrollStep * 1.02;
    if (item.y > CANVAS_H + 85) {
      const replacement = createSceneryItem(-85 - Math.random() * 40);
      replacement.side = item.side;
      replacement.x = replacement.kind === "lamp"
        ? (item.side === "left" ? 66 : 434)
        : (item.side === "left" ? 12 + Math.random() * 40 : 448 + Math.random() * 40);
      Object.assign(item, replacement);
    }
  }

  // Enemy spawning
  const effectiveInterval = Math.max(
    cfg.minSpawnInterval,
    cfg.spawnInterval / difficultyScale
  );
  spawnTimer += dt;
  if (spawnTimer >= effectiveInterval) {
    spawnEnemyWave();
    spawnTimer = 0;
  }

  // Coin & Nitro cell spawning
  coinSpawnTimer += dt;
  if (coinSpawnTimer >= 1.45) {
    spawnCollectibleWave();
    coinSpawnTimer = 0;
  }

  // Collectibles update & pickup
  for (const item of collectibles) {
    item.y += scrollStep * 0.96;
    const dx = Math.abs(player.x - item.x);
    const dy = Math.abs(player.y - item.y);
    if (!item.collected && dx < 32 && dy < 46) {
      item.collected = true;
      if (item.kind === "nitro") {
        score += 100;
        nitro = Math.min(100, nitro + 28);
        if (nitro >= 30) nitroCooldown = false;
        soundFX.playNitroCell();
        spawnParticles(item.x, item.y, "#00e5ff", 14, [45, 160], [2, 5], [0.25, 0.5]);
        spawnFloatingText(item.x, item.y - 12, "NITRO +28%", "#00e5ff");
      } else {
        runCoins += 1;
        score += 50;
        nitro = Math.min(100, nitro + 4);
        soundFX.playCoin();
        spawnParticles(item.x, item.y, "#ffd54f", 10, [35, 130], [2, 4.5], [0.22, 0.45]);
        spawnFloatingText(item.x, item.y - 12, "+50", "#ffd54f");
      }
    }
  }
  collectibles = collectibles.filter((c) => !c.collected && c.y < CANVAS_H + 60);

  // Enemy movement, near-miss, & collision
  for (const enemy of enemies) {
    enemy.y += (speed * enemy.relFactor + enemy.bonusApproach) * dt60;
    enemy.flashPhase += dt;

    if (checkBikeCollision(player, enemy)) {
      triggerCrash();
      return;
    }

    if (!enemy.nearMissed && enemy.y > player.y + 38 && enemy.y < player.y + 90) {
      const distX = Math.abs(player.x - enemy.x);
      if (distX < 56) {
        enemy.nearMissed = true;
        score += 25;
        soundFX.playNearMiss();
        spawnFloatingText(player.x, player.y - 42, "CLOSE +25", "#69f0ae");
      }
    }
  }
  enemies = enemies.filter((e) => e.y < CANVAS_H + 110);

  // Exhaust & explosion particles
  spawnExhaustParticles();
  updateParticlesAndTexts(dt);

  // Sound engine hook
  soundFX.updateEngine(speed, nitroActive);

  // Update HUD
  updateHUD();
}

function renderGame() {
  ctx.save();
  if (screenShake > 0.2) {
    const sx = (Math.random() - 0.5) * screenShake;
    const sy = (Math.random() - 0.5) * screenShake;
    ctx.translate(sx, sy);
    screenShake *= 0.85;
  } else {
    screenShake = 0;
  }

  ctx.clearRect(-20, -20, CANVAS_W + 40, CANVAS_H + 40);
  drawRoad();
  drawScenery();
  drawCollectibles();

  for (const enemy of enemies) {
    drawMotorcycle(enemy.x, enemy.y, {
      color: enemy.color,
      type: enemy.type,
      lean: 0,
      isPlayer: false,
      flashPhase: enemy.flashPhase
    });
  }

  drawMotorcycle(player.x, player.y, {
    color: nitroActive ? "#00e5ff" : "#00e676",
    type: "sport",
    lean: player.lean,
    isPlayer: true,
    nitroActive
  });

  drawParticlesAndTexts();
  drawSpeedLines();

  ctx.restore();
}

function gameLoop(now) {
  if (gameState !== "playing") {
    animationId = null;
    return;
  }

  const dt = lastFrameTime ? Math.min((now - lastFrameTime) / 1000, 0.05) : 1 / 60;
  lastFrameTime = now;

  updateGame(dt);
  if (gameState === "playing") {
    renderGame();
    animationId = requestAnimationFrame(gameLoop);
  }
}

function startLoop() {
  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }
  lastFrameTime = 0;
  animationId = requestAnimationFrame(gameLoop);
}

// ==========================================
// STATE & UI MANAGEMENT
// ==========================================

function updateHUD() {
  const intScore = Math.floor(score);
  const intDist = Math.floor(distance);
  const best = Math.max(highScores[currentLevel].score, intScore);

  scoreEl.textContent = intScore;
  bestScoreEl.textContent = best;
  distanceEl.textContent = intDist + " m";
  speedEl.textContent = Math.floor(speed * 18) + " km/h";
  coinsEl.textContent = runCoins;

  const pct = Math.max(0, Math.min(100, Math.round(nitro)));
  nitroBarEl.style.width = pct + "%";
  nitroBarEl.classList.toggle("active", nitroActive);
  nitroBarEl.classList.toggle("cooldown", !nitroActive && (nitroCooldown || nitro < 25));

  const nitroBtnEl = document.getElementById("nitroBtn");
  if (nitroActive) {
    nitroStatusEl.textContent = "BOOST!";
    nitroStatusEl.style.color = "#ffb800";
    if (nitroBtnEl) nitroBtnEl.classList.remove("disabled");
  } else if (nitroCooldown || nitro < 25) {
    nitroStatusEl.textContent = pct + "%";
    nitroStatusEl.style.color = "#9aa5be";
    if (nitroBtnEl) nitroBtnEl.classList.add("disabled");
  } else {
    nitroStatusEl.textContent = "READY";
    nitroStatusEl.style.color = "#00e5ff";
    if (nitroBtnEl) nitroBtnEl.classList.remove("disabled");
  }
}

function refreshMenuStats() {
  const levelBest = highScores[currentLevel];
  menuBestScoreEl.textContent = levelBest.score;
  menuBestDistEl.textContent = levelBest.distance + " m";
  menuTotalCoinsEl.textContent = totalCoins;
  bestScoreEl.textContent = levelBest.score;
}

function selectDifficulty(level) {
  if (!LEVELS[level]) return;
  currentLevel = level;
  settings.defaultDifficulty = level;
  saveSettings();

  document.querySelectorAll(".diff-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.level === level);
  });
  refreshMenuStats();
}

function syncSoundUI() {
  const allOn = settings.soundEnabled;
  soundToggleBtn.textContent = allOn ? "🔊" : "🔇";
  soundToggleBtn.classList.toggle("muted", !allOn);
  menuSoundBtn.textContent = "SOUND: " + (allOn ? "ON" : "OFF");
  pauseSoundBtn.textContent = "SOUND: " + (allOn ? "ON" : "OFF");

  settingMasterSoundBtn.textContent = settings.soundEnabled ? "ON" : "OFF";
  settingMasterSoundBtn.classList.toggle("on", settings.soundEnabled);

  settingMusicBtn.textContent = settings.musicEnabled ? "ON" : "OFF";
  settingMusicBtn.classList.toggle("on", settings.musicEnabled);

  settingSfxBtn.textContent = settings.sfxEnabled ? "ON" : "OFF";
  settingSfxBtn.classList.toggle("on", settings.sfxEnabled);

  settingTouchBtn.textContent = settings.showTouchControls ? "SHOW" : "HIDE";
  settingTouchBtn.classList.toggle("on", settings.showTouchControls);
  mobileControlsEl.classList.toggle("hidden-controls", !settings.showTouchControls);

  soundFX.syncSettings();
}

function hideAllOverlays() {
  menuEl.classList.add("hidden");
  pausedEl.classList.add("hidden");
  gameOverEl.classList.add("hidden");
  settingsEl.classList.add("hidden");
}

function startGame(level = currentLevel) {
  if (crashTimeoutId) {
    clearTimeout(crashTimeoutId);
    crashTimeoutId = null;
  }
  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }

  soundFX.unlock();
  selectDifficulty(level);

  score = 0;
  distance = 0;
  runCoins = 0;
  speed = LEVELS[currentLevel].baseSpeed;
  roadOffset = 0;
  spawnTimer = 0;
  coinSpawnTimer = 0;
  screenShake = 0;
  nitro = 100;
  nitroActive = false;
  nitroCooldown = false;
  enemies = [];
  collectibles = [];
  particles = [];
  floatingTexts = [];
  player.x = 250;
  player.vx = 0;
  player.lean = 0;
  touchSteerDir = 0;
  Object.keys(keys).forEach((k) => { keys[k] = false; });

  initScenery();
  hideAllOverlays();
  pauseBtn.classList.remove("hidden");
  document.body.classList.add("gameplay-active");

  gameState = "playing";
  updateHUD();
  renderGame();
  soundFX.startMusic();
  startLoop();
}

function triggerCrash() {
  if (gameState !== "playing") return;
  gameState = "crashing";
  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }
  nitroActive = false;
  screenShake = 16;
  spawnParticles(player.x, player.y, "#ff5722", 24, [70, 260], [3, 7], [0.25, 0.55]);
  spawnParticles(player.x, player.y, "#ffd54f", 16, [50, 210], [2, 5], [0.2, 0.45]);
  soundFX.playCrash();
  soundFX.stopMusic();
  soundFX.updateEngine(0, false);

  const crashStep = () => {
    if (gameState !== "crashing") return;
    updateParticlesAndTexts(1 / 60);
    renderGame();
    if (particles.length > 0 && gameState === "crashing") {
      animationId = requestAnimationFrame(crashStep);
    }
  };
  animationId = requestAnimationFrame(crashStep);

  crashTimeoutId = setTimeout(() => {
    crashTimeoutId = null;
    endGame();
  }, 380);
}

function endGame() {
  gameState = "gameover";
  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }
  document.body.classList.remove("gameplay-active");
  pauseBtn.classList.add("hidden");

  const finalIntScore = Math.floor(score);
  const finalIntDist = Math.floor(distance);
  const prevBest = highScores[currentLevel].score;
  const isNewRecord = finalIntScore > prevBest && finalIntScore > 0;

  if (finalIntScore > highScores[currentLevel].score) {
    highScores[currentLevel].score = finalIntScore;
  }
  if (finalIntDist > highScores[currentLevel].distance) {
    highScores[currentLevel].distance = finalIntDist;
  }
  totalCoins += runCoins;
  saveHighScores();

  newRecordBadgeEl.classList.toggle("hidden", !isNewRecord);
  finalScoreEl.textContent = "Difficulty: " + LEVELS[currentLevel].label + " · Score: " + finalIntScore;
  overScoreEl.textContent = finalIntScore;
  overBestEl.textContent = highScores[currentLevel].score;
  overDistEl.textContent = finalIntDist + " m";
  overCoinsEl.textContent = runCoins;

  gameOverEl.classList.remove("hidden");
  refreshMenuStats();
}

function togglePause() {
  if (gameState === "playing") {
    gameState = "paused";
    if (animationId !== null) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
    soundFX.stopMusic();
    soundFX.updateEngine(0, false);
    pauseStatsEl.textContent = "Score: " + Math.floor(score) + " · Distance: " + Math.floor(distance) + " m";
    pausedEl.classList.remove("hidden");
  } else if (gameState === "paused") {
    pausedEl.classList.add("hidden");
    settingsEl.classList.add("hidden");
    gameState = "playing";
    soundFX.startMusic();
    startLoop();
  }
}

function showMenu() {
  if (crashTimeoutId) {
    clearTimeout(crashTimeoutId);
    crashTimeoutId = null;
  }
  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }
  gameState = "menu";
  document.body.classList.remove("gameplay-active");
  soundFX.stopMusic();
  soundFX.updateEngine(0, false);

  hideAllOverlays();
  pauseBtn.classList.add("hidden");
  menuEl.classList.remove("hidden");

  player.x = 250;
  player.vx = 0;
  player.lean = 0;
  nitro = 100;
  nitroActive = false;
  nitroCooldown = false;
  enemies = [];
  collectibles = [];
  particles = [];
  floatingTexts = [];
  initScenery();
  refreshMenuStats();
  updateHUD();
  renderGame();
}

function openSettings(fromState) {
  settingsReturnTo = fromState;
  menuEl.classList.add("hidden");
  pausedEl.classList.add("hidden");
  settingsEl.classList.remove("hidden");
}

function closeSettings() {
  settingsEl.classList.add("hidden");
  if (settingsReturnTo === "paused") {
    pausedEl.classList.remove("hidden");
  } else {
    menuEl.classList.remove("hidden");
  }
}

// ==========================================
// INPUT & EVENT LISTENERS
// ==========================================

document.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key)) {
    e.preventDefault();
  }
  keys[key] = true;

  if (key === "escape") {
    if (!settingsEl.classList.contains("hidden")) {
      closeSettings();
    } else if (gameState === "playing" || gameState === "paused") {
      togglePause();
    }
  }
});

document.addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
  Object.keys(keys).forEach((k) => { keys[k] = false; });
  touchSteerDir = 0;
  if (gameState === "playing") {
    togglePause();
  }
});

function bindHoldControl(id, keyName) {
  const btn = document.getElementById(id);
  if (!btn) return;
  const press = (e) => {
    e.preventDefault();
    soundFX.unlock();
    keys[keyName] = true;
    btn.classList.add("pressed");
  };
  const release = (e) => {
    if (e) e.preventDefault();
    keys[keyName] = false;
    btn.classList.remove("pressed");
  };
  btn.addEventListener("pointerdown", press);
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => {
    btn.addEventListener(ev, release);
  });
}

bindHoldControl("leftBtn", "arrowleft");
bindHoldControl("rightBtn", "arrowright");
bindHoldControl("accelBtn", "arrowup");
bindHoldControl("brakeBtn", "arrowdown");

const nitroBtn = document.getElementById("nitroBtn");
if (nitroBtn) {
  nitroBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    soundFX.unlock();
    nitroBtn.classList.add("pressed");
    activateNitro();
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => {
    nitroBtn.addEventListener(ev, () => nitroBtn.classList.remove("pressed"));
  });
}

// Direct canvas touch steering (left/right side touch)
canvas.addEventListener("pointerdown", (e) => {
  if (gameState !== "playing") return;
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const relX = e.clientX - rect.left;
  touchSteerDir = relX < rect.width / 2 ? -1 : 1;
});
canvas.addEventListener("pointermove", (e) => {
  if (gameState !== "playing" || touchSteerDir === 0) return;
  const rect = canvas.getBoundingClientRect();
  const relX = e.clientX - rect.left;
  touchSteerDir = relX < rect.width / 2 ? -1 : 1;
});
["pointerup", "pointercancel", "pointerleave"].forEach((ev) => {
  canvas.addEventListener(ev, () => {
    touchSteerDir = 0;
  });
});

// Menu & Modal Button Events
document.querySelectorAll(".diff-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    soundFX.unlock();
    soundFX.playClick();
    selectDifficulty(btn.dataset.level);
  });
});

document.getElementById("startRaceBtn").addEventListener("click", () => {
  soundFX.playClick();
  startGame(currentLevel);
});

pauseBtn.addEventListener("click", () => {
  soundFX.playClick();
  togglePause();
});

document.getElementById("resumeBtn").addEventListener("click", () => {
  soundFX.playClick();
  togglePause();
});

document.getElementById("pauseRestartBtn").addEventListener("click", () => {
  soundFX.playClick();
  startGame(currentLevel);
});

document.getElementById("pauseMenuBtn").addEventListener("click", () => {
  soundFX.playClick();
  showMenu();
});

document.getElementById("raceAgainBtn").addEventListener("click", () => {
  soundFX.playClick();
  startGame(currentLevel);
});

document.getElementById("overMenuBtn").addEventListener("click", () => {
  soundFX.playClick();
  showMenu();
});

function toggleMasterSound() {
  soundFX.unlock();
  settings.soundEnabled = !settings.soundEnabled;
  saveSettings();
  syncSoundUI();
  soundFX.playClick();
}

soundToggleBtn.addEventListener("click", toggleMasterSound);
menuSoundBtn.addEventListener("click", toggleMasterSound);
pauseSoundBtn.addEventListener("click", toggleMasterSound);

document.getElementById("settingsBtn").addEventListener("click", () => {
  soundFX.unlock();
  soundFX.playClick();
  if (gameState === "playing") {
    togglePause();
    openSettings("paused");
  } else if (gameState === "paused") {
    openSettings("paused");
  } else {
    openSettings("menu");
  }
});

document.getElementById("menuSettingsBtn").addEventListener("click", () => {
  soundFX.unlock();
  soundFX.playClick();
  openSettings("menu");
});

document.getElementById("pauseSettingsBtn").addEventListener("click", () => {
  soundFX.playClick();
  openSettings("paused");
});

document.getElementById("closeSettingsBtn").addEventListener("click", () => {
  soundFX.playClick();
  closeSettings();
});

settingMasterSoundBtn.addEventListener("click", () => {
  soundFX.unlock();
  settings.soundEnabled = !settings.soundEnabled;
  saveSettings();
  syncSoundUI();
  soundFX.playClick();
});

settingMusicBtn.addEventListener("click", () => {
  soundFX.unlock();
  settings.musicEnabled = !settings.musicEnabled;
  saveSettings();
  syncSoundUI();
  soundFX.playClick();
});

settingSfxBtn.addEventListener("click", () => {
  soundFX.unlock();
  settings.sfxEnabled = !settings.sfxEnabled;
  saveSettings();
  syncSoundUI();
  soundFX.playClick();
});

settingTouchBtn.addEventListener("click", () => {
  soundFX.unlock();
  settings.showTouchControls = !settings.showTouchControls;
  saveSettings();
  syncSoundUI();
  soundFX.playClick();
});

document.getElementById("resetRecordsBtn").addEventListener("click", () => {
  soundFX.playClick();
  highScores = {
    easy: { score: 0, distance: 0 },
    medium: { score: 0, distance: 0 },
    hard: { score: 0, distance: 0 }
  };
  totalCoins = 0;
  saveHighScores();
  refreshMenuStats();
  updateHUD();
});

// Boot
loadSavedData();
selectDifficulty(currentLevel);
syncSoundUI();
initScenery();
updateHUD();
renderGame();
