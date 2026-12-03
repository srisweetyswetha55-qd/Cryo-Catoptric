const canvas = document.getElementById("game-canvas");
const context = canvas.getContext("2d");
const { width, height } = canvas;
const gameHeader = document.querySelector(".game-header");
const musicVolumeControl = document.getElementById("music-volume");
const musicVolumeValue = document.getElementById("music-volume-value");
const effectsVolumeControl = document.getElementById("effects-volume");
const effectsVolumeValue = document.getElementById("effects-volume-value");
const audioStatus = document.getElementById("audio-status");
const mainMenu = document.getElementById("main-menu");
const gameHud = document.getElementById("game-hud");
const gameResult = document.getElementById("game-result");
const gameResultKicker = document.getElementById("game-result-kicker");
const gameResultTitle = document.getElementById("game-result-title");
const gameResultMessage = document.getElementById("game-result-message");
const gameResultStatus = document.getElementById("game-result-status");
const restartGameButton = document.getElementById("restart-game");
const resultMainMenuButton = document.getElementById("result-main-menu");
const pauseGameButton = document.getElementById("pause-game");
const hudPauseActions = document.getElementById("hud-pause-actions");
const resumeGameButton = document.getElementById("resume-game");
const pauseMainMenuButton = document.getElementById("pause-main-menu");
const hudLevel = document.getElementById("hud-level");
const hudEnergyCard = document.getElementById("hud-energy-card");
const hudEnergyBar = document.getElementById("hud-energy-bar");
const hudEnergyValue = document.getElementById("hud-energy-value");
const hudEnergyDetail = document.getElementById("hud-energy-detail");
const hudTemperature = document.getElementById("hud-temperature");
const hudObjective = document.getElementById("hud-objective");
const hudReceiverRows = [
  document.getElementById("hud-receiver-one"),
  document.getElementById("hud-receiver-two"),
];
const hudReceiverStatuses = [
  document.getElementById("hud-receiver-one-status"),
  document.getElementById("hud-receiver-two-status"),
];
const hudBarrierPhase = document.getElementById("hud-barrier-phase");
const hudBarrierDetail = document.getElementById("hud-barrier-detail");
const playButton = document.getElementById("play-button");
const instructionsButton = document.getElementById("instructions-button");
const creditsButton = document.getElementById("credits-button");
const instructionsDialog = document.getElementById("menu-instructions");
const creditsDialog = document.getElementById("menu-credits");
const closeInstructionsButton = document.getElementById("close-instructions");
const closeCreditsButton = document.getElementById("close-credits");
const tutorialDialog = document.getElementById("level-one-tutorial");
const tutorialTitle = document.getElementById("tutorial-title");
const tutorialProgress = document.getElementById("tutorial-progress");
const tutorialInstruction = document.getElementById("tutorial-instruction");
const tutorialBackButton = document.getElementById("tutorial-back");
const tutorialSkipButton = document.getElementById("tutorial-skip");
const tutorialNextButton = document.getElementById("tutorial-next");
const levelOneObjectivePanel = document.getElementById("level-one-objectives");
const levelOneProgress = document.getElementById("level-one-progress");
const levelOneCurrentObjective = document.getElementById("level-one-current-objective");
const levelOneReflectorObjective = document.getElementById("level-one-reflector-objective");
const levelOneReceiverObjective = document.getElementById("level-one-receiver-objective");
const levelOneCompletion = document.getElementById("level-one-completion");
const levelTwoObjectivePanel = document.getElementById("level-two-objectives");
const levelTwoProgress = document.getElementById("level-two-progress");
const levelTwoCurrentObjective = document.getElementById("level-two-current-objective");
const levelTwoSolarObjectives = [
  document.getElementById("level-two-solar-01-objective"),
  document.getElementById("level-two-solar-02-objective"),
];
const levelTwoSolarStatuses = [
  document.getElementById("level-two-solar-01-status"),
  document.getElementById("level-two-solar-02-status"),
];
const levelTwoEnergyMonitor = document.getElementById("level-two-energy-monitor");
const levelTwoHazardMonitor = document.getElementById("level-two-hazard-monitor");
const levelTwoBarrierMonitor = document.getElementById("level-two-barrier-monitor");
const levelTwoCompletion = document.getElementById("level-two-completion");
const levelCompletionPanel = document.getElementById("level-completion");
const levelCompletionMessage = document.getElementById("level-completion-message");
const continueLevelTwoButton = document.getElementById("continue-to-level-two");
const levelMenu = document.getElementById("level-menu");
const levelMenuStatus = document.getElementById("level-menu-status");
const startLevelOneButton = document.getElementById("start-level-one");
const startLevelTwoButton = document.getElementById("start-level-two");
const backToMainMenuButton = document.getElementById("back-to-main-menu");
const PROGRESS_STORAGE_KEY = "cryo-catoptric-unlocked-level";
const MAX_LEVEL = 2;
const BACKGROUND_MUSIC_NOTES = Object.freeze([
  293.66, 349.23, 440, 523.25, 440, 392, 349.23, 261.63,
]);
const BACKGROUND_MUSIC_PAD = Object.freeze([73.42, 110, 146.83, 174.61]);
let audioContext = null;
let musicGainNode = null;
let effectsGainNode = null;
let backgroundMusicTimer = null;
let backgroundMusicStep = 0;
let audioResumePromise = null;
let musicVolume = Number(musicVolumeControl.value);
let effectsVolume = Number(effectsVolumeControl.value);
let lastReflectorSoundTime = -Infinity;

function getAudioContext() {
  if (audioContext) {
    return audioContext;
  }

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    audioStatus.textContent = "Web Audio is not supported in this browser.";
    return null;
  }

  try {
    audioContext = new AudioContextConstructor();
    musicGainNode = audioContext.createGain();
    effectsGainNode = audioContext.createGain();
    musicGainNode.gain.value = musicVolume;
    effectsGainNode.gain.value = effectsVolume;
    musicGainNode.connect(audioContext.destination);
    effectsGainNode.connect(audioContext.destination);
  } catch (error) {
    audioContext = null;
    musicGainNode = null;
    effectsGainNode = null;
    audioStatus.textContent = "Audio could not be initialized.";
    console.error("Could not initialize game audio.", error);
    return null;
  }

  return audioContext;
}

function activateAudio() {
  const audio = getAudioContext();
  if (!audio) {
    return Promise.resolve(false);
  }
  if (audio.state === "running") {
    startBackgroundMusic();
    return Promise.resolve(true);
  }
  if (audioResumePromise) {
    return audioResumePromise;
  }

  audioResumePromise = audio.resume().then(
    () => {
      audioResumePromise = null;
      if (audio.state !== "running") {
        return false;
      }
      audioStatus.textContent = "Original ambient music and sound effects are active.";
      startBackgroundMusic();
      return true;
    },
    (error) => {
      audioResumePromise = null;
      audioStatus.textContent = "Audio could not be started. Check browser audio permissions.";
      console.error("Could not start game audio.", error);
      return false;
    }
  );
  return audioResumePromise;
}

function startBackgroundMusic() {
  if (!audioContext || !musicGainNode || backgroundMusicTimer !== null) {
    return;
  }

  audioStatus.textContent = "Original ambient music and sound effects are active.";
  const padFilter = audioContext.createBiquadFilter();
  padFilter.type = "lowpass";
  padFilter.frequency.value = 620;
  padFilter.connect(musicGainNode);
  for (const frequency of BACKGROUND_MUSIC_PAD) {
    const oscillator = audioContext.createOscillator();
    const voiceGain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    voiceGain.gain.value = 0.075;
    oscillator.connect(voiceGain);
    voiceGain.connect(padFilter);
    oscillator.start();
  }

  backgroundMusicStep = 0;
  playBackgroundMusicNote();
  backgroundMusicTimer = window.setInterval(playBackgroundMusicNote, 850);
}

function playBackgroundMusicNote() {
  if (!audioContext || audioContext.state !== "running" || musicVolume <= 0) {
    return;
  }
  const frequency = BACKGROUND_MUSIC_NOTES[backgroundMusicStep];
  backgroundMusicStep = (backgroundMusicStep + 1) % BACKGROUND_MUSIC_NOTES.length;
  scheduleTone(frequency, 0.78, "triangle", 0.16, musicGainNode);
}

function scheduleTone(frequency, duration, waveform, peak, destination, delay = 0, endFrequency = frequency) {
  if (!audioContext || audioContext.state !== "running" || !destination) {
    return;
  }

  const startTime = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  oscillator.type = waveform;
  oscillator.frequency.setValueAtTime(frequency, startTime);
  if (endFrequency !== frequency) {
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(30, endFrequency),
      startTime + duration * 0.8
    );
  }
  envelope.gain.setValueAtTime(0.0001, startTime);
  envelope.gain.exponentialRampToValueAtTime(peak, startTime + Math.min(0.02, duration / 3));
  envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  oscillator.connect(envelope);
  envelope.connect(destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.01);
  oscillator.onended = () => {
    oscillator.disconnect();
    envelope.disconnect();
  };
}

function playTone(frequency, duration, waveform = "sine", peak = 0.12, delay = 0, endFrequency = frequency) {
  if (effectsVolume > 0) {
    scheduleTone(frequency, duration, waveform, peak, effectsGainNode, delay, endFrequency);
  }
}

function playAudioEffect(effect) {
  void activateAudio().then((ready) => {
    if (ready) {
      effect();
    }
  });
}

function playButtonClickSound() {
  playTone(620, 0.065, "sine", 0.1);
}

function playReflectorMovementSound() {
  const now = performance.now();
  if (now - lastReflectorSoundTime < 170) {
    return;
  }
  lastReflectorSoundTime = now;
  playTone(230, 0.09, "triangle", 0.09, 0, 390);
}

function playReceiverActivationSound() {
  [523.25, 659.25, 783.99].forEach((frequency, index) => {
    playTone(frequency, 0.24, "sine", 0.14, index * 0.11);
  });
}

function playBarrierTransitionSound() {
  playTone(247, 0.16, "triangle", 0.13);
  playTone(370, 0.13, "sine", 0.08, 0.07);
}

function playVictorySound() {
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
    playTone(frequency, 0.34, "sine", 0.16, index * 0.14);
  });
}

function playGameOverSound() {
  [392, 311.13, 233.08, 174.61].forEach((frequency, index) => {
    playTone(frequency, 0.38, "triangle", 0.15, index * 0.17);
  });
}

function handleAudioButtonClick(event) {
  if (!(event.target instanceof Element)) {
    return;
  }
  const button = event.target.closest("button");
  if (button && !button.disabled) {
    playAudioEffect(playButtonClickSound);
  }
}

function updateAudioVolumes() {
  musicVolume = Number(musicVolumeControl.value);
  effectsVolume = Number(effectsVolumeControl.value);
  musicVolumeValue.value = `${Math.round(musicVolume * 100)}%`;
  effectsVolumeValue.value = `${Math.round(effectsVolume * 100)}%`;
  if (audioContext && musicGainNode) {
    musicGainNode.gain.setTargetAtTime(musicVolume, audioContext.currentTime, 0.025);
  }
  if (audioContext && effectsGainNode) {
    effectsGainNode.gain.setTargetAtTime(effectsVolume, audioContext.currentTime, 0.025);
  }
  void activateAudio();
}

const LEVEL_ONE_TUTORIAL_STEPS = Object.freeze([
  Object.freeze({
    title: "Move and select",
    instruction: "There is no walking character in this puzzle. Move the cursor over the vault to aim the selected reflector, and click near a reflector to select it.",
  }),
  Object.freeze({
    title: "Rotate the reflectors",
    instruction: "Use A/D to rotate Reflector 01 and the left/right arrow keys to rotate Reflector 02. Small adjustments make it easier to guide the beam.",
  }),
  Object.freeze({
    title: "Align the sunlight",
    instruction: "The sunlight starts with the aperture and shutter open. Aim the warm incoming ray at a reflector; the cyan ray shows where the reflected light travels.",
  }),
  Object.freeze({
    title: "Activate Solar 01",
    instruction: "Guide the beam from one reflector to the other, then onto Solar 01. Keep the cyan ray aligned until the receiver's charge ring fills and it activates.",
  }),
]);
let tutorialStepIndex = 0;
const REFLECTOR_LAYOUT = Object.freeze([
  Object.freeze({
    id: "reflector-01",
    label: "REFLECTOR 01",
    centerX: 280,
    vertexY: 322,
    rimY: 270,
    halfWidth: 78,
    hitOffset: -24,
    minAngle: -Math.PI / 4,
    maxAngle: Math.PI / 4,
  }),
  Object.freeze({
    id: "reflector-02",
    label: "REFLECTOR 02",
    centerX: 510,
    vertexY: 322,
    rimY: 270,
    halfWidth: 78,
    hitOffset: -24,
    minAngle: -7 * Math.PI / 18,
    maxAngle: 7 * Math.PI / 18,
  }),
]);
const REFLECTOR_ROTATION_KEYS = Object.freeze({
  a: Object.freeze({ reflectorIndex: 0, direction: "left" }),
  d: Object.freeze({ reflectorIndex: 0, direction: "right" }),
  arrowleft: Object.freeze({ reflectorIndex: 1, direction: "left" }),
  arrowright: Object.freeze({ reflectorIndex: 1, direction: "right" }),
});
const FROST_VALVE_LAYOUT = Object.freeze([
  Object.freeze({
    id: "frost-valve-01",
    label: "FROST VALVE 01",
    reflectorId: REFLECTOR_LAYOUT[0].id,
    centerX: 188,
    centerY: 390,
    radius: 21,
    minAngle: REFLECTOR_LAYOUT[0].minAngle,
    maxAngle: REFLECTOR_LAYOUT[0].maxAngle,
    controls: "Z/X",
  }),
  Object.freeze({
    id: "frost-valve-02",
    label: "FROST VALVE 02",
    reflectorId: REFLECTOR_LAYOUT[1].id,
    centerX: 612,
    centerY: 390,
    radius: 21,
    minAngle: REFLECTOR_LAYOUT[1].minAngle,
    maxAngle: REFLECTOR_LAYOUT[1].maxAngle,
    controls: "C/V",
  }),
]);
const FROST_VALVE_ROTATION_KEYS = Object.freeze({
  z: Object.freeze({ valveIndex: 0, direction: "left" }),
  x: Object.freeze({ valveIndex: 0, direction: "right" }),
  c: Object.freeze({ valveIndex: 1, direction: "left" }),
  v: Object.freeze({ valveIndex: 1, direction: "right" }),
});
const LIGHT_RAY_OFFSETS = Object.freeze([-6, 0, 6]);
const SUNLIGHT_SOURCES = Object.freeze([
  Object.freeze({
    id: "sunlight-01",
    x: width / 2,
    y: 110,
    targetReflectorId: REFLECTOR_LAYOUT[0].id,
    haloScale: 1,
  }),
  Object.freeze({
    id: "sunlight-02",
    x: 290,
    y: 70,
    targetReflectorId: REFLECTOR_LAYOUT[1].id,
    targetSurfaceOffset: -65,
    haloScale: 0.5,
  }),
]);
const LEVEL_ONE_SOURCES = Object.freeze([SUNLIGHT_SOURCES[0]]);
const APERTURE_GEOMETRY = Object.freeze({
  centerX: width / 2,
  y: 190,
  minWidth: 24,
  maxWidth: 120,
  defaultWidth: 80,
  adjustmentStep: 8,
  minAngle: -Math.PI / 4,
  maxAngle: Math.PI / 4,
  rotationSpeed: Math.PI * 0.6,
  frameHeight: 42,
});
const APERTURE_ROTATION_KEYS = Object.freeze({
  q: "left",
  e: "right",
});
const SHUTTER_GEOMETRY = Object.freeze({
  centerX: width / 2,
  y: 238,
  frameWidth: 240,
  frameHeight: 34,
  maxOpening: 210,
  defaultOpening: 0,
  adjustmentStep: 35,
  smoothing: 12,
});
const SHUTTER_ADJUSTMENT_KEYS = Object.freeze({
  "[": -1,
  "]": 1,
});
const ICE_OBSTACLES = Object.freeze([
  Object.freeze({
    id: "ice-obstacle-01",
    x: 370,
    y: 311,
    radius: 12,
    warningRadius: 30,
    vertices: Object.freeze([
      [-6, 8], [-11, 2], [-7, -5], [-2, -12],
      [4, -8], [11, -3], [8, 5], [2, 11],
    ]),
  }),
  Object.freeze({
    id: "ice-obstacle-02",
    x: 450,
    y: 274,
    radius: 12,
    warningRadius: 34,
    vertices: Object.freeze([
      [-7, 9], [-11, 2], [-8, -5], [-2, -12],
      [5, -8], [11, -2], [8, 6], [2, 11],
    ]),
  }),
]);
const FROST_FRACTURE_LAYOUT = Object.freeze([
  Object.freeze({
    id: "frost-fracture-01",
    x: 326,
    y: 296,
    radius: 10,
    warningRadius: 30,
    travelX: 22,
    travelY: 12,
    speed: 0.72,
    phase: 0.4,
    vertices: Object.freeze([
      [-9, 4], [-5, -3], [-6, -8], [-1, -6], [3, -9],
      [3, -3], [9, 1], [3, 4], [1, 9], [-3, 5],
    ]),
  }),
  Object.freeze({
    id: "frost-fracture-02",
    x: 490,
    y: 305,
    radius: 11,
    warningRadius: 32,
    travelX: 18,
    travelY: 10,
    speed: 0.58,
    phase: 2.1,
    vertices: Object.freeze([
      [-10, 2], [-5, -4], [-4, -10], [1, -5], [8, -8],
      [5, -1], [10, 4], [3, 5], [-1, 10], [-4, 4],
    ]),
  }),
]);
const frostFractures = FROST_FRACTURE_LAYOUT.map((layout) => ({
  ...layout,
  baseX: layout.x,
  baseY: layout.y,
}));
const ICE_HAZARDS = Object.freeze([...ICE_OBSTACLES, ...frostFractures]);
const LEVEL_ONE_HAZARDS = Object.freeze([ICE_OBSTACLES[0]]);
const EMPTY_LAYOUT = Object.freeze([]);
const COLOUR_BARRIER_LAYOUT = Object.freeze([
  Object.freeze({
    id: "barrier-red",
    label: "RED BARRIER",
    color: "#ff5b73",
    pattern: "pulse",
    centerX: 300,
    y: 260,
    width: 52,
    active: true,
  }),
  Object.freeze({
    id: "barrier-amber",
    label: "AMBER BARRIER",
    color: "#ffc15b",
    pattern: "chevron",
    centerX: 400,
    y: 270,
    width: 52,
    active: false,
  }),
  Object.freeze({
    id: "barrier-cyan",
    label: "CYAN BARRIER",
    color: "#5cecff",
    pattern: "grid",
    centerX: 560,
    y: 258,
    width: 52,
    active: false,
  }),
]);
const COLOUR_BARRIER_PHASE_DURATION = 4;
const COLOUR_BARRIER_TRANSITION_SMOOTHING = 12;
const colourBarriers = COLOUR_BARRIER_LAYOUT.map((layout) => ({
  ...layout,
  activation: layout.active ? 1 : 0,
  targetActive: layout.active,
}));
let activeBarrierPhaseIndex = 0;
let barrierPhaseElapsed = 0;

function polygon(points, fill, stroke) {
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) {
    context.lineTo(points[i][0], points[i][1]);
  }
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  if (stroke) {
    context.strokeStyle = stroke;
    context.stroke();
  }
}

function line(points, color, lineWidth) {
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) {
    context.lineTo(points[i][0], points[i][1]);
  }
  context.strokeStyle = color;
  context.lineWidth = lineWidth;
  context.stroke();
}

function drawCrystal(x, baseY, size, direction) {
  const points = [
    [x, baseY],
    [x + direction * size * 0.14, baseY - size * 0.55],
    [x + direction * size * 0.08, baseY - size],
    [x + direction * size * 0.43, baseY - size * 0.69],
    [x + direction * size * 0.62, baseY - size * 0.91],
    [x + direction * size * 0.72, baseY - size * 0.38],
    [x + direction * size, baseY],
  ];
  polygon(points, "rgba(91, 220, 246, 0.28)", "rgba(150, 239, 255, 0.72)");
  line(
    [
      [x + direction * size * 0.14, baseY - size * 0.55],
      [x + direction * size * 0.43, baseY - size * 0.69],
      [x + direction * size * 0.62, baseY - size * 0.91],
    ],
    "rgba(196, 251, 255, 0.58)",
    1
  );
  line(
    [
      [x + direction * size * 0.43, baseY - size * 0.69],
      [x + direction * size * 0.72, baseY - size * 0.38],
    ],
    "rgba(196, 251, 255, 0.38)",
    1
  );
}

function drawReflectorShadow(targetContext, reflector) {
  const shadow = targetContext.createRadialGradient(
    reflector.centerX,
    reflector.vertexY + 87,
    4,
    reflector.centerX,
    reflector.vertexY + 87,
    82
  );
  shadow.addColorStop(0, "rgba(1, 8, 14, 0.42)");
  shadow.addColorStop(0.52, "rgba(2, 12, 19, 0.2)");
  shadow.addColorStop(1, "rgba(2, 12, 19, 0)");
  targetContext.fillStyle = shadow;
  targetContext.beginPath();
  targetContext.ellipse(reflector.centerX, reflector.vertexY + 87, 82, 16, 0, 0, Math.PI * 2);
  targetContext.fill();
}

function drawWallPanel(x, y, panelWidth, panelHeight, flip) {
  const gradient = context.createLinearGradient(x, y, x + panelWidth, y + panelHeight);
  gradient.addColorStop(0, "#102e40");
  gradient.addColorStop(0.5, "#0b2030");
  gradient.addColorStop(1, "#071722");
  polygon(
    [
      [x, y],
      [x + panelWidth, y + panelHeight * 0.08],
      [x + panelWidth, y + panelHeight],
      [x, y + panelHeight * 0.86],
    ],
    gradient,
    "rgba(100, 207, 232, 0.22)"
  );

  const seamX = x + panelWidth * 0.72;
  line(
    [
      [seamX, y + panelHeight * 0.06],
      [seamX, y + panelHeight * 0.91],
    ],
    "rgba(102, 207, 233, 0.2)",
    1
  );
  const lightX = x + panelWidth * (flip ? 0.22 : 0.82);
  context.fillStyle = "#56d9f4";
  context.shadowColor = "#21bde6";
  context.shadowBlur = 10;
  context.fillRect(lightX, y + panelHeight * 0.23, 3, 42);
  context.shadowBlur = 0;

  line(
    [
      [x + panelWidth * 0.16, y + panelHeight * 0.74],
      [x + panelWidth * 0.48, y + panelHeight * 0.78],
    ],
    "rgba(94, 213, 237, 0.22)",
    2
  );
}

function drawCryoPod(x, y, scale) {
  const podWidth = 62 * scale;
  const podHeight = 142 * scale;
  const gradient = context.createLinearGradient(x, y, x + podWidth, y);
  gradient.addColorStop(0, "rgba(18, 54, 72, 0.92)");
  gradient.addColorStop(0.48, "rgba(50, 153, 183, 0.3)");
  gradient.addColorStop(1, "rgba(12, 38, 55, 0.96)");

  context.save();
  context.shadowColor = "rgba(41, 204, 239, 0.42)";
  context.shadowBlur = 18 * scale;
  context.beginPath();
  context.roundRect(x, y, podWidth, podHeight, podWidth / 2);
  context.fillStyle = gradient;
  context.fill();
  context.strokeStyle = "rgba(126, 234, 250, 0.78)";
  context.lineWidth = 2 * scale;
  context.stroke();
  context.restore();

  context.beginPath();
  context.roundRect(
    x + 7 * scale,
    y + 13 * scale,
    podWidth - 14 * scale,
    podHeight - 33 * scale,
    podWidth / 2
  );
  context.fillStyle = "rgba(4, 17, 28, 0.5)";
  context.fill();
  context.strokeStyle = "rgba(75, 190, 219, 0.4)";
  context.lineWidth = scale;
  context.stroke();

  const core = context.createRadialGradient(
    x + podWidth / 2,
    y + podHeight * 0.55,
    2,
    x + podWidth / 2,
    y + podHeight * 0.55,
    24 * scale
  );
  core.addColorStop(0, "rgba(133, 243, 255, 0.82)");
  core.addColorStop(1, "rgba(34, 157, 202, 0)");
  context.fillStyle = core;
  context.fillRect(x + 5 * scale, y + 35 * scale, podWidth - 10 * scale, podHeight - 54 * scale);

  context.fillStyle = "#80f2ff";
  context.shadowColor = "#24c9ec";
  context.shadowBlur = 9;
  context.fillRect(x + podWidth * 0.34, y + podHeight - 12 * scale, podWidth * 0.32, 3 * scale);
  context.shadowBlur = 0;
}

function drawConsole(x, y, scale) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  polygon(
    [[0, 0], [52, 0], [62, 36], [-8, 36]],
    "#102b3b",
    "rgba(97, 219, 242, 0.62)"
  );
  polygon(
    [[-8, 36], [62, 36], [54, 47], [0, 47]],
    "#091a26",
    "rgba(61, 157, 187, 0.4)"
  );
  line([[8, 10], [44, 10], [48, 25], [5, 25], [8, 10]], "rgba(73, 211, 239, 0.58)", 1);
  context.fillStyle = "#58e5f7";
  context.shadowColor = "#20c6e8";
  context.shadowBlur = 8;
  context.fillRect(12, 15, 5, 3);
  context.fillRect(21, 15, 17, 2);
  context.shadowBlur = 0;
  context.restore();
}

function drawSunlightMount() {
  line([[368, 106], [344, 106], [334, 115]], "rgba(113, 207, 226, 0.55)", 2);
  line([[432, 106], [456, 106], [466, 115]], "rgba(113, 207, 226, 0.55)", 2);
  polygon(
    [[381, 91], [419, 91], [434, 103], [434, 117], [419, 129], [381, 129], [366, 117], [366, 103]],
    "#102b3a",
    "rgba(119, 222, 239, 0.72)"
  );
  context.beginPath();
  context.ellipse(400, 110, 26, 12, 0, 0, Math.PI * 2);
  context.strokeStyle = "rgba(103, 207, 229, 0.66)";
  context.lineWidth = 1.5;
  context.stroke();
  line([[378, 128], [422, 128]], "rgba(115, 214, 233, 0.58)", 1);
}

function drawReflectorStand(targetContext, geometry) {
  const reflectorContext = targetContext;
  const { centerX, vertexY } = geometry;
  const standBaseY = vertexY + 85;

  reflectorContext.save();
  reflectorContext.lineCap = "round";
  reflectorContext.lineJoin = "round";

  reflectorContext.beginPath();
  reflectorContext.moveTo(centerX, vertexY + 2);
  reflectorContext.lineTo(centerX, standBaseY - 17);
  reflectorContext.lineTo(centerX - 40, standBaseY - 8);
  reflectorContext.moveTo(centerX, vertexY + 10);
  reflectorContext.lineTo(centerX - 45, standBaseY - 15);
  reflectorContext.moveTo(centerX, vertexY + 10);
  reflectorContext.lineTo(centerX + 45, standBaseY - 15);
  reflectorContext.strokeStyle = "#39758a";
  reflectorContext.lineWidth = 10;
  reflectorContext.stroke();
  reflectorContext.strokeStyle = "rgba(106, 231, 247, 0.65)";
  reflectorContext.lineWidth = 2;
  reflectorContext.stroke();

  reflectorContext.beginPath();
  reflectorContext.moveTo(centerX - 55, standBaseY - 15);
  reflectorContext.lineTo(centerX + 55, standBaseY - 15);
  reflectorContext.lineTo(centerX + 68, standBaseY);
  reflectorContext.lineTo(centerX - 68, standBaseY);
  reflectorContext.closePath();
  reflectorContext.fillStyle = "#102b3a";
  reflectorContext.fill();
  reflectorContext.strokeStyle = "rgba(101, 218, 237, 0.72)";
  reflectorContext.lineWidth = 2;
  reflectorContext.stroke();
  reflectorContext.restore();
}

function drawParabolicReflector(targetContext, reflector) {
  const reflectorContext = targetContext;
  const { centerX, rimY, vertexY, halfWidth } = reflector;

  reflectorContext.save();
  reflectorContext.translate(centerX, vertexY);
  reflectorContext.rotate(reflector.angle);
  reflectorContext.translate(-centerX, -vertexY);
  reflectorContext.lineCap = "round";
  reflectorContext.lineJoin = "round";

  reflectorContext.beginPath();
  reflectorContext.moveTo(centerX - halfWidth, rimY);
  reflectorContext.quadraticCurveTo(centerX, vertexY * 2 - rimY, centerX + halfWidth, rimY);
  reflectorContext.lineTo(centerX - halfWidth, rimY);
  reflectorContext.closePath();
  const metal = reflectorContext.createLinearGradient(centerX - halfWidth, rimY, centerX + halfWidth, vertexY);
  metal.addColorStop(0, "#83dce9");
  metal.addColorStop(0.18, "#315d70");
  metal.addColorStop(0.48, "#a9e3e7");
  metal.addColorStop(0.72, "#31596c");
  metal.addColorStop(1, "#8bdde8");
  reflectorContext.fillStyle = metal;
  reflectorContext.fill();

  reflectorContext.save();
  reflectorContext.beginPath();
  reflectorContext.moveTo(centerX - halfWidth, rimY);
  reflectorContext.quadraticCurveTo(centerX, vertexY * 2 - rimY, centerX + halfWidth, rimY);
  reflectorContext.lineTo(centerX - halfWidth, rimY);
  reflectorContext.closePath();
  reflectorContext.clip();
  const sheen = reflectorContext.createLinearGradient(0, rimY, 0, vertexY);
  sheen.addColorStop(0, "rgba(207, 250, 255, 0.5)");
  sheen.addColorStop(0.42, "rgba(113, 207, 224, 0.08)");
  sheen.addColorStop(1, "rgba(5, 28, 43, 0.55)");
  reflectorContext.fillStyle = sheen;
  reflectorContext.fillRect(centerX - halfWidth, rimY, halfWidth * 2, vertexY - rimY);
  const glintPhase = reflector.id === "reflector-02" ? Math.PI : 0;
  const glintX = centerX + Math.sin(animationTime * 0.78 + glintPhase) * halfWidth * 0.72;
  const glintPulse = 0.5 + Math.sin(animationTime * 1.9 + glintPhase) * 0.5;
  const glint = reflectorContext.createLinearGradient(glintX - 24, 0, glintX + 24, 0);
  glint.addColorStop(0, "rgba(224, 253, 255, 0)");
  glint.addColorStop(0.5, `rgba(224, 253, 255, ${0.08 + glintPulse * 0.18})`);
  glint.addColorStop(1, "rgba(224, 253, 255, 0)");
  reflectorContext.fillStyle = glint;
  reflectorContext.fillRect(centerX - halfWidth, rimY, halfWidth * 2, vertexY - rimY);
  reflectorContext.restore();

  for (let rib = -2; rib <= 2; rib += 1) {
    const offset = rib * 48;
    const ribY = vertexY - (offset / halfWidth) ** 2 * (vertexY - rimY);
    reflectorContext.beginPath();
    reflectorContext.moveTo(centerX + offset, ribY);
    reflectorContext.lineTo(centerX, vertexY);
    reflectorContext.strokeStyle = "rgba(215, 250, 255, 0.28)";
    reflectorContext.lineWidth = 1;
    reflectorContext.stroke();
  }

  reflectorContext.save();
  reflectorContext.shadowColor = "#34d8f3";
  reflectorContext.shadowBlur = 16;
  reflectorContext.beginPath();
  reflectorContext.moveTo(centerX - halfWidth, rimY);
  reflectorContext.quadraticCurveTo(centerX, vertexY * 2 - rimY, centerX + halfWidth, rimY);
  reflectorContext.strokeStyle = "#6be9fa";
  reflectorContext.lineWidth = 4;
  reflectorContext.stroke();
  reflectorContext.restore();

  reflectorContext.beginPath();
  reflectorContext.moveTo(centerX - halfWidth, rimY);
  reflectorContext.lineTo(centerX + halfWidth, rimY);
  reflectorContext.strokeStyle = "rgba(190, 248, 255, 0.9)";
  reflectorContext.lineWidth = 2;
  reflectorContext.stroke();

  reflectorContext.restore();
}

function drawRotationHub(targetContext, reflector) {
  const { centerX, vertexY } = reflector;
  if (reflectors[selectedReflectorIndex] === reflector) {
    targetContext.save();
    targetContext.beginPath();
    targetContext.arc(centerX, vertexY, 18, 0, Math.PI * 2);
    targetContext.setLineDash([2, 4]);
    targetContext.strokeStyle = `rgba(148, 246, 255, ${0.42 + Math.sin(animationTime * 2) * 0.12})`;
    targetContext.lineWidth = 1.5;
    targetContext.stroke();
    targetContext.restore();
  }
  targetContext.beginPath();
  targetContext.arc(centerX, vertexY, 13, 0, Math.PI * 2);
  targetContext.fillStyle = "#102e40";
  targetContext.fill();
  targetContext.strokeStyle = "#83f1ff";
  targetContext.lineWidth = 2;
  targetContext.stroke();
  targetContext.beginPath();
  targetContext.arc(centerX, vertexY, 5, 0, Math.PI * 2);
  targetContext.fillStyle = "#e3fcff";
  targetContext.shadowColor = "#39dff6";
  targetContext.shadowBlur = 12;
  targetContext.fill();
  targetContext.shadowBlur = 0;
}

function drawEnvironment() {
const backdrop = context.createLinearGradient(0, 0, 0, height);
backdrop.addColorStop(0, "#0c2232");
backdrop.addColorStop(0.56, "#102c3c");
backdrop.addColorStop(1, "#07131d");
context.fillStyle = backdrop;
context.fillRect(0, 0, width, height);

const coldLight = context.createRadialGradient(width / 2, 235, 8, width / 2, 235, 390);
coldLight.addColorStop(0, "rgba(33, 161, 197, 0.23)");
coldLight.addColorStop(1, "rgba(14, 53, 78, 0)");
context.fillStyle = coldLight;
context.fillRect(0, 0, width, height);

polygon(
  [[0, 0], [width, 0], [705, 70], [95, 70]],
  "rgba(17, 48, 66, 0.86)",
  "rgba(96, 188, 216, 0.25)"
);
for (let beam = 0; beam < 5; beam += 1) {
  const x = 100 + beam * 150;
  line([[x, 0], [400 + (x - 400) * 0.67, 70]], "rgba(104, 199, 224, 0.18)", 2);
}
line([[70, 67], [730, 67]], "rgba(99, 222, 243, 0.56)", 2);

drawWallPanel(0, 68, 160, 292, false);
drawWallPanel(width - 160, 68, 160, 292, true);

polygon(
  [[160, 70], [640, 70], [705, 324], [95, 324]],
  "rgba(12, 37, 52, 0.65)",
  "rgba(94, 191, 217, 0.28)"
);

for (let panelX = 184; panelX < 640; panelX += 76) {
  line([[panelX, 83], [panelX + (panelX - 400) * 0.12, 311]], "rgba(107, 197, 219, 0.12)", 1);
}
polygon(
  [[174, 122], [207, 99], [224, 142], [197, 164]],
  "rgba(126, 223, 240, 0.035)",
  "rgba(161, 237, 248, 0.11)"
);
polygon(
  [[626, 122], [593, 99], [576, 142], [603, 164]],
  "rgba(126, 223, 240, 0.035)",
  "rgba(161, 237, 248, 0.11)"
);
line([[188, 143], [201, 158], [196, 176], [215, 191], [210, 211]], "rgba(180, 239, 248, 0.2)", 1);
line([[201, 158], [219, 151], [228, 137]], "rgba(180, 239, 248, 0.14)", 1);
line([[612, 143], [599, 158], [604, 176], [585, 191], [590, 211]], "rgba(180, 239, 248, 0.2)", 1);
line([[599, 158], [581, 151], [572, 137]], "rgba(180, 239, 248, 0.14)", 1);
line([[160, 111], [640, 111]], "rgba(72, 177, 205, 0.22)", 1);
drawSunlightMount();
line([[126, 300], [674, 300]], "rgba(64, 194, 222, 0.32)", 2);

const hatch = context.createLinearGradient(0, 132, 0, 296);
hatch.addColorStop(0, "#16405a");
hatch.addColorStop(0.45, "#0d293c");
hatch.addColorStop(1, "#081c2b");
polygon(
  [[337, 144], [463, 144], [476, 297], [324, 297]],
  "#0a1c2a",
  "rgba(91, 217, 243, 0.68)"
);
polygon(
  [[347, 153], [453, 153], [463, 287], [337, 287]],
  hatch,
  "rgba(121, 227, 247, 0.4)"
);
line([[400, 156], [400, 284]], "rgba(123, 231, 248, 0.35)", 1);
for (let lightY = 171; lightY < 277; lightY += 24) {
  context.fillStyle = "rgba(93, 231, 248, 0.68)";
  context.shadowColor = "#26cbed";
  context.shadowBlur = 8;
  context.fillRect(332, lightY, 4, 8);
  context.fillRect(464, lightY, 4, 8);
}
context.shadowBlur = 0;
line([[357, 196], [443, 196]], "rgba(151, 240, 252, 0.3)", 1);
line([[357, 242], [443, 242]], "rgba(151, 240, 252, 0.3)", 1);

drawCryoPod(106, 175, 0.9);
drawCryoPod(632, 175, 0.9);
const floor = context.createLinearGradient(0, 324, 0, height);
floor.addColorStop(0, "rgba(20, 72, 92, 0.86)");
floor.addColorStop(0.35, "rgba(11, 42, 59, 0.96)");
floor.addColorStop(1, "#08141f");
polygon([[95, 324], [705, 324], [width, height], [0, height]], floor);

for (let row = 1; row <= 5; row += 1) {
  const y = 324 + row * row * 5.2;
  line([[0, y], [width, y]], `rgba(100, 206, 229, ${0.25 - row * 0.028})`, 1);
}
for (let column = -4; column <= 4; column += 1) {
  line(
    [[400 + column * 20, 324], [400 + column * 112, height]],
    "rgba(93, 189, 216, 0.17)",
    1
  );
}

polygon(
  [[18, 414], [66, 395], [101, 431], [72, 455]],
  "rgba(103, 213, 235, 0.035)",
  "rgba(157, 231, 245, 0.1)"
);
polygon(
  [[782, 414], [734, 395], [699, 431], [728, 455]],
  "rgba(103, 213, 235, 0.035)",
  "rgba(157, 231, 245, 0.1)"
);
line([[24, 437], [43, 428], [55, 439], [69, 432], [84, 447]], "rgba(183, 238, 247, 0.2)", 1);
line([[43, 428], [40, 416], [51, 407]], "rgba(183, 238, 247, 0.13)", 1);
line([[776, 437], [757, 428], [745, 439], [731, 432], [716, 447]], "rgba(183, 238, 247, 0.2)", 1);
line([[757, 428], [760, 416], [749, 407]], "rgba(183, 238, 247, 0.13)", 1);

polygon([[95, 324], [160, 324], [0, height], [0, height]], "rgba(64, 201, 230, 0.12)");
polygon([[640, 324], [705, 324], [width, height], [width, height]], "rgba(64, 201, 230, 0.12)");
line([[95, 324], [0, height]], "rgba(131, 238, 250, 0.65)", 2);
line([[705, 324], [width, height]], "rgba(131, 238, 250, 0.65)", 2);

const playAreaGlow = context.createRadialGradient(400, 357, 8, 400, 357, 235);
playAreaGlow.addColorStop(0, "rgba(56, 205, 231, 0.16)");
playAreaGlow.addColorStop(1, "rgba(56, 205, 231, 0)");
context.fillStyle = playAreaGlow;
context.fillRect(160, 320, 480, 180);

drawConsole(45, 296, 1);
drawConsole(693, 296, 1);
for (let crystal = 0; crystal < 4; crystal += 1) {
  drawCrystal(16 + crystal * 18, 363, 42 + (crystal % 2) * 18, 1);
  drawCrystal(784 - crystal * 18, 363, 42 + (crystal % 2) * 18, -1);
}
drawCrystal(132, 365, 32, 1);
drawCrystal(668, 365, 32, -1);

context.strokeStyle = "rgba(108, 232, 246, 0.36)";
context.lineWidth = 1;
context.beginPath();
context.ellipse(400, 366, 44, 9, 0, 0, Math.PI * 2);
context.stroke();
}

const environmentLayer = document.createElement("canvas");
environmentLayer.width = width;
environmentLayer.height = height;
const environmentContext = environmentLayer.getContext("2d");
drawEnvironment();
environmentContext.drawImage(canvas, 0, 0);

function drawLevelTwoEnvironment(targetContext) {
  const drawTrace = (points, color, lineWidth) => {
    targetContext.beginPath();
    targetContext.moveTo(points[0][0], points[0][1]);
    for (let point = 1; point < points.length; point += 1) {
      targetContext.lineTo(points[point][0], points[point][1]);
    }
    targetContext.strokeStyle = color;
    targetContext.lineWidth = lineWidth;
    targetContext.stroke();
  };

  targetContext.save();
  const edgeShade = targetContext.createRadialGradient(400, 250, 150, 400, 250, 520);
  edgeShade.addColorStop(0, "rgba(8, 24, 39, 0)");
  edgeShade.addColorStop(1, "rgba(4, 14, 26, 0.42)");
  targetContext.fillStyle = edgeShade;
  targetContext.fillRect(0, 0, width, height);

  const bulkhead = targetContext.createLinearGradient(0, 68, 0, 324);
  bulkhead.addColorStop(0, "rgba(39, 83, 101, 0.24)");
  bulkhead.addColorStop(0.52, "rgba(15, 47, 64, 0.12)");
  bulkhead.addColorStop(1, "rgba(5, 23, 36, 0.02)");
  targetContext.fillStyle = bulkhead;
  targetContext.beginPath();
  targetContext.moveTo(160, 76);
  targetContext.lineTo(216, 92);
  targetContext.lineTo(229, 318);
  targetContext.lineTo(95, 324);
  targetContext.closePath();
  targetContext.fill();
  targetContext.beginPath();
  targetContext.moveTo(640, 76);
  targetContext.lineTo(584, 92);
  targetContext.lineTo(571, 318);
  targetContext.lineTo(705, 324);
  targetContext.closePath();
  targetContext.fill();

  for (const side of [0, 1]) {
    const columnX = side === 0 ? 20 : 734;
    const columnGradient = targetContext.createLinearGradient(
      columnX,
      140,
      columnX + 46,
      274
    );
    columnGradient.addColorStop(0, "rgba(17, 44, 60, 0.88)");
    columnGradient.addColorStop(0.5, "rgba(47, 117, 137, 0.55)");
    columnGradient.addColorStop(1, "rgba(8, 28, 41, 0.92)");
    targetContext.beginPath();
    targetContext.roundRect(columnX, 140, 46, 134, 12);
    targetContext.fillStyle = columnGradient;
    targetContext.fill();
    targetContext.strokeStyle = "rgba(119, 224, 240, 0.48)";
    targetContext.lineWidth = 1.5;
    targetContext.stroke();

    targetContext.beginPath();
    targetContext.roundRect(columnX + 8, 152, 30, 106, 9);
    targetContext.fillStyle = "rgba(5, 19, 30, 0.56)";
    targetContext.fill();
    targetContext.strokeStyle = "rgba(92, 192, 214, 0.28)";
    targetContext.lineWidth = 1;
    targetContext.stroke();

    for (let band = 0; band < 4; band += 1) {
      const bandY = 162 + band * 27;
      targetContext.fillStyle = band === 2
        ? "rgba(103, 235, 248, 0.7)"
        : "rgba(80, 170, 192, 0.42)";
      targetContext.shadowColor = "#45d9f2";
      targetContext.shadowBlur = band === 2 ? 9 : 3;
      targetContext.fillRect(columnX + 13, bandY, 20, 2);
    }
    targetContext.shadowBlur = 0;
  }

  targetContext.beginPath();
  targetContext.roundRect(18, 78, 162, 28, 4);
  targetContext.fillStyle = "rgba(3, 15, 25, 0.78)";
  targetContext.fill();
  targetContext.strokeStyle = "rgba(94, 215, 235, 0.48)";
  targetContext.lineWidth = 1;
  targetContext.stroke();
  targetContext.font = "600 8px Segoe UI, Arial, sans-serif";
  targetContext.textAlign = "left";
  targetContext.textBaseline = "middle";
  targetContext.fillStyle = "#9cecf5";
  targetContext.fillText("SECTOR 02  //  DEEP VAULT", 28, 92);

  for (let rail = 0; rail < 5; rail += 1) {
    const startX = 210 + rail * 78;
    drawTrace(
      [[startX, 438], [400 + (startX - 400) * 1.32, 492]],
      rail === 2 ? "rgba(112, 228, 242, 0.28)" : "rgba(91, 174, 197, 0.18)",
      rail === 2 ? 2 : 1
    );
  }
  drawTrace([[122, 329], [182, 365], [182, 424]], "rgba(91, 203, 224, 0.22)", 2);
  drawTrace([[678, 329], [618, 365], [618, 424]], "rgba(91, 203, 224, 0.22)", 2);
  targetContext.restore();
}

const levelTwoEnvironmentLayer = document.createElement("canvas");
levelTwoEnvironmentLayer.width = width;
levelTwoEnvironmentLayer.height = height;
drawLevelTwoEnvironment(levelTwoEnvironmentLayer.getContext("2d"));

const reflectorStandLayer = document.createElement("canvas");
reflectorStandLayer.width = width;
reflectorStandLayer.height = height;
const reflectorStandContext = reflectorStandLayer.getContext("2d");
for (const reflector of REFLECTOR_LAYOUT) {
  drawReflectorShadow(reflectorStandContext, reflector);
  drawReflectorStand(reflectorStandContext, reflector);
}

const GAME_STATES = Object.freeze({
  MENU: "menu",
  PLAYING: "playing",
  PAUSED: "paused",
  VICTORY: "victory",
  GAME_OVER: "game_over",
  LEVEL_TRANSITION: "level_transition",
});

const REFLECTOR_ROTATION_SPEED = Math.PI * 0.75;
const REFLECTOR_SMOOTHING = 14;
const FROST_VALVE_ROTATION_SPEED = Math.PI * 0.6;
const RECEIVER_CHARGE_DURATION = 0.6;
const RECEIVER_CHARGE_DECAY = 0.25;
const RECEIVER_INCIDENCE_LIMIT = -Math.cos(Math.PI / 4);
const ENERGY_CAPACITY = 100;
const ENERGY_DRAIN_RATE = 1;
const LEVEL_TWO_RAY_ENERGY_DRAIN_RATE = 0.14;
const LOW_ENERGY_THRESHOLD = 25;

const ALLOWED_TRANSITIONS = Object.freeze({
  [GAME_STATES.MENU]: [GAME_STATES.PLAYING],
  [GAME_STATES.PLAYING]: [
    GAME_STATES.PAUSED,
    GAME_STATES.VICTORY,
    GAME_STATES.GAME_OVER,
    GAME_STATES.LEVEL_TRANSITION,
  ],
  [GAME_STATES.PAUSED]: [GAME_STATES.PLAYING, GAME_STATES.GAME_OVER, GAME_STATES.MENU],
  [GAME_STATES.VICTORY]: [GAME_STATES.PLAYING, GAME_STATES.MENU],
  [GAME_STATES.GAME_OVER]: [GAME_STATES.PLAYING, GAME_STATES.MENU],
  [GAME_STATES.LEVEL_TRANSITION]: [GAME_STATES.PLAYING, GAME_STATES.VICTORY, GAME_STATES.MENU],
});

const STATE_MESSAGES = Object.freeze({
  [GAME_STATES.MENU]: "Main menu. Press Enter or Space to choose a level.",
  [GAME_STATES.PLAYING]: "Z/X rotate frost valve 1 and drive reflector 1; C/V rotate frost valve 2 and drive reflector 2. A/D and left/right also rotate the reflectors. Q/E rotate the aperture; up/down arrows or the mouse wheel over it adjust the opening. S toggles the shutter; [ and ] adjust its opening. Red, amber, and cyan barriers cycle every four seconds; active barriers block light. Ice hazards and moving frost fractures also block beams and glow when a ray is nearby. Click a reflector or press 1/2 to select it, then move the mouse to aim. Press Escape to pause.",
  [GAME_STATES.PAUSED]: "Game paused. Press Escape, Enter, or Space to resume, or M for the main menu.",
  [GAME_STATES.VICTORY]: "Victory. Press R to play again, or M for the main menu.",
  [GAME_STATES.GAME_OVER]: "Game over. Press R to retry, or M for the main menu.",
  [GAME_STATES.LEVEL_TRANSITION]: "Level complete. Press Enter or Space to continue, or M for the main menu.",
});

function getStateMessage(state = gameState) {
  if (state === GAME_STATES.MENU) {
    return "Main menu. Press Enter or Space to choose a level.";
  }
  if (state === GAME_STATES.PLAYING && currentLevel === 1) {
    return "Level 1 tutorial: direct the sunlight through both reflectors to Solar 01. Use A/D and left/right to aim; press Escape to pause.";
  }
  if (state === GAME_STATES.PLAYING && currentLevel === 2) {
    return `Level ${currentLevel}: each ray passing the shutter consumes extra energy; reaching zero ends the run. ${STATE_MESSAGES[state]}`;
  }
  return STATE_MESSAGES[state];
}

function renderTutorialStep() {
  const step = LEVEL_ONE_TUTORIAL_STEPS[tutorialStepIndex];
  tutorialTitle.textContent = step.title;
  tutorialInstruction.textContent = step.instruction;
  tutorialProgress.textContent = `Step ${tutorialStepIndex + 1} of ${LEVEL_ONE_TUTORIAL_STEPS.length}`;
  tutorialBackButton.disabled = tutorialStepIndex === 0;
  tutorialNextButton.textContent = tutorialStepIndex === LEVEL_ONE_TUTORIAL_STEPS.length - 1
    ? "Begin Level 1"
    : "Continue";
}

function openLevelOneTutorial() {
  tutorialStepIndex = 0;
  renderTutorialStep();
  tutorialDialog.showModal();
  tutorialNextButton.focus();
}

function closeLevelOneTutorial() {
  if (!tutorialDialog.open) {
    return;
  }
  tutorialDialog.close();
  canvas.focus();
  setCanvasStatus(getStateMessage());
  render();
  startGameLoop();
}

function advanceTutorial() {
  if (tutorialStepIndex === LEVEL_ONE_TUTORIAL_STEPS.length - 1) {
    closeLevelOneTutorial();
    return;
  }
  tutorialStepIndex += 1;
  renderTutorialStep();
}

function goBackTutorial() {
  if (tutorialStepIndex === 0) {
    return;
  }
  tutorialStepIndex -= 1;
  renderTutorialStep();
}

const canvasStatus = document.getElementById("game-status");
let gameState = GAME_STATES.MENU;
let menuScreen = "home";
let currentLevel = 1;
let highestUnlockedLevel = 1;
let levelProgressPersistenceError = false;
let levelOneReflectorsAligned = false;
let levelOneReceiverActivated = false;
let levelTwoCollisionCount = 0;
let previousLevelTwoHazards = new Set();
let animationFrameId = null;
let previousFrameTime = null;
let animationTime = 0;
let lastCollisionAnnouncement = null;
let energy = ENERGY_CAPACITY;
let totalEnergyConsumed = 0;
let lastEnergyWarning = "normal";
let apertureWidth = APERTURE_GEOMETRY.defaultWidth;
let apertureAngle = 0;
let targetApertureAngle = 0;
const apertureRotationInput = { left: false, right: false };
let shutterOpening = SHUTTER_GEOMETRY.defaultOpening;
let targetShutterOpening = SHUTTER_GEOMETRY.defaultOpening;
const reflectors = REFLECTOR_LAYOUT.map((layout) => ({
  ...layout,
  angle: 0,
  targetAngle: 0,
  rotationInput: { left: false, right: false },
}));
const frostValves = FROST_VALVE_LAYOUT.map((layout) => ({
  ...layout,
  angle: 0,
  targetAngle: 0,
  rotationInput: { left: false, right: false },
}));
let selectedReflectorIndex = 0;
const receivers = [
  {
    id: "solar-01",
    label: "SOLAR 01",
    x: 400,
    y: 300,
    normalX: 1,
    normalY: 0,
    activationRadius: 20,
    alignmentTolerance: 9,
    charge: 0,
    active: false,
    activationTime: 0,
  },
  {
    id: "solar-02",
    label: "SOLAR 02",
    x: 610,
    y: 250,
    normalX: -1,
    normalY: 0,
    activationRadius: 20,
    alignmentTolerance: 9,
    charge: 0,
    active: false,
    activationTime: 0,
  },
];
const LEVEL_ONE_RECEIVERS = Object.freeze([receivers[0]]);
const LEVEL_CONFIGURATIONS = Object.freeze({
  1: Object.freeze({
    name: "Tutorial Room",
    sources: LEVEL_ONE_SOURCES,
    receivers: LEVEL_ONE_RECEIVERS,
    hazards: LEVEL_ONE_HAZARDS,
    iceObstacles: LEVEL_ONE_HAZARDS,
    frostFractures: EMPTY_LAYOUT,
    colourBarriers: EMPTY_LAYOUT,
    energyManagement: false,
    apertureWidth: APERTURE_GEOMETRY.maxWidth,
    shutterOpening: SHUTTER_GEOMETRY.maxOpening,
    temperatureBaselineCelsius: -196,
    temperatureRiseAtFullExposureCelsius: 6,
  }),
  2: Object.freeze({
    name: "Advanced Cryogenic Vault",
    sources: SUNLIGHT_SOURCES,
    receivers,
    hazards: ICE_HAZARDS,
    iceObstacles: ICE_OBSTACLES,
    frostFractures,
    colourBarriers,
    energyManagement: true,
    apertureWidth: APERTURE_GEOMETRY.defaultWidth,
    shutterOpening: SHUTTER_GEOMETRY.defaultOpening,
    temperatureBaselineCelsius: -190,
    temperatureRiseAtFullExposureCelsius: 10,
  }),
});
let currentLightPath = calculateLightPath();

function getCurrentLevelConfiguration() {
  return LEVEL_CONFIGURATIONS[currentLevel];
}

function getActiveLightSources() {
  return getCurrentLevelConfiguration().sources;
}

function getActiveReceivers() {
  return getCurrentLevelConfiguration().receivers;
}

function getActiveHazards() {
  return getCurrentLevelConfiguration().hazards;
}

function getActiveIceObstacles() {
  return getCurrentLevelConfiguration().iceObstacles;
}

function getActiveFrostFractures() {
  return getCurrentLevelConfiguration().frostFractures;
}

function getActiveColourBarriers() {
  return getCurrentLevelConfiguration().colourBarriers;
}

function renderLevelMenu() {
  levelMenu.hidden = gameState !== GAME_STATES.MENU || menuScreen !== "levels";
  const levelTwoUnlocked = highestUnlockedLevel >= 2;
  startLevelTwoButton.disabled = !levelTwoUnlocked;
  startLevelTwoButton.textContent = levelTwoUnlocked ? "Start Level 2" : "Level 2 locked";
  levelMenuStatus.textContent = levelTwoUnlocked
    ? "Level 2 unlocked. Choose either level; Enter or Space starts Level 1."
    : "Level 1 selected. Level 2: Advanced Cryogenic Vault unlocks after completing Level 1.";
}

function renderMainMenu() {
  const visible = gameState === GAME_STATES.MENU && menuScreen === "home";
  mainMenu.hidden = !visible;
  gameHeader.hidden = visible;
}

function renderGameHud() {
  const active = gameState === GAME_STATES.PLAYING || gameState === GAME_STATES.PAUSED;
  gameHud.hidden = !active;
  if (!active) {
    return;
  }
  const paused = gameState === GAME_STATES.PAUSED;
  pauseGameButton.hidden = paused;
  hudPauseActions.hidden = !paused;

  const levelConfiguration = getCurrentLevelConfiguration();
  const setText = (element, value) => {
    if (element.textContent !== value) {
      element.textContent = value;
    }
  };
  const energyPercent = Math.round(energy / ENERGY_CAPACITY * 100);
  const drainRate = getEnergyDrainRate();
  const illuminatedPaths = currentLightPath.poweredRayCount;
  const exposure = illuminatedPaths / Math.max(1, currentLightPath.totalRayCount);
  const temperature = Math.round(
    levelConfiguration.temperatureBaselineCelsius
      + exposure * levelConfiguration.temperatureRiseAtFullExposureCelsius
  );

  setText(
    hudLevel,
    `LEVEL ${String(currentLevel).padStart(2, "0")} · ${levelConfiguration.name.toUpperCase()}`
  );
  setText(hudEnergyValue, `${energyPercent}%`);
  hudEnergyBar.value = energyPercent;
  setText(hudEnergyDetail, `Drain ${drainRate.toFixed(1)} units/s`);
  hudEnergyCard.classList.toggle("is-warning", energy > 0 && energy <= LOW_ENERGY_THRESHOLD);
  hudEnergyCard.classList.toggle("is-danger", energy <= 0);
  setText(hudTemperature, `${temperature} °C`);
  setText(
    hudObjective,
    currentLevel === 1
      ? levelOneCurrentObjective.textContent
      : levelTwoCurrentObjective.textContent
  );

  const activeReceivers = getActiveReceivers();
  activeReceivers.forEach((receiver, index) => {
    const status = receiver.active
      ? "ACTIVE"
      : receiver.charge > 0
        ? `CHARGING ${Math.floor(receiver.charge * 100)}%`
        : "OFFLINE";
    hudReceiverRows[index].hidden = false;
    hudReceiverRows[index].classList.toggle("is-active", receiver.active);
    setText(hudReceiverStatuses[index], status);
  });
  for (let index = activeReceivers.length; index < hudReceiverRows.length; index += 1) {
    hudReceiverRows[index].hidden = true;
    hudReceiverRows[index].classList.remove("is-active");
    setText(hudReceiverStatuses[index], "OFFLINE");
  }

  if (levelConfiguration.energyManagement) {
    const phase = COLOUR_BARRIER_LAYOUT[activeBarrierPhaseIndex];
    const secondsRemaining = Math.ceil(
      Math.max(0, COLOUR_BARRIER_PHASE_DURATION - barrierPhaseElapsed)
    );
    const blockedRays = currentLightPath.collisionState.blockingBarriers.length;
    hudBarrierPhase.style.setProperty("--phase-color", phase.color);
    setText(hudBarrierPhase, phase.label.replace(" BARRIER", ""));
    setText(
      hudBarrierDetail,
      `${secondsRemaining}s remaining · ${blockedRays} ray${blockedRays === 1 ? "" : "s"} blocked`
    );
  } else {
    hudBarrierPhase.style.removeProperty("--phase-color");
    setText(hudBarrierPhase, "DISABLED");
    setText(hudBarrierDetail, "No timed barriers in this sector.");
  }
}

function renderGameResultScreen() {
  const victory = gameState === GAME_STATES.VICTORY;
  const gameOver = gameState === GAME_STATES.GAME_OVER;
  gameResult.hidden = !victory && !gameOver;
  if (!victory && !gameOver) {
    return;
  }

  gameResult.dataset.outcome = victory ? "victory" : "game-over";
  gameResultKicker.textContent = victory
    ? "VAULT COMPLETION // CONFIRMED"
    : "CRYOGENIC SYSTEM // FAILURE";
  gameResultTitle.textContent = victory ? "Cryo Catoptric Complete" : "Game Over";
  gameResultMessage.textContent = victory
    ? "Both cryogenic vault levels are secure. Solar 01 and Solar 02 are online."
    : `Level ${currentLevel} ended when the energy reserve was depleted.`;
  gameResultStatus.textContent = victory
    ? "VICTORY — BOTH LEVELS COMPLETE"
    : `GAME OVER — LEVEL ${currentLevel} FAILED`;
}

function showLevelSelection() {
  if (gameState !== GAME_STATES.MENU) {
    return;
  }
  menuScreen = "levels";
  renderMainMenu();
  renderLevelMenu();
  setCanvasStatus("Level selection. Choose a level or press Enter to start Level 1.");
  startLevelOneButton.focus();
}

function showMainMenu() {
  if (gameState !== GAME_STATES.MENU) {
    return;
  }
  menuScreen = "home";
  renderMainMenu();
  renderLevelMenu();
  setCanvasStatus(getStateMessage());
  playButton.focus();
}

function renderLevelOneObjectives() {
  const active = currentLevel === 1
    && ![GAME_STATES.MENU, GAME_STATES.VICTORY, GAME_STATES.GAME_OVER].includes(gameState);
  levelOneObjectivePanel.hidden = !active;
  if (!active) {
    return;
  }

  const progress = Number(levelOneReflectorsAligned) + Number(levelOneReceiverActivated);
  const complete = levelOneReflectorsAligned && levelOneReceiverActivated;
  levelOneProgress.textContent = `${progress} of 2 complete`;
  levelOneCurrentObjective.textContent = complete
    ? "Level 1 objectives complete."
    : levelOneReflectorsAligned
      ? "Route the reflected beam to Solar 01."
      : "Align the sunlight across both reflectors.";
  levelOneReflectorObjective.classList.toggle("is-complete", levelOneReflectorsAligned);
  levelOneReflectorObjective.classList.toggle("is-current", !levelOneReflectorsAligned);
  levelOneReceiverObjective.classList.toggle("is-complete", levelOneReceiverActivated);
  levelOneReceiverObjective.classList.toggle(
    "is-current",
    levelOneReflectorsAligned && !levelOneReceiverActivated
  );
  levelOneCompletion.hidden = !complete;
}

function renderLevelTwoObjectives(path = currentLightPath) {
  const active = currentLevel === 2
    && ![GAME_STATES.MENU, GAME_STATES.VICTORY, GAME_STATES.GAME_OVER].includes(gameState);
  levelTwoObjectivePanel.hidden = !active;
  if (!active) {
    return;
  }

  const activeReceivers = getActiveReceivers();
  const activeCount = activeReceivers.filter((receiver) => receiver.active).length;
  const complete = activeCount === activeReceivers.length;
  const nextReceiver = activeReceivers.find((receiver) => !receiver.active);
  const setText = (element, value) => {
    if (element.textContent !== value) {
      element.textContent = value;
    }
  };

  setText(levelTwoProgress, `${activeCount} of ${activeReceivers.length} receivers active`);
  setText(
    levelTwoCurrentObjective,
    complete
      ? "Both receivers are active. The timed vault route is complete."
      : `Route light to ${nextReceiver.label} and time the barrier cycle.`
  );
  activeReceivers.forEach((receiver, index) => {
    const status = receiver.active
      ? "ACTIVE"
      : receiver.charge > 0
        ? `CHARGING ${Math.floor(receiver.charge * 100)}%`
        : "OFFLINE";
    setText(levelTwoSolarStatuses[index], status);
    levelTwoSolarObjectives[index].classList.toggle("is-complete", receiver.active);
    levelTwoSolarStatuses[index].classList.toggle("is-complete", receiver.active);
  });

  const energyRemaining = Math.ceil(energy / ENERGY_CAPACITY * 100);
  const energyUsed = Math.round(totalEnergyConsumed / ENERGY_CAPACITY * 100);
  setText(
    levelTwoEnergyMonitor,
    `Energy: ${energyRemaining}% remaining, ${energyUsed}% used, ${getEnergyDrainRate().toFixed(1)}/s`
  );
  levelTwoEnergyMonitor.classList.toggle("is-warning", energy > 0 && energy <= LOW_ENERGY_THRESHOLD);
  levelTwoEnergyMonitor.classList.toggle("is-danger", energy <= 0);

  const barrierIds = new Set(path.collisionState.blockingBarriers);
  const blockingHazards = path.collisionState.blockingHazards
    .filter((id) => !barrierIds.has(id));
  const nearbyHazards = path.obstacleWarnings.length;
  setText(
    levelTwoHazardMonitor,
    `Obstacle contacts: ${levelTwoCollisionCount}, blocking ${blockingHazards.length}, near ${nearbyHazards}`
  );
  levelTwoHazardMonitor.classList.toggle(
    "is-warning",
    blockingHazards.length > 0 || nearbyHazards > 0
  );

  const phase = COLOUR_BARRIER_LAYOUT[activeBarrierPhaseIndex];
  const phaseSeconds = Math.ceil(
    Math.max(0, COLOUR_BARRIER_PHASE_DURATION - barrierPhaseElapsed)
  );
  const blockedBarrierRays = path.obstacleHits.filter(
    (hit) => barrierIds.has(hit.id)
  ).length;
  setText(
    levelTwoBarrierMonitor,
    `Barrier: ${phase.label.replace(" BARRIER", "")}, ${phaseSeconds}s, ${blockedBarrierRays} rays blocked`
  );
  levelTwoBarrierMonitor.classList.toggle("is-warning", blockedBarrierRays > 0);
  levelTwoCompletion.hidden = !complete;
}

function reportLevelProgressError(action, error) {
  levelProgressPersistenceError = true;
  console.error(`Unable to ${action} saved level progress.`, error);
}

function loadSavedLevelProgress() {
  try {
    const savedLevel = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (savedLevel === null) {
      return;
    }

    const unlockedLevel = Number(savedLevel);
    if (!Number.isSafeInteger(unlockedLevel) || unlockedLevel < 1) {
      throw new RangeError("Saved unlocked level must be a positive safe integer.");
    }
    highestUnlockedLevel = Math.min(unlockedLevel, MAX_LEVEL);
  } catch (error) {
    reportLevelProgressError("load", error);
  }
}

function saveUnlockedLevel(level) {
  if (!Number.isSafeInteger(level) || level < 1 || level > MAX_LEVEL) {
    throw new RangeError(`Unlocked level must be between 1 and ${MAX_LEVEL}.`);
  }

  const unlockedLevel = Math.max(highestUnlockedLevel, level);
  highestUnlockedLevel = unlockedLevel;
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, String(unlockedLevel));
    levelProgressPersistenceError = false;
    return true;
  } catch (error) {
    reportLevelProgressError("save", error);
    return false;
  }
}

function renderLevelCompletion() {
  const visible = gameState === GAME_STATES.LEVEL_TRANSITION && currentLevel === 1;
  levelCompletionPanel.hidden = !visible;
  if (visible) {
    levelCompletionMessage.textContent = levelProgressPersistenceError
      ? "Level 2 is unlocked for this session, but progress could not be saved."
      : "Solar 01 is active. Level 2 unlocked.";
  }
}

function resetLevelOneObjectives() {
  levelOneReflectorsAligned = false;
  levelOneReceiverActivated = false;
  renderLevelOneObjectives();
}

function resetLevelTwoObjectiveTracking() {
  levelTwoCollisionCount = 0;
  previousLevelTwoHazards = new Set();
}

function updateLevelOneObjectives(path) {
  if (currentLevel !== 1) {
    return;
  }

  let changed = false;
  const reflectorsAligned = path.paths.some((rayPath) => {
    const hitReflectors = new Set(rayPath.reflectorHits.map((hit) => hit.id));
    return REFLECTOR_LAYOUT.every((reflector) => hitReflectors.has(reflector.id));
  });
  if (reflectorsAligned && !levelOneReflectorsAligned) {
    levelOneReflectorsAligned = true;
    changed = true;
  }

  if (LEVEL_ONE_RECEIVERS[0].active && !levelOneReceiverActivated) {
    levelOneReceiverActivated = true;
    changed = true;
  }
  if (changed) {
    renderLevelOneObjectives();
  }
  if (levelOneReflectorsAligned && levelOneReceiverActivated
    && gameState === GAME_STATES.PLAYING) {
    completeLevel();
  }
}

function updateLevelTwoObjectives(path) {
  if (currentLevel !== 2 || gameState !== GAME_STATES.PLAYING) {
    return;
  }

  const barrierIds = new Set(path.collisionState.blockingBarriers);
  const currentHazards = new Set(
    path.collisionState.blockingHazards.filter((id) => !barrierIds.has(id))
  );
  for (const hazardId of currentHazards) {
    if (!previousLevelTwoHazards.has(hazardId)) {
      levelTwoCollisionCount += 1;
    }
  }
  previousLevelTwoHazards = currentHazards;

  renderLevelTwoObjectives(path);
  const activeReceivers = getActiveReceivers();
  if (activeReceivers.length > 0 && activeReceivers.every((receiver) => receiver.active)) {
    completeLevel();
  }
}

const iceMotes = Array.from({ length: 22 }, (_, index) => ({
  x: (index * 137 + 59) % width,
  y: (index * 89 + 31) % height,
  drift: 5 + (index % 4) * 3,
  speed: 9 + (index % 5) * 4,
  phase: index * 1.7,
  size: 1 + (index % 3) * 0.45,
}));

function update(deltaTime) {
  if (gameState !== GAME_STATES.PLAYING || tutorialDialog.open) {
    return;
  }

  updateEnergy(deltaTime);
  if (gameState !== GAME_STATES.PLAYING) {
    return;
  }

  const rotationStep = 1 - Math.exp(-REFLECTOR_SMOOTHING * deltaTime);
  let lightPathChanged = false;
  for (const reflector of reflectors) {
    const valve = frostValves.find((candidate) => candidate.reflectorId === reflector.id);
    const reflectorDirection = Number(reflector.rotationInput.right)
      - Number(reflector.rotationInput.left);
    const valveDirection = Number(valve.rotationInput.right)
      - Number(valve.rotationInput.left);
    const previousAngle = reflector.angle;
    reflector.targetAngle = Math.max(
      reflector.minAngle,
      Math.min(
        reflector.maxAngle,
        reflector.targetAngle
          + reflectorDirection * REFLECTOR_ROTATION_SPEED * deltaTime
          + valveDirection * FROST_VALVE_ROTATION_SPEED * deltaTime
      )
    );
    reflector.angle += (reflector.targetAngle - reflector.angle) * rotationStep;
    if (Math.abs(reflector.targetAngle - reflector.angle) < 0.0001) {
      reflector.angle = reflector.targetAngle;
    }
    if (reflector.angle !== previousAngle) {
      lightPathChanged = true;
    }
    valve.targetAngle = reflector.targetAngle;
    valve.angle = reflector.angle;
  }

  const apertureDirection = Number(apertureRotationInput.right)
    - Number(apertureRotationInput.left);
  const previousApertureAngle = apertureAngle;
  targetApertureAngle = Math.max(
    APERTURE_GEOMETRY.minAngle,
    Math.min(
      APERTURE_GEOMETRY.maxAngle,
      targetApertureAngle + apertureDirection * APERTURE_GEOMETRY.rotationSpeed * deltaTime
    )
  );
  apertureAngle += (targetApertureAngle - apertureAngle) * rotationStep;
  if (Math.abs(targetApertureAngle - apertureAngle) < 0.0001) {
    apertureAngle = targetApertureAngle;
  }
  if (apertureAngle !== previousApertureAngle) {
    lightPathChanged = true;
  }

  const shutterStep = 1 - Math.exp(-SHUTTER_GEOMETRY.smoothing * deltaTime);
  const previousShutterOpening = shutterOpening;
  shutterOpening += (targetShutterOpening - shutterOpening) * shutterStep;
  if (Math.abs(targetShutterOpening - shutterOpening) < 0.05) {
    shutterOpening = targetShutterOpening;
  }
  if (shutterOpening !== previousShutterOpening) {
    lightPathChanged = true;
  }

  animationTime += deltaTime;
  updateFrostFractures();
  updateColourBarrierCycle(deltaTime);
  if (currentLevel !== 1 || lightPathChanged) {
    currentLightPath = calculateLightPath();
  }
  updateReceiverStates(currentLightPath, deltaTime);
  updateLevelOneObjectives(currentLightPath);
  if (gameState !== GAME_STATES.PLAYING) {
    return;
  }
  updateLevelTwoObjectives(currentLightPath);
  if (gameState !== GAME_STATES.PLAYING) {
    return;
  }

  for (const mote of iceMotes) {
    mote.y += mote.speed * deltaTime;
    mote.x += Math.sin(animationTime * 0.8 + mote.phase) * mote.drift * deltaTime;
    if (mote.y > height + 4) {
      mote.y = -4;
      mote.x = (mote.x + width / 2) % width;
    }
    if (mote.x < -4) {
      mote.x = width + 4;
    } else if (mote.x > width + 4) {
      mote.x = -4;
    }
  }
}

function updateEnergy(deltaTime) {
  energy = Math.max(0, energy - getEnergyDrainRate() * deltaTime);
  totalEnergyConsumed = ENERGY_CAPACITY - energy;

  const warning = energy <= 0
    ? "depleted"
    : energy <= LOW_ENERGY_THRESHOLD
      ? "low"
      : "normal";
  if (warning !== lastEnergyWarning) {
    lastEnergyWarning = warning;
    if (warning !== "normal") {
      setCanvasStatus(getStateMessage());
    }
  }

  if (energy <= 0 && currentLevel === 2 && gameState === GAME_STATES.PLAYING) {
    endGame();
  }
}

function getEnergyDrainRate() {
  if (!getCurrentLevelConfiguration().energyManagement) {
    return ENERGY_DRAIN_RATE;
  }

  return ENERGY_DRAIN_RATE
    + currentLightPath.poweredRayCount * LEVEL_TWO_RAY_ENERGY_DRAIN_RATE;
}

function updateFrostFractures() {
  for (const fracture of getActiveFrostFractures()) {
    const movementPhase = animationTime * fracture.speed + fracture.phase;
    fracture.x = fracture.baseX + Math.sin(movementPhase) * fracture.travelX;
    fracture.y = fracture.baseY + Math.cos(movementPhase * 0.78) * fracture.travelY;
  }
}

function updateColourBarrierCycle(deltaTime) {
  if (!getCurrentLevelConfiguration().energyManagement) {
    return;
  }

  barrierPhaseElapsed += deltaTime;
  while (barrierPhaseElapsed >= COLOUR_BARRIER_PHASE_DURATION) {
    barrierPhaseElapsed -= COLOUR_BARRIER_PHASE_DURATION;
    activeBarrierPhaseIndex = (activeBarrierPhaseIndex + 1) % colourBarriers.length;
    playBarrierTransitionSound();
  }

  const smoothing = 1 - Math.exp(-COLOUR_BARRIER_TRANSITION_SMOOTHING * deltaTime);
  colourBarriers.forEach((barrier, index) => {
    barrier.targetActive = index === activeBarrierPhaseIndex;
    barrier.activation += (Number(barrier.targetActive) - barrier.activation) * smoothing;
    if (Math.abs(Number(barrier.targetActive) - barrier.activation) < 0.001) {
      barrier.activation = Number(barrier.targetActive);
    }
    barrier.active = barrier.targetActive
      ? barrier.activation >= 0.5
      : barrier.activation > 0.5;
  });
}

function drawIceMotes() {
  context.save();
  context.globalCompositeOperation = "lighter";
  for (const mote of iceMotes) {
    const shimmer = 0.28 + (Math.sin(animationTime * 2.4 + mote.phase) + 1) * 0.28;
    const radius = mote.size * (1.4 + shimmer * 0.8);
    context.save();
    context.translate(mote.x, mote.y);
    context.rotate(animationTime * 0.42 + mote.phase);
    context.globalAlpha = shimmer;
    context.strokeStyle = "rgba(185, 245, 255, 0.42)";
    context.lineWidth = 0.65;
    context.beginPath();
    context.moveTo(0, radius * 2.2);
    context.lineTo(0, -radius * 1.8);
    context.stroke();
    context.fillStyle = "#d8fbff";
    context.shadowColor = "#8deaff";
    context.shadowBlur = 5;
    context.beginPath();
    context.moveTo(0, -radius);
    context.lineTo(radius * 0.28, -radius * 0.28);
    context.lineTo(radius, 0);
    context.lineTo(radius * 0.28, radius * 0.28);
    context.lineTo(0, radius);
    context.lineTo(-radius * 0.28, radius * 0.28);
    context.lineTo(-radius, 0);
    context.lineTo(-radius * 0.28, -radius * 0.28);
    context.closePath();
    context.fill();
    context.shadowBlur = 0;
    context.restore();
  }
  context.restore();
}

function drawSunlightSource(source, sourceIndex) {
  const pulse = 0.91 + Math.sin(animationTime * 1.6 + sourceIndex * 0.9) * 0.09;
  const haloRadius = (82 + pulse * 8) * source.haloScale;
  const sourceIntensity = sourceIndex === 0 ? 1 : 0.72;
  const { x, y } = source;
  const halo = context.createRadialGradient(x, y, 3, x, y, haloRadius);
  halo.addColorStop(0, `rgba(255, 250, 230, ${0.44 * pulse * sourceIntensity})`);
  halo.addColorStop(0.16, `rgba(255, 225, 169, ${0.2 * pulse * sourceIntensity})`);
  halo.addColorStop(0.5, `rgba(123, 219, 236, ${0.08 * pulse * sourceIntensity})`);
  halo.addColorStop(1, "rgba(123, 219, 236, 0)");
  context.fillStyle = halo;
  context.fillRect(x - haloRadius, y - haloRadius, haloRadius * 2, haloRadius * 2);

  context.save();
  context.shadowColor = "#fff0bc";
  context.shadowBlur = (20 + pulse * 8) * source.haloScale;
  context.fillStyle = "#fff9e8";
  context.beginPath();
  context.arc(x, y, (6 + pulse) * source.haloScale, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = `rgba(255, 244, 211, ${0.72 * pulse * sourceIntensity})`;
  context.lineWidth = 1.5 * source.haloScale;
  context.beginPath();
  context.arc(x, y, (13 + pulse * 2) * source.haloScale, 0, Math.PI * 2);
  context.stroke();
  context.restore();

  context.save();
  context.globalCompositeOperation = "lighter";
  for (let moteIndex = 0; moteIndex < 3; moteIndex += 1) {
    const orbitAngle = animationTime * 0.72 + sourceIndex * 1.4
      + moteIndex * Math.PI * 2 / 3;
    const orbitRadius = (22 + moteIndex * 5) * source.haloScale;
    const moteX = x + Math.cos(orbitAngle) * orbitRadius;
    const moteY = y + Math.sin(orbitAngle) * orbitRadius * 0.62;
    context.globalAlpha = 0.42 + pulse * 0.28;
    context.fillStyle = "#fff4c9";
    context.shadowColor = "#ffe6a1";
    context.shadowBlur = 7;
    context.beginPath();
    context.arc(moteX, moteY, 1.2 * source.haloScale, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawAperture() {
  const { centerX, y, maxWidth, frameHeight } = APERTURE_GEOMETRY;
  const frameLeft = -maxWidth / 2;
  const frameTop = -frameHeight / 2;
  const openingLeft = -apertureWidth / 2;
  const openingRight = apertureWidth / 2;
  const transmitting = currentLightPath.aperturePassedPaths > 0;
  const boundaryColor = transmitting ? "#78efff" : "#438b9f";

  context.save();
  context.translate(centerX, y);
  context.rotate(apertureAngle);
  context.fillStyle = "rgba(3, 13, 22, 0.94)";
  context.fillRect(frameLeft, frameTop, maxWidth, frameHeight);
  context.fillStyle = "rgba(22, 58, 74, 0.96)";
  context.fillRect(frameLeft, frameTop, openingLeft - frameLeft, frameHeight);
  context.fillRect(openingRight, frameTop, frameLeft + maxWidth - openingRight, frameHeight);

  context.strokeStyle = "rgba(114, 223, 239, 0.54)";
  context.lineWidth = 1;
  context.strokeRect(frameLeft, frameTop, maxWidth, frameHeight);
  context.shadowColor = boundaryColor;
  context.shadowBlur = transmitting ? 12 : 5;
  context.strokeStyle = boundaryColor;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(openingLeft, frameTop - 4);
  context.lineTo(openingLeft, frameTop + frameHeight + 4);
  context.moveTo(openingRight, frameTop - 4);
  context.lineTo(openingRight, frameTop + frameHeight + 4);
  context.stroke();
  context.shadowBlur = 0;
  context.restore();
}

function drawShutter() {
  const { centerX, y, frameWidth, frameHeight, maxOpening } = SHUTTER_GEOMETRY;
  const opening = Math.max(0, Math.min(maxOpening, shutterOpening));
  const halfFrameWidth = frameWidth / 2;
  const halfFrameHeight = frameHeight / 2;
  const bladeWidth = (frameWidth - opening) / 2;
  const glow = opening > 0 ? 11 : 4;

  context.save();
  context.translate(centerX, y);
  context.fillStyle = "rgba(3, 13, 22, 0.96)";
  context.fillRect(-halfFrameWidth, -halfFrameHeight, frameWidth, frameHeight);

  for (const side of [-1, 1]) {
    const bladeX = side < 0 ? -halfFrameWidth : opening / 2;
    context.fillStyle = "rgba(23, 62, 79, 0.98)";
    context.fillRect(bladeX, -halfFrameHeight + 3, bladeWidth, frameHeight - 6);
    context.fillStyle = "rgba(108, 202, 220, 0.44)";
    context.fillRect(
      bladeX + (side < 0 ? bladeWidth - 3 : 0),
      -halfFrameHeight + 5,
      3,
      frameHeight - 10
    );
  }

  context.shadowColor = "#62e9ff";
  context.shadowBlur = glow;
  context.strokeStyle = opening > 0 ? "#70eaff" : "#438b9f";
  context.lineWidth = 2;
  context.strokeRect(-halfFrameWidth, -halfFrameHeight, frameWidth, frameHeight);
  context.shadowBlur = 0;
  context.strokeStyle = "rgba(157, 241, 252, 0.46)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(-halfFrameWidth + 4, -halfFrameHeight + 4);
  context.lineTo(halfFrameWidth - 4, -halfFrameHeight + 4);
  context.moveTo(-halfFrameWidth + 4, halfFrameHeight - 4);
  context.lineTo(halfFrameWidth - 4, halfFrameHeight - 4);
  context.stroke();
  context.restore();

  context.font = "600 8px Segoe UI, Arial, sans-serif";
  context.fillStyle = "rgba(182, 244, 252, 0.84)";
  context.textAlign = "center";
  context.textBaseline = "bottom";
  context.fillText(
    "SECURITY SHUTTER",
    centerX,
    y - halfFrameHeight - 4
  );
}

function isFrostValveFlowing(valve) {
  return currentLightPath.paths.some((path) => path.reflectorHits.some(
    (hit) => hit.id === valve.reflectorId
  ));
}

function drawFrostValves() {
  if (currentLevel === 1) {
    return;
  }

  for (const valve of frostValves) {
    const reflector = reflectors.find(
      (candidate) => candidate.id === valve.reflectorId
    );
    const side = Math.sign(reflector.centerX - valve.centerX);
    const anchorX = reflector.centerX - side * 68;
    const anchorY = reflector.vertexY + 85;
    const flowing = isFrostValveFlowing(valve);
    const statusColor = flowing ? "#7af2ff" : "#537f8e";
    const { centerX, centerY, radius } = valve;

    context.save();
    context.beginPath();
    context.moveTo(centerX + side * radius, centerY);
    context.lineTo(anchorX, anchorY);
    context.strokeStyle = "rgba(54, 118, 139, 0.9)";
    context.lineWidth = 6;
    context.stroke();
    context.strokeStyle = "rgba(112, 225, 241, 0.72)";
    context.lineWidth = 1.5;
    context.stroke();

    context.beginPath();
    context.arc(centerX, centerY, radius + 4, 0, Math.PI * 2);
    context.fillStyle = "#0b2231";
    context.fill();
    context.strokeStyle = "rgba(92, 175, 197, 0.8)";
    context.lineWidth = 2;
    context.stroke();

    context.translate(centerX, centerY);
    context.rotate(valve.angle);
    const wheelGradient = context.createRadialGradient(0, 0, 2, 0, 0, radius);
    wheelGradient.addColorStop(0, "#274c5b");
    wheelGradient.addColorStop(0.7, "#163747");
    wheelGradient.addColorStop(1, "#0b202e");
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.fillStyle = wheelGradient;
    context.fill();
    context.strokeStyle = statusColor;
    context.shadowColor = statusColor;
    context.shadowBlur = flowing ? 12 : 4;
    context.lineWidth = 2;
    context.stroke();
    context.shadowBlur = 0;

    for (let spoke = 0; spoke < 6; spoke += 1) {
      const angle = spoke * Math.PI / 3;
      context.beginPath();
      context.moveTo(Math.cos(angle) * 6, Math.sin(angle) * 6);
      context.lineTo(Math.cos(angle) * (radius - 4), Math.sin(angle) * (radius - 4));
      context.strokeStyle = "rgba(154, 224, 236, 0.68)";
      context.lineWidth = 2;
      context.stroke();
    }

    context.beginPath();
    context.moveTo(0, -5);
    context.lineTo(0, -radius + 4);
    context.strokeStyle = "#e0fcff";
    context.lineWidth = 3;
    context.stroke();
    context.beginPath();
    context.arc(0, 0, 5, 0, Math.PI * 2);
    context.fillStyle = "#8de8f4";
    context.fill();
    context.restore();

    context.beginPath();
    context.arc(centerX, centerY - radius - 5, 3, 0, Math.PI * 2);
    context.fillStyle = statusColor;
    context.shadowColor = statusColor;
    context.shadowBlur = flowing ? 10 : 2;
    context.fill();
    context.shadowBlur = 0;
    context.font = "600 8px Segoe UI, Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "top";
    context.fillStyle = flowing ? "#b9fbff" : "#7bc9d9";
    context.fillText(
      `${valve.label}  ${flowing ? "FLOW" : "IDLE"}`,
      centerX,
      centerY + radius + 6
    );
    const angleDegrees = Math.round(valve.angle * 180 / Math.PI);
    context.fillText(
      `${valve.controls}  ${angleDegrees}°`,
      centerX,
      centerY + radius + 17
    );
  }
}

function drawIceHazards() {
  const collisionCounts = new Map();
  for (const hit of currentLightPath.obstacleHits) {
    collisionCounts.set(hit.id, (collisionCounts.get(hit.id) ?? 0) + 1);
  }
  const warningIds = new Set(currentLightPath.obstacleWarnings);

  for (const hazard of getActiveHazards()) {
    const collisionCount = collisionCounts.get(hazard.id) ?? 0;
    const warningActive = collisionCount > 0 || warningIds.has(hazard.id);
    const isFracture = frostFractures.includes(hazard);
    const warningPulse = (Math.sin(animationTime * 7) + 1) / 2;
    const warningColor = collisionCount > 0 ? "#ffc17a" : "#7bf0ff";
    const vertices = hazard.vertices.map(([offsetX, offsetY]) => [
      hazard.x + offsetX,
      hazard.y + offsetY,
    ]);

    context.save();
    if (warningActive) {
      const halo = context.createRadialGradient(
        hazard.x,
        hazard.y,
        hazard.radius * 0.4,
        hazard.x,
        hazard.y,
        hazard.warningRadius + 10
      );
      const haloColor = collisionCount > 0
        ? `rgba(255, 191, 122, ${0.22 + warningPulse * 0.12})`
        : `rgba(123, 240, 255, ${0.22 + warningPulse * 0.12})`;
      halo.addColorStop(0, haloColor);
      halo.addColorStop(1, "rgba(123, 240, 255, 0)");
      context.fillStyle = halo;
      context.fillRect(
        hazard.x - hazard.warningRadius - 10,
        hazard.y - hazard.warningRadius - 10,
        (hazard.warningRadius + 10) * 2,
        (hazard.warningRadius + 10) * 2
      );

      context.beginPath();
      context.arc(
        hazard.x,
        hazard.y,
        hazard.radius + 6 + warningPulse * 3,
        0,
        Math.PI * 2
      );
      context.setLineDash([3, 3]);
      context.strokeStyle = warningColor;
      context.lineWidth = 1.5;
      context.stroke();
      context.setLineDash([]);
    }

    const ice = context.createLinearGradient(
      hazard.x - hazard.radius,
      hazard.y - hazard.radius,
      hazard.x + hazard.radius,
      hazard.y + hazard.radius
    );
    ice.addColorStop(0, isFracture ? "#f2ffff" : "#e5fcff");
    ice.addColorStop(0.35, isFracture ? "#9deefa" : "#81d8e9");
    ice.addColorStop(1, isFracture ? "#367f99" : "#286d84");
    context.shadowColor = warningActive ? warningColor : "#5dd8ed";
    context.shadowBlur = warningActive ? 12 + warningPulse * 8 : 5;
    context.lineWidth = 1.5;
    polygon(vertices, ice, warningActive ? warningColor : "rgba(175, 244, 255, 0.82)");
    context.shadowBlur = 0;
    if (isFracture) {
      line(
        [
          [hazard.x - 5, hazard.y + 5],
          [hazard.x - 1, hazard.y],
          [hazard.x + 2, hazard.y - 2],
          [hazard.x + 1, hazard.y - 7],
        ],
        "rgba(235, 255, 255, 0.9)",
        1.2
      );
    } else {
      line(
        [
          [hazard.x, hazard.y - hazard.radius + 2],
          [hazard.x - 2, hazard.y + 2],
          [hazard.x + 5, hazard.y + hazard.radius - 3],
        ],
        "rgba(235, 255, 255, 0.72)",
        1
      );
    }
    if (collisionCount > 0 || (isFracture && warningActive)) {
      context.font = "700 10px Segoe UI, Arial, sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillStyle = "#fff1d4";
      context.fillText("!", hazard.x + hazard.radius - 1, hazard.y - hazard.radius);
    }
    context.restore();
  }
}

function drawColourBarriers() {
  for (const barrier of getActiveColourBarriers()) {
    const { centerX, y, width, color, active, activation } = barrier;
    const left = centerX - width / 2;
    const fieldTop = y - 7;
    const pulse = (Math.sin(animationTime * 4 + centerX) + 1) / 2;
    const collisionCount = currentLightPath.obstacleHits.filter(
      (hit) => hit.id === barrier.id
    ).length;

    context.save();
    context.lineWidth = 2;
    context.strokeStyle = color;
    context.globalAlpha = 0.3 + activation * 0.7;
    context.fillStyle = "rgba(4, 17, 26, 0.88)";
    context.fillRect(left - 4, fieldTop - 4, width + 8, 20);
    context.strokeRect(left - 4, fieldTop - 4, width + 8, 20);

    context.fillStyle = color;
    context.globalAlpha = 0.08 + activation * (0.25 + pulse * 0.18);
    context.shadowColor = color;
    context.shadowBlur = activation * (8 + pulse * 8);
    context.fillRect(left, fieldTop, width, 14);
    context.shadowBlur = 0;
    if (activation > 0.08) {
      const sweepProgress = (animationTime * 0.36 + centerX / width) % 1;
      const sweepX = left + sweepProgress * width;
      const sweep = context.createLinearGradient(sweepX - 12, 0, sweepX + 12, 0);
      sweep.addColorStop(0, "rgba(255, 255, 255, 0)");
      sweep.addColorStop(0.5, "rgba(255, 255, 255, 0.82)");
      sweep.addColorStop(1, "rgba(255, 255, 255, 0)");
      context.save();
      context.beginPath();
      context.rect(left, fieldTop, width, 14);
      context.clip();
      context.globalAlpha = activation * 0.38;
      context.fillStyle = sweep;
      context.fillRect(left, fieldTop, width, 14);
      context.restore();
    }
    context.globalAlpha = 1;
    context.strokeStyle = color;
    context.globalAlpha = 0.3 + activation * 0.7;
    context.lineWidth = 1;
    context.setLineDash(active ? [] : [3, 3]);
    context.strokeRect(left, fieldTop, width, 14);
    context.setLineDash([]);

    if (barrier.pattern === "pulse") {
      for (let stripe = 0; stripe < 4; stripe += 1) {
        const stripeX = left + 6 + stripe * 12;
        context.fillStyle = `rgba(255, 255, 255, ${0.12 + activation * (0.22 + pulse * 0.32)})`;
        context.fillRect(stripeX, fieldTop + 2, 3, 10);
      }
    } else if (barrier.pattern === "chevron") {
      context.beginPath();
      for (let stripe = 0; stripe < 4; stripe += 1) {
        const stripeX = left + 5 + stripe * 13;
        context.moveTo(stripeX, fieldTop + 3);
        context.lineTo(stripeX + 5, fieldTop + 7);
        context.lineTo(stripeX, fieldTop + 11);
      }
      context.strokeStyle = `rgba(255, 255, 255, ${0.16 + activation * 0.56})`;
      context.lineWidth = 1.5;
      context.stroke();
    } else if (barrier.pattern === "grid") {
      for (let column = 0; column < 5; column += 1) {
        for (let row = 0; row < 2; row += 1) {
          context.fillStyle = `rgba(255, 255, 255, ${0.16 + activation * 0.56})`;
          context.fillRect(left + 5 + column * 10, fieldTop + 3 + row * 5, 2, 2);
        }
      }
    }

    if (!active) {
      context.beginPath();
      context.moveTo(left + 7, fieldTop + 3);
      context.lineTo(left + width - 7, fieldTop + 11);
      context.moveTo(left + width - 7, fieldTop + 3);
      context.lineTo(left + 7, fieldTop + 11);
      context.strokeStyle = `rgba(151, 190, 201, ${0.54 * (1 - activation)})`;
      context.stroke();
    }

    context.globalAlpha = 1;
    if (collisionCount > 0) {
      context.font = "700 10px Segoe UI, Arial, sans-serif";
      context.textBaseline = "middle";
      context.fillStyle = "#fff1d4";
      context.fillText("!", left + width - 2, fieldTop - 3);
    }
    context.restore();
  }
}

function reflectDirection(direction, normal) {
  const normalDot = direction.x * normal.x + direction.y * normal.y;
  return {
    x: direction.x - 2 * normalDot * normal.x,
    y: direction.y - 2 * normalDot * normal.y,
  };
}

function calculateReflection(reflector, source, surfaceOffset) {
  const { centerX, vertexY, rimY, halfWidth } = reflector;
  const surfaceDepth = vertexY - rimY;
  const localHitY = vertexY - (surfaceOffset / halfWidth) ** 2 * surfaceDepth;
  const cosine = Math.cos(reflector.angle);
  const sine = Math.sin(reflector.angle);
  const hit = {
    x: centerX + surfaceOffset * cosine - (localHitY - vertexY) * sine,
    y: vertexY + surfaceOffset * sine + (localHitY - vertexY) * cosine,
  };
  const incomingX = hit.x - source.x;
  const incomingY = hit.y - source.y;
  const incomingLength = Math.hypot(incomingX, incomingY);
  const incomingDirection = {
    x: incomingX / incomingLength,
    y: incomingY / incomingLength,
  };

  const slope = -2 * surfaceDepth * surfaceOffset / halfWidth ** 2;
  const normalLength = Math.hypot(slope, 1);
  const localNormalX = slope / normalLength;
  const localNormalY = -1 / normalLength;
  const surfaceNormal = {
    x: localNormalX * cosine - localNormalY * sine,
    y: localNormalX * sine + localNormalY * cosine,
  };

  return {
    hit,
    incomingDirection,
    surfaceNormal,
    reflectedDirection: reflectDirection(incomingDirection, surfaceNormal),
  };
}

function findReflectorIntersection(origin, direction, reflector) {
  const { centerX, vertexY, rimY, halfWidth, angle } = reflector;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const worldX = origin.x - centerX;
  const worldY = origin.y - vertexY;
  const localOriginX = worldX * cosine + worldY * sine;
  const localOriginY = -worldX * sine + worldY * cosine;
  const localDirectionX = direction.x * cosine + direction.y * sine;
  const localDirectionY = -direction.x * sine + direction.y * cosine;
  const curve = (vertexY - rimY) / halfWidth ** 2;
  const quadratic = curve * localDirectionX ** 2;
  const linear = 2 * curve * localOriginX * localDirectionX + localDirectionY;
  const constant = curve * localOriginX ** 2 + localOriginY;
  let distances;

  if (Math.abs(quadratic) < 1e-10) {
    distances = Math.abs(linear) < 1e-10 ? [] : [-constant / linear];
  } else {
    const discriminant = linear ** 2 - 4 * quadratic * constant;
    if (discriminant < 0) {
      return null;
    }
    const root = Math.sqrt(discriminant);
    distances = [
      (-linear - root) / (2 * quadratic),
      (-linear + root) / (2 * quadratic),
    ];
  }

  for (const distance of distances.sort((a, b) => a - b)) {
    const localX = localOriginX + localDirectionX * distance;
    if (distance <= 1 || Math.abs(localX) > halfWidth) {
      continue;
    }

    const slope = -2 * curve * localX;
    const normalLength = Math.hypot(slope, 1);
    const surfaceNormal = {
      x: (slope * cosine + sine) / normalLength,
      y: (slope * sine - cosine) / normalLength,
    };
    const incidence = direction.x * surfaceNormal.x + direction.y * surfaceNormal.y;
    if (incidence >= 0) {
      continue;
    }

    return {
      distance,
      point: {
        x: origin.x + direction.x * distance,
        y: origin.y + direction.y * distance,
      },
      surfaceNormal,
    };
  }

  return null;
}

function findApertureCrossing(source, target) {
  const direction = { x: target.x - source.x, y: target.y - source.y };
  const axis = { x: Math.cos(apertureAngle), y: Math.sin(apertureAngle) };
  const normal = { x: -axis.y, y: axis.x };
  const fromSource = {
    x: APERTURE_GEOMETRY.centerX - source.x,
    y: APERTURE_GEOMETRY.y - source.y,
  };
  const divisor = direction.x * normal.x + direction.y * normal.y;

  if (Math.abs(divisor) < 1e-10) {
    const lengthSquared = direction.x ** 2 + direction.y ** 2;
    if (lengthSquared < 1e-10) {
      return { point: source, passes: false };
    }
    const projection = (
      fromSource.x * direction.x + fromSource.y * direction.y
    ) / lengthSquared;
    const amount = Math.max(0, Math.min(1, projection));
    return {
      point: {
        x: source.x + direction.x * amount,
        y: source.y + direction.y * amount,
      },
      passes: false,
    };
  }

  const amount = (fromSource.x * normal.x + fromSource.y * normal.y) / divisor;
  const clampedAmount = Math.max(0, Math.min(1, amount));
  const point = {
    x: source.x + direction.x * clampedAmount,
    y: source.y + direction.y * clampedAmount,
  };
  if (amount < 0 || amount > 1) {
    return { point, passes: false };
  }
  const openingOffset = (point.x - APERTURE_GEOMETRY.centerX) * axis.x
    + (point.y - APERTURE_GEOMETRY.y) * axis.y;
  return {
    point,
    passes: Math.abs(openingOffset) <= apertureWidth / 2,
  };
}

function findShutterCrossing(source, target) {
  const verticalDistance = target.y - source.y;
  if (Math.abs(verticalDistance) < 1e-10) {
    return { point: null, passes: true };
  }

  const amount = (SHUTTER_GEOMETRY.y - source.y) / verticalDistance;
  if (amount < 0 || amount > 1) {
    return { point: null, passes: true };
  }

  const point = {
    x: source.x + (target.x - source.x) * amount,
    y: SHUTTER_GEOMETRY.y,
  };
  const withinFrame = Math.abs(point.x - SHUTTER_GEOMETRY.centerX)
    <= SHUTTER_GEOMETRY.frameWidth / 2;
  const withinOpening = shutterOpening > 0
    && Math.abs(point.x - SHUTTER_GEOMETRY.centerX) <= shutterOpening / 2;
  return {
    point,
    passes: !withinFrame || withinOpening,
  };
}

function distanceToSegment(point, start, end) {
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  const lengthSquared = deltaX * deltaX + deltaY * deltaY;
  const amount = lengthSquared === 0
    ? 0
    : Math.max(
      0,
      Math.min(
        1,
        ((point.x - start.x) * deltaX + (point.y - start.y) * deltaY) / lengthSquared
      )
    );
  const closestX = start.x + deltaX * amount;
  const closestY = start.y + deltaY * amount;
  return Math.hypot(point.x - closestX, point.y - closestY);
}

function findSegmentRectangleCollision(start, end, rectangle) {
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  let entry = 0;
  let exit = 1;
  const axes = [
    { origin: start.x, delta: deltaX, min: rectangle.left, max: rectangle.right },
    { origin: start.y, delta: deltaY, min: rectangle.top, max: rectangle.bottom },
  ];

  for (const axis of axes) {
    if (axis.delta === 0) {
      if (axis.origin < axis.min || axis.origin > axis.max) {
        return null;
      }
      continue;
    }

    let near = (axis.min - axis.origin) / axis.delta;
    let far = (axis.max - axis.origin) / axis.delta;
    if (near > far) {
      [near, far] = [far, near];
    }
    entry = Math.max(entry, near);
    exit = Math.min(exit, far);
    if (entry > exit) {
      return null;
    }
  }

  if (exit < 0 || entry > 1) {
    return null;
  }

  const amount = Math.max(0, entry);
  return {
    amount,
    point: {
      x: start.x + deltaX * amount,
      y: start.y + deltaY * amount,
    },
  };
}

function findNearestObstacleCollision(start, end) {
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  const lengthSquared = deltaX * deltaX + deltaY * deltaY;
  if (lengthSquared === 0) {
    return null;
  }

  let nearestCollision = null;
  for (const obstacle of getActiveHazards()) {
    const offsetX = start.x - obstacle.x;
    const offsetY = start.y - obstacle.y;
    const constant = offsetX * offsetX + offsetY * offsetY - obstacle.radius ** 2;
    let amount = 0;

    if (constant > 0) {
      const linear = 2 * (offsetX * deltaX + offsetY * deltaY);
      const discriminant = linear ** 2 - 4 * lengthSquared * constant;
      if (discriminant < 0) {
        continue;
      }
      amount = (-linear - Math.sqrt(discriminant)) / (2 * lengthSquared);
      if (amount < 0 || amount > 1) {
        continue;
      }
    }

    if (!nearestCollision || amount < nearestCollision.amount) {
      nearestCollision = {
        obstacle,
        amount,
        point: {
          x: start.x + deltaX * amount,
          y: start.y + deltaY * amount,
        },
      };
    }
  }

  for (const barrier of getActiveColourBarriers()) {
    if (!barrier.active) {
      continue;
    }
    const intersection = findSegmentRectangleCollision(start, end, {
      left: barrier.centerX - barrier.width / 2,
      right: barrier.centerX + barrier.width / 2,
      top: barrier.y - 7,
      bottom: barrier.y + 7,
    });
    if (intersection && (!nearestCollision || intersection.amount < nearestCollision.amount)) {
      nearestCollision = {
        obstacle: barrier,
        ...intersection,
      };
    }
  }

  return nearestCollision;
}

function collectObstacleWarnings(start, end, warnings) {
  for (const obstacle of getActiveHazards()) {
    if (distanceToSegment(obstacle, start, end) <= obstacle.warningRadius) {
      warnings.add(obstacle.id);
    }
  }
}

function traceLightPath(surfaceOffset, sourceConfig, sourceIndex, rayIndex, primary) {
  const source = { x: sourceConfig.x, y: sourceConfig.y + 10 };
  const pathMetadata = {
    sourceId: sourceConfig.id,
    sourceIndex,
    rayIndex,
  };
  const firstReflection = calculateReflection(primary, source, surfaceOffset);
  const apertureCrossing = findApertureCrossing(source, firstReflection.hit);
  if (!apertureCrossing.passes) {
    return {
      ...pathMetadata,
      segments: [{ start: source, end: apertureCrossing.point, reflected: false }],
      reflectorHits: [],
      receiverRays: [],
      finalRay: null,
      firstReflection: null,
      aperturePassed: false,
      shutterPassed: false,
      aperturePoint: apertureCrossing.point,
      shutterPoint: null,
      obstacleHits: [],
      obstacleWarnings: [],
    };
  }

  const shutterCrossing = findShutterCrossing(source, firstReflection.hit);
  if (!shutterCrossing.passes) {
    return {
      ...pathMetadata,
      segments: [{ start: source, end: shutterCrossing.point, reflected: false }],
      reflectorHits: [],
      receiverRays: [],
      finalRay: null,
      firstReflection: null,
      aperturePassed: true,
      shutterPassed: false,
      aperturePoint: apertureCrossing.point,
      shutterPoint: shutterCrossing.point,
      obstacleHits: [],
      obstacleWarnings: [],
    };
  }

  const segments = [];
  const receiverRays = [];
  const reflectorHits = [];
  const obstacleHits = [];
  const obstacleWarnings = new Set();
  const firstObstacleCollision = findNearestObstacleCollision(source, firstReflection.hit);
  const firstSegmentEnd = firstObstacleCollision
    ? firstObstacleCollision.point
    : firstReflection.hit;
  collectObstacleWarnings(source, firstSegmentEnd, obstacleWarnings);
  if (firstObstacleCollision) {
    segments.push({
      start: source,
      end: firstObstacleCollision.point,
      reflected: false,
    });
    obstacleHits.push({
      id: firstObstacleCollision.obstacle.id,
      point: firstObstacleCollision.point,
    });
    return {
      ...pathMetadata,
      segments,
      reflectorHits,
      receiverRays,
      finalRay: null,
      firstReflection: null,
      aperturePassed: true,
      shutterPassed: true,
      aperturePoint: apertureCrossing.point,
      shutterPoint: shutterCrossing.point,
      obstacleHits,
      obstacleWarnings: [...obstacleWarnings],
    };
  }

  segments.push({ start: source, end: firstReflection.hit, reflected: false });
  reflectorHits.push({
    id: primary.id,
    ...firstReflection,
  });
  let currentPoint = firstReflection.hit;
  let currentDirection = firstReflection.reflectedDirection;
  let currentReflector = primary;
  let reflectionCount = 1;
  let blockedByObstacle = false;
  const maxReflections = Math.max(2, reflectors.length * 2);

  while (reflectionCount < maxReflections) {
    let nearestHit = null;
    for (const candidate of reflectors) {
      if (candidate === currentReflector) {
        continue;
      }
      const intersection = findReflectorIntersection(
        currentPoint,
        currentDirection,
        candidate
      );
      if (intersection && (!nearestHit || intersection.distance < nearestHit.distance)) {
        nearestHit = { ...intersection, reflector: candidate };
      }
    }

    if (!nearestHit) {
      break;
    }

    const obstacleCollision = findNearestObstacleCollision(currentPoint, nearestHit.point);
    const segmentEnd = obstacleCollision ? obstacleCollision.point : nearestHit.point;
    collectObstacleWarnings(currentPoint, segmentEnd, obstacleWarnings);
    const reflectedDirection = reflectDirection(currentDirection, nearestHit.surfaceNormal);
    const receiverRay = {
      sourceId: sourceConfig.id,
      hitX: currentPoint.x,
      hitY: currentPoint.y,
      targetX: segmentEnd.x,
      targetY: segmentEnd.y,
      reflectedDirection: currentDirection,
    };
    segments.push({ start: currentPoint, end: segmentEnd, reflected: true });
    if (reflectionCount >= 2) {
      receiverRays.push(receiverRay);
    }
    if (obstacleCollision) {
      obstacleHits.push({
        id: obstacleCollision.obstacle.id,
        point: obstacleCollision.point,
      });
      blockedByObstacle = true;
      break;
    }

    reflectorHits.push({
      id: nearestHit.reflector.id,
      point: nearestHit.point,
      incomingDirection: currentDirection,
      surfaceNormal: nearestHit.surfaceNormal,
      reflectedDirection,
    });

    currentPoint = nearestHit.point;
    currentDirection = reflectedDirection;
    currentReflector = nearestHit.reflector;
    reflectionCount += 1;
  }

  let finalRay = null;
  if (!blockedByObstacle) {
    const finalTarget = {
      x: currentPoint.x + currentDirection.x * 380,
      y: currentPoint.y + currentDirection.y * 380,
    };
    const obstacleCollision = findNearestObstacleCollision(currentPoint, finalTarget);
    const segmentEnd = obstacleCollision ? obstacleCollision.point : finalTarget;
    collectObstacleWarnings(currentPoint, segmentEnd, obstacleWarnings);
    const terminalRay = {
      sourceId: sourceConfig.id,
      hitX: currentPoint.x,
      hitY: currentPoint.y,
      targetX: segmentEnd.x,
      targetY: segmentEnd.y,
      reflectedDirection: currentDirection,
    };
    segments.push({ start: currentPoint, end: segmentEnd, reflected: true });
    if (reflectionCount >= 2) {
      receiverRays.push(terminalRay);
    }
    if (obstacleCollision) {
      obstacleHits.push({
        id: obstacleCollision.obstacle.id,
        point: obstacleCollision.point,
      });
    } else {
      finalRay = reflectionCount >= 2 ? terminalRay : null;
    }
  }

  return {
    ...pathMetadata,
    segments,
    reflectorHits,
    receiverRays,
    finalRay,
    firstReflection,
    aperturePassed: true,
    shutterPassed: true,
    aperturePoint: apertureCrossing.point,
    shutterPoint: shutterCrossing.point,
    obstacleHits,
    obstacleWarnings: [...obstacleWarnings],
  };
}

function calculateLightPath() {
  const activeSources = getActiveLightSources();
  const sourceGroups = activeSources.map((sourceConfig, sourceIndex) => {
    const targetReflector = reflectors.find(
      (reflector) => reflector.id === sourceConfig.targetReflectorId
    );
    if (!targetReflector) {
      throw new RangeError(`Unknown reflector for sunlight source: ${sourceConfig.id}`);
    }
    const targetSurfaceOffset = sourceConfig.targetSurfaceOffset ?? targetReflector.hitOffset;

    return {
      id: sourceConfig.id,
      x: sourceConfig.x,
      y: sourceConfig.y,
      targetReflectorId: sourceConfig.targetReflectorId,
      targetSurfaceOffset,
      paths: LIGHT_RAY_OFFSETS.map((offset, rayIndex) =>
        traceLightPath(
          targetSurfaceOffset + offset,
          sourceConfig,
          sourceIndex,
          rayIndex,
          targetReflector
        )
      ),
    };
  });
  const paths = sourceGroups.flatMap((sourceGroup) => sourceGroup.paths);
  const centralPath = sourceGroups[0].paths[Math.floor(LIGHT_RAY_OFFSETS.length / 2)];
  const source = {
    x: activeSources[0].x,
    y: activeSources[0].y + 10,
  };
  const firstHit = centralPath.reflectorHits[0];
  const primaryHit = firstHit ? firstHit.hit : null;
  const primaryTarget = centralPath.segments[1]
    ? centralPath.segments[1].end
    : centralPath.segments[0].end;
  const obstacleHits = paths.flatMap((path) => path.obstacleHits);
  const obstacleWarnings = [...new Set(paths.flatMap((path) => path.obstacleWarnings))];
  const blockingHazards = [...new Set(obstacleHits.map((hit) => hit.id))];
  const blockingBarriers = blockingHazards.filter((id) =>
    getActiveColourBarriers().some((barrier) => barrier.id === id)
  );
  const warningHazards = obstacleWarnings;
  let apertureBlockedRays = 0;
  let shutterBlockedRays = 0;
  let aperturePassedPaths = 0;
  let shutterPassedPaths = 0;
  let poweredRayCount = 0;
  for (const path of paths) {
    if (path.aperturePassed) {
      aperturePassedPaths += 1;
      if (path.shutterPassed) {
        poweredRayCount += 1;
      } else {
        shutterBlockedRays += 1;
      }
    } else {
      apertureBlockedRays += 1;
    }
    if (path.shutterPassed) {
      shutterPassedPaths += 1;
    }
  }
  const gateBlockedRays = apertureBlockedRays + shutterBlockedRays;
  const containsFrostFracture = (hazards) => hazards.some((id) =>
    getActiveFrostFractures().some((fracture) => fracture.id === id)
  );

  return {
    sourceX: source.x,
    sourceY: source.y,
    sources: sourceGroups,
    hitX: primaryHit ? primaryHit.x : null,
    hitY: primaryHit ? primaryHit.y : null,
    incomingDirection: centralPath.firstReflection?.incomingDirection ?? null,
    surfaceNormal: centralPath.firstReflection?.surfaceNormal ?? null,
    reflectedDirection: centralPath.firstReflection?.reflectedDirection ?? null,
    targetX: primaryTarget.x,
    targetY: primaryTarget.y,
    segments: paths.flatMap((path) => path.segments),
    paths,
    reflectorHits: centralPath.reflectorHits,
    receiverRays: paths.flatMap((path) => path.receiverRays),
    finalRay: centralPath.finalRay,
    totalRayCount: paths.length,
    aperturePassedPaths,
    shutterPassedPaths,
    poweredRayCount,
    obstacleHits,
    obstacleWarnings,
    collisionState: {
      status: obstacleHits.length > 0 || gateBlockedRays > 0
        ? "blocked"
        : warningHazards.length > 0
          ? "warning"
          : "clear",
      blockedRays: obstacleHits.length,
      apertureBlockedRays,
      shutterBlockedRays,
      gateBlockedRays,
      blockingHazards,
      blockingBarriers,
      warningHazards,
      barrierBlocked: blockingBarriers.length > 0,
      frostFractureBlocked: containsFrostFracture(blockingHazards),
    },
  };
}

function drawRayBeam(startX, startY, endX, endY, startWidth, endWidth, intensity, reflected) {
  const deltaX = endX - startX;
  const deltaY = endY - startY;
  const length = Math.hypot(deltaX, deltaY);
  if (length === 0) {
    return;
  }

  const fadedIntensity = intensity * Math.max(0.42, Math.exp(-length / 950));
  const perpendicularX = -deltaY / length;
  const perpendicularY = deltaX / length;
  const startHalfWidth = startWidth / 2;
  const endHalfWidth = endWidth / 2;
  const tint = reflected ? "78, 223, 255" : "255, 210, 115";
  const glowColor = reflected ? "#43dfff" : "#ffd46f";
  const beam = context.createLinearGradient(startX, startY, endX, endY);
  beam.addColorStop(0, `rgba(${tint}, ${0.3 * fadedIntensity})`);
  beam.addColorStop(0.42, `rgba(${tint}, ${0.16 * fadedIntensity})`);
  beam.addColorStop(0.84, `rgba(${tint}, ${0.075 * fadedIntensity})`);
  beam.addColorStop(1, `rgba(${tint}, ${0.025 * fadedIntensity})`);

  context.save();
  context.globalCompositeOperation = "lighter";
  polygon(
    [
      [startX + perpendicularX * startHalfWidth, startY + perpendicularY * startHalfWidth],
      [startX - perpendicularX * startHalfWidth, startY - perpendicularY * startHalfWidth],
      [endX - perpendicularX * endHalfWidth, endY - perpendicularY * endHalfWidth],
      [endX + perpendicularX * endHalfWidth, endY + perpendicularY * endHalfWidth],
    ],
    beam
  );

  context.beginPath();
  context.moveTo(startX, startY);
  context.lineTo(endX, endY);
  context.strokeStyle = glowColor;
  context.globalAlpha = 0.22 * fadedIntensity;
  context.lineWidth = Math.max(startWidth, endWidth) + 10;
  context.shadowColor = glowColor;
  context.shadowBlur = 24;
  context.stroke();

  const core = context.createLinearGradient(startX, startY, endX, endY);
  core.addColorStop(
    0,
    reflected
      ? `rgba(177, 248, 255, ${0.9 * fadedIntensity})`
      : `rgba(255, 246, 205, ${0.9 * fadedIntensity})`
  );
  core.addColorStop(0.55, `rgba(255, 255, 255, ${0.62 * fadedIntensity})`);
  core.addColorStop(
    1,
    reflected
      ? `rgba(188, 251, 255, ${0.28 * fadedIntensity})`
      : `rgba(255, 241, 190, ${0.28 * fadedIntensity})`
  );
  context.globalAlpha = 1;
  context.strokeStyle = core;
  context.lineWidth = 1.15;
  context.shadowColor = reflected ? "#9df4ff" : "#fff4c9";
  context.shadowBlur = 8;
  context.stroke();

  context.globalAlpha = 0.48 * fadedIntensity;
  context.strokeStyle = "#ffffff";
  context.lineWidth = 0.65;
  context.shadowBlur = 4;
  context.stroke();
  context.restore();
}

function getRayWidthScale(rayPath) {
  const apertureRatio = apertureWidth / APERTURE_GEOMETRY.maxWidth;
  const shutterRatio = shutterOpening / SHUTTER_GEOMETRY.maxOpening;
  const apertureScale = 0.62 + 0.38 * apertureRatio;
  let shutterScale = 0.4 + 0.6 * shutterRatio;

  if (!rayPath.shutterPassed) {
    shutterScale *= 0.78;
  } else if (rayPath.shutterPoint && shutterOpening > 0) {
    const edgeDistance = shutterOpening / 2
      - Math.abs(rayPath.shutterPoint.x - SHUTTER_GEOMETRY.centerX);
    const edgeScale = 0.78 + 0.22 * Math.max(0, Math.min(1, edgeDistance / 18));
    shutterScale *= edgeScale;
  }

  return apertureScale * shutterScale * (rayPath.aperturePassed ? 1 : 0.78);
}

function drawBeamParticles(segment, intensity, reflected, pathIndex, segmentIndex, widthScale) {
  const deltaX = segment.end.x - segment.start.x;
  const deltaY = segment.end.y - segment.start.y;
  const length = Math.hypot(deltaX, deltaY);
  if (length < 30) {
    return;
  }

  const particleCount = Math.min(6, Math.max(2, Math.floor(length / 85)));
  const perpendicularX = -deltaY / length;
  const perpendicularY = deltaX / length;
  const coreColor = reflected ? "224, 253, 255" : "255, 255, 241";
  const particleColor = reflected ? "71, 220, 255" : "255, 210, 116";
  const sizeScale = 0.65 + widthScale * 0.35;

  context.save();
  context.globalCompositeOperation = "lighter";
  for (let particleIndex = 0; particleIndex < particleCount; particleIndex += 1) {
    const progress = (
      animationTime * 0.24
      + particleIndex / particleCount
      + pathIndex * 0.13
      + segmentIndex * 0.19
    ) % 1;
    const flicker = (Math.sin(animationTime * 5 + particleIndex * 2.3 + pathIndex) + 1) / 2;
    const offset = Math.sin(animationTime * 2.7 + particleIndex + segmentIndex) * 0.55;
    const x = segment.start.x + deltaX * progress + perpendicularX * offset;
    const y = segment.start.y + deltaY * progress + perpendicularY * offset;
    const particleIntensity = intensity * (0.78 + flicker * 0.22) * (1 - progress * 0.3);
    const particleRadius = (0.9 + flicker * 0.7) * sizeScale;
    const glowRadius = particleRadius * 4.5;
    const particle = context.createRadialGradient(x, y, 0, x, y, glowRadius);
    particle.addColorStop(0, `rgba(${coreColor}, ${0.9 * particleIntensity})`);
    particle.addColorStop(0.3, `rgba(${particleColor}, ${0.42 * particleIntensity})`);
    particle.addColorStop(1, `rgba(${particleColor}, 0)`);
    context.fillStyle = particle;
    context.fillRect(x - glowRadius, y - glowRadius, glowRadius * 2, glowRadius * 2);
  }
  context.restore();
}

function drawLightFlare(x, y, radius, intensity, reflected) {
  const centerColor = reflected ? "224, 253, 255" : "255, 255, 241";
  const haloColor = reflected ? "71, 220, 255" : "255, 210, 116";
  const flare = context.createRadialGradient(x, y, 1, x, y, radius);
  flare.addColorStop(0, `rgba(${centerColor}, ${0.92 * intensity})`);
  flare.addColorStop(0.12, `rgba(${centerColor}, ${0.68 * intensity})`);
  flare.addColorStop(0.38, `rgba(${haloColor}, ${0.28 * intensity})`);
  flare.addColorStop(1, `rgba(${haloColor}, 0)`);

  context.save();
  context.globalCompositeOperation = "lighter";
  context.fillStyle = flare;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  context.restore();
}

function drawBeamShimmer(segment, intensity, reflected, phase) {
  if (Math.hypot(
    segment.end.x - segment.start.x,
    segment.end.y - segment.start.y
  ) < 28) {
    return;
  }

  context.save();
  context.globalCompositeOperation = "lighter";
  context.globalAlpha = 0.22 * intensity;
  context.lineCap = "round";
  context.setLineDash([5, 23]);
  context.lineDashOffset = -(animationTime * 38 + phase);
  context.strokeStyle = reflected ? "#e5fcff" : "#fff3ca";
  context.lineWidth = 1.1;
  context.beginPath();
  context.moveTo(segment.start.x, segment.start.y);
  context.lineTo(segment.end.x, segment.end.y);
  context.stroke();
  context.restore();
}

function drawLightRays(path) {
  path.paths.forEach((rayPath, pathIndex) => {
    const sourceIndex = rayPath.sourceIndex;
    const centerRayIndex = Math.floor(LIGHT_RAY_OFFSETS.length / 2);
    const rayStrength = rayPath.rayIndex === centerRayIndex
      ? (sourceIndex === 0 ? 1 : 0.68)
      : (sourceIndex === 0 ? 0.48 : 0.34);
    const widthScale = getRayWidthScale(rayPath);
    rayPath.segments.forEach((segment, segmentIndex) => {
      const pulse = 0.82
        + 0.18 * (
          (
            Math.sin(
              animationTime * 3.2
                + sourceIndex * 1.7
                + rayPath.rayIndex * 1.1
                + segmentIndex * 0.8
            ) + 1
          ) / 2
        );
      const intensity = rayStrength * pulse;
      drawRayBeam(
        segment.start.x,
        segment.start.y,
        segment.end.x,
        segment.end.y,
        (segment.reflected ? 3 : rayPath.rayIndex === centerRayIndex ? 12 : 6) * widthScale,
        (segment.reflected ? 8 : 3) * widthScale,
        intensity,
        segment.reflected
      );
      if (rayPath.rayIndex === centerRayIndex) {
        drawBeamShimmer(
          segment,
          intensity,
          segment.reflected,
          sourceIndex * 12 + segmentIndex * 7
        );
      }
      drawBeamParticles(
        segment,
        intensity,
        segment.reflected,
        pathIndex,
        segmentIndex,
        widthScale
      );
      drawLightFlare(
        segment.end.x,
        segment.end.y,
        (segment.reflected ? 17 : 19) * (0.82 + intensity * 0.22),
        intensity,
        segment.reflected
      );
    });
    if (rayPath.aperturePassed && rayPath.aperturePoint) {
      drawLightFlare(
        rayPath.aperturePoint.x,
        rayPath.aperturePoint.y,
        5 + rayStrength * 2,
        rayStrength * 0.62,
        false
      );
    }
  });
}

function distanceToRaySegment(x, y, path) {
  const rayX = path.targetX - path.hitX;
  const rayY = path.targetY - path.hitY;
  const lengthSquared = rayX * rayX + rayY * rayY;
  const projection = ((x - path.hitX) * rayX + (y - path.hitY) * rayY) / lengthSquared;
  const amount = Math.max(0, Math.min(1, projection));
  const closestX = path.hitX + rayX * amount;
  const closestY = path.hitY + rayY * amount;
  return Math.hypot(x - closestX, y - closestY);
}

function updateReceiverStates(path, deltaTime) {
  const newlyActivated = [];
  const activeReceivers = getActiveReceivers();
  for (const receiver of activeReceivers) {
    if (receiver.active) {
      receiver.activationTime += deltaTime;
      continue;
    }

    if (path.receiverRays.length === 0) {
      receiver.charge = Math.max(0, receiver.charge - deltaTime / RECEIVER_CHARGE_DECAY);
      continue;
    }

    const aligned = path.receiverRays.some((ray) => {
      const incidence = ray.reflectedDirection.x * receiver.normalX
        + ray.reflectedDirection.y * receiver.normalY;
      return incidence <= RECEIVER_INCIDENCE_LIMIT
        && distanceToRaySegment(receiver.x, receiver.y, ray) <= receiver.alignmentTolerance;
    });

    if (aligned) {
      receiver.charge = Math.min(1, receiver.charge + deltaTime / RECEIVER_CHARGE_DURATION);
      if (receiver.charge === 1) {
        receiver.active = true;
        receiver.activationTime = 0;
        newlyActivated.push(receiver);
      }
    } else {
      receiver.charge = Math.max(0, receiver.charge - deltaTime / RECEIVER_CHARGE_DECAY);
    }
  }

  if (newlyActivated.length > 0) {
    playReceiverActivationSound();
    const activeCount = activeReceivers.filter((receiver) => receiver.active).length;
    const objectiveMessage = activeCount === activeReceivers.length
      ? "All solar receivers are active. Objective complete."
      : `${activeCount} of ${activeReceivers.length} solar receivers active.`;
    setCanvasStatus(`${newlyActivated.map((receiver) => receiver.label).join(" and ")} activated. ${objectiveMessage} ${getStateMessage()}`);
  }
}

function drawReceivers() {
  for (const receiver of getActiveReceivers()) {
    const color = receiver.active ? "#a9f8ff" : "#47cfe5";
    const pulse = receiver.active
      ? (Math.sin(receiver.activationTime * 5) + 1) / 2
      : receiver.charge;
    const glow = receiver.active ? 18 + pulse * 12 : 10 + receiver.charge * 8;
    const status = receiver.active
      ? "ACTIVE"
      : receiver.charge > 0
        ? `CHARGING ${Math.floor(receiver.charge * 100)}%`
        : "IDLE";

    context.save();
    context.setLineDash([4, 5]);
    context.beginPath();
    context.arc(receiver.x, receiver.y, receiver.activationRadius, 0, Math.PI * 2);
    context.strokeStyle = receiver.active ? "rgba(132, 247, 255, 0.78)" : "rgba(84, 208, 231, 0.3)";
    context.lineWidth = 1;
    context.stroke();
    context.setLineDash([]);

    context.shadowColor = color;
    context.shadowBlur = glow;
    context.beginPath();
    for (let side = 0; side < 6; side += 1) {
      const angle = side * Math.PI / 3 - Math.PI / 6;
      const x = receiver.x + Math.cos(angle) * 12;
      const y = receiver.y + Math.sin(angle) * 12;
      if (side === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }
    context.closePath();
    context.fillStyle = receiver.active ? "rgba(58, 187, 211, 0.9)" : "rgba(10, 38, 53, 0.96)";
    context.fill();
    context.strokeStyle = color;
    context.lineWidth = 1.5;
    context.stroke();

    context.shadowBlur = 0;
    if (receiver.active) {
      const waveProgress = (receiver.activationTime % 1.2) / 1.2;
      context.globalAlpha = 1 - waveProgress;
      context.beginPath();
      context.arc(receiver.x, receiver.y, 13 + waveProgress * 15, 0, Math.PI * 2);
      context.strokeStyle = "#a9f8ff";
      context.lineWidth = 2;
      context.stroke();
      context.globalAlpha = 1;
      context.save();
      context.globalCompositeOperation = "lighter";
      for (let nodeIndex = 0; nodeIndex < 3; nodeIndex += 1) {
        const orbitAngle = receiver.activationTime * 1.25
          + nodeIndex * Math.PI * 2 / 3;
        const orbitRadius = 19 + Math.sin(receiver.activationTime * 2 + nodeIndex) * 1.5;
        const nodeX = receiver.x + Math.cos(orbitAngle) * orbitRadius;
        const nodeY = receiver.y + Math.sin(orbitAngle) * orbitRadius;
        context.globalAlpha = 0.48 + pulse * 0.32;
        context.fillStyle = "#dffeff";
        context.shadowColor = "#8ff4ff";
        context.shadowBlur = 6;
        context.beginPath();
        context.arc(nodeX, nodeY, 1.35, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    } else if (receiver.charge > 0) {
      context.beginPath();
      context.arc(
        receiver.x,
        receiver.y,
        16,
        -Math.PI / 2,
        -Math.PI / 2 + receiver.charge * Math.PI * 2
      );
      context.strokeStyle = "#dffeff";
      context.lineWidth = 2;
      context.stroke();
    }

    context.beginPath();
    context.arc(receiver.x, receiver.y, receiver.active ? 5 : 3, 0, Math.PI * 2);
    context.fillStyle = receiver.active ? "#f0ffff" : "#48d7ed";
    context.fill();

    context.font = "600 9px Segoe UI, Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "top";
    context.fillStyle = receiver.active ? "#dffeff" : "#7bc9d9";
    context.fillText(`${receiver.label}  ${status}`, receiver.x, receiver.y + 25);
    context.restore();
  }
}

function render() {
  context.clearRect(0, 0, width, height);
  context.drawImage(environmentLayer, 0, 0);
  if (currentLevel > 1) {
    context.drawImage(levelTwoEnvironmentLayer, 0, 0);
  }
  context.drawImage(reflectorStandLayer, 0, 0);
  drawAperture();
  getActiveLightSources().forEach(drawSunlightSource);
  for (const reflector of reflectors) {
    drawParabolicReflector(context, reflector);
  }
  drawLightRays(currentLightPath);
  drawColourBarriers();
  drawIceHazards();
  drawShutter();
  drawFrostValves();
  for (const reflector of reflectors) {
    drawRotationHub(context, reflector);
    drawReflectorLabel(reflector);
  }
  if (gameState === GAME_STATES.PLAYING) {
    drawIceMotes();
  }
  drawReceivers();
  drawStateOverlay();
  drawReflectorAngle();
  drawApertureStatus();
  drawShutterStatus();
  drawCollisionStatus();
  drawColourBarrierStateList();
  updateCollisionAnnouncement();
  renderGameHud();
}

function drawReflectorAngle() {
  reflectors.forEach((reflector, index) => {
    const angleDegrees = Number((reflector.angle * 180 / Math.PI).toFixed(1));
    const angleLabel = `${angleDegrees >= 0 ? "+" : ""}${angleDegrees.toFixed(1)}°`;
    const rowY = 54 + index * 23;
    context.fillStyle = "rgba(4, 17, 26, 0.84)";
    context.fillRect(18, rowY, 190, 20);
    context.strokeStyle = index === selectedReflectorIndex
      ? "rgba(131, 242, 255, 0.86)"
      : "rgba(101, 225, 243, 0.42)";
    context.strokeRect(18, rowY, 190, 20);
    context.font = "600 10px Segoe UI, Arial, sans-serif";
    context.fillStyle = "#b5f5ff";
    context.textAlign = "left";
    context.textBaseline = "middle";
    const controls = index === 0 ? "A/D" : "←/→";
    context.fillText(`R${index + 1} ${controls}  ${angleLabel}`, 28, rowY + 10);
  });
}

function drawReflectorLabel(reflector) {
  context.font = "600 9px Segoe UI, Arial, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "top";
  context.fillStyle = reflector === reflectors[selectedReflectorIndex] ? "#b9faff" : "#7bc9d9";
  context.fillText(reflector.label, reflector.centerX, reflector.vertexY + 105);
}

function drawApertureStatus() {
  const percentOpen = Math.round(apertureWidth / APERTURE_GEOMETRY.maxWidth * 100);
  const angleDegrees = Math.round(apertureAngle * 180 / Math.PI);
  context.fillStyle = "rgba(4, 17, 26, 0.84)";
  context.fillRect(18, 100, 220, 20);
  context.strokeStyle = "rgba(101, 225, 243, 0.42)";
  context.strokeRect(18, 100, 220, 20);
  context.font = "600 10px Segoe UI, Arial, sans-serif";
  context.fillStyle = "#b5f5ff";
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(
    `APERTURE ${percentOpen}%  ${angleDegrees}°  ${currentLightPath.aperturePassedPaths}/${currentLightPath.totalRayCount} RAYS`,
    28,
    110
  );
}

function drawShutterStatus() {
  const percentOpen = Math.round(
    shutterOpening / SHUTTER_GEOMETRY.maxOpening * 100
  );
  context.fillStyle = "rgba(4, 17, 26, 0.84)";
  context.fillRect(18, 126, 220, 20);
  context.strokeStyle = "rgba(101, 225, 243, 0.42)";
  context.strokeRect(18, 126, 220, 20);
  context.font = "600 10px Segoe UI, Arial, sans-serif";
  context.fillStyle = "#b5f5ff";
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(
    `SHUTTER ${percentOpen}% OPEN  ${currentLightPath.shutterPassedPaths}/${currentLightPath.totalRayCount} RAYS`,
    28,
    136
  );
}

function drawCollisionStatus() {
  const {
    status,
    blockedRays,
    apertureBlockedRays,
    shutterBlockedRays,
    barrierBlocked,
    frostFractureBlocked,
  } = currentLightPath.collisionState;
  const blockingBarrier = colourBarriers.find((barrier) =>
    currentLightPath.collisionState.blockingBarriers.includes(barrier.id)
  );
  const warningColor = status === "blocked"
    ? blockedRays > 0
      ? blockingBarrier?.color ?? "#ffc17a"
      : "#7bf0ff"
    : status === "warning"
      ? "#7bf0ff"
      : "#b9ffef";
  const message = status === "blocked"
    ? barrierBlocked
      ? `BARRIER BLOCKED ${blockedRays} RAY${blockedRays === 1 ? "" : "S"}`
      : frostFractureBlocked
        ? `FRACTURE BLOCKED ${blockedRays} RAY${blockedRays === 1 ? "" : "S"}`
        : blockedRays > 0
          ? `ICE HAZARD BLOCKED ${blockedRays} RAY${blockedRays === 1 ? "" : "S"}`
          : apertureBlockedRays > 0
            ? `APERTURE BLOCKED ${apertureBlockedRays} RAY${apertureBlockedRays === 1 ? "" : "S"}`
            : `SHUTTER BLOCKED ${shutterBlockedRays} RAY${shutterBlockedRays === 1 ? "" : "S"}`
    : status === "warning"
      ? "WARNING  HAZARD NEAR LIGHT PATH"
      : "LIGHT PATH CLEAR";

  context.fillStyle = "rgba(4, 17, 26, 0.84)";
  context.fillRect(18, 180, 250, 22);
  context.strokeStyle = warningColor;
  context.strokeRect(18, 180, 250, 22);
  context.font = "700 9px Segoe UI, Arial, sans-serif";
  context.fillStyle = warningColor;
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(message, 28, 191);
}

function drawColourBarrierStateList() {
  if (currentLevel === 1) {
    return;
  }

  context.fillStyle = "rgba(4, 17, 26, 0.84)";
  context.fillRect(18, 232, 250, 20);
  context.strokeStyle = "rgba(101, 225, 243, 0.42)";
  context.strokeRect(18, 232, 250, 20);
  context.font = "700 7px Segoe UI, Arial, sans-serif";
  context.textAlign = "left";
  context.textBaseline = "middle";

  let x = 25;
  for (const barrier of colourBarriers) {
    const colorName = barrier.label.split(" ")[0];
    const stateLabel = `${colorName} ${barrier.active ? "ACTIVE" : "INACTIVE"}`;
    context.fillStyle = barrier.active ? barrier.color : "#8faab3";
    context.fillRect(x, 239, 6, 6);
    context.fillText(stateLabel, x + 10, 242);
    x += context.measureText(stateLabel).width + 18;
  }
}

function getEnergyWarningMessage() {
  if (energy <= 0) {
    return "Energy depleted. Energy remains at zero.";
  }
  if (energy <= LOW_ENERGY_THRESHOLD) {
    return `Low energy warning. ${Math.ceil(energy)}% remaining.`;
  }
  return "";
}

function setCanvasStatus(message) {
  const warning = getEnergyWarningMessage();
  canvasStatus.textContent = warning ? `${message} ${warning}` : message;
}

function updateCollisionAnnouncement() {
  if (gameState !== GAME_STATES.PLAYING) {
    return;
  }

  const {
    status,
    blockedRays,
    apertureBlockedRays,
    shutterBlockedRays,
    barrierBlocked,
    frostFractureBlocked,
  } = currentLightPath.collisionState;
  const collisionType = barrierBlocked
    ? "barrier"
    : frostFractureBlocked
      ? "fracture"
      : blockedRays > 0
        ? "hazard"
        : apertureBlockedRays > 0
          ? "aperture"
          : "shutter";
  const announcement = `${status === "blocked" ? collisionType : "clear"}:${activeBarrierPhaseIndex}`;
  if (announcement === lastCollisionAnnouncement) {
    return;
  }

  lastCollisionAnnouncement = announcement;
  const phaseName = COLOUR_BARRIER_LAYOUT[activeBarrierPhaseIndex].label.replace(" BARRIER", "");
  const phasePrefix = currentLevel === 1 ? "" : `Active barrier phase ${phaseName}. `;
  if (status === "blocked") {
    const source = barrierBlocked
      ? "Colour barrier"
      : frostFractureBlocked
        ? "Frost fracture"
        : blockedRays > 0
          ? "Ice hazard"
          : apertureBlockedRays > 0
            ? "Aperture"
            : "Shutter";
    const blockedCount = collisionType === "aperture"
      ? apertureBlockedRays
      : collisionType === "shutter"
        ? shutterBlockedRays
        : blockedRays;
    const rayLabel = blockedCount === 1 ? "light ray" : "light rays";
    setCanvasStatus(`${phasePrefix}${source} blocked ${blockedCount} ${rayLabel}. ${getStateMessage()}`);
  } else if (status === "warning") {
    setCanvasStatus(`${phasePrefix}A hazard is near the light path. ${getStateMessage()}`);
  } else {
    setCanvasStatus(`${phasePrefix}Light path clear. ${getStateMessage()}`);
  }
}

function runGameLoop(timestamp) {
  animationFrameId = null;
  if (gameState !== GAME_STATES.PLAYING || tutorialDialog.open) {
    previousFrameTime = null;
    return;
  }

  const deltaTime = previousFrameTime === null
    ? 0
    : Math.min((timestamp - previousFrameTime) / 1000, 0.05);
  previousFrameTime = timestamp;
  update(deltaTime);
  render();
  animationFrameId = requestAnimationFrame(runGameLoop);
}

function startGameLoop() {
  if (gameState === GAME_STATES.PLAYING && animationFrameId === null) {
    previousFrameTime = null;
    animationFrameId = requestAnimationFrame(runGameLoop);
  }
}

function clearHeldControls() {
  for (const reflector of reflectors) {
    reflector.rotationInput.left = false;
    reflector.rotationInput.right = false;
  }
  for (const valve of frostValves) {
    valve.rotationInput.left = false;
    valve.rotationInput.right = false;
  }
  apertureRotationInput.left = false;
  apertureRotationInput.right = false;
}

function stopGameLoop() {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  previousFrameTime = null;
  clearHeldControls();
}

function drawCenteredText(text, y, font, color) {
  context.font = font;
  context.fillStyle = color;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, width / 2, y);
}

function drawStateOverlay() {
  if (gameState === GAME_STATES.MENU) {
    return;
  }
  if (gameState === GAME_STATES.PLAYING) {
    context.fillStyle = "rgba(4, 17, 26, 0.78)";
    context.fillRect(18, 18, 112, 28);
    context.strokeStyle = "rgba(101, 225, 243, 0.42)";
    context.strokeRect(18, 18, 112, 28);
    context.font = "600 12px Segoe UI, Arial, sans-serif";
    context.fillStyle = "#b5f5ff";
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.fillText(`LEVEL ${String(currentLevel).padStart(2, "0")}`, 30, 32);
    context.textAlign = "right";
    context.fillStyle = "rgba(198, 239, 247, 0.76)";
    context.font = "600 8px Segoe UI, Arial, sans-serif";
    const controls = currentLevel === 1
      ? "TUTORIAL  A/D + ←/→ AIM  •  ROUTE LIGHT TO SOLAR 01  •  ESC PAUSE"
      : "↑/↓ SIZE • Q/E APERTURE • S SHUTTER • [/] OPEN • Z/X V1 • C/V V2 • A/D R1 • ←/→ R2 • 1/2 SELECT • ESC PAUSE";
    context.fillText(controls, width - 120, 32);
    return;
  }

  context.fillStyle = "rgba(2, 9, 16, 0.7)";
  context.fillRect(0, 0, width, height);

  const panelWidth = 500;
  const panelHeight = 210;
  const panelX = (width - panelWidth) / 2;
  const panelY = (height - panelHeight) / 2;
  context.beginPath();
  context.roundRect(panelX, panelY, panelWidth, panelHeight, 8);
  context.fillStyle = "rgba(5, 20, 31, 0.94)";
  context.fill();
  context.strokeStyle = "rgba(83, 223, 246, 0.76)";
  context.lineWidth = 1.5;
  context.stroke();

  context.fillStyle = "#54dff4";
  context.fillRect(panelX + 28, panelY + 27, panelWidth - 56, 2);

  const overlays = {
    [GAME_STATES.PAUSED]: {
      title: "SYSTEM PAUSED",
      subtitle: `LEVEL ${String(currentLevel).padStart(2, "0")}  //  ${getCurrentLevelConfiguration().name.toUpperCase()}`,
      controls: "ESC / ENTER / SPACE  RESUME     •     M  MAIN MENU",
    },
    [GAME_STATES.VICTORY]: {
      title: "VAULT SECURED",
      subtitle: `LEVEL ${String(currentLevel).padStart(2, "0")}  //  ALL CRYOGENIC SECTORS COMPLETE`,
      controls: "R  PLAY AGAIN     •     M  MAIN MENU",
    },
    [GAME_STATES.GAME_OVER]: {
      title: "CRYO FAILURE",
      subtitle: `LEVEL ${String(currentLevel).padStart(2, "0")}  //  LIFE SUPPORT SYSTEMS OFFLINE`,
      controls: "R  RETRY     •     M  MAIN MENU",
    },
    [GAME_STATES.LEVEL_TRANSITION]: {
      title: "LEVEL COMPLETE",
      subtitle: `LEVEL ${String(currentLevel).padStart(2, "0")}  //  ${getCurrentLevelConfiguration().name.toUpperCase()}`,
      controls: "ENTER / SPACE  NEXT LEVEL     •     M  MAIN MENU",
    },
  };
  const overlay = overlays[gameState];
  drawCenteredText(overlay.title, panelY + 78, "600 26px Segoe UI, Arial, sans-serif", "#e7fbff");
  drawCenteredText(overlay.subtitle, panelY + 119, "12px Segoe UI, Arial, sans-serif", "#83d9e8");
  drawCenteredText(overlay.controls, panelY + 166, "600 12px Segoe UI, Arial, sans-serif", "#d4faff");
}

function setGameState(nextState) {
  if (!Object.values(GAME_STATES).includes(nextState)) {
    throw new RangeError(`Unknown game state: ${nextState}`);
  }
  if (!ALLOWED_TRANSITIONS[gameState].includes(nextState)) {
    throw new Error(`Cannot transition from "${gameState}" to "${nextState}".`);
  }

  if (nextState !== GAME_STATES.PLAYING) {
    stopGameLoop();
  }

  gameState = nextState;
  canvas.dataset.state = gameState;
  setCanvasStatus(getStateMessage());
  renderLevelOneObjectives();
  renderLevelTwoObjectives();
  renderLevelCompletion();
  renderGameResultScreen();
  renderMainMenu();
  renderLevelMenu();
  render();
  if (gameState === GAME_STATES.PLAYING) {
    startGameLoop();
  }
}

function startGame(level = 1) {
  if (![GAME_STATES.MENU, GAME_STATES.VICTORY, GAME_STATES.GAME_OVER].includes(gameState)) {
    throw new Error(`Cannot start a new game from "${gameState}".`);
  }
  if (!Number.isSafeInteger(level) || level < 1 || level > highestUnlockedLevel) {
    throw new RangeError(`Level ${level} is not unlocked.`);
  }
  currentLevel = level;
  const levelConfiguration = getCurrentLevelConfiguration();
  resetLevelOneObjectives();
  resetLevelTwoObjectiveTracking();
  lastCollisionAnnouncement = null;
  activeBarrierPhaseIndex = 0;
  barrierPhaseElapsed = 0;
  colourBarriers.forEach((barrier, index) => {
    barrier.targetActive = levelConfiguration.energyManagement
      && index === activeBarrierPhaseIndex;
    barrier.activation = Number(barrier.targetActive);
    barrier.active = barrier.targetActive;
  });
  energy = ENERGY_CAPACITY;
  totalEnergyConsumed = 0;
  lastEnergyWarning = "normal";
  apertureWidth = levelConfiguration.apertureWidth;
  apertureAngle = 0;
  targetApertureAngle = 0;
  apertureRotationInput.left = false;
  apertureRotationInput.right = false;
  shutterOpening = levelConfiguration.shutterOpening;
  targetShutterOpening = shutterOpening;
  selectedReflectorIndex = 0;
  for (const reflector of reflectors) {
    reflector.angle = 0;
    reflector.targetAngle = 0;
  }
  for (const valve of frostValves) {
    valve.angle = 0;
    valve.targetAngle = 0;
    valve.rotationInput.left = false;
    valve.rotationInput.right = false;
  }
  for (const receiver of receivers) {
    receiver.charge = 0;
    receiver.active = false;
    receiver.activationTime = 0;
  }
  currentLightPath = calculateLightPath();
  canvas.focus();
  setGameState(GAME_STATES.PLAYING);
  if (currentLevel === 1) {
    openLevelOneTutorial();
  }
}

function pauseGame() {
  setGameState(GAME_STATES.PAUSED);
  resumeGameButton.focus();
}

function resumeGame() {
  setGameState(GAME_STATES.PLAYING);
  canvas.focus();
}

function completeLevel() {
  if (gameState !== GAME_STATES.PLAYING) {
    throw new Error(`Cannot complete a level from "${gameState}".`);
  }
  if (currentLevel === MAX_LEVEL) {
    winGame();
    return;
  }
  saveUnlockedLevel(currentLevel + 1);
  setGameState(GAME_STATES.LEVEL_TRANSITION);
  if (currentLevel === 1) {
    continueLevelTwoButton.focus();
  }
}

function advanceLevel() {
  if (gameState !== GAME_STATES.LEVEL_TRANSITION || currentLevel !== 1
    || highestUnlockedLevel < 2) {
    throw new Error(`Cannot advance to the next level from "${gameState}".`);
  }
  currentLevel = 2;
  const levelConfiguration = getCurrentLevelConfiguration();
  resetLevelTwoObjectiveTracking();
  activeBarrierPhaseIndex = 0;
  barrierPhaseElapsed = 0;
  energy = ENERGY_CAPACITY;
  totalEnergyConsumed = 0;
  lastEnergyWarning = "normal";
  colourBarriers.forEach((barrier, index) => {
    barrier.targetActive = index === activeBarrierPhaseIndex;
    barrier.activation = Number(barrier.targetActive);
    barrier.active = barrier.targetActive;
  });
  apertureWidth = levelConfiguration.apertureWidth;
  apertureAngle = 0;
  targetApertureAngle = 0;
  shutterOpening = levelConfiguration.shutterOpening;
  targetShutterOpening = shutterOpening;
  selectedReflectorIndex = 0;
  for (const reflector of reflectors) {
    reflector.angle = 0;
    reflector.targetAngle = 0;
  }
  for (const valve of frostValves) {
    valve.angle = 0;
    valve.targetAngle = 0;
  }
  for (const receiver of receivers) {
    receiver.charge = 0;
    receiver.active = false;
    receiver.activationTime = 0;
  }
  currentLightPath = calculateLightPath();
  lastCollisionAnnouncement = null;
  canvas.focus();
  setGameState(GAME_STATES.PLAYING);
}

function winGame() {
  setGameState(GAME_STATES.VICTORY);
  playVictorySound();
  restartGameButton.focus();
}

function endGame() {
  setGameState(GAME_STATES.GAME_OVER);
  playGameOverSound();
  restartGameButton.focus();
}

function returnToMenu() {
  menuScreen = "home";
  setGameState(GAME_STATES.MENU);
  playButton.focus();
}

function adjustAperture(direction) {
  const { minWidth, maxWidth, adjustmentStep } = APERTURE_GEOMETRY;
  const nextWidth = Math.max(
    minWidth,
    Math.min(maxWidth, apertureWidth + direction * adjustmentStep)
  );
  if (nextWidth === apertureWidth) {
    return;
  }

  apertureWidth = nextWidth;
  currentLightPath = calculateLightPath();
  const percentOpen = Math.round(apertureWidth / maxWidth * 100);
  setCanvasStatus(`Aperture ${percentOpen}% open; ${currentLightPath.aperturePassedPaths} of ${currentLightPath.totalRayCount} light rays pass. ${getStateMessage()}`);
  render();
}

function updateShutterStatusMessage() {
  const percentOpen = Math.round(
    targetShutterOpening / SHUTTER_GEOMETRY.maxOpening * 100
  );
  setCanvasStatus(`Shutter opening target ${percentOpen}%. ${getStateMessage()}`);
  render();
}

function toggleShutter() {
  targetShutterOpening = targetShutterOpening > 0
    ? SHUTTER_GEOMETRY.defaultOpening
    : SHUTTER_GEOMETRY.maxOpening;
  updateShutterStatusMessage();
}

function adjustShutter(direction) {
  const nextOpening = Math.max(
    SHUTTER_GEOMETRY.defaultOpening,
    Math.min(
      SHUTTER_GEOMETRY.maxOpening,
      targetShutterOpening + direction * SHUTTER_GEOMETRY.adjustmentStep
    )
  );
  if (nextOpening === targetShutterOpening) {
    return;
  }

  targetShutterOpening = nextOpening;
  updateShutterStatusMessage();
}

function selectReflector(index) {
  selectedReflectorIndex = index;
  const reflector = reflectors[index];
  if (gameState === GAME_STATES.PLAYING) {
    setCanvasStatus(`${reflector.label} selected. ${getStateMessage()}`);
  }
  render();
}

function handleKeyDown(event) {
  if (event.target instanceof HTMLInputElement && event.target.type === "range") {
    return;
  }
  const key = event.key.toLowerCase();
  if (instructionsDialog.open || creditsDialog.open) {
    if (key === "escape") {
      event.preventDefault();
      (instructionsDialog.open ? instructionsDialog : creditsDialog).close();
    }
    return;
  }
  if (tutorialDialog.open) {
    if (key === "escape") {
      event.preventDefault();
      closeLevelOneTutorial();
    }
    return;
  }
  if (event.target instanceof HTMLButtonElement && (key === "enter" || key === " ")) {
    return;
  }
  const rotationControl = REFLECTOR_ROTATION_KEYS[key];
  const frostValveControl = currentLevel === 1 ? null : FROST_VALVE_ROTATION_KEYS[key];
  const apertureRotationDirection = APERTURE_ROTATION_KEYS[key];
  const shutterAdjustment = SHUTTER_ADJUSTMENT_KEYS[key];
  const apertureDirection = key === "arrowup" ? 1 : key === "arrowdown" ? -1 : 0;
  const isSelectionKey = key === "1" || key === "2";
  const isGameControlKey = isSelectionKey || Boolean(rotationControl) || Boolean(frostValveControl)
    || Boolean(apertureRotationDirection) || apertureDirection !== 0
    || key === "s" || typeof shutterAdjustment === "number";
  if (event.target instanceof HTMLButtonElement && isGameControlKey) {
    return;
  }
  const isActionKey = key === "enter" || key === " " || key === "escape" || key === "r"
    || key === "m" || isGameControlKey;
  if (isActionKey) {
    event.preventDefault();
    void activateAudio();
  }

  if (gameState === GAME_STATES.PLAYING && apertureDirection !== 0) {
    adjustAperture(apertureDirection);
  } else if (gameState === GAME_STATES.PLAYING && apertureRotationDirection) {
    apertureRotationInput[apertureRotationDirection] = true;
  } else if (gameState === GAME_STATES.PLAYING && frostValveControl) {
    selectReflector(frostValveControl.valveIndex);
    frostValves[frostValveControl.valveIndex].rotationInput[frostValveControl.direction] = true;
    playReflectorMovementSound();
  } else if (gameState === GAME_STATES.PLAYING && key === "s" && !event.repeat) {
    toggleShutter();
  } else if (gameState === GAME_STATES.PLAYING && typeof shutterAdjustment === "number") {
    adjustShutter(shutterAdjustment);
  } else if (gameState === GAME_STATES.PLAYING && rotationControl) {
    selectReflector(rotationControl.reflectorIndex);
    reflectors[rotationControl.reflectorIndex].rotationInput[rotationControl.direction] = true;
    playReflectorMovementSound();
  } else if (gameState === GAME_STATES.PLAYING && isSelectionKey) {
    selectReflector(Number(key) - 1);
  } else if (gameState === GAME_STATES.MENU && (key === "enter" || key === " ")) {
    if (menuScreen === "home") {
      showLevelSelection();
    } else {
      startGame(1);
    }
  } else if (gameState === GAME_STATES.MENU && key === "escape" && menuScreen === "levels") {
    showMainMenu();
  } else if (gameState === GAME_STATES.PLAYING && key === "escape") {
    pauseGame();
  } else if (gameState === GAME_STATES.PAUSED) {
    if (key === "enter" || key === " " || key === "escape") {
      resumeGame();
    } else if (key === "m") {
      returnToMenu();
    }
  } else if (gameState === GAME_STATES.LEVEL_TRANSITION && (key === "enter" || key === " ")) {
    advanceLevel();
  } else if (gameState === GAME_STATES.LEVEL_TRANSITION && key === "m") {
    returnToMenu();
  } else if (gameState === GAME_STATES.VICTORY || gameState === GAME_STATES.GAME_OVER) {
    if (key === "r") {
      startGame(currentLevel);
    } else if (key === "m") {
      returnToMenu();
    }
  }
}

function handleKeyUp(event) {
  const key = event.key.toLowerCase();
  const rotationControl = REFLECTOR_ROTATION_KEYS[key];
  const frostValveControl = FROST_VALVE_ROTATION_KEYS[key];
  const apertureRotationDirection = APERTURE_ROTATION_KEYS[key];
  if (rotationControl) {
    reflectors[rotationControl.reflectorIndex].rotationInput[rotationControl.direction] = false;
  }
  if (apertureRotationDirection) {
    apertureRotationInput[apertureRotationDirection] = false;
  }
  if (frostValveControl) {
    frostValves[frostValveControl.valveIndex]
      .rotationInput[frostValveControl.direction] = false;
  }
}

function handlePointerMove(event) {
  if (gameState !== GAME_STATES.PLAYING || event.isPrimary === false) {
    return;
  }

  const bounds = canvas.getBoundingClientRect();
  const pointerX = (event.clientX - bounds.left) * width / bounds.width;
  const pointerY = (event.clientY - bounds.top) * height / bounds.height;
  const reflector = reflectors[selectedReflectorIndex];
  const horizontalOffset = pointerX - reflector.centerX;
  const verticalOffset = reflector.vertexY - pointerY;
  const angle = Math.hypot(horizontalOffset, verticalOffset) < 1
    ? 0
    : Math.atan2(horizontalOffset, verticalOffset);
  const targetAngle = Math.max(reflector.minAngle, Math.min(reflector.maxAngle, angle));
  const moved = Math.abs(targetAngle - reflector.targetAngle) > 0.025;
  reflector.targetAngle = targetAngle;
  if (moved) {
    playReflectorMovementSound();
  }
}

function handlePointerDown(event) {
  if (gameState !== GAME_STATES.PLAYING || event.button !== 0 || event.isPrimary === false) {
    return;
  }

  canvas.focus();
  if (canvas.setPointerCapture && event.isTrusted) {
    canvas.setPointerCapture(event.pointerId);
  }

  const bounds = canvas.getBoundingClientRect();
  const pointerX = (event.clientX - bounds.left) * width / bounds.width;
  const pointerY = (event.clientY - bounds.top) * height / bounds.height;
  const nearestReflector = reflectors.reduce((nearest, reflector, index) => {
    const distance = Math.hypot(pointerX - reflector.centerX, pointerY - reflector.vertexY);
    return distance < nearest.distance ? { index, distance, radius: reflector.halfWidth + 24 } : nearest;
  }, { index: 0, distance: Infinity, radius: 0 });
  if (nearestReflector.distance <= nearestReflector.radius) {
    selectReflector(nearestReflector.index);
  }
  handlePointerMove(event);
}

function handlePointerEnd(event) {
  if (canvas.hasPointerCapture && canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
}

function handleApertureWheel(event) {
  if (gameState !== GAME_STATES.PLAYING || event.deltaY === 0) {
    return;
  }

  const bounds = canvas.getBoundingClientRect();
  const pointerX = (event.clientX - bounds.left) * width / bounds.width;
  const pointerY = (event.clientY - bounds.top) * height / bounds.height;
  const withinAperture = Math.abs(pointerX - APERTURE_GEOMETRY.centerX)
      <= APERTURE_GEOMETRY.maxWidth / 2 + 12
    && Math.abs(pointerY - APERTURE_GEOMETRY.y)
      <= APERTURE_GEOMETRY.frameHeight / 2 + 16;
  if (!withinAperture) {
    return;
  }

  event.preventDefault();
  adjustAperture(event.deltaY < 0 ? 1 : -1);
}

document.addEventListener("click", handleAudioButtonClick, true);
musicVolumeControl.addEventListener("input", updateAudioVolumes);
effectsVolumeControl.addEventListener("input", updateAudioVolumes);
window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);
window.addEventListener("blur", clearHeldControls);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearHeldControls();
  }
});
restartGameButton.addEventListener("click", () => startGame(currentLevel));
resultMainMenuButton.addEventListener("click", returnToMenu);
pauseGameButton.addEventListener("click", pauseGame);
resumeGameButton.addEventListener("click", resumeGame);
pauseMainMenuButton.addEventListener("click", returnToMenu);
playButton.addEventListener("click", showLevelSelection);
instructionsButton.addEventListener("click", () => instructionsDialog.showModal());
creditsButton.addEventListener("click", () => creditsDialog.showModal());
closeInstructionsButton.addEventListener("click", () => instructionsDialog.close());
closeCreditsButton.addEventListener("click", () => creditsDialog.close());
instructionsDialog.addEventListener("close", () => instructionsButton.focus());
creditsDialog.addEventListener("close", () => creditsButton.focus());
backToMainMenuButton.addEventListener("click", showMainMenu);
tutorialNextButton.addEventListener("click", advanceTutorial);
tutorialBackButton.addEventListener("click", goBackTutorial);
tutorialSkipButton.addEventListener("click", closeLevelOneTutorial);
startLevelOneButton.addEventListener("click", () => startGame(1));
startLevelTwoButton.addEventListener("click", () => startGame(2));
continueLevelTwoButton.addEventListener("click", advanceLevel);
tutorialDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeLevelOneTutorial();
});
canvas.addEventListener("pointermove", handlePointerMove);
canvas.addEventListener("pointerdown", handlePointerDown);
canvas.addEventListener("pointerup", handlePointerEnd);
canvas.addEventListener("pointercancel", handlePointerEnd);
canvas.addEventListener("wheel", handleApertureWheel, { passive: false });
window.CryoCatoptricGame = Object.freeze({
  states: GAME_STATES,
  getState: () => gameState,
  getLevel: () => currentLevel,
  getProgressState: () => ({
    currentLevel,
    highestUnlockedLevel,
    persistenceError: levelProgressPersistenceError,
  }),
  getEnergyState: () => ({
    current: energy,
    capacity: ENERGY_CAPACITY,
    percent: Math.round(energy / ENERGY_CAPACITY * 100),
    consumed: totalEnergyConsumed,
    drainRate: getEnergyDrainRate(),
    low: energy > 0 && energy <= LOW_ENERGY_THRESHOLD,
    depleted: energy <= 0,
  }),
  getReflectors: () => reflectors.map(({ id, angle, targetAngle, minAngle, maxAngle }) => ({
    id,
    angle,
    targetAngle,
    minAngle,
    maxAngle,
  })),
  getFrostValves: () => (currentLevel === 1 ? EMPTY_LAYOUT : frostValves).map((valve) => ({
    id: valve.id,
    reflectorId: valve.reflectorId,
    angle: valve.angle,
    targetAngle: valve.targetAngle,
    minAngle: valve.minAngle,
    maxAngle: valve.maxAngle,
    controls: valve.controls,
    flowing: isFrostValveFlowing(valve),
  })),
  getIceObstacleStates: () => getActiveIceObstacles().map((obstacle) => ({
    id: obstacle.id,
    x: obstacle.x,
    y: obstacle.y,
    radius: obstacle.radius,
    warningRadius: obstacle.warningRadius,
    blockingRays: currentLightPath.obstacleHits.filter((hit) => hit.id === obstacle.id).length,
    warning: currentLightPath.obstacleWarnings.includes(obstacle.id),
  })),
  getFrostFractureStates: () => getActiveFrostFractures().map((fracture) => ({
    id: fracture.id,
    x: fracture.x,
    y: fracture.y,
    radius: fracture.radius,
    warningRadius: fracture.warningRadius,
    blockingRays: currentLightPath.obstacleHits.filter((hit) => hit.id === fracture.id).length,
    warning: currentLightPath.obstacleWarnings.includes(fracture.id),
  })),
  getColourBarrierStates: () => getActiveColourBarriers().map((barrier) => ({
    id: barrier.id,
    label: barrier.label,
    color: barrier.color,
    active: barrier.active,
    activation: barrier.activation,
    targetActive: barrier.targetActive,
    blockingRays: currentLightPath.obstacleHits.filter((hit) => hit.id === barrier.id).length,
  })),
  getColourBarrierCycleState: () => {
    if (currentLevel === 1) {
      return {
        enabled: false,
        phase: "DISABLED",
        color: null,
        phaseIndex: null,
        phaseDuration: COLOUR_BARRIER_PHASE_DURATION,
        timeRemaining: 0,
      };
    }

    const phase = COLOUR_BARRIER_LAYOUT[activeBarrierPhaseIndex];
    return {
      enabled: true,
      phase: phase.label.replace(" BARRIER", ""),
      color: phase.color,
      phaseIndex: activeBarrierPhaseIndex,
      phaseDuration: COLOUR_BARRIER_PHASE_DURATION,
      timeRemaining: Math.max(0, COLOUR_BARRIER_PHASE_DURATION - barrierPhaseElapsed),
    };
  },
  getCollisionState: () => ({
    ...currentLightPath.collisionState,
    blockingHazards: [...currentLightPath.collisionState.blockingHazards],
    blockingBarriers: [...currentLightPath.collisionState.blockingBarriers],
    warningHazards: [...currentLightPath.collisionState.warningHazards],
  }),
  getReflectorAngle: (id = reflectors[0].id) => reflectors.find((reflector) => reflector.id === id)?.angle,
  getReflectorTargetAngle: (id = reflectors[0].id) => reflectors.find((reflector) => reflector.id === id)?.targetAngle,
  getApertureState: () => ({
    width: apertureWidth,
    minWidth: APERTURE_GEOMETRY.minWidth,
    maxWidth: APERTURE_GEOMETRY.maxWidth,
    percentOpen: Math.round(apertureWidth / APERTURE_GEOMETRY.maxWidth * 100),
    angle: apertureAngle,
    targetAngle: targetApertureAngle,
    minAngle: APERTURE_GEOMETRY.minAngle,
    maxAngle: APERTURE_GEOMETRY.maxAngle,
    passingRays: currentLightPath.aperturePassedPaths,
  }),
  getShutterState: () => ({
    opening: shutterOpening,
    targetOpening: targetShutterOpening,
    maxOpening: SHUTTER_GEOMETRY.maxOpening,
    percentOpen: Math.round(shutterOpening / SHUTTER_GEOMETRY.maxOpening * 100),
    passingRays: currentLightPath.shutterPassedPaths,
  }),
  selectReflector: (id) => {
    const index = reflectors.findIndex((reflector) => reflector.id === id);
    if (index < 0) {
      throw new RangeError(`Unknown reflector: ${id}`);
    }
    selectReflector(index);
  },
  getLightPath: calculateLightPath,
  getReceiverStatuses: () => getActiveReceivers().map(({ id, active, charge }) => ({
    id,
    active,
    charge,
  })),
  start: startGame,
  pause: pauseGame,
  resume: resumeGame,
  completeLevel,
  advanceLevel,
  win: winGame,
  gameOver: endGame,
  returnToMenu,
});

loadSavedLevelProgress();
canvas.dataset.state = gameState;
setCanvasStatus(levelProgressPersistenceError
  ? `Saved level progress could not be loaded. ${getStateMessage()}`
  : getStateMessage());
renderMainMenu();
renderLevelMenu();
render();
