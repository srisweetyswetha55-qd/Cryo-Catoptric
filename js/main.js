import { CanvasManager } from './canvas.js';
import { GameState, GameStateManager } from './state.js';
import { VaultEnvironment } from './vault.js';
import { ParabolicReflector } from './reflector.js';
import { SolarBeamSystem } from './beam.js';

const canvasEl = document.getElementById('game-canvas');
const canvasManager = new CanvasManager(canvasEl);
const stateManager = new GameStateManager();
const vault = new VaultEnvironment();
const reflector = new ParabolicReflector(
  canvasManager.width * 0.16,
  canvasManager.height * 0.5
);
const solarBeam = new SolarBeamSystem();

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
  update(dt) {
    vault.update(dt, canvasManager.width, canvasManager.height);
  },
  render(ctx, width, height) {
    vault.render(ctx, width, height);
  },
});

stateManager.registerState(GameState.PLAYING, {
  onEnter() {
    if (stateManager.previousState === GameState.MENU || stateManager.previousState === GameState.GAME_OVER) {
      reflector.reset(canvasManager.width * 0.16, canvasManager.height * 0.5);
    }
  },
  update(dt, data) {
    data.elapsedTime += dt;
    const bounds = vault.getCollisionBounds(canvasManager.width, canvasManager.height);
    const receivers = vault.getSolarReceivers(canvasManager.width, canvasManager.height);

    vault.update(dt, canvasManager.width, canvasManager.height);
    reflector.update(dt, bounds);
    solarBeam.update(dt, canvasManager.width, canvasManager.height, reflector, bounds, receivers);

    if (solarBeam.hitReceivers.size > 0) {
      data.score += dt * 100 * solarBeam.hitReceivers.size;
    }
    updateHud(data);
  },
  render(ctx, width, height) {
    vault.render(ctx, width, height);
    solarBeam.render(ctx);
    reflector.render(ctx);
  },
});

stateManager.registerState(GameState.PAUSED, {
  render(ctx, width, height) {
    vault.render(ctx, width, height);
    solarBeam.render(ctx);
    reflector.render(ctx);
  },
});

stateManager.registerState(GameState.GAME_OVER, {
  onEnter(data) {
    finalScore.textContent = String(Math.floor(data.score));
  },
  render(ctx, width, height) {
    vault.render(ctx, width, height);
  },
});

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
