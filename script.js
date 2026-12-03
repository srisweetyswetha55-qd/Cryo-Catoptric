const canvas = document.getElementById("game-canvas");
const context = canvas.getContext("2d");
const { width, height } = canvas;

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
