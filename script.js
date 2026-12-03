const canvas = document.getElementById("game-canvas");
const context = canvas.getContext("2d");
const { width, height } = canvas;
const REFLECTOR_GEOMETRY = Object.freeze({
  centerX: width / 2,
  vertexY: 296,
  rimY: 222,
  halfWidth: 140,
});
const SUNLIGHT_SOURCE = Object.freeze({ x: width / 2, y: 110 });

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

function drawReflectorStand(targetContext) {
  const reflectorContext = targetContext;
  const { centerX, vertexY } = REFLECTOR_GEOMETRY;

  reflectorContext.save();
  reflectorContext.lineCap = "round";
  reflectorContext.lineJoin = "round";

  reflectorContext.beginPath();
  reflectorContext.moveTo(centerX, vertexY + 2);
  reflectorContext.lineTo(centerX, 380);
  reflectorContext.lineTo(centerX - 40, 389);
  reflectorContext.moveTo(centerX, 332);
  reflectorContext.lineTo(centerX - 45, 382);
  reflectorContext.moveTo(centerX, 332);
  reflectorContext.lineTo(centerX + 45, 382);
  reflectorContext.strokeStyle = "#39758a";
  reflectorContext.lineWidth = 10;
  reflectorContext.stroke();
  reflectorContext.strokeStyle = "rgba(106, 231, 247, 0.65)";
  reflectorContext.lineWidth = 2;
  reflectorContext.stroke();

  reflectorContext.beginPath();
  reflectorContext.moveTo(centerX - 55, 382);
  reflectorContext.lineTo(centerX + 55, 382);
  reflectorContext.lineTo(centerX + 68, 397);
  reflectorContext.lineTo(centerX - 68, 397);
  reflectorContext.closePath();
  reflectorContext.fillStyle = "#102b3a";
  reflectorContext.fill();
  reflectorContext.strokeStyle = "rgba(101, 218, 237, 0.72)";
  reflectorContext.lineWidth = 2;
  reflectorContext.stroke();
  reflectorContext.restore();
}

function drawParabolicReflector(targetContext, angle) {
  const reflectorContext = targetContext;
  const { centerX, rimY, vertexY, halfWidth } = REFLECTOR_GEOMETRY;

  reflectorContext.save();
  reflectorContext.translate(centerX, vertexY);
  reflectorContext.rotate(angle);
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

function drawRotationHub(targetContext) {
  const { centerX, vertexY } = REFLECTOR_GEOMETRY;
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

const reflectorStandLayer = document.createElement("canvas");
reflectorStandLayer.width = width;
reflectorStandLayer.height = height;
drawReflectorStand(reflectorStandLayer.getContext("2d"));

const GAME_STATES = Object.freeze({
  MENU: "menu",
  PLAYING: "playing",
  PAUSED: "paused",
  VICTORY: "victory",
  GAME_OVER: "game_over",
  LEVEL_TRANSITION: "level_transition",
});

const MIN_REFLECTOR_ANGLE = -Math.PI / 4;
const MAX_REFLECTOR_ANGLE = Math.PI / 4;
const REFLECTOR_ROTATION_SPEED = Math.PI * 0.75;
const REFLECTOR_SMOOTHING = 14;
const RECEIVER_CHARGE_DURATION = 0.6;
const RECEIVER_CHARGE_DECAY = 0.25;
const RECEIVER_INCIDENCE_LIMIT = -Math.cos(Math.PI / 4);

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
  [GAME_STATES.MENU]: "Main menu. Press Enter or Space to start.",
  [GAME_STATES.PLAYING]: "Use A or D, the arrow keys, or mouse movement to rotate the reflector. Press Escape to pause.",
  [GAME_STATES.PAUSED]: "Game paused. Press Enter or Space to resume, or M for the main menu.",
  [GAME_STATES.VICTORY]: "Victory. Press R to play again, or M for the main menu.",
  [GAME_STATES.GAME_OVER]: "Game over. Press R to retry, or M for the main menu.",
  [GAME_STATES.LEVEL_TRANSITION]: "Level complete. Press Enter or Space to continue.",
});

const canvasStatus = document.getElementById("game-status");
let gameState = GAME_STATES.MENU;
let currentLevel = 1;
let animationFrameId = null;
let previousFrameTime = null;
let animationTime = 0;
let reflectorAngle = 0;
let targetReflectorAngle = 0;
const rotationInput = { left: false, right: false };
const receivers = [
  {
    id: "solar-01",
    label: "SOLAR 01",
    x: 185,
    y: 234,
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
    x: 600,
    y: 367,
    normalX: -1,
    normalY: 0,
    activationRadius: 20,
    alignmentTolerance: 9,
    charge: 0,
    active: false,
    activationTime: 0,
  },
];
let currentLightPath = calculateLightPath();

const iceMotes = Array.from({ length: 22 }, (_, index) => ({
  x: (index * 137 + 59) % width,
  y: (index * 89 + 31) % height,
  drift: 5 + (index % 4) * 3,
  speed: 9 + (index % 5) * 4,
  phase: index * 1.7,
  size: 1 + (index % 3) * 0.45,
}));

function update(deltaTime) {
  if (gameState !== GAME_STATES.PLAYING) {
    return;
  }

  const rotationDirection = Number(rotationInput.right) - Number(rotationInput.left);
  targetReflectorAngle = Math.max(
    MIN_REFLECTOR_ANGLE,
    Math.min(
      MAX_REFLECTOR_ANGLE,
      targetReflectorAngle + rotationDirection * REFLECTOR_ROTATION_SPEED * deltaTime
    )
  );
  const rotationStep = 1 - Math.exp(-REFLECTOR_SMOOTHING * deltaTime);
  reflectorAngle += (targetReflectorAngle - reflectorAngle) * rotationStep;
  if (Math.abs(targetReflectorAngle - reflectorAngle) < 0.0001) {
    reflectorAngle = targetReflectorAngle;
  }

  currentLightPath = calculateLightPath();
  updateReceiverStates(currentLightPath, deltaTime);

  animationTime += deltaTime;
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

function drawIceMotes() {
  context.save();
  for (const mote of iceMotes) {
    const shimmer = 0.35 + (Math.sin(animationTime * 2 + mote.phase) + 1) * 0.2;
    context.globalAlpha = shimmer;
    context.fillStyle = "#b9f5ff";
    context.beginPath();
    context.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawSunlightSource() {
  const pulse = 0.91 + Math.sin(animationTime * 1.6) * 0.09;
  const haloRadius = 82 + pulse * 8;
  const { x, y } = SUNLIGHT_SOURCE;
  const halo = context.createRadialGradient(x, y, 3, x, y, haloRadius);
  halo.addColorStop(0, `rgba(255, 250, 230, ${0.44 * pulse})`);
  halo.addColorStop(0.16, `rgba(255, 225, 169, ${0.2 * pulse})`);
  halo.addColorStop(0.5, `rgba(123, 219, 236, ${0.08 * pulse})`);
  halo.addColorStop(1, "rgba(123, 219, 236, 0)");
  context.fillStyle = halo;
  context.fillRect(x - haloRadius, y - haloRadius, haloRadius * 2, haloRadius * 2);

  context.save();
  context.shadowColor = "#fff0bc";
  context.shadowBlur = 20 + pulse * 8;
  context.fillStyle = "#fff9e8";
  context.beginPath();
  context.arc(x, y, 6 + pulse, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = `rgba(255, 244, 211, ${0.72 * pulse})`;
  context.lineWidth = 1.5;
  context.beginPath();
  context.arc(x, y, 13 + pulse * 2, 0, Math.PI * 2);
  context.stroke();
  context.restore();
}

function calculateLightPath() {
  const { centerX, vertexY, rimY, halfWidth } = REFLECTOR_GEOMETRY;
  const surfaceOffset = -42;
  const surfaceDepth = vertexY - rimY;
  const localHitY = vertexY - (surfaceOffset / halfWidth) ** 2 * surfaceDepth;
  const cosine = Math.cos(reflectorAngle);
  const sine = Math.sin(reflectorAngle);
  const hitX = centerX + surfaceOffset * cosine - (localHitY - vertexY) * sine;
  const hitY = vertexY + surfaceOffset * sine + (localHitY - vertexY) * cosine;

  const incomingX = hitX - SUNLIGHT_SOURCE.x;
  const incomingY = hitY - (SUNLIGHT_SOURCE.y + 10);
  const incomingLength = Math.hypot(incomingX, incomingY);
  const directionX = incomingX / incomingLength;
  const directionY = incomingY / incomingLength;

  const slope = -2 * surfaceDepth * surfaceOffset / halfWidth ** 2;
  const normalLength = Math.hypot(slope, 1);
  const localNormalX = slope / normalLength;
  const localNormalY = -1 / normalLength;
  const normalX = localNormalX * cosine - localNormalY * sine;
  const normalY = localNormalX * sine + localNormalY * cosine;
  const normalDot = directionX * normalX + directionY * normalY;
  const reflectedX = directionX - 2 * normalDot * normalX;
  const reflectedY = directionY - 2 * normalDot * normalY;
  const rayLength = 260;

  return {
    sourceX: SUNLIGHT_SOURCE.x,
    sourceY: SUNLIGHT_SOURCE.y + 10,
    hitX,
    hitY,
    incomingDirection: { x: directionX, y: directionY },
    surfaceNormal: { x: normalX, y: normalY },
    reflectedDirection: { x: reflectedX, y: reflectedY },
    targetX: hitX + reflectedX * rayLength,
    targetY: hitY + reflectedY * rayLength,
  };
}

function drawRayBeam(startX, startY, endX, endY, startWidth, endWidth, intensity, reflected) {
  const deltaX = endX - startX;
  const deltaY = endY - startY;
  const length = Math.hypot(deltaX, deltaY);
  if (length === 0) {
    return;
  }

  const perpendicularX = -deltaY / length;
  const perpendicularY = deltaX / length;
  const startHalfWidth = startWidth / 2;
  const endHalfWidth = endWidth / 2;
  const tint = reflected ? "139, 239, 255" : "255, 237, 191";
  const beam = context.createLinearGradient(startX, startY, endX, endY);
  beam.addColorStop(0, `rgba(${tint}, ${0.08 * intensity})`);
  beam.addColorStop(0.72, `rgba(${tint}, ${0.2 * intensity})`);
  beam.addColorStop(1, `rgba(${tint}, ${0.38 * intensity})`);
  polygon(
    [
      [startX + perpendicularX * startHalfWidth, startY + perpendicularY * startHalfWidth],
      [startX - perpendicularX * startHalfWidth, startY - perpendicularY * startHalfWidth],
      [endX - perpendicularX * endHalfWidth, endY - perpendicularY * endHalfWidth],
      [endX + perpendicularX * endHalfWidth, endY + perpendicularY * endHalfWidth],
    ],
    beam
  );

  context.save();
  context.beginPath();
  context.moveTo(startX, startY);
  context.lineTo(endX, endY);
  context.strokeStyle = reflected
    ? `rgba(225, 251, 255, ${0.82 * intensity})`
    : `rgba(255, 249, 225, ${0.72 * intensity})`;
  context.lineWidth = 1.5;
  context.shadowColor = reflected ? "#69eaff" : "#fff0b8";
  context.shadowBlur = 11;
  context.stroke();
  context.restore();
}

function drawLightFlare(x, y, radius, intensity, reflected) {
  const centerColor = reflected ? "200, 250, 255" : "255, 255, 235";
  const haloColor = reflected ? "88, 220, 246" : "255, 228, 166";
  const flare = context.createRadialGradient(x, y, 1, x, y, radius);
  flare.addColorStop(0, `rgba(${centerColor}, ${0.72 * intensity})`);
  flare.addColorStop(0.18, `rgba(${haloColor}, ${0.3 * intensity})`);
  flare.addColorStop(1, `rgba(${haloColor}, 0)`);
  context.fillStyle = flare;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawLightRays(path) {
  const pulse = 0.88 + (Math.sin(animationTime * 2) + 1) * 0.06;
  drawRayBeam(path.sourceX, path.sourceY, path.hitX, path.hitY, 12, 3, pulse, false);
  drawRayBeam(path.hitX, path.hitY, path.targetX, path.targetY, 3, 11, pulse, true);
  drawLightFlare(path.hitX, path.hitY, 20, pulse, false);
  drawLightFlare(path.targetX, path.targetY, 26, pulse, true);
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
  for (const receiver of receivers) {
    if (receiver.active) {
      receiver.activationTime += deltaTime;
      continue;
    }

    const incidence = path.reflectedDirection.x * receiver.normalX
      + path.reflectedDirection.y * receiver.normalY;
    const aligned = distanceToRaySegment(receiver.x, receiver.y, path) <= receiver.alignmentTolerance
      && incidence <= RECEIVER_INCIDENCE_LIMIT;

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
    const activeCount = receivers.filter((receiver) => receiver.active).length;
    const objectiveMessage = activeCount === receivers.length
      ? "All solar receivers are active. Objective complete."
      : `${activeCount} of ${receivers.length} solar receivers active.`;
    canvasStatus.textContent = `${newlyActivated.map((receiver) => receiver.label).join(" and ")} activated. ${objectiveMessage} ${STATE_MESSAGES[gameState]}`;
  }
}

function drawReceivers() {
  for (const receiver of receivers) {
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
  drawSunlightSource();
  context.drawImage(reflectorStandLayer, 0, 0);
  drawParabolicReflector(context, reflectorAngle);
  drawLightRays(currentLightPath);
  drawRotationHub(context);
  if (gameState === GAME_STATES.PLAYING) {
    drawIceMotes();
  }
  drawReceivers();
  drawStateOverlay();
  drawReflectorAngle();
  drawObjectiveStatus();
}

function drawReflectorAngle() {
  const angleDegrees = Number((reflectorAngle * 180 / Math.PI).toFixed(1));
  const angleLabel = `${angleDegrees >= 0 ? "+" : ""}${angleDegrees.toFixed(1)}°`;
  context.fillStyle = "rgba(4, 17, 26, 0.84)";
  context.fillRect(18, 54, 170, 28);
  context.strokeStyle = "rgba(101, 225, 243, 0.42)";
  context.strokeRect(18, 54, 170, 28);
  context.font = "600 12px Segoe UI, Arial, sans-serif";
  context.fillStyle = "#b5f5ff";
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(`REFLECTOR ${angleLabel}`, 30, 68);
}

function drawObjectiveStatus() {
  const activeCount = receivers.filter((receiver) => receiver.active).length;
  context.fillStyle = "rgba(4, 17, 26, 0.84)";
  context.fillRect(18, 88, 190, 26);
  context.strokeStyle = "rgba(101, 225, 243, 0.42)";
  context.strokeRect(18, 88, 190, 26);
  context.font = "600 11px Segoe UI, Arial, sans-serif";
  context.fillStyle = activeCount === receivers.length ? "#b9ffef" : "#b5f5ff";
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(`OBJECTIVE  ${activeCount} / ${receivers.length} RECEIVERS`, 28, 101);
}

function runGameLoop(timestamp) {
  animationFrameId = null;
  if (gameState !== GAME_STATES.PLAYING) {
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

function stopGameLoop() {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  previousFrameTime = null;
  rotationInput.left = false;
  rotationInput.right = false;
}

function drawCenteredText(text, y, font, color) {
  context.font = font;
  context.fillStyle = color;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, width / 2, y);
}

function drawStateOverlay() {
  if (gameState === GAME_STATES.PLAYING) {
    context.fillStyle = "rgba(4, 17, 26, 0.78)";
    context.fillRect(18, 18, 112, 28);
    context.strokeStyle = "rgba(101, 225, 243, 0.42)";
    context.strokeRect(18, 18, 112, 28);
    context.font = "600 12px Segoe UI, Arial, sans-serif";
    context.fillStyle = "#b5f5ff";
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.fillText(`SECTOR ${String(currentLevel).padStart(2, "0")}`, 30, 32);
    context.textAlign = "right";
    context.fillStyle = "rgba(198, 239, 247, 0.76)";
    context.fillText("A/D OR ARROWS  •  MOUSE AIM  •  ESC PAUSE", width - 20, 32);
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
    [GAME_STATES.MENU]: {
      title: "CRYO CATOPTRIC",
      subtitle: "CRYOGENIC VAULT // SYSTEMS READY",
      controls: "ENTER  /  SPACE     BEGIN",
    },
    [GAME_STATES.PAUSED]: {
      title: "SYSTEM PAUSED",
      subtitle: `SECTOR ${String(currentLevel).padStart(2, "0")}  //  ALL SYSTEMS ON HOLD`,
      controls: "ENTER / SPACE  RESUME     •     M  MAIN MENU",
    },
    [GAME_STATES.VICTORY]: {
      title: "VAULT SECURED",
      subtitle: "ALL CRYOGENIC SECTORS COMPLETE",
      controls: "R  PLAY AGAIN     •     M  MAIN MENU",
    },
    [GAME_STATES.GAME_OVER]: {
      title: "CRYO FAILURE",
      subtitle: "LIFE SUPPORT SYSTEMS OFFLINE",
      controls: "R  RETRY     •     M  MAIN MENU",
    },
    [GAME_STATES.LEVEL_TRANSITION]: {
      title: "SECTOR CLEARED",
      subtitle: `LEVEL ${String(currentLevel).padStart(2, "0")}  //  VAULT STABLE`,
      controls: "ENTER  /  SPACE     NEXT SECTOR",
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
  canvasStatus.textContent = STATE_MESSAGES[gameState];
  render();
  if (gameState === GAME_STATES.PLAYING) {
    startGameLoop();
  }
}

function startGame() {
  if (![GAME_STATES.MENU, GAME_STATES.VICTORY, GAME_STATES.GAME_OVER].includes(gameState)) {
    throw new Error(`Cannot start a new game from "${gameState}".`);
  }
  currentLevel = 1;
  reflectorAngle = 0;
  targetReflectorAngle = 0;
  for (const receiver of receivers) {
    receiver.charge = 0;
    receiver.active = false;
    receiver.activationTime = 0;
  }
  currentLightPath = calculateLightPath();
  setGameState(GAME_STATES.PLAYING);
}

function pauseGame() {
  setGameState(GAME_STATES.PAUSED);
}

function resumeGame() {
  setGameState(GAME_STATES.PLAYING);
}

function completeLevel() {
  setGameState(GAME_STATES.LEVEL_TRANSITION);
}

function advanceLevel() {
  if (gameState !== GAME_STATES.LEVEL_TRANSITION) {
    throw new Error(`Cannot advance to the next level from "${gameState}".`);
  }
  currentLevel += 1;
  setGameState(GAME_STATES.PLAYING);
}

function winGame() {
  setGameState(GAME_STATES.VICTORY);
}

function endGame() {
  setGameState(GAME_STATES.GAME_OVER);
}

function returnToMenu() {
  setGameState(GAME_STATES.MENU);
}

function handleKeyDown(event) {
  const key = event.key.toLowerCase();
  const isRotationKey = key === "arrowleft" || key === "arrowright" || key === "a" || key === "d";
  const isActionKey = key === "enter" || key === " " || key === "escape" || key === "r" || key === "m" || isRotationKey;
  if (isActionKey) {
    event.preventDefault();
  }

  if (gameState === GAME_STATES.PLAYING && isRotationKey) {
    if (key === "arrowleft" || key === "a") {
      rotationInput.left = true;
    } else {
      rotationInput.right = true;
    }
  } else if (gameState === GAME_STATES.MENU && (key === "enter" || key === " ")) {
    startGame();
  } else if (gameState === GAME_STATES.PLAYING && key === "escape") {
    pauseGame();
  } else if (gameState === GAME_STATES.PAUSED) {
    if (key === "enter" || key === " ") {
      resumeGame();
    } else if (key === "m") {
      returnToMenu();
    }
  } else if (gameState === GAME_STATES.LEVEL_TRANSITION && (key === "enter" || key === " ")) {
    advanceLevel();
  } else if (gameState === GAME_STATES.VICTORY || gameState === GAME_STATES.GAME_OVER) {
    if (key === "r") {
      startGame();
    } else if (key === "m") {
      returnToMenu();
    }
  }
}

function handleKeyUp(event) {
  const key = event.key.toLowerCase();
  if (key === "arrowleft" || key === "a") {
    rotationInput.left = false;
  } else if (key === "arrowright" || key === "d") {
    rotationInput.right = false;
  }
}

function handlePointerMove(event) {
  if (gameState !== GAME_STATES.PLAYING) {
    return;
  }

  const bounds = canvas.getBoundingClientRect();
  const pointerX = (event.clientX - bounds.left) * width / bounds.width;
  const pointerY = (event.clientY - bounds.top) * height / bounds.height;
  const horizontalOffset = pointerX - REFLECTOR_GEOMETRY.centerX;
  const verticalOffset = REFLECTOR_GEOMETRY.vertexY - pointerY;
  const angle = Math.hypot(horizontalOffset, verticalOffset) < 1
    ? 0
    : Math.atan2(horizontalOffset, verticalOffset);
  targetReflectorAngle = Math.max(MIN_REFLECTOR_ANGLE, Math.min(MAX_REFLECTOR_ANGLE, angle));
}

window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);
canvas.addEventListener("pointermove", handlePointerMove);
window.CryoCatoptricGame = Object.freeze({
  states: GAME_STATES,
  getState: () => gameState,
  getLevel: () => currentLevel,
  getReflectorAngle: () => reflectorAngle,
  getReflectorTargetAngle: () => targetReflectorAngle,
  getLightPath: calculateLightPath,
  getReceiverStatuses: () => receivers.map(({ id, active, charge }) => ({ id, active, charge })),
  start: startGame,
  pause: pauseGame,
  resume: resumeGame,
  completeLevel,
  advanceLevel,
  win: winGame,
  gameOver: endGame,
  returnToMenu,
});

canvas.dataset.state = gameState;
canvasStatus.textContent = STATE_MESSAGES[gameState];
render();
