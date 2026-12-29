import { CanvasManager } from './canvas.js';
import { GameState, GameStateManager } from './state.js';

const canvasEl = document.getElementById('game-canvas');
const canvasManager = new CanvasManager(canvasEl);
const stateManager = new GameStateManager();

// UI Overlays
const overlays = {
  [GameState.MENU]: document.getElementById('menu-overlay'),
  [GameState.PLAYING]: document.getElementById('hud-overlay'),
  [GameState.PAUSED]: document.getElementById('pause-overlay'),
  [GameState.GAME_OVER]: document.getElementById('gameover-overlay'),
};

const hudScore = document.getElementById('hud-score');
const hudLevel = document.getElementById('hud-level');
const finalScore = document.getElementById('final-score');

function syncOverlays(activeState) {
  for (const [state, el] of Object.entries(overlays)) {
    const isVisible = state === activeState;
    el.classList.toggle('hidden', !isVisible);
    el.setAttribute('aria-hidden', String(!isVisible));
  }
}

function updateHud(data) {
  hudScore.textContent = String(Math.floor(data.score));
  hudLevel.textContent = String(data.level);
}

// Register State Behaviors
stateManager.registerState(GameState.MENU, {
  render(ctx, width, height) {
    drawCryoGrid(ctx, width, height, performance.now() * 0.001);
  },
});

stateManager.registerState(GameState.PLAYING, {
  update(dt, data) {
    data.elapsedTime += dt;
    updateHud(data);
  },
  render(ctx, width, height, data) {
    drawCryoGrid(ctx, width, height, data.elapsedTime);
  },
});

stateManager.registerState(GameState.PAUSED, {
  render(ctx, width, height, data) {
    drawCryoGrid(ctx, width, height, data.elapsedTime);
  },
});

stateManager.registerState(GameState.GAME_OVER, {
  onEnter(data) {
    finalScore.textContent = String(Math.floor(data.score));
  },
  render(ctx, width, height, data) {
    drawCryoGrid(ctx, width, height, data.elapsedTime);
  },
});

/**
 * Placeholder background grid for Phase 1 foundation verification.
 */
function drawCryoGrid(ctx, width, height, time) {
  const spacing = 48;
  const offset = (time * 12) % spacing;

  ctx.save();
  ctx.strokeStyle = 'rgba(92, 225, 230, 0.08)';
  ctx.lineWidth = 1;

  for (let x = offset; x < width; x += spacing) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  for (let y = offset; y < height; y += spacing) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();
}

// State change listener
stateManager.subscribe((nextState) => {
  syncOverlays(nextState);
});

// UI Button Bindings
document.getElementById('btn-start').addEventListener('click', () => {
  stateManager.resetSession();
  stateManager.setState(GameState.PLAYING);
});

document.getElementById('btn-pause').addEventListener('click', () => {
  if (stateManager.currentState === GameState.PLAYING) {
    stateManager.setState(GameState.PAUSED);
  }
});

document.getElementById('btn-resume').addEventListener('click', () => {
  if (stateManager.currentState === GameState.PAUSED) {
    stateManager.setState(GameState.PLAYING);
  }
});

document.getElementById('btn-restart-pause').addEventListener('click', () => {
  stateManager.resetSession();
  stateManager.setState(GameState.PLAYING);
});

document.getElementById('btn-quit').addEventListener('click', () => {
  stateManager.setState(GameState.MENU);
});

document.getElementById('btn-restart').addEventListener('click', () => {
  stateManager.resetSession();
  stateManager.setState(GameState.PLAYING);
});

document.getElementById('btn-menu').addEventListener('click', () => {
  stateManager.setState(GameState.MENU);
});

// Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    if (stateManager.currentState === GameState.PLAYING) {
      stateManager.setState(GameState.PAUSED);
    } else if (stateManager.currentState === GameState.PAUSED) {
      stateManager.setState(GameState.PLAYING);
    }
  } else if (e.key === ' ' || e.key === 'Enter') {
    if (stateManager.currentState === GameState.MENU) {
      e.preventDefault();
      stateManager.resetSession();
      stateManager.setState(GameState.PLAYING);
    }
  }
});

// Main Game Loop
let lastTime = performance.now();

function gameLoop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  stateManager.update(dt);
  canvasManager.clear();
  stateManager.render(canvasManager.ctx, canvasManager.width, canvasManager.height);

  requestAnimationFrame(gameLoop);
}

syncOverlays(stateManager.currentState);
requestAnimationFrame(gameLoop);
