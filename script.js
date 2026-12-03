const canvas = document.getElementById("game-canvas");
const context = canvas.getContext("2d");

const { width, height } = canvas;

const background = context.createLinearGradient(0, 0, width, height);
background.addColorStop(0, "#0b1c29");
background.addColorStop(0.55, "#07131d");
background.addColorStop(1, "#0a1924");
context.fillStyle = background;
context.fillRect(0, 0, canvas.width, canvas.height);

context.strokeStyle = "rgba(91, 196, 218, 0.11)";
context.lineWidth = 1;
for (let x = 0.5; x < width; x += 40) {
  context.beginPath();
  context.moveTo(x, 0);
  context.lineTo(x, height);
  context.stroke();
}
for (let y = 0.5; y < height; y += 40) {
  context.beginPath();
  context.moveTo(0, y);
  context.lineTo(width, y);
  context.stroke();
}

const centerX = width / 2;
const centerY = height / 2;
const glow = context.createRadialGradient(centerX, centerY, 8, centerX, centerY, 190);
glow.addColorStop(0, "rgba(34, 196, 224, 0.14)");
glow.addColorStop(1, "rgba(34, 196, 224, 0)");
context.fillStyle = glow;
context.fillRect(0, 0, width, height);

context.strokeStyle = "rgba(94, 224, 242, 0.48)";
context.lineWidth = 1;
context.beginPath();
context.arc(centerX, centerY, 72, 0, Math.PI * 2);
context.stroke();
context.strokeStyle = "rgba(94, 224, 242, 0.2)";
context.beginPath();
context.arc(centerX, centerY, 88, 0, Math.PI * 2);
context.stroke();

context.fillStyle = "#79e9f5";
context.shadowColor = "#33cce7";
context.shadowBlur = 12;
context.beginPath();
context.arc(centerX, centerY, 3, 0, Math.PI * 2);
context.fill();
context.shadowBlur = 0;
